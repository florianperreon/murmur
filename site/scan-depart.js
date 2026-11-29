// Le scan couvre la page dès le premier affichage, avant les modules : rapport-scan.js prend ensuite la suite.
// Script classique, lu dans l'en-tête. data-scan sur <html> : « demande » (le scan est montré), « passe » (fermé avant la suite).
(() => {
  const racine = document.documentElement;
  const p = new URLSearchParams(location.hash.slice(1)); // mêmes règles que lireFragment (rapport-fragment.js)
  // « depart », posé par l'accueil (scan-accueil.js) : l'heure du clic, pour reprendre son animation, ou « passe ». Retiré aussitôt.
  const depart = p.get('depart');
  if (depart !== null) {
    p.delete('depart');
    history.replaceState(history.state, '', `#${p}`);
  }
  if (depart === 'passe') { racine.dataset.scan = 'passe'; return; }
  const depuis = /^\d{13}$/.test(depart) && Date.now() >= +depart ? Math.min(20000, Date.now() - +depart) - performance.now() : -Infinity;
  const adresse = (p.get('adresse') ?? '').trim().slice(0, 200);
  if (adresse.length < 3 && !p.get('annonce')?.trim()) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;
  racine.dataset.scan = 'demande';

  let animation = null;
  const passer = () => {
    if (racine.dataset.scan !== 'demande') return;
    racine.dataset.scan = 'passe';
    animation?.arreter();
  };
  setTimeout(passer, 10000); // les modules ne viennent pas
  // rapport.js absent, ou lu sans ouvrir le scan.
  for (const fin of ['load', 'error']) document.addEventListener(fin, (e) => { if (/\/rapport\.js$/.test(e.target.src)) passer(); }, true);
  document.addEventListener('click', (e) => { if (e.target.closest?.('#scan-passer')) passer(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') passer(); });

  // L'animation se charge dès que sa place est lue, sans attendre le reste de la page.
  const guet = new MutationObserver(() => {
    const scene = document.getElementById('scan-scene');
    if (!scene) return;
    guet.disconnect();
    document.getElementById('scan-lieu').textContent = adresse.length < 3 ? 'Annonce' : adresse;
    scene.append(document.getElementById('scan-modele').content.cloneNode(true));
    const cadre = scene.querySelector('iframe');
    cadre.addEventListener('load', () => {
      animation = cadre.contentDocument && cadre.contentWindow.scan;
      if (!animation || racine.dataset.scan !== 'demande') return;
      animation.demarrer(null, Math.max(0, depuis + performance.now()));
      scene.classList.add('anime');
    });
  });
  guet.observe(racine, { childList: true, subtree: true });
})();
