// Lecture des services publics et recherche d'adresse (Géoplateforme, IGN). Aucune clé, aucun DOM.

const ADRESSES = 'https://data.geopf.fr/geocodage/search';

// Lit du JSON (ou du texte brut) avec délai maximal et annulation. Un corps vide vaut null.
export async function lire(url, signal, delai = 12000, brut = false) {
  signal?.throwIfAborted();
  const arret = new AbortController();
  const annuler = () => arret.abort(signal.reason);
  const minuteur = setTimeout(() => arret.abort(new DOMException('Délai dépassé', 'TimeoutError')), delai);
  signal?.addEventListener('abort', annuler);
  try {
    const reponse = await fetch(url, { signal: arret.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
    const texte = await reponse.text();
    if (brut) return texte;
    return texte.trim() ? JSON.parse(texte) : null;
  } finally {
    clearTimeout(minuteur);
    signal?.removeEventListener('abort', annuler);
  }
}

// Un numéro de rue donne un rapport à l'adresse ; une rue ou un lieu-dit, à un seul point de la rue.
const ECHELLES = { housenumber: 'adresse', street: 'rue', locality: 'rue', municipality: 'commune' };
const motif = (valeur, regle) => (regle.test(String(valeur ?? '')) ? String(valeur) : null);

/**
 * Cinq adresses au plus, dès trois caractères. Rejette si le service ne répond pas.
 * `echelle` : 'adresse' (numéro de rue), 'rue' ou 'commune'. `communes` : ne chercher que des communes.
 */
export async function suggerer(texte, signal, { communes = false } = {}) {
  // Le service échoue (erreur 500) sur des signes comme « < » ou « " », et refuse une requête qui ne
  // commence pas par une lettre ou un chiffre.
  const q = String(texte ?? '').replace(/[^\p{L}\p{N}\s'’.,/()-]/gu, ' ').replace(/^[^\p{L}\p{N}]+/u, '').replace(/\s+/g, ' ').trim();
  // Plus long qu'aucune adresse : un texte collé, qui ne part pas, même coupé.
  if (q.length < 3 || q.length > 160) return [];
  const parametres = { q, limit: 5, autocomplete: 1, ...(communes && { type: 'municipality' }) };
  const reponse = await lire(`${ADRESSES}?${new URLSearchParams(parametres)}`, signal, 6000);
  if (!Array.isArray(reponse?.features)) throw new Error('Réponse inattendue');
  return reponse.features.flatMap((trouve) => {
    const p = trouve?.properties;
    const [lon, lat] = trouve?.geometry?.coordinates ?? [];
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || !p?.label) return [];
    const echelle = ECHELLES[p.type] ?? 'rue';
    const label = String(p.label).slice(0, 200);
    return [{
      libelle: echelle === 'commune' && p.postcode ? `${label} (${p.postcode})` : label,
      lat, lon, echelle,
      id: motif(p.id, /^[0-9A-Za-z_]{1,40}$/),
      code: motif(p.citycode, /^[0-9][0-9AB][0-9]{3}$/),
      commune: String(p.city ?? p.name ?? '').slice(0, 80),
      cp: motif(p.postcode, /^\d{5}$/),
      score: Number.isFinite(p.score) ? p.score : 0,
    }];
  }).slice(0, 5);
}
