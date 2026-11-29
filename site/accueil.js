import { config } from './config.js';
import { compter } from './db.js';
import { compterDeparts } from './departs.js';
import { brancherAnnonce } from './annonce-collee.js';
import { brancherRecherche } from './rapport-recherche.js';
import { fragmentAdresse, lireFragment } from './rapport-fragment.js';
import { fermerScan, ouvrirScan, partir } from './scan-accueil.js';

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
  surAdresse: (adresse) => { ouvrirScan(adresse.libelle); partir(`rapport.html#${fragmentAdresse(adresse)}`); },
  surLien: (lien) => annonce.ouvrirLien(lien),
  surExemple: ouvrirScan,
  surEchec: fermerScan,
}));
// Les liens d'une annonce vers le rapport d'un bien.
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="rapport.html#"]');
  const bien = a && lireFragment(a.hash);
  if (!bien || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
  e.preventDefault();
  ouvrirScan(bien.adresse ?? 'Annonce');
  partir(a.getAttribute('href'));
});

// L'exemple de lien passe par le même chemin qu'un lien collé.
const champ = document.getElementById('adresse');
for (const bouton of document.querySelectorAll('[data-lien]')) {
  bouton.addEventListener('click', () => { champ.value = bouton.dataset.lien; champ.form.requestSubmit(); });
}
