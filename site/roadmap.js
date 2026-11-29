// Roadmap de l'équipe. Les droits sont tenus par schema.sql : ici on ne fait que les suivre, et rien
// d'autre que is_admin() n'est demandé pour un compte qui n'est pas admin.
import { compter } from './db.js';
import { monter } from './compte-formulaire.js';
import { enResume, mettreEnForme } from './roadmap-texte.js';
import { deconnecter, pret, supabase, surChangement, utilisateur } from './session.js';

const COLONNES = { backlog: 'Backlog', ready: 'Prêt', in_progress: 'En cours', done: 'Terminé' };
const MOBILES = ['backlog', 'ready']; // seules colonnes où le site déplace une carte, la base applique la même règle
// Une icône par colonne, au même trait : boîte, drapeau, flèche circulaire, coche dans un cercle.
const ICONES = {
  backlog: 'M3 4h18v5H3zM5 9v11h14V9M10 13h4', ready: 'M5 21V4h14l-3.5 4.5L19 13H5',
  in_progress: 'M20 12a8 8 0 1 1-2.3-5.7L20 8.5M20 3.5v5h-5', done: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM8 12.2l2.8 2.8L16 9.5',
};
// Carte venue d'une autre colonne sans place choisie : rang, en position réelle.
const ARRIVEE = { backlog: 0, ready: Infinity };
const ENVOIS = {
  backlog: { vers: 'ready', texte: 'Envoyer dans Prêt', trace: 'M7 4.5v15l12.5-7.5z' },
  ready: { vers: 'backlog', texte: 'Renvoyer dans Backlog', trace: 'M6 6h12v12H6z' },
};
const CHAMPS = { title: 'Titre', description: 'Description', status: 'Colonne', assignee_id: 'Responsable', model: 'Modèle', effort: 'Effort' };
// Agent lancé par le coordinateur : valeurs et défauts de schema.sql.
const CHOIX = {
  model: { opus: 'Opus', sonnet: 'Sonnet', haiku: 'Haiku', fable: 'Fable' },
  effort: { low: 'low', medium: 'medium', high: 'high', xhigh: 'xhigh', max: 'max' },
};
const DEFAUTS = { model: 'opus', effort: 'medium' };
const AGENTS = 5; // w1 à w5 : un worktree de plus, changer ce nombre ; au-delà de w9, aussi la liste de schema.sql
const LUS = '*'; // une colonne nommée qui manque à la base (version) ferait échouer toute la lecture
const PERIODE = 10000;
const DELAI = 15000;
const MAX = 500;
const MAX_COMMENTAIRES = 200; // par carte
const PAGE = 1000;           // lignes rendues par lecture, limite de l'API
const MARGE = 120000;        // la question est parfois écrite juste avant que la carte soit marquée bloquée
const RECUL = 60000;         // un commentaire daté d'avant le dernier lu peut arriver après lui
const LIMITES = { title: 120, description: 4000, commentaire: 4000 }; // celles de schema.sql, en caractères
const PROCHE = { title: 100, description: 3800, commentaire: 3800 };  // à partir d'ici, on affiche le compte
const PAS = 1024;    // entre deux cartes ajoutées à un bout
const ECART = 1e-6;  // en dessous, on renumérote

const $ = (s) => document.querySelector(s);
const el = (nom, texte, classe = '') => Object.assign(document.createElement(nom), { textContent: texte ?? '', className: classe });
const taille = (s) => [...s].length; // comme char_length : un emoji compte pour un
const abreger = (s, n) => { const c = [...s]; return c.length > n ? `${c.slice(0, n).join('')}…` : s; };
const date = (iso, o = { day: 'numeric', month: 'short' }) => new Date(iso).toLocaleDateString('fr-FR', o);
// Redessiné seulement si le texte change : une sélection ou le focus d'un lien y restent.
const formes = new WeakMap();
function montrerTexte(noeud, texte) {
  if ((formes.get(noeud) ?? '') === texte) return;
  formes.set(noeud, texte);
  noeud.replaceChildren(...mettreEnForme(texte));
}
const extrait = (texte) => abreger(enResume(texte), 200);
const memeJour = (d, e) => d.toDateString() === e.toDateString();
function moment(iso) {
  const [d, ici] = [new Date(iso), new Date()];
  const heure = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return { heure, jour: memeJour(d, ici) ? 'aujourd’hui' : `le ${date(iso, { day: 'numeric', month: 'long', ...(d.getFullYear() !== ici.getFullYear() && { year: 'numeric' }) })}` };
}
const quand = (iso) => `${moment(iso).jour} à ${moment(iso).heure}`;
// Année dite seulement si ce n'est pas la nôtre.
const livree = (iso) => `le ${date(iso, { day: 'numeric', month: 'short', ...(new Date(iso).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) })} à ${moment(iso).heure}`;
// Les jours et les heures seulement s'il y en a, les secondes toujours : « 1 h 04 min 09 s ».
function duree(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const parts = [[Math.floor(s / 86400), 'j'], [Math.floor(s / 3600) % 24, 'h'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 's']];
  const debut = parts.findIndex(([n], i) => n || i === 3);
  return parts.slice(debut).map(([n, u], i) => `${i ? String(n).padStart(2, '0') : n}\u00a0${u}`).join('\u00a0');
}
// La même en mots, pour le lecteur d'écran : à la minute, sans les minutes au-delà d'un jour.
function dureeEnMots(ms) {
  const m = Math.max(0, Math.floor(ms / 60000));
  const [j, h, reste] = [Math.floor(m / 1440), Math.floor(m / 60) % 24, m % 60];
  return [j && pluriel(j, 'jour'), h && pluriel(h, 'heure'), !j && reste && pluriel(reste, 'minute')].filter(Boolean).join(' ') || 'moins d’une minute';
}
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const erreur = (code, message, cause) => Object.assign(new Error(message, { cause }), { code });

// ---------- Base ----------

const REFUS = {
  assigne_non_admin: 'Cette personne n’est plus admin : choisissez-en une autre.',
  deplacement_interdit: 'Seul le coordinateur déplace une carte En cours ou Terminé.',
  limite_commentaires: `Cette carte a déjà ${MAX_COMMENTAIRES} commentaires, c’est le maximum.`,
  limite_taches: `La roadmap est pleine (${MAX} cartes). Supprimez-en avant d’en créer.`,
};
const ABSENTE = 'Cette carte n’existe plus : elle a été supprimée ailleurs.';
const FIGEE = 'Déplacée par le coordinateur.';
const PLUS_ADMIN = 'Votre compte n’est plus dans la liste des admins : il ne peut pas être responsable. Choisissez une autre personne, ou « Personne ».';
const ENREGISTREE = 'Carte enregistrée.';
const DEPASSE = 'Elle vient d’être changée ailleurs.';
const PARTIE = 'Elle a été déplacée ou supprimée ailleurs.';

// Codes de la base propres aux commentaires.
const REFUS_COMMENTAIRE = {
  23503: ABSENTE, 42501: 'La base l’a refusé : votre compte n’est peut-être plus admin.',
  23502: 'Il est vide.', 23514: `Il est vide, ou dépasse ${LIMITES.commentaire} caractères.`,
};

async function demander(requete, refus = {}) {
  const sb = await supabase();
  const { data, error, status } = await requete(sb).abortSignal(AbortSignal.timeout(DELAI));
  if (!error) return data;
  // 401 : jeton refusé, ou session perdue et appel parti en anonyme.
  if (status === 401) {
    await sb.auth.signOut({ scope: 'local' });
    throw erreur('session', 'Votre session a expiré. Reconnectez-vous.', error);
  }
  if (!status) throw erreur('reseau', 'La connexion a échoué. Vérifiez votre réseau, puis réessayez.', error);
  console.error(error);
  if (error.message in REFUS) throw erreur('refus', REFUS[error.message], error);
  if (error.code in refus) throw erreur(error.code, refus[error.code], error);
  if (error.code === '23503') throw erreur('refus', REFUS.assigne_non_admin, error); // compte supprimé entre-temps
  if (['42501', '23514', 'P0001'].includes(error.code)) throw erreur('refus', 'La base a refusé cette modification.', error);
  throw erreur('serveur', 'Le service ne répond pas comme prévu. Réessayez plus tard.', error);
}

const reel = {
  estAdmin: async () => await demander((sb) => sb.rpc('is_admin')) === true,
  admins: () => demander((sb) => sb.rpc('list_admins')),
  taches: () => demander((sb) => sb.from('tasks').select(LUS).order('position')),
  creer: async (v) => (await demander((sb) => sb.from('tasks').insert(v).select(LUS)))[0],
  // `si` : n'écrit que si la carte a encore ces valeurs. Rien en retour : elle a changé, n'existe plus,
  // ou l'accès a été retiré.
  modifier: async (id, v, si) => (await demander((sb) => sb.from('tasks').update(v).match({ id, ...si }).select(LUS)))[0],
  supprimer: async (id) => (await demander((sb) => sb.from('tasks').delete().eq('id', id).select('id'))).length > 0,
  // Du plus ancien au plus récent. La base n'en modifie ni n'en efface aucun : on ne relit que la suite.
  commentaires: (depuis) => demander((sb) => {
    const q = sb.from('task_comments').select(LUS);
    return (depuis ? q.gte('created_at', depuis) : q).order('created_at').order('id').limit(PAGE);
  }),
  // L'auteur et l'heure viennent de la base.
  commenter: async (id, body) => (await demander((sb) => sb.from('task_comments').insert({ task_id: id, body }).select(LUS), REFUS_COMMENTAIRE))[0],
};

// Mode démo : cartes fictives en mémoire, oubliées au rechargement.
const fictives = new Map();
const fictifs = []; // commentaires
const demo = {
  estAdmin: async () => true,
  admins: async () => [{ user_id: moi.id, email: moi.email }, { user_id: 'fictif', email: 'camille@example.org' }],
  taches: async () => structuredClone([...fictives.values()]),
  async creer(v) {
    const maintenant = new Date().toISOString();
    const t = { id: crypto.randomUUID(), description: null, status: 'backlog', assignee_id: null, agent: null, report: null, version: null, blocked: false, blocked_at: null, started_at: null, ...DEFAUTS, created_by: moi?.id ?? null, created_at: maintenant, updated_at: maintenant, completed_at: null, ...v };
    if (t.status === 'done') t.completed_at = maintenant;
    fictives.set(t.id, t);
    return structuredClone(t);
  },
  async modifier(id, v, si) {
    const t = fictives.get(id);
    if (!t || Object.keys(si).some((c) => t[c] !== si[c])) return undefined;
    const avant = t.status;
    Object.assign(t, v, { updated_at: new Date().toISOString() });
    if (t.status !== avant) t.completed_at = t.status === 'done' ? t.updated_at : null;
    return structuredClone(t);
  },
  supprimer: async (id) => fictives.delete(id),
  commentaires: async (depuis) => structuredClone(fictifs.filter((c) => !depuis || c.created_at >= depuis)),
  async commenter(id, body) {
    if (!fictives.has(id)) throw erreur('23503', ABSENTE);
    const c = { id: crypto.randomUUID(), task_id: id, author_id: moi.id, author_email: moi.email, author_agent: null, body, created_at: new Date().toISOString() };
    fictifs.push(c);
    return structuredClone(c);
  },
};
const base = pret ? reel : demo;

// ---------- État ----------

let moi = null;          // compte affiché
let formulaire = null;   // formulaire de compte monté
let tour = 0;            // annule ce qui vient d'un compte ou d'un affichage dépassé
let vue = 'attente';
let serveur = new Map(); // dernières cartes connues de la base
let taches = new Map();  // cartes affichées : déplacements en cours compris
let charge = false;
let personnes = null;    // admins, ou null si inconnus
let fiche = null;        // carte ouverte : { id (null : nouvelle), cle, carte, origine, recu, annonce, suivis }
let enregistre = false;
let fermeture = false;   // la carte ouverte se ferme parce qu'on l'a voulu
let glisse = null;       // carte tenue à la souris
let garde = null;        // saisie mise de côté quand la session expire : { compte, brouillons, ebauches, incertains }
let commentaires = new Map(); // carte -> commentaires connus, triés
let fil = 'attente';     // lecture des commentaires : attente, lue, panne, vieux
let ebauches = new Map(); // carte -> commentaire écrit mais pas envoyé
let envois = new Set();  // cartes dont un commentaire part
let incertains = new Map(); // carte -> commentaire dont la réponse s'est perdue : peut-être écrit

const trier = (a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id);
const bloquee = (t) => t.blocked === true && t.status !== 'done';
// Une personne a répondu depuis le blocage, et rien n'a suivi : l'agent doit lire (jaune). Sinon quelqu'un doit répondre (rouge).
function reponseDe(t) {
  const c = bloquee(t) ? fils(t.id).at(-1) : null;
  return c && !c.author_agent && Date.parse(c.created_at) >= Date.parse(t.blocked_at) ? c : null;
}
const urgence = (t) => (!bloquee(t) ? 0 : reponseDe(t) ? 1 : 2);
// À l'écran seulement, les positions ne changent pas : question en tête, puis réponse à lire, dernière livraison en haut de Terminé.
const livraison = (t) => Date.parse(t.completed_at ?? '') || 0;
const pourEcran = (a, b) => urgence(b) - urgence(a) || (a.status === 'done' ? livraison(b) - livraison(a) : 0);
// Une carte passe devant celles qui l'entourent à l'écran : les rouges entre elles, les jaunes, les autres.
const voisines = (t) => cartes(t.status).filter((x) => urgence(x) === urgence(t));
const cartes = (colonne) => [...taches.values()].filter((t) => t.status === colonne).sort(trier);

function montrer(nom) {
  vue = nom;
  for (const s of document.querySelectorAll('[data-vue]')) s.hidden = s.dataset.vue !== nom;
  $('#sortir').hidden = nom === 'connexion' || nom === 'attente' || !moi;
  $('#outils').hidden = nom !== 'tableau';
  if (nom !== 'attente') $(`[data-vue=${nom}] h1`).focus();
}

let minuteurMessage;
function dire(message = '') {
  clearTimeout(minuteurMessage);
  $('#message').textContent = message;
  if (message) minuteurMessage = setTimeout(() => { $('#message').textContent = ''; }, 5000);
}
function alerter(message = '') {
  if (message) dire();
  $('#souci').hidden = !message;
  $('#erreur').textContent = message;
}

if (!pret) {
  const ilYA = (minutes) => new Date(Date.now() - minutes * 60000).toISOString();
  [['backlog', 'Exemple fictif : imprimer un avis en une page'], ['backlog', 'Exemple fictif : traduire l’accueil', { description: 'En anglais d’abord, pour les acheteurs étrangers.', model: 'sonnet', effort: 'high' }],
    ['ready', 'Exemple fictif : prévenir quand une photo est floue', { description: 'Avant l’envoi, sur le téléphone, sans bloquer la personne.' }], ['ready', 'Exemple fictif : relire la mention RGPD', { assignee_id: 'fictif' }],
    ['in_progress', 'Exemple fictif : page roadmap', { agent: 'w2', started_at: ilYA(64) }],
    ['done', 'Exemple fictif : aperçu des risques à une adresse', { agent: 'w3', version: '0.1.0', report: 'Fusionné dans main.\nTests passés sur mobile et bureau.' }],
  ].forEach(([status, title, plus], i) => demo.creer({ status, title, position: (i + 1) * PAS, created_by: null, ...plus }));
  const id = crypto.randomUUID();
  demo.creer({ id, status: 'in_progress', title: 'Exemple fictif : envoyer l’avis en PDF', agent: 'w4', position: 20 * PAS, created_by: null, blocked: true, blocked_at: ilYA(25), started_at: ilYA(40) });
  [['Exemple fictif : faut-il garder les photos dans le PDF ?\nOption A : toutes. Option B : les trois utiles à l’avis (recommandée).', 25, { author_agent: 'w4' }],
    ['Exemple fictif : à mon avis B, le fichier reste léger.', 8, { author_id: 'fictif', author_email: 'camille@example.org' }],
  ].forEach(([body, age, auteur], i) => fictifs.push({ id: `fictif-${i}`, task_id: id, author_id: null, author_email: null, author_agent: null, body, created_at: ilYA(age), ...auteur }));
}
// Plusieurs gestes peuvent échouer d'un coup : aucun n'est tu.
const completer = (message) => alerter([$('#erreur').textContent, message].filter(Boolean).join(' '));

// ---------- Compte ----------

// Rien du compte précédent ne reste dans la page. `garder` : la session a expiré, la saisie attend
// en mémoire que le même compte se reconnecte.
function vider(garder = false) {
  if (garder && moi && vue === 'tableau') {
    // Une saisie mise de côté et pas encore rendue reste en attente.
    const brouillons = [...(fiche && (modifies().length || ebauches.has(fiche.id)) ? [{ ...fiche, valeurs: lireFiche() }] : []), ...(garde?.brouillons ?? [])];
    // Un envoi en cours a pu aboutir : on regardera avant de le refaire.
    const peutEtre = new Map([...incertains, ...[...envois].map((id) => [id, ebauches.get(id)?.trim()])]);
    garde = { compte: moi.id, brouillons, ebauches, incertains: peutEtre };
    allegerGarde();
  } else if (!garder) garde = null;
  tour++;
  moi = fiche = glisse = personnes = null;
  charge = enregistre = false;
  serveur = new Map();
  taches = new Map();
  commentaires = new Map();
  ebauches = new Map();
  envois = new Set();
  incertains = new Map();
  fil = 'attente';
  dernier = lectureFil = null;
  $('#email').textContent = $('#fraicheur').textContent = $('#t-confirmer').textContent = $('#d-confirmer').textContent = '';
  dire();
  alerter();
  if ($('#confirmer').open) $('#confirmer').close('');
  if ($('#fiche').open) $('#fiche').close();
  viderFiche();
  dessiner();
}

function allegerGarde() {
  if (garde && !garde.brouillons.length && !garde.ebauches.size) garde = null;
}

function demanderConnexion(raison = '', garder = false) {
  vider(garder);
  $('#raison').textContent = raison;
  montrer('connexion');
  formulaire ??= monter($('#formulaire-compte'), {
    surConnecte(u, { nouveau }) {
      formulaire = null;
      if (nouveau) compter('compte_cree');
      ouvrir(u);
    },
  });
}

function refuser() {
  const u = moi;
  vider();
  moi = u;
  montrer('refus');
}

function ouvrir(u) {
  if (moi?.id === u.id) return;
  const reprise = garde?.compte === u.id ? garde : null;
  vider();
  garde = reprise;
  formulaire?.demonter();
  formulaire = null;
  moi = u;
  entrer();
}

async function entrer() {
  const n = ++tour;
  montrer('attente');
  try {
    const admin = await base.estAdmin();
    if (n !== tour) return;
    if (!admin) return refuser();
  } catch (e) {
    if (n !== tour && !(e.code === 'session' && !moi)) return;
    if (e.code === 'session') return demanderConnexion(e.message, true);
    $('#panne').textContent = e.message;
    return montrer('panne');
  }
  $('#email').textContent = moi.email;
  if (garde) {
    ({ ebauches, incertains } = garde);
    garde.ebauches = new Map();
    allegerGarde();
  }
  montrer('tableau');
  dessiner();
  chargerPersonnes();
  charger();
  lireVersion();
}

// Rouvre la carte dont la saisie attendait une reconnexion, même supprimée entre-temps. Une autre carte
// est déjà ouverte : ce sera à sa fermeture.
function reprendre() {
  const brouillon = garde?.brouillons[0];
  if (!brouillon || !charge || fiche) return;
  ouvrirFiche(brouillon.id, brouillon);
  garde.brouillons.shift();
  allegerGarde();
}

async function demarrer() {
  montrer('attente');
  try {
    const u = await utilisateur();
    if (moi || formulaire) return; // l'état a changé entre-temps
    if (u) ouvrir(u); else demanderConnexion();
  } catch (e) {
    $('#panne').textContent = e.message;
    montrer('panne');
  }
}

// ---------- Lectures et écritures ----------

let lecture = 0;     // numéro de la dernière lecture lancée
let lectures = 0;    // lectures en cours
let version = 0;     // change à chaque écriture : une lecture lancée avant est périmée
let attente = 0;     // écritures pas encore finies
let lot = 0;         // change à chaque échec : les écritures suivantes, calculées avant lui, sont annulées
let file = Promise.resolve();

// Rend true si l'écran montre l'état de la base.
async function charger() {
  const [n, l, v] = [tour, ++lecture, version];
  lectures++;
  try {
    const recues = await base.taches();
    // Un admin déchu ne lit plus rien, sans erreur : une liste vide se vérifie.
    const admin = recues.length > 0 || await base.estAdmin();
    if (n !== tour) return false;
    if (!admin) { refuser(); return false; }
    if (l !== lecture || attente || v !== version) return false; // une autre lecture suit
    for (const t of recues) caler(Date.parse(t.updated_at) - Date.now()); // écrite par la base, donc passée
    serveur = new Map(recues.map((t) => [t.id, t]));
    taches = new Map(serveur);
    charge = true;
    $('#fraicheur').textContent = `· à jour à ${new Date().toLocaleTimeString('fr-FR')}`;
    $('#fraicheur').className = '';
    dessiner();
    montrerChoix();
    synchroniser();
    reprendre();
    rendreEbauches();
    chargerCommentaires();
    return true;
  } catch (e) {
    if (e.code === 'session') { if (n === tour || !moi) demanderConnexion(e.message, true); return false; }
    if (n !== tour) return false;
    $('#fraicheur').textContent = charge ? '· actualisation impossible, dernières cartes connues' : `· les cartes n’ont pas pu être chargées. ${e.message}`;
    $('#fraicheur').className = 'vieux';
    return false;
  } finally {
    lectures--;
  }
}

async function chargerPersonnes() {
  const n = tour;
  try {
    const recues = await base.admins();
    if (n !== tour) return;
    personnes = recues;
    dessiner();
    if (!fiche) return;
    remplirPersonnes(champs().assignee_id.value);
    dessinerFixe(fiche.carte);
    verifierMoi();
  } catch (e) {
    if (e.code === 'session' && n === tour) demanderConnexion(e.message, true);
  }
}

// Une écriture à la fois, dans l'ordre. Après un échec, l'écran revient à l'état de la base.
function ecrire(action) {
  const [n, l] = [tour, lot];
  attente++;
  version++;
  const resultat = file.then(async () => {
    if (n !== tour || l !== lot) throw erreur('annule', '');
    await action();
  }).catch((e) => {
    if (e.code !== 'annule') lot++;
    if (e.code === 'session' && (n === tour || !moi)) demanderConnexion(e.message, true);
    throw e;
  }).finally(() => {
    attente--;
    version++;
    if (attente || n !== tour) return;
    taches = new Map(serveur);
    dessiner();
    charger();
  });
  file = resultat.catch(() => {});
  return resultat;
}

async function modifier(id, valeurs, si) {
  const n = tour;
  const t = await base.modifier(id, valeurs, si);
  if (t && n === tour) serveur.set(id, t);
  return t;
}

// ---------- Priorité ----------

// Place à l'indice donné dans une liste triée. Trop serré : les suivantes descendent juste assez.
// Un peu de hasard : deux admins au même instant ne tombent pas sur la même position.
// `decalees` va du bas vers le haut : l'ordre reste juste même si l'écriture s'arrête en route.
const hasard = () => 0.5 + Math.random() / 2;
function placer(liste, indice) {
  const [avant, apres] = [liste[indice - 1]?.position, liste[indice]?.position];
  if (avant === undefined) return { position: apres === undefined ? PAS * hasard() : apres - PAS * hasard(), decalees: [] };
  if (apres === undefined) return { position: avant + PAS * hasard(), decalees: [] };
  const milieu = avant + (apres - avant) * (0.25 + hasard() / 3);
  if (apres - avant >= ECART && milieu > avant && milieu < apres) return { position: milieu, decalees: [] };
  const position = avant + hasard();
  const decalees = [];
  let p = position;
  for (const t of liste.slice(indice)) {
    if (t.position >= p + ECART) break;
    decalees.unshift({ id: t.id, position: p += hasard() });
  }
  return { position, decalees };
}

const reserve = (colonne) => `Seul le coordinateur place une carte dans ${COLONNES[colonne]}.`;
// `indice` : rang voulu dans la colonne, la carte elle-même non comptée.
function deplacer(id, colonne, indice) {
  const t = taches.get(id);
  if (!t) return;
  if (!MOBILES.includes(t.status)) return signaler(id, `« ${t.title} » : ${FIGEE.toLowerCase()}`);
  if (!MOBILES.includes(colonne)) return dire(reserve(colonne));
  const liste = cartes(colonne).filter((x) => x.id !== id);
  const rang = Math.max(0, Math.min(indice, liste.length));
  if (t.status === colonne && cartes(colonne).indexOf(t) === rang) return;
  const { position, decalees } = placer(liste, rang);
  const valeurs = t.status === colonne ? { position } : { status: colonne, position };
  for (const d of decalees) taches.set(d.id, { ...taches.get(d.id), position: d.position });
  taches.set(id, { ...t, ...valeurs });
  alerter();
  if (fiche?.id === id) $('[data-erreur]').textContent = '';
  dessiner();
  noeuds.get(id)?.li.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  dire(`« ${t.title} » : ${COLONNES[colonne]}, ${cartes(colonne).sort(pourEcran).findIndex((x) => x.id === id) + 1} sur ${liste.length + 1}.`);
  const n = tour;
  ecrire(async () => {
    for (const d of decalees) await modifier(d.id, { position: d.position }, { status: colonne });
    if (!await modifier(id, valeurs, { status: t.status })) throw erreur('absente', PARTIE);
  }).catch((e) => {
    if (n !== tour) return;
    signaler(id, `Le déplacement de « ${t.title} » n’a pas été enregistré. ${e.code === 'annule' ? 'Refaites-le.' : e.message}`);
  });
}

// La fiche ouverte couvre les annonces de la page : le souci s'y dit.
function signaler(id, message) {
  if (fiche?.id === id) $('[data-erreur]').textContent = message; else completer(message);
}
function bouger(id, geste) {
  const t = taches.get(id);
  if (!t) return signaler(id, ABSENTE);
  const pas = { monter: -1, descendre: 1 }[geste];
  if (pas) {
    const groupe = voisines(t);
    const voisine = groupe[groupe.indexOf(t) + pas];
    if (voisine) deplacer(id, t.status, cartes(t.status).filter((x) => x !== t).indexOf(voisine) + (pas > 0 ? 1 : 0));
  } else deplacer(id, geste, ARRIVEE[geste]);
}

// ---------- Tableau ----------

let refusee = null; // colonne survolée où le site ne pose pas de carte
const zones = new Map(); // colonne -> { section, liste, nombre, vide }
const agents = el('span', '', 'agents'); // en-tête de En cours
agents.setAttribute('role', 'img');
const noeuds = new Map(); // carte -> { li, signature } : une carte inchangée garde son élément

function icone(trace) {
  const [svg, path] = ['svg', 'path'].map((n) => document.createElementNS('http://www.w3.org/2000/svg', n));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', trace);
  svg.append(path);
  return svg;
}
for (const [cle, nom] of Object.entries(COLONNES)) {
  const section = el('section', '', 'colonne');
  const h2 = el('h2', nom);
  h2.id = `c-${cle}`;
  section.setAttribute('aria-labelledby', h2.id);
  const nombre = el('span', '', 'nombre');
  h2.prepend(icone(ICONES[cle]));
  h2.append(...(cle === 'in_progress' ? [agents] : []), nombre);
  const liste = el('ol', '', 'cartes');
  liste.setAttribute('aria-labelledby', h2.id);
  const vide = el('p', 'Aucune carte.', 'vide');
  section.append(h2, ...(MOBILES.includes(cle) ? [] : [el('p', 'Cartes déplacées par le coordinateur.', 'lecteur')]), ...(cle === 'backlog' ? [$('#ajouter')] : []), liste, vide);
  $('#colonnes').append(section);
  zones.set(cle, { section, liste, nombre, vide });
  if (MOBILES.includes(cle)) {
    section.addEventListener('dragover', (e) => { if (glisse) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; viser(cle, e.clientY); } });
    section.addEventListener('drop', (e) => { if (glisse) { e.preventDefault(); lacher(cle); } });
  } else section.addEventListener('dragover', () => { if (glisse) { viserRien(); refusee = cle; } });
}
document.addEventListener('dragover', () => { refusee = null; }, true);

function nomDe(id) {
  if (!personnes) return 'nom non chargé';
  const p = personnes.find((x) => x.user_id === id);
  return p ? p.email.split('@')[0] : 'Ancien admin';
}

const estMoi = (id) => Boolean(id) && id === moi?.id;
const emailDe = (id) => (estMoi(id) ? moi.email : personnes?.find((p) => p.user_id === id)?.email) ?? '';
const responsable = (id) => (estMoi(id) ? 'Vous' : id ? nomDe(id) : '');
// Le nom court à l'écran, l'e-mail complet en infobulle et au lecteur d'écran.
function dessinerResponsable({ assignee_id: id }) {
  if (!id) return el('p', 'Sans responsable', 'qui');
  const [p, nom, email] = [el('p', 'Responsable : ', 'qui'), el('strong'), emailDe(id)];
  nom.append(el('span', responsable(id)));
  if (email) {
    nom.title = email;
    if (!estMoi(id)) nom.firstChild.setAttribute('aria-hidden', 'true');
    nom.append(el('span', estMoi(id) ? ` (${email})` : email, 'lecteur'));
  }
  p.append(nom);
  return p;
}

// L'agent qui y travaille ; une fois terminée, la version du site qui la contient.
const marque = (t) => (t.status === 'done' ? t.version && `v${t.version}` : t.agent && `Agent ${t.agent}`);

// Modèle et effort, dits seulement s'ils diffèrent du défaut. La base peut ne pas encore les avoir.
const nomChoix = (c, v) => CHOIX[c][v] ?? v;
const reglage = (t) => (Object.keys(CHOIX).some((c) => versChamp(t, c) !== DEFAUTS[c]) ? Object.keys(CHOIX).map((c) => nomChoix(c, versChamp(t, c))).join('\u00a0·\u00a0') : '');

function dessinerCarte(t) {
  const li = el('li', '', 'carte');
  li.dataset.id = t.id;
  li.draggable = MOBILES.includes(t.status);
  const lien = Object.assign(el('a', t.title), { href: '#', draggable: false, id: `t-${t.id}` });
  lien.setAttribute('role', 'button');
  const h3 = el('h3');
  h3.append(lien);
  const posee = bloquee(t) && (reponseDe(t) ?? questionDe(t));
  if (bloquee(t)) {
    li.classList.add('bloquee');
    li.classList.toggle('repondue', Boolean(reponseDe(t)));
    li.append(question(t));
  }
  const infos = [marque(t), t.completed_at && `Livrée ${livree(t.completed_at)}`, reglage(t)].filter(Boolean).join(' · ');
  const tete = el('div', '', 'tete');
  tete.append(h3, ...(li.draggable ? [boutonEnvoi(t, lien)] : []));
  li.append(tete, ...(posee ? [el('p', extrait(posee.body), 'extrait posee')] : []), ...(t.description ? [el('p', extrait(t.description), 'extrait')] : []), ...dessinerTemps(t), dessinerResponsable(t), ...(infos ? [el('p', infos, 'qui')] : []), ...echanges(t));
  return li;
}

// ---------- Temps écoulé ----------

// Écart entre l'horloge de la base et celle du navigateur, en ms. Une horloge juste à une seconde près n'est pas touchée.
let decalage = 0;
const heureBase = () => Date.now() + decalage;
function caler(min, max = Infinity) {
  if (pret && min <= max) decalage = Math.ceil(Math.min(Math.max(decalage, min), max));
}
// L'instant du passage En cours, ou NaN : départ inconnu, rien n'est affiché.
const debutDe = (t) => (t.status === 'in_progress' ? Date.parse(t.started_at ?? '') : NaN);
// Comptés en secondes entières : toutes les cartes changent au même instant, aucune seconde n'est sautée.
const ecouleDepuis = (debut) => Math.floor(heureBase() / 1000) * 1000 - Math.floor(debut / 1000) * 1000;
function dessinerTemps(t) {
  const debut = debutDe(t);
  if (Number.isNaN(debut)) return [];
  const [p, chiffres, mots] = [el('p', '', 'qui temps'), el('strong', duree(ecouleDepuis(debut))), el('span', dureeEnMots(ecouleDepuis(debut)), 'lecteur')];
  p.dataset.debut = debut;
  p.title = `En cours depuis ${quand(t.started_at)}`;
  chiffres.setAttribute('aria-hidden', 'true');
  p.append('Temps écoulé : ', chiffres, mots);
  return [p];
}
// Seuls les chiffres changent, la carte n'est pas redessinée. Sans carte à compter, page cachée ou quittée : arrêt.
let minuteurTemps;
function battre() {
  clearTimeout(minuteurTemps);
  if (document.hidden || vue !== 'tableau') return;
  let actif = false;
  for (const { li } of noeuds.values()) {
    const p = li.querySelector('.temps');
    if (!p) continue;
    actif = true;
    const ecoule = ecouleDepuis(Number(p.dataset.debut));
    for (const [noeud, texte] of [[p.children[0], duree(ecoule)], [p.children[1], dureeEnMots(ecoule)]]) if (noeud.textContent !== texte) noeud.firstChild.data = texte;
  }
  if (actif) minuteurTemps = setTimeout(battre, 1000 - heureBase() % 1000);
}
document.addEventListener('visibilitychange', battre);

const depuis = (t) => (t.blocked_at ? `depuis ${memeJour(new Date(t.blocked_at), new Date()) ? moment(t.blocked_at).heure : quand(t.blocked_at)}` : '');
// La question posée : dernier commentaire d'un agent ou du coordinateur depuis le blocage.
const questionDe = (t) => fils(t.id).findLast((c) => c.author_agent && Date.parse(c.created_at) >= Date.parse(t.blocked_at) - MARGE);
// Qui demande, et qui doit répondre.
function demande(t) {
  const agent = questionDe(t)?.author_agent ?? t.agent;
  const id = t.assignee_id;
  const cible = estMoi(id) ? 'à vous' : id && !personnes ? 'au responsable' : emailDe(id) ? `à ${responsable(id)}` : 'à un admin';
  const source = agent === 'coordinateur' ? ' du coordinateur' : agent ? ` de l’agent ${agent}` : t.status === 'in_progress' ? ' de l’agent' : '';
  return `Question${source} ${cible}`;
}
const suite = (t) => (depuis(t) ? `, ${depuis(t)}` : '');
// Ce que dit une carte bloquée, rouge ou jaune : le début est en gras.
function blocage(t) {
  const c = reponseDe(t);
  if (!c) return [demande(t), suite(t)];
  const lecteur = (questionDe(t)?.author_agent ?? t.agent) === 'coordinateur' ? 'le coordinateur' : 'l’agent';
  return [estMoi(c.author_id) ? 'Votre réponse' : `Réponse de ${c.author_email?.split('@')[0] || 'l’équipe'}`,
    `${memeJour(new Date(c.created_at), new Date()) ? ` à ${moment(c.created_at).heure}` : ` ${quand(c.created_at)}`}, ${lecteur} va la lire`];
}
function question(t) {
  const p = el('p', '', 'question');
  const [debut, fin] = blocage(t);
  p.append(el('strong', debut), fin);
  return p;
}
// En haut de page : les questions que le compte connecté doit trancher, la plus ancienne d'abord.
let signatureRappel = '';
function dessinerRappel() {
  const miennes = [...taches.values()].filter((t) => urgence(t) === 2 && estMoi(t.assignee_id)).sort((a, b) => (Date.parse(a.blocked_at) || 0) - (Date.parse(b.blocked_at) || 0));
  const signature = JSON.stringify(miennes.map((t) => [t.id, t.title]));
  if (signature === signatureRappel) return;
  signatureRappel = signature;
  const zone = $('#rappel');
  const focus = zone.contains(document.activeElement);
  const bouton = (t, texte) => {
    const b = Object.assign(el('button', texte), { type: 'button', title: t.title });
    b.addEventListener('click', () => repondre(t.id));
    return b;
  };
  zone.replaceChildren(...(miennes.length === 1 ? [bouton(miennes[0], '1 question vous attend')]
    : miennes.length ? [el('strong', `${miennes.length} questions vous attendent`), ...miennes.map((t) => bouton(t, abreger(t.title, 40)))] : []));
  if (focus) (zone.querySelector('button') ?? $('[data-vue=tableau] h1')).focus({ preventScroll: true });
}
// La carte, ouverte sur sa discussion.
function repondre(id) {
  noeuds.get(id)?.li.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  ouvrirFiche(id);
  if (fiche?.id !== id) return;
  champs().commentaire.focus({ preventScroll: true });
  $('[data-discussion]').scrollIntoView({ block: 'start' });
}
// Ce que la carte dit de sa discussion.
function echanges(t) {
  const [nb, neufs] = [fils(t.id).length, nouveaux(t.id)];
  const p = el('p', nb ? pluriel(nb, 'commentaire') : '', 'qui');
  if (neufs) p.append(', ', el('strong', `${neufs} ${neufs > 1 ? 'nouveaux' : 'nouveau'}`));
  if (ebauches.has(t.id)) p.append(...(nb ? [' · '] : []), el('strong', 'Commentaire non envoyé'));
  return p.childNodes.length && p.textContent ? [p] : [];
}
function boutonEnvoi(t, lien) {
  const { texte, trace } = ENVOIS[t.status];
  const bouton = Object.assign(el('button', '', 'envoi-carte'), { type: 'button', title: texte });
  bouton.append(icone(trace));
  bouton.setAttribute('aria-label', texte);
  bouton.setAttribute('aria-describedby', `${lien.id} aide`);
  bouton.setAttribute('aria-keyshortcuts', 'Shift+ArrowUp Shift+ArrowDown Shift+ArrowLeft Shift+ArrowRight');
  return bouton;
}

// La carte tenue à la souris reste en place : on redessine ensuite.
function dessiner() {
  if (glisse) return;
  let focus = document.activeElement;
  lus = lireLus();
  for (const id of noeuds.keys()) if (!taches.has(id)) { noeuds.get(id).li.remove(); noeuds.delete(id); }
  for (const [colonne, z] of zones) {
    const liste = cartes(colonne).sort(pourEcran);
    liste.forEach((t, i) => {
      const signature = JSON.stringify([t.title, t.description, responsable(t.assignee_id), emailDe(t.assignee_id), marque(t), reglage(t), t.completed_at && livree(t.completed_at), Number.isNaN(debutDe(t)) || [t.started_at, quand(t.started_at)], ENVOIS[t.status]?.vers,
        bloquee(t) && [blocage(t), Boolean(reponseDe(t)), (reponseDe(t) ?? questionDe(t))?.body], fils(t.id).length, nouveaux(t.id), ebauches.has(t.id)]);
      let n = noeuds.get(t.id);
      if (n?.signature !== signature) {
        const li = dessinerCarte(t);
        if (n) focus = remplacer(n.li, li, focus);
        noeuds.set(t.id, n = { li, signature });
      }
      if (z.liste.children[i] !== n.li) z.liste.insertBefore(n.li, z.liste.children[i] ?? null);
    });
    z.nombre.textContent = charge ? liste.length : '';
    z.vide.hidden = !charge || liste.length > 0;
  }
  battre();
  dessinerAgents();
  dessinerRappel();
  dessinerPlace();
  if (focus !== document.activeElement && focus.isConnected && document.activeElement === document.body) focus.focus({ preventScroll: true });
}
// Un agent travaille s'il a une carte En cours non bloquée.
function dessinerAgents() {
  const actifs = Math.min(AGENTS, new Set(cartes('in_progress').filter((t) => t.agent && !bloquee(t)).map((t) => t.agent)).size);
  const texte = `${pluriel(actifs, 'agent')} au travail sur ${AGENTS}`;
  agents.hidden = !charge;
  agents.textContent = `${actifs}/${AGENTS}`;
  agents.className = `agents ${actifs === AGENTS ? 'tous' : actifs >= AGENTS / 2 ? 'moitie' : ''}`.trim();
  agents.title = texte;
  agents.setAttribute('aria-label', texte);
}
// Rend l'élément qui a le focus : la carte peut encore changer de colonne.
function remplacer(ancien, neuf, focus) {
  const geste = ancien.contains(focus) ? focus.tagName : null;
  ancien.replaceWith(neuf);
  if (!geste) return focus;
  const suite = neuf.querySelector(geste) ?? neuf.querySelector('a');
  suite.focus({ preventScroll: true });
  return suite;
}

// Après un envoi, autre chose arrive sous le pointeur : le second clic d'un double clic ne compte pas.
const REBOND = 500;
let envoyeA = -REBOND;
$('#colonnes').addEventListener('click', (e) => {
  if (e.timeStamp - envoyeA >= REBOND) return;
  envoyeA = e.timeStamp;
  e.preventDefault();
  e.stopPropagation();
}, true);
$('#colonnes').addEventListener('click', (e) => {
  const li = e.target.closest('.carte');
  if (!li) return;
  e.preventDefault();
  const { id } = li.dataset;
  if (e.target.closest('button')) {
    envoyeA = e.timeStamp;
    envoyerCarte(id);
  } else if (e.target.closest('a') || !String(getSelection())) ouvrirFiche(id);
});
function envoyerCarte(id) {
  const envoi = ENVOIS[taches.get(id)?.status];
  if (!envoi) return;
  bouger(id, envoi.vers);
  noeuds.get(id)?.li.querySelector('button')?.focus({ preventScroll: true });
}
$('#colonnes').addEventListener('keydown', (e) => {
  const li = e.target.closest('.carte');
  if (!li) return;
  const t = taches.get(li.dataset.id);
  if (e.repeat && e.key === 'Enter' && e.target.tagName === 'BUTTON') return e.preventDefault(); // touche tenue : un seul envoi
  if (e.key === ' ' && e.target.tagName === 'A') { e.preventDefault(); return ouvrirFiche(li.dataset.id); }
  if (!e.shiftKey || !t) return;
  const noms = Object.keys(COLONNES);
  const cible = noms.indexOf(t.status) + { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  const geste = { ArrowUp: 'monter', ArrowDown: 'descendre' }[e.key] ?? noms[cible];
  if (!geste && !e.key.startsWith('Arrow')) return;
  e.preventDefault();
  if (!MOBILES.includes(t.status)) dire(`« ${t.title} » : ${FIGEE.toLowerCase()}`);
  else if (geste) bouger(t.id, geste);
});

// Glisser-déposer.
const repere = el('li', '', 'repere');
repere.setAttribute('aria-hidden', 'true');
$('#colonnes').addEventListener('dragstart', (e) => {
  const li = e.target.closest?.('.carte');
  if (!li) return;
  glisse = li.dataset.id;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', taches.get(glisse)?.title ?? '');
  setTimeout(() => { if (glisse) li.classList.add('prise'); });
});
function viser(colonne, y) {
  for (const [c, z] of zones) z.section.classList.toggle('vise', c === colonne);
  const { liste, vide } = zones.get(colonne);
  vide.hidden = true;
  const suivante = [...liste.querySelectorAll('.carte')].find((li) => {
    if (li.dataset.id === glisse) return false;
    const r = li.getBoundingClientRect();
    return y < r.top + r.height / 2;
  }) ?? null;
  if (repere.parentNode !== liste || repere.nextSibling !== suivante) liste.insertBefore(repere, suivante);
}
function viserRien() {
  repere.remove();
  for (const z of zones.values()) z.section.classList.remove('vise');
}
function finirGlisse() {
  if (glisse) noeuds.get(glisse)?.li.classList.remove('prise');
  glisse = null;
  viserRien();
  dessiner();
}
function lacher(colonne) {
  const id = glisse;
  // Première carte encore dans cette colonne sous le repère.
  const apres = [];
  for (let li = repere.nextSibling; li; li = li.nextSibling) apres.push(li.dataset.id);
  const bonneColonne = repere.parentNode === zones.get(colonne).liste;
  finirGlisse();
  if (!taches.has(id)) return alerter(ABSENTE);
  const liste = cartes(colonne).filter((t) => t.id !== id);
  const [carte, place] = [taches.get(id), (x) => liste.findIndex((t) => t.id === x)];
  // Les bloquées sont en tête à l'écran seulement : la carte se place devant la première du même groupe sous le
  // repère ; sans elle, après la dernière du groupe, et devant la carte qui suit si l'ordre le permet.
  const groupe = liste.filter((t) => urgence(t) === urgence(carte));
  const [suivante, autre] = [apres.find((x) => groupe.some((t) => t.id === x)), apres.find((x) => place(x) >= 0)];
  if (!bonneColonne) deplacer(id, colonne, liste.length);
  else if (suivante) deplacer(id, colonne, place(suivante));
  else deplacer(id, colonne, Math.max(autre ? place(autre) : liste.length, groupe.length ? liste.indexOf(groupe.at(-1)) + 1 : 0));
}
document.addEventListener('dragend', () => {
  if (glisse && refusee) dire(reserve(refusee));
  refusee = null;
  finirGlisse();
});

// ---------- Détail ----------

const formFiche = $('#fiche form');
const champs = () => formFiche.elements;
const versChamp = (t, c) => t[c] ?? DEFAUTS[c] ?? '';
const lireFiche = () => Object.fromEntries(Object.keys(CHAMPS).map((c) => [c, champs()[c].value]));
const modifies = () => Object.keys(CHAMPS).filter((c) => champs()[c].value !== fiche.origine[c]);

function remplirPersonnes(valeur) {
  const options = (personnes ?? []).map((p) => new Option(p.email, p.user_id));
  if (valeur && !options.some((o) => o.value === valeur)) options.push(new Option(personnes ? 'Ancien admin' : valeur === moi.id ? moi.email : 'Responsable actuel', valeur));
  champs().assignee_id.replaceChildren(new Option('Personne', ''), ...options);
  champs().assignee_id.value = valeur;
}
for (const c of Object.keys(CHOIX)) champs()[c].append(...Object.entries(CHOIX[c]).map(([v, nom]) => new Option(nom, v)));
function remplirChoix(c, valeur) {
  if (![...champs()[c].options].some((o) => o.value === valeur)) champs()[c].append(new Option(valeur, valeur));
  champs()[c].value = valeur;
}
// La base n'a pas encore ces colonnes : les listes n'apparaissent pas.
function montrerChoix() {
  $('[data-choix]').hidden = serveur.size > 0 && ![...serveur.values()].some((t) => 'model' in t);
}
// Une nouvelle carte est proposée au compte qui la crée, s'il est toujours admin.
function verifierMoi() {
  const choisi = champs().assignee_id.value;
  if (!fiche || fiche.id || enregistre || !personnes || choisi !== moi.id || personnes.some((p) => p.user_id === choisi)) return;
  remplirPersonnes('');
  fiche.origine.assignee_id = '';
  $('[data-conflit]').textContent = PLUS_ADMIN;
}
function remplirColonne(valeur) {
  const libre = MOBILES.includes(valeur);
  champs().status.replaceChildren(...(libre ? MOBILES : [valeur]).map((c) => new Option(COLONNES[c], c)));
  champs().status.value = valeur;
  champs().status.disabled = enregistre || !libre;
  $('#fige').textContent = libre ? '' : FIGEE;
}
function remplir(c, valeur) {
  if (c === 'assignee_id') remplirPersonnes(valeur); else if (c === 'status') remplirColonne(valeur); else if (c in CHOIX) remplirChoix(c, valeur); else champs()[c].value = valeur;
  if (c in LIMITES) jauger(c);
}
// Ce qui serait écrit dans la base.
const aEcrire = (c) => (c === 'title' || c === 'commentaire' ? champs()[c].value.trim() : champs()[c].value || null);
// Pas de longueur maximale sur les champs : rien n'est coupé à la frappe ni au collage.
const long = (c) => taille(aEcrire(c) ?? '');
const compte = (c) => `${long(c)} caractères sur ${LIMITES[c]}${long(c) > LIMITES[c] ? ` : enlevez-en ${long(c) - LIMITES[c]}.` : '.'}`;
function jauger(c) {
  const trop = long(c) > LIMITES[c];
  const note = $(`#j-${c}`);
  note.textContent = long(c) < PROCHE[c] ? '' : compte(c);
  note.classList.toggle('trop', trop);
  champs()[c].setAttribute('aria-invalid', trop);
}
for (const c of Object.keys(LIMITES)) champs()[c].addEventListener('input', () => jauger(c));
// Plusieurs lignes collées dans le titre : la première y reste, la suite passe en tête de la description.
champs().title.addEventListener('paste', (e) => {
  const [ligne, ...suite] = (e.clipboardData?.getData('text/plain') ?? '').trim().split(/\r\n|\r|\n/);
  const reste = suite.join('\n').replace(/^\s*\n/, '');
  if (!reste || champs().title.readOnly) return;
  e.preventDefault();
  const { title, description } = champs();
  title.setRangeText(ligne.trimEnd(), title.selectionStart, title.selectionEnd, 'end');
  description.value = description.value ? `${reste}\n${description.value}` : reste;
  rediger();
  for (const c of Object.keys(LIMITES)) jauger(c);
});

function dessinerQuestion(t) {
  const [zone, texte] = [$('[data-question]'), bloquee(t) ? blocage(t).join('') : ''];
  if (zone.textContent !== texte) zone.textContent = texte;
  zone.classList.toggle('repondue', Boolean(reponseDe(t)));
}
function dessinerFixe(t) {
  $('[data-rendu]').hidden = !t.report;
  montrerTexte($('[data-rendu-texte]'), t.report ?? '');
  dessinerQuestion(t);
  const jour = { day: 'numeric', month: 'long', year: 'numeric' };
  $('[data-agent]').textContent = marque(t) || '';
  $('[data-dates]').textContent = !t.id ? '' : [`créée le ${date(t.created_at, jour)}${t.created_by && personnes ? ` par ${nomDe(t.created_by)}` : ''}`,
    t.completed_at && `livrée le ${date(t.completed_at, jour)} à ${moment(t.completed_at).heure}`].filter(Boolean).join(' · ');
}
// Une description déjà écrite se lit mise en forme ; « Modifier » montre le champ, qui garde le texte brut.
function dessinerDescription() {
  const texte = champs().description.value;
  const lire = Boolean(fiche?.id) && !fiche.redige && texte.trim() !== '';
  const fixe = tenir();
  $('[data-lecture]').hidden = !lire;
  $('[data-redaction]').hidden = lire;
  montrerTexte($('[data-description]'), lire ? texte : '');
  fixe();
}
function rediger() {
  if (!fiche || fiche.redige) return;
  fiche.redige = true;
  dessinerDescription();
}
for (const e of ['focus', 'input']) champs().description.addEventListener(e, rediger);
$('[data-modifier]').addEventListener('click', () => { rediger(); champs().description.focus(); });
// Ce qui est au-dessus change de hauteur : le champ où l'on écrit ne bouge pas à l'écran.
function tenir() {
  const [boite, actif] = [$('#fiche'), document.activeElement];
  if (!boite.contains(actif) || actif === boite || $('[data-fil]').contains(actif)) return () => {};
  const avant = actif.getBoundingClientRect().top;
  return () => { if (actif.getClientRects().length) boite.scrollTop += actif.getBoundingClientRect().top - avant; };
}

// Monter et descendre, tout de suite et sans souris : la carte change de rang parmi ses voisines à l'écran.
function dessinerPlace() {
  const t = fiche?.id ? taches.get(fiche.id) : null;
  const mobile = Boolean(t) && MOBILES.includes(t.status);
  $('[data-place]').hidden = !mobile;
  const liste = mobile ? cartes(t.status).sort(pourEcran) : [];
  const texte = mobile ? `${COLONNES[t.status]}, ${liste.indexOf(t) + 1} sur ${liste.length}` : '';
  if ($('[data-place-texte]').textContent !== texte) $('[data-place-texte]').textContent = texte;
  if (!mobile) return;
  const groupe = voisines(t);
  $('[data-bouger=monter]').setAttribute('aria-disabled', groupe[0] === t);
  $('[data-bouger=descendre]').setAttribute('aria-disabled', groupe.at(-1) === t);
}
for (const b of document.querySelectorAll('[data-bouger]')) b.addEventListener('click', () => { if (fiche?.id && !enregistre) bouger(fiche.id, b.dataset.bouger); });

function viderFiche() {
  formFiche.reset();
  for (const c of Object.keys(LIMITES)) jauger(c);
  champs().status.replaceChildren();
  champs().assignee_id.replaceChildren();
  for (const s of ['[data-agent]', '#fige', '[data-dates]', '[data-conflit]', '[data-erreur]', '[data-question]', '[data-etat-fil]', '[data-fil]', '[data-suivi]', '[data-erreur-commentaire]']) $(s).textContent = '';
  for (const s of ['[data-rendu-texte]', '[data-description]']) montrerTexte($(s), '');
}

// `id` nul : nouvelle carte, dans Backlog.
function ouvrirFiche(id, reprise) {
  const t = id ? taches.get(id) ?? reprise?.carte : { title: '', status: 'backlog', assignee_id: moi.id };
  if (!t || fiche || $('#fiche').open) return;
  viderFiche();
  // `carte` : dernière version connue ; `origine` : ce que le champ montrait ; `recu` : la valeur de la base correspondante ;
  // `annonce` : la valeur d'un autre, affichée comme bientôt remplacée ; `suivis` : champs mis à jour sous le curseur.
  fiche = { id, cle: reprise?.cle ?? {}, carte: t, origine: {}, recu: {}, annonce: {}, suivis: new Set(), redige: false };
  $('#t-fiche').textContent = id ? 'Carte' : 'Nouvelle carte';
  for (const s of ['[data-colonne]', '[data-supprimer]', '[data-discussion]']) $(s).hidden = !id;
  $('[data-annuler]').hidden = Boolean(id);
  montrerChoix();
  for (const c of Object.keys(CHAMPS)) {
    remplir(c, versChamp(t, c));
    fiche.recu[c] = versChamp(t, c);
    fiche.origine[c] = champs()[c].value; // le champ retire les retours à la ligne d'un titre
  }
  if (reprise) {
    for (const c of Object.keys(CHAMPS)) if (reprise.valeurs[c] !== reprise.origine[c] && (c !== 'status' || MOBILES.includes(t.status))) {
      remplir(c, reprise.valeurs[c]);
      Object.assign(fiche.recu, { [c]: reprise.recu[c] });
      Object.assign(fiche.origine, { [c]: reprise.origine[c] });
    }
  }
  fiche.redige = modifies().includes('description');
  dessinerDescription();
  dessinerFixe(t);
  dessinerPlace();
  occuper(false);
  $('#fiche').showModal();
  champs().title.focus();
  champs().title.setSelectionRange(0, 0);
  if (id) ouvrirFil();
  verifierMoi();
  if (reprise) synchroniser();
  chargerPersonnes();
}

function occuper(oui, texte = fiche?.id ? 'Enregistrer' : 'Créer') {
  enregistre = oui;
  const boutons = [formFiche.querySelector('[type=submit]'), $('[data-supprimer]'), $('[data-annuler]')];
  for (const b of boutons) b.disabled = oui;
  for (const c of ['title', 'description']) champs()[c].readOnly = oui;
  champs().status.disabled = oui || !MOBILES.includes(champs().status.value);
  for (const c of ['assignee_id', ...Object.keys(CHOIX)]) champs()[c].disabled = oui;
  boutons[0].textContent = texte;
}

// La base a changé pendant l'édition : les champs intacts suivent, les champs modifiés sont gardés
// et l'écart est dit. Rend les conflits, { champ: valeur de la base }.
function synchroniser() {
  if (!fiche?.id || enregistre) return {};
  const t = serveur.get(fiche.id);
  if (!t) {
    occuper(false);
    formFiche.querySelector('[type=submit]').disabled = $('[data-supprimer]').disabled = true;
    occuperEnvoi();
    $('[data-conflit]').textContent = `${ABSENTE} Votre texte reste ici : copiez-le avant de fermer.`;
    return {};
  }
  fiche.carte = t;
  fiche.annonce = {};
  for (const c of Object.keys(CHAMPS)) {
    const actuelle = versChamp(t, c);
    if (actuelle === fiche.recu[c]) continue;
    const champ = champs()[c];
    // Prise par le coordinateur : elle ne se déplace plus d'ici.
    const figee = c === 'status' && !MOBILES.includes(actuelle);
    if (champ.value !== fiche.origine[c] && !figee) {
      fiche.suivis.delete(c);
      if (actuelle !== champ.value) fiche.annonce[c] = actuelle;
      continue;
    }
    // Rien de saisi : le champ suit, même sous le curseur, qui ne bouge pas.
    const curseur = document.activeElement === champ ? [champ.selectionStart, champ.selectionEnd] : null;
    remplir(c, actuelle);
    fiche.recu[c] = actuelle;
    fiche.origine[c] = champ.value;
    if (curseur || figee) fiche.suivis.add(c);
    if (curseur && champ.setSelectionRange) champ.setSelectionRange(...curseur);
  }
  const lisible = (c) => ({ status: COLONNES[t.status], assignee_id: t.assignee_id ? nomDe(t.assignee_id) : 'Personne', model: nomChoix('model', versChamp(t, 'model')), effort: nomChoix('effort', versChamp(t, 'effort')) }[c] ?? (abreger(t[c] ?? '', 300) || 'vide'));
  const texte = [...Object.keys(fiche.annonce).map((c) => `${CHAMPS[c]} : changé ailleurs pendant votre saisie. Enregistrer remplacera « ${lisible(c)} ».`),
    ...[...fiche.suivis].map((c) => `${CHAMPS[c]} : changé ailleurs, le champ montre la nouvelle valeur.`)].join('\n');
  if ($('[data-conflit]').textContent !== texte) $('[data-conflit]').textContent = texte;
  dessinerDescription();
  dessinerFixe(t);
  return fiche.annonce;
}

formFiche.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!fiche || enregistre || formFiche.querySelector('[type=submit]').disabled) return;
  const n = tour;
  const { id } = fiche;
  $('[data-erreur]').textContent = '';
  if (id && !modifies().length) return fermerFiche(true);
  if (!champs().title.value.trim()) {
    $('[data-erreur]').textContent = 'Donnez un titre à la carte.';
    return champs().title.focus();
  }
  for (const c of Object.keys(CHAMPS)) if (long(c) > LIMITES[c]) {
    $('[data-erreur]').textContent = `${CHAMPS[c]} : ${compte(c)}`;
    return champs()[c].focus();
  }
  if (!id) return creer();
  // L'état de la base d'abord : on n'écrase que les valeurs annoncées à l'écran avant ce clic. La carte
  // change ailleurs entre la lecture et l'écriture : rien n'est écrit, on relit.
  const vus = { ...fiche.annonce };
  for (let reste = 2; ; reste--) {
    occuper(true, 'Enregistrement…');
    await file;
    const lu = await charger();
    if (n !== tour || fiche?.id !== id) return;
    if (!lu) { occuper(false); $('[data-erreur]').textContent = 'L’enregistrement a échoué. Votre texte est toujours là, réessayez.'; return; }
    enregistre = false;
    const conflits = Object.entries(synchroniser());
    if (!serveur.has(id)) return;
    if (conflits.some(([c, valeur]) => vus[c] !== valeur)) return occuper(false);
    const valeurs = Object.fromEntries(modifies().map((c) => [c, aEcrire(c)]));
    if (!Object.keys(valeurs).length) { occuper(false); return fermerFiche(true); }
    const { updated_at } = serveur.get(id);
    occuper(true, 'Enregistrement…');
    try {
      await ecrire(async () => {
        if (valeurs.status) {
          const liste = cartes(valeurs.status).filter((t) => t.id !== id);
          valeurs.position = placer(liste, Math.min(ARRIVEE[valeurs.status], liste.length)).position;
        }
        if (!await modifier(id, valeurs, { updated_at })) throw erreur('depasse', DEPASSE);
      });
      if (n !== tour) return;
      occuper(false);
      fermerFiche(true);
      return dire(ENREGISTREE);
    } catch (err) {
      if (n !== tour) return;
      if (err.code === 'depasse' && reste) continue;
      occuper(false);
      $('[data-erreur]').textContent = `La carte n’a pas été enregistrée. ${err.message} Votre texte est toujours là.`;
      return formFiche.querySelector('[type=submit]').focus();
    }
  }
});

// Ctrl+Entrée ou Cmd+Entrée, depuis un champ. Sur un bouton, Entrée garde son effet.
const MAC = /Mac|iPhone|iPad/.test(navigator.platform);
$('.gestes kbd').textContent = $('.envoi kbd').textContent = MAC ? 'Cmd+Entrée' : 'Ctrl+Entrée';
formFiche.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || e.altKey || e.isComposing || !(e.target.name in CHAMPS)) return;
  e.preventDefault(); // l'envoi du navigateur en ferait un second
  if (!e.repeat) formFiche.requestSubmit();
});
// Sur Mac, Ctrl+clic ouvre le menu contextuel au lieu de cliquer.
if (MAC) formFiche.querySelector('[type=submit]').addEventListener('contextmenu', (e) => {
  if (!e.ctrlKey) return;
  e.preventDefault();
  formFiche.requestSubmit();
});

async function creer() {
  if (taches.size >= MAX) { $('[data-erreur]').textContent = REFUS.limite_taches; return; }
  const { cle } = fiche;
  const [title, description, assignee_id] = ['title', 'description', 'assignee_id'].map(aEcrire);
  const choix = Object.fromEntries(Object.keys(CHOIX).map((c) => [c, aEcrire(c)]).filter(([c, v]) => v !== DEFAUTS[c])); // la base donne les défauts
  const [n, auteur, compare] = [tour, moi.id, charge];
  const saisie = JSON.stringify(lireFiche());
  const connues = new Set(serveur.keys());
  occuper(true, 'Création…');
  let echec;
  try {
    await ecrire(async () => {
      const t = await base.creer({ title, description, assignee_id, ...choix, status: 'backlog', position: placer(cartes('backlog'), 0).position });
      if (n !== tour) return oublier(auteur, cle, saisie);
      serveur.set(t.id, t);
      taches.set(t.id, t); // la création suivante en tient compte, même si d'autres écritures attendent
    });
  } catch (e) {
    echec = e;
  }
  if (n !== tour) return;
  // La réponse a pu se perdre après la création : on regarde avant de proposer de recommencer.
  if (echec?.code === 'reseau' && compare && await charger()
    && [...serveur.values()].some((t) => !connues.has(t.id) && t.title === title && t.description === description && t.created_by === auteur)) echec = null;
  if (n !== tour) return;
  occuper(false);
  if (echec) {
    const raison = echec.message === REFUS.assigne_non_admin && assignee_id === auteur ? PLUS_ADMIN : echec.message || 'Réessayez.';
    $('[data-erreur]').textContent = `La carte n’a pas été créée. ${raison} Votre texte est toujours là.`;
    return formFiche.querySelector('[type=submit]').focus();
  }
  fermerFiche(true);
  dire('Carte créée dans Backlog.');
}
// Session perdue pendant l'envoi, mais carte créée : son texte n'est pas à rendre.
function oublier(auteur, cle, saisie) {
  if (garde?.compte === auteur) {
    garde.brouillons = garde.brouillons.filter((b) => b.cle !== cle);
    allegerGarde();
  }
  if (fiche?.cle === cle && JSON.stringify(lireFiche()) === saisie) fermerFiche(true);
}

// Un commentaire écrit sur une carte supprimée n'a plus où attendre.
const perdue = () => Boolean(fiche?.id) && ebauches.has(fiche.id) && !serveur.has(fiche.id);

async function fermerFiche(sansDemander = false) {
  if (!fiche || enregistre) return;
  if (!sansDemander && perdue() && !await confirmer('Fermer cette carte ?', 'Elle a été supprimée ailleurs. Votre commentaire sera perdu.', 'Continuer', 'Fermer')) return;
  if (!sansDemander && fiche && !perdue() && modifies().length && !await confirmer(...(fiche.id ? ['Fermer sans enregistrer ?', 'Vos modifications de cette carte seront perdues.', 'Continuer', 'Fermer'] : ['Abandonner cette carte ?', 'Votre texte sera perdu.', 'Continuer', 'Abandonner']))) return;
  if (!fiche) return; // session perdue pendant la question
  fermeture = true;
  $('#fiche').close();
}
$('#fiche').addEventListener('close', () => {
  // Deux retours de suite sur Android ferment sans passer par `cancel` : la saisie revient.
  const voulue = fermeture;
  fermeture = false;
  if (fiche && !voulue && (enregistre || modifies().length || perdue())) return $('#fiche').showModal();
  const id = fiche?.id;
  fiche = null;
  viderFiche();
  if (id && !serveur.has(id)) ebauches.delete(id);
  if (id && ebauches.has(id) && !envois.has(id)) dire(`${$('#message').textContent === ENREGISTREE ? `${ENREGISTREE} ` : ''}Commentaire non envoyé, gardé dans la carte.`);
  dessiner();
  // Le navigateur rend le focus ; sauf si la carte a été redessinée. Jamais repris à un autre champ.
  if (id && document.activeElement === document.body) noeuds.get(id)?.li.querySelector('a').focus({ preventScroll: true });
  reprendre();
});
for (const s of ['[data-fermer]', '[data-annuler]']) $(s).addEventListener('click', () => fermerFiche());
$('#ajouter').addEventListener('click', () => ouvrirFiche(null));
$('#fiche').addEventListener('cancel', (e) => { e.preventDefault(); fermerFiche(); });
$('#fiche').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); fermerFiche(); } });

// Un appui hors de la fenêtre la ferme comme sa croix, dès l'appui : une sélection commencée dedans ne ferme rien,
// ni la barre de défilement. Sur une question, c'est le choix sûr.
let dehorsA = -REBOND;
let avaler = false; // le clic de cet appui tombe sur la page, dessous : il n'y fait rien, ni le second d'un double clic
let liste = null;   // liste déroulante peut-être ouverte : l'appui dehors ne ferme qu'elle
for (const boite of document.querySelectorAll('dialog')) boite.addEventListener('mousedown', (e) => {
  const r = boite.getBoundingClientRect();
  if (e.target !== boite || e.button || (MAC && e.ctrlKey) || (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom)) return;
  if (liste) { liste = null; return; }
  e.preventDefault(); // le focus reste où il est
  const rebond = e.timeStamp - dehorsA < REBOND;
  avaler = true;
  dehorsA = e.timeStamp;
  if (rebond) return;
  if (boite.id === 'fiche') fermerFiche(); else boite.close('');
});
addEventListener('pointerdown', () => { avaler = false; }, true);
addEventListener('click', (e) => {
  if (!e.detail || e.target.closest?.('dialog') || !(avaler || e.timeStamp - dehorsA < REBOND)) return;
  e.preventDefault();
  e.stopPropagation();
}, true);
for (const s of formFiche.querySelectorAll('select')) {
  s.addEventListener('mousedown', () => { liste = s; });
  s.addEventListener('keydown', (e) => { liste = [' ', 'Enter', 'F4'].includes(e.key) || e.key.startsWith('Arrow') ? s : null; });
  for (const e of ['change', 'blur']) s.addEventListener(e, () => { liste = null; });
}

function confirmer(titre, texte, non, oui) {
  const boite = $('#confirmer');
  $('#t-confirmer').textContent = titre;
  $('#d-confirmer').textContent = texte;
  $('[data-non]').textContent = non;
  $('[data-oui]').textContent = oui;
  boite.returnValue = '';
  boite.showModal();
  return new Promise((r) => boite.addEventListener('close', () => r(boite.returnValue === 'oui'), { once: true }));
}

$('[data-supprimer]').addEventListener('click', async () => {
  const n = tour;
  const { id } = fiche;
  const nb = fils(id).length;
  if (!await confirmer('Supprimer cette carte ?', `« ${taches.get(id)?.title ?? ''} » sera effacée${nb ? ` avec ${nb > 1 ? `ses ${nb} commentaires` : 'son commentaire'}` : ''}${ebauches.has(id) ? '. Votre commentaire non envoyé sera perdu' : ''}. Vous ne pourrez pas la récupérer.`, 'Garder', 'Supprimer')) return;
  if (n !== tour || fiche?.id !== id) return;
  $('[data-erreur]').textContent = '';
  occuper(true);
  let faite;
  try {
    await ecrire(async () => { faite = await base.supprimer(id); serveur.delete(id); });
    if (n !== tour) return;
    occuper(false);
    ebauches.delete(id);
    fermerFiche(true);
    dire(faite ? 'Carte supprimée.' : 'Cette carte était déjà supprimée.');
    $('[data-vue=tableau] h1').focus();
  } catch (e) {
    if (n !== tour) return;
    occuper(false);
    $('[data-erreur]').textContent = `La carte n’a pas été supprimée. ${e.message}`;
  }
});

// ---------- Discussion ----------

let dernier = null;    // date du dernier commentaire lu
let lectureFil = null; // lecture en cours
const fils = (id) => commentaires.get(id) ?? [];
const parDate = (a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : a.id < b.id ? -1 : 1);
const auteurDe = (c) => (c.author_agent === 'coordinateur' ? 'Coordinateur' : c.author_agent ? `Agent ${c.author_agent}` : c.author_id && c.author_id === moi.id ? 'Vous' : c.author_email || 'Compte sans e-mail');

// Dernier commentaire vu par carte, pour ce compte dans ce navigateur. Sans stockage : rien n'est dit nouveau.
let lus = null;
const cleLus = () => `roadmap-lus-${moi.id}`;
function lireLus() {
  try { return moi && (JSON.parse(localStorage.getItem(cleLus())) ?? {}); } catch { return null; }
}
const nouveaux = (id) => (lus ? fils(id).filter((c) => !(c.created_at <= lus[id]) && c.author_id !== moi.id).length : 0);
function marquerLus(id) {
  const vu = fils(id).at(-1)?.created_at;
  const avant = lireLus();
  if (!vu || !avant || avant[id] === vu) return;
  const gardes = Object.entries(avant).filter(([x]) => serveur.has(x));
  try { localStorage.setItem(cleLus(), JSON.stringify({ ...Object.fromEntries(gardes), [id]: vu })); } catch { /* stockage plein ou interdit */ }
}

// `neuve` : la lecture doit commencer après cet appel.
async function chargerCommentaires(neuve = false) {
  const n = tour;
  if (neuve && lectureFil) await lectureFil;
  if (n !== tour) return false;
  const p = lectureFil ??= lireCommentaires();
  const resultat = await p;
  if (lectureFil === p) lectureFil = null;
  return resultat;
}
async function lireCommentaires() {
  const n = tour;
  const recus = new Map();
  let debut = dernier && new Date(Date.parse(dernier) - RECUL).toISOString();
  try {
    for (;;) {
      const page = await base.commentaires(debut);
      if (n !== tour) return false;
      const suite = page.filter((c) => !recus.has(c.id) && !connu(c));
      for (const c of suite) recus.set(c.id, c);
      if (!suite.length) break;
      debut = page.at(-1).created_at;
    }
    for (const c of recus.values()) if (!dernier || c.created_at > dernier) dernier = c.created_at;
    fil = 'lue';
    integrer([...recus.values()]);
    return true;
  } catch (e) {
    if (e.code === 'session') { if (n === tour || !moi) demanderConnexion(e.message, true); return false; }
    if (n !== tour) return false;
    fil = ['lue', 'vieux'].includes(fil) ? 'vieux' : 'panne';
    dessinerFil();
    return false;
  }
}
const connu = (c) => fils(c.task_id).some((x) => x.id === c.id);

function integrer(recus) {
  const neufs = recus.filter((c) => !connu(c));
  for (const c of neufs) commentaires.set(c.task_id, [...fils(c.task_id), c].sort(parDate));
  // Un envoi dont la réponse s'était perdue : il est bien arrivé.
  for (const c of neufs) if (c.author_id === moi.id && incertains.get(c.task_id) === c.body) arrive(c.task_id, c.body);
  dessinerFil(neufs);
  if (fiche?.id) dessinerQuestion(fiche.carte);
  dessiner();
}
function arrive(id, body) {
  incertains.delete(id);
  if (ebauches.get(id)?.trim() === body) oublierEbauche(id);
}
function oublierEbauche(id) {
  ebauches.delete(id);
  if (fiche?.id !== id) return;
  champs().commentaire.value = '';
  jauger('commentaire');
  $('[data-erreur-commentaire]').textContent = '';
}
// Carte supprimée ailleurs, fiche fermée : le texte écrit est rendu une dernière fois.
function rendreEbauches() {
  for (const [id, texte] of ebauches) {
    if (serveur.has(id) || fiche?.id === id || envois.has(id) || garde?.brouillons.some((b) => b.id === id)) continue;
    ebauches.delete(id);
    completer(`Une carte a été supprimée ailleurs. Votre commentaire non envoyé : « ${abreger(texte.trim(), 600)} »`);
  }
}

function dessinerCommentaire(c) {
  const li = el('li');
  li.dataset.id = c.id;
  const note = el('p', '', 'note');
  note.append(el('strong', auteurDe(c)), ' · ', Object.assign(el('time', quand(c.created_at)), { dateTime: c.created_at }));
  const texte = el('div', '', 'texte forme');
  texte.append(...mettreEnForme(c.body));
  li.append(note, texte);
  return li;
}

function ouvrirFil() {
  const champ = champs().commentaire;
  champ.value = ebauches.get(fiche.id) ?? '';
  jauger('commentaire');
  occuperEnvoi();
  dessinerFil();
  $('[data-fil]').scrollTop = $('[data-fil]').scrollHeight;
}

// Seuls les commentaires qui manquent sont ajoutés. Le champ où l'on écrit ne bouge pas à l'écran ; le fil
// suit s'il était en bas.
function dessinerFil(neufs = []) {
  if (!fiche?.id) return;
  const liste = $('[data-fil]');
  const fixe = tenir();
  const enBas = liste.scrollHeight - liste.scrollTop - liste.clientHeight < 8;
  fils(fiche.id).forEach((c, i) => {
    if (liste.children[i]?.dataset.id !== c.id) liste.insertBefore(dessinerCommentaire(c), liste.children[i] ?? null);
  });
  for (const t of liste.querySelectorAll('time')) if (t.textContent !== quand(t.dateTime)) t.textContent = quand(t.dateTime); // minuit est passé
  if (enBas) liste.scrollTop = liste.scrollHeight;
  liste.tabIndex = liste.scrollHeight > liste.clientHeight ? 0 : -1;
  $('[data-etat-fil]').textContent = { attente: 'Chargement des commentaires…', lue: fils(fiche.id).length ? '' : 'Aucun commentaire.', panne: 'Les commentaires n’ont pas pu être chargés.', vieux: 'Actualisation impossible, derniers commentaires connus.' }[fil];
  const autres = neufs.filter((c) => c.task_id === fiche.id && c.author_id !== moi.id);
  if (autres.length) $('[data-suivi]').textContent = autres.length > 1 ? `${autres.length} nouveaux commentaires.` : `Nouveau commentaire : ${auteurDe(autres[0])}.`;
  fixe();
  marquerLus(fiche.id);
}

function occuperEnvoi() {
  if (!fiche?.id) return;
  const part = envois.has(fiche.id);
  $('[data-envoyer]').disabled = part || !serveur.has(fiche.id);
  $('[data-envoyer]').textContent = part ? 'Envoi…' : 'Envoyer';
  champs().commentaire.readOnly = part;
}

async function envoyer() {
  if (!fiche?.id || $('[data-envoyer]').disabled) return;
  const { id, carte } = fiche;
  const champ = champs().commentaire;
  const body = champ.value.trim();
  const [n, auteur] = [tour, moi.id];
  const refus = !body ? 'Écrivez un commentaire.' : long('commentaire') > LIMITES.commentaire ? `Commentaire : ${compte('commentaire')}` : fils(id).length >= MAX_COMMENTAIRES ? REFUS.limite_commentaires : '';
  $('[data-suivi]').textContent = '';
  $('[data-erreur-commentaire]').textContent = refus;
  if (refus) return champ.focus();
  const [enCours, ecrites] = [envois, ebauches];
  enCours.add(id);
  occuperEnvoi();
  let echec;
  try {
    // Peut-être déjà écrit à l'essai précédent : on regarde d'abord.
    if (incertains.get(id) !== body || (await chargerCommentaires(true) && incertains.has(id))) {
      incertains.delete(id);
      const c = await base.commenter(id, body);
      if (n !== tour) { oublierEnvoi(auteur, id, body, ecrites); return; }
      integrer(c ? [c] : []);
      oublierEbauche(id);
    } else if (n === tour && incertains.has(id)) throw erreur('relecture', 'La connexion a échoué. Vérifiez votre réseau, puis réessayez.');
  } catch (e) {
    echec = e;
    if (e.code === 'session' && (n === tour || !moi)) demanderConnexion(e.message, true);
    if (n === tour && e.code === 'reseau') {
      incertains.set(id, body);
      await chargerCommentaires(true);
      if (n === tour && !incertains.has(id)) echec = null;
    }
  } finally {
    enCours.delete(id);
  }
  if (n !== tour) return;
  const ouverte = fiche?.id === id;
  const raison = echec && `Le commentaire n’a pas été envoyé. ${echec.message}`;
  if (ouverte) {
    const perdu = !$('#fiche').contains(document.activeElement) || document.activeElement === $('#fiche');
    occuperEnvoi();
    $('[data-suivi]').textContent = echec ? '' : reponseDe(fiche.carte) ? 'Réponse envoyée : l’agent va la lire.' : 'Commentaire envoyé.';
    $('[data-erreur-commentaire]').textContent = echec ? `${raison} Votre texte est toujours là.` : '';
    if (!echec) $('[data-fil]').scrollTop = $('[data-fil]').scrollHeight;
    if (perdu) champ.focus({ preventScroll: true });
  } else if (echec) completer(`« ${carte.title} » : ${raison} Votre texte est gardé dans la carte.`);
  else dire('Commentaire envoyé.');
  dessiner();
  if (['42501', '23503'].includes(echec?.code)) charger();
}
// Session perdue pendant l'envoi, mais commentaire écrit : son texte n'est pas à rendre.
function oublierEnvoi(auteur, id, body, ecrites) {
  if (ecrites.get(id)?.trim() !== body) return;
  ecrites.delete(id);
  allegerGarde();
  if (moi?.id !== auteur) return;
  if (fiche?.id === id && champs().commentaire.value.trim() === body) oublierEbauche(id);
  dessiner();
}

champs().commentaire.addEventListener('input', () => {
  const texte = champs().commentaire.value;
  if (!fiche?.id) return;
  if (texte.trim()) ebauches.set(fiche.id, texte); else ebauches.delete(fiche.id);
});
champs().commentaire.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || e.altKey || e.isComposing) return;
  e.preventDefault();
  if (!e.repeat) envoyer();
});
$('[data-envoyer]').addEventListener('click', envoyer);

// ---------- Gestes de la page ----------

$('#sortir').addEventListener('click', async () => {
  const n = tour;
  if (saisieEnCours() && !await confirmer('Se déconnecter ?', 'Un texte n’est pas enregistré. Il sera perdu.', 'Rester', 'Se déconnecter')) return;
  if (n !== tour && vue === 'connexion') return;
  demanderConnexion();
  deconnecter().catch((e) => console.error(e)); // efface la session d'ici sans attendre le réseau
});
for (const b of document.querySelectorAll('[data-reessayer]')) b.addEventListener('click', () => (moi ? entrer() : demarrer()));
$('#actualiser').addEventListener('click', async () => { if (await charger()) dire('Cartes à jour.'); });
$('#souci button').addEventListener('click', () => alerter());

const saisieEnCours = () => Boolean(garde) || ebauches.size > 0 || (fiche !== null && modifies().length > 0);
let depart = false; // rechargement voulu, saisie déjà confirmée
addEventListener('beforeunload', (e) => { if (!depart && (saisieEnCours() || attente)) e.preventDefault(); });

// ---------- Rafraîchir ----------

// Version publiée. L'adresse unique évite aussi le cache de GitHub Pages.
async function lireVersion() {
  try {
    const avant = Date.now();
    const r = await fetch(`version.json?v=${avant}`, { cache: 'no-store', signal: AbortSignal.timeout(DELAI) });
    // L'heure du serveur, à la seconde, remet le temps écoulé à l'heure si l'horloge d'ici est fausse.
    const heure = r.ok ? Date.parse(r.headers.get('date') ?? '') : NaN;
    caler(heure - Date.now(), heure + 1000 - avant);
    battre();
    const numero = r.ok && (await r.json()).version;
    if (numero) $('#version').textContent = `Version en ligne : ${numero}`;
  } catch { /* sans réseau, le dernier numéro lu reste affiché */ }
}

// Remplace dans le cache du navigateur la page et tout ce dont elle dépend : les fichiers déjà chargés, et
// ceux que la nouvelle version appelle. Seul le cache HTTP est touché : ni session, ni stockage.
async function reprendreFichiers() {
  const dossier = new URL('.', location.href).href;
  const page = location.href.split('#')[0];
  const signal = AbortSignal.timeout(DELAI);
  const vus = new Set([page]);
  const suivre = (liens, depuis) => Promise.all(liens.map((l) => new URL(l, depuis)).filter((u) => u.href.startsWith(dossier) && !u.search)
    .map((u) => u.href.split('#')[0]).filter((u) => !vus.has(u) && vus.add(u)).map(reprendreFichier));
  async function reprendreFichier(url) {
    const r = await fetch(url, { cache: 'reload', signal });
    const texte = await r.text(); // lu jusqu'au bout, sinon il n'entre pas dans le cache
    if (r.status === 404 && url !== page) return; // fichier retiré du site depuis
    if (!r.ok) throw erreur('site', 'Le site ne répond pas comme prévu. La page n’a pas été rechargée : réessayez plus tard.');
    if (url === page) await suivre([...new DOMParser().parseFromString(texte, 'text/html').querySelectorAll('script[src], link[rel=stylesheet]')].map((e) => e.getAttribute('src') ?? e.getAttribute('href')), url);
    else if (url.endsWith('.js')) await suivre([...texte.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)].map((m) => m[1]), url);
  }
  await Promise.all([reprendreFichier(page), suivre(['version.json', ...performance.getEntriesByType('resource').map((e) => e.name)], page)]);
}

$('#rafraichir').addEventListener('click', async () => {
  const bouton = $('#rafraichir');
  if (bouton.disabled) return;
  if (saisieEnCours() && !await confirmer('Rafraîchir la page ?', 'Un texte n’est pas enregistré. Il sera perdu.', 'Rester', 'Rafraîchir')) return;
  if (vue !== 'tableau') return; // session perdue pendant la question
  alerter();
  $('main').inert = bouton.disabled = true; // aucune saisie ne commence pendant ce temps
  bouton.textContent = 'Rafraîchissement…';
  try {
    await reprendreFichiers();
    await file; // les écritures en cours se terminent
    depart = true;
    location.reload();
  } catch (e) {
    $('main').inert = bouton.disabled = false;
    bouton.textContent = 'Rafraîchir';
    bouton.focus();
    alerter(e.code === 'site' ? e.message : 'La connexion a échoué. La page n’a pas été rechargée : vérifiez votre réseau, puis réessayez.');
  }
});

function actualiser() {
  if (document.hidden || vue !== 'tableau' || glisse || attente || lectures || enregistre) return;
  charger();
}
setInterval(actualiser, PERIODE);
document.addEventListener('visibilitychange', actualiser);
document.addEventListener('visibilitychange', () => { if (!document.hidden && vue === 'tableau') lireVersion(); });

surChangement((u) => { if (u) ouvrir(u); else if (moi) demanderConnexion('Vous êtes déconnecté.', true); });

if (!pret) $('#demo').hidden = false;
demarrer();
