// Retrouve des adresses probables dans les DPE publics (ADEME, logements existants depuis juillet 2021).
// Ne partent que le code de la commune, le type, une plage de surface et les deux classes. Aucun DOM.
// Vérifié le 29/11/2026 : filtres _eq, _gte, _lte, CORS « * », sans clé. Licence Ouverte 2.0 : source citée à l'écran.
import { lire, suggerer } from './contexte.js';
import { simple } from './annonce-lecture.js';

const BASE = 'https://data.ademe.fr/data-fair/api/v1/datasets/dpe03existant/lines';
// Ni numéro de DPE, ni nom de résidence, ni complément d'adresse : on ne cherche pas qui habite là.
const CHAMPS = 'adresse_ban,identifiant_ban,code_insee_ban,surface_habitable_logement,annee_construction,numero_etage_appartement,date_etablissement_dpe,etiquette_dpe,etiquette_ges,conso_5_usages_par_m2_ep,emission_ges_5_usages_par_m2';
const LIMITE = 1000;  // logements comparés au plus
const DELAI = 20000;
export const AUTOUR = 5; // m² de part et d'autre de la surface annoncée
const MONTRES = 5;
const SANS_PREUVE = 20; // au-delà, sans consommation ni rue en commun, rien n'est « probable »

// --- Commune ---
const nomSimple = (t) => simple(t).replace(/\bst\b/g, 'saint').replace(/\bste\b/g, 'sainte');
// Les DPE sont rangés par arrondissement, que le service d'adresses ne donne pas toujours.
function codeInsee(code, cp) {
  if (code === '75056') return /^75[01](0[1-9]|1\d|20)$/.test(cp ?? '') ? `751${cp.slice(3)}` : null;
  if (code === '69123') return /^6900[1-9]$/.test(cp ?? '') ? `6938${cp.slice(4)}` : null;
  if (code === '13055') return /^130(0[1-9]|1[0-6])$/.test(cp ?? '') ? `132${cp.slice(3)}` : null;
  return code;
}

/** { commune } trouvée avec certitude, { choix } si plusieurs portent ce nom, ou { raison }. */
export async function trouverCommune(texte, signal) {
  const cp = texte.match(/(?<!\d)\d{5}(?!\d)/)?.[0] ?? null;
  const departement = texte.match(/\((\d{2}|2[ab])\)/i)?.[1].toUpperCase() ?? null;
  const nom = nomSimple(texte.replace(/\d{5}|\((\d{2}|2[ab])\)/gi, ' '));
  const trouves = (await suggerer(texte.replace(/[()]/g, ' '), signal, { communes: true }))
    .filter((a) => a.echelle === 'commune' && a.code);
  const memeNom = (a) => !nom || [a.commune, a.libelle.replace(/ \(\d{5}\)$/, '')].some((n) => nomSimple(n) === nom);
  let l = trouves.filter(memeNom);
  if (cp) {
    const memeCp = l.filter((a) => a.cp === cp);
    // Une commune a parfois plusieurs codes postaux : le service n'en rend qu'un.
    l = memeCp.length ? memeCp : l.filter((a) => a.code.replace(/^2[AB]/, '20').slice(0, 2) === cp.slice(0, 2));
    if (!l.length && trouves.length) return { raison: 'incoherent' };
  } else if (departement) l = l.filter((a) => a.code.startsWith(departement));
  l = l.map((a) => ({ ...a, insee: codeInsee(a.code, cp) }));
  const surs = l.filter((a) => a.insee).filter((a, i, tous) => tous.findIndex((x) => x.insee === a.insee) === i);
  if (surs.length === 1) return { commune: surs[0] };
  if (surs.length) return { choix: surs };
  return { raison: l.length ? 'arrondissement' : 'inconnue' };
}

// --- ADEME ---
const nombre = (v, min, max) => (typeof v === 'number' && v >= min && v <= max ? v : null);
const lettre = (v) => (/^[A-G]$/.test(v) ? v : null);

async function demander(criteres, insee, { autour, ges }, signal) {
  const p = new URLSearchParams({ size: LIMITE, select: CHAMPS, code_insee_ban_eq: insee });
  if (criteres.type) p.set('type_batiment_eq', criteres.type);
  p.set('surface_habitable_logement_gte', Math.max(0, criteres.surface - autour));
  p.set('surface_habitable_logement_lte', criteres.surface + autour);
  if (criteres.dpe) p.set('etiquette_dpe_eq', criteres.dpe);
  if (criteres.ges && ges) p.set('etiquette_ges_eq', criteres.ges);
  const r = await lire(`${BASE}?${p}`, signal, DELAI);
  if (!Array.isArray(r?.results) || !Number.isFinite(r.total)) throw new Error('Réponse inattendue');
  return r;
}

/** Les DPE compatibles : { total, lignes }. `lignes` vide et `total` grand : trop pour les comparer. */
export async function chercher(criteres, insee, signal) {
  let r = await demander(criteres, insee, { autour: AUTOUR, ges: true }, signal);
  if (r.total > LIMITE) r = await demander(criteres, insee, { autour: 1, ges: true }, signal);
  // Le GES annoncé est parfois faux ou mal lu ; la différence sera montrée.
  if (!r.total && criteres.ges) r = await demander(criteres, insee, { autour: AUTOUR, ges: false }, signal);
  if (r.total > LIMITE) return { total: r.total, lignes: [] };
  return {
    total: r.total,
    lignes: r.results.flatMap((x) => {
      const adresse = typeof x?.adresse_ban === 'string' ? x.adresse_ban.replace(/\s+/g, ' ').trim().slice(0, 200) : '';
      if (adresse.length < 5 || x.code_insee_ban !== insee) return [];
      const date = /^\d{4}-\d{2}-\d{2}/.exec(x.date_etablissement_dpe ?? '')?.[0] ?? null;
      return [{
        adresse, date,
        id: /^[0-9A-Za-z_]{1,40}$/.test(x.identifiant_ban ?? '') ? x.identifiant_ban : null,
        surface: nombre(x.surface_habitable_logement, 1, 5000),
        annee: nombre(x.annee_construction, 1000, 2100),
        etage: nombre(x.numero_etage_appartement, 1, 60), // 0 : presque toujours « non renseigné »
        dpe: lettre(x.etiquette_dpe), ges: lettre(x.etiquette_ges),
        conso: nombre(x.conso_5_usages_par_m2_ep, 0, 5000), kgco2: nombre(x.emission_ges_5_usages_par_m2, 0, 5000),
      }];
    }),
  };
}

// --- Comparaison, dans le navigateur ---
const ecrire = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const COMPARAISONS = [
  // nom, unité, écart accepté, poids ; l'étage, trop souvent absent des DPE, ne peut qu'écarter
  ['surface', 'surface', ' m²', 1, 1], ['dpe', 'DPE', '', 0, 1], ['ges', 'GES', '', 0, 1], ['annee', 'année', '', 2, 1],
  ['etage', 'étage', '', 0, 0], ['conso', 'consommation', ' kWh/m²', 1, 2], ['kgco2', 'émissions', ' kg CO₂/m²', 1, 1],
];

const VOIES = /^(?:rue|avenue|boulevard|chemin|impasse|allee|place|route|residence|square|quai|cours|sentier|passage|lotissement|hameau|lieu dit|clos|mail|venelle|ruelle|villa|cite|esplanade|promenade|faubourg|rond point|voie|montee|cote|traverse)\b/;

function comparer(ligne, criteres, mots) {
  const correspond = [], differe = [], inconnu = [];
  let points = 0, precis = 0, preuve = false;
  for (const [cle, nom, unite, ecart, poids] of COMPARAISONS) {
    const annonce = criteres[cle], lu = ligne[cle];
    if (annonce === null || annonce === undefined || annonce === '') continue;
    const dit = (v) => (typeof v === 'number' && cle !== 'annee' ? ecrire(v) : String(v)) + unite;
    if (lu === null || (cle === 'etage' && !annonce)) { inconnu.push(nom); continue; }
    if (ecart ? Math.abs(lu - annonce) <= ecart : lu === annonce) { correspond.push(`${nom}${cle === 'etage' ? '' : ` ${dit(lu)}`}`); points += poids; precis++; preuve ||= cle === 'conso'; }
    // Le même DPE affiche la même consommation : un autre chiffre est un autre logement.
    else if (cle === 'conso' && Math.abs(lu - annonce) > annonce * 0.05) return null;
    else { differe.push(cle === 'etage' ? nom : `${nom} ${dit(lu)} (annonce : ${dit(annonce)})`); points -= poids || 1; }
  }
  // Le nom complet de la voie, jamais un seul mot ; une page copiée peut aussi citer celui de l'agence.
  const voie = simple(ligne.adresse.replace(/^\s*\d+\s*(?:bis|ter|quater|[a-z])?\s+(?=\S)/i, '').replace(/\s\d{5}\s.*$/, ''));
  if (VOIES.test(voie) && voie.split(' ').length > 1 && mots.includes(` ${voie} `)) { correspond.push('nom de la voie, cité dans l’annonce'); points += 2; precis++; preuve = true; }
  return { ...ligne, correspond, differe, inconnu, points, precis, preuve, ecart: Math.abs((ligne.surface ?? 1e4) - criteres.surface) };
}

/**
 * Les adresses les plus proches, cinq au plus : { liste, compatibles }. Une liste vide veut dire que rien ne les
 * départage, ou que rien n'est assez proche. Jamais cinq adresses prises au hasard parmi des égales.
 */
export function classer(lignes, criteres, mots = ' ') {
  const parAdresse = new Map();
  for (const l of lignes) {
    const c = comparer(l, criteres, mots);
    if (!c || c.precis < 2 || c.correspond.length <= c.differe.length) continue;
    const deja = parAdresse.get(c.adresse);
    if (!deja || c.points > deja.points || (c.points === deja.points && (c.date ?? '') > (deja.date ?? ''))) parAdresse.set(c.adresse, c);
  }
  const tous = [...parAdresse.values()].sort((a, b) => b.points - a.points || a.ecart - b.ecart);
  if (!tous.length) return { liste: [], compatibles: 0 };
  const prouves = tous.filter((x) => x.preuve);
  const retenus = (tous.length > SANS_PREUVE ? prouves : tous).filter((x) => x.points >= tous[0].points - 2);
  let n = Math.min(MONTRES, retenus.length);
  while (n && retenus.length > n && retenus[n].points === retenus[n - 1].points) n--;
  return { liste: retenus.slice(0, n), compatibles: tous.length };
}
