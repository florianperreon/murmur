// Ouvre une page de paiement Stripe (Checkout hébergé) pour un compte connecté ; en mode test, pour un admin.
// Reçoit { offre: 1 | 2 | 3 } et rien d'autre : le compte vient du jeton, le montant d'ici. Rend { id, url }.
import { MARQUE, PRIX, SITE, cleStripe, empreinte, stripe, supabase } from '../_shared/stripe.ts';
declare const Deno: { serve(fn: (r: Request) => Promise<Response>): void };

const CORS = {
  'access-control-allow-origin': new URL(SITE).origin,
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage',
  'access-control-allow-methods': 'POST, OPTIONS', vary: 'Origin',
};
const repondre = (status: number, corps: unknown) => Response.json(corps, { status, headers: CORS });
const refuser = (status: number, code: string) => repondre(status, { code });

const FENETRE = 600; // secondes : dans cette fenêtre, le même achat redemandé rend la même session (double clic, rechargement)

Deno.serve(async (requete) => {
  if (requete.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (requete.method !== 'POST') return refuser(405, 'methode');
  const acces = cleStripe();
  if (!acces) return refuser(503, 'eteint');
  const jeton = requete.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!jeton) return refuser(401, 'session');
  let offre: unknown;
  try { offre = (await requete.json())?.offre; } catch { /* refusé plus bas */ }
  if (typeof offre !== 'number' || !Object.hasOwn(PRIX, offre)) return refuser(400, 'offre');

  try {
    // Le compte, demandé à Supabase : un jeton forgé, périmé ou d'un compte supprimé est refusé.
    const r = await supabase('/auth/v1/user', jeton);
    if (!r.ok) return refuser(r.status < 500 ? 401 : 502, r.status < 500 ? 'session' : 'serveur');
    const compte = await r.json();
    if (typeof compte?.id !== 'string' || !compte.email) return refuser(401, 'session');
    // Mode test : réservé aux admins, que la base désigne.
    if (!acces.reel) {
      const admin = await supabase('/rest/v1/rpc/is_admin', jeton, {});
      if (!admin.ok) return refuser(502, 'serveur');
      if (await admin.json() !== true) return refuser(403, 'reserve');
    }
    const achats = await supabase(`/rest/v1/purchases?select=id&user_id=eq.${encodeURIComponent(compte.id)}`, jeton);
    if (!achats.ok) return refuser(502, 'serveur');
    const deja = (await achats.json()).length;

    const debut = Math.floor(Date.now() / 1000 / FENETRE) * FENETRE;
    // Ni e-mail, ni adresse du bien. Toute valeur doit rester la même dans la fenêtre, sinon Stripe refuse le doublon.
    const s = await stripe(acces.cle, 'checkout/sessions', {
      mode: 'payment', locale: 'fr', client_reference_id: compte.id,
      'metadata[site]': MARQUE, 'metadata[offre]': String(offre),
      'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'eur',
      'line_items[0][price_data][unit_amount]': String(PRIX[offre]),
      'line_items[0][price_data][product_data][name]': `Previo, ${offre} rapport${offre > 1 ? 's' : ''}`,
      'allowed_payment_method_types[0]': 'card', // pas de moyen à confirmation différée
      'adaptive_pricing[enabled]': 'false',      // toujours en euros
      'custom_text[submit][message]': `${acces.reel ? '' : 'Mode test : aucun débit. N’utilisez pas une vraie carte. '}Le produit est en test : votre paiement est remboursé en totalité, automatiquement.`,
      success_url: `${SITE}paiement.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${SITE}paiement.html?annule=1`,
      expires_at: String(debut + FENETRE + 1860), // de 31 à 41 minutes : Stripe en demande 30
    }, `${MARQUE}-session-${await empreinte([compte.id, offre, PRIX[offre], deja, debut].join(' '))}`);
    const session = await s.json();
    if (!s.ok || session.livemode !== acces.reel || !/^https:\/\/checkout\.stripe\.com\//.test(session.url)) {
      console.error('stripe', s.status, session?.error?.type, session?.error?.code, session?.error?.param);
      return refuser(502, 'serveur');
    }
    return repondre(200, { id: session.id, url: session.url });
  } catch (e) {
    console.error('session', (e as Error)?.name);
    return refuser(502, 'serveur');
  }
});
