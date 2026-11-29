// Une commande PayPal, de l'approbation à l'e-mail : encaisser, enregistrer, rembourser en totalité, écrire à l'acheteur.
// Appelé par le retour de l'acheteur ET par le webhook : le premier arrivé avance, l'autre ne fait rien de plus.
// Rien n'est cru de l'un ni de l'autre : le compte, l'offre, le prix et le vendeur sont ceux que notre serveur a notés en ouvrant la
// page (purchase_orders), l'état est relu chez PayPal. Chaque étape est notée en base et se reprend sans doublon.
// Le remboursement n'a pas d'interrupteur : le produit est en test, il est offert, en mode test comme en mode réel.
import { PRIX } from './offres.ts';
import { MARQUE, REEL_AUTORISE, Panne, base, cle, paypal } from './paypal.ts';
import { envoyer } from './email.ts';

/** fait ; a_traiter : remboursement refusé ; reessayer : e-mail refusé pour l'instant ; en_attente : PayPal contrôle le paiement ;
 *  refusee : par PayPal ; non_approuvee : pas (ou plus) approuvée ; inattendue : prix changé, jamais encaissée ; anormale : encaissée, mais
 *  pas comme nous l'avions écrite, notée et remboursée ; inconnue : pas à nous, ou pas à ce compte. */
export type Issue = 'fait' | 'a_traiter' | 'reessayer' | 'en_attente' | 'refusee' | 'non_approuvee' | 'inattendue' | 'anormale' | 'inconnue';

const ID = /^[A-Z0-9]{8,20}$/;
export const estId = (x: unknown): x is string => typeof x === 'string' && ID.test(x);
export const marchand = (commande: any): string => {
  const v = commande?.purchase_units?.[0]?.payee?.merchant_id;
  return typeof v === 'string' ? v : '';
};

type Ecrite = { order_id: string; user_id: string | null; reports: number; cents: number; payee: string };
type Capture = { id: string; status: string; amount?: { currency_code: string; value: string } };
const captureDe = (commande: any): Capture | null => {
  const c = commande?.purchase_units?.[0]?.payments?.captures?.at(-1);
  return c && estId(c.id) ? c : null;
};
const centimes = (m: any): number => Math.round(Number(m?.value) * 100) || 0;
const vaut = (m: any, cents: number): boolean => m?.currency_code === 'EUR' && centimes(m) === cents;
const noter = (order: string, outcome: string, refund: string | null = null) => base('set_purchase_refund', { order_ref: order, outcome, refund });

// Une réponse que notre commande ne devrait jamais recevoir (400, 403, 404 passager…) : rien n'est perdu, PayPal réessaiera.
async function lire(chemin: string): Promise<any> {
  const r = await paypal(chemin);
  if (!r.ok) throw new Panne();
  return r.corps;
}

/** `compte` : seul ce compte peut faire avancer la commande (retour de l'acheteur). Sans lui : le webhook. */
export async function traiter(order: string, compte?: string): Promise<Issue> {
  const [ecrite]: Ecrite[] = await base('purchase_order', { order_ref: order });
  if (!ecrite || (compte && ecrite.user_id !== compte)) return 'inconnue';
  let commande = await lire(`/v2/checkout/orders/${order}`);
  const juste = () => {
    const u = commande.purchase_units?.[0];
    return commande.id === order && commande.intent === 'CAPTURE' && commande.purchase_units.length === 1
      && u.custom_id === MARQUE && vaut(u.amount, ecrite.cents) && marchand(commande) === ecrite.payee;
  };

  let capture = captureDe(commande);
  if (!capture) {
    if (commande.status !== 'APPROVED') return 'non_approuvee';
    // Le prix a changé depuis, ou la commande n'est pas la nôtre : pas encaissée, elle expire seule.
    if (!juste() || PRIX[ecrite.reports] !== ecrite.cents) return 'inattendue';
    // Une commande ne s'encaisse qu'une fois chez PayPal. La date : après un refus, l'acheteur peut approuver un autre moyen.
    const r = await paypal(`/v2/checkout/orders/${order}/capture`, {}, await cle('encaisser', order, commande.update_time ?? ''));
    if (r.ok || r.motif === 'ORDER_ALREADY_CAPTURED') commande = await lire(`/v2/checkout/orders/${order}`);
    else if (r.motif === 'ORDER_NOT_APPROVED' || r.motif === 'PAYER_ACTION_REQUIRED') return 'non_approuvee';
    else if (r.statut === 422) return 'refusee';
    else throw new Panne();
    capture = captureDe(commande);
    if (!capture) throw new Panne();
  }

  const etat = ({ COMPLETED: 'paid', REFUNDED: 'paid', PARTIALLY_REFUNDED: 'paid', PENDING: 'pending', DECLINED: 'declined', FAILED: 'declined' } as Record<string, string>)[capture.status];
  if (!etat) throw new Panne();
  const anormale = !juste() || !vaut(capture.amount, ecrite.cents);
  if (anormale) console.error('commande', 'anormale');
  const achat = await base('record_purchase', { order_ref: order, capture_ref: capture.id, outcome: etat, captured_cents: Math.max(1, centimes(capture.amount)), anomalous: anormale });
  if (etat === 'declined') return 'refusee';
  if (etat === 'pending') return 'en_attente'; // ni crédit, ni remboursement possible avant la fin du contrôle

  if (achat.status !== 'refunded' && achat.status !== 'refund_pending') {
    await noter(order, 'refund_requested');
    const rendu = capture.status === 'REFUNDED' ? { etat: 'refunded', id: null } : await rembourser(capture, achat.refund_failures);
    await noter(order, rendu.etat ?? 'refund_failed', rendu.id);
    if (!rendu.etat) return 'a_traiter';
  }
  if (achat.is_anomaly) return 'anormale';
  return await ecrire(order, ecrite) ? 'fait' : 'reessayer';
}

/** Rembourse tout ce qui reste : 'refunded', 'refund_pending', ou null si PayPal ne l'a pas accepté en totalité. */
async function rembourser(capture: Capture, echecs: number): Promise<{ etat: string | null; id: string | null }> {
  // Sans montant : le reste. PayPal refuse de rendre plus que le paiement, même avec une autre clé.
  const r = await paypal(`/v2/payments/captures/${capture.id}/refund`, {}, await cle('rembourser', capture.id, echecs));
  const id = r.ok && estId(r.corps.id) ? r.corps.id : null;
  const total = r.ok && r.corps.amount?.currency_code === capture.amount?.currency_code && centimes(r.corps.amount) === centimes(capture.amount);
  if (total && r.corps.status === 'COMPLETED') return { etat: 'refunded', id };
  if (total && r.corps.status === 'PENDING') return { etat: 'refund_pending', id };
  if (r.ok || r.motif === 'CAPTURE_FULLY_REFUNDED' || r.motif === 'CAPTURED_AMOUNT_FULLY_REFUNDED') {
    // Une partie déjà rendue, ou une réponse perdue : le total se lit sur l'encaissement.
    const lue = await lire(`/v2/payments/captures/${capture.id}`);
    if (lue.status === 'REFUNDED') return { etat: 'refunded', id };
    return { etat: r.ok ? null : 'refund_pending', id };
  }
  if (r.statut !== 422) throw new Panne();
  return { etat: null, id: null };
}

// Rend faux si Brevo a clairement refusé pour l'instant : le webhook sera répété. Ne change rien au paiement.
async function ecrire(order: string, e: Ecrite): Promise<boolean> {
  const [reservation] = await base('claim_purchase_email', { order_ref: order });
  if (!reservation) return true;
  const { etat, reessayer } = await envoyer(reservation.email, { cle: reservation.id, cents: e.cents, rapports: e.reports, reel: REEL_AUTORISE });
  await base('set_purchase_email', { order_ref: order, outcome: etat });
  return !reessayer;
}

/** La commande d'un encaissement, si elle est à nous : d'abord la base, sinon PayPal. Sans commande, il n'est pas à nous. */
export async function commandeDe(capture: string): Promise<string | null> {
  const [connue]: Ecrite[] = await base('purchase_order', { capture_ref: capture });
  if (connue) return connue.order_id;
  const order = (await lire(`/v2/payments/captures/${capture}`)).supplementary_data?.related_ids?.order_id;
  if (!estId(order)) return null;
  const [ecrite]: Ecrite[] = await base('purchase_order', { order_ref: order });
  return ecrite ? order : null;
}
/** Suite d'un remboursement : abouti plus tard, ou échoué. Faux : à répéter (achat pas encore enregistré, ou demande en vol). */
export async function suivreRemboursement(capture: string, remboursement: unknown): Promise<boolean> {
  const order = await commandeDe(capture);
  if (!order) return true;
  const rendu = (await lire(`/v2/payments/captures/${capture}`)).status === 'REFUNDED';
  if (estId(remboursement)) {
    const r = await lire(`/v2/payments/refunds/${remboursement}`);
    if (r.status === 'FAILED' || r.status === 'CANCELLED') {
      const suite = await base('fail_purchase_refund', { order_ref: order, refund: remboursement, still_paid: !rendu });
      return suite === 'ok';
    }
  }
  return !rendu || noter(order, 'refunded');
}
/** Litige ou paiement repris par PayPal : noté pour l'équipe, sans effet sur les crédits. Faux : achat pas encore enregistré. */
export async function noterLitige(capture: string, etat: 'open' | 'resolved' | 'reversed'): Promise<boolean> {
  const order = await commandeDe(capture);
  return !order || base('set_purchase_dispute', { order_ref: order, outcome: etat });
}
