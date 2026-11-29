// Les icônes de « Comment ça marche » et de « Montrez-le à un expert » : SVG animés sans script, arrêtés ici hors de
// l'écran et sur demande.
// Mouvement réduit : les premières restent figées sur l'instant de leur data-fixe ; les autres le font en CSS.
const icones = [...document.querySelectorAll('svg.etape-icone')];
const bouton = document.getElementById('pause-etapes');
const calme = matchMedia('(prefers-reduced-motion: reduce)');
const visibles = new Set();
let enPause = false;

function peindre(b, arret, quoi) {
  b.setAttribute('aria-label', arret ? `Relancer ${quoi}` : `Mettre ${quoi} en pause`);
  b.querySelector('path').setAttribute('d', arret ? 'M5 3l10 6-10 6z' : 'M4 3h3v12H4zM11 3h3v12h-3z');
}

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
  peindre(bouton, enPause, 'les icônes animées');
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

// « Montrez-le à un expert » : animations CSS, arrêtées par une classe (accueil.css).
const expert = document.getElementById('expert'), pauseExpert = document.getElementById('pause-expert');
const montrerPause = () => { pauseExpert.hidden = calme.matches; };
pauseExpert.addEventListener('click', () => peindre(pauseExpert, expert.classList.toggle('en-pause'), 'les icônes de l’expert'));
calme.addEventListener('change', montrerPause);
montrerPause();
new IntersectionObserver(([e]) => expert.classList.toggle('hors-vue', !e.isIntersecting)).observe(expert);
