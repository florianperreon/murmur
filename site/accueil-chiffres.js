// Les chiffres clés de l'accueil, un par un, en fondu : chacun compte de 0 à sa valeur et reste 7 s. Après deux tours,
// on s'arrête sur le premier. Arrêt au survol, au clavier et hors de l'écran. Les deux se lisent toujours au lecteur
// d'écran, et le lien d'un chiffre caché l'affiche. Mouvement réduit ou sans script : tous affichés, fixes.
const DUREE = 7000, TOURS = 2;
const bloc = document.getElementById('choc');
const diapos = [...bloc.querySelectorAll('.choc-une')];
const anime = matchMedia('screen and (scripting: enabled) and (prefers-reduced-motion: no-preference)');
let actif = 0, passages = 0, visible = false, survol = false, auClavier = false, dejaVu = false, image;
let minuterie, depart, reste = DUREE;

const fini = () => actif === 0 && passages >= TOURS * diapos.length;
function appliquer() {
  const tourne = anime.matches && visible && !survol && !auClavier && !document.hidden && !fini();
  if (tourne === Boolean(minuterie)) return;
  if (tourne) { depart = performance.now(); minuterie = setTimeout(suivant, reste); return; }
  clearTimeout(minuterie);
  minuterie = null;
  reste = Math.max(0, reste - (performance.now() - depart));
}
function suivant() {
  minuterie = null;
  passages += 1;
  montrer((actif + 1) % diapos.length);
  appliquer();
}

// La valeur finale reste dans la page, pour les lecteurs d'écran ; le comptage passe par-dessus.
function arreterCompte() {
  cancelAnimationFrame(image);
  bloc.querySelector('.choc-compte')?.remove();
}
function compter(i) {
  arreterCompte();
  const fort = diapos[i].querySelector('strong');
  const cible = parseInt(fort.textContent, 10);
  const compte = Object.assign(document.createElement('span'), { className: 'choc-compte', textContent: '0 %' });
  compte.setAttribute('aria-hidden', 'true');
  fort.append(compte);
  const debut = performance.now() + 700; // le temps que le chiffre entre
  const pas = (t) => {
    const u = Math.max(0, Math.min(1, (t - debut) / 1400));
    compte.textContent = `${Math.round(cible * (1 - (1 - u) ** 3))} %`;
    if (u < 1) image = requestAnimationFrame(pas); else arreterCompte();
  };
  image = requestAnimationFrame(pas);
}

function montrer(i) {
  if (i === actif) return;
  actif = i;
  reste = DUREE;
  diapos.forEach((d, k) => d.classList.toggle('actif', k === i));
  if (anime.matches) compter(i);
}

for (const d of diapos) {
  const fort = d.querySelector('strong');
  fort.replaceChildren(Object.assign(document.createElement('span'), { textContent: fort.textContent }));
}
bloc.setAttribute('role', 'group');
bloc.setAttribute('aria-label', 'Chiffres clés');
bloc.addEventListener('pointerenter', (e) => { survol = e.pointerType === 'mouse'; appliquer(); });
bloc.addEventListener('pointerleave', () => { survol = false; appliquer(); });
bloc.addEventListener('focusin', (e) => {
  auClavier = e.target.matches(':focus-visible');
  appliquer();
  montrer(diapos.findIndex((d) => d.contains(e.target)));
});
bloc.addEventListener('focusout', (e) => {
  if (bloc.contains(e.relatedTarget)) return;
  auClavier = false;
  appliquer();
});
document.addEventListener('visibilitychange', appliquer);
anime.addEventListener('change', () => { arreterCompte(); appliquer(); });
new IntersectionObserver(([e]) => {
  visible = e.isIntersecting;
  appliquer();
  // Le premier chiffre, affiché dès le chargement, compte la première fois qu'il est à l'écran.
  if (visible && !dejaVu && anime.matches) { dejaVu = true; compter(actif); }
}, { threshold: .15 }).observe(bloc);
