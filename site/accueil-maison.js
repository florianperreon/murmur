// La maison animée de l'accueil et sa légende. Décorative : la page se lit et s'utilise sans elle.
// Image fixe si le mouvement est réduit, si les données sont économisées ou si l'animation ne vient pas.
const scene = document.getElementById('maison');
const lecteur = document.getElementById('lecteur');
const bouton = document.getElementById('pause');
const temps = [...lecteur.querySelectorAll('li')];
// Déroulé de animation-maison.html, en secondes : la légende change au milieu de chaque métamorphose.
const TOTAL = 51.2;
const LEGENDE = [{ debut: -1.3, duree: 16.6 }, { debut: 15.3, duree: 17.3 }, { debut: 32.6, duree: 17.3 }];

let cadre, pret = false, enPause = false, visible = true, minuteur;
const maison = () => cadre?.contentWindow?.maison;

function legende(t) {
  LEGENDE.forEach(({ debut, duree }, i) => {
    const x = (((t - debut) % TOTAL) + TOTAL) % TOTAL;
    const actif = x < duree;
    temps[i].classList.toggle('actif', actif);
    if (actif) temps[i].setAttribute('aria-current', 'true'); else temps[i].removeAttribute('aria-current');
    temps[i].querySelector('i').style.transform = `scaleX(${actif ? (x / duree).toFixed(3) : 0})`;
  });
}

function imageFixe() {
  if (scene.querySelector('img')) return;
  scene.append(Object.assign(new Image(750, 540), { alt: '', src: 'maison.webp' }));
}

// Rien ne tourne hors de l'écran ni pendant la pause.
function appliquer() {
  const joue = pret && visible && !enPause;
  clearInterval(minuteur);
  if (!pret) return;
  if (joue) { maison().jouer(); minuteur = setInterval(() => legende(maison().temps()), 250); } else maison().arreter();
  legende(maison().temps());
}

function charger() {
  cadre = Object.assign(document.createElement('iframe'), { title: 'Maison animée', tabIndex: -1, src: 'animation-maison.html?fond=transparent&theme=nuit' });
  const secours = setTimeout(imageFixe, 6000);
  cadre.addEventListener('load', () => {
    clearTimeout(secours);
    if (!maison()) { cadre.remove(); imageFixe(); return; }
    scene.querySelector('img')?.remove();
    pret = true;
    lecteur.classList.remove('calme');
    bouton.hidden = false;
    appliquer();
  });
  scene.append(cadre);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; appliquer(); }).observe(scene);
}

bouton.addEventListener('click', () => {
  enPause = !enPause;
  bouton.setAttribute('aria-label', enPause ? 'Relancer l’animation' : 'Mettre l’animation en pause');
  bouton.querySelector('path').setAttribute('d', enPause ? 'M5 3l10 6-10 6z' : 'M4 3h3v12H4zM11 3h3v12h-3z');
  appliquer();
});

if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) imageFixe();
else {
  // Après le premier affichage et le champ de recherche.
  const plusTard = () => (window.requestIdleCallback ?? setTimeout)(charger, { timeout: 2000 });
  if (document.readyState === 'complete') plusTard(); else addEventListener('load', plusTard, { once: true });
}
