import { suggerer } from './contexte.js';
import { compterDeparts } from './departs.js';
import { publierDossier } from './rapport-dossier.js';
import { brancherAnnonce } from './annonce-collee.js';
import { brancherRecherche } from './rapport-recherche.js';
import { estLien, lireLien } from './rapport-lien.js';
import { fragmentAdresse, lireFragment } from './rapport-fragment.js';
import { avancerScan, fermerScan, ouvrirScan, tenirScan } from './rapport-scan.js';
import { lireSources } from './rapport-sources.js';
import { chapitres, identifier } from './rapport-chapitres.js';
import { afficherAnnonce, afficherChapitres, afficherIdentite, afficherPrix, afficherTitre, avancement } from './rapport-affichage.js';
import { monter as monterEnregistrement } from './rapport-enregistrer.js';
import { verrouiller } from './rapport-verrou.js';
import { cacherVue, montrerVue } from './rapport-vue.js';
import './rapport-visite.js';
import './rapport-nav.js';
import './rapport-autour.js';

const $ = (id) => document.getElementById(id);
const doux = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

let lecture;            // l'analyse en cours ; une nouvelle l'annule
let demande = null;     // ce que demande le fragment
let bien, resultats;
let typeAnnonce = null; // type lu dans le lien d'annonce, gardé quand on précise l'adresse

compterDeparts();
monterEnregistrement($('enregistrer'));
const recherche = brancherRecherche({
  // Préciser l'adresse garde le prix et la surface de l'annonce ; une autre adresse est un autre bien.
  surAdresse: (adresse) => aller(fragmentAdresse({ ...adresse, type: typeAnnonce, ...(demande && bien?.echelle !== 'adresse' && { prix: demande.prix, surface: demande.surface }) })),
  surLien: (lien) => annonce.ouvrirLien(lien), // comme l'accueil
});
const annonce = brancherAnnonce(recherche);
// Un lien du panneau vers le bien déjà affiché ne change pas le fragment.
$('annonce-collee').addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="rapport.html#"]');
  if (!a || a.hash !== location.hash || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault();
  analyser(true);
});

function aller(fragment) {
  if (location.hash.slice(1) === fragment) analyser(true);
  else location.hash = fragment; // une entrée d'historique par analyse
}

// Adresse web d'une partie de la page, qui garde le bien demandé.
function versPartie(id) {
  const p = new URLSearchParams(location.hash.slice(1));
  p.set('vers', id);
  return `#${p}`;
}

function montrerPartie(id) {
  const cible = $(id);
  if (!cible) return;
  if (cible.matches('details:not(.apercu .chap:not(.offert))')) cible.open = true;
  const titre = cible.matches('details') ? cible.firstElementChild : cible.querySelector('h2, h3') ?? cible;
  if (titre.tabIndex < 0) titre.tabIndex = -1;
  titre.focus({ preventScroll: true });
  cible.scrollIntoView({ block: 'start', behavior: doux() });
}

// 'accueil' : rien demandé ; 'echec' : adresse à préciser ; 'lecture' ; 'pret'.
function etat(nom) {
  document.body.dataset.etat = nom;
  $('outils').hidden = nom !== 'pret';
  $('progression-bloc').hidden = nom !== 'lecture';
  $('rapport').hidden = nom !== 'pret';
  $('vie-privee-bloc').open = nom === 'accueil' || nom === 'echec';
  if (nom !== 'lecture') fermerScan();
}

function vider(titre, meta = '') {
  $('titre').textContent = titre;
  document.title = 'Rapport d’un logement · Previo';
  $('meta').textContent = meta;
  $('imprecis').hidden = true;
  $('reprendre').hidden = true;
  afficherAnnonce(null);
  afficherIdentite();
  cacherVue();
}

function echouer(message, { titre = 'Adresse à préciser', reprendre = false } = {}) {
  $('titre').textContent = titre;
  etat('echec');
  $('reprendre').hidden = !reprendre;
  recherche.dire(message, true);
}

// Retrouve le bien auprès du service d'adresses : rien du fragment n'est cru tel quel.
async function trouver({ adresse, id, echelle }, signal) {
  const texte = adresse.replace(/\s*\((\d{5})\)$/, ' $1');
  const trouves = await suggerer(texte, signal, { communes: echelle === 'commune' });
  const egal = (a) => a.libelle.toLowerCase() === adresse.toLowerCase();
  return trouves.find((a) => id && a.id === id) ?? trouves.find(egal) ?? (trouves.length === 1 && !id ? trouves[0] : null);
}

async function trouverCommune(lien, signal) {
  if (!lien.ville) return null;
  const trouves = await suggerer([lien.ville, lien.cp ?? lien.departement].filter(Boolean).join(' '), signal, { communes: true });
  const simple = (x) => x.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  if (lien.cp) return trouves.find((a) => a.cp === lien.cp) ?? trouves.find((a) => a.code?.slice(0, 2) === lien.cp.slice(0, 2)) ?? null;
  if (lien.departement) return trouves.find((a) => a.code?.toLowerCase().startsWith(lien.departement)) ?? null;
  // Ni code postal ni département : seulement si une seule commune porte ce nom.
  const homonymes = trouves.filter((a) => simple(a.commune) === simple(lien.ville));
  return homonymes.length === 1 ? homonymes[0] : null;
}

async function analyser(viser) {
  lecture?.abort();
  const moi = lecture = new AbortController();
  publierDossier();
  resultats = bien = undefined;
  typeAnnonce = null;
  annonce.replier();
  demande = lireFragment(location.hash);
  vider('Quel logement regardez-vous ?');
  if (!demande) { recherche.afficher(''); etat('accueil'); return; }

  recherche.afficher(demande.adresse ?? demande.annonce);
  etat('lecture');
  avancement(0, 1);
  ouvrirScan(demande.adresse ?? 'Annonce');
  $('progression-texte').textContent = 'Recherche de l’adresse…';
  $('titre').textContent = demande.adresse ?? 'Annonce';
  let lien = null;
  try {
    if (demande.annonce) {
      lien = estLien(demande.annonce) ? lireLien(demande.annonce) : null;
      if (!lien) { echouer('Ce lien n’est pas lisible. Entrez l’adresse du logement.'); return; }
      typeAnnonce = lien.type;
      const commune = await trouverCommune(lien, moi.signal);
      if (moi.signal.aborted) return;
      afficherAnnonce(lien, commune?.libelle);
      if (!commune) { recherche.afficher(''); echouer('Le lien ne dit pas dans quelle commune est le bien. Entrez son adresse, ou au moins la commune.'); return; }
      bien = { ...commune, type: lien.type };
      recherche.afficher('');
    } else {
      const trouve = await trouver(demande, moi.signal);
      if (moi.signal.aborted) return;
      if (!trouve) { echouer('Adresse à préciser : choisissez-la dans la liste.'); recherche.focus(); await recherche.chercher(); return; }
      bien = { ...trouve, type: demande.type };
      recherche.afficher(trouve.libelle);
    }
  } catch {
    if (moi.signal.aborted) return;
    if (lien) afficherAnnonce(lien);
    echouer('Le service d’adresses ne répond pas. Réessayez dans un instant.', { titre: demande.adresse ?? 'Annonce', reprendre: true });
    return;
  }

  afficherTitre(bien);
  afficherPrix(demande);
  montrerVue(bien);
  if (viser) { $('titre').focus({ preventScroll: true }); $('entete-rapport').scrollIntoView({ block: 'start', behavior: doux() }); }
  await lireEtAfficher(moi.signal);
  if (moi.signal.aborted) return;
  if (demande.vers) montrerPartie(demande.vers);
}

function surAvance(faites, total, lus) {
  avancement(faites, total);
  avancerScan(faites, total, lus);
}

async function lireEtAfficher(signal) {
  let deja;
  try {
    const lus = await lireSources(bien, { signal, surAvance, deja: resultats });
    await tenirScan();
    signal.throwIfAborted();
    deja = Boolean(resultats);
    resultats = lus;
  } catch { return; } // annulée : une autre analyse a pris la suite
  const liste = chapitres(bien, resultats);
  afficherChapitres(liste, resultats, deja);
  afficherIdentite(bien, resultats);
  for (const a of document.querySelectorAll('#rapport a[data-vers]')) a.href = versPartie(a.dataset.vers);
  etat('pret');
  const { annee, type, dernier, certain } = identifier(bien, resultats);
  publierDossier({
    pret: true,
    libelle: bien.libelle, adresse: bien.echelle === 'adresse' ? bien.libelle : null, echelle: bien.echelle,
    id: bien.id, lat: bien.lat, lon: bien.lon, commune: bien.commune, codeCommune: bien.code,
    parcelle: resultats.cadastre?.valeur ?? null,
    annee, type,
    dpe: dernier && { numero: dernier.numero, etiquette: dernier.etiquette, ges: dernier.ges, etabli: dernier.etabli, finValidite: dernier.fin, surface: dernier.surface, certain },
    chapitres: liste,
  });
  verrouiller(demande, bien, liste);
}

$('reessayer').addEventListener('click', async () => {
  lecture?.abort();
  const moi = lecture = new AbortController();
  $('reessayer').disabled = true;
  $('annonce-etat').textContent = 'Nouvelle lecture des sources sans réponse…';
  await lireEtAfficher(moi.signal);
  $('reessayer').disabled = false;
  if (moi.signal.aborted) return;
  if ($('pannes').hidden) montrerPartie('en-bref'); else $('reessayer').focus();
});
$('reprendre').addEventListener('click', () => analyser(true));
$('imprimer').addEventListener('click', () => print());
$('copier').addEventListener('click', async () => {
  const p = new URLSearchParams(location.hash.slice(1));
  p.delete('vers');
  p.delete('offert');
  p.delete('prix');
  p.delete('surface');
  let texte = 'Lien copié';
  try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}#${p}`); } catch { texte = 'Copie impossible'; }
  $('copier').textContent = texte;
  setTimeout(() => { $('copier').textContent = 'Copier le lien'; }, 1800);
});

// Les liens du rapport font défiler sans changer le bien demandé.
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[data-vers]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault();
  montrerPartie(a.dataset.vers);
});
// Sur papier, rien de replié, sauf ce qui n'a pas été lu.
let replies = [];
addEventListener('beforeprint', () => { replies = [...document.querySelectorAll('#rapport details:not([open], [data-etat="a-lire"])')]; replies.forEach((d) => { d.open = true; }); });
addEventListener('afterprint', () => replies.forEach((d) => { d.open = false; }));

addEventListener('hashchange', () => analyser(true));
analyser(false);
