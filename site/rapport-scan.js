// Le scan de la maison, pendant la lecture des sources (animation-scan.html, dans un cadre). Décoratif : il se joue en
// entier, à sa vitesse, et se passe à tout moment ; les sources plus lentes que lui finissent sur la barre de progression.
// Ses comptes finissent sur le vrai nombre. Mouvement réduit ou économie de données : pas de scan, la barre suffit.
// Rien n'est annoncé à chaque pas au lecteur d'écran.
const $ = (id) => document.getElementById(id);
const boite = $('scan');
const ATTENTE = 250;  // ms : une adresse refusée aussitôt n'ouvre pas de scan
const MONTEE = 7000;  // ms de montée du compte des données
const GARDE = 15000;  // ms : l'animation ne répond pas
const LENTE = 5000;   // ms sans nouvelle source

let cadre = null, charge = false, ouverture = null, lenteur, garde, image, debut = 0, recu = null, montre = 0, liberer = null;
const scan = () => cadre?.contentWindow?.scan;

function animer() {
  if (!boite.open) return;
  if (!scan()) { boite.close(); return; } // l'animation ne s'est pas chargée
  debut = performance.now();
  scan().demarrer(() => boite.close());
}
function charger() {
  if (cadre) { if (charge) animer(); return; }
  cadre = Object.assign(document.createElement('iframe'), { title: 'Scan de la maison', tabIndex: -1, src: 'animation-scan.html?fond=transparent' });
  cadre.setAttribute('aria-hidden', 'true');
  cadre.addEventListener('load', () => { charge = true; animer(); });
  $('scan-scene').append(cadre);
}

/** Ouvre le scan d'une nouvelle analyse. `lieu` : ce qui est cherché. */
export function ouvrirScan(lieu) {
  arreter();
  recu = null;
  montre = 0;
  $('scan-lieu').textContent = lieu;
  ecrire(0);
  $('scan-dit').textContent = '';
  $('scan-pastille').classList.remove('fini');
  if (boite.open) { lancer(); return; }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;
  ouverture = setTimeout(() => {
    ouverture = null;
    if (document.querySelector('dialog[open]')) { lacher(); return; } // la fenêtre de connexion passe avant
    boite.showModal();
    lancer();
  }, ATTENTE);
}

function lancer() {
  debut = performance.now();
  garde = setTimeout(() => boite.close(), GARDE);
  charger();
  surveiller();
  image = requestAnimationFrame(compter);
}

function ecrire(k) {
  $('scan-n').textContent = k.toLocaleString('fr-FR');
  $('scan-mot').textContent = k === 1 ? 'donnée publique analysée' : 'données publiques analysées';
}

// Lent au début, de plus en plus vite ; jamais plus que reçu, jamais en arrière. Le point est vert, et la fin dite une seule
// fois, quand toutes les sources ont répondu ou échoué et que le vrai nombre est affiché ; les pannes sont dans le rapport.
function compter() {
  image = requestAnimationFrame(compter);
  if (!recu) return;
  const t = performance.now() - debut, f = Math.min(1, t / MONTEE);
  montre = Math.max(montre, Math.floor(recu.lus * f ** 2.4));
  ecrire(montre);
  const fini = f === 1 && recu.faites === recu.total && recu.lus > 0;
  if ($('scan-pastille').classList.toggle('fini', fini) && !$('scan-dit').textContent) $('scan-dit').textContent = `Analyse terminée : ${$('scan-n').textContent} ${$('scan-mot').textContent}.`;
}

function surveiller() {
  clearTimeout(lenteur);
  $('scan-lent').hidden = true;
  if (!recu || recu.faites < recu.total) lenteur = setTimeout(() => { $('scan-lent').hidden = false; }, LENTE);
}

/** `faites` sources reçues ou sans réponse, sur `total` attendues ; `lus` : enregistrements reçus jusqu'ici. */
export function avancerScan(faites, total, lus) {
  recu = { faites, total, lus };
  surveiller();
}

/** Attend la fin du scan, s'il y en a un : l'animation, « Passer » ou Échap. Le rapport est alors prêt. */
export function tenirScan() {
  return boite.open || ouverture ? new Promise((ok) => { liberer = ok; }) : undefined;
}
function lacher() {
  liberer?.();
  liberer = null;
}
function arreter() {
  clearTimeout(ouverture);
  ouverture = null;
  clearTimeout(lenteur);
  clearTimeout(garde);
  cancelAnimationFrame(image);
  scan()?.arreter();
  lacher();
}

/** Ferme aussitôt, que le rapport soit prêt ou l'adresse introuvable. */
export function fermerScan() {
  arreter();
  if (!boite.open) return;
  boite.close();
  arriver();
}

$('scan-passer').addEventListener('click', () => boite.close());
boite.addEventListener('close', () => {
  if (boite.open || ouverture) return; // une nouvelle analyse a pris la suite
  arreter();
  arriver();
});

// Fin de l'animation, bouton, Échap ou rapport prêt : on arrive sur le titre, sans faire bouger la page.
function arriver() {
  if (document.activeElement === document.body) $('titre').focus({ preventScroll: true });
}
