// Reçoit les événements de PayPal. Signature vérifiée par PayPal lui-même (verify-webhook-signature) : ni certificat à télécharger,
// ni X.509 à lire ici. L'événement ne sert qu'à savoir quoi relire : le rejouer ne fait rien de plus.
// 2xx : reçu. 4xx et 5xx : PayPal réessaie, jusqu'à 25 fois en trois jours, puis seulement si on renvoie l'événement.
import { Panne, idWebhook, ouvert, paypal } from '../_shared/paypal.ts';
import { commandeDe, estId, noterLitige, suivreRemboursement, traiter } from '../_shared/achat.ts';
declare const Deno: { serve(fn: (r: Request) => Promise<Response>): void };

const dire = (status: number, texte: string) => new Response(texte, { status });
const CHAMPS = { auth_algo: 'paypal-auth-algo', cert_url: 'paypal-cert-url', transmission_id: 'paypal-transmission-id', transmission_sig: 'paypal-transmission-sig', transmission_time: 'paypal-transmission-time' };

/** `corps` : le texte reçu, déjà reconnu comme un objet JSON, renvoyé tel quel : PayPal en vérifie chaque octet. */
async function signe(entetes: Headers, corps: string): Promise<boolean> {
  const champs: Record<string, string> = { webhook_id: idWebhook() };
  for (const [champ, entete] of Object.entries(CHAMPS)) {
    const valeur = entetes.get(entete) ?? '';
    if (!valeur || valeur.length > 500) return false;
    champs[champ] = valeur;
  }
  if (!/^https:\/\/api(-m)?(\.sandbox)?\.paypal\.com\//.test(champs.cert_url)) return false;
  const r = await paypal('/v1/notifications/verify-webhook-signature', `${JSON.stringify(champs).slice(0, -1)},"webhook_event":${corps}}`);
  return r.ok && r.corps.verification_status === 'SUCCESS';
}

// L'encaissement visé par un remboursement ou une reprise : lien « up ».
const captureVisee = (o: any): string | undefined => {
  const href = o?.links?.find((l: any) => l?.rel === 'up')?.href;
  return typeof href === 'string' ? href.match(/\/captures\/([A-Z0-9]{8,20})$/)?.[1] : undefined;
};

Deno.serve(async (requete) => {
  if (requete.method !== 'POST') return dire(405, 'methode');
  if (!ouvert() || !idWebhook()) return dire(503, 'eteint');
  const corps = await requete.text();
  if (corps.length > 200_000) return dire(413, 'taille');
  let evenement: any;
  try { evenement = JSON.parse(corps); } catch { return dire(400, 'json'); }
  if (!evenement || typeof evenement !== 'object' || Array.isArray(evenement)) return dire(400, 'json');

  try {
    if (!await signe(requete.headers, corps)) return dire(400, 'signature');
    const o = evenement.resource, type = String(evenement.event_type);
    if (type === 'CHECKOUT.ORDER.APPROVED' || /^PAYMENT\.CAPTURE\.(COMPLETED|PENDING|DENIED|DECLINED)$/.test(type)) {
      const order = type.startsWith('CHECKOUT') ? o?.id : estId(o?.id) ? (await commandeDe(o.id))?.order : null;
      if (!estId(order)) return dire(200, 'ignore');
      const issue = await traiter(order);
      // Refusée, attendue, inconnue… : rien à reprendre. Un remboursement ou un e-mail refusé se reprend ; une anomalie reste visible.
      return dire(['a_traiter', 'reessayer', 'anormale'].includes(issue) ? 500 : 200, issue);
    }
    if (type === 'PAYMENT.CAPTURE.REFUNDED' || type === 'PAYMENT.REFUND.PENDING' || type === 'PAYMENT.REFUND.FAILED') {
      const capture = captureVisee(o);
      return !capture || await suivreRemboursement(capture, o.id) ? dire(200, 'suivi') : dire(500, 'inconnu');
    }
    if (type === 'PAYMENT.CAPTURE.REVERSED') {
      const capture = captureVisee(o) ?? (estId(o?.id) ? o.id : undefined);
      return !capture || await noterLitige(capture, 'reversed') ? dire(200, 'litige') : dire(500, 'inconnu');
    }
    if (/^CUSTOMER\.DISPUTE\.(CREATED|UPDATED|RESOLVED)$/.test(type)) {
      for (const t of Array.isArray(o?.disputed_transactions) ? o.disputed_transactions.slice(0, 20) : []) {
        if (estId(t?.seller_transaction_id) && !await noterLitige(t.seller_transaction_id, type.endsWith('RESOLVED') ? 'resolved' : 'open')) return dire(500, 'inconnu');
      }
      return dire(200, 'litige');
    }
    return dire(200, 'ignore');
  } catch (e) {
    console.error('webhook', (e as Error)?.name);
    return dire(e instanceof Panne ? 503 : 500, 'serveur');
  }
});
