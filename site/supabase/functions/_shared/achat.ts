// Une commande PayPal, de l'approbation à l'e-mail : encaisser, enregistrer, rembourser en totalité, écrire à l'acheteur.
// Appelé par le retour de l'acheteur ET par le webhook : le premier arrivé avance, l'autre ne fait rien de plus.
// Rien n'est cru de l'un ni de l'autre : l'état est relu chez PayPal, chaque étape est notée en base et se reprend sans doublon.
// Le remboursement n'a pas d'interrupteur : le produit est en test, il est offert, en mode test comme en mode réel.
import { PRIX } from './offres.ts';
import { MARQUE, REEL_AUTORISE, Panne, base, cle, euros, paypal } from './paypal.ts';
import { envoyer } from './email.ts';

/** fait ; a_traiter : remboursement refusé ; reessayer : e-mail refusé pour l'instant ; en_attente : PayPal contrôle le paiement ;
 *  refusee ; non_approuvee : pas (ou plus) approuvée ; inattendue : prix changé, jamais encaissée ; anormale : encaissée, mais
 *  pas comme nous l'avions écrite ; inconnue : pas à nous. */
export type Issue = 'fait' | 'a_traiter' | 'reessayer' | 'en_attente' | 'refusee' | 'non_approuvee' | 'inattendue' | 'anormale' | 'inconnue';

const ID = /^[A-Z0-9]{8,20}$/;
export const estId = (x: unknown): x is string => typeof x === 'string' && ID.test(x);

// --- Ce que nous avons écrit dans la commande, et que seul notre serveur peut écrire : le compte, l'offre, le prix ---
export const marque = (compte: string, rapports: number, cents: number): string => [MARQUE, compte, rapports, cents].join(':');
function lireMarque(texte: unknown) {
  const m = typeof texte === 'string' && texte.match(/^([a-z]+):([0-9a-f-]{36}):(\d{1,3}):(\d{1,7})$/);
  return m && m[1] === MARQUE ? { compte: m[2], rapports: Number(m[3]), cents: Number(m[4]) } : null;
}
export const estANous = (texte: unknown): boolean => lireMarque(texte) !== null;

type Capture = { id: string; status: string; amount: { currency_code: string; value: string } };
const captureDe = (commande: any): Capture | null => {
  const c = commande?.purchase_units?.[0]?.payments?.captures?.at(-1);
  return c && estId(c.id) ? c : null;
};
const noter = (order: string, outcome: string) => base('set_purchase_refund', { order_ref: order, outcome });

/** `compte` : seul ce compte peut faire avancer la commande (retour de l'acheteur). Sans lui : le webhook. */
export async function traiter(order: string, compte?: string): Promise<Issue> {
  const lue = await paypal(`/v2/checkout/orders/${order}`);
  if (!lue.ok) return 'inconnue';
  let commande = lue.corps;
  const unite = commande.purchase_units?.[0], m = lireMarque(unite?.custom_id);
  if (!m || (compte && m.compte !== compte)) return 'inconnue';
  const juste = commande.id === order && commande.intent === 'CAPTURE' && commande.purchase_units.length === 1 && m.rapports > 0
    && unite.amount?.currency_code === 'EUR' && unite.amount.value === euros(m.cents);
  let capture = captureDe(commande);
  if (!juste) { console.error('commande', 'anormale'); return capture ? 'anormale' : 'inattendue'; }
  if (!capture) {
    if (commande.status !== 'APPROVED') return 'non_approuvee';
    // Le prix a changé depuis : la commande n'est pas encaissée, elle expire seule.
    if (PRIX[m.rapports] !== m.cents) return 'inattendue';
    // Une commande ne s'encaisse qu'une fois chez PayPal. La date : après un refus, l'acheteur peut approuver un autre moyen.
    const r = await paypal(`/v2/checkout/orders/${order}/capture`, {}, await cle('encaisser', order, commande.update_time ?? ''));
    if (r.ok) commande = r.corps;
    else if (r.motif === 'ORDER_ALREADY_CAPTURED') commande = (await paypal(`/v2/checkout/orders/${order}`)).corps;
    else if (r.motif === 'ORDER_NOT_APPROVED' || r.motif === 'PAYER_ACTION_REQUIRED') return 'non_approuvee';
    else return 'refusee';
    capture = captureDe(commande);
    if (!capture) throw new Panne();
  }
  if (capture.amount?.currency_code !== 'EUR' || capture.amount.value !== euros(m.cents)) { console.error('commande', 'montant'); return 'anormale'; }

  const etat = ({ COMPLETED: 'paid', REFUNDED: 'paid', PARTIALLY_REFUNDED: 'paid', PENDING: 'pending', DECLINED: 'declined', FAILED: 'declined' } as Record<string, string>)[capture.status];
  if (!etat) throw new Panne();
  const achat = await base('record_purchase', {
    order_ref: order, capture_ref: capture.id, buyer: m.compte, reports_count: m.rapports, cents: m.cents, live: REEL_AUTORISE, outcome: etat,
  });
  if (etat === 'declined') return 'refusee';
  if (etat === 'pending') return 'en_attente'; // ni crédit, ni remboursement possible avant la fin du contrôle

  if (achat.status !== 'refunded' && achat.status !== 'refund_pending') {
    await noter(order, 'refund_requested');
    const rendu = capture.status === 'REFUNDED' ? 'refunded' : await rembourser(capture.id, m.cents, achat.refund_failures);
    await noter(order, rendu ?? 'refund_failed');
    if (!rendu) return 'a_traiter';
  }
  return await ecrire(order, m) ? 'fait' : 'reessayer';
}

/** Rembourse tout ce qui reste : 'refunded', 'refund_pending', ou null si PayPal ne l'a pas accepté en totalité. */
async function rembourser(capture: string, cents: number, echecs: number): Promise<string | null> {
  // Sans montant : le reste. PayPal refuse de rendre plus que le paiement, même avec une autre clé.
  const r = await paypal(`/v2/payments/captures/${capture}/refund`, {}, await cle('rembourser', capture, echecs));
  const total = r.ok && r.corps.amount?.currency_code === 'EUR' && r.corps.amount.value === euros(cents);
  if (total && r.corps.status === 'COMPLETED') return 'refunded';
  if (total && r.corps.status === 'PENDING') return 'refund_pending';
  if (r.ok || r.motif === 'CAPTURE_FULLY_REFUNDED' || r.motif === 'CAPTURED_AMOUNT_FULLY_REFUNDED') {
    // Une partie déjà rendue, ou une réponse perdue : le total se lit sur l'encaissement.
    const lue = await paypal(`/v2/payments/captures/${capture}`);
    if (lue.ok && lue.corps.status === 'REFUNDED') return 'refunded';
    return lue.ok && !r.ok ? 'refund_pending' : null;
  }
  return null;
}

// Rend faux si Brevo a clairement refusé pour l'instant : le webhook sera répété. Ne change rien au paiement.
async function ecrire(order: string, m: { rapports: number; cents: number }): Promise<boolean> {
  const [reservation] = await base('claim_purchase_email', { order_ref: order });
  if (!reservation) return true;
  const { etat, reessayer } = await envoyer(reservation.email, { cle: reservation.id, cents: m.cents, rapports: m.rapports, reel: REEL_AUTORISE });
  await base('set_purchase_email', { order_ref: order, outcome: etat });
  return !reessayer;
}

/** Un encaissement, relu chez PayPal : sa commande, si elle est à nous. */
export async function commandeDe(capture: string): Promise<{ order: string; status: string } | null> {
  const r = await paypal(`/v2/payments/captures/${capture}`);
  if (!r.ok || !estANous(r.corps.custom_id)) return null;
  const order = r.corps.supplementary_data?.related_ids?.order_id;
  if (!estId(order)) throw new Panne();
  return { order, status: r.corps.status };
}
/** Suite d'un remboursement : abouti plus tard, ou échoué. Faux : achat pas encore enregistré. */
export async function suivreRemboursement(capture: string, remboursement: unknown): Promise<boolean> {
  const c = await commandeDe(capture);
  if (!c) return true;
  if (c.status === 'REFUNDED') return noter(c.order, 'refunded');
  if (!estId(remboursement)) return true;
  const r = await paypal(`/v2/payments/refunds/${remboursement}`);
  if (r.ok && (r.corps.status === 'FAILED' || r.corps.status === 'CANCELLED')) return noter(c.order, 'refund_failed');
  return true;
}
/** Litige ou paiement repris par PayPal : noté pour l'équipe, sans effet sur les crédits. Faux : achat pas encore enregistré. */
export async function noterLitige(capture: string, etat: 'open' | 'resolved' | 'reversed'): Promise<boolean> {
  const c = await commandeDe(capture);
  return !c || base('set_purchase_dispute', { order_ref: c.order, outcome: etat });
}
