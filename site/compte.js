import { compter } from './db.js';
import { monter } from './compte-formulaire.js';
import { deconnecter, mesDemandes, pret, supabase, supprimerDemande, surChangement, utilisateur } from './session.js';

const BIENS = { maison: 'Maison', appartement: 'Appartement' };
const DOUTES = { fissures: 'fissures', humidite: 'humidité', electricite: 'électricité', toiture: 'toiture', autre: 'autre chose' };
const CLASSES = { "rien d'urgent": 'ok', 'expert recommandé': 'attention', 'expert urgent': 'urgent' };

const $ = (s) => document.querySelector(s);
const el = (nom, texte, classe = '') => Object.assign(document.createElement(nom), { textContent: texte ?? '', className: classe });
let moi = null;        // compte affiché
let formulaire = null; // formulaire de compte monté
let tour = 0;          // annule l'affichage d'une lecture dépassée

function montrer(vue) {
  for (const s of document.querySelectorAll('[data-vue]')) s.hidden = s.dataset.vue !== vue;
  $('#sortir').hidden = vue !== 'demandes';
  if (vue !== 'attente') $(`[data-vue=${vue}] h1`).focus();
}

function dire(message = '', erreur = '') {
  $('#message').textContent = message;
  $('#erreur').textContent = erreur;
}

// Rien du compte précédent ne reste dans la page.
function vider() {
  tour++;
  moi = null;
  dire();
  $('#email').textContent = '';
  $('#admin').hidden = true;
  $('#liste').replaceChildren();
  $('#vide').hidden = true;
  if ($('#confirmer').open) $('#confirmer').close('');
}

function demanderConnexion(raison = '') {
  vider();
  $('#raison').textContent = raison;
  montrer('connexion');
  formulaire ??= monter($('#formulaire-compte'), {
    redirection: true, // rien à perdre sur cette page
    surConnecte(u, { nouveau }) {
      formulaire = null;
      if (nouveau) compter('compte_cree');
      ouvrir(u);
    },
  });
}

function ouvrir(u) {
  if (moi?.id === u.id) return;
  vider();
  formulaire?.demonter();
  formulaire = null;
  moi = u;
  $('#email').textContent = u.email;
  montrer('demandes');
  charger();
  proposerRoadmap();
}

// Le lien n'est qu'un raccourci : c'est la base qui réserve la roadmap aux admins.
async function proposerRoadmap() {
  if (!pret) return;
  const compte = moi;
  try {
    const { data } = await (await supabase()).rpc('is_admin');
    if (moi === compte) $('#admin').hidden = data !== true;
  } catch (e) { console.error(e); }
}

const sujet = (d) => [BIENS[d.property_type] ?? 'Logement', ...(d.concerns ?? []).map((x) => DOUTES[x] ?? x)].join(', ');

function ligne(d) {
  const li = el('li');
  const photos = d.photos?.length ?? 0;
  const envoi = new Date(d.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const details = [pret ? null : 'Exemple fictif', d.location, `envoyée le ${envoi}`, `${photos} photo${photos > 1 ? 's' : ''}`];
  const titre = el('h2', sujet(d));
  titre.id = `d-${d.id}`;
  const publie = Boolean(d.published_at && d.verdict);
  const etat = publie ? d.verdict.charAt(0).toUpperCase() + d.verdict.slice(1).replace("'", '’') : 'En attente de lecture par un expert';
  const lien = el('a', publie ? 'Lire l’avis' : 'Ouvrir le lien de suivi');
  lien.href = `avis.html#${encodeURIComponent(d.id)}`;
  const effacer = el('button', 'Supprimer', 'discret');
  effacer.type = 'button';
  effacer.addEventListener('click', () => supprimer(d, effacer));
  for (const geste of [lien, effacer]) geste.setAttribute('aria-describedby', titre.id);
  const gestes = el('div', '', 'gestes');
  gestes.append(lien, effacer);
  li.append(titre, el('p', details.filter(Boolean).join(' · '), 'note'), el('p', etat, `etat ${publie ? CLASSES[d.verdict] ?? '' : 'attente'}`), gestes);
  return li;
}

// Rend true si la liste est à jour à l'écran.
async function charger() {
  const n = ++tour;
  $('#liste').setAttribute('aria-busy', 'true');
  try {
    const demandes = await mesDemandes();
    if (n !== tour) return false;
    $('#liste').replaceChildren(...demandes.map(ligne));
    $('#vide').hidden = demandes.length > 0;
    return true;
  } catch (e) {
    if (n !== tour && e.code !== 'session') return false;
    if (e.code === 'session') demanderConnexion(e.message);
    else dire('', `Vos demandes n’ont pas pu être chargées. ${e.message}`);
    return false;
  } finally {
    $('#liste').removeAttribute('aria-busy');
  }
}

function confirmer(d) {
  const boite = $('#confirmer');
  $('#quoi').textContent = sujet(d);
  boite.returnValue = '';
  boite.showModal();
  return new Promise((r) => boite.addEventListener('close', () => r(boite.returnValue === 'oui'), { once: true }));
}

async function supprimer(d, bouton) {
  const compte = moi;
  if (!await confirmer(d) || moi !== compte) return;
  dire('Suppression…');
  bouton.disabled = true;
  try {
    await supprimerDemande(d);
    if (moi !== compte) return;
    await charger();
    dire('Demande supprimée.');
  } catch (e) {
    if (e.code === 'session') return demanderConnexion(e.message);
    if (moi !== compte) return;
    await charger(); // la réponse a pu se perdre après l'effacement : on relit l'état réel
    if (moi !== compte) return;
    dire('', `La demande n’a pas pu être supprimée en entier. ${e.message}`);
  }
  bouton.disabled = false;
  $('[data-vue=demandes] h1').focus();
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

$('#sortir').addEventListener('click', () => {
  deconnecter().catch((e) => console.error(e)); // efface la session d'ici sans attendre le réseau
  demanderConnexion();
});
$('[data-vue=panne] [data-reessayer]').addEventListener('click', demarrer);
$('[data-vue=demandes] [data-reessayer]').addEventListener('click', async () => { dire(); if (await charger()) dire('Liste à jour.'); });
surChangement((u) => { if (u) ouvrir(u); else if (moi) demanderConnexion('Vous êtes déconnecté.'); });

if (!pret) $('#demo').hidden = false;
demarrer();
