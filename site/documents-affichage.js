// Affichage des documents lus : tableau court, puis le détail des seules mauvaises surprises.
// Tout texte venu d'un document passe par textContent.

import { NIVEAUX, ORDRE } from './documents-regles.js';
import { SOURCES, CONSULTE } from './documents-controles.js';
import { TITRES } from './documents-types.js';

/** Élément : el('p', { class: 'note' }, 'texte', autreElement). `on…` : écouteur. */
export function el(nom, attributs = {}, ...enfants) {
  const e = document.createElement(nom);
  for (const [k, v] of Object.entries(attributs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...enfants.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}
const pluriel = (n, mot, plur = `${mot}s`) => `${n} ${n > 1 ? plur : mot}`;
const uniques = (l) => [...new Set(l.filter(Boolean))];
const pastille = (niveau, texte = NIVEAUX[niveau]) => el('span', { class: `doc-niv doc-${niveau}` }, texte);

function extrait(lignes, absents = []) {
  return el('div', { class: 'doc-extrait' },
    lignes.map((l) => el('p', {}, el('span', { class: 'doc-page' }, `page ${l.p}`), l.t, l.doute && el('em', {}, ' (lu sur un scan)'))),
    absents.map((a) => el('p', { class: 'doc-absent' }, a)));
}

// Une alerte lue sur un scan garde son niveau, mais reste à confirmer.
const aRelire = (c) => (c.scan && (c.niveau === 'alerte' || c.niveau === 'vigilance') ? pastille('verifier') : null);

const PREUVE = { ok: 'ok', sanslimite: 'ok', perime: 'non', differente: 'non', nonverifie: 'nv' };
function controles(c) {
  if (!c.deposee) return c.raison;
  const oblig = c.obligatoire.oui === true ? 'oui' : c.obligatoire.oui === false ? 'non' : 'non vérifié';
  const ligne = (nom, etat, dit) => el('li', { class: `doc-c-${etat}` }, el('b', {}, `${nom} : `), dit);
  const suite = (x) => (x.etat === 'nonverifie' ? `non vérifié. ${x.dit}` : x.dit);
  return el('ul', { class: 'doc-controles' },
    ligne('Obligatoire ici', c.obligatoire.oui === null ? 'nv' : 'ok', c.obligatoire.oui === null ? oblig : `${oblig}. ${c.obligatoire.pourquoi}`),
    c.validite && ligne('Valable', PREUVE[c.validite.etat], suite(c.validite)),
    c.adresse?.etat === 'ok' && c.parcelle.etat === 'ok' ? ligne('Adresse et parcelle', 'ok', 'correspondent.') : null,
    c.adresse && !(c.adresse.etat === 'ok' && c.parcelle.etat === 'ok') && ligne('Adresse', PREUVE[c.adresse.etat], suite(c.adresse)),
    c.parcelle && !(c.adresse.etat === 'ok' && c.parcelle.etat === 'ok') && ligne('Parcelle', PREUVE[c.parcelle.etat], suite(c.parcelle)));
}

/** Phrase de bilan, aussi annoncée au lecteur d'écran. */
export function bilan(cartes, nb) {
  const n = (k) => cartes.filter((c) => c.niveau === k).length;
  const suite = [[n('alerte'), 'avec une alerte', 'avec une alerte'], [n('vigilance'), 'avec un point de vigilance', 'avec un point de vigilance'], [n('adresse'), 'à une autre adresse', 'à une autre adresse'],
    [cartes.filter((c) => c.perime).length, 'périmé'], [n('manquant'), 'manquant'], [n('verifier'), 'à vérifier vous-même', 'à vérifier vous-même'], [n('illisible'), 'illisible']]
    .filter(([x], i) => x || (i === 0 && nb)).map(([x, mot, plur]) => pluriel(x, mot, plur));
  return `${nb ? pluriel(nb, 'fichier lu', 'fichiers lus') : 'Aucun diagnostic lu'}${suite.length ? ` : ${suite.join(', ')}` : ''}.`;
}

// L'aperçu du rapport : le nom du diagnostic reste écrit, le reste n'est pas dans la page. Faux texte sous le flou.
const floue = (texte) => [el('span', { class: 'flou', 'aria-hidden': 'true' }, texte), el('span', { class: 'masque doc-sr' }, 'Dans le rapport complet')];

/** `apercu` : ce que disent les données publiques d'un document non déposé est flouté ; un document déposé reste lisible. */
export function tableau(cartes, { plusieurs, apercu = false }) {
  const voir = (c) => c.surprises.length || c.niveau === 'adresse';
  return el('table', { class: 'doc-table', role: 'table' },
    el('caption', { class: 'doc-sr' }, 'Vos documents : contrôles et résultat'),
    el('thead', { role: 'rowgroup' }, el('tr', { role: 'row' }, ['Document', 'Contrôles avant lecture', 'Résultat'].map((t) => el('th', { scope: 'col', role: 'columnheader' }, t)))),
    el('tbody', { role: 'rowgroup' }, cartes.map((c) => (apercu && !c.deposee ? el('tr', { role: 'row' }, el('th', { scope: 'row', role: 'rowheader' }, TITRES[c.type]),
      el('td', { role: 'cell' }, floue('Cette ligne se lit dans le rapport complet de ce bien.')), el('td', { role: 'cell', class: 'doc-resultat' }, floue('À débloquer'))) : el('tr', { role: 'row' },
      el('th', { scope: 'row', role: 'rowheader' }, TITRES[c.type], c.deposee && plusieurs(c) && el('small', {}, c.nom)),
      el('td', { role: 'cell' }, controles(c), c.deposee && c.raison && c.niveau !== 'adresse' ? el('p', { class: 'doc-raison' }, c.raison) : null,
        c.niveau !== 'adresse' && c.lignes.length ? extrait(c.lignes) : null, c.surprises.length ? null : c.notes.map((t) => el('p', { class: 'doc-note' }, t))),
      el('td', { role: 'cell', class: 'doc-resultat' }, pastille(c.niveau), c.perime && c.niveau !== 'perime' ? pastille('perime') : null, aRelire(c),
        voir(c) ? el('button', { type: 'button', class: 'lien doc-voir', onclick: () => { const t = document.getElementById(`doc-${c.id}`); t?.scrollIntoView({ block: 'start' }); t?.focus({ preventScroll: true }); } },
          'Voir le détail', el('span', { class: 'doc-sr' }, ` : ${TITRES[c.type]}`)) : null))))));
}

const VISIBLES = 5;
function surprise(s, i) {
  return el('div', { class: 'doc-surprise' }, s.niveau === 'verifier' ? pastille('verifier') : null,
    i ? null : el('h5', {}, s.lignes.length ? 'Ce qui est écrit dans le document' : 'D’où ça vient'), extrait(s.lignes, uniques([s.absent])),
    el('p', { class: 'doc-sens' }, el('b', {}, 'Ce que ça veut dire : '), s.sens));
}
const liste = (titre, l) => (l.length ? [el('h5', {}, titre), el('ul', {}, l.map((t) => el('li', {}, /[?!.]$/.test(t) ? t : `${t}.`)))] : []);

export function regle(type) {
  const s = SOURCES[type];
  if (!s) return null;
  return el('p', { class: 'doc-regle' }, 'Règle citée : ', s.flatMap((x, i) => [i ? ' ; ' : '',
    el('a', { href: x.u, target: '_blank', rel: 'noopener noreferrer' }, x.t), x.le ? ` (page vérifiée le ${x.le})` : '']), `. Consulté le ${CONSULTE}.`);
}

/** Le détail d'une pièce, seulement s'il y a une mauvaise surprise ou un doute sur une ligne. */
export function carte(c, { plusieurs }) {
  if (!c.surprises.length && c.niveau !== 'adresse') return null;
  const rassemble = (k, max) => uniques(c.surprises.flatMap((s) => s[k] ?? [])).slice(0, max);
  const reste = c.surprises.slice(VISIBLES);
  return el('article', { class: `doc-carte doc-bord-${c.niveau}`, 'aria-labelledby': `doc-${c.id}` },
    el('header', {}, el('h4', { id: `doc-${c.id}`, tabindex: '-1' }, TITRES[c.type], plusieurs(c) && el('small', {}, c.nom)),
      el('span', { class: 'doc-pastilles' }, pastille(c.niveau), c.perime && c.niveau !== 'perime' ? pastille('perime') : null, aRelire(c))),
    c.niveau === 'adresse' ? [extrait(c.lignes), el('p', {}, c.raison)] : null,
    c.perime ? [el('p', { class: 'doc-raison' }, el('b', {}, 'Valable : '), c.validite.dit), c.validite.lignes.length ? extrait(c.validite.lignes) : null] : null,
    c.surprises.slice(0, VISIBLES).map(surprise),
    reste.length ? el('details', {}, el('summary', {}, `${pluriel(reste.length, 'autre point', 'autres points')} de ce document`), reste.map(surprise)) : null,
    liste('Ce que ça peut faire', uniques(c.surprises.map((s) => s.effet?.replace(/\.$/, ''))).slice(0, 3)),
    liste('À regarder pendant la visite', rassemble('regarder', 5)), liste('À demander au vendeur', rassemble('demander', 5)),
    c.notes.map((t) => el('p', { class: 'doc-note' }, t)), regle(c.type));
}

export const trier = (cartes) => cartes.map((c, i) => [c, i]).sort(([a, i], [b, j]) => ORDRE[a.niveau] - ORDRE[b.niveau] || i - j).map(([c]) => c);
