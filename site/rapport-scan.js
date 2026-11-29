// Le scan de la maison, pendant la lecture des sources (animation-scan.html, dans un cadre). Décoratif, et il se passe à
// tout moment. Pour la démo (AGENTS.md), il dure au moins DUREE ; le compteur, lui, finit sur le vrai nombre
// d'enregistrements lus. Mouvement réduit ou économie de données : pas de scan, la barre de progression de la page suffit.
// Rien n'est annoncé à chaque pas au lecteur d'écran.
const $ = (id) => document.getElementById(id);
const boite = $('scan');
const ATTENTE = 250; // ms : une adresse refusée aussitôt n'ouvre pas de scan
const DUREE = 7000;  // ms, au moins ; le compteur atteint le total un peu avant, pour qu'il se lise
const MONTEE = 6300;
const LENTE = 5000;  // ms sans nouvelle source

let cadre = null, part = 0, ouverture = null, lenteur, debut = 0, lus = null, montre = 0, image, duree, liberer = null;
const scan = () => cadre?.contentWindow?.scan;

function charger() {
  if (cadre) { scan()?.demarrer(); return; }
  cadre = Object.assign(document.createElement('iframe'), { title: 'Scan de la maison', tabIndex: -1, src: 'animation-scan.html?fond=transparent' });
  cadre.setAttribute('aria-hidden', 'true');
  cadre.addEventListener('load', () => { if (boite.open) scan()?.demarrer(); });
  $('scan-scene').append(cadre);
}

/** Ouvre le scan d'une nouvelle analyse. `lieu` : ce qui est cherché. */
export function ouvrirScan(lieu) {
  clearTimeout(ouverture);
  ouverture = null;
  lacher();
  part = montre = 0;
  lus = null;
  $('scan-lieu').textContent = lieu;
  $('scan-compte').textContent = 'Recherche de l’adresse…';
  $('scan-pastille').classList.remove('fini');
  surveiller();
  if (boite.open) { scan()?.arreter(); scan()?.demarrer(); lancer(); return; }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;
  ouverture = setTimeout(() => {
    ouverture = null;
    if (document.querySelector('dialog[open]')) { lacher(); return; } // la fenêtre de connexion passe avant
    boite.showModal();
    charger();
    lancer();
  }, ATTENTE);
}

// Lent au début, de plus en plus vite : jamais plus que ce qui est lu, jamais en arrière.
function lancer() {
  debut = performance.now();
  cancelAnimationFrame(image);
  clearTimeout(duree);
  const pas = () => {
    const t = performance.now() - debut, f = Math.min(1, t / MONTEE);
    scan()?.avancer(Math.min(part, f));
    if (lus !== null) {
      montre = Math.max(montre, Math.floor(lus * f ** 2.4));
      compter(montre);
      $('scan-pastille').classList.toggle('fini', part === 1 && f === 1 && lus > 0);
    }
    image = requestAnimationFrame(pas);
  };
  image = requestAnimationFrame(pas);
  if (liberer) duree = setTimeout(lacher, DUREE);
}
function compter(n) {
  $('scan-compte').textContent = `${n.toLocaleString('fr-FR')} donnée${n > 1 ? 's' : ''} publique${n > 1 ? 's' : ''} analysée${n > 1 ? 's' : ''}`;
}

function surveiller() {
  clearTimeout(lenteur);
  $('scan-lent').hidden = true;
  if (part < 1) lenteur = setTimeout(() => { $('scan-lent').hidden = false; }, LENTE);
}

/** `faites` sources reçues ou sans réponse, sur `total` attendues ; `enregistrements` lus jusqu'ici. */
export function avancerScan(faites, total, enregistrements) {
  part = total ? faites / total : 1;
  lus = enregistrements;
  surveiller();
}

/** Attend la fin du scan ouvert, s'il y en a un ; « Passer » la donne aussitôt. Le rapport est alors prêt. */
export function tenirScan() {
  if (!boite.open && !ouverture) return undefined;
  return new Promise((ok) => {
    liberer = ok;
    if (boite.open) duree = setTimeout(lacher, Math.max(0, DUREE - (performance.now() - debut)));
  });
}
function lacher() {
  clearTimeout(duree);
  liberer?.();
  liberer = null;
}

/** Ferme aussitôt, que le rapport soit prêt ou l'adresse introuvable. */
export function fermerScan() {
  clearTimeout(ouverture);
  ouverture = null;
  clearTimeout(lenteur);
  lacher();
  if (!boite.open) return;
  if (lus !== null && part === 1) compter(lus);
  boite.close();
  arriver();
}

$('scan-passer').addEventListener('click', () => boite.close());
boite.addEventListener('close', () => { if (!boite.open) arriver(); });

// Bouton, Échap ou rapport prêt : on arrive sur le titre, sans faire bouger la page.
function arriver() {
  cancelAnimationFrame(image);
  lacher();
  scan()?.arreter();
  if (document.activeElement === document.body) $('titre').focus({ preventScroll: true });
}
