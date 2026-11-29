// « Mon compte », dans l'en-tête : « Se connecter » tant que personne ne l'est, et le clic ouvre alors la fenêtre
// de connexion au lieu de quitter la page ; connecté, le menu du compte (menu-compte.js) prend sa place.
// Sans ce script, ou si la fenêtre ne se charge pas, un lien ordinaire.
// Connecté ou non : la seule présence de la session dans le navigateur (clé de session.js). Rien n'est demandé
// au réseau ; c'est compte.html, puis la base, qui vérifient.
import { compteLocal, monterMenu, SESSION } from './menu-compte.js';

const liens = [...document.querySelectorAll('header a[href="compte.html"]')];
// Une page dont la CSP n'admet pas Supabase ne peut pas connecter : le lien y reste un lien.
const csp = document.querySelector('meta[http-equiv=Content-Security-Policy]');
const possible = !csp || /supabase/.test(csp.content);
let ouverture = false;

function connecte() {
  try { return localStorage.getItem(SESSION) !== null; } catch { return false; }
}
// Un seul en-tête, donc un seul menu, construit à la première connexion vue.
let menu = null;
function peindre() {
  const compte = Boolean(compteLocal());
  // Le lien qui avait le focus le passe à ce qui le remplace.
  const actif = liens.includes(document.activeElement);
  if (compte && liens[0]) {
    menu ??= monterMenu(liens[0], {
      enLigne: possible,
      surDeconnexion(focus) { peindre(); if (focus) liens[0].focus(); },
      surSession: (message) => ouvrir(liens[0], message),
    });
  }
  menu?.peindre();
  for (const lien of liens) {
    lien.hidden = compte && Boolean(menu);
    const texte = connecte() ? 'Mon compte' : 'Se connecter'; // session illisible : « Mon compte », qui la vérifie
    if (lien.textContent !== texte) lien.textContent = texte;
    if (possible && !connecte()) lien.setAttribute('aria-haspopup', 'dialog'); else lien.removeAttribute('aria-haspopup');
  }
  if (actif && compte) menu.bouton.focus({ preventScroll: true });
}

async function ouvrir(lien, alerte = '') {
  if (ouverture) return; // double clic
  ouverture = true;
  try {
    const { ouvrirConnexion } = await import('./connexion.js');
    ouvrirConnexion({
      dejaCompte: true, origine: lien, alerte,
      // Déjà ouvert sans que cette page le sache (stockage refusé, démo) : le lien fait son travail.
      surConnecte: (u, { deja }) => { peindre(); if (deja) location.assign(lien.href); },
    });
  } catch (e) {
    console.error(e);
    location.assign(lien.href);
  } finally { ouverture = false; }
}

for (const lien of liens) {
  lien.addEventListener('click', (e) => {
    if (!possible || connecte() || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    ouvrir(lien);
  });
}
// Connexion ou déconnexion : ici, dans un autre onglet, ou avant un retour en arrière.
for (const nom of ['connexion-ouverte', 'connexion-faite', 'storage', 'pageshow', 'focus']) addEventListener(nom, peindre);
peindre();
