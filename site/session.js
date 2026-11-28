// Compte acheteur et seul client Supabase des pages publiques. Aucun DOM, hors chargement du script.
// N'importe pas db.js, qui dépend d'ici : `compter` est laissé aux pages.
// Toute erreur levée est une `Error` au message français affichable, avec un `code` :
// 'existant', 'identifiants', 'a-confirmer', 'email', 'faible', 'trop', 'session', 'reseau', 'serveur'.
import { config } from './config.js';

export const pret = Boolean(config.supabaseUrl && config.supabaseKey);
export const MDP_MIN = 8;
const DELAI = 15000;

const erreur = (code, message, cause) => Object.assign(new Error(message, { cause }), { code });
const ERREURS = {
  existant: 'Un compte existe déjà avec cet e-mail. Connectez-vous.',
  identifiants: 'E-mail ou mot de passe incorrect.',
  'a-confirmer': 'Confirmez votre adresse depuis l’e-mail reçu, puis connectez-vous.',
  email: 'Cette adresse e-mail n’est pas acceptée. Vérifiez-la.',
  faible: 'Ce mot de passe est trop facile à deviner. Choisissez-en un plus long.',
  trop: 'Trop d’essais. Attendez quelques minutes, puis recommencez.',
  session: 'Votre session a expiré. Reconnectez-vous.',
  reseau: 'La connexion a échoué. Vérifiez votre réseau, puis réessayez.',
  serveur: 'Le service ne répond pas comme prévu. Réessayez plus tard.',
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
function traduire(e) {
  if (e?.code in ERREURS && e instanceof Error) return e;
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

let client;
export function supabase() {
  if (!pret) return Promise.reject(erreur('serveur', 'Mode démo : Supabase n’est pas branché.'));
  client ??= chargerSupabase().then((m) => {
    if (config.supabaseKey.startsWith('sb_secret_')) throw erreur('serveur', 'Clé secrète dans config.js : à retirer et à révoquer.');
    return m.createClient(config.supabaseUrl, config.supabaseKey, {
      // Jamais de session lue dans l'adresse : le fragment sert à avis.html, et un lien piégé
      // pourrait connecter au compte d'un autre. Clé distincte de celle de l'espace expert.
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'compte-acheteur' },
      global: { fetch: demander },
    });
  }).catch((e) => { client = undefined; throw e; }); // un échec réseau ne bloque pas la tentative suivante
  return client;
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
};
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
  async deconnecter() { changer(null); },
  surChangement(fn) { abonnes.add(fn); return () => abonnes.delete(fn); },
  async mesDemandes() { if (!connecte) throw echec('session'); return structuredClone(fictives); },
  async supprimerDemande({ id }) { if (!connecte) throw echec('session'); fictives = fictives.filter((d) => d.id !== id); },
};

const base = pret ? reel : demo;

/** Compte connecté sur ce navigateur, ou null. Rejette ('reseau') si on ne peut pas le savoir. */
export const utilisateur = () => essayer(() => base.utilisateur());

/** -> { utilisateur, aConfirmer }. `utilisateur` est nul s'il faut d'abord confirmer l'e-mail. */
export const inscrire = (email, mdp) => essayer(() => { verifier(email = email.trim(), mdp, true); return base.inscrire(email, mdp); });

/** -> { id, email } */
export const connecter = (email, mdp) => essayer(() => { verifier(email = email.trim(), mdp, false); return base.connecter(email, mdp); });

export const deconnecter = () => essayer(() => base.deconnecter());

/** Appelle fn(utilisateur ou null) à chaque changement de compte, autres onglets compris. Rend l'arrêt. */
export const surChangement = (fn) => base.surChangement(fn);

/** Demandes du compte, la plus récente d'abord. `verdict` est nul tant que l'avis n'est pas publié. */
export const mesDemandes = () => essayer(() => base.mesDemandes());

/** Efface les photos puis la demande, définitivement. Peut être relancée après un échec. */
export const supprimerDemande = (demande) => essayer(() => base.supprimerDemande(demande));
