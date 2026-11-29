// Le scan de la maison, pendant la lecture des sources (animation-scan.html, dans un cadre). Décoratif : il suit le
// nombre de sources reçues, ne retient jamais le rapport et se passe. Mouvement réduit ou économie de données : pas de
// scan, la barre de progression de la page suffit. Rien n'est annoncé à chaque pas au lecteur d'écran.
const $ = (id) => document.getElementById(id);
const boite = $('scan');
const ATTENTE = 250; // ms : un rapport plus rapide s'ouvre sans scan
const LENTE = 5000;  // ms sans nouvelle source

let cadre = null, part = 0, ouverture, lenteur;
const scan = () => cadre?.contentWindow?.scan;

function charger() {
  if (cadre) { scan()?.demarrer(); return; }
  cadre = Object.assign(document.createElement('iframe'), { title: 'Scan de la maison', tabIndex: -1, src: 'animation-scan.html?fond=transparent' });
  cadre.setAttribute('aria-hidden', 'true');
  cadre.addEventListener('load', () => { if (boite.open) scan()?.demarrer(); scan()?.avancer(part); });
  $('scan-scene').append(cadre);
}

/** Ouvre le scan d'une nouvelle analyse. `lieu` : ce qui est cherché. */
export function ouvrirScan(lieu) {
  clearTimeout(ouverture);
  part = 0;
  $('scan-lieu').textContent = lieu;
  $('scan-compte').textContent = 'Recherche de l’adresse…';
  surveiller();
  if (boite.open) { scan()?.arreter(); scan()?.demarrer(); return; }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;
  ouverture = setTimeout(() => {
    if (document.querySelector('dialog[open]')) return; // la fenêtre de connexion passe avant
    boite.showModal();
    charger();
  }, ATTENTE);
}

function surveiller() {
  clearTimeout(lenteur);
  $('scan-lent').hidden = true;
  lenteur = setTimeout(() => { $('scan-lent').hidden = false; }, LENTE);
}

/** `faites` sources reçues ou sans réponse, sur `total` attendues. */
export function avancerScan(faites, total) {
  part = total ? faites / total : 1;
  $('scan-compte').textContent = `${faites} source${faites > 1 ? 's' : ''} sur ${total}`;
  scan()?.avancer(part);
  surveiller();
}

/** Ferme aussitôt, que le rapport soit prêt ou l'adresse introuvable. */
export function fermerScan() {
  clearTimeout(ouverture);
  clearTimeout(lenteur);
  if (!boite.open) return;
  boite.close();
  arriver();
}

$('scan-passer').addEventListener('click', () => boite.close());
boite.addEventListener('close', () => { if (!boite.open) arriver(); });

// Bouton, Échap ou rapport prêt : on arrive sur le titre, sans faire bouger la page.
function arriver() {
  scan()?.arreter();
  if (document.activeElement === document.body) $('titre').focus({ preventScroll: true });
}
