// Les sources publiques du rapport. Aucune clé, aucun DOM. Chacune est indépendante : délai, panne isolée,
// réessai. Une réponse qui n'a pas la forme attendue est une panne, jamais un « rien à signaler ».
// Vérifiées le 28/11/2026 depuis un navigateur (CORS) : Géorisques, BRGM, API Carto (IGN), ADEME, BDNB.
import { lire as appeler } from './contexte.js';

export const GEORISQUES = 'https://www.georisques.gouv.fr/api/v1';
const BRGM = 'https://geoservices.brgm.fr';
const CARTO = 'https://apicarto.ign.fr/api';
export const ADEME = 'https://data.ademe.fr/data-fair/api/v1/datasets/dpe03existant/lines';
export const BDNB = 'https://api.bdnb.io/v1/bdnb/donnees';
const DELAI = 12000; // ms par source ; les réponses arrivent d'ordinaire en 1 à 3 s

// Les enregistrements reçus, par source en cours de lecture (son signal) : seules les réponses d'une source lue comptent.
const recus = new WeakMap();
/** Nombre d'enregistrements d'une réponse : les lignes d'une liste, sinon un. */
export function enregistrements(r) {
  if (Array.isArray(r)) return r.length;
  if (!r || typeof r !== 'object') return 0;
  const liste = r.data ?? r.features ?? r.results;
  if (Array.isArray(liste)) return liste.length;
  const parties = Object.values(r).filter((x) => Array.isArray(x?.data)); // sols pollués : une liste par base
  return parties.length ? parties.reduce((n, x) => n + x.data.length, 0) : Number(Object.keys(r).length > 0);
}
async function lire(url, signal, delai, brut) {
  const r = await appeler(url, signal, delai, brut);
  if (recus.has(signal)) recus.set(signal, recus.get(signal) + (brut ? Number(/ = '.+'/.test(r)) : enregistrements(r)));
  return r;
}

// --- Lecture prudente des valeurs ---
export const inattendu = () => new Error('Réponse inattendue');
export const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
export function mot(v, max = 160) {
  const t = typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim() : '';
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}
export function nombre(v) {
  const n = typeof v === 'string' && v.trim() ? Number(v.replace(',', '.')) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
}
export const entre = (v, min, max) => { const n = nombre(v); return n !== null && n >= min && n <= max ? n : null; };
export const annee = (v) => { const n = entre(v, 1000, new Date().getFullYear() + 1); return n && Math.floor(n); };
function jour(v) {
  const d = typeof v === 'string' || typeof v === 'number' ? new Date(v) : null;
  return d && Number.isFinite(d.getTime()) ? d.toISOString().slice(0, 10) : null;
}
export const lienSur = (v) => {
  try { const u = new URL(v); return /^https?:$/.test(u.protocol) ? u.href : null; } catch { return null; }
};
// Géorisques et les services cartographiques rendent une liste ; toute autre forme est une panne.
export function listeDe(r, cle = 'data') {
  if (!objet(r) || !Array.isArray(r[cle])) throw inattendu();
  return r[cle].filter(objet);
}

// Distance en mètres entre le point du rapport et le point le plus proche d'une géométrie.
export function metres(ctx, lat, lon) {
  if (nombre(lat) === null || nombre(lon) === null) return null;
  const t = Math.PI / 180;
  const a = Math.sin((lat - ctx.lat) * t / 2) ** 2 + Math.cos(ctx.lat * t) * Math.cos(lat * t) * Math.sin((lon - ctx.lon) * t / 2) ** 2;
  return 6371e3 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}
export function distanceGeometrie(ctx, geometrie) {
  let min = null;
  const suivre = (c) => {
    if (!Array.isArray(c)) return;
    if (typeof c[0] === 'number') { const d = metres(ctx, c[1], c[0]); if (d !== null && (min === null || d < min)) min = d; } else c.forEach(suivre);
  };
  suivre(geometrie?.coordinates);
  return min;
}
const plusProche = (liste) => liste.filter((d) => d !== null).sort((a, b) => a - b)[0] ?? null;

export const enMetropole = ({ lat, lon }) => lat > 41 && lat < 51.5 && lon > -5.5 && lon < 10;
export const point = (ctx) => `latlon=${ctx.lon},${ctx.lat}`;
const geom = (ctx) => `geom=${encodeURIComponent(JSON.stringify({ type: 'Point', coordinates: [ctx.lon, ctx.lat] }))}`;

// --- Géorisques ---

async function risques(ctx, signal) {
  const r = await lire(`${GEORISQUES}/resultats_rapport_risque?${point(ctx)}`, signal);
  const naturels = objet(r?.risquesNaturels), technologiques = objet(r?.risquesTechnologiques);
  if (!naturels || !technologiques) throw inattendu();
  const statut = (v) => {
    const t = mot(v);
    return /^risque (existant|concern)/i.test(t) ? 'oui' : /non connu|non concern/i.test(t) ? 'non' : 'inconnu';
  };
  const lu = (risque) => {
    if (!objet(risque)) throw inattendu();
    // « present: false » sans libellé veut dire non concerné, sauf outre-mer où la source est incomplète.
    const absent = risque.present === false && !risque.libelleStatutAdresse && !risque.libelleStatutCommune && enMetropole(ctx);
    return { adresse: absent ? 'non' : statut(risque.libelleStatutAdresse), commune: absent ? 'non' : statut(risque.libelleStatutCommune) };
  };
  const lien = lienSur(r.url);
  return {
    inondation: lu(naturels.inondation), nappe: lu(naturels.remonteeNappe),
    mouvement: lu(naturels.mouvementTerrain), minier: lu(technologiques.risqueMinier),
    lien: lien?.startsWith('https://www.georisques.gouv.fr/') ? lien : null,
  };
}

async function argiles(ctx, signal) {
  const r = await lire(`${GEORISQUES}/rga?${point(ctx)}`, signal);
  if (r === null) return enMetropole(ctx) ? { code: 0 } : { code: null }; // hors métropole, la carte ne dit rien
  const code = entre(r?.codeExposition, 0, 3);
  if (code === null) throw inattendu();
  return { code };
}

async function catnat(ctx, signal) {
  // Le point plutôt que le code : Gaspar ne connaît pas les arrondissements de Paris, Lyon et Marseille.
  const r = await lire(`${GEORISQUES}/gaspar/catnat?${point(ctx)}&rayon=1&page=1&page_size=500`, signal);
  const arretes = listeDe(r).map((a) => ({ risque: mot(a.libelle_risque_jo), annee: annee(/\d{4}$/.exec(mot(a.date_fin_evt))?.[0]) }));
  if (arretes.some((a) => !a.risque)) throw inattendu();
  const parmi = (regle) => {
    const l = arretes.filter((a) => regle.test(a.risque));
    return { nombre: l.length, dernier: Math.max(0, ...l.map((a) => a.annee ?? 0)) || null };
  };
  return {
    total: arretes.length,
    secheresse: parmi(/s[ée]cheresse|r[ée]hydratation|diff[ée]rentiel/i),
    inondation: parmi(/inond|coul[ée]e|submersion|crue|nappe|mar[ée]e/i),
  };
}

const proches = (chemin, rayon) => async (ctx, signal) => {
  const l = listeDe(await lire(`${GEORISQUES}/${chemin}?rayon=${rayon}&page_size=500&${point(ctx)}`, signal));
  const distances = l.map((x) => metres(ctx, nombre(x.latitude), nombre(x.longitude)));
  const gardees = distances.filter((d) => d !== null && d <= rayon);
  if (l.length && !distances.some((d) => d !== null)) throw inattendu();
  return { nombre: gardees.length, distance: plusProche(gardees) };
};

async function industries(ctx, signal) {
  const l = listeDe(await lire(`${GEORISQUES}/installations_classees?rayon=1000&page_size=500&${point(ctx)}`, signal));
  return { seveso: l.filter((i) => /^seuil/i.test(mot(i.statutSeveso))).map((i) => mot(i.raisonSociale, 80) || 'nom non publié') };
}

const parCommune = (chemin, champ, max) => async (ctx, signal) => {
  if (!ctx.code) throw inattendu();
  const l = listeDe(await lire(`${GEORISQUES}/${chemin}?code_insee=${ctx.code}`, signal));
  const n = entre(/^\d/.exec(mot(l[0]?.[champ]))?.[0], 1, max);
  return { classe: n }; // null : la commune n'est pas dans la base
};

// Territoires à risque important d'inondation : la carte est lue au point exact.
async function inondable(ctx, signal) {
  return { zones: listeDe(await lire(`${GEORISQUES}/tri_zonage?${point(ctx)}`, signal)).length };
}

async function solsPollues(ctx, signal) {
  const r = await lire(`${GEORISQUES}/ssp?rayon=500&page_size=100&${point(ctx)}`, signal);
  const distance = (partie) => plusProche(listeDe(r?.[partie]).map((x) => distanceGeometrie(ctx, x.geom)));
  return { secteur: distance('conclusions_sis'), ancienSite: distance('casias') };
}

// --- BRGM ---

async function forages(ctx, signal) {
  const dLat = 0.0046, dLon = Math.min(0.0046 / Math.cos(ctx.lat * Math.PI / 180), 0.01); // un peu plus de 500 m
  const cadre = [ctx.lat - dLat, ctx.lon - dLon, ctx.lat + dLat, ctx.lon + dLon].map((v) => v.toFixed(6));
  const l = listeDe(await lire(`${BRGM}/geologie?SERVICE=WFS&VERSION=1.1.0&REQUEST=GetFeature&TYPENAME=ms:BSS_TOTAL_SANS_LABEL&BBOX=${cadre},EPSG:4326&MAXFEATURES=400&OUTPUTFORMAT=geojson`, signal), 'features')
    .map((f) => {
      const p = objet(f.properties) ?? {};
      return {
        id: /^BSS[0-9A-Z]{4,12}$/.test(mot(p.bss_id)) ? p.bss_id : null,
        distance: metres(ctx, nombre(p.latitude), nombre(p.longitude)),
        nature: mot(p.nature, 40).toLowerCase() || 'ouvrage',
        profondeur: entre(p.prof_atteinte, 0.1, 20000),
        eau: entre(p.prof_eau_sol, 0, 1000),
        anneeEau: annee(mot(p.date_eau_sol).slice(0, 4)),
        coupe: /^pr[ée]sent/i.test(mot(p.coupe_geologique)) || /^pr[ée]sent/i.test(mot(p.log_geol_valide)),
      };
    }).filter((f) => f.distance !== null && f.distance <= 500).sort((a, b) => a.distance - b.distance);
  return { proche: l.find((f) => f.coupe) ?? l.find((f) => f.profondeur) ?? null, eau: l.find((f) => f.eau !== null) ?? null };
}

async function nappe(ctx, signal) {
  const cadre = [ctx.lon - 0.001, ctx.lat - 0.001, ctx.lon + 0.001, ctx.lat + 0.001].map((v) => v.toFixed(6));
  const t = await lire(`${BRGM}/risques?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetFeatureInfo&LAYERS=REMNAPPE_FR&QUERY_LAYERS=REMNAPPE_FR&SRS=EPSG:4326&BBOX=${cadre}&WIDTH=101&HEIGHT=101&X=50&Y=50&INFO_FORMAT=text/plain`, signal, DELAI, true);
  if (!/^\s*GetFeatureInfo results/i.test(t)) throw inattendu();
  const classe = /\bclasse = '(.*)'\s*$/m.exec(t)?.[1] ?? '';
  // « Pas de débordement de nappe ni d'inondation de cave » contient aussi ces deux mots : on lit le début.
  const cas = /^pas de/i.test(classe) ? 'rien' : /^zones.*d[ée]bordement/i.test(classe) ? 'debordement' : /^zones.*cave/i.test(classe) ? 'cave' : null;
  if (classe && !cas) throw inattendu();
  return { cas, fiabilite: /fiabilit[ée] (faible|moyenne|forte)/i.exec(t)?.[1].toLowerCase() ?? null };
}

// --- API Carto (IGN) ---

async function urbanisme(ctx, signal) {
  const p = objet(listeDe(await lire(`${CARTO}/gpu/zone-urba?${geom(ctx)}`, signal), 'features')[0]?.properties);
  if (!p) return { zone: null };
  return { zone: { nom: mot(p.libelle, 30), long: mot(p.libelong, 140), type: mot(p.typezone, 10).toUpperCase(), lien: lienSur(p.urlfic) } };
}

async function servitudes(ctx, signal) {
  const types = listeDe(await lire(`${CARTO}/gpu/assiette-sup-s?${geom(ctx)}`, signal), 'features').map((f) => mot(objet(f.properties)?.suptype, 10).toLowerCase());
  const n = (t) => types.filter((x) => x === t).length;
  return { monuments: n('ac1'), patrimoine: n('ac4'), autres: types.length - n('ac1') - n('ac4') };
}

async function cadastre(ctx, signal) {
  const p = objet(listeDe(await lire(`${CARTO}/cadastre/parcelle?${geom(ctx)}`, signal), 'features')[0]?.properties);
  return p && mot(p.idu) ? { idu: mot(p.idu, 14), section: mot(p.section, 4), numero: mot(p.numero, 6) } : null; // le point tombe souvent sur la rue
}

// --- Bâtiment (BDNB, CSTB) et DPE (ADEME) ---

async function batiment(ctx, signal) {
  const liens = await lire(`${BDNB}/rel_batiment_groupe_adresse?select=batiment_groupe_id&cle_interop_adr=eq.${encodeURIComponent(ctx.id)}`, signal);
  if (!Array.isArray(liens)) throw inattendu();
  const id = mot(liens[0]?.batiment_groupe_id);
  if (!id) return { connu: false };
  const ligne = async (table) => {
    const r = await lire(`${BDNB}/${table}?batiment_groupe_id=eq.${encodeURIComponent(id)}`, signal);
    if (!Array.isArray(r)) throw inattendu();
    return objet(r[0]);
  };
  const [f, risque, d] = await Promise.all(['batiment_groupe_ffo_bat', 'batiment_groupe_risques', 'batiment_groupe_dpe_representatif_logement'].map(ligne));
  const clair = (v) => { const t = mot(v, 100).toLowerCase(); return /^(ind[ée]termin|inconnu)/.test(t) ? '' : t; };
  const alea = [['débordement', risque?.alea_debordement], ['ruissellement', risque?.alea_ruissellement]].find(([, v]) => /moyen|fort/i.test(mot(v)));
  return {
    connu: true,
    annee: annee(f?.annee_construction), toit: clair(f?.mat_toit_txt), murs: clair(f?.mat_mur_txt),
    logements: entre(f?.nb_log, 1, 5000),
    usage: /individuel/i.test(mot(f?.usage_niveau_1_txt)) ? 'maison' : /collectif/i.test(mot(f?.usage_niveau_1_txt)) ? 'appartement' : null,
    alea: alea ? { quoi: alea[0], force: mot(alea[1], 20).toLowerCase() } : null,
    dpe: d && {
      etiquette: /^[A-G]$/.test(mot(d.classe_bilan_dpe)) ? d.classe_bilan_dpe : null,
      murs: clair(d.materiaux_structure_mur_exterieur), isolationMurs: clair(d.type_isolation_mur_exterieur),
      isolationHaut: clair(d.type_isolation_plancher_haut), isolationBas: clair(d.type_isolation_plancher_bas),
      vitrage: clair(d.type_vitrage), menuiseries: clair(d.type_materiaux_menuiserie), ventilation: clair(d.type_ventilation),
      generateur: clair(d.type_generateur_chauffage), energie: clair(d.type_energie_chauffage), type: clair(d.type_batiment_dpe),
    },
  };
}

const CHAMPS_DPE = 'numero_dpe,etiquette_dpe,etiquette_ges,annee_construction,periode_construction,type_batiment,date_etablissement_dpe,date_fin_validite_dpe,surface_habitable_logement,conso_5_usages_par_m2_ep,cout_total_5_usages,indicateur_confort_ete,qualite_isolation_murs,qualite_isolation_menuiseries,qualite_isolation_plancher_bas,qualite_isolation_plancher_haut_comble_perdu,qualite_isolation_plancher_haut_comble_amenage,qualite_isolation_plancher_haut_toit_terrasse,deperditions_murs,deperditions_enveloppe,deperditions_planchers_hauts,deperditions_planchers_bas,deperditions_baies_vitrees,deperditions_portes,deperditions_ponts_thermiques,deperditions_renouvellement_air,type_ventilation,type_generateur_chauffage_principal,type_energie_principale_chauffage';
const qualite = (v) => (['insuffisante', 'moyenne', 'bonne', 'très bonne'].includes(mot(v).toLowerCase()) ? mot(v).toLowerCase() : null);

async function dpe(ctx, signal) {
  const l = listeDe(await lire(`${ADEME}?size=100&sort=-date_etablissement_dpe&select=${CHAMPS_DPE}&identifiant_ban_eq=${encodeURIComponent(ctx.id)}`, signal), 'results')
    .filter((d) => /^[A-G]$/.test(mot(d.etiquette_dpe)));
  const d = l[0];
  if (!d) return { nombre: 0, etiquettes: [], dernier: null };
  const pertes = ['murs', 'planchers_hauts', 'planchers_bas', 'baies_vitrees', 'portes', 'ponts_thermiques', 'renouvellement_air'].map((k) => entre(d[`deperditions_${k}`], 0, 1e7));
  const [murs] = pertes, enveloppe = entre(d.deperditions_enveloppe, 1, 1e7);
  return {
    nombre: l.length,
    etiquettes: [...new Set(l.map((x) => x.etiquette_dpe))].sort(),
    dernier: {
      numero: mot(d.numero_dpe, 20), etiquette: d.etiquette_dpe,
      ges: /^[A-G]$/.test(mot(d.etiquette_ges)) ? d.etiquette_ges : null,
      annee: l.map((x) => annee(x.annee_construction)).find(Boolean) ?? null,
      periode: mot(l.map((x) => x.periode_construction).find(Boolean), 20),
      type: { maison: 'maison', appartement: 'appartement', immeuble: 'appartement' }[mot(d.type_batiment).toLowerCase()] ?? null,
      etabli: jour(d.date_etablissement_dpe), fin: jour(d.date_fin_validite_dpe),
      surface: entre(d.surface_habitable_logement, 1, 5000), conso: entre(d.conso_5_usages_par_m2_ep, 0, 5000), cout: entre(d.cout_total_5_usages, 1, 1e6),
      ete: /^(bon|moyen|insuffisant)$/i.test(mot(d.indicateur_confort_ete)) ? mot(d.indicateur_confort_ete).toLowerCase() : null,
      murs: qualite(d.qualite_isolation_murs), fenetres: qualite(d.qualite_isolation_menuiseries), bas: qualite(d.qualite_isolation_plancher_bas),
      haut: qualite(d.qualite_isolation_plancher_haut_comble_perdu) ?? qualite(d.qualite_isolation_plancher_haut_comble_amenage) ?? qualite(d.qualite_isolation_plancher_haut_toit_terrasse),
      partMurs: murs && enveloppe && murs <= enveloppe ? Math.round(murs / enveloppe * 100) : null,
      plusGrossePerte: Boolean(murs) && pertes.every((p) => !(p > murs)),
      ventilation: mot(d.type_ventilation, 100), generateur: mot(d.type_generateur_chauffage_principal, 100), energie: mot(d.type_energie_principale_chauffage, 60),
    },
  };
}

// `portee` : la plus grande échelle à laquelle la source veut dire quelque chose.
export const SOURCES = [
  { cle: 'risques', nom: 'Géorisques, rapport de risques', portee: 'commune', trouver: risques },
  { cle: 'argiles', nom: 'Géorisques, carte des argiles', portee: 'rue', trouver: argiles },
  { cle: 'catnat', nom: 'Géorisques, catastrophes naturelles', portee: 'commune', trouver: catnat },
  { cle: 'cavites', nom: 'Géorisques, cavités', portee: 'rue', trouver: proches('cavites', 500) },
  { cle: 'mouvements', nom: 'Géorisques, mouvements de terrain', portee: 'rue', trouver: proches('mvt', 500) },
  { cle: 'sismique', nom: 'Géorisques, zones sismiques', portee: 'commune', trouver: parCommune('zonage_sismique', 'code_zone', 5) },
  { cle: 'radon', nom: 'Géorisques, radon', portee: 'commune', trouver: parCommune('radon', 'classe_potentiel', 3) },
  { cle: 'inondable', nom: 'Géorisques, zones inondables', portee: 'rue', trouver: inondable },
  { cle: 'solsPollues', nom: 'Géorisques, sols pollués', portee: 'rue', trouver: solsPollues },
  { cle: 'industries', nom: 'Géorisques, installations classées', portee: 'rue', trouver: industries },
  { cle: 'forages', nom: 'BRGM, forages', portee: 'rue', trouver: forages },
  { cle: 'nappe', nom: 'BRGM, remontées de nappe', portee: 'rue', trouver: nappe },
  { cle: 'urbanisme', nom: 'Géoportail de l’urbanisme, zones', portee: 'rue', trouver: urbanisme },
  { cle: 'servitudes', nom: 'Géoportail de l’urbanisme, servitudes', portee: 'rue', trouver: servitudes },
  { cle: 'cadastre', nom: 'Cadastre (IGN)', portee: 'adresse', trouver: cadastre },
  { cle: 'batiment', nom: 'BDNB, bâtiment', portee: 'adresse', trouver: batiment },
  { cle: 'dpe', nom: 'ADEME, DPE', portee: 'adresse', trouver: dpe },
];
const TAILLES = { adresse: 0, rue: 1, commune: 2 };

/**
 * Lit les sources du bien `ctx` ({ lat, lon, code, id, echelle }). `deja` : résultats gardés d'une première
 * lecture ; seules les pannes sont relues. Chaque résultat vaut { etat: 'ok', valeur }, { etat: 'panne' } ou
 * { etat: 'hors-portee' } (la donnée ne se lit qu'à une échelle plus fine). `surAvance(faites, total, lus)` ;
 * `lus` : les enregistrements reçus des sources lues.
 * Rejette seulement si `signal` est annulé.
 */
export async function lireSources(ctx, { signal, surAvance, deja = {} } = {}) {
  signal?.throwIfAborted();
  const resultats = { ...deja };
  const aLire = [];
  for (const source of SOURCES) {
    if (['ok', 'hors-portee'].includes(resultats[source.cle]?.etat)) continue;
    const horsPortee = TAILLES[ctx.echelle] > TAILLES[source.portee] || (source.portee === 'adresse' && source.cle !== 'cadastre' && !ctx.id);
    if (horsPortee) resultats[source.cle] = { etat: 'hors-portee' }; else aLire.push(source);
  }
  let faites = 0, lus = 0;
  surAvance?.(0, aLire.length, 0);
  await Promise.all(aLire.map(async ({ cle, trouver }) => {
    // Le délai couvre la source entière, même si elle demande plusieurs appels.
    const arret = new AbortController();
    const annuler = () => arret.abort();
    const minuteur = setTimeout(annuler, DELAI);
    recus.set(arret.signal, 0);
    signal?.addEventListener('abort', annuler);
    try {
      resultats[cle] = { etat: 'ok', valeur: await trouver(ctx, arret.signal) };
      lus += recus.get(arret.signal);
    } catch {
      resultats[cle] = { etat: 'panne' };
    } finally {
      clearTimeout(minuteur);
      signal?.removeEventListener('abort', annuler);
    }
    if (!signal?.aborted) surAvance?.(++faites, aLire.length, lus);
  }));
  signal?.throwIfAborted();
  return resultats;
}

export const pannes = (resultats) => SOURCES.filter(({ cle }) => resultats[cle]?.etat === 'panne');
