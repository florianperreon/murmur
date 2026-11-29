// Le scan s'ouvre sur l'accueil, au clic, et reste à l'écran le temps que le rapport arrive : scan-depart.js y reprend
// l'animation où elle en est. La fenêtre vient de rapport.html, lu à l'avance et à part : un seul balisage.
// Mouvement réduit ou économie de données : rien n'est lu, rien ne s'ouvre. Pas encore prêt : le rapport l'ouvrira.
const GARDE = 15000; // ms : le rapport ne vient pas
const permis = () => !matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData;

let boite = null, cadre, scene, garde, debut = 0, passe = false, ferme = true, cible = null;
const scan = () => (cadre.contentDocument ? cadre.contentWindow.scan : null);

let lu = false;
async function preparer() {
  if (lu || !permis()) return;
  lu = true;
  try {
    const page = new DOMParser().parseFromString(await (await fetch('rapport.html')).text(), 'text/html');
    const b = document.adoptNode(page.getElementById('scan'));
    scene = b.querySelector('#scan-scene');
    scene.append(document.importNode(b.querySelector('#scan-modele').content, true));
    cadre = scene.querySelector('iframe');
    cadre.addEventListener('load', jouer);
    b.querySelector('#scan-passer').addEventListener('click', passer);
    b.addEventListener('close', () => { if (!ferme) passer(); }); // Échap, ou retour sur un téléphone
    document.body.append(b);
    boite = b;
  } catch { /* le rapport ouvrira le scan */ }
}
addEventListener('load', () => (window.requestIdleCallback ?? ((f) => setTimeout(f, 500)))(preparer));
addEventListener('focusin', (e) => { if (e.target.closest?.('#form-adresse')) preparer(); });

function jouer() {
  if (!boite?.open || !scan()) return;
  scan().demarrer(null, Date.now() - debut);
  scene.classList.add('anime');
}

export function ouvrirScan(lieu) {
  if (passe || !permis() || !boite) return;
  boite.querySelector('#scan-lieu').textContent = lieu;
  if (boite.open || document.querySelector('dialog[open]')) return;
  debut = Date.now();
  boite.style.transition = '';
  boite.showModal();
  ferme = false;
  jouer();
  garde = setTimeout(fermer, GARDE);
}

function fermer() {
  clearTimeout(garde);
  if (!boite || ferme) return;
  ferme = true;
  scan()?.arreter();
  boite.close();
}

/** L'adresse n'est pas trouvée. */
export function fermerScan() {
  passe = false;
  fermer();
}

// « Passer » ou Échap : la personne va au rapport, sans scan.
function passer() {
  passe = true;
  fermer();
  if (cible) partir(cible);
}

export function partir(url) {
  cible = url;
  location.href = passe ? `${url}&depart=passe` : boite?.open ? `${url}&depart=${debut}` : url;
}

// Au retour depuis le rapport, la page reprend telle qu'elle était : jamais couverte, et sans fondu.
addEventListener('pagehide', () => {
  if (boite) boite.style.transition = 'none';
  fermer();
});
addEventListener('pageshow', () => { cible = null; fermerScan(); });
