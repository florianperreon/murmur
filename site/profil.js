// « Vous êtes » : acheteur ou propriétaire. Gardé sur l'appareil, jamais envoyé : ni à Supabase, ni à PostHog.
// La page change par CSS seul, sans classe ni `hidden`, qu'un enregistrement de visite montrerait (mesure.js, FORME).
const CLE = 'profil', VALEURS = ['acheteur', 'proprietaire'];
const bloc = document.getElementById('profil'), aide = document.getElementById('profil-aide');
const abonnes = new Set();
let profil = null;

function lire() {
  try { profil = localStorage.getItem(CLE); } catch { /* stockage refusé : le choix vaut pour cette page */ }
  if (!VALEURS.includes(profil)) profil = null;
}

function peindre() {
  if (profil) document.documentElement.dataset.profil = profil; else delete document.documentElement.dataset.profil;
  if (!bloc) return;
  for (const i of bloc.querySelectorAll('input')) i.checked = i.value === profil;
  if (profil) { bloc.classList.remove('manque', 'secoue'); aide.textContent = ''; }
}

/** Sans choix, le rapport est celui d'un acheteur. */
export const proprietaire = () => profil === 'proprietaire';
export const surProfil = (fn) => abonnes.add(fn);

/** Vrai si le choix est fait ; sinon le demande, et la recherche ne part pas. */
export function profilChoisi() {
  if (profil || !bloc) return true;
  bloc.classList.remove('secoue');
  void bloc.offsetWidth; // la secousse repart
  bloc.classList.add('manque', 'secoue');
  aide.textContent = 'Dites-nous d’abord : vous achetez, ou vous êtes propriétaire ?';
  const doux = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  bloc.querySelector('input').focus({ preventScroll: true });
  bloc.scrollIntoView({ block: 'nearest', behavior: doux });
  return false;
}

function changer(fait) {
  const avant = profil;
  fait();
  peindre();
  if (profil !== avant) abonnes.forEach((fn) => fn());
}
bloc?.addEventListener('change', (e) => changer(() => {
  profil = e.target.value;
  try { localStorage.setItem(CLE, profil); } catch { /* sans effet */ }
}));
addEventListener('storage', (e) => { if (e.key === CLE || e.key === null) changer(lire); });
addEventListener('pageshow', (e) => changer(e.persisted ? lire : () => {}));
// La place d'un clic ou du pointeur dirait le choix : les mesures ne les reçoivent pas ici.
for (const nom of ['click', 'mousemove', 'touchmove']) addEventListener(nom, (e) => { if (bloc?.contains(e.target)) e.stopPropagation(); }, { capture: true, passive: true });

lire();
peindre();
