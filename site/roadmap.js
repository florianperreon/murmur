// Roadmap de l'équipe. Les droits sont tenus par schema.sql : ici on ne fait que les suivre, et rien
// d'autre que is_admin() n'est demandé pour un compte qui n'est pas admin.
import { compter } from './db.js';
import { monter } from './compte-formulaire.js';
import { deconnecter, pret, supabase, surChangement, utilisateur } from './session.js';

const COLONNES = { backlog: 'Backlog', ready: 'Prêt', in_progress: 'En cours', done: 'Terminé' };
const NOTES = { ready: 'Un agent libre prend la première carte sans personne affectée.' };
const CHAMPS = { title: 'Titre', description: 'Description', status: 'Colonne', assignee_id: 'Affectée à' };
const LUS = 'id,title,description,status,position,assignee_id,agent,report,created_by,created_at,updated_at,completed_at';
const PERIODE = 10000;
const DELAI = 15000;
const MAX = 500;
const PAS = 1024;    // entre deux cartes ajoutées à un bout
const ECART = 1e-6;  // en dessous, on renumérote

const $ = (s) => document.querySelector(s);
const el = (nom, texte, classe = '') => Object.assign(document.createElement(nom), { textContent: texte ?? '', className: classe });
const date = (iso, o = { day: 'numeric', month: 'short' }) => new Date(iso).toLocaleDateString('fr-FR', o);
const erreur = (code, message, cause) => Object.assign(new Error(message, { cause }), { code });

// ---------- Base ----------

const REFUS = {
  assigne_non_admin: 'Cette personne n’est plus admin : choisissez-en une autre.',
  limite_taches: `La roadmap est pleine (${MAX} cartes). Supprimez-en avant d’en créer.`,
};
const ABSENTE = 'Cette carte n’existe plus : elle a été supprimée ailleurs.';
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
  // Rien en retour : la carte n'existe plus, ou l'accès a été retiré.
  // `status` : n'écrit que si la carte est encore dans cette colonne.
  modifier: async (id, v, status) => (await demander((sb) => {
    const r = sb.from('tasks').update(v).eq('id', id);
    return (status ? r.eq('status', status) : r).select(LUS);
  }))[0],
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
    const t = { id: crypto.randomUUID(), description: null, status: 'backlog', assignee_id: null, agent: null, report: null, created_by: moi?.id ?? null, created_at: maintenant, updated_at: maintenant, completed_at: null, ...v };
    if (t.status === 'done') t.completed_at = maintenant;
    fictives.set(t.id, t);
    return structuredClone(t);
  },
  async modifier(id, v, status) {
    const t = fictives.get(id);
    if (!t || (status && t.status !== status)) return undefined;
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
let fiche = null;        // carte ouverte : { id, origine, recu, annonce, suivis }
let enregistre = false;
let fermeture = false;   // la carte ouverte se ferme parce qu'on l'a voulu
let menuDe = null;       // carte du menu « Déplacer »
let glisse = null;       // carte tenue à la souris
let garde = null;        // saisie mise de côté quand la session expire

const trier = (a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id);
const cartes = (colonne) => [...taches.values()].filter((t) => t.status === colonne).sort(trier);

function montrer(nom) {
  vue = nom;
  for (const s of document.querySelectorAll('[data-vue]')) s.hidden = s.dataset.vue !== nom;
  $('#sortir').hidden = nom === 'connexion' || nom === 'attente' || !moi;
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
    ['done', 'Exemple fictif : aperçu des risques à une adresse', { agent: 'w3', report: 'Fusionné dans main.\nTests passés sur mobile et bureau.' }],
  ].forEach(([status, title, plus], i) => demo.creer({ status, title, position: (i + 1) * PAS, created_by: null, ...plus }));
}
// Plusieurs gestes peuvent échouer d'un coup : aucun n'est tu.
const completer = (message) => alerter([$('#erreur').textContent, message].filter(Boolean).join(' '));

// ---------- Compte ----------

// Rien du compte précédent ne reste dans la page. `garder` : la session a expiré, la saisie attend
// en mémoire que le même compte se reconnecte.
function vider(garder = false) {
  const rapides = Object.fromEntries([...zones].map(([c, z]) => [c, z.champ.value]));
  if (garder && moi && vue === 'tableau') {
    // Une saisie mise de côté et pas encore rendue reste en attente.
    const brouillon = fiche && modifies().length ? { ...fiche, valeurs: lireFiche() } : garde?.brouillon ?? null;
    garde = brouillon || Object.values(rapides).some(Boolean) ? { compte: moi.id, brouillon, rapides } : null;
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
  for (const z of zones.values()) { z.champ.value = ''; z.champ.readOnly = z.bouton.disabled = false; }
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
  for (const [c, z] of zones) z.champ.value = garde?.rapides[c] ?? '';
  chargerPersonnes();
  charger();
}

// Rouvre la carte dont la saisie attendait une reconnexion.
function reprendre() {
  const brouillon = garde?.brouillon;
  garde = null;
  if (!brouillon) return;
  if (serveur.has(brouillon.id)) ouvrirFiche(brouillon.id, brouillon);
  else alerter('La carte que vous modifiiez a été supprimée ailleurs.');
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
    if (fiche) remplirPersonnes(champs().assignee_id.value);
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

async function modifier(id, valeurs, status) {
  const t = await base.modifier(id, valeurs, status);
  if (t) serveur.set(id, t); else if (!status) serveur.delete(id);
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
    for (const d of decalees) await modifier(d.id, { position: d.position }, colonne);
    if (!await modifier(id, valeurs, t.status)) throw erreur('absente', PARTIE);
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

const zones = new Map(); // colonne -> { section, liste, nombre, champ, bouton, vide }
const noeuds = new Map(); // carte -> { li, signature } : une carte inchangée garde son élément

for (const [cle, nom] of Object.entries(COLONNES)) {
  const section = el('section', '', 'colonne');
  const h2 = el('h2', nom);
  h2.id = `c-${cle}`;
  section.setAttribute('aria-labelledby', h2.id);
  const nombre = el('span', '', 'nombre');
  h2.append(nombre);
  const champ = Object.assign(el('input'), { maxLength: 120, placeholder: 'Nouvelle carte', autocomplete: 'off' });
  champ.setAttribute('aria-label', `Titre de la nouvelle carte, ${nom}`);
  const bouton = el('button', 'Ajouter');
  const form = el('form', '', 'rapide');
  form.append(champ, bouton);
  const liste = el('ol', '', 'cartes');
  liste.setAttribute('aria-labelledby', h2.id);
  const vide = el('p', 'Aucune carte.', 'vide');
  section.append(h2, ...(NOTES[cle] ? [el('p', NOTES[cle], 'note')] : []), form, liste, vide);
  $('#colonnes').append(section);
  const zone = { section, liste, nombre, champ, bouton, vide };
  zones.set(cle, zone);
  form.addEventListener('submit', (e) => { e.preventDefault(); if (!bouton.disabled) ajouter(cle, zone); });
  section.addEventListener('dragover', (e) => { if (glisse) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; viser(cle, e.clientY); } });
  section.addEventListener('drop', (e) => { if (glisse) { e.preventDefault(); lacher(cle); } });
}

async function ajouter(colonne, { champ, bouton }) {
  const titre = champ.value.trim();
  if (!titre) return champ.focus();
  if (taches.size >= MAX) return alerter(REFUS.limite_taches);
  const n = tour;
  const connues = new Set(serveur.keys());
  alerter();
  bouton.disabled = champ.readOnly = true;
  let echec;
  try {
    await ecrire(async () => {
      const t = await base.creer({ title: titre, status: colonne, position: placer(cartes(colonne), 0).position });
      serveur.set(t.id, t);
      taches.set(t.id, t); // la création suivante en tient compte, même si d'autres écritures attendent
    });
  } catch (e) {
    echec = e;
  }
  if (n !== tour) return;
  // La réponse a pu se perdre après la création : on regarde avant de proposer de recommencer.
  if (echec?.code === 'reseau' && await charger()
    && [...serveur.values()].some((t) => !connues.has(t.id) && t.title === titre && t.created_by === moi.id)) echec = null;
  if (n !== tour) return;
  bouton.disabled = champ.readOnly = false;
  if (echec) return completer(`La carte n’a pas été créée. ${echec.message || 'Réessayez.'}`);
  champ.value = '';
  dire(`Carte créée dans ${COLONNES[colonne]}.`);
  if (document.activeElement === document.body || document.activeElement === bouton) champ.focus();
}

function nomDe(id) {
  if (!personnes) return 'Affectée';
  const p = personnes.find((x) => x.user_id === id);
  return p ? p.email.split('@')[0] : 'Ancien admin';
}

function dessinerCarte(t) {
  const li = el('li', '', 'carte');
  li.dataset.id = t.id;
  li.draggable = true;
  const lien = Object.assign(el('a', t.title), { href: '#', draggable: false, id: `t-${t.id}` });
  lien.setAttribute('role', 'button');
  const h3 = el('h3');
  h3.append(lien);
  const qui = el('p', '', 'qui');
  const infos = [t.assignee_id && el('strong', nomDe(t.assignee_id)), t.agent && `Agent ${t.agent}`, t.completed_at && `Terminée le ${date(t.completed_at)}`].filter(Boolean);
  infos.forEach((x, i) => qui.append(...(i ? [' · ', x] : [x])));
  const bouton = Object.assign(el('button', 'Déplacer', 'discret deplacer'), { type: 'button' });
  bouton.setAttribute('aria-describedby', `${lien.id} aide`);
  bouton.setAttribute('aria-haspopup', 'true');
  bouton.setAttribute('aria-keyshortcuts', 'Shift+ArrowUp Shift+ArrowDown Shift+ArrowLeft Shift+ArrowRight');
  const tete = el('div', '', 'tete');
  tete.append(h3, bouton);
  li.append(tete, ...(t.description ? [el('p', t.description.slice(0, 200), 'extrait')] : []), ...(infos.length ? [qui] : []));
  return li;
}

// Le menu ouvert et la carte tenue à la souris restent en place : on redessine ensuite.
function dessiner() {
  if (glisse || menuDe) return;
  const focus = document.activeElement;
  for (const id of noeuds.keys()) if (!taches.has(id)) { noeuds.get(id).li.remove(); noeuds.delete(id); }
  for (const [colonne, z] of zones) {
    const liste = cartes(colonne);
    liste.forEach((t, i) => {
      const signature = JSON.stringify([t.title, t.description, t.assignee_id && nomDe(t.assignee_id), t.agent, t.completed_at]);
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
  if (geste) neuf.querySelector(geste)?.focus({ preventScroll: true });
}

// Après un déplacement au menu, le clavier reste sur la carte.
const viserBouton = (id) => noeuds.get(id)?.li.querySelector('.deplacer').focus({ preventScroll: true });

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
  if (geste) bouger(t.id, geste);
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
    ...Object.entries(COLONNES).filter(([c]) => c !== t.status).map(([c, nom]) => choix(c, `Vers ${nom}`)));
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
function finirGlisse() {
  if (glisse) noeuds.get(glisse)?.li.classList.remove('prise');
  glisse = null;
  repere.remove();
  for (const z of zones.values()) z.section.classList.remove('vise');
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
champs().status.append(...Object.entries(COLONNES).map(([c, nom]) => new Option(nom, c)));

function remplirPersonnes(valeur) {
  const options = (personnes ?? []).map((p) => new Option(p.email, p.user_id));
  if (valeur && !options.some((o) => o.value === valeur)) options.push(new Option(personnes ? 'Ancien admin' : 'Personne affectée', valeur));
  champs().assignee_id.replaceChildren(new Option('Personne', ''), ...options);
  champs().assignee_id.value = valeur;
}
function remplir(c, valeur) {
  if (c === 'assignee_id') remplirPersonnes(valeur); else champs()[c].value = valeur;
}
function dessinerFixe(t) {
  $('[data-rendu]').hidden = !t.report;
  $('[data-rendu-texte]').textContent = t.report ?? '';
  const jour = { day: 'numeric', month: 'long', year: 'numeric' };
  $('[data-dates]').textContent = [t.agent && `Agent ${t.agent}`, `créée le ${date(t.created_at, jour)}${t.created_by && personnes ? ` par ${nomDe(t.created_by)}` : ''}`,
    t.completed_at && `terminée le ${date(t.completed_at, jour)}`].filter(Boolean).join(' · ');
}
function viderFiche() {
  formFiche.reset();
  champs().assignee_id.replaceChildren();
  for (const s of ['[data-rendu-texte]', '[data-dates]', '[data-conflit]', '[data-erreur]']) $(s).textContent = '';
}

function ouvrirFiche(id, reprise) {
  const t = taches.get(id);
  if (!t || $('#fiche').open) return;
  if (menuDe) $('#menu').hidePopover();
  viderFiche();
  // `origine` : ce que le champ montrait ; `recu` : la valeur de la base correspondante ;
  // `annonce` : la valeur d'un autre, affichée comme bientôt remplacée ; `suivis` : champs mis à jour sous le curseur.
  fiche = { id, origine: {}, recu: {}, annonce: {}, suivis: new Set() };
  for (const c of Object.keys(CHAMPS)) {
    remplir(c, versChamp(t, c));
    fiche.recu[c] = versChamp(t, c);
    fiche.origine[c] = champs()[c].value; // le champ retire les retours à la ligne d'un titre
  }
  if (reprise) {
    for (const c of Object.keys(CHAMPS)) if (reprise.valeurs[c] !== reprise.origine[c]) {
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
  if (reprise) synchroniser();
  chargerPersonnes();
}

function occuper(oui, texte = 'Enregistrer') {
  enregistre = oui;
  const boutons = [formFiche.querySelector('[type=submit]'), $('[data-supprimer]')];
  for (const b of boutons) b.disabled = oui;
  for (const c of ['title', 'description']) champs()[c].readOnly = oui;
  for (const c of ['status', 'assignee_id']) champs()[c].disabled = oui;
  boutons[0].textContent = texte;
}

// La base a changé pendant l'édition : les champs intacts suivent, les champs modifiés sont gardés
// et l'écart est dit. Rend les conflits, { champ: valeur de la base }.
function synchroniser() {
  if (!fiche || enregistre) return {};
  const t = serveur.get(fiche.id);
  if (!t) {
    occuper(false);
    formFiche.querySelector('[type=submit]').disabled = $('[data-supprimer]').disabled = true;
    $('[data-conflit]').textContent = `${ABSENTE} Votre texte reste ici : copiez-le avant de fermer.`;
    return {};
  }
  fiche.annonce = {};
  for (const c of Object.keys(CHAMPS)) {
    const actuelle = versChamp(t, c);
    if (actuelle === fiche.recu[c]) continue;
    const champ = champs()[c];
    if (champ.value !== fiche.origine[c]) {
      fiche.suivis.delete(c);
      if (actuelle !== champ.value) fiche.annonce[c] = actuelle;
      continue;
    }
    // Rien de saisi : le champ suit, même sous le curseur, qui ne bouge pas.
    const curseur = document.activeElement === champ ? [champ.selectionStart, champ.selectionEnd] : null;
    remplir(c, actuelle);
    fiche.recu[c] = actuelle;
    fiche.origine[c] = champ.value;
    if (curseur) fiche.suivis.add(c);
    if (curseur && champ.setSelectionRange) champ.setSelectionRange(...curseur);
  }
  const lisible = (c) => ({ status: COLONNES[t.status], assignee_id: t.assignee_id ? nomDe(t.assignee_id) : 'Personne' }[c] ?? (String(t[c] ?? '').slice(0, 300) || 'vide'));
  const texte = [...Object.keys(fiche.annonce).map((c) => `${CHAMPS[c]} : changé ailleurs pendant votre saisie. Enregistrer remplacera « ${lisible(c)} ».`),
    ...[...fiche.suivis].map((c) => `${CHAMPS[c]} : changé ailleurs, le champ montre la nouvelle valeur.`)].join('\n');
  if ($('[data-conflit]').textContent !== texte) $('[data-conflit]').textContent = texte;
  dessinerFixe(t);
  return fiche.annonce;
}

formFiche.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (enregistre || formFiche.querySelector('[type=submit]').disabled) return;
  const n = tour;
  const { id } = fiche;
  $('[data-erreur]').textContent = '';
  if (!modifies().length) return fermerFiche(true);
  if (!champs().title.value.trim()) {
    $('[data-erreur]').textContent = 'Donnez un titre à la carte.';
    return champs().title.focus();
  }
  // L'état de la base d'abord : on n'écrase que les valeurs annoncées à l'écran avant ce clic.
  const vus = { ...fiche.annonce };
  occuper(true, 'Enregistrement…');
  await file;
  const lu = await charger();
  if (n !== tour || fiche?.id !== id) return;
  if (!lu) { occuper(false); $('[data-erreur]').textContent = 'L’enregistrement a échoué. Votre texte est toujours là, réessayez.'; return; }
  enregistre = false;
  const conflits = Object.entries(synchroniser());
  if (!serveur.has(id)) return;
  if (conflits.some(([c, valeur]) => vus[c] !== valeur)) return occuper(false);
  const valeurs = Object.fromEntries(modifies().map((c) => [c, c === 'title' ? champs().title.value.trim() : champs()[c].value || null]));
  if (!Object.keys(valeurs).length) { occuper(false); return fermerFiche(true); }
  occuper(true, 'Enregistrement…');
  try {
    await ecrire(async () => {
      if (valeurs.status) {
        const liste = cartes(valeurs.status).filter((t) => t.id !== id);
        valeurs.position = placer(liste, liste.length).position;
      }
      if (!await modifier(id, valeurs)) throw erreur('absente', ABSENTE);
    });
    if (n !== tour) return;
    occuper(false);
    fermerFiche(true);
    dire('Carte enregistrée.');
  } catch (err) {
    if (n !== tour) return;
    occuper(false);
    $('[data-erreur]').textContent = `La carte n’a pas été enregistrée. ${err.message} Votre texte est toujours là.`;
    formFiche.querySelector('[type=submit]').focus();
  }
});

async function fermerFiche(sansDemander = false) {
  if (!fiche || enregistre) return;
  if (!sansDemander && modifies().length && !await confirmer('Fermer sans enregistrer ?', 'Vos modifications de cette carte seront perdues.', 'Continuer', 'Fermer')) return;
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
});
$('[data-fermer]').addEventListener('click', () => fermerFiche());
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

const saisieEnCours = () => Boolean(garde) || (fiche && modifies().length > 0) || [...zones.values()].some((z) => z.champ.value.trim());
addEventListener('beforeunload', (e) => { if (saisieEnCours() || attente) e.preventDefault(); });

function actualiser() {
  if (document.hidden || vue !== 'tableau' || glisse || attente || lectures || enregistre) return;
  charger();
}
setInterval(actualiser, PERIODE);
document.addEventListener('visibilitychange', actualiser);

surChangement((u) => { if (u) ouvrir(u); else if (moi) demanderConnexion('Vous êtes déconnecté.', true); });

if (!pret) $('#demo').hidden = false;
demarrer();
