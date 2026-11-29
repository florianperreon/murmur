import { lienRapport, mesAnalyses, supprimerAnalyse } from './analyses.js';
import { compter } from './db.js';
import { monter } from './compte-formulaire.js';
import { fermerSuppression, ouvrirSuppression, suppressionEnCours } from './compte-suppression.js';
import { deconnecter, mesDemandes, oublierCompte, pret, supabase, supprimerDemande, surChangement, utilisateur } from './session.js';

const BIENS = { maison: 'Maison', appartement: 'Appartement' };
const DOUTES = { fissures: 'fissures', humidite: 'humidité', electricite: 'électricité', toiture: 'toiture', autre: 'autre chose' };
const CLASSES = { "rien d'urgent": 'ok', 'expert recommandé': 'attention', 'expert urgent': 'urgent' };

const $ = (s) => document.querySelector(s);
const el = (nom, texte, classe = '') => Object.assign(document.createElement(nom), { textContent: texte ?? '', className: classe });
let moi = null;        // compte affiché
let formulaire = null; // formulaire de compte monté
let tour = 0;          // annule l'affichage d'une lecture dépassée
let tourAnalyses = 0;

function montrer(vue) {
  for (const s of document.querySelectorAll('[data-vue]')) s.hidden = s.dataset.vue !== vue;
  $('#sortir').hidden = vue !== 'demandes';
  if (vue !== 'attente') $(`[data-vue=${vue}] h1`).focus();
}

function dire(message = '', erreur = '') {
  $('#message').textContent = message;
  $('#erreur').textContent = erreur;
}
function direAnalyses(message = '', erreur = '') {
  $('#message-analyses').textContent = message;
  $('#erreur-analyses').textContent = erreur;
}

// Rien du compte précédent ne reste dans la page.
function vider() {
  tour++;
  tourAnalyses++;
  moi = null;
  dire();
  direAnalyses();
  $('#email').textContent = '';
  $('#admin').hidden = true;
  $('#liste').replaceChildren();
  $('#vide').hidden = true;
  $('#analyses').replaceChildren();
  $('#vide-analyses').hidden = true;
  if ($('#confirmer').open) $('#confirmer').close('');
  fermerSuppression();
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
  const listes = Promise.all([charger(), chargerAnalyses()]);
  if (location.hash === '#t-analyses') listes.then(() => { if (moi === u) $('#t-analyses').focus(); }); // « Mes analyses » de l'en-tête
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

const jour = (date) => new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const sujet = (d) => [BIENS[d.property_type] ?? 'Logement', ...(d.concerns ?? []).map((x) => DOUTES[x] ?? x)].join(', ');

function ligne(d) {
  const li = el('li');
  const photos = d.photos?.length ?? 0;
  const details = [pret ? null : 'Exemple fictif', d.location, `envoyée le ${jour(d.created_at)}`, `${photos} photo${photos > 1 ? 's' : ''}`];
  const titre = el('h3', sujet(d));
  titre.id = `d-${d.id}`;
  const publie = Boolean(d.published_at && d.verdict);
  const etat = publie ? d.verdict.charAt(0).toUpperCase() + d.verdict.slice(1).replace("'", '’') : 'En attente de lecture par un expert';
  const lien = el('a', publie ? 'Lire l’avis' : 'Ouvrir le lien de suivi');
  lien.href = `avis.html#${encodeURIComponent(d.id)}`;
  li.append(titre, el('p', details.filter(Boolean).join(' · '), 'note'), el('p', etat, `etat ${publie ? CLASSES[d.verdict] ?? '' : 'attente'}`), gestes(titre, lien, (bouton) => supprimer(d, bouton)));
  return li;
}

function gestes(titre, lien, surSuppression) {
  const effacer = el('button', 'Supprimer', 'discret');
  effacer.type = 'button';
  effacer.addEventListener('click', () => surSuppression(effacer));
  for (const geste of [lien, effacer]) geste.setAttribute('aria-describedby', titre.id);
  const div = el('div', '', 'gestes');
  div.append(lien, effacer);
  return div;
}

function ligneAnalyse(a) {
  const li = el('li');
  const titre = el('h3', a.label);
  titre.id = `a-${a.id}`;
  const lien = el('a', 'Rouvrir le rapport');
  lien.href = lienRapport(a);
  li.append(titre, el('p', `enregistrée le ${jour(a.created_at)}`, 'note'),
    el('p', `${a.points} point${a.points > 1 ? 's' : ''} à regarder de près`, `etat ${a.points ? 'attention' : 'attente'}`),
    gestes(titre, lien, (bouton) => retirerAnalyse(a, bouton)));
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

// Même règle que charger(). Les deux listes sont indépendantes : l'une peut échouer sans l'autre.
async function chargerAnalyses() {
  const n = ++tourAnalyses;
  $('#analyses').setAttribute('aria-busy', 'true');
  direAnalyses('Chargement…');
  try {
    const analyses = await mesAnalyses();
    if (n !== tourAnalyses) return false;
    direAnalyses();
    $('#analyses').replaceChildren(...analyses.map(ligneAnalyse));
    $('#vide-analyses').hidden = analyses.length > 0;
    return true;
  } catch (e) {
    if (n !== tourAnalyses && (e.code !== 'session' || moi)) return false;
    if (e.code === 'session') demanderConnexion(e.message);
    else direAnalyses('', `Vos analyses n’ont pas pu être chargées. ${e.message}`);
    return false;
  } finally {
    if (n === tourAnalyses) $('#analyses').removeAttribute('aria-busy');
  }
}

function confirmer(titre, quoi, perte) {
  const boite = $('#confirmer');
  $('#t-confirmer').textContent = titre;
  $('#quoi').textContent = quoi;
  $('#perte').textContent = perte;
  boite.returnValue = '';
  boite.showModal();
  return new Promise((r) => boite.addEventListener('close', () => r(boite.returnValue === 'oui'), { once: true }));
}

async function supprimer(d, bouton) {
  const compte = moi;
  if (!await confirmer('Supprimer cette demande ?', sujet(d), 'La demande, ses photos et son avis seront effacés. Vous ne pourrez pas les récupérer.') || moi !== compte) return;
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
  $('#t-demandes').focus();
}

async function retirerAnalyse(a, bouton) {
  const compte = moi;
  if (!await confirmer('Supprimer cette analyse ?', a.label, 'L’adresse, la date et le nombre de points seront effacés de votre compte.') || moi !== compte) return;
  direAnalyses('Suppression…');
  bouton.disabled = true;
  let echec = null;
  try { await supprimerAnalyse(a); } catch (e) { echec = e; }
  if (echec?.code === 'session' && (moi === compte || !moi)) return demanderConnexion(echec.message);
  if (moi !== compte) return;
  const lues = await chargerAnalyses(); // après un échec aussi : la réponse a pu se perdre après l'effacement
  if (moi !== compte) return;
  if (echec) direAnalyses('', `L’analyse n’a pas pu être supprimée. ${echec.message}`);
  else if (lues) direAnalyses('Analyse supprimée.');
  bouton.disabled = false;
  $('#t-analyses').focus();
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

$('#ouvrir-suppression').addEventListener('click', () => {
  const compte = moi;
  ouvrirSuppression(compte, {
    surFini() {
      if (moi === compte) {
        vider();
        montrer('supprime');
      }
      oublierCompte(compte).catch((e) => console.error(e)); // la base ne connaît plus ce compte : rien à attendre
    },
    surSession(message) { if (moi === compte) demanderConnexion(message); },
  });
});
$('#sortir').addEventListener('click', () => {
  deconnecter().catch((e) => console.error(e)); // efface la session d'ici sans attendre le réseau
  demanderConnexion();
});
$('[data-vue=panne] [data-reessayer]').addEventListener('click', demarrer);
$('[data-vue=demandes] [data-reessayer]').addEventListener('click', async () => { dire(); if (await charger()) dire('Liste à jour.'); });
$('#relire-analyses').addEventListener('click', async () => { if (await chargerAnalyses()) direAnalyses('Liste à jour.'); });
// Pendant la suppression, une déconnexion est le cours normal : c'est elle qui rend compte.
surChangement((u) => { if (u) ouvrir(u); else if (moi && !suppressionEnCours()) demanderConnexion('Vous êtes déconnecté.'); });
// Retour arrière sur une page gardée telle quelle : le compte a pu être supprimé ou changé depuis.
addEventListener('pageshow', async (e) => {
  if (!e.persisted || !moi) return;
  const compte = moi;
  const u = await utilisateur().catch(() => compte);
  if (moi !== compte || suppressionEnCours()) return;
  if (u) ouvrir(u); else demanderConnexion('Vous êtes déconnecté.');
});

if (!pret) $('#demo').hidden = false;
demarrer();
