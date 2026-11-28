import { config } from './config.js';
import { compter } from './db.js';

if (config.prix !== null) {
  for (const el of document.querySelectorAll('[data-prix]')) {
    el.textContent = `${config.prix} € par logement`;
    el.hidden = false;
  }
}

compter('vue_accueil');
for (const lien of document.querySelectorAll('[data-commencer]')) {
  // On laisse au plus 400 ms à l'enregistrement avant de changer de page.
  lien.addEventListener('click', async (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    await Promise.race([compter('clic_commencer'), new Promise((r) => setTimeout(r, 400))]);
    location.href = lien.href;
  });
}
