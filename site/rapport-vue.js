// La vue 3D du bien, dans sa fiche : bâtiments de la BD TOPO et Plan IGN (Géoplateforme), dessinés avec MapLibre.
// Aucun autre service : l'IGN reçoit la position du bien, jsDelivr le nom du fichier. Sans WebGL, sans
// MapLibre ou en économie de données : le Plan IGN en images.
import { lire } from './contexte.js';
import { ajouter } from './rapport-carte.js';
import { nombre } from './rapport-sources.js';

const $ = (id) => document.getElementById(id);
// Un seul fichier figé, vérifié par son empreinte. Changer de version : la recalculer (voir rapport-carte.js), et la CSP.
const MAPLIBRE = {
  src: 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.0/dist/maplibre-gl.js',
  integrity: 'sha384-5+cfbwT0iiub6VsQAdn6yz16nr6sDiQoHx6tm4O8OVYXHYOxcffFmCJBL0dgdvGp',
};
const IGN = 'https://data.geopf.fr', PROTOCOLE = 'ign://geopf';
const PLAN = (z, x, y) => `${IGN}/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&FORMAT=image/png&TILEMATRIXSET=PM&TILEMATRIX=${z}&TILEROW=${y}&TILECOL=${x}`;
const AUTOUR = 145;   // mètres de bâtiments dessinés de chaque côté
const PROCHE = 20;    // au-delà, le bâtiment le plus proche n'est pas désigné
const RELIEF = { pitch: 45, bearing: -25 }, DESSUS = { pitch: 0, bearing: 0 };
const CADRE = { padding: { top: 40, bottom: 0, left: 0, right: 0 } }; // le bien, sous sa légende
const VOL = new URLSearchParams(location.search).has('vol');
const VIDE = { type: 'FeatureCollection', features: [] };
const LEGENDES = { adresse: 'Point de l’adresse', rue: 'Un point de la rue', commune: 'La commune' };
const SOURCE = 'Plan IGN et BD TOPO (IGN).';

const A_VERIFIER = ' En couleur : le bâtiment où tombe l’adresse, ou le plus proche. Ce n’est peut-être pas le logement.';

let carte = null, tours = null, arrivee = null, vie = null, chargement;
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// MapLibre lirait les tuiles dans un worker, avec l'adresse du site en référent : elles passent par ici.
async function tuile({ url }, arret) {
  const r = await fetch(url.replace(PROTOCOLE, IGN), { signal: arret.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return { data: await r.arrayBuffer() };
}
const charger = () => (chargement ??= ajouter('script', MAPLIBRE).then(() => {
  window.maplibregl.addProtocol('ign', tuile);
  return window.maplibregl;
}).catch((e) => { chargement = null; throw e; }));
function webgl() {
  try { return Boolean(document.createElement('canvas').getContext('webgl2')); } catch { return false; }
}

// --- Les bâtiments ---
/** Distance en mètres du point à un contour ; 0 s'il est dedans. */
function ecart({ lat, lon }, geometrie) {
  const kx = 111320 * Math.cos(lat * Math.PI / 180), ky = 110574;
  let min = Infinity, dedans = false;
  for (const polygone of geometrie.type === 'Polygon' ? [geometrie.coordinates] : geometrie.coordinates) {
    const p = polygone[0].map(([x, y]) => [(x - lon) * kx, (y - lat) * ky]);
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ax, ay] = p[j], [bx, by] = p[i], dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
      min = Math.min(min, Math.hypot(ax + t * dx, ay + t * dy));
      if ((ay > 0) !== (by > 0) && ax - ay * dx / dy > 0) dedans = !dedans;
    }
  }
  return dedans ? 0 : min;
}

function milieu(geometrie) {
  const p = (geometrie.type === 'Polygon' ? [geometrie.coordinates] : geometrie.coordinates).flatMap((x) => x[0]);
  return [0, 1].map((i) => { const v = p.map((x) => x[i]); return (Math.min(...v) + Math.max(...v)) / 2; });
}

/** { autres, bien, dit }. Sans hauteur publiée, un bâtiment reste à plat : elle n'est pas devinée. */
async function batiments(ctx, signal) {
  const dLat = AUTOUR / 110574, dLon = dLat / Math.cos(ctx.lat * Math.PI / 180);
  const cadre = [ctx.lat - dLat, ctx.lon - dLon, ctx.lat + dLat, ctx.lon + dLon].map((v) => v.toFixed(5));
  const r = await lire(`${IGN}/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:batiment&SRSNAME=EPSG:4326&OUTPUTFORMAT=application/json&PROPERTYNAME=hauteur,etat_de_l_objet,usage_1,construction_legere,geometrie&COUNT=500&BBOX=${cadre},urn:ogc:def:crs:EPSG::4326`, signal);
  if (!Array.isArray(r?.features)) throw new Error('Réponse inattendue');
  const tous = r.features.filter((f) => /^(Multi)?Polygon$/.test(f?.geometry?.type) && f.properties?.etat_de_l_objet !== 'En projet').map((f) => ({
    type: 'Feature', geometry: f.geometry, properties: { h: Math.max(0, Math.min(nombre(f.properties.hauteur) ?? 0, 350)) },
    habitable: !f.properties.construction_legere && f.properties.usage_1 !== 'Annexe',
  }));
  let bien = null, dit = LEGENDES[ctx.echelle];
  if (ctx.echelle === 'adresse') {
    const [proche] = tous.filter((f) => f.habitable).map((f) => ({ f, d: ecart(ctx, f.geometry) })).sort((a, b) => a.d - b.d);
    if (proche && proche.d <= PROCHE) { bien = proche.f; dit = proche.d ? 'Bâtiment le plus proche' : 'Bâtiment à cette adresse'; }
  }
  return { autres: tous.filter((f) => f !== bien), bien, dit };
}

// --- Le fond, aux couleurs de la charte ---
function style() {
  const charte = getComputedStyle(document.documentElement), c = (nom) => charte.getPropertyValue(nom).trim();
  const large = (a, b) => ['interpolate', ['exponential', 1.5], ['zoom'], 13, a, 18, b];
  const plan = (id, couche, type, paint, plus) => ({ id, type, source: 'plan', 'source-layer': couche, paint, ...plus });
  const rues = (n) => ['', '_sup'].flatMap((x) => [
    plan(`bord${x}${n}`, `routier_route${x}`, 'line', { 'line-color': c('--trait'), 'line-width': large(2, 18) }, { layout: { 'line-cap': 'round', 'line-join': 'round' } }),
    plan(`rue${x}${n}`, `routier_route${x}`, 'line', { 'line-color': c('--carte'), 'line-width': large(1, 15) }, { layout: { 'line-cap': 'round', 'line-join': 'round' } }),
  ]);
  return {
    version: 8, glyphs: `${PROTOCOLE}/annexes/ressources/vectorTiles/fonts/{fontstack}/{range}.pbf`,
    sources: {
      plan: { type: 'vector', tiles: [`${PROTOCOLE}/tms/1.0.0/PLAN.IGN/{z}/{x}/{y}.pbf`], minzoom: 11, maxzoom: 18 },
      autres: { type: 'geojson', data: VIDE }, bien: { type: 'geojson', data: VIDE }, point: { type: 'geojson', data: VIDE },
    },
    light: { anchor: 'viewport', intensity: 0.35, position: [1.4, 215, 35] },
    layers: [
      { id: 'papier', type: 'background', paint: { 'background-color': c('--fond') } },
      plan('vert', 'ocs_vegetation_surf', 'fill', { 'fill-color': c('--ok'), 'fill-opacity': 0.09 }),
      plan('ville', 'bati_zone_surf', 'fill', { 'fill-color': c('--trait'), 'fill-opacity': 0.55 }, { maxzoom: 15 }),
      plan('eau', 'hydro_surf', 'fill', { 'fill-color': c('--trace'), 'fill-opacity': 0.2 }, { filter: ['!=', ['get', 'symbo'], 'ZONE_D_ESTRAN'] }),
      plan('ruisseau', 'hydro_reseau', 'line', { 'line-color': c('--trace'), 'line-opacity': 0.3, 'line-width': 1.5 }),
      plan('chemin', 'routier_chemin', 'line', { 'line-color': c('--trait'), 'line-dasharray': [2, 2] }),
      ...rues(''),
      plan('fer', 'ferre', 'line', { 'line-color': c('--contour'), 'line-opacity': 0.6 }),
      plan('plat', 'bati_surf', 'fill', { 'fill-color': c('--carte'), 'fill-outline-color': c('--trait') }, { filter: ['in', 'BATI', ['get', 'symbo']] }),
      { id: 'emprise', type: 'fill', source: 'bien', paint: { 'fill-color': c('--bien'), 'fill-opacity': 0.25 } },
      { id: 'contour', type: 'line', source: 'bien', paint: { 'line-color': c('--bien'), 'line-width': 2.5 } },
      { id: 'autres', type: 'fill-extrusion', source: 'autres', paint: { 'fill-extrusion-color': c('--carte'), 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 13.5, 0, 15.2, 0.8] } },
      { id: 'bien', type: 'fill-extrusion', source: 'bien', paint: { 'fill-extrusion-color': c('--bien'), 'fill-extrusion-height': ['get', 'h'] } },
      { id: 'point', type: 'circle', source: 'point', paint: { 'circle-radius': 8, 'circle-color': c('--bien'), 'circle-stroke-color': c('--carte'), 'circle-stroke-width': 3 } },
      plan('noms', 'toponyme_routier_odonyme_lin', 'symbol', { 'text-color': c('--doux'), 'text-halo-color': c('--fond'), 'text-halo-width': 1.5 },
        { layout: { 'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'nom_desabrege'], ['get', 'nom_gauche'], ''], 'text-size': 11, 'text-max-angle': 30, 'text-font': ['Source Sans Pro Regular'] } }),
    ],
  };
}

function creerCarte(maplibregl, boite, camera) {
  const doigt = matchMedia('(pointer: coarse)').matches;
  // Au doigt, la page doit continuer à défiler : la vue ne bouge que par ses deux boutons.
  carte = new maplibregl.Map({
    container: boite, style: style(), ...camera, minZoom: 11, maxZoom: 19, attributionControl: false, scrollZoom: false, trackResize: false,
    dragPan: !doigt, dragRotate: !doigt, touchZoomRotate: false, touchPitch: false, doubleClickZoom: !doigt,
    pixelRatio: Math.min(devicePixelRatio || 1, 2), fadeDuration: calme() ? 0 : 300,
    locale: { 'Map.Title': 'Vue du quartier. Flèches : déplacer. Maj et flèches : tourner.' },
  });
  carte.on('error', () => {}); // une tuile en panne laisse le papier ; le reste se dessine
  carte.on('sourcedata', (e) => { if (e.sourceId === 'plan' && e.tile?.state === 'loaded') carte.fondLu = true; });
  carte.on('mousedown', () => { arrivee = null; carte.stop(); });
}

// Cachée (impression), la vue garde sa taille : MapLibre la croirait plus grande et chargerait d'autres morceaux.
new ResizeObserver(([e]) => { if (e.contentRect.width) carte?.resize(); }).observe($('vue-carte'));

// --- Le plan en images, quand la 3D n'est pas possible ---
function enImages(ctx, signal) {
  const z = ctx.echelle === 'commune' ? 13 : 17, n = 2 ** z, rad = ctx.lat * Math.PI / 180;
  const x = (ctx.lon + 180) / 360 * n, y = (1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2 * n;
  const plan = document.createElement('div');
  plan.className = 'vue-plan';
  let restent = 0;
  for (let i = Math.floor(x) - 2; i <= Math.floor(x) + 2; i++) for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) {
    const img = new Image(256, 256);
    restent++;
    img.alt = '';
    img.style.left = `calc(50% + ${Math.round((i - x) * 256)}px)`;
    img.style.top = `calc(50% + ${Math.round((j - y) * 256)}px)`;
    img.onerror = () => { img.remove(); if (!--restent && !signal.aborted) cacherVue(); };
    img.src = PLAN(z, i, j);
    plan.append(img);
  }
  plan.append(Object.assign(document.createElement('i'), { className: 'vue-point' }));
  $('vue-carte').replaceChildren(plan);
  $('vue-choix').hidden = true;
  $('vue-legende').textContent = LEGENDES[ctx.echelle];
  $('vue-source').textContent = 'Plan IGN.';
}

function choisir(nom) {
  for (const b of $('vue-choix').children) b.setAttribute('aria-pressed', String(b.dataset.vue === nom));
}
$('vue-choix').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || !carte) return;
  clearTimeout(tours);
  if (arrivee) { const fin = arrivee; arrivee = null; carte.jumpTo(fin); }
  choisir(b.dataset.vue);
  carte.easeTo({ ...(b.dataset.vue === '3d' ? RELIEF : DESSUS), duration: calme() ? 0 : 900 });
});

// Un clic sur la vue ouvre le bien dans Google Maps. Ni un glisser, ni le double-clic qui zoome : d'où l'attente.
let appui = null, ouverture;
$('vue-carte').addEventListener('pointerdown', (e) => { appui = { x: e.clientX, y: e.clientY }; });
$('vue-carte').addEventListener('click', (e) => {
  clearTimeout(ouverture);
  if (e.button || e.detail > 1 || !appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 4) return;
  ouverture = setTimeout(() => $('google-maps').click(), 300);
});

export function cacherVue() {
  vie?.abort();
  arrivee = null;
  $('vue-mentions').open = false;
  clearTimeout(tours);
  clearTimeout(ouverture);
  $('vue').hidden = true;
}

/** Montre le bien `ctx` ({ lat, lon, echelle }). N'échoue jamais : sans image, la fiche se passe de vue. */
export async function montrerVue(ctx) {
  cacherVue();
  if (nombre(ctx.lat) === null || nombre(ctx.lon) === null) return;
  const { signal } = vie = new AbortController();
  const commune = ctx.echelle === 'commune', centre = [ctx.lon, ctx.lat];
  const camera = { center: centre, zoom: commune ? 13 : 16.5, ...(commune ? DESSUS : RELIEF) };
  $('google-maps').href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ctx.libelle)}`;
  $('vue').hidden = false;
  $('vue-legende').textContent = LEGENDES[ctx.echelle];
  $('vue-source').textContent = SOURCE;
  $('vue').classList.toggle('sans-point', commune);
  $('vue-choix').hidden = commune;
  choisir('3d');
  try {
    if (navigator.connection?.saveData || !webgl()) throw new Error('3D impossible ici');
    const maplibregl = await charger();
    if (signal.aborted) return;
    if (!carte?.getCanvas().isConnected) {
      carte?.remove();
      $('vue-carte').replaceChildren();
      creerCarte(maplibregl, $('vue-carte'), camera);
      await new Promise((ok) => { carte.once('style.load', ok); });
    } else { carte.stop(); carte.resize(); carte.jumpTo({ ...camera, ...CADRE }); }
  } catch {
    if (!signal.aborted) enImages(ctx, signal);
    return;
  }
  if (signal.aborted) return;
  const poser = (nom, ...f) => carte.getSource(nom).setData({ ...VIDE, features: f });
  poser('autres'); poser('bien');
  poser('point', ...(commune ? [] : [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: centre } }]));
  if (commune) return;
  const fin = { ...camera, ...CADRE };
  try {
    const { autres, bien, dit } = await batiments(ctx, signal);
    if (signal.aborted) return;
    poser('autres', ...autres);
    if (bien) { poser('bien', bien); poser('point'); $('vue-source').textContent = SOURCE + A_VERIFIER; fin.center = milieu(bien.geometry); }
    $('vue-legende').textContent = dit;
  } catch {
    if (signal.aborted) return;
    $('vue-legende').textContent = 'Bâtiments indisponibles';
    $('vue-source').textContent = 'Plan IGN. Bâtiments en 3D indisponibles : la source ne répond pas.';
    // Ni fond ni bâtiments : rien à montrer.
    carte.once('idle', () => { if (!signal.aborted && !carte.fondLu) cacherVue(); });
    return;
  }
  // Un seul mouvement, court, une fois la vue posée.
  const tourner = () => { if (!calme()) tours = setTimeout(() => carte.easeTo({ bearing: RELIEF.bearing + 24, duration: 4500 }), 1200); };
  if (!VOL || calme()) { carte.jumpTo(fin); tourner(); return; }
  // Essai « arrivée sur le bien » (rapport.html?vol=1#…) : de la ville vue du dessus au bien, une fois le scan fermé.
  carte.jumpTo({ ...fin, zoom: 12.8, pitch: 0, bearing: 70 });
  arrivee = fin;
  tours = setTimeout(async () => {
    if ($('scan').open) await new Promise((ok) => { $('scan').addEventListener('close', ok, { once: true }); });
    if (signal.aborted || arrivee !== fin) return;
    carte.once('moveend', () => { if (arrivee === fin) { arrivee = null; tourner(); } });
    carte.flyTo({ ...fin, duration: 5200, curve: 1.25 });
  }, 500);
}
