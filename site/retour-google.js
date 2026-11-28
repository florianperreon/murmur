// Retour de Google : échange le code contre une session, puis se ferme. La page d'origine apprend la
// session par supabase-js, et un échec par annoncerGoogle. Rien de l'adresse n'est affiché.
import { compter } from './db.js';
import { annoncerGoogle, finirGoogle } from './session.js';

const $ = (s) => document.querySelector(s);
const parametres = new URLSearchParams(window.retourGoogle);
delete window.retourGoogle;

// Vrai si compte.html a ouvert Google dans cet onglet même, sans fenêtre.
function surPlace() {
  try {
    const flux = sessionStorage.getItem('retour-google');
    sessionStorage.removeItem('retour-google');
    return Boolean(flux) && flux === parametres.get('sb_flow_id');
  } catch { return false; }
}
const ici = surPlace();

function montrer(texte, erreur = '') {
  $('#suite').textContent = texte;
  $('#erreur').textContent = erreur;
  $('#sortie').hidden = false;
  $('#fermer').hidden = ici;
}

$('#fermer').addEventListener('click', () => {
  window.close();
  // Le navigateur refuse parfois.
  setTimeout(() => { $('#suite').textContent = 'Fermez cet onglet pour revenir à la page d’avant.'; }, 300);
});

try {
  const { nouveau } = await finirGoogle(parametres);
  // Compté ici : la page d'origine a déjà pu passer à la suite. Deux secondes au plus.
  if (nouveau) await Promise.race([compter('compte_cree'), new Promise((r) => setTimeout(r, 2000))]);
  if (ici) location.replace('compte.html');
  else {
    window.close();
    setTimeout(() => montrer('Vous êtes connecté. Fermez cette fenêtre pour revenir à la page d’avant.'), 300);
  }
} catch (e) {
  montrer('', e.message);
  // Un code arrivé sans connexion lancée ici : personne n'attend, et la personne doit lire pourquoi.
  if (!ici && e.code !== 'google-ailleurs') {
    annoncerGoogle(parametres, e.code);
    window.close();
  }
}
