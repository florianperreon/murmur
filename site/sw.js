// Chaque fichier du site est revalidé auprès du serveur avant de servir : sans cela, le cache de 10 minutes de
// GitHub Pages peut mêler une page neuve et un ancien script. Ne garde rien, ne touche à rien hors du site.
// Retrait : voir README.md.
addEventListener('install', () => skipWaiting());
addEventListener('activate', (e) => e.waitUntil(clients.claim()));
addEventListener('fetch', (e) => {
  const r = e.request;
  // Un autre mode de cache a été choisi exprès (rechargement, version.json) : le laisser.
  if (r.method !== 'GET' || r.cache !== 'default' || !r.url.startsWith(registration.scope)) return;
  e.respondWith(fetch(r, { cache: 'no-cache' }).catch(() => fetch(r)).then(marquer));
});
// Sans cela, Chrome reprend dans la mémoire de l'onglet le script de la page d'avant, sans passer ici.
function marquer(reponse) {
  if (!reponse.ok) return reponse; // une redirection ne se recopie pas
  const headers = new Headers(reponse.headers);
  headers.set('cache-control', 'no-cache');
  return new Response(reponse.body, { status: reponse.status, headers });
}
