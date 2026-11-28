import { config } from './config.js';
import { compter } from './db.js';
import { compterDeparts } from './departs.js';
import { brancherAnnonce } from './annonce-collee.js';
import { brancherRecherche } from './rapport-recherche.js';
import { fragmentAdresse, fragmentLien } from './rapport-fragment.js';

if (config.prix !== null) {
  for (const el of document.querySelectorAll('[data-prix]')) {
    el.textContent = `${config.prix} € par logement`;
    el.hidden = false;
  }
}

compter('vue_accueil');
compterDeparts();

// L'adresse passe dans le fragment : le navigateur ne l'envoie à aucun serveur.
brancherAnnonce(brancherRecherche({
  surAdresse: (adresse) => { location.href = `rapport.html#${fragmentAdresse(adresse)}`; },
  surLien: (lien) => { location.href = `rapport.html#${fragmentLien(lien)}`; },
}));
