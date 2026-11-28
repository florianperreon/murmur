import { config } from './config.js';
import { compter } from './db.js';
import { contexte, suggerer } from './contexte.js';

if (config.prix !== null) {
  for (const el of document.querySelectorAll('[data-prix]')) {
    el.textContent = `${config.prix} € par logement`;
    el.hidden = false;
  }
}

compter('vue_accueil');
for (const lien of document.querySelectorAll('[data-commencer]')) {
  // On laisse au plus 400 ms à l'enregistrement avant de changer de page.
  lien.addEventListener('click', async (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    await Promise.race([compter('clic_commencer'), new Promise((r) => setTimeout(r, 400))]);
    location.href = lien.href;
  });
}

// --- Aperçu par adresse. Rien n'est gardé : ni stockage local, ni base, ni adresse dans l'URL. ---
const $ = (id) => document.getElementById(id);
const [champ, liste, message, resultat, listeFaits] = ['adresse', 'suggestions', 'message-adresse', 'resultat', 'faits'].map($);
const NIVEAUX = { 'a-verifier': 'À vérifier', ras: 'Rien de signalé', inconnu: 'Pas d’information' };

const LIEN = /^(https?:|www\.)/i; // un lien d'annonce ne part pas au service d'adresses

let choix = [];      // suggestions affichées
let actif = -1;      // option survolée au clavier
let retenu = null;   // adresse choisie
let recherche, lecture, minuteur;

const dire = (texte, erreur = false) => {
  message.textContent = texte;
  message.classList.toggle('en-erreur', erreur);
  champ.setAttribute('aria-invalid', String(erreur && champ.value.trim().length < 3)); // une panne n'est pas une erreur de saisie
};
const creer = (balise, classe, texte) => Object.assign(document.createElement(balise), { className: classe, textContent: texte ?? '' });

function fermer() {
  liste.hidden = true;
  actif = -1;
  champ.setAttribute('aria-expanded', 'false');
  champ.removeAttribute('aria-activedescendant');
}

function surligner(i) {
  actif = i;
  [...liste.children].forEach((li, n) => li.setAttribute('aria-selected', String(n === i)));
  champ.setAttribute('aria-activedescendant', `suggestion-${i}`);
  liste.children[i].scrollIntoView({ block: 'nearest' });
}

function ouvrir(trouves) {
  choix = trouves;
  liste.replaceChildren(...choix.map((c, i) => {
    const li = creer('li', '', c.libelle);
    li.id = `suggestion-${i}`;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', 'false');
    li.addEventListener('mousedown', (e) => e.preventDefault()); // le champ garde le focus
    li.addEventListener('click', () => retenir(choix[i]));
    return li;
  }));
  fermer();
  if (!choix.length) return;
  liste.hidden = false;
  liste.scrollIntoView({ block: 'nearest' });
  champ.setAttribute('aria-expanded', 'true');
}

// Rend true si la recherche s'est terminée (et n'a pas été remplacée par une autre).
async function chercher() {
  clearTimeout(minuteur);
  recherche?.abort();
  const moi = recherche = new AbortController();
  const texte = champ.value.trim();
  if (texte.length < 3) { ouvrir([]); dire(''); return false; }
  if (LIEN.test(texte)) { ouvrir([]); dire('Les liens d’annonce ne sont pas pris en charge. Entrez l’adresse du logement.', true); return false; }
  try {
    const trouves = await suggerer(texte, moi.signal);
    if (moi.signal.aborted) return false;
    ouvrir(trouves);
    dire(trouves.length ? `${trouves.length} adresse${trouves.length > 1 ? 's' : ''} proposée${trouves.length > 1 ? 's' : ''}.` : 'Aucune adresse trouvée. Essayez avec la rue et la commune.');
    return true;
  } catch {
    if (moi.signal.aborted) return false;
    ouvrir([]);
    dire('Le service d’adresses ne répond pas. Réessayez, ou envoyez directement vos photos.', true);
    return false;
  }
}

function oublier() {
  lecture?.abort();
  retenu = null;
  resultat.hidden = true;
  listeFaits.replaceChildren();
}

// Ferme le clavier du téléphone et amène le résultat en haut de l'écran.
function viser() {
  const titre = $('titre-resultat');
  titre.focus({ preventScroll: true });
  titre.scrollIntoView({ block: 'start' });
}

function retenir(adresse) {
  clearTimeout(minuteur);
  recherche?.abort();
  champ.value = adresse.libelle;
  fermer();
  retenu = adresse;
  montrer();
  viser();
}

function afficher(faits) {
  listeFaits.replaceChildren(...faits.map((f) => {
    const li = creer('li', `fait ${f.niveau}`);
    const lien = creer('a', '', f.source);
    Object.assign(lien, { href: f.lien, target: '_blank', rel: 'noopener noreferrer' });
    lien.setAttribute('aria-label', `${f.source} (nouvel onglet)`);
    const source = creer('p', 'source', 'Source : ');
    source.append(lien);
    li.append(creer('p', 'niveau', NIVEAUX[f.niveau]), creer('h3', '', f.titre), creer('p', '', f.phrase), source);
    return li;
  }));
}

async function montrer() {
  lecture?.abort();
  const moi = lecture = new AbortController();
  $('titre-resultat').textContent = retenu.libelle;
  $('imprecis').hidden = retenu.precis;
  $('reessayer').hidden = true;
  listeFaits.replaceChildren();
  resultat.hidden = false;
  resultat.setAttribute('aria-busy', 'true');
  dire('Lecture des sources publiques…');
  try {
    const faits = await contexte(retenu, { signal: moi.signal, surFaits: afficher });
    const nombre = (n) => faits.filter((f) => f.niveau === n).length;
    const echecs = faits.filter((f) => f.echec).length;
    afficher(faits);
    $('reessayer').hidden = !echecs;
    dire(echecs === faits.length
      ? 'Géorisques ne répond pas pour le moment. Vous pouvez quand même envoyer vos photos.'
      : `${[['a-verifier', 'à vérifier'], ['ras', 'sans signalement'], ['inconnu', 'sans information']]
        .map(([n, mots]) => [nombre(n), mots]).filter(([n]) => n).map(([n, mots]) => `${n} ${mots}`).join(', ')}.`, echecs === faits.length);
  } catch {
    if (moi.signal.aborted) return; // une autre adresse a pris la suite
    dire('La lecture a échoué. Réessayez, ou envoyez directement vos photos.', true);
    $('reessayer').hidden = false;
  }
  resultat.setAttribute('aria-busy', 'false');
}

champ.addEventListener('input', () => {
  oublier();
  clearTimeout(minuteur);
  recherche?.abort();
  minuteur = setTimeout(chercher, 250);
});
champ.addEventListener('blur', fermer);
champ.addEventListener('focus', () => { if (!retenu && choix.length && champ.value.trim().length >= 3) ouvrir(choix); });
champ.addEventListener('keydown', (e) => {
  if (e.isComposing) return;
  if (e.key === 'Escape') { if (!liste.hidden) { e.preventDefault(); fermer(); } return; }
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && choix.length) {
    e.preventDefault();
    if (liste.hidden) ouvrir(choix);
    const pas = e.key === 'ArrowDown' ? 1 : -1;
    surligner(actif < 0 ? (pas > 0 ? 0 : choix.length - 1) : (actif + pas + choix.length) % choix.length);
  }
});
$('form-adresse').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (actif >= 0) return retenir(choix[actif]);
  if (retenu) return retenir(retenu);
  if (champ.value.trim().length < 3) { dire('Entrez au moins trois caractères.', true); champ.focus(); return; }
  champ.focus();
  dire('Recherche de l’adresse…');
  if (!await chercher() || !choix.length) return;
  if (choix.length === 1) retenir(choix[0]);
  else dire('Choisissez l’adresse dans la liste.');
});
for (const exemple of document.querySelectorAll('[data-exemple]')) {
  exemple.addEventListener('click', async () => {
    oublier();
    champ.value = exemple.dataset.exemple;
    dire('Recherche de l’adresse…');
    if (await chercher() && choix.length) retenir(choix[0]);
  });
}
$('reessayer').addEventListener('click', () => { $('reessayer').hidden = true; montrer(); viser(); });
