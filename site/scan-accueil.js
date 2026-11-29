// Le scan s'ouvre sur l'accueil, au clic, et reste à l'écran le temps que le rapport arrive : scan-depart.js y reprend
// l'animation où elle en est. La fenêtre vient de rapport.html, lu à l'avance et à part : un seul balisage.
// Mouvement réduit ou économie de données : rien n'est lu, rien ne s'ouvre. Pas encore prêt : le rapport l'ouvrira.
const GARDE = 15000; // ms : le rapport ne vient pas
const permis = () => !matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData;

let boite = null, cadre, scene, garde, debut = 0, ferme = true;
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
    b.addEventListener('cancel', (e) => e.preventDefault()); // comme rapport-scan.js
    b.addEventListener('close', fermerScan); // fermé malgré tout : le rapport l'ouvrira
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
  if (!permis() || !boite) return;
  boite.querySelector('#scan-lieu').textContent = lieu;
  if (boite.open || document.querySelector('dialog[open]')) return;
  debut = Date.now();
  boite.style.transition = '';
  boite.showModal();
  ferme = false;
  jouer();
  garde = setTimeout(fermerScan, GARDE);
}

/** L'adresse n'est pas trouvée, ou le rapport ne vient pas. */
export function fermerScan() {
  if (ferme) return;
  ferme = true;
  clearTimeout(garde);
  scan()?.arreter();
  boite.close();
}

export function partir(url) {
  location.href = boite?.open ? `${url}&depart=${debut}` : url;
}

// Au retour depuis le rapport, la page reprend telle qu'elle était : jamais couverte, et sans fondu.
addEventListener('pagehide', () => {
  if (boite) boite.style.transition = 'none';
  fermerScan();
});
addEventListener('pageshow', fermerScan);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ferme) e.preventDefault(); }, true);
