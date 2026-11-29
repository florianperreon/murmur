// Les icônes de « Comment ça marche » : SVG animés sans script, arrêtés ici hors de l'écran et sur demande.
// Mouvement réduit : chacune reste figée sur l'instant de son data-fixe.
const icones = [...document.querySelectorAll('svg.etape-icone')];
const bouton = document.getElementById('pause-etapes');
const calme = matchMedia('(prefers-reduced-motion: reduce)');
const visibles = new Set();
let enPause = false;

function appliquer() {
  bouton.hidden = calme.matches;
  for (const svg of icones) {
    if (calme.matches) { svg.pauseAnimations(); svg.setCurrentTime(Number(svg.dataset.fixe)); }
    else if (enPause || !visibles.has(svg)) svg.pauseAnimations();
    else svg.unpauseAnimations();
  }
}

bouton.addEventListener('click', () => {
  enPause = !enPause;
  bouton.setAttribute('aria-label', enPause ? 'Relancer les icônes animées' : 'Mettre les icônes animées en pause');
  bouton.querySelector('path').setAttribute('d', enPause ? 'M5 3l10 6-10 6z' : 'M4 3h3v12H4zM11 3h3v12h-3z');
  appliquer();
});

if (icones[0]?.pauseAnimations) {
  const vues = new IntersectionObserver((entrees) => {
    for (const e of entrees) if (e.isIntersecting) visibles.add(e.target); else visibles.delete(e.target);
    appliquer();
  });
  icones.forEach((svg) => vues.observe(svg));
  calme.addEventListener('change', appliquer);
  addEventListener('load', appliquer); // avant, l'instant choisi peut être ignoré
  appliquer();
}
