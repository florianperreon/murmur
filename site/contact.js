// L'adresse de contact de l'équipe : celle de config.js. Les pages HTML l'écrivent en dur, scripts/assembler.py les compare.
// Le site n'envoie rien : il prépare un e-mail, que la personne relit et envoie de sa messagerie.
import { config } from './config.js';

export const contact = config.contact ?? '';

const MAX_URL = 1800, MAX_SUJET = 120; // au-delà de 2 000 caractères, des messageries coupent ou refusent le lien
const code = (t) => encodeURIComponent(t);
// Une seule ligne : ni retour, ni caractère de contrôle ou d'inversion du sens, ni demi-caractère, que l'encodage refuse.
const ligne = (t) => String(t ?? '').replace(/[\s\p{Cc}\u202a-\u202e\u2066-\u2069]+/gu, ' ').replace(/\p{Cs}/gu, '');

/** Un texte sur une ligne, coupé à un mot près, « … » compris. */
export function extrait(texte, max) {
  const t = ligne(texte).trim(), signes = [...t];
  if (signes.length <= max) return t;
  if (max < 1) return '';
  const coupe = signes.slice(0, max - 1).join(''), espace = coupe.lastIndexOf(' ');
  return `${(espace > coupe.length / 2 ? coupe.slice(0, espace) : coupe).replace(/[\s,;:.]+$/, '')}…`;
}

/**
 * Le lien d'un e-mail préparé, ou '' sans adresse. N'y mettre que ce que la personne voit à l'écran, jamais une donnée de compte.
 * `lignes` : une par ligne du corps. Trop long, le lien est ramené sous la limite en coupant la ligne la plus longue.
 */
export function lienContact({ sujet = '', lignes = [] } = {}) {
  if (!contact) return '';
  const corps = lignes.map(ligne);
  const lien = () => {
    const suite = [sujet && `subject=${code(extrait(sujet, MAX_SUJET))}`, corps.length && `body=${corps.map(code).join('%0D%0A')}`].filter(Boolean).join('&');
    return `mailto:${code(contact).replace('%40', '@')}${suite && `?${suite}`}`;
  };
  let url = lien();
  while (url.length > MAX_URL) {
    if (!corps.some(Boolean)) { corps.length = 0; return lien(); }
    const i = corps.reduce((k, t, n) => (code(t).length > code(corps[k]).length ? n : k), 0);
    corps[i] = extrait(corps[i], Math.floor([...corps[i]].length * 0.9));
    url = lien();
  }
  return url;
}

/** Écrit un texte, où l'adresse de contact devient un lien d'e-mail, avec l'objet donné. Nouvel onglet : une messagerie web ne remplace pas la saisie en cours. */
export function ecrire(element, texte, sujet = '') {
  const morceaux = contact ? texte.split(contact) : [texte];
  element.replaceChildren(...morceaux.flatMap((m, i) => (i ? [Object.assign(document.createElement('a'), { href: lienContact({ sujet }), target: '_blank', rel: 'noopener', className: 'adresse', textContent: contact }), m] : [m])));
}

/** Remplit un paragraphe avec l'adresse en clair et « Copier l'adresse », pour qui n'a pas de logiciel d'e-mail. */
export function montrerAdresse(element) {
  element.hidden = !contact;
  if (!contact) return;
  const creer = (nom, props) => Object.assign(document.createElement(nom), props);
  const adresse = creer('span', { className: 'adresse', textContent: contact });
  const bouton = creer('button', { type: 'button', className: 'discret', textContent: 'Copier l’adresse' });
  const etat = creer('span', {});
  etat.setAttribute('role', 'status');
  bouton.addEventListener('click', async () => {
    etat.textContent = '';
    try {
      await navigator.clipboard.writeText(contact);
      etat.textContent = 'Adresse copiée.';
    } catch {
      getSelection().selectAllChildren(adresse);
      etat.textContent = 'L’adresse est sélectionnée : copiez-la à la main.';
    }
  });
  element.replaceChildren('Sans logiciel d’e-mail : ', adresse, ' ', bouton, ' ', etat);
}
