// Lit un PDF dans le navigateur : texte (pdf.js), puis reconnaissance de caractères (Tesseract)
// pour les pages scannées. Aucun DOM hors d'un canvas jamais affiché, aucune conservation.
//
// Rien du document ne sort :
// - les bibliothèques sont téléchargées avant d'ouvrir le document, depuis une adresse à version
//   figée, et refusées si leur empreinte diffère (fetch { integrity }, refait par le navigateur) ;
// - elles tournent dans des workers créés à partir de ces octets vérifiés, à qui l'on retire d'abord
//   tout accès au réseau et au stockage (SANS_RESEAU) ;
// - Tesseract reçoit sa langue et son moteur déjà chargés : il n'a rien à télécharger, rien à garder.
// Rien du document ne s'exécute : ni JavaScript, ni formulaire, ni lien, ni annotation (jamais lus ni
// dessinés), pas d'eval pour les polices (isEvalSupported), pas de police confiée au système
// (disableFontFace). pdf.js 3.11.174 a une faille connue (GHSA-wgrm-67xf-hhpq) : 4.10.38 ne l'a pas.

const NPM = 'https://cdn.jsdelivr.net/npm/';
// Empreintes calculées le 28/11/2026 et comparées aux paquets de registry.npmjs.org : identiques.
const BIBLIOTHEQUES = {
  pdf: ['pdfjs-dist@4.10.38/legacy/build/pdf.min.mjs', 'sha384-z/XbAtvhBXJoK+yvYimnFuTCF6/2wTCDSIFD09/HtIfwFtvDKOMdAe5Z3wOChkmW'],
  pdfWorker: ['pdfjs-dist@4.10.38/legacy/build/pdf.worker.min.mjs', 'sha384-vbNBYP03jHFPlgtK4qSXtazEmGfmpTWlSsfq9OiU20MroW/Q9TbaEXiM7PpeWg+6'],
  ocr: ['tesseract.js@7.0.0/dist/tesseract.esm.min.js', 'sha384-fDdNU3AFf+hEiUiSjD96lSEFawtCYOWQFSrFyHZOkX2jhwuUQKiSOAgWNfuKg4B6'],
  ocrWorker: ['tesseract.js@7.0.0/dist/worker.min.js', 'sha384-iUyp1FxLBc4DYaSwxT1/G6elMdSh3vvQffNSmMiySoXDpk2XfS9ZcM4RjPSiqiw3'],
  ocrMoteur: ['tesseract.js-core@7.0.0/tesseract-core-simd-lstm.wasm.js', 'sha384-1PHRxr8cs/w6IDh6HZYHEHS+Li9cfjahWYKnioD1xvjs7wZD20qpwhD2+ZvhDmHU'],
  ocrMoteurSimple: ['tesseract.js-core@7.0.0/tesseract-core-lstm.wasm.js', 'sha384-ljppwjVnA7rpAU/v9enQiR6pXDStaEAYw9I+7ddiEynJcmDNnjHCmcvizBeO3cSA'],
  ocrFrancais: ['@tesseract.js-data/fra@1.0.0/4.0.0_best_int/fra.traineddata.gz', 'sha384-17mFcIab6O9tDbGEStxwnT8sNuUpPvMJ4a3PAfC3QNRobMzxAsQECc4h+tHWGcFK'],
};

export const LIMITES = {
  fichiers: 15, octets: 25 * 1024 * 1024, pages: 60, pagesScan: 12,
  elements: 20000, lignesPage: 1200, caracteresLigne: 600,
  pixelsCanvas: 5e6, pixelsImage: 4e7,
  ouverture: 20000, page: 15000, dessin: 30000, reconnaissance: 90000, telechargement: 60000, // ms
};

// Codes : annule, taille, pas-pdf, vide, chiffre, abime, trop-long, bibliotheque.
export class ErreurLecture extends Error {
  constructor(code) { super(code); this.name = 'ErreurLecture'; this.code = code; }
}

// Passe avant la bibliothèque, dans le worker. « importScripts » reste une fonction : le moteur s'en
// sert pour savoir qu'il est dans un worker.
const SANS_RESEAU = `(() => {
  const refus = () => { throw new Error('réseau coupé'); };
  for (const nom of ['fetch', 'XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'WebTransport', 'EventSource', 'importScripts',
    'indexedDB', 'caches', 'cookieStore', 'BroadcastChannel', 'Worker', 'SharedWorker', 'RTCPeerConnection', 'Notification']) {
    const regle = { get: () => nom === 'importScripts' ? refus : undefined, set: () => {}, configurable: nom === 'fetch' };
    for (let o = self; o; o = Object.getPrototypeOf(o)) if (o === self || Object.prototype.hasOwnProperty.call(o, nom)) {
      try { Object.defineProperty(o, nom, regle); } catch { /* déjà verrouillé */ }
    }
  }
})();
`;

function arreter(signal) { if (signal?.aborted) throw new ErreurLecture('annule'); }

// Attend une promesse, avec délai maximal et annulation. Ne l'interrompt pas : à l'appelant de couper son worker.
function attendre(promesse, delai, signal, code = 'trop-long') {
  return new Promise((ok, ko) => {
    const finir = (f, v) => { clearTimeout(minuteur); signal?.removeEventListener('abort', couper); f(v); };
    const couper = () => finir(ko, new ErreurLecture('annule'));
    const minuteur = setTimeout(() => finir(ko, new ErreurLecture(code)), delai);
    if (signal?.aborted) return couper();
    signal?.addEventListener('abort', couper);
    promesse.then((v) => finir(ok, v), (e) => finir(ko, e));
  });
}

const deja = new Map(); // nom -> octets vérifiés, gardés le temps de la page
async function bibliotheque(nom, signal) {
  if (deja.has(nom)) return deja.get(nom);
  const [chemin, integrity] = BIBLIOTHEQUES[nom];
  const arret = new AbortController();
  const promesse = fetch(NPM + chemin, { integrity, mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', signal: arret.signal })
    .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); });
  promesse.catch(() => {});
  try {
    const octets = await attendre(promesse, LIMITES.telechargement, signal, 'bibliotheque');
    deja.set(nom, octets);
    return octets;
  } catch (e) {
    arret.abort();
    throw e instanceof ErreurLecture ? e : new ErreurLecture('bibliotheque');
  }
}

const enBlob = (...morceaux) => URL.createObjectURL(new Blob(morceaux, { type: 'text/javascript' }));
const modules = new Map();
async function module(nom, signal) {
  if (!modules.has(nom)) {
    const url = enBlob(await bibliotheque(nom, signal));
    try { modules.set(nom, await import(url)); } catch { throw new ErreurLecture('bibliotheque'); } finally { URL.revokeObjectURL(url); }
  }
  return modules.get(nom);
}

// ---------- Texte d'une page, en lignes ----------

// Regroupe les éléments posés à la même hauteur : une rangée de tableau devient une ligne.
function enLignes(elements, vue) {
  const t = vue.transform;
  const poses = elements.flatMap(({ str, transform: e, width }) => {
    if (!str?.trim() || !e) return [];
    const x = t[0] * e[4] + t[2] * e[5] + t[4], y = t[1] * e[4] + t[3] * e[5] + t[5];
    const h = Math.hypot(t[0] * e[2] + t[2] * e[3], t[1] * e[2] + t[3] * e[3]) || 10;
    return Number.isFinite(x) && Number.isFinite(y) ? [{ s: str, x, y, h: Math.min(h, 60), l: Math.abs(width) || 0 }] : [];
  }).sort((a, b) => a.y - b.y || a.x - b.x);
  const rangees = [];
  for (const p of poses) {
    const r = rangees.at(-1);
    if (r && Math.abs(p.y - r.y) <= Math.max(2, 0.4 * Math.min(p.h, r.h))) r.els.push(p);
    else rangees.push({ y: p.y, h: p.h, els: [p] });
  }
  return rangees.slice(0, LIMITES.lignesPage).map(({ els }) => {
    let texte = '', fin = null;
    for (const p of els.sort((a, b) => a.x - b.x)) {
      const trou = fin === null ? 0 : p.x - fin;
      texte += (texte && trou > 1.6 * p.h ? '   ' : texte && trou > 0.12 * p.h ? ' ' : '') + p.s;
      fin = p.x + p.l;
    }
    // x, fin, largeur : la place de la ligne, pour les pages en colonnes (contrat).
    return { t: nettoyer(texte), doute: false, x: Math.round(els[0].x), fin: Math.round(fin), largeur: Math.round(vue.width) };
  }).filter((l) => l.t.length > 1);
}

// Retire les caractères de contrôle et d'inversion d'écriture, qui tromperaient la lecture à l'écran.
function nettoyer(texte) {
  return texte.slice(0, LIMITES.caracteresLigne)
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f​-‏‪-‮⁠-⁩﻿]/g, '')
    .replace(/[\t\n  -  ]/g, ' ').replace(/ {4,}/g, '   ').trim();
}

async function textePage(page, signal) {
  const flux = page.streamTextContent({ includeMarkedContent: false }).getReader();
  const elements = [];
  let partielle = false;
  try {
    for (;;) {
      const { value, done } = await attendre(flux.read(), LIMITES.page, signal);
      if (done) break;
      elements.push(...value.items);
      if (elements.length > LIMITES.elements) { partielle = true; flux.cancel(new Error('limite')).catch(() => {}); break; }
    }
  } catch (e) { flux.cancel(new Error('arrêt')).catch(() => {}); throw e; }
  return { lignes: enLignes(elements.slice(0, LIMITES.elements), page.getViewport({ scale: 1 })), partielle };
}

// ---------- Reconnaissance de caractères ----------

// Tesseract 7.0.0 ne sait recevoir sa langue que par téléchargement (passée en octets, il se trompe de
// nom de fichier). Le réseau étant coupé, on lui laisse un faux « fetch » qui ne connaît que ces octets.
function langueEmbarquee(octets) {
  let binaire = '';
  for (let i = 0; i < octets.length; i += 32768) binaire += String.fromCharCode(...octets.subarray(i, i + 32768));
  return `(() => {
    const langue = '${btoa(binaire)}';
    Object.defineProperty(self, 'fetch', { configurable: false, value: async (u) => {
      if (!/\\/fra\\.traineddata\\.gz$/.test(String(u))) throw new Error('réseau coupé');
      return new Response(Uint8Array.from(atob(langue), (c) => c.charCodeAt(0)));
    } });
  })();\n`;
}

// Vrai si le navigateur sait faire du calcul vectoriel (petit module WebAssembly à valider).
const simd = () => WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));

async function lecteurDeScan(signal, suivre) {
  suivre();
  const moteur = simd() ? 'ocrMoteur' : 'ocrMoteurSimple';
  const [m, w, c, fra] = [await module('ocr', signal), await bibliotheque('ocrWorker', signal), await bibliotheque(moteur, signal), await bibliotheque('ocrFrancais', signal)];
  const url = enBlob(SANS_RESEAU, langueEmbarquee(new Uint8Array(fra)), c, '\n;\n', w);
  const creation = (m.createWorker ?? m.default.createWorker)('fra', 1, {
    workerPath: url, workerBlobURL: false, corePath: 'deja-charge.js', langPath: 'https://reseau-coupe.invalid', cacheMethod: 'none', logger: () => {}, errorHandler: () => {},
  });
  creation.then((t) => { if (signal?.aborted) t.terminate(); }, () => {});
  try {
    return await attendre(creation, LIMITES.reconnaissance, signal, 'bibliotheque');
  } catch (e) {
    creation.then((t) => t.terminate(), () => {});
    throw e instanceof ErreurLecture ? e : new ErreurLecture('bibliotheque');
  } finally { URL.revokeObjectURL(url); }
}

async function dessiner(page, signal) {
  const base = page.getViewport({ scale: 1 });
  const aire = base.width * base.height;
  if (!(aire > 400) || base.width / base.height > 30 || base.height / base.width > 30) return null;
  // 2,8 = environ 200 points par pouce. Une page immense est réduite pour tenir dans la limite.
  const vue = page.getViewport({ scale: Math.min(2.8, Math.sqrt(LIMITES.pixelsCanvas / aire)) });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(vue.width)); canvas.height = Math.max(1, Math.floor(vue.height));
  // « print » : avance aussi quand l'onglet est caché. annotationMode 0 : aucune annotation dessinée.
  const tache = page.render({ canvasContext: canvas.getContext('2d', { willReadFrequently: true }), viewport: vue, intent: 'print', annotationMode: 0, background: '#fff' });
  tache.promise.catch(() => {});
  try { await attendre(tache.promise, LIMITES.dessin, signal); } catch (e) { tache.cancel(); canvas.width = 0; throw e; }
  return canvas;
}

async function reconnaitre(scan, canvas, signal) {
  const { data } = await attendre(scan.recognize(canvas, {}, { text: false, blocks: true }), LIMITES.reconnaissance, signal);
  const lignes = (data.blocks ?? []).flatMap((b) => b.paragraphs ?? []).flatMap((p) => p.lines ?? [])
    .map((l) => ({ t: nettoyer(String(l.text ?? '').replace(/\s+/g, ' ')), doute: true, confiance: Number(l.confidence) || 0 }))
    .filter((l) => l.t.length > 1 && l.confiance >= 30);
  const poids = lignes.reduce((s, l) => s + l.t.length, 0);
  const confiance = poids ? lignes.reduce((s, l) => s + l.t.length * l.confiance, 0) / poids : 0;
  return poids >= 40 && confiance >= 60 ? lignes : [];
}

// ---------- Un document ----------

/**
 * Lit un fichier. Rejette avec une ErreurLecture. `progres({ etape, page, total })` : etape vaut
 * « ouverture », « page », « outils-scan » ou « scan ».
 * Rend { pages: [{ n, lignes: [{ t, doute }], etat: 'texte' | 'partielle' | 'scan' | 'illisible' | 'non-lue' }], total }.
 */
export async function lirePdf(fichier, { signal, progres } = {}) {
  arreter(signal);
  if (!fichier?.size) throw new ErreurLecture('vide');
  if (fichier.size > LIMITES.octets) throw new ErreurLecture('taille');
  const octets = new Uint8Array(await fichier.arrayBuffer());
  // Le format demande « %PDF- » dans les premiers octets : le nom et le type du fichier ne prouvent rien.
  if (!new TextDecoder('latin1').decode(octets.subarray(0, 1024)).includes('%PDF-')) throw new ErreurLecture('pas-pdf');
  progres?.({ etape: 'ouverture' });
  const [pdfjs, code] = [await module('pdf', signal), await bibliotheque('pdfWorker', signal)];
  // Un worker par document : on peut le tuer, et un document piégé n'en touche pas un autre.
  const url = enBlob(SANS_RESEAU, code);
  const worker = new Worker(url, { type: 'module' });
  const pdfWorker = new pdfjs.PDFWorker({ port: worker, verbosity: 0 });
  const tache = pdfjs.getDocument({
    data: octets, worker: pdfWorker, verbosity: 0, isEvalSupported: false, enableXfa: false, disableFontFace: true, useSystemFonts: false,
    useWorkerFetch: false, disableAutoFetch: true, disableStream: true, disableRange: true, maxImageSize: LIMITES.pixelsImage,
    canvasMaxAreaInBytes: LIMITES.pixelsCanvas * 8, stopAtErrors: false,
  });
  let scan = null;
  try {
    let pdf;
    try { pdf = await attendre(tache.promise, LIMITES.ouverture, signal); } catch (e) {
      if (e instanceof ErreurLecture) throw e;
      throw new ErreurLecture(e?.name === 'PasswordException' ? 'chiffre' : 'abime');
    }
    const total = pdf.numPages, pages = [];
    const lues = Math.min(total, LIMITES.pages);
    let scans = 0;
    for (let n = 1; n <= lues; n++) {
      arreter(signal);
      progres?.({ etape: 'page', page: n, total: lues });
      let page, lignes = [], etat = 'texte';
      try {
        page = await attendre(pdf.getPage(n), LIMITES.page, signal);
        const lu = await textePage(page, signal);
        lignes = lu.lignes;
        if (lu.partielle || lignes.length >= LIMITES.lignesPage) etat = 'partielle';
      } catch (e) { if (e instanceof ErreurLecture) throw e; etat = 'illisible'; }
      if (page && etat === 'texte' && lignes.reduce((s, l) => s + l.t.replace(/\s/g, '').length, 0) < 40) {
        if (scans >= LIMITES.pagesScan) etat = 'non-lue';
        else {
          scans++;
          try {
            scan ??= await lecteurDeScan(signal, () => progres?.({ etape: 'outils-scan' }));
            progres?.({ etape: 'scan', page: n, total: lues });
            const canvas = await dessiner(page, signal);
            const trouvees = canvas ? await reconnaitre(scan, canvas, signal) : [];
            if (canvas) canvas.width = canvas.height = 0;
            lignes = trouvees; etat = trouvees.length ? 'scan' : 'illisible';
          } catch (e) { if (e instanceof ErreurLecture) throw e; lignes = []; etat = 'illisible'; }
        }
      }
      page?.cleanup?.();
      pages.push({ n, lignes, etat });
    }
    return { pages, total };
  } finally {
    worker.terminate();
    URL.revokeObjectURL(url);
    Promise.resolve(scan?.terminate()).catch(() => {});
    tache.destroy().catch(() => {});
  }
}

/** Ce que la personne lit quand un fichier est refusé. */
export const MESSAGES = {
  annule: 'Lecture arrêtée.',
  taille: `Fichier trop lourd (plus de ${LIMITES.octets / 1048576} Mo). Déposez les diagnostics un par un.`,
  'pas-pdf': 'Ce fichier n’est pas un PDF.',
  vide: 'Ce fichier est vide.',
  chiffre: 'Ce PDF est protégé par un mot de passe. Demandez une version sans mot de passe.',
  abime: 'Ce PDF est abîmé et n’a pas pu être ouvert. Demandez-en une autre copie.',
  'trop-long': 'La lecture a pris trop de temps et a été arrêtée. Lisez ce document vous-même.',
  bibliotheque: 'Le lecteur n’a pas pu être téléchargé, ou sa vérification a échoué. Rien n’a été lu.',
};
