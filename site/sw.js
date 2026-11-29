// Chaque fichier du site est revalidé auprès du serveur avant de servir : sans cela, le cache de 10 minutes de
// GitHub Pages peut mêler une page neuve et un ancien script. Ne garde rien, ne touche à rien hors du site.
// Retrait : voir README.md.
// À la racine du domaine, la portée couvre aussi les dossiers de l'équipe : seuls nos fichiers, tous sans
// sous-dossier, passent ici (auto-refresh.js est à l'équipe).
const NOTRE = (url) => url.startsWith(registration.scope) && /^(?!auto-refresh\.js)[^/]*$/.test(url.slice(registration.scope.length).split(/[?#]/)[0]);
addEventListener('install', () => skipWaiting());
addEventListener('activate', (e) => e.waitUntil(clients.claim()));
addEventListener('fetch', (e) => {
  const r = e.request;
  // Un autre mode de cache a été choisi exprès (rechargement, version.json) : le laisser.
  if (r.method !== 'GET' || r.cache !== 'default' || !NOTRE(r.url)) return;
  e.respondWith(repondre(r).then(marquer));
});
// Réseau muet 4 s : la copie fraîche du cache, s'il y en a une, puis 30 s sans attendre, sinon chaque niveau
// d'import paierait 4 s. La copie se lit avant : une revalidation en cours, ou abandonnée, bloque l'entrée du cache.
let lentJusqua = 0;
async function repondre(r) {
  const copie = await lireCopie(r.url);
  if (copie && Date.now() < lentJusqua) return copie;
  const reseau = fetch(r, { cache: 'no-cache' }).catch(() => copie ?? fetch(r));
  if (!copie) return reseau;
  let minuteur;
  const muet = new Promise((rendre) => { minuteur = setTimeout(() => { lentJusqua = Date.now() + 30000; rendre(copie); }, 4000); });
  return Promise.race([reseau, muet]).finally(() => clearTimeout(minuteur));
}
async function lireCopie(url) {
  try {
    const c = await fetch(url, { cache: 'only-if-cached', mode: 'same-origin' });
    const frais = Date.now() - Date.parse(c.headers.get('date')) < 600000; // le max-age de GitHub Pages
    return c.ok && frais ? new Response(await c.blob(), { headers: c.headers }) : null;
  } catch { return null; }
}
// Sans cela, Chrome reprend dans la mémoire de l'onglet le script de la page d'avant, sans passer ici.
function marquer(reponse) {
  if (!reponse.ok) return reponse; // une redirection ne se recopie pas
  const headers = new Headers(reponse.headers);
  headers.set('cache-control', 'no-cache');
  return new Response(reponse.body, { status: reponse.status, headers });
}
