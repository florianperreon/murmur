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
const annonce = brancherAnnonce(brancherRecherche({
  surAdresse: (adresse) => { location.href = `rapport.html#${fragmentAdresse(adresse)}`; },
  surLien: (lien) => annonce.ouvrirLien(lien),
}));

// L'exemple de lien passe par le même chemin qu'un lien collé.
const champ = document.getElementById('adresse');
for (const bouton of document.querySelectorAll('[data-lien]')) {
  bouton.addEventListener('click', () => { champ.value = bouton.dataset.lien; champ.form.requestSubmit(); });
}
