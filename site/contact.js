// L'adresse de contact de l'équipe : celle de config.js. Les pages HTML l'écrivent en dur, scripts/assembler.py les compare.
import { config } from './config.js';

export const contact = config.contact ?? '';

/** Écrit un texte, où l'adresse de contact devient un lien d'e-mail, sans objet ni corps. Nouvel onglet : une messagerie web ne remplace pas la saisie en cours. */
export function ecrire(element, texte) {
  const morceaux = contact ? texte.split(contact) : [texte];
  element.replaceChildren(...morceaux.flatMap((m, i) => (i ? [Object.assign(document.createElement('a'), { href: `mailto:${contact}`, target: '_blank', rel: 'noopener', className: 'adresse', textContent: contact }), m] : [m])));
}
