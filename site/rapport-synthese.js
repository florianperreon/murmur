// Le haut du rapport : pastilles du bien et synthèse des chapitres. Aucun DOM, aucun appel.
// La synthèse compte les niveaux déjà affichés, rien de plus : ni note, ni prix, ni conseil d'acheter.
import { NIVEAUX, aRegarder, identifier } from './rapport-chapitres.js';

const enListe = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} et ${l.at(-1)}`);
const minuscule = (t) => t.charAt(0).toLowerCase() + t.slice(1);
const compte = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;
const NOMS = 3; // chapitres cités au plus par niveau : tous sont dans la liste, juste dessous
const enumerer = (l) => enListe([...l.slice(0, NOMS).map((c) => minuscule(c.titre)), ...(l.length > NOMS ? [compte(l.length - NOMS, 'autre', 'autres')] : [])]);

/**
 * Ce qu'on sait du bien : { liste: [{ sorte, texte }], note }. Une donnée absente n'a pas de pastille ;
 * la note dit d'où viennent les autres.
 */
export function pastilles(ctx, resultats) {
  const { annee, anneeBase, anneeDpe, periodeTexte, type, dernier, certain, bat, publies } = identifier(ctx, resultats);
  const liste = [], sources = new Set(), BDNB = 'la base des bâtiments', DPE = 'le DPE publié';
  const ajouter = (sorte, texte, ...d) => { liste.push({ sorte, texte }); d.forEach((x) => sources.add(x)); };

  if (type) {
    const d = ctx.type ? 'l’annonce' : bat?.logements === 1 || !dernier?.type ? BDNB : DPE;
    ajouter('type', { maison: 'Maison', appartement: 'Appartement' }[type], d);
  }
  if (anneeBase && anneeDpe && Math.abs(anneeBase - anneeDpe) > 5) ajouter('annee', `Construit en ${Math.min(anneeBase, anneeDpe)} ou ${Math.max(anneeBase, anneeDpe)}, selon la source`, BDNB, DPE);
  else if (annee) ajouter('annee', `Construit en ${annee}`, ...(anneeBase ? [BDNB] : []), ...(anneeDpe ? [DPE] : []));
  else if (periodeTexte) ajouter('annee', `Construit ${/^\d/.test(periodeTexte) ? `entre ${periodeTexte.replace('-', ' et ')}` : periodeTexte}`, DPE);
  // Surface et étiquette du logement : seulement si le DPE est bien le sien.
  const leSien = certain && ctx.type !== 'appartement';
  if (leSien && dernier?.surface) ajouter('surface', `${Math.round(dernier.surface)} m²`, DPE);
  if (dernier) {
    const e = publies.etiquettes, perime = dernier.fin && new Date(`${dernier.fin}T23:59:59`) < new Date();
    ajouter('dpe', leSien ? `DPE ${dernier.etiquette}${perime ? ', périmé' : ''}` : `DPE à cette adresse : ${e.length > 1 ? `de ${e[0]} à ${e.at(-1)}` : e[0]}`, DPE);
  } else if (bat?.dpe?.etiquette) ajouter('dpe', `DPE ${bat.dpe.etiquette}, représentatif du bâtiment`, BDNB);

  return { liste, note: liste.length ? `D’après ${enListe([...sources])}, à vérifier dans les documents du vendeur.` : '' };
}

// De gauche à droite sur la jauge.
const ORDRE = ['sans', 'indispo', 'document', 'vigilance', 'alerte'];
const MOTS = { sans: ['sans vigilance', 'sans vigilance'], indispo: ['sans donnée', 'sans donnée'], document: ['document à demander', 'documents à demander'], vigilance: ['point de vigilance', 'points de vigilance'], alerte: ['alerte', 'alertes'] };

/**
 * { nombre, total, parts: [{ niveau, nombre, texte }], bilan, fort, phrase }. « Points à regarder » : les chapitres en
 * alerte ou en point de vigilance. `fort` est le début de la phrase à mettre en valeur. `nommes` : en aperçu, les seules
 * clés de chapitres que la phrase peut nommer ; un niveau dont un chapitre n'y est pas est seulement compté.
 */
export function synthese(liste, nommes = null) {
  const noms = (l, avant, apres = '') => (!nommes || l.every((c) => nommes.includes(c.cle)) ? `${avant}${enumerer(l)}${apres}` : '');
  const de = (niveau) => liste.filter((c) => c.niveau === niveau);
  const alertes = de('alerte'), vigilances = de('vigilance'), documents = de('document'), muets = de('indispo');
  const nombre = aRegarder(liste), total = liste.length;
  let fort, suite;
  if (alertes.length) {
    fort = compte(alertes.length, 'alerte', 'alertes');
    suite = `${noms(alertes, ' (', ')')}${vigilances.length ? ` et ${compte(vigilances.length, 'point', 'points')} de vigilance` : ''}, à vérifier pendant la visite et avec le vendeur.`;
  } else if (vigilances.length) {
    fort = `${compte(vigilances.length, 'point', 'points')} de vigilance`;
    suite = ` à vérifier pendant la visite${noms(vigilances, ' : ')}. Aucune alerte dans les données lues.`;
  } else {
    fort = muets.length ? 'On ne peut pas conclure' : 'Aucun point signalé';
    suite = muets.length ? ' : aucun point signalé, mais des données manquent.' : ' par ces sources. Cela n’exclut pas un défaut.';
  }
  if (documents.length) suite += ` ${compte(documents.length, 'document', 'documents')} à demander au vendeur${noms(documents, ' : ')}.`;
  if (muets.length) suite += ` ${compte(muets.length, 'chapitre', 'chapitres')} sans donnée disponible${noms(muets, ' : ')}.`;
  return {
    nombre, total, fort, phrase: suite,
    bilan: nombre ? ` point${nombre > 1 ? 's' : ''} à regarder de près, sur ${total} chapitres.`
      : muets.length ? `${compte(muets.length, 'chapitre', 'chapitres')} sur ${total} sans donnée disponible : on ne peut pas conclure.` : `Aucun point signalé par ces sources, sur ${total} chapitres.`,
    parts: ORDRE.map((niveau) => ({ niveau, nombre: de(niveau).length })).filter((p) => p.nombre)
      .map((p) => ({ ...p, texte: MOTS[p.niveau][p.nombre > 1 ? 1 : 0] })),
  };
}

/** Une ligne sous le titre d'un chapitre : son premier constat, jamais plus que ce que disent les sources. */
export function resumer(c, max = 160) {
  if (c.niveau === 'sans') return 'Rien de signalé par ces sources.';
  const t = c.constat[0] ?? NIVEAUX[c.niveau];
  return t.length > max ? `${t.slice(0, max - 1).replace(/\s+\S*$/, '')}…` : t;
}

// Un intitulé de zone coupé à la lecture de la source est retiré plutôt que montré à moitié.
const entier = (t) => (/…\.?$/.test(t) && t.includes(' : ') ? `${t.slice(0, t.indexOf(' : '))}.` : t);

const THEMES = [
  ['Sol et eau', ['sol']], ['Structure', ['murs', 'toiture', 'fenetres']], ['Énergie', ['energie', 'chauffage']],
  ['Air et santé', ['aeration', 'plomb-amiante']], ['Installations', ['electricite', 'eaux-usees']], ['Urbanisme', ['commune']],
];
/**
 * Le rapport par thème, du plus grave au moins grave : [{ titre, icone, chapitre, texte }]. `chapitre` : le plus grave du thème,
 * dont la tuile prend le niveau, le premier constat et l'impact, entiers. `icone` ne dit pas lequel c'est. `liste` : les chapitres, déjà triés.
 */
export function themes(liste) {
  return THEMES.map(([titre, cles]) => ({ titre, icone: cles[0], chapitre: liste.find((c) => cles.includes(c.cle)) }))
    .filter((t) => t.chapitre).sort((a, b) => liste.indexOf(a.chapitre) - liste.indexOf(b.chapitre))
    .map((t) => ({ ...t, texte: entier(resumer(t.chapitre, Infinity)) }));
}
