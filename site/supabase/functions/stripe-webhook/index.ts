// Reçoit les événements de Stripe : enregistre l'achat, le rembourse en totalité, puis écrit à l'acheteur.
// Le remboursement n'a pas d'interrupteur : le produit est en test, il est offert, en mode test comme en mode réel.
// Chaque étape est notée en base et se reprend sans doublon quand Stripe répète l'événement.
// 2xx : reçu, Stripe n'insiste pas. 4xx et 5xx : visible dans Stripe, qui réessaie (mode test : trois fois en quelques
// heures ; mode réel : trois jours), puis seulement si on clique « Renvoyer ».
import { MARQUE, PRIX, cleStripe, secretWebhook, signatureValide, stripe, supabase } from '../_shared/stripe.ts';
import { envoyer } from './email.ts';
declare const Deno: { serve(fn: (r: Request) => Promise<Response>): void };

const dire = (status: number, texte: string) => new Response(texte, { status });

async function base(fonction: string, corps: unknown) {
  const r = await supabase(`/rest/v1/rpc/${fonction}`, null, corps);
  const lu = r.status === 204 ? null : await r.json();
  if (!r.ok) {
    console.error('base', fonction, r.status, lu?.code);
    throw new Error('base');
  }
  return lu;
}
const noter = (session: string, outcome: string) => base('set_purchase_refund', { session, outcome });

// Ce que Stripe a rendu pour ce paiement, en tout : le total seul compte.
function bilan(remboursements: { status: string; amount: number }[], total: number): string | null {
  const actifs = remboursements.filter((r) => r.status === 'succeeded' || r.status === 'pending');
  if (actifs.reduce((n, r) => n + r.amount, 0) !== total) return null;
  return actifs.every((r) => r.status === 'succeeded') ? 'refunded' : 'refund_pending';
}

/** Rembourse le reste du paiement : 'refunded', 'refund_pending', ou null si Stripe ne l'a pas accepté en totalité. */
async function rembourser(cle: string, session: string, paiement: string, total: number, essai: number): Promise<string | null> {
  // Sans montant : tout ce qui reste. Stripe refuse de rendre plus que le paiement, même avec une autre clé.
  const r = await stripe(cle, 'refunds', { payment_intent: paiement, 'metadata[site]': MARQUE, 'metadata[session]': session }, `${MARQUE}-remboursement-${session}-${essai}`);
  const lu = await r.json();
  if (r.ok && lu.status !== 'failed' && lu.amount === total) return bilan([lu], total);
  if (r.ok || lu?.error?.code === 'charge_already_refunded') {
    const liste = await stripe(cle, `refunds?limit=100&payment_intent=${encodeURIComponent(paiement)}`);
    return liste.ok ? bilan((await liste.json()).data ?? [], total) : null;
  }
  console.error('remboursement', session, r.status, lu?.error?.type, lu?.error?.code);
  // Panne de Stripe, pas un refus : la même demande sera répétée avec la même clé.
  if (r.status >= 500 || r.status === 429 || r.status === 409) throw new Error('stripe');
  return null;
}

// Rend faux si Brevo a clairement refusé pour l'instant : Stripe répétera l'événement. Ne change rien au paiement.
async function ecrire(session: string, cents: number, offre: number, reel: boolean): Promise<boolean> {
  const [reservation] = await base('claim_purchase_email', { session });
  if (!reservation) return true;
  const { etat, reessayer } = await envoyer(reservation.email, { cle: reservation.id, cents, offre, reel });
  await base('set_purchase_email', { session, outcome: etat });
  return !reessayer;
}

Deno.serve(async (requete) => {
  if (requete.method !== 'POST') return dire(405, 'methode');
  const secret = secretWebhook(), acces = cleStripe();
  if (!secret || !acces) return dire(503, 'eteint');
  const corps = await requete.text(); // brut : la signature porte sur ces octets
  if (!await signatureValide(corps, requete.headers.get('stripe-signature'), secret)) return dire(400, 'signature');

  let evenement;
  try { evenement = JSON.parse(corps); } catch { return dire(400, 'json'); }
  const o = evenement?.data?.object;
  if (o?.metadata?.site !== MARQUE) return dire(200, 'ignore');
  // Rien d'un autre mode que celui de la clé. Visible dans Stripe plutôt que perdu.
  if (evenement.livemode !== acces.reel) return dire(400, 'mode');

  try {
    // Un remboursement en attente aboutit, ou échoue, plus tard.
    if (evenement.type === 'refund.updated' || evenement.type === 'refund.failed') {
      const etat = ({ succeeded: 'refunded', failed: 'refund_failed', canceled: 'refund_failed' } as Record<string, string>)[o.status];
      if (!etat) return dire(200, 'ignore');
      return await noter(o.metadata.session, etat) ? dire(200, etat) : dire(500, 'inconnu');
    }
    if (evenement.type !== 'checkout.session.completed') return dire(200, 'ignore');
    if (o.payment_status !== 'paid') return dire(200, 'impaye');
    const offre = Number(o.metadata.offre), session = o.id, total = o.amount_total;
    if (!Object.hasOwn(PRIX, offre) || o.mode !== 'payment' || o.currency !== 'eur' || total !== PRIX[offre] || typeof o.payment_intent !== 'string') {
      console.error('achat inattendu', session);
      return dire(422, 'inattendu');
    }

    const achat = await base('record_purchase', { session, buyer: o.client_reference_id, reports: offre, cents: total, live: acces.reel });
    if (achat.status !== 'refunded' && achat.status !== 'refund_pending') {
      await noter(session, 'refund_requested');
      const etat = await rembourser(acces.cle, session, o.payment_intent, total, achat.refund_failures);
      await noter(session, etat ?? 'refund_failed');
      if (!etat) return dire(500, 'remboursement'); // à traiter, et répété par Stripe
    }
    return await ecrire(session, total, offre, acces.reel) ? dire(200, 'fait') : dire(500, 'email');
  } catch (e) {
    console.error('webhook', (e as Error)?.name);
    return dire(500, 'serveur');
  }
});
