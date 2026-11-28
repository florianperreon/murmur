// Roadmap de l'équipe. Les droits sont tenus par schema.sql : ici on ne fait que les suivre, et rien
// d'autre que is_admin() n'est demandé pour un compte qui n'est pas admin.
import { compter } from './db.js';
import { monter } from './compte-formulaire.js';
import { deconnecter, pret, supabase, surChangement, utilisateur } from './session.js';

const COLONNES = { backlog: 'Backlog', ready: 'Prêt', in_progress: 'En cours', done: 'Terminé' };
const MOBILES = ['backlog', 'ready']; // seules colonnes où le site déplace une carte, la base applique la même règle
const NOTES = { in_progress: 'Cartes déplacées par le coordinateur.', done: 'Cartes déplacées par le coordinateur.' };
const CHAMPS = { title: 'Titre', description: 'Description', status: 'Colonne', assignee_id: 'Responsable' };
const LUS = '*'; // une colonne nommée qui manque à la base (version) ferait échouer toute la lecture
const PERIODE = 10000;
const DELAI = 15000;
const MAX = 500;
const LIMITES = { title: 120, description: 4000 }; // celles de schema.sql, en caractères
const PROCHE = { title: 100, description: 3800 };  // à partir d'ici, on affiche le compte
const PAS = 1024;    // entre deux cartes ajoutées à un bout
const ECART = 1e-6;  // en dessous, on renumérote

const $ = (s) => document.querySelector(s);
const el = (nom, texte, classe = '') => Object.assign(document.createElement(nom), { textContent: texte ?? '', className: classe });
const taille = (s) => [...s].length; // comme char_length : un emoji compte pour un
const abreger = (s, n) => { const c = [...s]; return c.length > n ? `${c.slice(0, n).join('')}…` : s; };
const date = (iso, o = { day: 'numeric', month: 'short' }) => new Date(iso).toLocaleDateString('fr-FR', o);
const erreur = (code, message, cause) => Object.assign(new Error(message, { cause }), { code });

// ---------- Base ----------

const REFUS = {
  assigne_non_admin: 'Cette personne n’est plus admin : choisissez-en une autre.',
  deplacement_interdit: 'Seul le coordinateur déplace une carte En cours ou Terminé.',
  limite_taches: `La roadmap est pleine (${MAX} cartes). Supprimez-en avant d’en créer.`,
};
const ABSENTE = 'Cette carte n’existe plus : elle a été supprimée ailleurs.';
const FIGEE = 'Déplacée par le coordinateur.';
const PLUS_ADMIN = 'Votre compte n’est plus dans la liste des admins : il ne peut pas être responsable. Choisissez une autre personne, ou « Personne ».';
const DEPASSE = 'Elle vient d’être changée ailleurs.';
const PARTIE = 'Elle a été déplacée ou supprimée ailleurs.';

async function demander(requete) {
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
};

// Mode démo : cartes fictives en mémoire, oubliées au rechargement.
const fictives = new Map();
const demo = {
  estAdmin: async () => true,
  admins: async () => [{ user_id: moi.id, email: moi.email }, { user_id: 'fictif', email: 'camille@example.org' }],
  taches: async () => structuredClone([...fictives.values()]),
  async creer(v) {
    const maintenant = new Date().toISOString();
    const t = { id: crypto.randomUUID(), description: null, status: 'backlog', assignee_id: null, agent: null, report: null, version: null, created_by: moi?.id ?? null, created_at: maintenant, updated_at: maintenant, completed_at: null, ...v };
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
let menuDe = null;       // carte du menu « Déplacer »
let glisse = null;       // carte tenue à la souris
let garde = null;        // saisie mise de côté quand la session expire : { compte, brouillons }

const trier = (a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id);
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
  [['backlog', 'Exemple fictif : imprimer un avis en une page'], ['backlog', 'Exemple fictif : traduire l’accueil', { description: 'En anglais d’abord, pour les acheteurs étrangers.' }],
    ['ready', 'Exemple fictif : prévenir quand une photo est floue', { description: 'Avant l’envoi, sur le téléphone, sans bloquer la personne.' }], ['ready', 'Exemple fictif : relire la mention RGPD', { assignee_id: 'fictif' }],
    ['in_progress', 'Exemple fictif : page roadmap', { agent: 'w2' }],
    ['done', 'Exemple fictif : aperçu des risques à une adresse', { agent: 'w3', version: '0.1.0', report: 'Fusionné dans main.\nTests passés sur mobile et bureau.' }],
  ].forEach(([status, title, plus], i) => demo.creer({ status, title, position: (i + 1) * PAS, created_by: null, ...plus }));
}
// Plusieurs gestes peuvent échouer d'un coup : aucun n'est tu.
const completer = (message) => alerter([$('#erreur').textContent, message].filter(Boolean).join(' '));

// ---------- Compte ----------

// Rien du compte précédent ne reste dans la page. `garder` : la session a expiré, la saisie attend
// en mémoire que le même compte se reconnecte.
function vider(garder = false) {
  if (garder && moi && vue === 'tableau') {
    // Une saisie mise de côté et pas encore rendue reste en attente.
    const brouillons = [...(fiche && modifies().length ? [{ ...fiche, valeurs: lireFiche() }] : []), ...(garde?.brouillons ?? [])];
    garde = brouillons.length ? { compte: moi.id, brouillons } : null;
  } else if (!garder) garde = null;
  tour++;
  moi = fiche = menuDe = glisse = personnes = null;
  charge = enregistre = false;
  serveur = new Map();
  taches = new Map();
  $('#email').textContent = $('#fraicheur').textContent = $('#t-confirmer').textContent = $('#d-confirmer').textContent = '';
  dire();
  alerter();
  $('#menu').hidePopover();
  $('#menu').replaceChildren();
  if ($('#confirmer').open) $('#confirmer').close('');
  if ($('#fiche').open) $('#fiche').close();
  viderFiche();
  dessiner();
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
  if (!garde.brouillons.length) garde = null;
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
    serveur = new Map(recues.map((t) => [t.id, t]));
    taches = new Map(serveur);
    charge = true;
    $('#fraicheur').textContent = `· à jour à ${new Date().toLocaleTimeString('fr-FR')}`;
    $('#fraicheur').className = '';
    dessiner();
    synchroniser();
    reprendre();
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

// `indice` : rang voulu dans la colonne, la carte elle-même non comptée.
function deplacer(id, colonne, indice) {
  const t = taches.get(id);
  if (!t) return;
  if (!MOBILES.includes(t.status)) return alerter(`« ${t.title} » : ${FIGEE.toLowerCase()}`);
  if (!MOBILES.includes(colonne)) return dire(`Seul le coordinateur place une carte dans ${COLONNES[colonne]}.`);
  const liste = cartes(colonne).filter((x) => x.id !== id);
  const rang = Math.max(0, Math.min(indice, liste.length));
  if (t.status === colonne && cartes(colonne).indexOf(t) === rang) return;
  const { position, decalees } = placer(liste, rang);
  const valeurs = t.status === colonne ? { position } : { status: colonne, position };
  for (const d of decalees) taches.set(d.id, { ...taches.get(d.id), position: d.position });
  taches.set(id, { ...t, ...valeurs });
  alerter();
  dessiner();
  noeuds.get(id)?.li.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  dire(`« ${t.title} » : ${COLONNES[colonne]}, ${rang + 1} sur ${liste.length + 1}.`);
  const n = tour;
  ecrire(async () => {
    for (const d of decalees) await modifier(d.id, { position: d.position }, { status: colonne });
    if (!await modifier(id, valeurs, { status: t.status })) throw erreur('absente', PARTIE);
  }).catch((e) => {
    if (n !== tour) return;
    completer(`Le déplacement de « ${t.title} » n’a pas été enregistré. ${e.code === 'annule' ? 'Refaites-le.' : e.message}`);
  });
}

function bouger(id, geste) {
  const t = taches.get(id);
  if (!t) return alerter(ABSENTE);
  const pas = { monter: -1, descendre: 1 }[geste];
  if (pas) deplacer(id, t.status, cartes(t.status).indexOf(t) + pas);
  else deplacer(id, geste, Infinity); // dans une autre colonne : en dernier, sans voler la priorité
}

// ---------- Tableau ----------

const zones = new Map(); // colonne -> { section, liste, nombre, vide }
const noeuds = new Map(); // carte -> { li, signature } : une carte inchangée garde son élément

for (const [cle, nom] of Object.entries(COLONNES)) {
  const section = el('section', '', 'colonne');
  const h2 = el('h2', nom);
  h2.id = `c-${cle}`;
  section.setAttribute('aria-labelledby', h2.id);
  const nombre = el('span', '', 'nombre');
  h2.append(nombre);
  const liste = el('ol', '', 'cartes');
  liste.setAttribute('aria-labelledby', h2.id);
  const vide = el('p', 'Aucune carte.', 'vide');
  section.append(h2, ...(NOTES[cle] ? [el('p', NOTES[cle], 'note')] : []), ...(cle === 'backlog' ? [$('#ajouter')] : []), liste, vide);
  $('#colonnes').append(section);
  zones.set(cle, { section, liste, nombre, vide });
  if (MOBILES.includes(cle)) {
    section.addEventListener('dragover', (e) => { if (glisse) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; viser(cle, e.clientY); } });
    section.addEventListener('drop', (e) => { if (glisse) { e.preventDefault(); lacher(cle); } });
  } else section.addEventListener('dragover', () => { if (glisse) viserRien(); });
}

function nomDe(id) {
  if (!personnes) return 'nom non chargé';
  const p = personnes.find((x) => x.user_id === id);
  return p ? p.email.split('@')[0] : 'Ancien admin';
}

// L'agent qui y travaille ; une fois terminée, la version du site qui la contient.
const marque = (t) => (t.status === 'done' ? t.version && `v${t.version}` : t.agent && `Agent ${t.agent}`);

function dessinerCarte(t) {
  const li = el('li', '', 'carte');
  li.dataset.id = t.id;
  li.draggable = MOBILES.includes(t.status);
  const lien = Object.assign(el('a', t.title), { href: '#', draggable: false, id: `t-${t.id}` });
  lien.setAttribute('role', 'button');
  const h3 = el('h3');
  h3.append(lien);
  const qui = el('p', t.assignee_id ? 'Responsable : ' : '', 'qui');
  if (t.assignee_id) qui.append(el('strong', nomDe(t.assignee_id)));
  const infos = [marque(t), t.completed_at && `Terminée le ${date(t.completed_at)}`].filter(Boolean).join(' · ');
  const tete = el('div', '', 'tete');
  tete.append(h3, ...(li.draggable ? [boutonDeplacer(lien)] : []));
  li.append(tete, ...(t.description ? [el('p', abreger(t.description, 200), 'extrait')] : []), ...(t.assignee_id ? [qui] : []), ...(infos ? [el('p', infos, 'qui')] : []));
  return li;
}
function boutonDeplacer(lien) {
  const bouton = Object.assign(el('button', 'Déplacer', 'discret deplacer'), { type: 'button' });
  bouton.setAttribute('aria-describedby', `${lien.id} aide`);
  bouton.setAttribute('aria-haspopup', 'true');
  bouton.setAttribute('aria-keyshortcuts', 'Shift+ArrowUp Shift+ArrowDown Shift+ArrowLeft Shift+ArrowRight');
  return bouton;
}

// Le menu ouvert et la carte tenue à la souris restent en place : on redessine ensuite.
function dessiner() {
  if (glisse || menuDe) return;
  const focus = document.activeElement;
  for (const id of noeuds.keys()) if (!taches.has(id)) { noeuds.get(id).li.remove(); noeuds.delete(id); }
  for (const [colonne, z] of zones) {
    const liste = cartes(colonne);
    liste.forEach((t, i) => {
      const signature = JSON.stringify([t.title, t.description, t.assignee_id && nomDe(t.assignee_id), marque(t), t.completed_at, MOBILES.includes(t.status)]);
      let n = noeuds.get(t.id);
      if (n?.signature !== signature) {
        const li = dessinerCarte(t);
        if (n) remplacer(n.li, li, focus);
        noeuds.set(t.id, n = { li, signature });
      }
      if (z.liste.children[i] !== n.li) z.liste.insertBefore(n.li, z.liste.children[i] ?? null);
    });
    z.nombre.textContent = charge ? liste.length : '';
    z.vide.hidden = !charge || liste.length > 0;
  }
  if (focus !== document.activeElement && focus.isConnected && document.activeElement === document.body) focus.focus({ preventScroll: true });
}
function remplacer(ancien, neuf, focus) {
  const geste = ancien.contains(focus) ? focus.tagName : null;
  ancien.replaceWith(neuf);
  if (geste) (neuf.querySelector(geste) ?? neuf.querySelector('a')).focus({ preventScroll: true });
}

// Après un déplacement au menu, le clavier reste sur la carte.
const viserBouton = (id) => noeuds.get(id)?.li.querySelector('.deplacer')?.focus({ preventScroll: true });

$('#colonnes').addEventListener('click', (e) => {
  const li = e.target.closest('.carte');
  if (!li) return;
  e.preventDefault();
  const bouton = e.target.closest('button');
  if (bouton) ouvrirMenu(li.dataset.id);
  else if (e.target.closest('a') || !String(getSelection())) ouvrirFiche(li.dataset.id);
});
$('#colonnes').addEventListener('keydown', (e) => {
  const li = e.target.closest('.carte');
  if (!li) return;
  const t = taches.get(li.dataset.id);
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

// Menu « Déplacer ».
let fermeSansChoix = { id: null, a: 0 };
function ouvrirMenu(id) {
  if (fermeSansChoix.id === id && performance.now() - fermeSansChoix.a < 300) return; // second clic : il se ferme
  const t = taches.get(id);
  if (!t) return;
  const liste = cartes(t.status);
  const rang = liste.indexOf(t);
  const choix = (geste, texte, actif = true) => {
    const b = Object.assign(el('button', texte), { type: 'button', disabled: !actif });
    b.addEventListener('click', () => {
      $('#menu').hidePopover();
      menuDe = null;
      fermeSansChoix.id = null;
      bouger(id, geste);
      viserBouton(id);
    });
    return b;
  };
  $('#menu').replaceChildren(choix('monter', 'Monter', rang > 0), choix('descendre', 'Descendre', rang < liste.length - 1), el('hr'),
    ...MOBILES.filter((c) => c !== t.status).map((c) => choix(c, `Vers ${COLONNES[c]}`)));
  menuDe = id;
  $('#menu').showPopover();
  posterMenu();
  $('#menu button:enabled').focus({ preventScroll: true });
}
// Près de son bouton, dans l'écran, même si le tableau défile.
function posterMenu() {
  const bouton = menuDe && noeuds.get(menuDe)?.li.querySelector('.deplacer');
  if (!bouton) return;
  const [b, m] = [bouton.getBoundingClientRect(), $('#menu').getBoundingClientRect()];
  $('#menu').style.left = `${Math.max(8, Math.min(b.right - m.width, innerWidth - m.width - 8))}px`;
  $('#menu').style.top = `${Math.max(8, b.bottom + m.height + 8 > innerHeight ? Math.min(b.top, innerHeight - 8) - m.height : b.bottom)}px`;
}
$('#menu').addEventListener('beforetoggle', (e) => { if (e.newState === 'closed') fermeSansChoix = { id: menuDe, a: performance.now() }; });
$('#menu').addEventListener('toggle', (e) => { if (e.newState === 'closed' && !$('#menu').matches(':popover-open')) { menuDe = null; dessiner(); } });
$('#menu').addEventListener('keydown', (e) => {
  const pas = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (!pas) return;
  e.preventDefault();
  const boutons = [...$('#menu').querySelectorAll('button:enabled')];
  boutons[(boutons.indexOf(document.activeElement) + pas + boutons.length) % boutons.length].focus();
});
addEventListener('scroll', posterMenu, true);
addEventListener('resize', posterMenu);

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
  const suivante = bonneColonne ? apres.find((x) => liste.some((t) => t.id === x)) : undefined;
  deplacer(id, colonne, suivante ? liste.findIndex((t) => t.id === suivante) : liste.length);
}
document.addEventListener('dragend', finirGlisse);

// ---------- Détail ----------

const formFiche = $('#fiche form');
const champs = () => formFiche.elements;
const versChamp = (t, c) => t[c] ?? '';
const lireFiche = () => Object.fromEntries(Object.keys(CHAMPS).map((c) => [c, champs()[c].value]));
const modifies = () => Object.keys(CHAMPS).filter((c) => champs()[c].value !== fiche.origine[c]);

function remplirPersonnes(valeur) {
  const options = (personnes ?? []).map((p) => new Option(p.email, p.user_id));
  if (valeur && !options.some((o) => o.value === valeur)) options.push(new Option(personnes ? 'Ancien admin' : valeur === moi.id ? moi.email : 'Responsable actuel', valeur));
  champs().assignee_id.replaceChildren(new Option('Personne', ''), ...options);
  champs().assignee_id.value = valeur;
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
  if (c === 'assignee_id') remplirPersonnes(valeur); else if (c === 'status') remplirColonne(valeur); else champs()[c].value = valeur;
  if (c in LIMITES) jauger(c);
}
// Ce qui serait écrit dans la base.
const aEcrire = (c) => (c === 'title' ? champs().title.value.trim() : champs()[c].value || null);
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
  for (const c of Object.keys(LIMITES)) jauger(c);
});

function dessinerFixe(t) {
  $('[data-rendu]').hidden = !t.report;
  $('[data-rendu-texte]').textContent = t.report ?? '';
  const jour = { day: 'numeric', month: 'long', year: 'numeric' };
  $('[data-agent]').textContent = marque(t) || '';
  $('[data-dates]').textContent = !t.id ? '' : [`créée le ${date(t.created_at, jour)}${t.created_by && personnes ? ` par ${nomDe(t.created_by)}` : ''}`,
    t.completed_at && `terminée le ${date(t.completed_at, jour)}`].filter(Boolean).join(' · ');
}
function viderFiche() {
  formFiche.reset();
  for (const c of Object.keys(LIMITES)) jauger(c);
  champs().status.replaceChildren();
  champs().assignee_id.replaceChildren();
  for (const s of ['[data-agent]', '#fige', '[data-rendu-texte]', '[data-dates]', '[data-conflit]', '[data-erreur]']) $(s).textContent = '';
}

// `id` nul : nouvelle carte, dans Backlog.
function ouvrirFiche(id, reprise) {
  const t = id ? taches.get(id) ?? reprise?.carte : { title: '', status: 'backlog', assignee_id: moi.id };
  if (!t || fiche || $('#fiche').open) return;
  if (menuDe) $('#menu').hidePopover();
  viderFiche();
  // `carte` : dernière version connue ; `origine` : ce que le champ montrait ; `recu` : la valeur de la base correspondante ;
  // `annonce` : la valeur d'un autre, affichée comme bientôt remplacée ; `suivis` : champs mis à jour sous le curseur.
  fiche = { id, cle: reprise?.cle ?? {}, carte: t, origine: {}, recu: {}, annonce: {}, suivis: new Set() };
  $('#t-fiche').textContent = id ? 'Carte' : 'Nouvelle carte';
  for (const s of ['[data-colonne]', '[data-supprimer]', '[data-fermer]']) $(s).hidden = !id;
  $('[data-annuler]').hidden = Boolean(id);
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
  dessinerFixe(t);
  occuper(false);
  $('#fiche').showModal();
  champs().title.focus();
  champs().title.setSelectionRange(0, 0);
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
  champs().assignee_id.disabled = oui;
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
  const lisible = (c) => ({ status: COLONNES[t.status], assignee_id: t.assignee_id ? nomDe(t.assignee_id) : 'Personne' }[c] ?? (abreger(t[c] ?? '', 300) || 'vide'));
  const texte = [...Object.keys(fiche.annonce).map((c) => `${CHAMPS[c]} : changé ailleurs pendant votre saisie. Enregistrer remplacera « ${lisible(c)} ».`),
    ...[...fiche.suivis].map((c) => `${CHAMPS[c]} : changé ailleurs, le champ montre la nouvelle valeur.`)].join('\n');
  if ($('[data-conflit]').textContent !== texte) $('[data-conflit]').textContent = texte;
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
  for (const c of Object.keys(LIMITES)) if (long(c) > LIMITES[c]) {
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
          valeurs.position = placer(liste, liste.length).position;
        }
        if (!await modifier(id, valeurs, { updated_at })) throw erreur('depasse', DEPASSE);
      });
      if (n !== tour) return;
      occuper(false);
      fermerFiche(true);
      return dire('Carte enregistrée.');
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
$('.gestes kbd').textContent = MAC ? 'Cmd+Entrée' : 'Ctrl+Entrée';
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
  const [n, auteur, compare] = [tour, moi.id, charge];
  const saisie = JSON.stringify(lireFiche());
  const connues = new Set(serveur.keys());
  occuper(true, 'Création…');
  let echec;
  try {
    await ecrire(async () => {
      const t = await base.creer({ title, description, assignee_id, status: 'backlog', position: placer(cartes('backlog'), 0).position });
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
    if (!garde.brouillons.length) garde = null;
  }
  if (fiche?.cle === cle && JSON.stringify(lireFiche()) === saisie) fermerFiche(true);
}

async function fermerFiche(sansDemander = false) {
  if (!fiche || enregistre) return;
  if (!sansDemander && modifies().length && !await confirmer(...(fiche.id ? ['Fermer sans enregistrer ?', 'Vos modifications de cette carte seront perdues.', 'Continuer', 'Fermer'] : ['Abandonner cette carte ?', 'Votre texte sera perdu.', 'Continuer', 'Abandonner']))) return;
  if (!fiche) return; // session perdue pendant la question
  fermeture = true;
  $('#fiche').close();
}
$('#fiche').addEventListener('close', () => {
  // Deux retours de suite sur Android ferment sans passer par `cancel` : la saisie revient.
  const voulue = fermeture;
  fermeture = false;
  if (fiche && !voulue && (enregistre || modifies().length)) return $('#fiche').showModal();
  const id = fiche?.id;
  fiche = null;
  viderFiche();
  // Le navigateur rend le focus ; sauf si la carte a été redessinée. Jamais repris à un autre champ.
  if (id && document.activeElement === document.body) noeuds.get(id)?.li.querySelector('a').focus({ preventScroll: true });
  reprendre();
});
for (const s of ['[data-fermer]', '[data-annuler]']) $(s).addEventListener('click', () => fermerFiche());
$('#ajouter').addEventListener('click', () => ouvrirFiche(null));
$('#fiche').addEventListener('cancel', (e) => { e.preventDefault(); fermerFiche(); });
$('#fiche').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); fermerFiche(); } });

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
  if (!await confirmer('Supprimer cette carte ?', `« ${taches.get(id)?.title ?? ''} » sera effacée. Vous ne pourrez pas la récupérer.`, 'Garder', 'Supprimer')) return;
  if (n !== tour || fiche?.id !== id) return;
  $('[data-erreur]').textContent = '';
  occuper(true);
  let faite;
  try {
    await ecrire(async () => { faite = await base.supprimer(id); serveur.delete(id); });
    if (n !== tour) return;
    occuper(false);
    fermerFiche(true);
    dire(faite ? 'Carte supprimée.' : 'Cette carte était déjà supprimée.');
    $('[data-vue=tableau] h1').focus();
  } catch (e) {
    if (n !== tour) return;
    occuper(false);
    $('[data-erreur]').textContent = `La carte n’a pas été supprimée. ${e.message}`;
  }
});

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

const saisieEnCours = () => Boolean(garde) || (fiche !== null && modifies().length > 0);
let depart = false; // rechargement voulu, saisie déjà confirmée
addEventListener('beforeunload', (e) => { if (!depart && (saisieEnCours() || attente)) e.preventDefault(); });

// ---------- Rafraîchir ----------

// Version publiée. L'adresse unique évite aussi le cache de GitHub Pages.
async function lireVersion() {
  try {
    const r = await fetch(`version.json?v=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(DELAI) });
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
  $('#menu').hidePopover();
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
