import { config } from './config.js';
import { compter } from './db.js';
import { compterDeparts } from './departs.js';
import { brancherAnnonce } from './annonce-collee.js';
import { brancherRecherche } from './rapport-recherche.js';
import { fragmentAdresse } from './rapport-fragment.js';

if (config.prix !== null) {
  for (const el of document.querySelectorAll('[data-prix]')) {
    el.textContent = `${config.prix} € par logement`;
    el.hidden = false;
  }
}

compter('vue_accueil');
compterDeparts();

// L'adresse passe dans le fragment : le navigateur ne l'envoie à aucun serveur.
const recherche = brancherRecherche({
  surAdresse: (adresse) => { location.href = `rapport.html#${fragmentAdresse(adresse)}`; },
  surLien: (lien) => annonce.ouvrirLien(lien),
});
const annonce = brancherAnnonce(recherche);

// L'exemple de lien s'ouvre comme un lien collé, sans demander le profil.
for (const bouton of document.querySelectorAll('[data-lien]')) {
  bouton.addEventListener('click', () => { recherche.afficher(bouton.dataset.lien); annonce.ouvrirLien(bouton.dataset.lien); });
}
