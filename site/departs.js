import { compter } from './db.js';

// Compte les départs vers l'envoi de photos, y compris depuis des liens ajoutés après coup.
export function compterDeparts() {
  document.addEventListener('click', async (e) => {
    const lien = e.target.closest?.('a[data-commencer]');
    if (!lien || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    // On laisse au plus 400 ms à l'enregistrement avant de changer de page.
    await Promise.race([compter('clic_commencer'), new Promise((r) => setTimeout(r, 400))]);
    location.href = lien.href;
  });
}
