// Carte du quartier : Leaflet et le Plan IGN, chargés seulement quand on arrive à « Autour du bien ».
// Les textes des repères viennent des sources : toujours un élément avec textContent, jamais du HTML.

// Un seul fichier figé, vérifié par son empreinte. Changer de version : recalculer `integrity` avec
// `openssl dgst -sha384 -binary leaflet.js | base64 -w0`.
const LEAFLET = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet';
const EMPREINTES = {
  js: 'sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH',
  css: 'sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H',
};
// Géoplateforme (IGN) : service ouvert, sans clé, Plan IGN sous Licence Ouverte 2.0, outre-mer compris.
const TUILES = 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&FORMAT=image/png&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}';
const DELAI = 12000;

export function ajouter(balise, champs) {
  return new Promise((reussi, rate) => {
    const e = Object.assign(document.createElement(balise), champs, { crossOrigin: 'anonymous' });
    const minuteur = setTimeout(() => { e.remove(); rate(new Error('Délai dépassé')); }, DELAI);
    e.onload = () => { clearTimeout(minuteur); reussi(); };
    e.onerror = () => { clearTimeout(minuteur); e.remove(); rate(new Error('Pas de réponse')); };
    document.head.append(e);
  });
}
let chargement;
function charger() {
  chargement ??= Promise.all([
    ajouter('link', { rel: 'stylesheet', href: `${LEAFLET}.css`, integrity: EMPREINTES.css }),
    ajouter('script', { src: `${LEAFLET}.js`, integrity: EMPREINTES.js }),
  ]).then(() => window.L).catch((e) => { chargement = null; throw e; });
  return chargement;
}

let carte, calque;

/**
 * Dessine la carte dans `boite`, centrée sur le bien. `surFond(marche)` : le fond IGN répond, ou non.
 * Rend `ajouterSites(liste)`. Rejette si Leaflet ne se charge pas ; rend null si `signal` est annulé entre-temps.
 */
export async function dessinerCarte(boite, { lat, lon, echelle }, { signal, surFond }) {
  const L = await charger();
  if (signal.aborted) return null;
  if (!carte) {
    const anime = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Au doigt, la page doit continuer à défiler : la carte se déplace à deux doigts.
    carte = L.map(boite, { scrollWheelZoom: false, dragging: !L.Browser.mobile, zoomControl: false, zoomAnimation: anime, fadeAnimation: anime, markerZoomAnimation: anime, minZoom: 6, maxZoom: 19 });
    L.control.zoom({ zoomInTitle: 'Zoomer', zoomOutTitle: 'Dézoomer' }).addTo(carte);
    carte.attributionControl.setPrefix('<a href="https://leafletjs.com/" target="_blank" rel="noopener noreferrer">Leaflet</a>');
    const fond = L.tileLayer(TUILES, { maxZoom: 19, crossOrigin: 'anonymous', attribution: 'Fond : <a href="https://www.ign.fr/" target="_blank" rel="noopener noreferrer">IGN</a>, Plan IGN (Géoplateforme)' }).addTo(carte);
    fond.on('tileerror', () => surFond(false));
    fond.on('tileload', () => surFond(true));
    calque = L.layerGroup().addTo(carte);
  }
  calque.clearLayers();
  carte.invalidateSize();
  carte.setView([lat, lon], echelle === 'commune' ? 13 : 15);
  const repere = (position, options, texte) => {
    const etiquette = document.createElement('span');
    etiquette.textContent = texte;
    L.circleMarker(position, options).bindTooltip(etiquette).addTo(calque);
  };
  const style = getComputedStyle(document.documentElement);
  const couleur = (nom) => style.getPropertyValue(nom).trim();
  if (echelle !== 'commune') L.circle([lat, lon], { radius: 500, color: couleur('--trace'), weight: 1.5, fillOpacity: 0.04, dashArray: '4 4', interactive: false }).addTo(calque);
  repere([lat, lon], { radius: 9, color: couleur('--encre'), weight: 3, fillColor: couleur('--bien'), fillOpacity: 1 }, { adresse: 'Le bien', rue: 'La rue', commune: 'La commune' }[echelle]);
  return (sites) => {
    if (signal.aborted) return;
    for (const s of sites) repere([s.lat, s.lon], { radius: 6, color: couleur('--carte'), weight: 1.5, fillColor: couleur('--urgent'), fillOpacity: 0.9 }, `Ancien site : ${s.nom}`);
  };
}
