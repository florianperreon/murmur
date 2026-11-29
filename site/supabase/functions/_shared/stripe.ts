// Commun aux deux fonctions Stripe. Sans dépendance : fetch et Web Crypto. Aucun secret ici, ils sont lus dans
// l'environnement (Supabase > Edge Functions > Secrets) : STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, BREVO_API_KEY.
declare const Deno: { env: { get(nom: string): string | undefined } };

/** Version d'API figée. La changer ici et sur la destination du webhook, ensemble, après avoir relu le journal de Stripe. */
export const VERSION = '2026-11-18.endive';
export const SITE = 'https://previo.immo/';
/** Adresse publique de l'équipe, la même que `contact` dans config.js (comparées par scripts/assembler.py). */
export const CONTACT = 'previo.immo@gmail.com';
/** Prix en centimes, taxes comprises. Seule source du montant débité ; doit suivre OFFRES dans guichet.js, qui les affiche. */
export const PRIX: Record<number, number> = { 1: 3299, 2: 4398, 3: 5997 };
/** Marque nos sessions : le même compte Stripe peut en recevoir d'autres. */
export const MARQUE = 'previo';

/** Le mode réel reste fermé tant que l'utilisateur ne l'a pas autorisé : une clé ou un événement réel est refusé. */
export const REEL_AUTORISE = false;

const lire = (nom: string) => Deno.env.get(nom)?.trim() ?? '';

/** La clé (secrète ou limitée) et son mode, ou null. */
export function cleStripe(): { cle: string; reel: boolean } | null {
  const cle = lire('STRIPE_SECRET_KEY');
  if (/^[sr]k_test_/.test(cle)) return { cle, reel: false };
  if (REEL_AUTORISE && /^[sr]k_live_/.test(cle)) return { cle, reel: true };
  return null;
}
export const secretWebhook = (): string => lire('STRIPE_WEBHOOK_SECRET');
export const cleBrevo = (): string => lire('BREVO_API_KEY');

/** Appel de Stripe : formulaire en POST avec sa clé d'idempotence, sinon GET. */
export function stripe(cle: string, chemin: string, formulaire?: Record<string, string>, idempotence = ''): Promise<Response> {
  return fetch(`https://api.stripe.com/v1/${chemin}`, {
    method: formulaire ? 'POST' : 'GET',
    headers: {
      authorization: `Bearer ${cle}`, 'stripe-version': VERSION,
      ...(formulaire && { 'content-type': 'application/x-www-form-urlencoded', 'idempotency-key': idempotence }),
    },
    body: formulaire && new URLSearchParams(formulaire),
    signal: AbortSignal.timeout(10000),
  });
}

export async function empreinte(texte: string): Promise<string> {
  const octets = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte)));
  return [...octets].map((o) => o.toString(16).padStart(2, '0')).join('');
}

// Supabase fournit un dictionnaire de clés, et encore les anciennes clés jusqu'à leur retrait.
function cleSupabase(dictionnaire: string, ancienne: string): string {
  try {
    const cle = JSON.parse(lire(dictionnaire)).default;
    if (typeof cle === 'string' && cle) return cle;
  } catch { /* ancienne clé */ }
  return lire(ancienne);
}

export function supabase(chemin: string, jeton: string | null, corps?: unknown): Promise<Response> {
  const cle = jeton ? cleSupabase('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY') : cleSupabase('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');
  // Une clé « sb_… » n'est pas un jeton : elle ne va que dans apikey.
  const porteur = jeton ?? (cle.startsWith('sb_') ? null : cle);
  return fetch(lire('SUPABASE_URL') + chemin, {
    method: corps === undefined ? 'GET' : 'POST',
    headers: { apikey: cle, ...(porteur && { authorization: `Bearer ${porteur}` }), 'content-type': 'application/json' },
    body: corps === undefined ? undefined : JSON.stringify(corps),
    signal: AbortSignal.timeout(8000),
  });
}

// Comparaison en temps constant, à longueurs égales.
function memes(a: string, b: string): boolean {
  let ecart = a.length ^ b.length;
  for (let i = 0; i < a.length && i < b.length; i++) ecart |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return ecart === 0;
}

/** En-tête Stripe-Signature : HMAC-SHA256 de « horodatage.corps brut », vieux ou en avance de cinq minutes au plus. */
export async function signatureValide(corps: string, entete: string | null, secret: string, maintenant = Date.now()): Promise<boolean> {
  if (!entete || !secret) return false;
  const paires = entete.split(',').map((p) => p.trim().split('=', 2));
  const t = paires.find(([k]) => k === 't')?.[1] ?? '';
  const recues = paires.filter(([k]) => k === 'v1').map(([, v]) => v ?? '');
  if (!/^\d{1,12}$/.test(t) || Math.abs(maintenant / 1000 - Number(t)) > 300) return false;
  const octets = new TextEncoder();
  const cle = await crypto.subtle.importKey('raw', octets.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const hmac = await crypto.subtle.sign('HMAC', cle, octets.encode(`${t}.${corps}`));
  const attendue = [...new Uint8Array(hmac)].map((o) => o.toString(16).padStart(2, '0')).join('');
  return recues.some((v) => memes(v, attendue));
}
