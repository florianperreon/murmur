// Les contrôles avant lecture : obligatoire ici ? valable ? bonne adresse et bonne parcelle ?
// Règles relues le 28/11/2026 dans les pages citées (SOURCES). Ce qui manque au dossier ou au document
// vaut « non vérifié », jamais une supposition. Aucun DOM, aucun réseau.

import { sansAccents } from './documents-types.js';

const SP = 'https://www.service-public.gouv.fr/particuliers/vosdroits/';
const LOI = 'https://www.legifrance.gouv.fr/';
/** `le` : date de vérification affichée par la page officielle, quand elle en donne une. */
export const SOURCES = {
  erp: [{ t: 'service-public, F12239', u: `${SP}F12239`, le: '28/09/2026' }],
  plomb: [{ t: 'service-public, F1142', u: `${SP}F1142`, le: '17/08/2026' }, { t: 'Code de la santé publique, art. L1334-9', u: `${LOI}codes/article_lc/LEGIARTI000037671590` },
    { t: 'arrêté du 19/08/2011, classes 0 à 3', u: 'https://aida.ineris.fr/reglementation/arrete-190811-relatif-constat-risque-dexposition-plomb' }],
  elec: [{ t: 'service-public, F18692', u: `${SP}F18692`, le: '17/09/2026' }, { t: 'Code de la construction, art. D271-5', u: `${LOI}codes/article_lc/LEGIARTI000038967784` }],
  amiante: [{ t: 'service-public, F742', u: `${SP}F742`, le: '16/10/2026' },
    { t: 'arrêté du 12/12/2012 (liste B), art. 5', u: 'https://aida.ineris.fr/reglementation/arrete-121212-relatif-criteres-devaluation-letat-conservation-materiaux-produits-0' }],
  dpe: [{ t: 'service-public, F16096', u: `${SP}F16096` }, { t: 'Code de la construction, art. D126-19', u: `${LOI}codes/section_lc/LEGITEXT000006074096/LEGISCTA000043818573/` }],
  audit: [{ t: 'service-public, F37110', u: `${SP}F37110`, le: '14/09/2026' }],
  gaz: [{ t: 'service-public, F17337', u: `${SP}F17337`, le: '17/09/2026' }, { t: 'arrêté du 06/04/2007, annexe 1', u: `${LOI}loda/id/JORFTEXT000000461144` }],
  termites: [{ t: 'service-public, F3150', u: `${SP}F3150`, le: '26/02/2026' }, { t: 'Code de la construction, art. D271-5', u: `${LOI}codes/article_lc/LEGIARTI000038967784` }],
  assain: [{ t: 'service-public, F31685', u: `${SP}F31685`, le: '26/02/2025' }, { t: 'Code de la construction, art. L271-4', u: `${LOI}codes/id/LEGISCTA000006176358` }],
  bruit: [{ t: 'service-public, F35266', u: `${SP}F35266`, le: '20/08/2026' }],
  merule: [{ t: 'Code de la construction, art. L126-25', u: `${LOI}codes/section_lc/LEGITEXT000006074096/LEGISCTA000043967324/` }],
};
export const CONSULTE = '28/11/2026';

export const dateFr = (d) => d.toLocaleDateString('fr-FR');

// ---------- Ce que dit le dossier du rapport ----------

const IGNORES = /^(titre|id|niveau|niv|regarder|demander|questions?|effet|consequences?|sources?|liens?|url|u)$/i;
function phrases(objet, profondeur = 0) {
  if (typeof objet === 'string') return objet.length > 8 && objet.length < 600 ? [objet] : [];
  if (!objet || typeof objet !== 'object' || profondeur > 4) return [];
  return Object.entries(objet).filter(([k]) => Array.isArray(objet) || !IGNORES.test(k)).flatMap(([, v]) => phrases(v, profondeur + 1));
}
const RASSURANTE = /aucun|rien|pas de|n'est pas|non concern|non connu|hors (de )?(la |toute )?zone|faible|inconnu|n'a pas repondu|ne renseigne pas|ailleurs|dans la commune/;
/** Phrase des données publiques qui signale ce risque à l'adresse, ou null. */
export function fait(dossier, motif) {
  if (dossier?.echelle === 'commune') return null;
  return phrases(dossier?.chapitres ?? []).find((p) => motif.test(sansAccents(p)) && !RASSURANTE.test(sansAccents(p))) ?? null;
}
const annee = (d) => Number.isInteger(d?.annee) && d.annee > 1000 && d.annee < 2100 ? d.annee : null;
const lettre = (d) => /^[A-G]$/.test(d?.dpe?.etiquette ?? '') && d.dpe.certain !== false ? d.dpe.etiquette : null;

// ---------- 1. Obligatoire ici ? ----------

/** { oui: true | false | null, pourquoi }. null : le dossier ne permet pas de le dire. */
export function obligation(type, dossier, dpe, maintenant = new Date()) {
  const an = annee(dossier), quinze = maintenant.getFullYear() - 15;
  const nul = (pourquoi) => ({ oui: null, pourquoi });
  if (type === 'erp') {
    const vu = fait(dossier, /plan de prevention|\bppr[nmti]?\b|radon[^.]{0,60}(3|significatif)|sismicite[^.]{0,30}[2-5]|trait de cote|debroussaill/);
    return vu ? { oui: true, pourquoi: `Données publiques : « ${vu} »` }
      : nul('Obligatoire dans une zone à risques : plan de prévention, sismicité 2 à 5, radon 3, recul du trait de côte, débroussaillement.');
  }
  if (type === 'plomb') {
    if (!an || Math.abs(an - 1949) <= 1) return nul(`Obligatoire si le logement date d’avant le 1er janvier 1949${an ? ` (année connue : ${an}, à confirmer)` : ''}.`);
    return an < 1949 ? { oui: true, pourquoi: `Construit avant 1949 (${an}).` } : { oui: false, pourquoi: `Construit après 1949 (${an}).` };
  }
  if (type === 'amiante') {
    // Seule la date du permis compte : entre 1997 et 2000, l'année de construction ne suffit pas.
    if (!an || (an >= 1997 && an <= 2000)) return nul(`Obligatoire si le permis de construire date d’avant le 1er juillet 1997${an ? ` (construit en ${an}, date du permis inconnue)` : ''}.`);
    return an < 1997 ? { oui: true, pourquoi: `Permis de construire d’avant juillet 1997 (construit en ${an}).` } : { oui: false, pourquoi: `Construit après juillet 1997 (${an}).` };
  }
  if (type === 'elec' || type === 'gaz') {
    const quoi = type === 'elec' ? 'l’installation électrique' : 'une installation de gaz';
    if (an && an > quinze) return { oui: false, pourquoi: `Construit il y a moins de 15 ans (${an}).` };
    return nul(`Obligatoire si ${type === 'elec' ? `${quoi} a` : `le logement a ${quoi} de`} plus de 15 ans${an ? ` (construit en ${an})` : ''}.`);
  }
  if (type === 'dpe') {
    const s = Number(dossier?.dpe?.surface);
    if (dossier?.type === 'appartement') return { oui: true, pourquoi: 'Obligatoire pour un appartement, quelle que soit sa surface.' };
    if (dossier?.type === 'maison' && s >= 50) return { oui: true, pourquoi: `Maison de ${Math.round(s)} m².` };
    return nul('Obligatoire, sauf cas rares : bâtiment indépendant de moins de 50 m² de surface de plancher, monument historique.');
  }
  if (type === 'audit') {
    const l = dpe?.lettre ?? lettre(dossier), outreMer = /^97/.test(dossier?.codeCommune ?? '');
    if (dossier?.type === 'appartement') return nul('Pas demandé pour un lot de copropriété. Demandé si un seul propriétaire vend tout l’immeuble, classé E, F ou G.');
    if (!l) return nul(`Obligatoire pour une maison classée ${outreMer ? 'F ou G (outre-mer)' : 'E, F ou G'} au DPE.`);
    if (!(outreMer ? /[FG]/ : /[EFG]/).test(l)) return { oui: false, pourquoi: `DPE classé ${l}.` };
    return dossier?.type === 'maison' ? { oui: true, pourquoi: `Maison classée ${l} au DPE.` } : nul(`DPE classé ${l} : obligatoire si c’est une maison.`);
  }
  if (type === 'termites') return nul('Obligatoire si un arrêté du préfet classe le secteur en zone à termites. À vérifier en mairie.');
  if (type === 'assain') return nul('Obligatoire sans tout-à-l’égout. Avec, seulement là où un texte local l’impose : à vérifier en mairie.');
  if (type === 'bruit') return nul('Obligatoire dans une zone de bruit d’aéroport (A à D).');
  if (type === 'merule') return nul('Information obligatoire dans une zone à mérule fixée par le préfet.');
  return nul('');
}

// ---------- 2. Valable ? ----------

const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
const DATE = new RegExp(`(\\d{1,2})\\s*[/.-]\\s*(\\d{1,2})\\s*[/.-]\\s*(\\d{4})|(\\d{4})-(\\d{2})-(\\d{2})|(\\d{1,2})(?:er)?\\s+(${MOIS.join('|')})\\s+(\\d{4})`);
const ETIQUETTES = [
  /date (de |d')?(l')?(etablissement|elaboration|emission|redaction|edition)|date (du |de )?(rapport|diagnostic|constat|document)|(etabli|redige|edite|fait|delivre)[^.]{0,25} le\b/,
  /date (de |d'|du )?(la )?(visite|reperage|mission|controle|intervention|realisation)|(realise|effectue|visite)[^.]{0,25} le\b/,
];
const VALIDITE = /valable|validite|valide jusqu|expire|fin de/;

export function lireDate(texte) {
  const m = DATE.exec(sansAccents(texte));
  if (!m) return null;
  const [a, mo, j] = m[3] ? [+m[3], +m[2], +m[1]] : m[4] ? [+m[4], +m[5], +m[6]] : [+m[9], MOIS.indexOf(m[8]) + 1, +m[7]];
  const d = new Date(a, mo - 1, j);
  return d.getFullYear() === a && d.getMonth() === mo - 1 && d.getDate() === j && a > 1990 && a < 2100 ? d : null;
}

/** La date du document et sa ligne : celle d'établissement d'abord, celle de la visite sinon. */
export function dateDocument(lignes) {
  for (const motif of ETIQUETTES) for (let i = 0; i < lignes.length; i++) {
    const t = sansAccents(lignes[i].t), m = motif.exec(t);
    if (!m || VALIDITE.test(t)) continue;
    const apres = t.slice(m.index);
    const d = lireDate(apres.slice(0, m[0].length + 40));
    if (d) return { date: d, lignes: [lignes[i]] };
    const suite = lignes[i + 1];
    if (apres.length - m[0].length < 6 && suite && suite.p === lignes[i].p) {
      const d2 = lireDate(suite.t.slice(0, 30));
      if (d2) return { date: d2, lignes: [lignes[i], suite] };
    }
  }
  return null;
}

// Durée en mois à la signature. null : pas de limite, ou pas de durée dans les pages lues.
function duree(type, lu) {
  switch (type) {
    case 'erp': case 'termites': return { mois: 6, dit: '6 mois' };
    case 'elec': case 'gaz': return { mois: 36, dit: '3 ans' };
    case 'audit': return { mois: 60, dit: '5 ans' };
    case 'plomb': return lu.plombAuSeuil ? { mois: 12, dit: '1 an, car du plomb dépasse le seuil' } : null;
    case 'assain': return lu.collectif === true ? { mois: 120, dit: '10 ans (tout-à-l’égout)' } : lu.collectif === false ? { mois: 36, dit: '3 ans (assainissement autonome)' } : null;
    default: return null;
  }
}
const plusMois = (d, n) => { const f = new Date(d.getFullYear(), d.getMonth() + n, 1); f.setDate(Math.min(d.getDate(), new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate())); return f; };

// DPE : dix ans, sauf les anciens modèles (art. D126-19).
function finDpe(d) {
  if (d >= new Date(2013, 0, 1) && d < new Date(2018, 0, 1)) return new Date(2022, 11, 31);
  if (d >= new Date(2018, 0, 1) && d < new Date(2021, 6, 1)) return new Date(2024, 11, 31);
  return plusMois(d, 120);
}

/** { etat: 'ok' | 'perime' | 'nonverifie' | 'sanslimite', dit, lignes }. */
export function validite(type, lignes, lu, dpe, maintenant = new Date()) {
  const nv = (dit, l = []) => ({ etat: 'nonverifie', dit, lignes: l });
  if (type === 'dpe' && dpe?.date) {
    const fin = finDpe(dpe.date);
    return fin < maintenant ? { etat: 'perime', dit: `Établi le ${dateFr(dpe.date)} selon l’ADEME, plus valable depuis le ${dateFr(fin)}.`, lignes: [] }
      : { etat: 'ok', dit: `Valable jusqu’au ${dateFr(fin)} (ADEME).`, lignes: [] };
  }
  if (type === 'plomb' && lu.favorable) return { etat: 'sanslimite', dit: 'Sans limite de durée (plomb sous le seuil).', lignes: [] };
  if (type === 'amiante') return { etat: 'sanslimite', dit: 'Sans limite de durée. À refaire si des travaux ont eu lieu depuis.', lignes: [] };
  const regle = type === 'dpe' ? { dit: '10 ans' } : duree(type, lu);
  if (!regle) {
    if (type === 'plomb') return nv('1 an si du plomb dépasse le seuil, sinon sans limite.');
    if (type === 'assain') return nv('3 ans en autonome, 10 ans au tout-à-l’égout : type non reconnu.');
    return nv(type === 'bruit' || type === 'merule' ? 'Aucune durée trouvée dans les textes consultés.' : '');
  }
  const trouvee = dateDocument(lignes);
  if (!trouvee) return nv(`Date non trouvée. Il est valable ${regle.dit}.`);
  const { date, lignes: ext } = trouvee;
  if (date > maintenant) return { ...nv(`Date lue dans le futur (${dateFr(date)}) : à vérifier sur le document.`, ext), futur: true };
  const fin = type === 'dpe' ? finDpe(date) : plusMois(date, regle.mois);
  if (ext.some((l) => l.doute)) return nv(`Date lue sur un scan : ${dateFr(date)}. Valable ${regle.dit} : à vérifier sur le document.`, ext);
  return fin < maintenant ? { etat: 'perime', dit: `Daté du ${dateFr(date)}, plus valable depuis le ${dateFr(fin)} (${type === 'dpe' && date < new Date(2021, 6, 1) && date >= new Date(2013, 0, 1) ? 'ancien modèle de DPE' : `durée : ${regle.dit}`}).`, lignes: ext }
    : { etat: 'ok', dit: `Daté du ${dateFr(date)}, valable si vous signez avant le ${dateFr(fin)}.`, lignes: ext };
}

// ---------- 3. Bonne adresse, bonne parcelle ? ----------

const VOIES = 'rue|avenue|av|boulevard|bd|chemin|che|allee|impasse|imp|place|pl|route|rte|quai|square|sentier|passage|cours|residence|lotissement|lieu dit|hameau';
const VIDES = new Set([...VOIES.split('|'), 'lieu', 'dit', 'de', 'du', 'des', 'la', 'le', 'les', 'et', 'aux', 'au', 'en', 'sur', 'sous', 'bis', 'ter', 'saint', 'sainte']);
const mots = (s) => sansAccents(s).replace(/[^a-z0-9]+/g, ' ').trim();
// Une adresse du bien est annoncée comme telle ; celle du diagnostiqueur ou du vendeur ne compte pas.
const DU_BIEN = /adresse (du|de la|de l'|des) (bien|logement|maison|immeuble|batiment|lieu|local)|(bien|immeuble|batiment|logement) (concerne|objet|situe|expertise|vise|diagnostique)|localisation (du|de l'|de la)|designation (du|de l'|des) (bien|immeuble|batiment)|situation (du bien|de l'immeuble)|^adresse ?:|commune et adresse/;

/** { adresse: { etat, dit, lignes }, parcelle: { etat, dit, lignes } }, etat : 'ok' | 'differente' | 'nonverifie'. */
export function localisation(lignes, dossier) {
  return { adresse: adresseDu(lignes, dossier), parcelle: parcelleDu(lignes, dossier) };
}

function adresseDu(lignes, dossier) {
  const nv = (dit, l = []) => ({ etat: 'nonverifie', dit, lignes: l });
  const attendue = dossier?.adresse ?? (dossier?.echelle === 'adresse' ? dossier?.libelle : null);
  if (typeof attendue !== 'string' || !attendue.trim()) return nv('Adresse du bien inconnue.');
  const a = mots(attendue), numero = /^(\d{1,4})\b/.exec(a)?.[1] ?? null;
  const code = /\b(\d{5})\b/.exec(a)?.[1] ?? null;
  const rue = (code ? a.slice(0, a.indexOf(code)) : a).split(' ').filter((m) => m.length >= 3 && !/^\d+$/.test(m) && !VIDES.has(m));
  if (!numero || !rue.length) return nv('Adresse du bien trop imprécise pour comparer.');
  const commeElle = lignes.filter((l) => { const t = ` ${mots(l.t)} `; return rue.every((m) => t.includes(` ${m} `)); });
  const bonne = commeElle.find((l) => new RegExp(`\\b${numero}\\b( bis| ter| [a-d])?,?( [a-z']+)? `).test(mots(l.t)));
  if (bonne) return { etat: 'ok', dit: 'L’adresse correspond.', lignes: [bonne] };
  const doute = (l) => l.some((x) => x.doute);
  const annoncees = lignes.flatMap((l, i) => {
    const t = sansAccents(l.t);
    if (!DU_BIEN.test(t)) return [];
    return [[l], ...(lignes[i + 1]?.p === l.p ? [[l, lignes[i + 1]]] : [])];
  });
  const uneAdresse = new RegExp(`\\b\\d{1,4}( bis| ter)? (${VOIES})\\b|\\b(${VOIES}) [a-z]{3,}`);
  const autre = annoncees.find((ls) => uneAdresse.test(mots(ls.map((l) => l.t).join(' '))));
  if (autre) {
    const memeRue = rue.every((m) => ` ${mots(autre.map((l) => l.t).join(' '))} `.includes(` ${m} `));
    if (memeRue && new RegExp(`\\b${numero}\\b`).test(mots(autre.map((l) => l.t).join(' ')))) return { etat: 'ok', dit: 'L’adresse correspond.', lignes: autre };
    const dit = memeRue ? 'Même rue, mais autre numéro.' : 'Le document annonce une autre adresse.';
    return doute(autre) ? { ...nv(`${dit} Lue sur un scan : à vérifier sur le document.`, autre), autre: true } : { etat: 'differente', dit, lignes: autre };
  }
  if (commeElle.length) return nv('La rue est citée, pas le numéro : à vérifier sur le document.', [commeElle[0]]);
  return nv('Adresse du bien non trouvée dans le document.');
}

function parcelleDu(lignes, dossier) {
  const p = dossier?.parcelle, nv = (dit) => ({ etat: 'nonverifie', dit, lignes: [] });
  const section = sansAccents(p?.section).replace(/^0+/, '').toUpperCase(), numero = Number(p?.numero);
  if (!section || !Number.isInteger(numero) || numero <= 0) return nv('Parcelle du bien inconnue.');
  const lues = lignes.filter((l) => /cadastr|parcelle|section/.test(sansAccents(l.t))).flatMap((l) => {
    const t = sansAccents(l.t).toUpperCase();
    const paires = [...t.matchAll(/(?:SECTIONS?(?: CADASTRALES?)?|PARCELLES?(?: CADASTRALES?)?|CADASTRALES?|CADASTRE[ES]*)\s*[:.]?\s*(?:SECTIONS?\s*[:.]?\s*)?0*([A-Z]{1,2})\s*[,;-]?\s*(?:PARCELLES?)?\s*(?:N[°O]S?\.?|NUMEROS?)?\s*[:.]?\s*0*(\d{1,4})\b/g)];
    return paires.map((m) => ({ section: m[1], numero: Number(m[2]), l }));
  });
  if (!lues.length) return nv('Parcelle non trouvée dans le document.');
  const bonne = lues.find((x) => x.section === section && x.numero === numero);
  if (bonne) return { etat: 'ok', dit: `La parcelle ${section} ${numero} correspond.`, lignes: [bonne.l] };
  if (lues[0].l.doute) return { etat: 'nonverifie', dit: 'Parcelle lue sur un scan : à vérifier sur le document.', lignes: [lues[0].l] };
  return { etat: 'differente', dit: `Le document cite la parcelle ${lues[0].section} ${lues[0].numero}, pas ${section} ${numero}.`, lignes: [lues[0].l] };
}
