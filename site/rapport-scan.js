// Le scan de la maison, pendant la lecture des sources (animation-scan.html, dans un cadre). Décoratif : il se joue en
// entier, à sa vitesse, et se ferme seul à sa fin, une fois le rapport prêt (règle de la démo, AGENTS.md) ; au plus tard à GARDE.
// scan-depart.js le montre avant l'arrivée de ce module. Ses comptes finissent sur le vrai nombre. Mouvement réduit ou économie de données : pas de scan, la barre suffit.
// Rien n'est annoncé à chaque pas au lecteur d'écran.
const $ = (id) => document.getElementById(id);
const boite = $('scan');
const MONTEE = 7000;  // ms de montée du compte des données
const GARDE = 15000;  // ms : l'animation ne répond pas
const LENTE = 5000;   // ms sans nouvelle source

const racine = document.documentElement;
let cadre = null, lenteur, garde, echec, image, finie = false, debut = 0, recu = null, montre = 0, liberer = null;
const scene = $('scan-scene');
const scan = () => (cadre?.contentDocument ? cadre.contentWindow.scan : null); // page d'erreur du navigateur : illisible
// Page d'erreur comprise ; le cadre passe par about:blank avant.
const charge = () => { const d = cadre.contentDocument; return !d || (d.URL !== 'about:blank' && d.readyState === 'complete'); };

function animer() {
  if (!boite.open) return;
  if (!scan()) { // pas d'animation : l'image reste, le temps du compte, et l'analyse suivante réessaie
    cadre.remove();
    cadre = null;
    echec = setTimeout(finir, Math.max(0, debut + MONTEE - performance.now()));
    return;
  }
  const { attente, x } = scan().ou();
  debut = performance.now() - (attente ? x * 1000 : 0);
  if (attente) scan().suivre(finir); // lancée sur l'accueil ou par scan-depart.js
  else scan().demarrer(finir);
  // L'animation prend la place de l'image une fois dessinée.
  requestAnimationFrame(() => requestAnimationFrame(() => { if (cadre && !finie) scene.classList.add('anime'); }));
}
// Fin de l'animation. Rapport pas prêt : l'image revient, et il fermera le scan.
function finir() {
  finie = true;
  if (liberer) boite.close();
  else scene.classList.remove('anime');
}
function charger() {
  if (!cadre) {
    cadre = scene.querySelector('iframe'); // déjà lancé par scan-depart.js
    if (!cadre) {
      scene.append($('scan-modele').content.cloneNode(true));
      cadre = scene.querySelector('iframe');
    }
    cadre.addEventListener('load', animer);
  }
  if (!scan()?.ou().attente) scene.classList.remove('anime');
  if (charge()) animer();
}

/** Ouvre le scan d'une nouvelle analyse. `lieu` : ce qui est cherché. */
export function ouvrirScan(lieu) {
  const leve = racine.dataset.scan === 'leve';
  arreter();
  recu = null;
  montre = 0;
  $('scan-lieu').textContent = lieu;
  ecrire(0);
  $('scan-dit').textContent = '';
  $('scan-pastille').classList.remove('fini');
  if (boite.open) { lancer(); return; }
  if (leve || matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;
  if (document.querySelector('dialog[open]')) return; // la fenêtre de connexion passe avant
  boite.showModal();
  lancer();
}

function lancer() {
  finie = false;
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

/** Le rapport est prêt : attend la fin de l'animation, s'il y en a une. */
export function tenirScan() {
  return boite.open && !finie ? new Promise((ok) => { liberer = ok; }) : undefined;
}
function lacher() {
  liberer?.();
  liberer = null;
}
function arreter() {
  delete racine.dataset.scan;
  clearTimeout(lenteur);
  clearTimeout(garde);
  clearTimeout(echec);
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

// Échap ne ferme pas : closedby="none" dans la page, et ceci pour les navigateurs qui l'ignorent.
boite.addEventListener('cancel', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (e.key === 'Escape' && boite.open) e.preventDefault(); }, true);
boite.addEventListener('close', () => {
  if (boite.open) return; // une nouvelle analyse a pris la suite
  arreter();
  arriver();
});

// Fin de l'animation, garde-fou ou rapport prêt : on arrive sur le titre, sans faire bouger la page.
function arriver() {
  if (document.activeElement === document.body || boite.contains(document.activeElement)) $('titre').focus({ preventScroll: true });
}
