// Menu du compte, dans l'en-tête d'une personne connectée : « Mes analyses », avatar, et sous lui l'e-mail,
// Mon compte, Mes analyses, Se déconnecter. Monté par connexion-lien.js, rien à ajouter aux pages.
// L'e-mail et son initiale viennent de la session gardée par session.js dans ce navigateur : rien n'est vérifié
// ici, c'est la base qui décide. Aucun appel avant l'ouverture ; elle seule lit le nombre d'analyses.
// `ph-no-capture` : l'enregistrement de visite (mesure.js) n'y voit qu'un rectangle vide, et aucun clic.
// Les crédits, plus tard : une pastille devant `raccourci`, une ligne dans `infos`.
export const SESSION = 'compte-acheteur'; // clé de session.js

/** E-mail du compte ouvert dans ce navigateur, ou null. */
export function compteLocal() {
  try { return String(JSON.parse(localStorage.getItem(SESSION)).user.email || '') || null; } catch { return null; }
}

const creer = (balise, proprietes = {}, ...enfants) => {
  const e = Object.assign(document.createElement(balise), proprietes);
  e.append(...enfants);
  return e;
};

/**
 * @param {HTMLElement} ancre  le menu se place juste après
 * @param {object} o
 * @param {boolean} o.enLigne  faux si la CSP de la page n'admet pas Supabase : ni nombre, ni déconnexion sur place
 * @param {() => void} o.surDeconnexion  la session n'est plus là
 * @param {(message: string) => void} o.surSession  la base a refusé la session
 * @returns {{ peindre: () => void, bouton: HTMLElement }}
 */
export function monterMenu(ancre, { enLigne, surDeconnexion, surSession }) {
  const initiale = creer('span');
  initiale.setAttribute('aria-hidden', 'true');
  const bouton = creer('button', { type: 'button', className: 'mc-avatar' }, initiale);
  const raccourci = creer('a', { className: 'mc-raccourci', href: 'compte.html#t-analyses' });
  const email = creer('span');
  const infos = creer('p', { className: 'mc-infos' }, creer('span', { className: 'mc-note', textContent: 'Connecté' }), email);
  const analyses = creer('a', { className: 'mc-ligne', href: 'compte.html#t-analyses' });
  const sortir = enLigne ? creer('button', { type: 'button', className: 'mc-ligne', textContent: 'Se déconnecter' })
    : creer('a', { className: 'mc-ligne', href: 'compte.html', textContent: 'Se déconnecter dans Mon compte' });
  const etat = creer('p', { className: 'mc-etat' });
  etat.setAttribute('role', 'status');
  const panneau = creer('div', { id: 'menu-compte', className: 'mc-panneau', hidden: true }, infos,
    creer('ul', {}, ...[creer('a', { className: 'mc-ligne', href: 'compte.html', textContent: 'Mon compte' }), analyses, sortir].map((x) => creer('li', {}, x))), etat);
  const boite = creer('div', { className: 'menu-compte ph-no-capture' }, raccourci, bouton, panneau);
  bouton.setAttribute('aria-label', 'Menu du compte');
  bouton.setAttribute('aria-controls', panneau.id);
  bouton.setAttribute('aria-expanded', 'false');
  ancre.after(boite);

  let compte = null;   // l'e-mail affiché
  let nombre = null;   // de ses analyses ; null : pas encore lu
  let sortie = false;  // déconnexion en cours

  function peindre() {
    const actuel = compteLocal();
    if (actuel !== compte) {
      fermer();
      compte = actuel;
      nombre = null;
    }
    boite.hidden = !compte;
    initiale.textContent = compte ? [...compte][0].toUpperCase() : '';
    raccourci.textContent = analyses.textContent = nombre ? `Mes analyses (${nombre})` : 'Mes analyses';
  }

  function ouvrir() {
    peindre();
    if (!compte) { // la session a été retirée depuis le dernier affichage
      surDeconnexion(true);
      if (enLigne) surSession('Votre session a expiré. Reconnectez-vous.');
      return;
    }
    email.textContent = compte; // dans la page seulement tant que le menu est ouvert
    etat.textContent = '';
    panneau.hidden = false;
    bouton.setAttribute('aria-expanded', 'true');
    if (enLigne) compter();
  }
  function fermer(rendre = false) {
    if (panneau.hidden) return;
    panneau.hidden = true;
    email.textContent = '';
    bouton.setAttribute('aria-expanded', 'false');
    if (rendre) bouton.focus();
  }

  async function compter() {
    const cible = compte;
    try {
      const { compterAnalyses } = await import('./analyses.js');
      const n = await compterAnalyses();
      if (compte !== cible) return;
      nombre = n;
    } catch (e) {
      // Sans réseau, le menu marche sans le nombre.
      if (e.code === 'session' && !sortie && compte === cible && !compteLocal()) {
        const ouvert = !panneau.hidden;
        surDeconnexion();
        if (ouvert) surSession(e.message);
      }
    }
    peindre();
  }

  async function deconnecter() {
    if (sortie) return;
    sortie = true;
    etat.textContent = 'Déconnexion…';
    try {
      let fini = false;
      const depart = import('./session.js').then((s) => s.deconnecter()).finally(() => { fini = true; });
      depart.catch((e) => console.error(e));
      // La session part d'ici avant la réponse du réseau : inutile de l'attendre.
      while (!fini && compteLocal()) await new Promise((r) => setTimeout(r, 50));
    } finally { sortie = false; }
    if (compteLocal()) {
      etat.textContent = 'La déconnexion n’a pas abouti. Vérifiez votre réseau, puis réessayez.';
      return;
    }
    dispatchEvent(new Event('deconnexion-faite'));
    surDeconnexion(true);
  }

  bouton.addEventListener('click', () => { if (panneau.hidden) ouvrir(); else fermer(); });
  if (enLigne) sortir.addEventListener('click', deconnecter);
  boite.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target === raccourci || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    if (panneau.hidden && e.key !== 'ArrowDown') return;
    e.preventDefault();
    if (panneau.hidden) ouvrir();
    const lignes = [...panneau.querySelectorAll('.mc-ligne')];
    const i = lignes.indexOf(document.activeElement), n = lignes.length;
    const vers = { ArrowDown: i + 1, ArrowUp: i < 0 ? n - 1 : i - 1, Home: 0, End: n - 1 }[e.key];
    lignes[(vers + n) % n].focus();
  });
  // Où que soit le focus : un clic sur l'e-mail le retire du menu.
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fermer(true); });
  // Sorti au clavier, clic ou doigt à côté.
  boite.addEventListener('focusout', (e) => { if (e.relatedTarget && !boite.contains(e.relatedTarget)) fermer(); });
  document.addEventListener('pointerdown', (e) => { if (!boite.contains(e.target)) fermer(); }, true);
  addEventListener('pagehide', () => fermer());

  peindre();
  return { peindre, bouton };
}
