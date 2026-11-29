// Reçoit les événements de PayPal. Signature vérifiée par PayPal lui-même (verify-webhook-signature) : ni certificat à télécharger,
// ni X.509 à lire ici. L'événement ne sert qu'à savoir quoi relire : le rejouer ne fait rien de plus.
// 2xx : reçu. 4xx et 5xx : PayPal réessaie, jusqu'à 25 fois en trois jours, puis seulement si on renvoie l'événement.
import { Panne, idWebhook, ouvert, paypal } from '../_shared/paypal.ts';
import { commandeDe, estId, noterLitige, suivreRemboursement, traiter } from '../_shared/achat.ts';
declare const Deno: { serve(fn: (r: Request) => Promise<Response>): void };

const dire = (status: number, texte: string) => new Response(texte, { status });
// Un faux envoi coûte au plus une vérification chez PayPal : tout ce qui peut être refusé avant l'est sans appel, et au-delà de
// 20 signatures fausses par minute (par instance), on ne vérifie plus. PayPal répète ses vrais envois pendant trois jours.
const TAILLE = 200_000, FAUX_MAX = 20;
const TYPES = /^(CHECKOUT\.ORDER\.APPROVED|PAYMENT\.CAPTURE\.(COMPLETED|PENDING|DENIED|DECLINED|REFUNDED|REVERSED)|PAYMENT\.REFUND\.(PENDING|FAILED)|CUSTOMER\.DISPUTE\.(CREATED|UPDATED|RESOLVED))$/;
let faux: number[] = [];

/** Le corps, lu au plus jusqu'à TAILLE octets, ou null. */
async function lireCorps(requete: Request): Promise<string | null> {
  if (Number(requete.headers.get('content-length') ?? 0) > TAILLE) return null;
  const morceaux: Uint8Array[] = [];
  let n = 0;
  const lecteur = requete.body?.getReader();
  for (let m = await lecteur?.read(); m && !m.done; m = await lecteur!.read()) {
    n += m.value.length;
    if (n > TAILLE) { await lecteur!.cancel(); return null; }
    morceaux.push(m.value);
  }
  const tout = new Uint8Array(n);
  let i = 0;
  for (const m of morceaux) { tout.set(m, i); i += m.length; }
  return new TextDecoder().decode(tout);
}

const CHAMPS = { auth_algo: 'paypal-auth-algo', cert_url: 'paypal-cert-url', transmission_id: 'paypal-transmission-id', transmission_sig: 'paypal-transmission-sig', transmission_time: 'paypal-transmission-time' };

const LIMITES: Record<string, RegExp> = { auth_algo: /^[a-zA-Z0-9]{1,100}$/, cert_url: /^https:\/\/api(-m)?(\.sandbox)?\.paypal\.com\/\S{1,450}$/, transmission_id: /^(?!\d+$)\w\S{1,49}$/, transmission_sig: /^\S{2,500}$/, transmission_time: /^\S{1,100}$/ };

/** Les entêtes de PayPal, à la bonne forme et récents, ou null. */
function entetesLus(entetes: Headers): Record<string, string> | null {
  const champs: Record<string, string> = { webhook_id: idWebhook() };
  for (const [champ, entete] of Object.entries(CHAMPS)) {
    champs[champ] = entetes.get(entete) ?? '';
    if (!LIMITES[champ].test(champs[champ])) return null;
  }
  const age = Date.now() - Date.parse(champs.transmission_time);
  return age > -10 * 60e3 && age < 5 * 86400e3 ? champs : null; // trois jours de répétitions, et de la marge
}

/** `corps` : le texte reçu, déjà reconnu comme un objet JSON, renvoyé tel quel : PayPal en vérifie chaque octet. */
async function signe(champs: Record<string, string>, corps: string): Promise<boolean> {
  const r = await paypal('/v1/notifications/verify-webhook-signature', `${JSON.stringify(champs).slice(0, -1)},"webhook_event":${corps}}`);
  if (!r.ok && r.statut !== 400 && r.statut !== 422) throw new Panne();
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
  const champs = entetesLus(requete.headers);
  if (!champs) return dire(400, 'signature');
  const corps = await lireCorps(requete);
  if (corps === null) return dire(413, 'taille');
  let evenement: any;
  try { evenement = JSON.parse(corps); } catch { return dire(400, 'json'); }
  if (!evenement || typeof evenement !== 'object' || Array.isArray(evenement)) return dire(400, 'json');
  const o = evenement.resource, type = String(evenement.event_type);
  if (!TYPES.test(type)) return dire(200, 'ignore');
  faux = faux.filter((t) => t > Date.now() - 60e3);
  if (faux.length >= FAUX_MAX) return dire(429, 'trop');

  try {
    if (!await signe(champs, corps)) { faux.push(Date.now()); return dire(400, 'signature'); }
    if (type === 'CHECKOUT.ORDER.APPROVED' || /^PAYMENT\.CAPTURE\.(COMPLETED|PENDING|DENIED|DECLINED)$/.test(type)) {
      const order = type.startsWith('CHECKOUT') ? o?.id : estId(o?.id) ? await commandeDe(o.id) : null;
      if (!estId(order)) return dire(200, 'ignore');
      const issue = await traiter(order);
      // Seuls un remboursement ou un e-mail refusé se reprennent. Une anomalie remboursée reste notée en base.
      return dire(issue === 'a_traiter' || issue === 'reessayer' ? 500 : 200, issue);
    }
    if (type === 'PAYMENT.CAPTURE.REFUNDED' || type.startsWith('PAYMENT.REFUND.')) {
      const capture = captureVisee(o);
      return !capture || await suivreRemboursement(capture, o.id) ? dire(200, 'suivi') : dire(500, 'inconnu');
    }
    if (type === 'PAYMENT.CAPTURE.REVERSED') {
      const capture = captureVisee(o) ?? (estId(o?.id) ? o.id : undefined);
      return !capture || await noterLitige(capture, 'reversed') ? dire(200, 'litige') : dire(500, 'inconnu');
    }
    for (const t of Array.isArray(o?.disputed_transactions) ? o.disputed_transactions.slice(0, 20) : []) {
      if (estId(t?.seller_transaction_id) && !await noterLitige(t.seller_transaction_id, type.endsWith('RESOLVED') ? 'resolved' : 'open')) return dire(500, 'inconnu');
    }
    return dire(200, 'litige');
  } catch (e) {
    console.error('webhook', (e as Error)?.name);
    return dire(e instanceof Panne ? 503 : 500, 'serveur');
  }
});
