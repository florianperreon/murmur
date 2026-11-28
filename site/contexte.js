// Faits publics sur le sol et les risques autour d'une adresse. Aucune clé, aucun DOM.
// Sources : Géoplateforme (IGN) pour les adresses, Géorisques (État, BRGM) pour les risques.
// Vérifiées le 28/11/2026 : les deux acceptent les appels du navigateur (CORS « * »).
// Une zone exposée ne prouve aucun défaut : les phrases parlent du lieu, jamais du bâti.

const ADRESSES = 'https://data.geopf.fr/geocodage/search';
const GEORISQUES = 'https://www.georisques.gouv.fr/api/v1';
const SITE = 'https://www.georisques.gouv.fr/';
const DELAI = 9000; // ms ; le rapport Géorisques répond en 1 à 3 s d'ordinaire

// Lit du JSON avec délai maximal et annulation. Un corps vide vaut null.
async function lire(url, signal, delai = DELAI) {
  signal?.throwIfAborted();
  const arret = new AbortController();
  const annuler = () => arret.abort(signal.reason);
  const minuteur = setTimeout(() => arret.abort(new DOMException('Délai dépassé', 'TimeoutError')), delai);
  signal?.addEventListener('abort', annuler);
  try {
    const reponse = await fetch(url, { signal: arret.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
    const texte = await reponse.text();
    return texte.trim() ? JSON.parse(texte) : null;
  } finally {
    clearTimeout(minuteur);
    signal?.removeEventListener('abort', annuler);
  }
}

/**
 * Cinq adresses au plus, dès trois caractères. Rejette si le service ne répond pas.
 * `precis` vaut true pour un numéro de rue, false pour une rue ou une commune entière.
 */
export async function suggerer(texte, signal) {
  // Le service refuse une requête qui ne commence pas par une lettre ou un chiffre.
  const q = String(texte ?? '').replace(/^[^\p{L}\p{N}]+/u, '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (q.length < 3) return [];
  const reponse = await lire(`${ADRESSES}?${new URLSearchParams({ q, limit: 5, autocomplete: 1 })}`, signal, 6000);
  if (!Array.isArray(reponse?.features)) throw new Error('Réponse inattendue');
  return reponse.features.flatMap(({ geometry, properties: p }) => {
    const [lon, lat] = geometry?.coordinates ?? [];
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !p?.label) return [];
    const libelle = p.type === 'municipality' && p.postcode ? `${p.label} (${p.postcode})` : String(p.label);
    return [{ libelle, lat, lon, precis: p.type === 'housenumber' }];
  }).slice(0, 5);
}

// Carte des argiles. Hors métropole, la carte ne renseigne rien : on ne conclut pas.
async function argiles({ lat, lon }, signal) {
  const carte = await lire(`${GEORISQUES}/rga?latlon=${lon},${lat}`, signal);
  const force = { 1: 'faible', 2: 'moyenne', 3: 'forte' }[carte?.codeExposition];
  if (force) {
    return { niveau: 'a-verifier', phrase: `Zone d’exposition ${force} : un sol argileux gonfle et se rétracte avec l’eau. À dire à l’expert si vous voyez une fissure.` };
  }
  if (carte?.codeExposition || lat < 41) return { niveau: 'inconnu', phrase: 'La carte des argiles ne renseigne pas cet endroit.' };
  return { niveau: 'ras', phrase: 'La carte des argiles ne signale rien à cet endroit. Cela n’exclut pas un sol argileux.' };
}

// Un risque du rapport. Géorisques distingue la commune et l'adresse, avec ces libellés :
// « Risque Existant [- faible] », « Risque non Connu », « Risque Inconnu », ou rien.
function duRapport(rapport, cle, outreMer) {
  const risque = rapport?.risquesNaturels?.[cle];
  if (!risque) throw new Error('Réponse inattendue');
  const existant = /^risque existant/i;
  const adresse = risque.libelleStatutAdresse ?? '';
  const commune = existant.test(risque.libelleStatutCommune ?? '');
  if (existant.test(adresse)) {
    const force = adresse.split(' - ')[1]?.trim();
    return { niveau: 'a-verifier', phrase: `Zone où ce risque existe${force ? ` (niveau ${force})` : ''}. Cela ne dit rien de l’état du logement.` };
  }
  if (/non connu|non concern/i.test(adresse)) {
    return { niveau: 'ras', phrase: commune ? 'Rien de signalé à cet endroit, mais le risque existe ailleurs dans la commune.' : 'Rien de signalé à cet endroit.' };
  }
  if (commune) return { niveau: 'inconnu', phrase: 'Le risque existe dans la commune. La source ne dit rien de cet endroit précis.' };
  if (adresse || outreMer) return { niveau: 'inconnu', phrase: 'La source ne renseigne pas cet endroit.' };
  return { niveau: 'ras', phrase: 'Rien de signalé dans la commune. Cela n’exclut pas le risque.' };
}

// Arrêtés de catastrophe naturelle de la commune qui contient le point (rayon d'un mètre).
async function catnat({ lat, lon }, signal) {
  const reponse = await lire(`${GEORISQUES}/gaspar/catnat?latlon=${lon},${lat}&rayon=1&page=1&page_size=500`, signal);
  if (!Number.isInteger(reponse?.results) || !Array.isArray(reponse.data)) throw new Error('Réponse inattendue');
  const total = reponse.results;
  if (!total) return { niveau: 'ras', phrase: 'Aucun arrêté de catastrophe naturelle trouvé pour la commune.' };
  const combien = (motif) => reponse.data.filter((a) => motif.test(a.libelle_risque_jo ?? '')).length;
  const detail = [['sécheresse', /s[ée]cheresse/i], ['inondation', /inondation/i], ['mouvement de terrain', /mouvement|glissement|effondrement|[ée]boulement/i]]
    .map(([nom, motif]) => [nom, combien(motif)]).filter(([, n]) => n).map(([nom, n]) => `${nom} ${n}`).join(', ');
  const annees = reponse.data.map((a) => Number(/\d{4}$/.exec(a.date_fin_evt ?? '')?.[0])).filter(Boolean);
  return {
    niveau: 'a-verifier',
    phrase: `${total} arrêté${total > 1 ? 's' : ''} de catastrophe naturelle dans la commune${detail ? ` (${detail})` : ''}${annees.length ? `, dernier événement en ${Math.max(...annees)}` : ''}. Demandez au vendeur si le logement a été touché.`,
  };
}

/**
 * Les faits connus autour d'un point. Une source en panne donne `niveau: 'inconnu'` et `echec: true`
 * sans gêner les autres. Rejette seulement si `signal` est annulé ou la position invalide.
 * `surFaits(faits)` est appelé à chaque source arrivée, avec les faits déjà connus, dans l'ordre.
 */
export async function contexte({ lat, lon }, { signal, surFaits } = {}) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) throw new TypeError('Position invalide');
  signal?.throwIfAborted();
  const point = { lat, lon };
  const rapport = lire(`${GEORISQUES}/resultats_rapport_risque?latlon=${lon},${lat}`, signal);
  const lien = (r) => (String(r?.url ?? '').startsWith(SITE) ? r.url : `${SITE}minformer-sur-un-risque`);
  const lignes = [
    ['Argiles du sol', 'Géorisques, carte des argiles (BRGM)', `${SITE}minformer-sur-un-risque/retrait-gonflement-des-argiles`, () => argiles(point, signal)],
    ...[['Inondation', 'inondation'], ['Remontée de nappe', 'remonteeNappe'], ['Mouvements de terrain', 'mouvementTerrain']]
      .map(([titre, cle]) => [titre, 'Géorisques, rapport de risques', null,
        async () => { const r = await rapport; return { ...duRapport(r, cle, lat < 41), lien: lien(r) }; }]),
    ['Passé de la commune', 'Géorisques, base Gaspar', `${SITE}minformer-sur-un-risque`, () => catnat(point, signal)],
  ];
  const faits = new Array(lignes.length);
  await Promise.all(lignes.map(async ([titre, source, adresse, trouver], i) => {
    const base = { titre, source, lien: adresse ?? lien() };
    try {
      faits[i] = { ...base, ...await trouver() };
    } catch {
      if (signal?.aborted) return;
      faits[i] = { ...base, niveau: 'inconnu', phrase: 'La source n’a pas répondu. On ne peut rien en conclure.', echec: true };
    }
    if (!signal?.aborted) surFaits?.(faits.filter(Boolean));
  }));
  signal?.throwIfAborted();
  return faits;
}
