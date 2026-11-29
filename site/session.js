// Compte acheteur et seul client Supabase des pages publiques. Aucun DOM, hors chargement du script.
// N'importe pas db.js, qui dépend d'ici : `compter` est laissé aux pages.
// Toute erreur levée est une `Error` au message français affichable, avec un `code` :
// 'existant', 'identifiants', 'a-confirmer', 'email', 'faible', 'trop', 'session', 'reseau', 'serveur',
// et ceux de la connexion Google : 'google-annule', 'google-refus', 'google-bloque', 'google-ferme',
// 'google-expire', 'google-ailleurs', 'google-sans-email', 'google-autre' ; suppression du compte : 'equipe', 'preuve', 'efface'.
import { config } from './config.js';

export const pret = Boolean(config.supabaseUrl && config.supabaseKey);
// Absent d'une page en http, le temps du certificat de previo.immo. À retirer une fois HTTPS imposé.
crypto.randomUUID ??= () => {
  const o = crypto.getRandomValues(new Uint8Array(16));
  o[6] = (o[6] & 15) | 64;
  o[8] = (o[8] & 63) | 128;
  return [...o].map((x) => x.toString(16).padStart(2, '0')).join('').replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');
};
export const MDP_MIN = 8;
const DELAI = 15000;

const erreur = (code, message, cause) => Object.assign(new Error(message, { cause }), { code });
const ERREURS = {
  existant: 'Un compte existe déjà avec cet e-mail. Connectez-vous, avec votre mot de passe ou avec Google si vous l’avez créé ainsi.',
  identifiants: 'E-mail ou mot de passe incorrect. Si vous avez créé ce compte avec Google, utilisez « Continuer avec Google ».',
  'a-confirmer': 'Confirmez votre adresse depuis l’e-mail reçu, puis connectez-vous.',
  email: 'Cette adresse e-mail n’est pas acceptée. Vérifiez-la.',
  faible: 'Ce mot de passe est trop facile à deviner. Choisissez-en un plus long.',
  trop: 'Trop d’essais. Attendez quelques minutes, puis recommencez.',
  session: 'Votre session a expiré. Reconnectez-vous.',
  reseau: 'La connexion a échoué. Vérifiez votre réseau, puis réessayez.',
  serveur: 'Le service ne répond pas comme prévu. Réessayez plus tard.',
  'google-annule': 'Connexion Google annulée. Réessayez, ou utilisez votre e-mail.',
  'google-refus': 'La connexion avec ce compte Google a été refusée. Essayez un autre compte, ou utilisez votre e-mail.',
  'google-bloque': 'Votre navigateur a bloqué la fenêtre Google. Autorisez les fenêtres de ce site et réessayez, ou utilisez votre e-mail.',
  'google-ferme': 'La fenêtre Google s’est fermée avant la fin. Réessayez, ou utilisez votre e-mail.',
  'google-expire': 'Cette connexion Google a expiré. Recommencez.',
  'google-ailleurs': 'Cette connexion Google n’a pas été lancée ici. Recommencez depuis la page de connexion.',
  'google-autre': 'Ce compte Google n’est pas celui de votre compte. Rien n’a été effacé. Choisissez le bon compte Google.',
  equipe: `Ce compte appartient à l’équipe (expert ou admin). Pour le supprimer, demandez à l’équipe${config.contact ? ` : ${config.contact}` : ''}.`,
  preuve: 'Votre confirmation a expiré. Confirmez de nouveau pour finir.',
  efface: 'Ce compte n’existe plus.',
  'google-sans-email': 'Ce compte Google ne donne pas d’adresse e-mail, nécessaire pour votre compte. Choisissez-en un autre, ou utilisez votre e-mail.',
};
const echec = (code, cause) => erreur(code, ERREURS[code], cause);

// Codes d'erreur de Supabase Auth (supabase-js 2.119.2).
const CODES_AUTH = {
  user_already_exists: 'existant', email_exists: 'existant',
  invalid_credentials: 'identifiants', user_banned: 'identifiants',
  email_not_confirmed: 'a-confirmer',
  email_address_invalid: 'email', email_address_not_authorized: 'email', validation_failed: 'email',
  weak_password: 'faible',
  over_request_rate_limit: 'trop', over_email_send_rate_limit: 'trop',
  session_expired: 'session', session_not_found: 'session', refresh_token_not_found: 'session',
  refresh_token_already_used: 'session', bad_jwt: 'session', user_not_found: 'session',
};
// Retour de Google : erreurs de l'adresse (error_code) et de l'échange du code.
const CODES_GOOGLE = {
  flow_state_expired: 'google-expire', flow_state_not_found: 'google-expire', bad_oauth_state: 'google-expire',
  bad_code_verifier: 'google-ailleurs', pkce_code_verifier_not_found: 'google-ailleurs',
  provider_email_needs_verification: 'google-refus', signup_disabled: 'google-refus', provider_disabled: 'google-refus',
  oauth_provider_not_supported: 'google-refus', email_address_not_authorized: 'google-refus', user_banned: 'google-refus',
  over_request_rate_limit: 'trop', request_timeout: 'serveur',
};
// Ce que Supabase reproche au mot de passe (AuthWeakPasswordError.reasons).
const FAIBLESSES = {
  length: `Ce mot de passe est trop court. Choisissez-en un d’au moins ${MDP_MIN} caractères.`,
  characters: 'Ce mot de passe est trop simple. Mélangez des minuscules, des majuscules, des chiffres et un signe.',
  pwned: 'Ce mot de passe figure dans une liste de mots de passe volés. Choisissez-en un autre.',
};
function traduire(e) {
  if (e?.code in ERREURS && e instanceof Error) return e;
  const faiblesse = e?.reasons?.find?.((r) => Object.hasOwn(FAIBLESSES, r));
  if (faiblesse) return erreur('faible', FAIBLESSES[faiblesse], e);
  // supabase-js range sous ce nom un réseau coupé (statut 0) et une panne du serveur (5xx).
  if (e?.name === 'AuthRetryableFetchError') return echec(e.status ? 'serveur' : 'reseau', e);
  if (e?.name === 'TimeoutError' || e?.name === 'AbortError') return echec('reseau', e);
  if (e?.name === 'AuthSessionMissingError') return echec('session', e);
  const code = CODES_AUTH[e?.code] ?? (e?.status === 429 ? 'trop' : 'serveur');
  if (code === 'serveur') console.error(e);
  return echec(code, e);
}

// Un seul fichier figé, vérifié par son empreinte. Changer de version : recalculer `integrity` avec
// `openssl dgst -sha384 -binary supabase.js | base64 -w0`.
function chargerSupabase() {
  return new Promise((reussi, rate) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js';
    script.integrity = 'sha384-A97u3Qnt9GZHURO9YJZRe7VQgGUeFzcv6I1oIGnUTxQrCxnpQMwR0/G8F2zt9abZ';
    script.crossOrigin = 'anonymous';
    script.onload = () => reussi(window.supabase);
    script.onerror = () => { script.remove(); rate(echec('reseau')); };
    document.head.append(script);
  });
}

// Délai maximal pour les seuls appels de compte : un envoi de photo peut être long.
function demander(url, options = {}) {
  const adresse = url instanceof Request ? url.url : String(url);
  if (options.signal || !adresse.includes('/auth/v1/')) return fetch(url, options);
  return fetch(url, { ...options, signal: AbortSignal.timeout(DELAI) });
}

// Du compte, seul l'e-mail est gardé sur ce navigateur : ni les jetons de Google, ni le nom et la photo
// qu'il transmet. (Le jeton d'accès signé par Supabase les contient encore : la page ne peut pas l'amputer.)
function alleger(texte) {
  const session = JSON.parse(texte);
  if (!session?.access_token) return texte;
  delete session.provider_token;
  delete session.provider_refresh_token;
  if (session.user) { session.user.user_metadata = {}; delete session.user.identities; }
  return JSON.stringify(session);
}
const stockage = (garder = () => true) => ({
  getItem: (cle) => (garder(cle) ? localStorage.getItem(cle) : null),
  setItem: (cle, valeur) => { if (garder(cle)) localStorage.setItem(cle, alleger(valeur)); },
  removeItem: (cle) => localStorage.removeItem(cle),
});
// Stockage refusé par le navigateur : supabase-js garde alors la session en mémoire.
function stockagePermis() {
  try { localStorage.setItem('essai', ''); localStorage.removeItem('essai'); return true; } catch { return false; }
}

let client;
export function supabase() {
  if (!pret) return Promise.reject(erreur('serveur', 'Mode démo : Supabase n’est pas branché.'));
  client ??= chargerSupabase().then((m) => {
    if (config.supabaseKey.startsWith('sb_secret_')) throw erreur('serveur', 'Clé secrète dans config.js : à retirer et à révoquer.');
    return m.createClient(config.supabaseUrl, config.supabaseKey, {
      // Jamais de session lue dans l'adresse : le fragment sert à avis.html, et un lien piégé
      // pourrait connecter au compte d'un autre. Clé distincte de celle de l'espace expert.
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'compte-acheteur', storage: stockagePermis() ? stockage() : undefined },
      global: { fetch: demander },
    });
  }).catch((e) => { client = undefined; throw e; }); // un échec réseau ne bloque pas la tentative suivante
  return client;
}

// ---------- Google ----------
// Un compte Google est un résident comme un autre : aucun rôle n'est lu dans ce que Google transmet.
//
// Protection contre le lien piégé (connecter la victime au compte de l'attaquant) : PKCE. Le code reçu par
// retour-google.html ne vaut rien sans le vérificateur, qui n'existe que dans le navigateur où l'on a cliqué,
// sous le numéro de connexion (`flux`) que seule cette connexion connaît.
//
// RISQUE CONNU, non traité ici : « Confirm email » est désactivé. Supabase rattache donc un compte Google au
// compte e-mail existant de même adresse, même si personne n'a prouvé posséder cette adresse. Quelqu'un peut
// créer d'avance un compte à l'adresse d'un autre, attendre sa connexion Google, et garder l'accès par son
// mot de passe. Le remède est d'activer « Confirm email » ; le site ne peut rien y faire seul.
//
// Ce second client ne sert qu'à l'échange : il garde les vérificateurs, jamais de session. Le premier reste
// tel quel, l'inscription par e-mail aussi.
let clientGoogle;
function supabaseGoogle() {
  clientGoogle ??= supabase().then(() => window.supabase.createClient(config.supabaseUrl, config.supabaseKey, {
    auth: {
      flowType: 'pkce', detectSessionInUrl: false, autoRefreshToken: false, persistSession: true,
      experimental: { appendPkceFlowIdToRedirects: true }, // le numéro de connexion revient dans l'adresse
      storageKey: 'connexion-google', storage: stockage((cle) => cle.endsWith('-code-verifier')),
    },
    global: { fetch: demander },
  })).catch((e) => { clientGoogle = undefined; throw e; });
  return clientGoogle;
}
const FLUX = 'sb_flow_id'; // nom fixé par supabase-js

// Connexion lancée pour confirmer une suppression : la fenêtre de retour doit retrouver le même compte.
const CONFIRMATION = 'confirmation-google';
function estConfirmation(flux) {
  try {
    if (!flux || localStorage.getItem(CONFIRMATION) !== flux) return false;
    localStorage.removeItem(CONFIRMATION);
    return true;
  } catch { return false; }
}

function refusGoogle(p) {
  const code = p.get('error_code');
  const connu = Object.hasOwn(CODES_GOOGLE, code) && CODES_GOOGLE[code];
  if (connu) return echec(connu);
  if (/email/i.test(p.get('error_description')) && /external provider/i.test(p.get('error_description'))) return echec('google-sans-email');
  // Sans error_code, c'est le refus de Google lui-même : la personne a cliqué sur Annuler.
  if (p.get('error') === 'access_denied') return echec(code ? 'google-refus' : 'google-annule');
  return echec('serveur');
}

// Ce que la fenêtre de retour dit à la page d'origine : jamais un code ni un jeton, seulement un nom d'erreur.
// Un BroadcastChannel ne sort pas de cette origine.
const CANAL = 'retour-google';
const CONFIRME = 'confirme'; // une simple annonce : c'est la base qui vérifie
function dire(flux, code) {
  const canal = new BroadcastChannel(CANAL);
  canal.postMessage({ flux, code });
  canal.close();
}

const reduire = (u) => (u ? { id: u.id, email: u.email } : null);

function verifier(email, mdp, creation) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) throw erreur('email', 'Indiquez une adresse e-mail valide.');
  if (!mdp) throw erreur('faible', 'Indiquez votre mot de passe.');
  if (!creation) return;
  if (mdp.length < MDP_MIN) throw erreur('faible', `Choisissez un mot de passe d’au moins ${MDP_MIN} caractères.`);
  if (new TextEncoder().encode(mdp).length > 72) throw erreur('faible', 'Ce mot de passe est trop long : 72 caractères au plus.');
}

async function essayer(action) {
  try { return await action(); } catch (e) { throw traduire(e); }
}
// Appel d'une fonction de la base. 401 : jeton refusé, ou session perdue et appel parti en anonyme.
async function fonction(nom, args) {
  const sb = await supabase();
  const { data, error, status } = await sb.rpc(nom, args).abortSignal(AbortSignal.timeout(DELAI));
  if (!error) return data;
  if (status === 401) {
    await sb.auth.signOut({ scope: 'local' });
    throw echec('session', error);
  }
  if (!status) throw echec('reseau', error);
  console.error(error);
  throw echec('serveur', error);
}

const reel = {
  async utilisateur() {
    const sb = await supabase();
    // Jeton périmé et réseau coupé : supabase-js insiste 30 s, on répond avant.
    let minuteur;
    const delai = new Promise((_, rate) => { minuteur = setTimeout(() => rate(echec('reseau')), DELAI); });
    const { data, error } = await Promise.race([sb.auth.getSession(), delai]).finally(() => clearTimeout(minuteur));
    if (data.session) return reduire(data.session.user);
    if (error?.name === 'AuthRetryableFetchError') throw error;
    return null;
  },

  async inscrire(email, password) {
    const { data, error } = await (await supabase()).auth.signUp({ email, password });
    if (error) throw error;
    // Confirmation active : Supabase masque un compte existant par une liste `identities` vide.
    if (!data.session && data.user?.identities?.length === 0) throw echec('existant');
    return { utilisateur: data.session ? reduire(data.user) : null, aConfirmer: !data.session };
  },

  async connecter(email, password) {
    const { data, error } = await (await supabase()).auth.signInWithPassword({ email, password });
    if (error) throw error;
    return reduire(data.user);
  },

  async preparerGoogle(confirmer) {
    const { data, error } = await (await supabaseGoogle()).auth.signInWithOAuth({
      provider: 'google',
      options: { skipBrowserRedirect: true, redirectTo: new URL('retour-google.html', import.meta.url).href, queryParams: { prompt: 'select_account', ...(confirmer && { login_hint: confirmer }) } },
    });
    if (error) throw error;
    if (confirmer) localStorage.setItem(CONFIRMATION, data.flowId);
    return { url: data.url, flux: data.flowId };
  },

  async finirGoogle(p) {
    const confirmation = estConfirmation(p.get(FLUX));
    if (p.get('error') || p.get('error_code')) throw refusGoogle(p);
    const [code, flux] = [p.get('code'), p.get(FLUX)];
    if (!code || !flux) throw echec('google-ailleurs');
    // On ne remplace jamais en silence un compte déjà ouvert.
    const actuel = await reel.utilisateur();
    if (actuel && !confirmation) return { nouveau: false };
    if (!actuel && confirmation) throw echec('session');
    const { data, error } = await (await supabaseGoogle()).auth.exchangeCodeForSession(code, { flowId: flux });
    if (error) throw Object.hasOwn(CODES_GOOGLE, error.code) ? echec(CODES_GOOGLE[error.code], error) : error;
    if (!data.user.email) throw echec('google-sans-email');
    const { access_token, refresh_token } = data.session;
    const { auth } = await supabase();
    if (confirmation && data.user.id !== actuel.id) {
      await auth.admin.signOut(access_token, 'local').catch(() => {}); // cette session ne servira pas
      throw echec('google-autre');
    }
    const { error: e } = await auth.setSession({ access_token, refresh_token });
    if (e) throw e;
    if (confirmation) {
      dire(p.get(FLUX), CONFIRME);
      return { nouveau: false };
    }
    // Deux dates du serveur : égales, à peu de chose près, à la première connexion seulement.
    return { nouveau: Math.abs(Date.parse(data.user.last_sign_in_at) - Date.parse(data.user.created_at)) < 10000 };
  },

  // La session locale est effacée même sans réseau.
  async deconnecter() { await (await supabase()).auth.signOut({ scope: 'local' }); },

  surChangement(fn) {
    let abonnement;
    let arrete = false;
    let courant; // indéfini tant que l'état de départ est inconnu
    supabase().then((sb) => {
      if (arrete) return;
      abonnement = sb.auth.onAuthStateChange((evenement, session) => {
        const u = reduire(session?.user);
        const depart = evenement === 'INITIAL_SESSION';
        const change = courant !== undefined && courant?.id !== u?.id;
        courant = u;
        // Hors du rappel : supabase-js déconseille d'y appeler le client.
        if (change && !depart) setTimeout(() => { if (!arrete) fn(u); });
      }).data.subscription;
    }, () => {});
    return () => { arrete = true; abonnement?.unsubscribe(); };
  },

  mesDemandes: () => fonction('my_requests'),

  // Les photos d'abord : si une étape échoue, la demande reste visible et on peut recommencer.
  async supprimerDemande(demande) {
    const u = await reel.utilisateur();
    if (!u) throw echec('session');
    const dossier = (await supabase()).storage.from('photos');
    const chemin = `${u.id}/${demande.id}`;
    const { data: fichiers, error } = await dossier.list(chemin, { limit: 1000 });
    if (error) throw depuisStorage(error);
    if (fichiers.length) {
      const { data, error: e } = await dossier.remove(fichiers.map((f) => `${chemin}/${f.name}`));
      if (e) throw depuisStorage(e);
      if (data.length !== fichiers.length) throw echec('serveur');
    }
    if (await fonction('delete_request', { ref: demande.id }) !== true) throw echec('serveur');
  },

  async etatSuppression() {
    const etat = await fonction('deletion_status');
    if (etat === 'gone') throw echec('efface');
    if (etat === 'team') throw echec('equipe');
    return etat !== 'signin';
  },

  async moyens() {
    const { data, error } = await (await supabase()).auth.getUser();
    if (error) throw error;
    const p = data.user.app_metadata?.providers ?? [];
    return { google: p.includes('google'), motDePasse: p.includes('email') || !p.includes('google') };
  },

  async supprimerCompte(compte, progres) {
    const sb = await supabase();
    const { data } = await sb.auth.getSession();
    if (data.session?.user.id !== compte.id) throw echec('session');
    // Toujours ce jeton : un autre onglet peut changer de compte pendant la suppression.
    const jeton = data.session.access_token;
    const appeler = async (nom) => {
      const r = await sb.rpc(nom).setHeader('Authorization', `Bearer ${jeton}`).abortSignal(AbortSignal.timeout(DELAI));
      if (!r.error) return r.data;
      if (r.status === 401) throw echec('session', r.error);
      if (!r.status) throw echec('reseau', r.error);
      console.error(r.error);
      throw echec('serveur', r.error);
    };
    const refuser = (etat) => {
      if (etat === 'team') throw echec('equipe');
      if (etat === 'signin') throw echec('preuve');
    };
    const effacerPhotos = async () => {
      let faites = 0;
      for (let noms = await appeler('my_photos'); noms.length; noms = await appeler('my_photos')) {
        const total = faites + noms.length;
        progres({ faites, total });
        const lot = noms.slice(0, 50);
        const { data: effacees, error } = await limiter(sb.storage.from('photos').remove(lot));
        if (error) throw depuisStorage(error);
        if (!effacees.length) throw echec((await reel.utilisateur())?.id === compte.id ? 'serveur' : 'session');
        faites += effacees.length;
      }
    };

    // Avant de rien effacer. Une photo arrivée d'un autre appareil entre-temps : on recommence.
    let etat = await appeler('deletion_status');
    refuser(etat);
    for (let essai = 0; etat !== 'gone' && etat !== 'deleted'; essai++) {
      if (essai === 3) throw echec('serveur');
      await effacerPhotos();
      progres(null);
      etat = await appeler('delete_account');
      refuser(etat);
    }
    // Envoi resté en vol sur un autre appareil : le jeton permet encore d'effacer dans ce dossier.
    await effacerPhotos().catch((e) => console.error(e));
  },

  // Sans toucher à la session d'un autre compte, ouverte entre-temps. Sans attendre le réseau.
  async oublierCompte(compte) {
    const { auth } = await supabase();
    const { data } = await auth.getSession();
    if (!data.session || data.session.user.id === compte.id) await auth.signOut({ scope: 'local' });
  },
};
// storage-js n'a pas de délai : une réponse qui n'arrive pas ne doit pas bloquer la page.
function limiter(promesse) {
  let minuteur;
  const delai = new Promise((_, rate) => { minuteur = setTimeout(() => rate(echec('reseau')), 2 * DELAI); });
  return Promise.race([promesse, delai]).finally(() => clearTimeout(minuteur));
}
const depuisStorage = (e) => {
  if (Number(e.status) === 401) return echec('session', e);
  if (!e.status) return echec('reseau', e);
  console.error(e);
  return echec('serveur', e);
};

// ---------- Mode démo : comptes fictifs, en mémoire, oubliés au rechargement. Aucun mot de passe gardé. ----------

const comptes = new Map();
const abonnes = new Set();
let connecte = null;
const changer = (u) => { connecte = u; for (const fn of [...abonnes]) setTimeout(() => { if (abonnes.has(fn)) fn(u); }); };
const compteDemo = (email) => {
  if (!comptes.has(email)) comptes.set(email, { id: crypto.randomUUID(), email });
  return comptes.get(email);
};
// Mêmes références que les exemples fictifs de avis.html.
const ilYA = (heures) => new Date(Date.now() - heures * 3600e3).toISOString();
let fictives = [
  { id: '00000000-0000-4000-8000-000000000004', created_at: ilYA(2), property_type: 'maison', location: 'Commune fictive', concerns: ['fissures'], photos: ['1', '2', '3'], verdict: null, published_at: null },
  { id: '00000000-0000-4000-8000-000000000002', created_at: ilYA(30), property_type: 'maison', location: null, concerns: ['fissures', 'humidite'], photos: ['1', '2'], verdict: 'expert recommandé', published_at: ilYA(20) },
];

const demo = {
  async utilisateur() { return connecte; },
  async inscrire(email) {
    if (comptes.has(email)) throw echec('existant');
    changer(compteDemo(email));
    return { utilisateur: connecte, aConfirmer: false };
  },
  async connecter(email) { changer(compteDemo(email)); return connecte; },
  async preparerGoogle() { changer(compteDemo('google-fictif@example.org')); return { utilisateur: connecte }; },
  async finirGoogle() { throw echec('google-ailleurs'); },
  async deconnecter() { changer(null); },
  surChangement(fn) { abonnes.add(fn); return () => abonnes.delete(fn); },
  async mesDemandes() { if (!connecte) throw echec('session'); return structuredClone(fictives); },
  async supprimerDemande({ id }) { if (!connecte) throw echec('session'); fictives = fictives.filter((d) => d.id !== id); },
  async etatSuppression() { if (!connecte) throw echec('session'); return false; },
  async moyens() { const google = connecte?.email === 'google-fictif@example.org'; return { google, motDePasse: !google }; },
  async supprimerCompte(compte, progres) { progres(null); comptes.delete(compte.email); fictives = []; },
  async oublierCompte() { changer(null); },
};

const base = pret ? reel : demo;

/** Compte connecté sur ce navigateur, ou null. Rejette ('reseau') si on ne peut pas le savoir. */
export const utilisateur = () => essayer(() => base.utilisateur());

/** -> { utilisateur, aConfirmer }. `utilisateur` est nul s'il faut d'abord confirmer l'e-mail. */
export const inscrire = (email, mdp) => essayer(() => { verifier(email = email.trim(), mdp, true); return base.inscrire(email, mdp); });

/** -> { id, email } */
export const connecter = (email, mdp) => essayer(() => { verifier(email = email.trim(), mdp, false); return base.connecter(email, mdp); });

/** Prépare une connexion Google : { url, flux } à ouvrir. En démo, { utilisateur } : c'est déjà fait.
 *  `confirmer` : e-mail du compte déjà connecté, pour le confirmer sans jamais en ouvrir un autre. */
export const preparerGoogle = ({ confirmer } = {}) => essayer(() => base.preparerGoogle(confirmer));

/** Termine la connexion avec les paramètres de l'adresse de retour. -> { nouveau } */
export const finirGoogle = (parametres) => essayer(() => base.finirGoogle(parametres));

/** Prévient la page d'origine d'un échec. */
export const annoncerGoogle = (parametres, code) => dire(parametres.get(FLUX), code);

/** Appelle fn(erreur) si cette connexion échoue dans sa fenêtre, fn(null) si elle confirme le compte. Rend l'arrêt. */
export function surRetourGoogle(flux, fn) {
  const canal = new BroadcastChannel(CANAL);
  canal.onmessage = ({ origin, data }) => {
    if (origin !== location.origin || data?.flux !== flux) return;
    if (data.code === CONFIRME) fn(null);
    else if (Object.hasOwn(ERREURS, data.code)) fn(echec(data.code));
  };
  return () => canal.close();
}
export const erreurGoogle = (cas) => echec(`google-${cas}`);

export const deconnecter = () => essayer(() => base.deconnecter());

/** Appelle fn(utilisateur ou null) à chaque changement de compte, autres onglets compris. Rend l'arrêt. */
export const surChangement = (fn) => base.surChangement(fn);

/** Demandes du compte, la plus récente d'abord. `verdict` est nul tant que l'avis n'est pas publié. */
export const mesDemandes = () => essayer(() => base.mesDemandes());

/** Efface les photos puis la demande, définitivement. Peut être relancée après un échec. */
export const supprimerDemande = (demande) => essayer(() => base.supprimerDemande(demande));

/** Vrai si l'identité vient d'être confirmée. Rejette 'equipe' ou 'efface' si ce compte ne peut pas l'être ou n'existe plus. */
export const etatSuppression = () => essayer(() => base.etatSuppression());

/** -> { motDePasse, google } : les façons de confirmer que ce compte permet. */
export const moyensDeConfirmer = () => essayer(() => base.moyens());

/** Efface les photos, puis le compte et tout le reste. `progres` reçoit { faites, total }, puis null pour le compte.
 *  Peut être relancée après un échec : ce qui est fait le reste, et un compte déjà supprimé est une réussite. */
export const supprimerCompte = (compte, progres) => essayer(() => base.supprimerCompte(compte, progres));

/** Ferme sur ce navigateur la session du compte supprimé, dans tous les onglets. */
export const oublierCompte = (compte) => essayer(() => base.oublierCompte(compte));
