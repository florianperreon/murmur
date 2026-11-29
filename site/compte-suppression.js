// Fenêtre « Supprimer mon compte ». Elle demande et affiche, rien de plus : c'est la base qui vérifie que
// l'identité vient d'être confirmée, par mot de passe ou Google (schema.sql, SUPPRESSION DE SON COMPTE).
import { LOGO, STYLE } from './compte-formulaire.js';
import { ecrire } from './contact.js';
import { connecter, erreurGoogle, etatSuppression, moyensDeConfirmer, preparerGoogle, pret, supprimerCompte, surRetourGoogle } from './session.js';

const MOT = 'SUPPRIMER';
const MESSAGES = {
  identifiants: 'Mot de passe incorrect. Rien n’a été effacé.',
  'google-bloque': 'Votre navigateur a bloqué la fenêtre Google. Autorisez les fenêtres de ce site, puis réessayez.',
  'google-ferme': 'La fenêtre Google s’est fermée avant la fin. Réessayez.',
  'google-annule': 'Confirmation annulée. Rien n’a été effacé.',
  'google-refus': 'La confirmation avec ce compte Google a été refusée.',
  'google-expire': 'Cette confirmation a expiré. Recommencez.',
  'google-ailleurs': 'Cette confirmation n’a pas été lancée ici. Recommencez.',
  serveur: 'Le service ne répond pas comme prévu. Réessayez plus tard.',
};
const $ = (s) => document.querySelector(s);
const boite = $('#suppression');
const champMdp = $('#s-mdp input');

const google = Object.assign(document.createElement('button'), { type: 'button', className: 'google', innerHTML: LOGO });
const libelle = document.createElement('span');
google.append(libelle);
google.setAttribute('aria-describedby', 's-aide-google s-erreur');
$('#s-google').append(Object.assign(document.createElement('style'), { textContent: STYLE }), google);

let vue = null;        // { compte, surFini, surSession } de la fenêtre ouverte
let moyens = null;
let confirme = false;  // Google a confirmé, vérifié auprès de la base
let prouve = false;    // mot de passe accepté : un nouvel essai ne le redemande pas, le compte n'existe peut-être plus
let enCours = false;
let essai = null;      // connexion Google en cours
let oublier = () => {};

export const suppressionEnCours = () => enCours;

function dire(texte = '') {
  ecrire($('#s-erreur'), texte, 'Previo : suppression de mon compte');
  if (texte) $('#s-erreur').scrollIntoView({ block: 'nearest' });
}
const texteDe = (e) => MESSAGES[e.code] ?? e.message;

function actualiser() {
  const preuve = confirme || (moyens?.motDePasse && champMdp.value !== '');
  $('#s-oui').disabled = enCours || !preuve || $('#s-mot').value.trim().toUpperCase() !== MOT;
  $('#s-champs').disabled = enCours;
  $('#s-garder').disabled = enCours;
  libelle.textContent = confirme ? 'Confirmé avec Google' : essai ? 'Suite dans la fenêtre Google' : 'Confirmer avec Google';
  google.disabled = confirme;
  google.setAttribute('aria-busy', String(Boolean(essai)));
}

function montrerCorps(oui) {
  $('#s-corps').hidden = $('#s-oui').hidden = !oui;
  $('#s-garder').textContent = oui ? 'Garder mon compte' : 'Fermer';
}

export async function ouvrirSuppression(compte, rappels) {
  if (boite.open) return;
  const cette = vue = { compte, ...rappels };
  moyens = null;
  confirme = prouve = false;
  vider();
  montrerCorps(false);
  $('#s-email').textContent = compte.email;
  $('#s-attente').textContent = 'Vérification…';
  actualiser();
  boite.showModal();
  $('#t-fenetre').focus();
  try {
    const recente = await etatSuppression();
    const lus = await moyensDeConfirmer();
    if (vue !== cette) return;
    moyens = lus;
    // Connexion Google de l'instant : la base la reconnaît. Un mot de passe, lui, est toujours redemandé.
    confirme = recente && !moyens.motDePasse;
    $('#s-google').hidden = $('#s-note-google').hidden = !moyens.google;
    $('#s-mdp').hidden = !moyens.motDePasse;
    $('#s-ou').hidden = !(moyens.google && moyens.motDePasse);
    $('#s-attente').textContent = '';
    montrerCorps(true);
    actualiser();
    boite.scrollTop = 0;
  } catch (e) {
    if (vue !== cette) return;
    $('#s-attente').textContent = '';
    if (e.code === 'efface') finir();
    else if (e.code === 'session') quitter(e.message);
    else dire(texteDe(e));
  }
}

function vider() {
  oublier();
  oublier = () => {};
  essai?.fenetre?.close();
  essai = null;
  champMdp.value = $('#s-mot').value = '';
  champMdp.setAttribute('aria-invalid', 'false');
  $('#s-progres').textContent = $('#s-email').textContent = '';
  dire();
}

/** Ferme la fenêtre. Une suppression déjà lancée va au bout, pour son seul compte. */
export function fermerSuppression() {
  vue = null;
  vider();
  if (boite.open) boite.close();
}

function finir() {
  const { surFini } = vue;
  fermerSuppression();
  surFini();
}
function quitter(message) {
  const { surSession } = vue;
  fermerSuppression();
  surSession(message);
}

// ---------- Google ----------

async function confirmerAvecGoogle() {
  if (confirme || enCours) return;
  if (essai) { essai.fenetre?.focus(); return; }
  oublier();
  dire();
  const cette = vue;
  // Dès le clic, sans quoi le navigateur la bloque. La démo n'ouvre rien.
  const fenetre = pret ? window.open('', '_blank', 'popup,width=480,height=640') : null;
  const cet = essai = { fenetre };
  const actuel = () => vue === cette && essai === cet;
  const fin = async (e) => {
    if (!actuel()) return;
    let erreur = e;
    if (!erreur) {
      try { confirme = !pret || await etatSuppression(); if (!confirme) erreur = erreurGoogle('expire'); } catch (x) { erreur = x; }
      if (!actuel()) return;
    }
    essai = null;
    actualiser();
    if (erreur?.code === 'session') return quitter(erreur.message);
    if (erreur?.code === 'efface') return finir();
    dire(erreur ? texteDe(erreur) : '');
    if (!erreur) $('#s-mot').focus();
  };
  actualiser();
  try {
    if (pret && (!fenetre || fenetre.closed)) throw erreurGoogle('bloque');
    if (fenetre) {
      fenetre.opener = null; // les pages de Google ne peuvent pas agir sur celle-ci
      fenetre.document.title = 'Confirmation Google';
      fenetre.document.body.textContent = 'Ouverture de Google…';
    }
    const { url, flux } = pret ? await preparerGoogle({ confirmer: cette.compte.email }) : {};
    if (!actuel()) { fenetre?.close(); return; }
    if (!pret) return fin(null);
    if (fenetre.closed) throw erreurGoogle('ferme');
    fenetre.location.replace(url);
    oublier = surRetourGoogle(flux, fin);
    surveiller(cet, actuel, fin);
  } catch (e) {
    fenetre?.close();
    fin(e);
  }
}

// La fermeture n'est qu'un indice : une page de Google peut couper le lien avec sa fenêtre. La base tranche.
function surveiller(cet, actuel, fin) {
  const minuteur = setInterval(async () => {
    if (!actuel()) return clearInterval(minuteur);
    if (!cet.fenetre.closed) return;
    clearInterval(minuteur);
    await new Promise((r) => setTimeout(r, 1000));
    const recente = await etatSuppression().catch(() => false);
    fin(recente ? null : erreurGoogle('ferme'));
  }, 400);
}

// ---------- Suppression ----------

async function supprimer() {
  const cette = vue;
  const { compte } = cette;
  enCours = true;
  let efface = false; // des photos ont déjà pu partir
  dire();
  champMdp.setAttribute('aria-invalid', 'false');
  $('#s-progres').textContent = 'Vérification…';
  actualiser();
  let echec = null;
  try {
    if (!confirme && !prouve) {
      const u = await connecter(compte.email, champMdp.value);
      if (u.id !== compte.id) throw Object.assign(new Error('Ce mot de passe est celui d’un autre compte. Rien n’a été effacé.'), { code: 'autre' });
      prouve = true;
    }
    await supprimerCompte(compte, (p) => {
      efface = true;
      if (vue === cette) $('#s-progres').textContent = p ? `Effacement des photos : ${p.faites} sur ${p.total}…` : 'Effacement du compte…';
    });
  } catch (e) { echec = e; }
  enCours = false;
  actualiser();
  if (!echec) {
    if (vue === cette) finir(); else cette.surFini();
    return;
  }
  if (vue !== cette) return;
  if (echec.code === 'session') return quitter(`${echec.message} ${efface ? 'La suppression n’est pas finie : reconnectez-vous, puis recommencez.' : ''}`.trim());
  $('#s-progres').textContent = '';
  if (echec.code === 'preuve') confirme = prouve = false;
  actualiser();
  const fautif = echec.code === 'identifiants';
  dire(texteDe(echec) + (efface ? ' Des photos ont pu être effacées, votre compte existe peut-être encore : cliquez de nouveau pour finir.' : ''));
  champMdp.setAttribute('aria-invalid', String(fautif));
  if (fautif) { champMdp.focus(); champMdp.select(); } else if (!$('#s-oui').disabled) $('#s-oui').focus();
}

google.addEventListener('click', confirmerAvecGoogle);
boite.addEventListener('input', actualiser);
boite.querySelector('form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!enCours && !$('#s-oui').disabled) supprimer();
});
$('#s-garder').addEventListener('click', () => { if (!enCours) fermerSuppression(); });
boite.addEventListener('cancel', (e) => { if (enCours) e.preventDefault(); }); // Échap
boite.addEventListener('close', () => {
  if (!vue) return;
  if (enCours) boite.showModal(); // un second Échap passe outre
  else fermerSuppression();
});
