// Pour un compte connecté ; en mode test, pour un admin. Deux demandes, et rien d'autre n'est lu de la page :
//   { offre: nombre de rapports, bien: empreinte } ouvre une page de paiement PayPal et rend { id, url } ; le montant vient d'offres.ts,
//     et l'empreinte du bien reste chez nous : c'est ce bien, et lui seul, que ce paiement ouvrira ;
//   { commande: numéro } encaisse au retour la commande de ce compte, et rend { issue }.
import { PRIX } from '../_shared/offres.ts';
import { MARQUE, PAGE, REEL_AUTORISE, SITE, base, cle, euros, ouvert, paypal, supabase } from '../_shared/paypal.ts';
import { estId, marchand, traiter } from '../_shared/achat.ts';
declare const Deno: { serve(fn: (r: Request) => Promise<Response>): void };

const CORS = {
  'access-control-allow-origin': new URL(SITE).origin,
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage',
  'access-control-allow-methods': 'POST, OPTIONS', vary: 'Origin',
};
const repondre = (status: number, corps: unknown) => Response.json(corps, { status, headers: CORS });
const refuser = (status: number, code: string) => repondre(status, { code });

const FENETRE = 600; // secondes : dans cette fenêtre, le même achat redemandé rend la même commande (double clic, rechargement)

Deno.serve(async (requete) => {
  if (requete.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (requete.method !== 'POST') return refuser(405, 'methode');
  if (!ouvert()) return refuser(503, 'eteint');
  const jeton = requete.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!jeton) return refuser(401, 'session');
  let offre: unknown, bien: unknown, commande: unknown;
  try { ({ offre, bien, commande } = await requete.json()); } catch { /* refusé plus bas */ }
  const achat = typeof offre === 'number' && Object.hasOwn(PRIX, offre) && typeof bien === 'string' && /^[0-9a-f]{64}$/.test(bien), retour = offre === undefined && estId(commande);
  if (!achat && !retour) return refuser(400, 'demande');

  try {
    // Le compte, demandé à Supabase : un jeton forgé, périmé ou d'un compte supprimé est refusé.
    const r = await supabase('/auth/v1/user', jeton);
    if (!r.ok) return refuser(r.status < 500 ? 401 : 502, r.status < 500 ? 'session' : 'serveur');
    const compte = await r.json();
    if (typeof compte?.id !== 'string' || !compte.email) return refuser(401, 'session');
    // Mode test : réservé aux admins, que la base désigne.
    if (!REEL_AUTORISE) {
      const admin = await supabase('/rest/v1/rpc/is_admin', jeton, {});
      if (!admin.ok) return refuser(502, 'serveur');
      if (await admin.json() !== true) return refuser(403, 'reserve');
    }
    if (retour) return repondre(200, { issue: await traiter(commande as string, compte.id) });

    const rapports = offre as number, cents = PRIX[rapports];
    const achats = await supabase(`/rest/v1/purchases?select=status&user_id=eq.${encodeURIComponent(compte.id)}`, jeton);
    if (!achats.ok) return refuser(502, 'serveur');
    const lus: { status: string }[] = await achats.json();
    if (lus.some((p) => p.status === 'pending')) return refuser(409, 'en_controle'); // un paiement en contrôle : pas de second
    const deja = lus.length, fenetre = Math.floor(Date.now() / 1000 / FENETRE);
    // Ni compte, ni e-mail, ni bien, ni donnée de paiement : PayPal les demande lui-même sur sa page.
    const c = await paypal('/v2/checkout/orders', {
      intent: 'CAPTURE',
      purchase_units: [{
        custom_id: MARQUE, description: `Previo, ${rapports} rapport${rapports > 1 ? 's' : ''}${REEL_AUTORISE ? '' : ' (essai)'}`,
        amount: { currency_code: 'EUR', value: euros(cents) },
      }],
      payment_source: { paypal: { experience_context: {
        brand_name: 'Previo', locale: 'fr-FR', landing_page: 'NO_PREFERENCE', user_action: 'PAY_NOW', shipping_preference: 'NO_SHIPPING',
        payment_method_preference: 'IMMEDIATE_PAYMENT_REQUIRED', // pas de moyen à encaissement différé
        return_url: `${SITE}paiement.html`, cancel_url: `${SITE}paiement.html?annule=1`,
      } } },
    }, await cle('commande', compte.id, rapports, cents, bien, deja, fenetre));
    if (!c.ok) return refuser(502, 'serveur');
    // Redemandée après l'approbation, la même commande n'a plus de page à ouvrir.
    if (c.corps.status === 'APPROVED' || c.corps.status === 'COMPLETED') return refuser(409, 'en_cours');
    const url = c.corps.links?.find((l: any) => l.rel === 'payer-action' || l.rel === 'approve')?.href;
    if (!estId(c.corps.id) || typeof url !== 'string' || !url.startsWith(PAGE)) return refuser(502, 'serveur');
    let vendeur = marchand(c.corps);
    if (!vendeur) vendeur = marchand((await paypal(`/v2/checkout/orders/${c.corps.id}`)).corps);
    // Notée avant d'être montrée : sans cette ligne, un paiement ne vaudrait rien.
    await base('open_purchase', { order_ref: c.corps.id, buyer: compte.id, reports_count: rapports, amount: cents, payee_ref: vendeur, report: bien, live: REEL_AUTORISE });
    return repondre(200, { id: c.corps.id, url });
  } catch (e) {
    console.error('commande', (e as Error)?.name);
    return refuser(502, 'serveur');
  }
});
