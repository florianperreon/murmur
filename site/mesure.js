// Mesure d'audience (PostHog, nuage européen). Sans `posthogKey` dans config.js : rien, aucune requête.
//
// Sans accord : seules les étapes d'ETAPES partent, par une requête écrite ici. Le SDK n'est pas chargé :
//   même en mode sans cookie, il écrit des clés d'essai dans le stockage du navigateur.
// Après « Accepter », sur les pages d'ENREGISTREES seulement : SDK chargé, clics, cartes de chaleur,
//   performances et enregistrement de visite, masqués. Tout ce qui part repasse par `filtrer`.
// Jamais d'adresse, d'e-mail, de texte, de compte : ni `identify`, ni réglage distant.
//
//   import { mesurer } from './mesure.js';
//   mesurer('offre_choisie', { offre: 3, prix: 59.97 }); // étape et valeurs écrites dans ETAPES, sinon écartées

import { config } from './config.js';

const HOTE = 'https://eu.i.posthog.com';
// Un seul fichier figé, tous modules compris, vérifié par son empreinte. Changer de version : recalculer `integrity`
// avec le fichier du paquet npm, mettre à jour la CSP de rapport.html, et relire ce que le SDK envoie.
const SDK = {
  src: 'https://cdn.jsdelivr.net/npm/posthog-js@1.449.2/dist/array.full.no-external.js',
  integrity: 'sha384-YPMk6Xe6CV/eCa+cYSbavSQRxAROrokqam8OdPPP1fu1ruEvT9PADv1UvhYiZoOP',
};

// Les étapes, et pour chacune les seules propriétés et valeurs admises. Jamais de texte libre.
const parmi = (...valeurs) => (v) => valeurs.includes(v);
const offre = (v) => v === 'pro' || (Number.isInteger(v) && v > 0 && v <= 100), moyen = parmi('carte', 'paypal', 'virement'), reponse = parmi('oui', 'peut-être', 'non');
const prix = (v) => nombre(v) && v > 0 && v < 1000, rang = (v) => Number.isInteger(v) && v > 0 && v < 20;
const nombre = (v) => typeof v === 'number' && Number.isFinite(v);
const ETAPES = {
  accueil_vu: {}, analyse_lancee: {}, annonce_collee: {}, photos_envoyees: {}, rapport_vu: {}, tarifs_vus: {},
  verrou_clic: { rang }, offre_choisie: { offre, prix }, moyen_choisi: { offre, prix, moyen }, payer_clic: { offre, prix, moyen },
  revelation_vue: { offre, prix }, reponse_prix: { offre, prix, reponse }, rapport_debloque: { offre, prix },
};
const ENREGISTREES = ['index', 'rapport', 'tarifs', 'commande']; // aucune autre page n'est enregistrée

const PAGE = location.pathname.split('/').pop().replace(/\.html$/, '') || 'index';
const CHEMIN = location.pathname; // celui de l'arrivée, quoi que devienne l'adresse de la page
const ICI = location.origin + CHEMIN; // ni paramètres, ni fragment : l'adresse d'un bien y voyage
const cle = String(config.posthogKey ?? '').trim();
const actif = /^phc_\w{10,}$/.test(cle) && /^https?:$/.test(location.protocol) && !/^(localhost|127\.|\[::1\])/.test(location.hostname);

// ---------- Le choix, gardé sur l'appareil seulement après réponse : 'accord', 'refus', 'rien' ----------
const CHOIX = 'mesure-choix';
let choix = null;
function lireChoix() {
  try { choix = localStorage.getItem(CHOIX); } catch { /* stockage refusé : le choix vaut pour cette page */ }
  if (!['accord', 'refus', 'rien'].includes(choix)) choix = null;
}
function choisir(valeur) {
  choix = valeur;
  try { localStorage.setItem(CHOIX, valeur); } catch { /* sans effet */ }
  appliquer();
}

// ---------- Les étapes, sans cookie ni stockage ----------
/** Compte une étape. Ne bloque et n'échoue jamais. */
export function mesurer(nom, props = {}) {
  if (!actif || choix === 'rien' || !Object.hasOwn(ETAPES, nom)) return;
  const admises = Object.entries(ETAPES[nom]).filter(([p, admise]) => admise(props?.[p])).map(([p]) => [p, props[p]]);
  try {
    fetch(`${HOTE}/i/v0/e/`, {
      method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
      headers: { 'content-type': 'text/plain' }, // comme le SDK : pas de requête préalable, donc rien de perdu en changeant de page
      body: JSON.stringify({
        api_key: cle, event: nom, distinct_id: '$posthog_cookieless',
        properties: {
          ...Object.fromEntries(admises), page: PAGE,
          // Ce que le mode sans cookie demande pour compter une personne par jour, côté serveur.
          $cookieless_mode: true, $host: location.host, $raw_user_agent: navigator.userAgent,
          $process_person_profile: false, $geoip_disable: true,
        },
      }),
    }).catch(() => {});
  } catch { /* sans effet */ }
}

// ---------- Après accord : le SDK ----------
let sdk = null;        // promesse du SDK prêt
let ph = null;         // l'instance
let enMarche = false;  // rien ne part si faux, quoi que fasse le SDK
let arrete = false;    // arrêt définitif pour cette page

const choisies = (o, noms) => Object.fromEntries(noms.filter((n) => o?.[n] !== undefined).map((n) => [n, o[n]]));
const COMMUNES = ['token', 'distinct_id', '$device_id', '$session_id', '$window_id', '$lib', '$lib_version', '$insert_id', '$time', '$is_identified', '$process_person_profile',
  '$device_type', '$browser', '$browser_version', '$os', '$screen_height', '$screen_width', '$viewport_height', '$viewport_width'];
const MESURES = ['LCP', 'CLS', 'FCP', 'INP'];

// Reconstruit chaque envoi à partir d'une liste blanche : ce qui n'y est pas ne part pas.
function filtrer(e) {
  if (!enMarche || !e) return null;
  const p = e.properties ?? {};
  const q = { ...choisies(p, COMMUNES), $current_url: ICI, $host: location.host, $pathname: CHEMIN, $geoip_disable: true };
  if (e.event === '$snapshot') {
    // 4 : adresse de la page. 5 et 6 : réglages et modules, inutiles pour revoir la visite.
    q.$snapshot_data = [].concat(p.$snapshot_data ?? []).filter((x) => x?.type < 5).map((x) => (x.type === 4 ? { ...x, data: { ...choisies(x.data, ['width', 'height']), href: ICI } } : x));
    if (!q.$snapshot_data.length) return null;
    Object.assign(q, choisies(p, ['$snapshot_bytes', '$snapshot_source']));
  } else if (e.event === '$autocapture') {
    const elements = (p.$elements ?? []).map((x) => choisies(x, ['tag_name', 'classes', 'nth_child', 'nth_of_type', 'order']));
    if (!elements.length) return null;
    Object.assign(q, choisies(p, ['$event_type', '$ce_version']), { $elements: elements });
  } else if (e.event === '$$heatmap') {
    const points = Object.values(p.$heatmap_data ?? {}).flat().filter((x) => nombre(x?.x) && nombre(x?.y))
      .map((x) => ({ x: x.x, y: x.y, target_fixed: x.target_fixed === true, type: ['click', 'mousemove', 'rageclick'].includes(x.type) ? x.type : 'click' }));
    if (!points.length) return null;
    q.$heatmap_data = { [ICI]: points };
  } else if (e.event === '$web_vitals') {
    for (const m of MESURES) {
      if (!nombre(p[`$web_vitals_${m}_value`])) continue;
      q[`$web_vitals_${m}_value`] = p[`$web_vitals_${m}_value`];
      q[`$web_vitals_${m}_event`] = { ...choisies(p[`$web_vitals_${m}_event`], ['name', 'value', 'delta', 'rating', 'timestamp']), $current_url: ICI };
    }
  } else return null;
  return { uuid: e.uuid, event: e.event, timestamp: e.timestamp, properties: q };
}

// Attributs gardés dans un enregistrement : la forme de la page, jamais ce qu'elle dit.
const FORME = /^(class|hidden|open|type|rel|rr_\w+|viewbox|d|x|y|x1|x2|y1|y2|cx|cy|r|rx|ry|width|height|points|fill|stroke|stroke-width|xmlns)$/i;
const attribut = (nom, valeur, element) => (FORME.test(nom) || (nom === 'href' && element?.tagName === 'LINK') || nom === '_cssText' ? valeur : '');

// Les champs, la liste de visite et les documents ne comptent pas non plus comme des clics.
const SANS = ['input', 'textarea', 'select', 'label', '#documents', '#visite-liste', '#annonce-collee'];
const ALLUMES = { autocapture: { css_selector_ignorelist: [...SANS, '.mesure'] }, capture_heatmaps: true, capture_performance: { web_vitals: true, network_timing: false, web_vitals_attribution: false } };
const ETEINTS = { autocapture: false, capture_heatmaps: false, capture_performance: false };
const REGLAGES = {
  api_host: HOTE, persistence: 'sessionStorage', // identifiant de visite, jusqu'à la fermeture de l'onglet
  before_send: filtrer, request_batching: false, // rien n'attend dans une file au moment d'une révocation
  advanced_disable_flags: true, disable_external_dependency_loading: true, // aucun réglage distant, aucun script de plus
  save_referrer: false, save_campaign_params: false, disable_capture_url_hashes: true, person_profiles: 'never',
  capture_pageview: false, capture_pageleave: false, capture_exceptions: false, capture_dead_clicks: false, rageclick: false,
  disable_surveys: true, disable_conversations: true, disable_product_tours: true, disable_web_experiments: true, opt_in_site_apps: false,
  enable_recording_console_log: false, debug: false,
  mask_all_text: true, mask_all_element_attributes: true,
  disable_session_recording: true, // jusqu'à startSessionRecording()
  session_recording: {
    maskAllInputs: true, maskInputFn: () => '***', maskTextSelector: '*',
    maskAttributeFn: attribut, maskCapturedNetworkRequestFn: () => ({ name: ICI }),
    // Remplacés par un rectangle vide : champs, images, carte, annonce collée, liste de visite, documents.
    blockSelector: [...SANS, 'img', 'picture', 'video', 'audio', 'canvas', 'iframe', 'object', 'embed', '#carte-boite'].join(', '),
    recordHeaders: false, recordBody: false, recordCrossOriginIframes: false, collectFonts: false, captureJsonLd: false,
  },
};

const autorise = () => actif && choix === 'accord' && !arrete && ENREGISTREES.includes(PAGE);

function chargerSdk() {
  sdk ??= new Promise((ok, non) => {
    const script = Object.assign(document.createElement('script'), { ...SDK, async: true, crossOrigin: 'anonymous', referrerPolicy: 'no-referrer' });
    script.onload = () => (window.posthog?.init ? ok(window.posthog) : non(new Error('posthog')));
    script.onerror = () => { script.remove(); sdk = null; non(new Error('posthog')); }; // bloqueur, panne ou empreinte fausse
    document.head.append(script);
  });
  return sdk;
}

async function demarrer() {
  try {
    const lib = await chargerSdk();
    if (!autorise() || enMarche) return;
    enMarche = true;
    if (!ph) {
      lib.init(cle, { ...REGLAGES, ...ALLUMES });
      ph = lib;
    } else ph.set_config({ ...ALLUMES, disable_persistence: false });
    // Le SDK attendrait du serveur les réglages de l'enregistrement : ils sont fixés ici, rien n'est demandé.
    ph.register({ $session_recording_remote_config: { enabled: true, endpoint: '/s/', cache_timestamp: Date.now(), networkPayloadCapture: {}, canvasRecording: { enabled: false }, sampleRate: null, minimumDurationMilliseconds: null }, $autocapture_disabled_server_side: false });
    ph.startSessionRecording();
  } catch { /* le site marche sans */ }
}

function oublier() {
  try { for (const nom of Object.keys(sessionStorage)) if (nom.startsWith('ph_')) sessionStorage.removeItem(nom); } catch { /* sans effet */ }
}

function arreter() {
  const tournait = enMarche;
  enMarche = false; // d'abord : ce que le SDK garde en réserve ne part plus
  if (tournait) {
    try {
      ph.stopSessionRecording();
      ph.set_config({ ...ETEINTS, disable_persistence: choix !== 'accord' });
    } catch { /* sans effet : plus rien ne part */ }
  }
  if (choix !== 'accord') oublier();
}

function appliquer() {
  if (autorise()) demarrer(); else arreter();
  peindre();
}

// Un PDF choisi ou lâché, ou la fenêtre de connexion ouverte : plus rien n'est enregistré sur cette page, même si on accepte ensuite.
function arreterPage() {
  if (!arrete) { arrete = true; arreter(); peindre(); }
}
function siFichier(e) {
  const fichiers = e.type === 'drop' ? [...(e.dataTransfer?.types ?? [])].includes('Files') : e.target?.type === 'file';
  if (fichiers) arreterPage();
}

// ---------- La bannière, et le lien « Mesure d'audience » du pied de page ----------
let bandeau = null, lien = null, ouvert = false;
function creer(nom, props = {}, ...enfants) {
  const e = Object.assign(document.createElement(nom), props);
  e.append(...enfants);
  return e;
}
const bouton = (textContent, fn) => creer('button', { type: 'button', className: 'mesure-bouton', textContent, onclick: fn });

function repondre(valeur) {
  ouvert = false;
  choisir(valeur);
  (lien ?? document.body).focus({ preventScroll: true });
}

function peindre() {
  if (!bandeau) return;
  const enregistrable = ENREGISTREES.includes(PAGE);
  bandeau.hidden = !(ouvert || (choix === null && enregistrable));
  document.documentElement.style.setProperty('scroll-padding-bottom', bandeau.hidden ? '' : `${bandeau.offsetHeight + 16}px`);
  document.body.style.setProperty('padding-bottom', bandeau.hidden ? '' : `${bandeau.offsetHeight + 16}px`);
  if (bandeau.hidden) return;
  bandeau.querySelector('.mesure-etat').textContent = !ouvert ? '' : {
    accord: arrete ? 'Vous avez accepté. Arrêté sur cette page : un fichier ou la fenêtre de connexion y a été ouvert.' : enregistrable ? 'Vous avez accepté.' : 'Vous avez accepté. Cette page n’est jamais enregistrée.',
    refus: 'Vous avez refusé. Seules des étapes sont comptées, sans cookie.', rien: 'Rien n’est mesuré.',
  }[choix] ?? 'Vous n’avez pas répondu : seules des étapes sont comptées, sans cookie.';
  bandeau.querySelector('.mesure-plus').hidden = !ouvert;
}

function monter() {
  document.head.append(creer('link', { rel: 'stylesheet', href: new URL('mesure.css', import.meta.url).href }));
  const titre = creer('h2', { id: 't-mesure', tabIndex: -1, textContent: 'Pouvons-nous enregistrer votre visite ?' });
  bandeau = creer('section', { className: 'mesure ph-no-capture', hidden: true }, creer('div', { className: 'mesure-page' },
    creer('div', {}, titre,
      creer('p', {}, 'Avec votre accord, PostHog (Union européenne) reçoit vos clics, des cartes de chaleur, les performances de la page et l’enregistrement de votre visite, textes, champs et images masqués. Jamais vos documents, vos photos ni votre compte. Sinon, seules des étapes sont comptées, sans cookie. ',
        creer('a', { href: 'legal.html#audience', target: '_blank', textContent: 'En savoir plus' })),
      creer('p', { className: 'mesure-etat' })),
    creer('div', { className: 'mesure-choix' }, bouton('Refuser', () => repondre('refus')), bouton('Accepter', () => repondre('accord')),
      creer('div', { className: 'mesure-plus', hidden: true }, bouton('Ne rien mesurer', () => repondre('rien')), bouton('Fermer', () => { ouvert = false; peindre(); lien.focus(); })))));
  bandeau.setAttribute('aria-labelledby', 't-mesure');
  document.body.append(bandeau);

  const pied = document.querySelector('.pied-liens');
  lien = bouton('Mesure d’audience', () => { ouvert = true; peindre(); titre.focus({ preventScroll: true }); });
  lien.className = 'mesure-lien';
  pied?.append(' ', lien);
  addEventListener('resize', peindre);
}

// ---------- Étapes vues sur la page elle-même, sans lire aucun contenu ----------
const observer = (cible, options, fn) => cible && new MutationObserver(fn).observe(cible, { attributes: true, ...options });

function observerPage() {
  if (PAGE === 'index') mesurer('accueil_vu');
  if (PAGE === 'rapport') {
    const lance = () => document.body.dataset.etat === 'lecture' && mesurer('analyse_lancee');
    observer(document.body, { attributeFilter: ['data-etat'] }, lance);
    lance();
  }
  const annonce = document.getElementById('annonce-collee');
  let collee = false;
  // Le formulaire des critères ne s'affiche qu'une fois un texte d'annonce lu.
  observer(annonce, { subtree: true, attributeFilter: ['hidden'] }, () => {
    if (collee || annonce.hidden || !annonce.querySelector('form:not([hidden])')) return;
    collee = true;
    mesurer('annonce_collee');
  });
  if (PAGE === 'diagnostic' && config.supabaseUrl && config.supabaseKey && !history.state?.merci) { // ni démo, ni confirmation revue
    const merci = document.getElementById('merci');
    let vue = false;
    observer(merci, { attributeFilter: ['hidden'] }, () => { if (!vue && !merci.hidden) { vue = true; mesurer('photos_envoyees'); } });
  }
}

if (actif) {
  lireChoix();
  arrete = Boolean(document.getElementById('connexion')); // déjà ouverte
  addEventListener('connexion-ouverte', arreterPage);
  for (const nom of ['change', 'drop']) window.addEventListener(nom, siFichier, true);
  addEventListener('storage', (e) => { if (e.key === CHOIX || e.key === null) { lireChoix(); appliquer(); } }); // répondu dans un autre onglet
  addEventListener('pageshow', (e) => { if (e.persisted) { lireChoix(); appliquer(); } });
  monter();
  observerPage();
  appliquer();
}
