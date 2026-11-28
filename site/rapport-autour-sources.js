// Les données détaillées d'« Autour du bien ». Aucune clé, aucun DOM. Chaque partie n'est lue que si on l'ouvre.
// Même prudence que rapport-sources.js : une réponse inattendue est une panne, jamais un « rien à signaler ».
import { lire } from './contexte.js';
import { ADEME, BDNB, GEORISQUES, annee, distanceGeometrie, enMetropole, entre, inattendu, lienSur, listeDe, metres, mot, nombre, objet, point } from './rapport-sources.js';

/**
 * Lit plusieurs sources à la fois, chacune avec son délai. `lectures` : { cle: (signal) => valeur }.
 * Rend { valeurs: { cle: valeur }, pannes: [cle] }. Rejette si tout est en panne ou si `signal` est annulé.
 */
async function ensemble(lectures, signal, delai = 12000) {
  const valeurs = {}, pannes = [];
  await Promise.all(Object.entries(lectures).map(async ([cle, f]) => {
    const arret = new AbortController(), annuler = () => arret.abort();
    const minuteur = setTimeout(annuler, delai);
    signal?.addEventListener('abort', annuler);
    try { valeurs[cle] = await f(arret.signal); } catch { pannes.push(cle); }
    clearTimeout(minuteur);
    signal?.removeEventListener('abort', annuler);
  }));
  signal?.throwIfAborted();
  if (pannes.length === Object.keys(lectures).length) throw new Error('Aucune réponse');
  return { valeurs, pannes };
}

// --- Bâtiment (BDNB) ---
export async function batiment(ctx, signal) {
  const demander = async (chemin, s) => {
    const r = await lire(`${BDNB}/${chemin}`, s);
    if (!Array.isArray(r)) throw inattendu();
    return objet(r[0]);
  };
  const { valeurs: { lien } } = await ensemble({ lien: (s) => demander(`rel_batiment_groupe_adresse?select=batiment_groupe_id&cle_interop_adr=eq.${encodeURIComponent(ctx.id)}`, s) }, signal);
  const id = mot(lien?.batiment_groupe_id);
  if (!id) return { valeurs: { connu: false }, pannes: [] };
  const table = (nom) => (s) => demander(`batiment_groupe_${nom}?batiment_groupe_id=eq.${encodeURIComponent(id)}`, s);
  const { valeurs: v, pannes } = await ensemble({ foncier: table('ffo_bat'), topo: table('bdtopo_bat'), copro: table('rnc') }, signal);
  const clair = (x) => { const t = mot(x, 100).toLowerCase(); return !t || /^(ind[ée]termin|inconnu)/.test(t) ? null : t.charAt(0).toUpperCase() + t.slice(1); };
  const f = v.foncier, t = v.topo, c = v.copro;
  return {
    pannes,
    valeurs: {
      connu: true,
      annee: annee(f?.annee_construction), murs: clair(f?.mat_mur_txt), toit: clair(f?.mat_toit_txt), usage: clair(f?.usage_niveau_1_txt),
      niveaux: entre(f?.nb_niveau, 1, 200), logements: entre(f?.nb_log, 1, 5000), hauteur: entre(t?.max_hauteur, 1, 400),
      copro: c && { lots: entre(c.nb_lot_tot, 1, 20000), logements: entre(c.nb_log, 1, 5000) },
    },
  };
}

// --- Sol et risques (Géorisques) ---
const RISQUES = { inondation: 'Inondation', remonteeNappe: 'Remontée de nappe', risqueCotier: 'Risques côtiers', seisme: 'Séisme', mouvementTerrain: 'Mouvement de terrain', reculTraitCote: 'Recul du trait de côte', retraitGonflementArgile: 'Retrait-gonflement des argiles', avalanche: 'Avalanche', feuForet: 'Feu de forêt', eruptionVolcanique: 'Volcan', cyclone: 'Vent violent, cyclone', radon: 'Radon', icpe: 'Installations classées', nucleaire: 'Nucléaire', canalisationsMatieresDangereuses: 'Canalisations de matières dangereuses', pollutionSols: 'Pollution des sols', ruptureBarrage: 'Rupture de barrage', risqueMinier: 'Risque minier' };

function statut(risque, champ, metropole) {
  if (!objet(risque)) throw inattendu();
  const t = mot(risque[champ], 60);
  const force = /^risque existant\s*-\s*(.+)$/i.exec(t)?.[1];
  if (/non connu|inconnu/i.test(t)) return 'inconnu';
  if (/non concern/i.test(t)) return 'non';
  if (/^risque (existant|concern)/i.test(t)) return force ? `signalé, ${force.toLowerCase()}` : 'signalé';
  // « present: false » sans libellé veut dire non concerné, sauf outre-mer où la source est incomplète.
  return !t && risque.present === false && metropole ? 'non' : 'inconnu';
}

export async function solEtRisques(ctx, signal) {
  const commune = ctx.echelle === 'commune';
  const lectures = {
    risques: async (s) => {
      const r = await lire(`${GEORISQUES}/resultats_rapport_risque?${point(ctx)}`, s);
      const groupes = [objet(r?.risquesNaturels), objet(r?.risquesTechnologiques)];
      if (groupes.includes(null)) throw inattendu();
      const lien = lienSur(r.url);
      return {
        lignes: groupes.flatMap((g) => Object.entries(g)).flatMap(([cle, risque]) => {
          const nom = RISQUES[cle] ?? mot(risque?.libelle, 60);
          return nom ? [{ nom, statut: statut(risque, commune ? 'libelleStatutCommune' : 'libelleStatutAdresse', enMetropole(ctx)) }] : [];
        }),
        lien: lien?.startsWith('https://www.georisques.gouv.fr/') ? lien : null,
      };
    },
  };
  if (!commune) {
    lectures.argiles = async (s) => {
      const r = await lire(`${GEORISQUES}/rga?${point(ctx)}`, s);
      if (r === null) return { code: enMetropole(ctx) ? 0 : null };
      const code = entre(r?.codeExposition, 0, 3);
      if (code === null) throw inattendu();
      return { code };
    };
  }
  return ensemble(lectures, signal);
}

// --- Catastrophes naturelles (Géorisques, Gaspar) ---
const FAMILLES = [['Sécheresse (argiles)', /s[ée]cheresse|r[ée]hydratation|diff[ée]rentiel/i], ['Inondation, coulée de boue', /inond|coul[ée]e|submersion|crue|nappe|mar[ée]e/i], ['Mouvement de terrain', /mouvement|glissement|effondrement|affais|[ée]boulement|chute/i], ['Tempête, grêle, neige', /temp[êe]te|vent|cyclon|gr[êe]le|neige|ouragan/i], ['Autre', /./]];
const enJour = (v) => /^(\d\d)\/(\d\d)\/(\d{4})$/.test(mot(v)) && annee(mot(v).slice(6)) ? mot(v) : null;

export async function catastrophes(ctx, signal) {
  return ensemble({
    arretes: async (s) => {
      const r = await lire(`${GEORISQUES}/gaspar/catnat?${point(ctx)}&rayon=1&page=1&page_size=500`, s);
      const l = listeDe(r).map((a) => ({ risque: mot(a.libelle_risque_jo, 100), debut: enJour(a.date_debut_evt), fin: enJour(a.date_fin_evt) }));
      if (l.some((a) => !a.risque)) throw inattendu();
      const ordre = (a) => (a.debut ? a.debut.split('/').reverse().join('') : '0');
      l.sort((a, b) => ordre(b).localeCompare(ordre(a)));
      const reste = new Map(FAMILLES.map(([nom]) => [nom, []]));
      for (const a of l) reste.get(FAMILLES.find(([, regle]) => regle.test(a.risque))[0]).push(a);
      return {
        liste: l,
        familles: [...reste].filter(([, x]) => x.length).map(([nom, x]) => ({ nom, nombre: x.length, derniere: x.map((a) => Number(a.debut?.slice(6))).find(Boolean) ?? null })),
      };
    },
  }, signal);
}

// --- Énergie autour (ADEME) ---
export const RAYON_DPE = 300;
export async function energieAutour(ctx, signal) {
  return ensemble({
    etiquettes: async (s) => {
      const r = await lire(`${ADEME.replace(/lines$/, 'values_agg')}?field=etiquette_dpe&size=0&agg_size=10&geo_distance=${ctx.lon},${ctx.lat},${RAYON_DPE}`, s);
      const compte = Object.fromEntries(['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((x) => [x, 0]));
      for (const a of listeDe(r, 'aggs')) {
        if (!(a.value in compte)) continue;
        const n = entre(a.total, 0, 1e7);
        if (n === null) throw inattendu();
        compte[a.value] = n;
      }
      return { compte, total: Object.values(compte).reduce((x, y) => x + y, 0) };
    },
  }, signal);
}

// --- Environnement (Géorisques) ---
// Le nombre annoncé par la source vaut mieux que la page reçue, quand il est plus grand.
const combien = (r, l) => Math.max(l.length, entre(r?.results, 0, 1e6) ?? 0);

/** Anciens sites industriels ou de service à moins de 500 m, du plus proche au plus loin. */
export async function anciensSites(ctx, signal) {
  const r = await lire(`${GEORISQUES}/ssp/casias?rayon=500&page_size=500&${point(ctx)}`, signal);
  const l = listeDe(r).map((x) => {
    const [lon, lat] = Array.isArray(x.geom?.coordinates) ? x.geom.coordinates : [];
    return { nom: mot(x.nom_etablissement, 80) || 'Nom non publié', lat: nombre(lat), lon: nombre(lon), distance: metres(ctx, lat, lon), commune: mot(x.code_insee) === (ctx.codeCommune ?? mot(x.code_insee)) ? null : mot(x.nom_commune, 40) || 'une autre commune' };
  });
  if (l.length && !l.some((x) => x.distance !== null)) throw inattendu();
  const situes = l.filter((x) => x.distance !== null && x.distance <= 550).sort((a, b) => a.distance - b.distance);
  return { nombre: combien(r, situes), liste: situes };
}

export async function environnement(ctx, signal) {
  const parCommune = (chemin, champ, max) => async (s) => {
    if (!ctx.codeCommune) throw inattendu();
    const l = listeDe(await lire(`${GEORISQUES}/${chemin}?code_insee=${ctx.codeCommune}`, s));
    return entre(/^\d/.exec(mot(l[0]?.[champ]))?.[0], 1, max);
  };
  const lectures = { radon: parCommune('radon', 'classe_potentiel', 3), seisme: parCommune('zonage_sismique', 'code_zone', 5) };
  if (ctx.echelle !== 'commune') {
    const autour = (chemin) => async (s) => {
      const r = await lire(`${GEORISQUES}/${chemin}?rayon=1000&page_size=500&${point(ctx)}`, s);
      const l = listeDe(r);
      return { nombre: combien(r, l), proche: l.map((x) => metres(ctx, nombre(x.latitude), nombre(x.longitude))).filter((d) => d !== null).sort((a, b) => a - b)[0] ?? null };
    };
    Object.assign(lectures, {
      anciens: (s) => anciensSites(ctx, s),
      pollues: async (s) => {
        const r = await lire(`${GEORISQUES}/ssp/conclusions_sis?rayon=1000&page_size=100&${point(ctx)}`, s);
        const l = listeDe(r);
        return { nombre: combien(r, l), proche: l.map((x) => distanceGeometrie(ctx, x.geom)).filter((d) => d !== null).sort((a, b) => a - b)[0] ?? null };
      },
      classees: async (s) => {
        const r = await lire(`${GEORISQUES}/installations_classees?rayon=1000&page_size=500&${point(ctx)}`, s);
        const recues = listeDe(r);
        if (combien(r, recues) > recues.length) throw inattendu(); // une page incomplète fausserait le compte
        const l = recues.filter((i) => mot(i.regime) && !/non icpe/i.test(mot(i.regime)));
        return { nombre: l.length, seveso: recues.filter((i) => /^seuil/i.test(mot(i.statutSeveso))).map((i) => mot(i.raisonSociale, 80) || 'nom non publié') };
      },
      cavites: autour('cavites'), mouvements: autour('mvt'),
    });
  }
  return ensemble(lectures, signal);
}

// --- Prix des ventes (DVF) ---
// Interface de production de data.gouv.fr (github.com/datagouv/api-dvf), celle d'explore.data.gouv.fr/immobilier :
// publique, sans clé, CORS ouvert, vérifiée le 29/11/2026. Données DGFiP, Licence Ouverte 2.0.
// Conditions de DVF : pas de réidentification, pas d'indexation (la page est en noindex). On ne montre donc jamais
// une vente, son adresse ou sa date : seulement des médianes d'au moins MINIMUM ventes.
const DVF = 'https://dvf-api.data.gouv.fr';
const FEUILLES = 'https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=CADASTRALPARCELS.PARCELLAIRE_EXPRESS:feuille&PROPERTYNAME=code_dep,code_com,com_abs,code_arr,section&OUTPUTFORMAT=application/json&COUNT=300';
export const MINIMUM = 5;
const ASSEZ = 15, RAYONS = [300, 500, 1000], SECTIONS = 40;
export const sansDvf = (code) => /^(57|67|68|976)/.test(code ?? ''); // livre foncier : pas dans DVF

const quantile = (tries, q) => {
  const i = (tries.length - 1) * q, bas = Math.floor(i);
  return tries[bas] + (tries[Math.min(bas + 1, tries.length - 1)] - tries[bas]) * (i - bas);
};
const croissant = (l) => [...l].sort((a, b) => a - b);

// Sections cadastrales qui touchent le carré de `rayon` mètres, sous la forme « 45173/000AK ».
async function sectionsAutour(ctx, rayon, signal) {
  const dLat = rayon / 111320, dLon = dLat / Math.max(0.2, Math.cos(ctx.lat * Math.PI / 180));
  const cadre = [ctx.lat - dLat, ctx.lon - dLon, ctx.lat + dLat, ctx.lon + dLon].map((v) => v.toFixed(5));
  const r = await lire(`${FEUILLES}&BBOX=${cadre},urn:ogc:def:crs:EPSG::4326`, signal);
  const l = listeDe(r, 'features');
  if (combien({ results: r.numberMatched }, l) > l.length) throw inattendu();
  return new Set(l.map((f) => {
    const p = objet(f.properties) ?? {};
    // Paris, Lyon et Marseille : DVF range les ventes par arrondissement.
    const commune = `${mot(p.code_dep)}${/^[1-9]/.test(mot(p.code_arr)) ? mot(p.code_arr) : mot(p.code_com)}`;
    const cle = `${commune}/${mot(p.com_abs)}${mot(p.section).padStart(2, '0')}`;
    if (!/^\d[\dAB]\d{3}\/\d{3}[0-9A-Z]{2}$/.test(cle)) throw inattendu();
    return cle;
  }));
}

const pgcd = (a, b) => (b ? pgcd(b, a % b) : a);

// Lignes d'une section. Le service répète chaque ligne (trois fois, le 29/11/2026) : on divise par ce qui est
// commun à toutes, pour garder les vrais logements identiques d'une même vente.
async function lignesDvf(section, signal) {
  const compte = new Map();
  for (const x of listeDe(await lire(`${DVF}/mutations/${section}`, signal))) { const k = JSON.stringify(x); compte.set(k, (compte.get(k) ?? 0) + 1); }
  const fois = [...compte.values()].reduce(pgcd, 0) || 1;
  return [...compte].map(([k, n]) => ({ ...JSON.parse(k), fois: n / fois }));
}

// Ventes d'un seul logement, sans local commercial : les seules dont le prix au m² a un sens.
function ventesSeules(lignes, ctx) {
  const parVente = new Map();
  for (const x of lignes) {
    const id = mot(x.id_mutation, 40);
    if (!id) throw inattendu();
    parVente.set(id, [...(parVente.get(id) ?? []), x]);
  }
  return [...parVente.values()].flatMap((l) => {
    const locaux = l.filter((x) => /^[124]$/.test(mot(x.code_type_local)));
    if (!locaux.length || l.some((x) => mot(x.nature_mutation) !== 'Vente')) return [];
    // Un même logement revient sur une ligne par nature de sol : on ne le compte qu'une fois.
    const distincts = new Map();
    for (const x of locaux) {
      const k = [x.id_parcelle, x.code_type_local, x.surface_reelle_bati, x.nombre_pieces_principales, x.lot1_numero, x.lot2_numero].join('|');
      distincts.set(k, Math.max(distincts.get(k) ?? 0, x.fois));
    }
    if ([...distincts.values()].reduce((a, b) => a + b, 0) !== 1) return [];
    const [x] = locaux, type = { 1: 'maison', 2: 'appartement' }[mot(x.code_type_local)];
    const prix = entre(x.valeur_fonciere, 1001, 1e9), surface = entre(x.surface_reelle_bati, 9, 5000), an = annee(mot(x.date_mutation).slice(0, 4));
    const distance = metres(ctx, nombre(x.latitude), nombre(x.longitude));
    return type && prix && surface && an && distance !== null ? [{ type, prix, m2: prix / surface, an, distance }] : [];
  });
}

async function ventesAutour(ctx, signal) {
  const lues = new Map();
  let lu = null;
  for (const rayon of RAYONS) {
    const sections = await sectionsAutour(ctx, rayon, signal);
    if (lu && sections.size > SECTIONS) break;
    const file = [...sections].filter((x) => !lues.has(x));
    // Six appels de front : sans brusquer un service public.
    await Promise.all(Array.from({ length: 6 }, async () => { for (let x = file.shift(); x; x = file.shift()) lues.set(x, await lignesDvf(x, signal)); }));
    const ventes = ventesSeules([...sections].flatMap((x) => lues.get(x)), ctx).filter((v) => v.distance <= rayon);
    const maisons = ventes.filter((v) => v.type === 'maison').length;
    const type = ctx.type ?? (maisons * 2 >= ventes.length ? 'maison' : 'appartement');
    lu = { rayon, type, ventes: ventes.filter((v) => v.type === type) };
    if (lu.ventes.length >= ASSEZ) break;
  }
  const n = lu.ventes.length;
  if (n < MINIMUM) return { rayon: lu.rayon, type: lu.type, nombre: n, assez: false };
  const m2 = croissant(lu.ventes.map((v) => v.m2));
  const ans = [...new Set(lu.ventes.map((v) => v.an))].sort();
  return {
    rayon: lu.rayon, type: lu.type, nombre: n, assez: true,
    mediane: quantile(m2, 0.5), bas: quantile(m2, 0.25), haut: quantile(m2, 0.75),
    bien: quantile(croissant(lu.ventes.map((v) => v.prix)), 0.5),
    annees: ans.map((an) => {
      const l = croissant(lu.ventes.filter((v) => v.an === an).map((v) => v.m2));
      return { an, nombre: l.length, mediane: l.length >= MINIMUM ? quantile(l, 0.5) : null };
    }),
  };
}

// Médianes de toute la commune, calculées par data.gouv.fr sur les cinq ans publiés.
async function ventesCommune(ctx, signal) {
  const code = ctx.codeCommune;
  if (!/^\d[\dAB]\d{3}$/.test(code ?? '')) throw inattendu();
  const mois = listeDe(await lire(`${DVF}/commune/${code}`, signal));
  const dates = mois.map((x) => mot(x.d)).filter((d) => /^\d{4}-\d\d$/.test(d)).sort();
  const parent = mot(mois[0]?.p);
  if (!/^\d{9}$/.test(parent) || !dates.length) throw inattendu();
  const c = listeDe(await lire(`${DVF}/epci/${parent}/communes`, signal)).find((x) => x.c === code);
  if (!c) throw inattendu();
  const un = (nombre_, mediane) => {
    const n = entre(nombre_, 0, 1e7) ?? 0, m = entre(mediane, 1, 1e6);
    return n >= MINIMUM && m ? { nombre: n, mediane: m } : { nombre: n, mediane: null };
  };
  return { debut: dates[0], fin: dates.at(-1), maison: un(c.m, c.m_m), appartement: un(c.a, c.m_a) };
}

export async function prixVentes(ctx, signal) {
  const lectures = { commune: (s) => ventesCommune(ctx, s) };
  if (ctx.echelle !== 'commune') lectures.autour = (s) => ventesAutour(ctx, s);
  return ensemble(lectures, signal, 25000);
}
