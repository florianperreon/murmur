// Le DPE par son numéro, dans la base publique de l'ADEME (logements existants, depuis juillet 2021).
// Seul le numéro part, et seulement quand la personne le demande. Aucun DOM.
// Vérifié le 28/11/2026 : l'API accepte les appels du navigateur (CORS « * »), sans clé.

const BASE = 'https://data.ademe.fr/data-fair/api/v1/datasets/dpe03existant/lines';
const CHAMPS = ['numero_dpe', 'numero_dpe_remplace', 'etiquette_dpe', 'etiquette_ges', 'date_etablissement_dpe', 'date_fin_validite_dpe',
  'adresse_ban', 'code_insee_ban', 'annee_construction', 'type_batiment', 'surface_habitable_logement',
  'type_energie_principale_chauffage'];

const FORME = /\b(\d{4}[A-Z]\d{7}[A-Z])\b/;
/** Le numéro à 13 caractères écrit dans un texte, ou null. */
export const numeroDans = (texte) => FORME.exec(String(texte ?? '').toUpperCase())?.[1] ?? null;
export const numeroValide = (texte) => numeroDans(String(texte ?? '').replace(/\s/g, ''));

const jour = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v ?? ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
const texte = (v, max = 160) => typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null;
const nombre = (v) => Number.isFinite(v) ? v : null;

/** Rend le DPE, ou null s'il n'est pas dans la base. `remplacePar` : un DPE plus récent le remplace. */
export async function chercherDpe(numero, signal) {
  const n = numeroValide(numero);
  if (!n) throw new TypeError('Numéro incorrect');
  const demande = new URLSearchParams({ size: 5, select: CHAMPS.join(','), qs: `numero_dpe:"${n}" OR numero_dpe_remplace:"${n}"` });
  const r = await fetch(`${BASE}?${demande}`, {
    signal: AbortSignal.any ? AbortSignal.any([signal, AbortSignal.timeout(12000)].filter(Boolean)) : signal,
    credentials: 'omit', referrerPolicy: 'no-referrer',
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const { results } = await r.json();
  if (!Array.isArray(results)) throw new Error('Réponse inattendue');
  const a = results.find((x) => x?.numero_dpe === n);
  if (!a) return null;
  return {
    numero: n,
    lettre: /^[A-G]$/.test(a.etiquette_dpe) ? a.etiquette_dpe : null,
    date: jour(a.date_etablissement_dpe), fin: jour(a.date_fin_validite_dpe),
    adresse: texte(a.adresse_ban), commune: texte(a.code_insee_ban, 5),
    annee: nombre(a.annee_construction), type: texte(a.type_batiment, 40),
    surface: nombre(a.surface_habitable_logement), energie: texte(a.type_energie_principale_chauffage, 60),
    remplacePar: texte(results.find((x) => x?.numero_dpe_remplace === n)?.numero_dpe, 13),
  };
}
