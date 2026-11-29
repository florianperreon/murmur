// La navigation du rapport, en cartes : une ligne tirée du rapport affiché, et la partie lue mise en valeur. Aucun appel.
import { surDossier } from './rapport-dossier.js';
import { aRegarder } from './rapport-chapitres.js';
import { sansDvf } from './rapport-autour-sources.js';
import { creer } from './rapport-affichage.js';

const $ = (id) => document.getElementById(id);
const nav = document.querySelector('.r-nav'), liens = [...nav.querySelectorAll('a')];
const compte = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;
const poser = (id, ...contenu) => { if ($(id).textContent !== contenu.map((c) => c.textContent ?? c).join('')) $(id).replaceChildren(...contenu); };

let bien = null;

// « Rien d’alarmant » : seulement si tout a été lu, à l'adresse, et que tout est sans vigilance.
function etat({ chapitres, echelle }) {
  if ($('rapport').classList.contains('apercu')) return ['1 point offert'];
  const n = aRegarder(chapitres), documents = chapitres.filter((c) => c.niveau === 'document').length;
  if (n) return [creer('b', '', compte(n, 'point', 'points')), ' à surveiller'];
  if (echelle !== 'adresse' || !$('pannes').hidden || chapitres.some((c) => c.niveau === 'indispo')) return ['On ne peut pas conclure'];
  return [documents ? compte(documents, 'document à demander', 'documents à demander') : 'Rien d’alarmant'];
}

function peindre() {
  if (!bien) return;
  poser('rn-etat', ...etat(bien));
  const coches = $('visite-liste').querySelectorAll('input[type=checkbox]').length;
  poser('rn-visite', coches ? compte(coches, 'point à cocher', 'points à cocher') : 'Rien de particulier');
  // Ce qui se lit vraiment pour ce bien, voir PARTIES (rapport-autour.js).
  const lisibles = [sansDvf(bien.codeCommune) ? '' : 'ventes', 'sol', bien.echelle === 'adresse' && bien.id ? 'bâtiment' : '', 'environnement'].filter(Boolean).slice(0, 3).join(', ');
  poser('rn-autour', lisibles.charAt(0).toUpperCase() + lisibles.slice(1));
}

/** Les documents lus : même forme que `surAnalyse` de documents.js. */
export function documentsDansNav({ lus = 0, cartes = [] }) {
  poser('rn-documents', lus ? compte(lus, 'document lu', 'documents lus') : 'Lus pour vous');
  $('documents-lus')?.removeAttribute('id');
  // Le contrat de vente, sinon le détail des documents déposés, sinon leur tableau.
  const boite = $('documents'), contrat = boite.querySelector('.doc-contrat:not([hidden])');
  const deposes = cartes.some((c) => c.deposee), detail = boite.querySelector('.doc-carte h4:not([id^=doc-absent])');
  const resultats = boite.querySelector('.doc-resultats:not(.doc-contrat)');
  const cible = contrat ?? (deposes ? (detail && resultats.querySelector('.doc-sous')) ?? resultats.querySelector('h3') : null);
  const lien = liens.find((a) => a.dataset.vers === 'documents-lus');
  if (cible) cible.id = 'documents-lus';
  lien.hidden = !cible;
  poser('rn-lus', cible && boite.querySelector('.doc-extrait p:not(.doc-absent)') ? 'Les phrases clés' : 'Contrôles et résultat');
  suivre();
}

// --- La partie lue : la dernière dont le haut est passé sous la barre ---
let attente = 0;
function suivre() { attente ||= requestAnimationFrame(situer); }
function situer() {
  attente = 0;
  if ($('rapport').hidden) return;
  // Collée : son haut a atteint sa valeur « top », qui suit --h-barre.
  nav.classList.toggle('colle', nav.getBoundingClientRect().top <= (parseFloat(getComputedStyle(nav).top) || 0) + .5);
  const ligne = nav.getBoundingClientRect().bottom + 64;
  const visibles = liens.filter((a) => !a.hidden && $(a.dataset.vers)?.getClientRects().length);
  const actif = visibles.findLast((a) => $(a.dataset.vers).getBoundingClientRect().top <= ligne) ?? visibles[0];
  if (!actif || actif.hasAttribute('aria-current')) return;
  for (const a of liens) if (a === actif) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  if (nav.scrollWidth <= nav.clientWidth) return;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  nav.scrollTo({ left: actif.offsetLeft - (nav.clientWidth - actif.offsetWidth) / 2, behavior: calme ? 'auto' : 'smooth' });
}
addEventListener('scroll', suivre, { passive: true });
addEventListener('resize', suivre);
new ResizeObserver(suivre).observe($('rapport'));
// Les ancres et le défilement au clavier s'arrêtent sous la barre, quelle que soit sa hauteur.
new ResizeObserver(() => { if (nav.offsetHeight) document.documentElement.style.setProperty('--h-nav', `${nav.offsetHeight}px`); }).observe(nav);

surDossier((d) => { bien = d.pret ? d : null; peindre(); });
const guet = new MutationObserver(peindre);
guet.observe($('rapport'), { attributes: true, attributeFilter: ['class'] });
guet.observe($('visite-liste'), { childList: true });
