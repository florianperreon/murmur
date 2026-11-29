// Inscrit sw.js, et dépanne une page restée sur « Ouverture… ». Script à part : il marche si celui de la page échoue.
// En https seulement : sur 127.0.0.1, sw.js resterait inscrit pour les autres projets.
if (location.protocol === 'https:') {
  // Refusé ou absent (navigation privée, réglage) : le site marche comme avant.
  try {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    // Celui de l'ancienne adresse /site/, vu depuis la racine : sans effet ailleurs.
    navigator.serviceWorker.getRegistration('site/').then((r) => { if (r?.scope === new URL('site/', location.href).href) r.unregister(); }).catch(() => {});
  } catch { /* rien à faire */ }
}

try { localStorage.removeItem('profil'); } catch { /* stockage refusé */ } // ancien choix « Vous êtes », de la 0.1.68 : ligne à retirer en 2027

setTimeout(() => {
  const attente = document.querySelector('[data-vue=attente]:not([hidden])');
  if (!attente) return;
  attente.querySelector('[role=status]').textContent = 'La page tarde à s’ouvrir. Si rien ne vient, rechargez-la.';
  const bouton = document.createElement('button');
  bouton.className = 'bouton';
  bouton.textContent = 'Recharger';
  bouton.onclick = async () => {
    bouton.disabled = true;
    // Un simple rechargement garderait les anciens scripts du cache. Dix secondes au plus, réseau compris.
    const dossier = new URL('.', location.href).href;
    const urls = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(dossier));
    const signal = AbortSignal.timeout(10000);
    await Promise.allSettled(urls.map(async (u) => (await fetch(u, { cache: 'reload', signal })).text()));
    location.reload();
  };
  attente.append(bouton);
}, 8000);
