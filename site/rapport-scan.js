// Le scan de la maison, pendant la lecture des sources (animation-scan.html, dans un cadre). Décoratif : il se joue en
// entier, à sa vitesse, et se passe à tout moment ; les sources plus lentes que lui finissent sur la barre de progression.
// scan-depart.js le montre avant l'arrivée de ce module. Ses comptes finissent sur le vrai nombre. Mouvement réduit ou économie de données : pas de scan, la barre suffit.
// Rien n'est annoncé à chaque pas au lecteur d'écran.
const $ = (id) => document.getElementById(id);
const boite = $('scan');
const PLAN = 6000;    // ms de montée du plan, dans l'animation : le compte des sources monte avec lui
const MONTEE = 7000;  // ms de montée du compte des données
const GARDE = 15000;  // ms : l'animation ne répond pas
const LENTE = 5000;   // ms sans nouvelle source

const racine = document.documentElement;
let cadre = null, lenteur, garde, echec, image, debut = 0, recu = null, montre = 0, vues = 0, liberer = null;
const scene = $('scan-scene');
const scan = () => (cadre?.contentDocument ? cadre.contentWindow.scan : null); // page d'erreur du navigateur : illisible
// Page d'erreur comprise ; le cadre passe par about:blank avant.
const charge = () => { const d = cadre.contentDocument; return !d || (d.URL !== 'about:blank' && d.readyState === 'complete'); };

function animer() {
  if (!boite.open) return;
  if (!scan()) { // pas d'animation : l'image reste, le temps du compte, et l'analyse suivante réessaie
    cadre.remove();
    cadre = null;
    echec = setTimeout(() => boite.close(), Math.max(0, debut + MONTEE - performance.now()));
    return;
  }
  const { attente, x } = scan().ou();
  debut = performance.now() - (attente ? x * 1000 : 0);
  if (attente) scan().suivre(() => boite.close()); // lancée sur l'accueil ou par scan-depart.js
  else scan().demarrer(() => boite.close());
  // L'animation prend la place de l'image une fois dessinée.
  requestAnimationFrame(() => requestAnimationFrame(() => { if (cadre) scene.classList.add('anime'); }));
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
  const passe = racine.dataset.scan === 'passe';
  arreter();
  recu = null;
  montre = vues = 0;
  $('scan-lieu').textContent = lieu;
  $('scan-compte').textContent = 'Recherche de l’adresse…';
  $('scan-sources').textContent = '';
  $('scan-pastille').classList.remove('fini');
  if (boite.open) { lancer(); return; }
  if (passe || matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;
  if (document.querySelector('dialog[open]')) return; // la fenêtre de connexion passe avant
  boite.showModal();
  lancer();
}

function lancer() {
  debut = performance.now();
  garde = setTimeout(() => boite.close(), GARDE);
  charger();
  surveiller();
  image = requestAnimationFrame(compter);
}

// Les données : lentes au début, de plus en plus vite. Les sources : avec le plan. Jamais plus que reçu, jamais en arrière.
function compter() {
  image = requestAnimationFrame(compter);
  if (!recu) return;
  const t = performance.now() - debut, f = Math.min(1, t / MONTEE), n = (k, mot) => `${k.toLocaleString('fr-FR')} ${mot.replace(/%/g, k > 1 ? 's' : '')}`;
  montre = Math.max(montre, Math.floor(recu.lus * f ** 2.4));
  $('scan-compte').textContent = n(montre, 'donnée% publique% analysée%');
  vues = Math.max(vues, Math.min(recu.faites, Math.floor(recu.total * Math.min(1, t / PLAN))));
  $('scan-sources').textContent = `${n(vues, 'source%')} sur ${recu.total}`;
  $('scan-pastille').classList.toggle('fini', f === 1 && recu.faites === recu.total && recu.lus > 0);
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
  return boite.open ? new Promise((ok) => { liberer = ok; }) : undefined;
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

$('scan-passer').addEventListener('click', () => boite.close());
boite.addEventListener('close', () => {
  if (boite.open) return; // une nouvelle analyse a pris la suite
  arreter();
  arriver();
});

// Fin de l'animation, bouton, Échap ou rapport prêt : on arrive sur le titre, sans faire bouger la page.
// Le focus, déjà sur « Passer » avant l'ouverture en fenêtre, y revient à la fermeture.
function arriver() {
  if (document.activeElement === document.body || boite.contains(document.activeElement)) $('titre').focus({ preventScroll: true });
}
