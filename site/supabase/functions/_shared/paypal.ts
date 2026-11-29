// Commun aux fonctions de paiement. Sans dépendance : fetch et Web Crypto. Aucun secret ici, ils sont lus dans
// l'environnement (Supabase > Edge Functions > Secrets) : PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_WEBHOOK_ID, PAYPAL_WEBHOOK_CLE, BREVO_API_KEY.
declare const Deno: { env: { get(nom: string): string | undefined } };

export const SITE = 'https://previo.immo/';
/** Adresse publique de l'équipe, la même que `contact` dans config.js (comparées par scripts/assembler.py). */
export const CONTACT = 'previo.immo@gmail.com';
/** Écrit dans nos commandes, pour les reconnaître dans PayPal. Ne prouve rien : seule la base dit qu'une commande est à nous. */
export const MARQUE = 'previo';

/** Le mode réel reste fermé tant que l'utilisateur ne l'a pas autorisé : seul le bac à sable est appelé, et il refuse une clé réelle. */
export const REEL_AUTORISE = false;
export const API = REEL_AUTORISE ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
export const PAGE = REEL_AUTORISE ? 'https://www.paypal.com/' : 'https://www.sandbox.paypal.com/';

const lire = (nom: string) => Deno.env.get(nom)?.trim() ?? '';
export const ouvert = (): boolean => Boolean(lire('PAYPAL_CLIENT_ID') && lire('PAYPAL_CLIENT_SECRET'));
export const idWebhook = (): string => lire('PAYPAL_WEBHOOK_ID');
/** Clé secrète dans l'adresse du webhook, 32 caractères au moins, ou chaîne vide. */
export const cleWebhook = (): string => {
  const lue = lire('PAYPAL_WEBHOOK_CLE');
  return /^[A-Za-z0-9]{32,128}$/.test(lue) ? lue : '';
};
export const cleBrevo = (): string => lire('BREVO_API_KEY');

/** PayPal n'a pas répondu, ou pas clairement : la même demande, avec le même PayPal-Request-Id, sera répétée. */
export class Panne extends Error { name = 'Panne'; }

let jeton: { valeur: string; fin: number } | null = null;
async function jetonPayPal(): Promise<string> {
  if (jeton && jeton.fin > Date.now()) return jeton.valeur;
  const r = await fetch(`${API}/v1/oauth2/token`, {
    method: 'POST',
    headers: { authorization: `Basic ${btoa(`${lire('PAYPAL_CLIENT_ID')}:${lire('PAYPAL_CLIENT_SECRET')}`)}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
    signal: AbortSignal.timeout(8000),
  });
  const lu = await r.json().catch(() => null);
  if (!r.ok || typeof lu?.access_token !== 'string') {
    console.error('paypal', 'jeton', r.status);
    throw new Panne();
  }
  jeton = { valeur: lu.access_token, fin: Date.now() + (Number(lu.expires_in) - 60) * 1000 };
  return jeton.valeur;
}

export type Reponse = { ok: boolean; statut: number; corps: any; motif: string };
/** Appel de PayPal. `corps` : objet, ou texte JSON déjà écrit. Une panne (réseau, 401, 409, 429, 5xx) lève Panne ; un refus rend son motif. */
export async function paypal(chemin: string, corps?: unknown, demande = ''): Promise<Reponse> {
  const acces = await jetonPayPal();
  let r: Response;
  try {
    r = await fetch(API + chemin, {
      method: corps === undefined ? 'GET' : 'POST',
      headers: { authorization: `Bearer ${acces}`, 'content-type': 'application/json', prefer: 'return=representation', ...(demande && { 'paypal-request-id': demande }) },
      body: corps === undefined || typeof corps === 'string' ? corps as string | undefined : JSON.stringify(corps),
      signal: AbortSignal.timeout(10000),
    });
  } catch (e) {
    console.error('paypal', chemin.split('?')[0].replace(/[A-Z0-9]{8,}/g, '…'), (e as Error)?.name);
    throw new Panne();
  }
  const lu = await r.json().catch(() => null);
  const motif = String(lu?.details?.[0]?.issue ?? lu?.name ?? '');
  if (!r.ok) console.error('paypal', chemin.split('?')[0].replace(/[A-Z0-9]{8,}/g, '…'), r.status, motif);
  if (r.status === 401) jeton = null;
  if ((r.ok && !lu) || r.status === 401 || r.status === 409 || r.status === 429 || r.status >= 500 || motif === 'PREVIOUS_REQUEST_IN_PROGRESS') throw new Panne();
  return { ok: r.ok, statut: r.status, corps: lu, motif };
}

/** Un UUID toujours le même pour le même texte : PayPal-Request-Id, 38 caractères au plus. */
export async function cle(...parties: unknown[]): Promise<string> {
  const octets = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode([MARQUE, ...parties].join(' '))));
  const h = [...octets].map((o) => o.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export const euros = (cents: number): string => (cents / 100).toFixed(2);

// Supabase fournit un dictionnaire de clés, et encore les anciennes clés jusqu'à leur retrait.
function cleSupabase(dictionnaire: string, ancienne: string): string {
  try {
    const lue = JSON.parse(lire(dictionnaire)).default;
    if (typeof lue === 'string' && lue) return lue;
  } catch { /* ancienne clé */ }
  return lire(ancienne);
}

export function supabase(chemin: string, porteurCompte: string | null, corps?: unknown): Promise<Response> {
  const apikey = porteurCompte ? cleSupabase('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY') : cleSupabase('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');
  // Une clé « sb_… » n'est pas un jeton : elle ne va que dans apikey.
  const porteur = porteurCompte ?? (apikey.startsWith('sb_') ? null : apikey);
  return fetch(lire('SUPABASE_URL') + chemin, {
    method: corps === undefined ? 'GET' : 'POST',
    headers: { apikey, ...(porteur && { authorization: `Bearer ${porteur}` }), 'content-type': 'application/json' },
    body: corps === undefined ? undefined : JSON.stringify(corps),
    signal: AbortSignal.timeout(8000),
  });
}

/** Fonction de la base, avec la clé secrète. */
export async function base(fonction: string, corps: unknown): Promise<any> {
  const r = await supabase(`/rest/v1/rpc/${fonction}`, null, corps);
  const lu = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok) {
    console.error('base', fonction, r.status, lu?.code);
    throw new Error('base');
  }
  return lu;
}
