// Les chiffres clés de l'accueil, un par un : chacun compte de 0 à sa valeur, reste 7 s, puis laisse la place.
// La barre du chiffre affiché est la minuterie (animation CSS). Mouvement réduit ou sans script : tous affichés, fixes.
const bloc = document.getElementById('choc');
const diapos = [...bloc.querySelectorAll('.choc-une')];
const anime = matchMedia('screen and (scripting: enabled) and (prefers-reduced-motion: no-preference)');
const points = Object.assign(document.createElement('div'), { className: 'choc-points' });
let actif = 0, enPause = false, visible = false, auClavier = false, dejaVu = false, image;

const appliquer = () => {
  points.hidden = !anime.matches;
  points.classList.toggle('arret', enPause || auClavier || !visible);
};

// La valeur finale reste dans la page, pour les lecteurs d'écran ; le comptage passe par-dessus.
function arreterCompte() {
  cancelAnimationFrame(image);
  bloc.querySelector('.choc-compte')?.remove();
}
function compter(i) {
  arreterCompte();
  const fort = diapos[i].querySelector('strong');
  const cible = parseInt(fort.textContent, 10);
  const compte = Object.assign(document.createElement('span'), { className: 'choc-compte', textContent: '0\u00a0%' });
  compte.setAttribute('aria-hidden', 'true');
  fort.append(compte);
  const debut = performance.now() + 350; // le temps que le chiffre entre
  const pas = (t) => {
    const u = Math.max(0, Math.min(1, (t - debut) / 1400));
    compte.textContent = `${Math.round(cible * (1 - (1 - u) ** 3))}\u00a0%`;
    if (u < 1) image = requestAnimationFrame(pas); else arreterCompte();
  };
  image = requestAnimationFrame(pas);
}

function peindre() {
  diapos.forEach((d, k) => d.classList.toggle('actif', k === actif));
  boutons.forEach((b, k) => {
    b.classList.toggle('actif', k === actif);
    b.classList.toggle('vu', k < actif);
    if (k === actif) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  });
}
function montrer(i) {
  if (i === actif) points.getAnimations({ subtree: true }).forEach((a) => { a.currentTime = 0; });
  else {
    diapos.forEach((d, k) => d.classList.toggle('entre', k === i));
    actif = i;
    peindre();
  }
  compter(i);
}

const boutons = diapos.map((d, i) => {
  const fort = d.querySelector('strong');
  const b = Object.assign(document.createElement('button'), { type: 'button' });
  b.setAttribute('aria-label', `Chiffre ${i + 1} sur ${diapos.length} : ${fort.textContent}`);
  b.append(document.createElement('i'));
  b.addEventListener('click', () => montrer(i));
  fort.replaceChildren(Object.assign(document.createElement('span'), { textContent: fort.textContent }));
  return b;
});
const pause = document.getElementById('pause').cloneNode(true);
pause.removeAttribute('id');
pause.hidden = false;
const nommer = () => {
  pause.setAttribute('aria-label', enPause ? 'Relancer les chiffres' : 'Mettre les chiffres en pause');
  pause.querySelector('path').setAttribute('d', enPause ? 'M5 3l10 6-10 6z' : 'M4 3h3v12H4zM11 3h3v12h-3z');
};
pause.addEventListener('click', () => { enPause = !enPause; nommer(); appliquer(); });
nommer();
points.append(...boutons, pause);
points.addEventListener('animationend', () => montrer((actif + 1) % diapos.length));

bloc.setAttribute('role', 'group');
bloc.setAttribute('aria-label', 'Chiffres clés');
bloc.addEventListener('focusin', (e) => { auClavier = e.target.matches(':focus-visible'); appliquer(); });
bloc.addEventListener('focusout', () => { auClavier = false; appliquer(); });
anime.addEventListener('change', () => { arreterCompte(); appliquer(); });
new IntersectionObserver(([e]) => {
  visible = e.isIntersecting;
  appliquer();
  // Le premier chiffre, affiché dès le chargement, compte la première fois qu'il est à l'écran.
  if (visible && !dejaVu && anime.matches) { dejaVu = true; compter(actif); }
}, { threshold: .15 }).observe(bloc);
peindre();
appliquer();
bloc.append(points);
