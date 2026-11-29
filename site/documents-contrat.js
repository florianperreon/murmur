// La partie « compromis ou promesse de vente » : trois questions, un résumé, quinze thèmes et leur détail.
// Les réponses vivent dans cette page, jamais stockées ni envoyées. Tout texte du document passe par textContent.

import { el } from './documents-affichage.js';
import { lireContrat, NIVEAUX_CONTRAT, PAS_TROUVE, euros } from './documents-contrat-regles.js';
import { SOURCES_CONTRAT, RELU } from './documents-contrat-sources.js';
import { LIMITES } from './documents-lecture.js';

const CLASSE = { alerte: 'alerte', vigilance: 'vigilance', incertain: 'verifier', absent: 'verifier', lu: 'verifier' };
const VISIBLES = 2; // extraits ouverts au moins par thème ; ceux qui prouvent un propos le sont tous
const phrase = (t) => (/[.?!]$/.test(t) ? t : `${t}.`);
const nombre = (t) => { const s = t.replace(/[\s€%]/g, '').replace(',', '.'); const v = Number(s); return s && Number.isFinite(v) && v > 0 ? v : null; };
let rang = 0;

const lieu = (x) => [x.art, x.p2 ? `pages ${x.p} et ${x.p2}` : `page ${x.p}`].filter(Boolean).join(', ');
const extraits = (l) => el('div', { class: 'doc-extrait' }, l.map((x) => el('p', {}, el('span', { class: 'doc-page' }, lieu(x)), x.t, x.doute && el('em', {}, ' (à comparer avec le document)'))));
const pastille = (niveau) => el('span', { class: `doc-niv doc-${CLASSE[niveau]} doc-ct-${niveau}` }, NIVEAUX_CONTRAT[niveau]);
const relire = (t) => t.scan && ['alerte', 'vigilance'].includes(t.niveau) ? el('span', { class: 'doc-niv doc-verifier' }, 'À vérifier sur le document') : null;

function regle(cle) {
  const s = SOURCES_CONTRAT[cle];
  return s ? el('p', { class: 'doc-regle' }, 'Règle générale : ', s.flatMap((x, i) => [i ? ' ; ' : '', el('a', { href: x.u, target: '_blank', rel: 'noopener noreferrer' }, x.t), x.le ? ` (page vérifiée le ${x.le})` : '']), `. Consulté le ${RELU}.`) : null;
}
const liste = (titre, l) => [el('h5', {}, titre), el('ul', {}, l.map((t) => el('li', {}, phrase(t))))];

function detail(t, id) {
  const ouverts = Math.max(VISIBLES, t.nPreuves), reste = t.ext.slice(ouverts);
  return el('article', { class: `doc-carte doc-bord-${CLASSE[t.niveau]}`, 'aria-labelledby': id },
    el('header', {}, el('h4', { id, tabindex: '-1' }, t.titre), el('span', { class: 'doc-pastilles' }, pastille(t.niveau), relire(t))),
    el('h5', {}, 'Ce qui est écrit dans le document'),
    t.ext.length ? extraits(t.ext.slice(0, ouverts)) : el('p', {}, PAS_TROUVE),
    reste.length ? el('details', {}, el('summary', {}, `${reste.length} autre${reste.length > 1 ? 's' : ''} passage${reste.length > 1 ? 's' : ''}`), extraits(reste)) : null,
    ...(t.sens.length ? liste('Ce que ça veut dire', t.sens) : []),
    ...(t.arrive ? [el('h5', {}, 'Ce qui peut arriver'), el('p', {}, t.arrive)] : []),
    ...(t.verif.length ? liste('À vérifier dans le texte', t.verif) : []),
    ...(t.notaire.length ? liste('À demander au notaire', t.notaire) : []),
    t.sens.some((s) => s.startsWith('En règle générale')) ? regle(t.cle) : null);
}

function tableau(r, base) {
  return el('table', { class: 'doc-table doc-ct-table', role: 'table' },
    el('caption', { class: 'doc-sr' }, 'Les quinze thèmes cherchés dans le document'),
    el('thead', { role: 'rowgroup' }, el('tr', { role: 'row' }, ['Thème', 'Ce qui est lu', 'Résultat'].map((t) => el('th', { scope: 'col', role: 'columnheader' }, t)))),
    el('tbody', { role: 'rowgroup' }, r.themes.map((t) => el('tr', { role: 'row' },
      el('th', { scope: 'row', role: 'rowheader' }, t.titre),
      el('td', { role: 'cell' }, el('p', {}, t.ext.length ? t.lu : PAS_TROUVE), t.ext.length ? extraits(t.ext.slice(0, t.nLu)) : null,
        t.repondre ? el('p', { class: 'doc-note' }, 'Répondez à la question pour préciser.') : null),
      el('td', { role: 'cell', class: 'doc-resultat' }, pastille(t.niveau), relire(t),
        t.detail ? el('button', { type: 'button', class: 'lien doc-voir', onclick: () => { const c = document.getElementById(`${base}-${t.cle}`); c?.scrollIntoView({ block: 'start' }); c?.focus({ preventScroll: true }); } }, 'Voir le détail', el('span', { class: 'doc-sr' }, ` : ${t.titre}`)) : null)))));
}

function resume(r) {
  const { total, type } = r;
  return el('div', { class: 'doc-ct-resume' },
    el('p', {}, el('b', {}, type.dit)), type.lignes.length ? extraits(type.lignes) : null, type.cle ? regle('type') : null,
    el('p', {}, el('b', {}, total.v ? `Somme des montants lus : ${euros(total.v)}. ` : ''), total.dit),
    total.v ? el('dl', { class: 'doc-ct-total' }, total.lignes.map((l) => el('div', {}, el('dt', {}, l.nom), el('dd', {}, euros(l.v), extraits([l.x]))))) : total.prix.length ? extraits(total.prix) : null,
    total.ecrit ? [el('p', {}, total.v ? `Le document écrit aussi un total de ${euros(total.ecrit.v)}, différent : à vérifier.` : `Le document écrit un total de ${euros(total.ecrit.v)}.`), extraits([total.ecrit.x])] : null);
}

function compter(r) {
  const n = (k) => r.themes.filter((t) => t.niveau === k).length;
  const pl = (x, un, plusieurs) => `${x} ${x > 1 ? plusieurs : un}`;
  return `${r.themes.length} thèmes cherchés : ${[pl(n('alerte'), 'alerte', 'alertes'), pl(n('vigilance'), 'point de vigilance', 'points de vigilance'), n('incertain') && pl(n('incertain'), 'lecture incertaine', 'lectures incertaines'), pl(n('absent'), 'pas trouvé', 'pas trouvés'), pl(n('lu'), 'lu', 'lus')].filter(Boolean).join(', ')}.`;
}

/** Monte la partie, vide : { racine, peindre([{ nom, piece, total }]), bilan() }. */
export function monterContrats() {
  const id = `doc-ct-${++rang}`, reponses = { pret: null, vendre: null, habiter: null, montant: null, taux: null };
  const sortie = el('div', {}), dit = el('p', { class: 'doc-sr', role: 'status' });
  let contrats = [], resultats = [];

  // ---------- Les trois questions ----------
  const choix = (cle, question) => el('fieldset', {}, el('legend', {}, question), el('div', { class: 'doc-ct-choix' },
    [['oui', 'Oui'], ['non', 'Non']].map(([v, texte]) => el('label', {}, el('input', { type: 'radio', name: `${id}-${cle}`, value: v, autocomplete: 'off', onchange: () => { reponses[cle] = v; suivre(); } }), ` ${texte}`))));
  const champ = (cle, libelle, unite) => {
    const entree = el('input', { id: `${id}-${cle}`, type: 'text', inputmode: 'decimal', autocomplete: 'off', maxlength: 12, 'aria-describedby': `${id}-note`, oninput: (e) => { reponses[cle] = nombre(e.target.value); suivre(); } });
    return el('div', {}, el('label', { for: `${id}-${cle}` }, `${libelle} (${unite})`), entree);
  };
  const pret = el('div', { class: 'doc-ct-pret', hidden: true }, champ('montant', 'Montant dont vous avez besoin', '€'), champ('taux', 'Taux annoncé par votre banque', '%'));
  const questions = el('form', { class: 'doc-ct-questions', autocomplete: 'off', novalidate: true, onsubmit: (e) => e.preventDefault() },
    el('h4', {}, 'Trois questions pour lire ce contrat'),
    el('p', { class: 'note', id: `${id}-note` }, 'Facultatif. Vos réponses restent dans cette page : rien n’est envoyé, rien n’est gardé.'),
    el('div', { class: 'doc-ct-grille' }, el('div', {}, choix('pret', 'Empruntez-vous pour cet achat ?'), pret), choix('vendre', 'Avez-vous un logement à vendre ?'), choix('habiter', 'Voulez-vous habiter ce logement ?')));
  const racine = el('section', { class: 'doc-resultats doc-contrat', hidden: true, 'aria-labelledby': `${id}-titre` },
    el('h3', { id: `${id}-titre` }, 'Le compromis ou la promesse de vente'),
    el('p', { class: 'doc-ct-avis' }, 'Lecture automatique : elle peut se tromper ou manquer un passage. Elle ne remplace ni le notaire, ni un avocat.'),
    questions, dit, sortie);

  function suivre() {
    pret.hidden = reponses.pret !== 'oui';
    if (!contrats.length) return;
    ecrire();
    const t = bilan();
    if (dit.textContent !== t) dit.textContent = t;
  }

  function ecrire() {
    resultats = contrats.map((c) => ({ ...c, r: lireContrat(c.piece, { ...reponses, ...(reponses.pret === 'oui' ? {} : { montant: null, taux: null }) }) }));
    sortie.replaceChildren(...resultats.flatMap(({ nom, total, piece, r }, i) => {
      const base = `${id}-${i}`, notes = [...r.notes];
      if (total > LIMITES.pages && piece.pages.at(-1)?.n >= LIMITES.pages) notes.push(`Seules les ${LIMITES.pages} premières pages sur ${total} sont lues. La suite n’est pas cherchée.`);
      const tete = [resultats.length > 1 ? el('h4', { class: 'doc-ct-nom' }, nom) : null, ...notes.map((t) => el('p', { class: 'doc-ct-attention' }, t))];
      if (!r.lisible) return [...tete, el('p', { class: 'doc-ct-attention' }, `Le texte de « ${nom} » n’a pas pu être lu${resultats.length > 1 ? '' : ', ou il est trop court'}. Lisez-le avec le notaire.`)];
      const details = r.themes.filter((t) => t.detail);
      return [...tete, resume(r), el('p', { class: 'doc-bilan' }, compter(r)), tableau(r, base),
        ...(details.length ? [el('h3', { class: 'doc-sous' }, resultats.length > 1 ? `Le détail : ${nom}` : 'Le détail'), ...details.map((t) => detail(t, `${base}-${t.cle}`))] : [])];
    }).filter(Boolean));
  }

  const bilan = () => resultats.map(({ nom, r }) => `${resultats.length > 1 ? `${nom} : ` : 'Contrat de vente : '}${r.lisible ? compter(r) : 'texte non lu.'}`).join(' ');

  function peindre(liste) {
    contrats = liste;
    racine.hidden = !liste.length;
    if (liste.length) { ecrire(); return; }
    // Plus de contrat : les réponses sont oubliées.
    resultats = []; sortie.replaceChildren(); dit.textContent = '';
    for (const k of Object.keys(reponses)) reponses[k] = null;
    questions.reset(); pret.hidden = true;
  }
  return { racine, peindre, bilan };
}
