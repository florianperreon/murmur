// Reconnaît un compromis ou une promesse de vente dans un PDF lu, et le découpe en phrases qui gardent leur article
// et leur page. Aucun DOM, aucun réseau, rien de gardé.

import { TYPES, pieces, sansAccents } from './documents-types.js';

// ---------- Reconnaître ----------

const TITRE = /^[^a-z0-9]*(?:projet (?:de |d')?|avant[- ]contrat\s*[:,-]?\s*|acte (?:sous (?:seing|signature) privee?s?|notarie|authentique)[^a-z]*(?:contenant |de )?|contenant\s*:?\s*)*(?:compromis(?: synallagmatique)?(?: de vente| d'achat)|promesse (?:(?:unilaterale|synallagmatique|reciproque)s? )*(?:de |d')(?:vente|achat))\b/;
const PAS_TITRE = /annex|lors d|avant (la|le) |prealable|modele|notice|guide|resiliation|refus|qu'est-ce|comprendre|\?|\.{4,}|…{2,}/;
const PARTIES = [/\b(vendeur|promettant)/, /\b(acquereur|acheteur|beneficiaire)/, /\bprix\b/, /condition(s)? suspensive/, /\bnotaire|acte authentique/, /s'(engage|oblige)|promet(tent)? de vendre|vend(ent)? (a|au|sous)/];
const ACTE = [/ci-apres (denomm|designe|appele)/, /demeurant|domicilie/, /cadastr/, /ne\(?e?\)? (le|a) /, /il a ete (convenu|arrete|expose)/, /fait (a|en) [^.]{2,60}(le|exemplaires?)/, /aux presentes|les presentes|des presentes/, /\barticle (1|premier|i)\b/];

const normale = (l) => sansAccents(l.t);
const corps = (pages) => pages.flatMap((p) => p.lignes).map(normale).join(' ');

/** Rang de la ligne de titre d'un contrat dans le haut de la page, ou -1. Le titre peut être coupé en deux lignes. */
function titreContrat(page) {
  const haut = page.lignes.slice(0, 16).map(normale);
  return haut.findIndex((t, i) => {
    if (t.length > 110 || PAS_TITRE.test(t)) return false;
    return TITRE.test(t) || (haut[i + 1]?.length < 40 && t.length < 60 && !TITRE.test(haut[i + 1]) && TITRE.test(`${t} ${haut[i + 1]}`));
  });
}

// Une annexe : titre d'un diagnostic en tête de page, mots de diagnostiqueur, et pas une page de contrat.
function debutAnnexe(page) {
  const titre = page.lignes.slice(0, 6).some((l) => { const t = normale(l); return l.t.length <= 110 && TYPES.some((x) => x.cle !== 'contrat' && x.motif.test(t) && t.search(x.motif) < 25); });
  if (!titre) return false;
  const t = corps([page]);
  return /diagnostiqueur|operateur|date (de la |du |de )(visite|rapport|reperage|diagnostic)|n° (de )?dossier|numero de dossier|ademe|arrete prefectoral|commanditaire|donneur d'ordre|rapport n/.test(t)
    && !/l'acquereur|le beneficiaire|le promettant|le vendeur declare|(ci-|demeure[a-z]* )annexe/.test(t);
}

/** Numéros des pages d'un contrat. Un simple titre, ou un document qui en parle, ne suffit pas. */
export function pagesContrat(lecture) {
  const { pages } = lecture, vues = new Set();
  for (let i = 0; i < pages.length; i++) {
    if (titreContrat(pages[i]) < 0) continue;
    let fin = i + 1;
    while (fin < pages.length && !debutAnnexe(pages[fin])) fin++;
    const t = corps(pages.slice(i, fin)), compte = (l) => l.filter((m) => m.test(t)).length;
    if (compte(PARTIES) < 4 || compte(ACTE) < 2) continue;
    for (let k = i; k < fin; k++) vues.add(pages[k].n);
    i = fin - 1;
  }
  return vues;
}

/** Comme pieces(), avec le contrat à part : ses pages ne servent pas à chercher des diagnostics. */
export function reconnaitre(lecture, force = null) {
  if (force) return pieces(lecture, force);
  const n = pagesContrat(lecture);
  const autres = pieces({ ...lecture, pages: lecture.pages.filter((p) => !n.has(p.n)) }).filter((p) => p.type !== 'contrat');
  return n.size ? [...pieces({ ...lecture, pages: lecture.pages.filter((p) => n.has(p.n)) }, 'contrat'), ...autres] : autres;
}

// ---------- Découper ----------

const PLEINE = '☒☑✓✔✗✘■', VIDE = '☐□▢';
const ARTICLE = /^(?:article|art\.?)\s+(\d{1,2}(?:[.-]\d{1,2})*|[ivxlc]{1,6}|premier|1er|unique)\b(?!\s*(?:et suivants|,? ?(?:du|de la|des|de l'|al\.|alinea) ))/;
const NUMERO = /^(\d{1,2}(?:\.\d{1,2})*|[ivx]{1,5})\s*[.)°:/-]{1,2}\s+[a-z]/;
const EN_TETE = /^(page )?\d+\s*(\/|sur)\s*\d+$|^page \d+$|^-?\s*\d{1,3}\s*-?$|^(paraphes?|initiales)\b/;

// Deux colonnes : des lignes partent du milieu, les autres s'y arrêtent. On lit la gauche, puis la droite, entre deux
// lignes pleine largeur. Sans place connue (scan), les lignes restent dans l'ordre reçu.
function colonnes(lignes) {
  const moities = lignes.map((l) => {
    if (!l.largeur) return null;
    const m = l.largeur / 2, coupe = l.t.lastIndexOf('   ');
    if (l.x >= m * 0.94) return 'd';
    if (l.fin <= m * 1.06) return 'g';
    return coupe > 0 && l.x < m * 0.8 ? 'gd' : 'p';
  });
  const n = (k) => moities.filter((x) => x === k).length;
  if (n('d') + n('gd') < 8 || n('g') + n('gd') < 8 || n('p') > lignes.length * 0.3) return null;
  const ordre = []; let g = [], d = [];
  const verser = () => { ordre.push(...g, ...d); g = []; d = []; };
  lignes.forEach((l, i) => {
    const k = moities[i], coupe = l.t.lastIndexOf('   ');
    if (k === 'p' || k === null) { verser(); ordre.push(l); } else if (k === 'gd') { g.push({ ...l, t: l.t.slice(0, coupe).trim() }); d.push({ ...l, t: l.t.slice(coupe).trim() }); } else (k === 'g' ? g : d).push(l);
  });
  verser();
  return ordre;
}

/** Lignes utiles : sans haut ni bas de page répété, sommaire, ni case laissée vide. */
function utiles(pages) {
  const vues = new Map(), cle = (t) => t.replace(/\d+/g, '#');
  for (const p of pages) for (const t of new Set(p.lignes.map((l) => cle(normale(l))))) vues.set(t, (vues.get(t) ?? 0) + 1);
  const repete = (t) => t.length < 120 && !ARTICLE.test(t) && !NUMERO.test(t) && vues.get(cle(t)) >= Math.max(3, pages.length * 0.5) && !/[☐☒€%]/.test(t);
  let deux = false;
  const lignes = pages.flatMap((p) => {
    const bord = (i) => i < 4 || i >= p.lignes.length - 5;
    const l = [];
    let trou = false;
    p.lignes.forEach((x, i) => {
      const t = normale(x);
      if (EN_TETE.test(t) || (bord(i) && repete(t)) || /\.{5,}\s*\d*$|…{2,}\s*\d*$/.test(t)) { trou = l.length > 0; return; }
      // Une ligne retirée au milieu d'une page coupe la phrase : on ne colle jamais deux morceaux éloignés.
      l.push(trou ? { ...x, coupe: true } : x); trou = false;
    });
    const c = colonnes(l);
    deux ||= !!c;
    return (c ?? l).map((x) => ({ t: x.t.replace(/ {2,}/g, ' '), p: p.n, doute: !!x.doute || !!c, coupe: !!x.coupe }));
  });
  return { lignes, deux };
}

// « ☐ sans prêt ☒ avec prêt » : seuls les morceaux cochés restent. Une case au milieu d'une phrase laisse un doute.
function cases(ligne) {
  if (!new RegExp(`[${PLEINE}${VIDE}]|\\[ ?x? ?\\]`, 'i').test(ligne.t)) return [ligne];
  const morceaux = ligne.t.split(new RegExp(`(?=[${PLEINE}${VIDE}]|\\[ ?x? ?\\])`, 'i')).filter((m) => m.trim());
  const commence = new RegExp(`^([${PLEINE}${VIDE}]|\\[ ?x? ?\\])`, 'i');
  if (!morceaux.every((m) => commence.test(m) && m.replace(commence, '').trim().length > 2)) return [{ ...ligne, flou: true }];
  return morceaux.map((m) => ({ ...ligne, t: m.trim(), cochee: new RegExp(`^([${PLEINE}]|\\[ ?x ?\\])`, 'i').test(m), case: true }));
}

/**
 * Découpe une pièce : { phrases: [{ t, n, art, doute, flou, pos }], titre, deux }, deux si une page est en colonnes.
 * t : le texte exact, lignes jointes par une espace, titre et texte par un retour ; n : sans accents ; pos : [[début, page]].
 */
export function decouper(piece) {
  const { lignes, deux } = utiles(piece.pages);
  const phrases = [];
  // Un document tout en majuscules n'a pas de titres reconnaissables à leurs majuscules.
  const crie = lignes.filter((l) => l.t === l.t.toUpperCase()).length > lignes.length * 0.4;
  let art = null, buf = null, exclue = 0; // lignes encore à sauter après une case vide
  const fermer = () => {
    if (!buf) return;
    const { t, pos } = buf;
    // Fin de phrase : un point ou un point-virgule, puis une majuscule. « M. Durand », « art. L. 271-1 » ne coupent pas.
    const bornes = [0, ...[...t.matchAll(/(?<![\s(](?:M|MM|Mme|Me|Mlle|art|n°|L|R|D|St|Ste|al|p|[A-Z]))[.;]\s+(?=[A-ZÉÈÀÊÔÎÇ«"-])/g)].map((m) => m.index + m[0].length), t.length];
    for (let i = 0; i + 1 < bornes.length; i++) {
      const brut = t.slice(bornes[i], bornes[i + 1]), texte = brut.trim();
      if (texte.length < 6) continue;
      const base = bornes[i] + brut.indexOf(texte);
      const avant = pos.filter(([d]) => d <= base).at(-1);
      const n = sansAccents(texte);
      // c : la phrase sans son titre, pour savoir si elle commence par « si », « en cas »…
      phrases.push({ t: texte, n, c: n.slice(n.lastIndexOf('\n') + 1).replace(ARTICLE, '').replace(/^[^a-z]+/, ''), art, doute: buf.doute, flou: buf.flou || /rayer (la|les) mention/.test(sansAccents(texte)),
        pos: [[0, avant[1]], ...pos.filter(([d]) => d > base && d < base + texte.length).map(([d, p]) => [d - base, p])] });
    }
    buf = null;
  };
  for (const brute of lignes) for (const l of cases(brute)) {
    const t = sansAccents(l.t);
    if (l.case) { fermer(); exclue = l.cochee || /[.;]$/.test(l.t) ? 0 : 2; if (!l.cochee) continue; }
    const a = ARTICLE.exec(t), num = !a && l.t.length < 90 && !/[.;,]$/.test(l.t) && NUMERO.test(t) ? NUMERO.exec(t) : null;
    const majuscules = !crie && !a && !num && l.t.length >= 5 && l.t.length <= 90 && /[A-Z]{4}/.test(l.t) && l.t === l.t.toUpperCase() && !/\d{3}|[€%:]|[.;,]$/.test(l.t);
    const gras = !a && !num && !majuscules && l.t.length <= 60 && /^[A-ZÉ][^.;:,€%\d]*$/.test(l.t) && /^(condition|prix|retractation|depot|sequestre|clause|servitude|propriete|jouissance|occupation|situation locative|urbanisme|preemption|copropriete|frais|negociation|diagnostic|garantie|realisation|reiteration|faculte|financement|pret|designation)/.test(t) && (!buf || /[.;:!?]$/.test(buf.t));
    // Un titre sur deux lignes garde son article.
    const suite = majuscules && buf?.titre && buf.t.length < 90;
    if ((a || num || majuscules || gras) && !suite) {
      fermer(); exclue = 0;
      art = TITRE.test(t) ? null : a ? `article ${l.t.slice(0, a[0].length).split(/\s+/).pop()}` : num ? `point ${num[1].toUpperCase()}` : `« ${l.t.charAt(0)}${l.t.slice(1).toLowerCase()} »`;
    }
    if (exclue && !l.case) { exclue = /[.;]$/.test(l.t) ? 0 : exclue - 1; continue; }
    if (buf && (l.coupe || /^[-•–*]\s/.test(l.t) || buf.t.length > 1200)) fermer();
    buf ??= { t: '', pos: [], doute: false, flou: false };
    const titre = !!(a || num || majuscules || gras) && l.t.length < 90 && !/[.;:,]$/.test(l.t);
    const debut = buf.t ? buf.t.length + 1 : 0;
    if (buf.pos.at(-1)?.[1] !== l.p) buf.pos.push([debut, l.p]);
    buf.t += (buf.t ? (buf.titre ? '\n' : ' ') : '') + l.t;
    buf.titre = titre;
    buf.doute ||= l.doute; buf.flou ||= !!l.flou;
    if (/[.;:!?]$/.test(l.t)) fermer();
  }
  fermer();
  const iTitre = piece.pages.map((p) => [p, titreContrat(p)]).find(([, i]) => i >= 0);
  const titre = iTitre ? iTitre[0].lignes.slice(iTitre[1], iTitre[1] + (TITRE.test(normale(iTitre[0].lignes[iTitre[1]])) ? 1 : 2)).map((l) => ({ t: l.t, p: iTitre[0].n, doute: !!l.doute })) : null;
  return { phrases, titre, deux };
}

/** L'extrait exact à montrer, autour de ce que `motif` a trouvé, ou de la place `motif` si c'est un nombre. d, f : ses bornes. */
export function extrait(x, motif = null, max = 420) {
  let d = 0, f = x.t.length;
  if (f > max) {
    const i = typeof motif === 'number' ? motif : Math.max(0, motif ? x.n.search(motif) : 0);
    d = Math.max(0, Math.min(i - 120, f - max)); f = d + max;
    if (d) d = x.t.indexOf(' ', d) + 1;
    if (f < x.t.length) f = x.t.lastIndexOf(' ', f);
  }
  const pages = [x.pos.filter(([a]) => a <= d).at(-1)?.[1] ?? x.pos[0][1], x.pos.filter(([a]) => a < f).at(-1)[1]];
  return { t: `${d ? '[…] ' : ''}${x.t.slice(d, f)}${f < x.t.length ? ' […]' : ''}`, p: pages[0], p2: pages[1] === pages[0] ? null : pages[1], art: x.art, doute: x.doute, d, f };
}

// ---------- Montants, taux, durées, dates ----------

/** [{ v, i }] : sommes en chiffres suivies de € ou euros. « lot n° 5 250 000 € » est ambigu : écarté. */
export function montants(n) {
  return [...n.matchAll(/(?<![\d.,])(\d{1,3}(?:[ .]\d{3})+|\d{1,9})(?:[.,](\d{1,2}))?\s*(?:€|euros?\b|eur\b)/g)]
    .filter((m) => !/(?:n°|numero|lots?|article|art\.)\s*$/.test(n.slice(Math.max(0, m.index - 12), m.index)))
    .map((m) => ({ v: Number(`${m[1].replace(/[ .]/g, '')}.${m[2] ?? 0}`), i: m.index }));
}
/** [{ v, i }] : pourcentages. */
export const taux = (n) => [...n.matchAll(/(?<![\d.,])(\d{1,2}(?:[.,]\d{1,3})?)\s*(?:%|pour[ -]cent)/g)].map((m) => ({ v: parseFloat(m[1].replace(',', '.')), i: m.index }));

const UNITES = ['zero', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix sept', 'dix huit', 'dix neuf'];
const NOMBRES = new Map(UNITES.map((m, i) => [m, i]));
for (const [d, base] of [['vingt', 20], ['trente', 30], ['quarante', 40], ['cinquante', 50], ['soixante', 60]]) {
  NOMBRES.set(d, base);
  for (let u = 1; u < (base === 60 ? 20 : 10); u++) NOMBRES.set(`${d} ${u === 1 || u === 11 ? 'et ' : ''}${UNITES[u]}`, base + u);
}
for (let u = 0; u < 20; u++) NOMBRES.set(u ? `quatre vingt ${UNITES[u]}` : 'quatre vingt', 80 + u);
const EN_MOTS = [...NOMBRES.keys()].filter((m) => m !== 'zero').sort((a, b) => b.length - a.length).join('|');
const valeur = (s) => (/^\d+$/.test(s) ? Number(s) : s === '1er' || s === 'premier' ? 1 : NOMBRES.get(s) ?? null);

/** Durées en jours ou en mois : [{ v, unite: 'jour' | 'mois', i }]. */
export function durees(n) {
  const t = n.replace(/-/g, ' ');
  return [...t.matchAll(new RegExp(`\\b(\\d{1,3}|${EN_MOTS})\\s*(?:\\(\\s*(\\d{1,3})\\s*\\)\\s*)?(jour|mois)`, 'g'))]
    .map((m) => ({ v: valeur(m[2] ?? m[1]), unite: m[3], i: m.index }));
}

const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
/** Dates écrites en chiffres ou en lettres : [{ d, i }]. Une année à deux chiffres est ambiguë : écartée. */
export function dates(n) {
  const faite = (a, m, j, i) => { const d = new Date(a, m - 1, j); return a > 1990 && a < 2100 && d.getMonth() === m - 1 && d.getDate() === j ? [{ d, i }] : []; };
  const t = n.replace(/-/g, ' ');
  return [...[...n.matchAll(/(?<!\d)(\d{1,2})\s?[/.-]\s?(\d{1,2})\s?[/.-]\s?(\d{4})(?!\d)/g)].flatMap((m) => faite(+m[3], +m[2], +m[1], m.index)),
    ...[...t.matchAll(new RegExp(`\\b(\\d{1,2}|1er|premier|${EN_MOTS})\\s+(${MOIS.join('|')})\\s+(?:(\\d{4})|deux mille(?: (${EN_MOTS}))?)\\b`, 'g'))]
      .flatMap((m) => faite(m[3] ? +m[3] : 2000 + (m[4] ? NOMBRES.get(m[4]) : 0), MOIS.indexOf(m[2]) + 1, valeur(m[1]), m.index))].sort((a, b) => a.i - b.i);
}
