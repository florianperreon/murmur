// Paiement par la page hébergée de PayPal, éteint par défaut (`paypal` dans config.js). Aucun champ de carte ici.
// Cette page n'envoie que l'offre, puis le numéro de la commande au retour : le compte, le montant et le remboursement sont décidés côté serveur.
// Rien n'est cru de l'adresse de retour : c'est l'achat lu en base, avec le compte, qui fait foi.
import { config } from './config.js';
import { debloquer, euros, lienCommande, lienRapport, lienTarifs, lireDemande, lireOffre } from './guichet.js';
import { pret, supabase, surChangement, utilisateur } from './session.js';

const $ = (id) => document.getElementById(id);
const DELAI = 15000;

// --- Le bien, gardé dans l'onglet pendant le passage chez PayPal, qui ne le reçoit pas ---
const CLE = 'paiement';
function garder() { try { sessionStorage.setItem(CLE, location.hash); } catch { /* le retour se fera sans le bien */ } }
function reprendre() { try { return sessionStorage.getItem(CLE) ?? ''; } catch { return ''; } }

// L'adresse de retour est lue une fois, puis nettoyée. PayPal y ajoute `token`, le numéro de la commande.
const p = new URLSearchParams(location.search);
const annule = p.has('annule');
const commande = !annule && /^[A-Z0-9]{8,20}$/.test(p.get('token') ?? '') ? p.get('token') : null;
let refuse = null; // au retour, rien n'a été débité : on propose de nouveau
if (location.search) history.replaceState(null, '', location.pathname + (location.hash || reprendre()));

let tour = 0;
const d = () => lireDemande();
const o = () => lireOffre();
function elements(nom, textes) { return textes.map((t) => Object.assign(document.createElement(nom), { textContent: t })); }
function lien(texte, href, sec) { return Object.assign(document.createElement('a'), { textContent: texte, href, className: `bouton${sec ? ' sec' : ''}` }); }
function bouton(texte, fn) { return Object.assign(document.createElement('button'), { type: 'button', textContent: texte, className: 'bouton', onclick: fn }); }
function montrer(titre, textes, actions = [], recap = false) {
  document.title = `${titre} · Previo`;
  $('titre').textContent = titre;
  $('texte').replaceChildren(...elements('p', textes));
  $('actions').replaceChildren(...actions.flatMap((a, i) => (i ? [' ', a] : [a])));
  $('erreur').textContent = '';
  $('recap').hidden = !recap;
  $('titre').focus({ preventScroll: true });
}

const MESSAGES = {
  session: 'Votre session a expiré. Reconnectez-vous dans Mon compte, puis réessayez.',
  reserve: 'Ce paiement d’essai est réservé à l’équipe.',
  eteint: 'Le paiement n’est pas ouvert. Rien n’est débité.',
  en_controle: 'PayPal contrôle déjà un de vos paiements. Attendez sa réponse avant d’en faire un autre.',
  en_cours: 'Un paiement vient d’être approuvé et se termine. Attendez quelques minutes, sans payer une seconde fois.',
};
const REFUS = {
  refusee: ['Paiement refusé', 'PayPal a refusé ce paiement. Rien n’a été débité ; vous pouvez essayer un autre moyen.'],
  non_approuvee: ['Paiement non terminé', 'Ce paiement n’a pas été approuvé chez PayPal. Rien n’a été débité.'],
  inattendue: ['Prix changé', 'Le prix a changé depuis l’ouverture de ce paiement : il n’a pas été encaissé. Rien n’a été débité.'],
};
const dire = (e) => MESSAGES[e?.code] ?? 'Le service ne répond pas comme prévu. Réessayez plus tard.';
async function lire(requete) {
  const { data, error, status } = await requete.abortSignal(AbortSignal.timeout(DELAI));
  if (error) throw Object.assign(new Error(error.message), { code: status === 401 ? 'session' : '' });
  return data;
}

async function refDe(bien) {
  const texte = bien.annonce ? `annonce ${bien.annonce}` : `adresse ${bien.adresse.toLowerCase()}`;
  const octets = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte)));
  return [...octets].map((x) => x.toString(16).padStart(2, '0')).join('');
}
const etatDe = async (sb, bien) => lire(sb.rpc('report_state', { report: await refDe(bien) }));
// Dépense un crédit : seulement après un clic.
async function utiliserCredit(sb, offre) {
  const bien = d();
  if (!bien || !await lire(sb.rpc('unlock_report', { report: await refDe(bien) }))) return false;
  debloquer(bien, offre);
  return true;
}
const CONTROLE = ['PayPal contrôle votre paiement : cela peut prendre quelques jours. Ne payez pas une seconde fois. Ensuite, le paiement sera remboursé et le rapport de son bien ouvert dans votre compte : revenez à cette page, depuis ce bien.'];
const enControle = () => montrer('Paiement en attente', CONTROLE, [bouton('Vérifier à nouveau', demarrer)]);
const versRapport = () => [lien('Voir le rapport complet', lienRapport(d()))];

// --- Avant le paiement ---
async function proposer(sb, compte, n) {
  const bien = d(), offre = o();
  const choisir = () => montrer('Choisissez d’abord une offre', ['Il faut un bien et une offre.'], [lien('Voir les tarifs', lienTarifs(bien))]);
  if (!bien) { choisir(); return; }
  const etat = await etatDe(sb, bien);
  if (n !== tour) return;
  if (etat.unlocked) { debloquer(bien, offre?.offre ?? 1); montrer('Rapport déjà ouvert', ['Ce rapport est déjà ouvert pour votre compte. Rien à payer.'], versRapport()); return; }
  if (etat.remaining > 0) {
    montrer('Il vous reste des crédits', [`Vous avez encore ${etat.remaining} crédit${etat.remaining > 1 ? 's' : ''}. Un crédit ouvre le rapport d’un bien, pour toujours dans ce compte : ${bien.adresse ?? 'celui de votre annonce'}. Rien à payer.`],
      [bouton('Utiliser un crédit', (e) => agir(e.target, async () => {
        if (!await utiliserCredit(sb, offre?.offre ?? 1)) throw new Error('reste');
        if (n === tour) montrer('Rapport ouvert', ['Ce rapport est ouvert pour votre compte.'], versRapport());
      }))]);
    return;
  }
  const controle = await lire(sb.from('purchases').select('status').eq('user_id', compte.id).eq('status', 'pending').limit(1));
  if (n !== tour) return;
  if (controle.length) { enControle(); return; }
  if (!offre) { choisir(); return; }
  $('r-bien').textContent = bien.adresse ?? 'Le bien de votre annonce';
  $('r-offre').textContent = offre.nom;
  $('r-total').textContent = euros(offre.total);
  const textes = ['Vous allez payer sur la page de PayPal. Le produit est en test : le paiement est ensuite remboursé en totalité, automatiquement. Le délai du remboursement dépend de votre moyen de paiement et de votre banque.'];
  if (refuse) textes.unshift(REFUS[refuse][1]);
  else if (annule) textes.unshift('Vous êtes revenu sans payer. Rien n’a été débité.');
  montrer(refuse ? REFUS[refuse][0] : annule ? 'Paiement annulé' : 'Votre commande', textes, [bouton(`Payer ${euros(offre.total)} (essai)`, (e) => agir(e.target, () => payer(sb, offre, n))), lien('Annuler', lienCommande(bien, offre), true)], true);
}
// Un seul clic à la fois. Le serveur rend aussi la même commande si on recommence.
async function agir(b, fn) {
  if (b.disabled) return;
  b.disabled = true;
  $('erreur').textContent = '';
  try { await fn(); } catch (e) { console.error(e); $('erreur').textContent = dire(e); b.disabled = false; }
}
async function appeler(sb, body) {
  const { data, error } = await sb.functions.invoke('paypal-commande', { body, signal: AbortSignal.timeout(50000) });
  if (error) throw Object.assign(error, await error.context?.json?.().catch(() => null));
  return data;
}
async function payer(sb, offre, n) {
  const data = await appeler(sb, { offre: offre.offre, bien: await refDe(d()) });
  if (n !== tour) return;
  if (!/^https:\/\/www\.(sandbox\.)?paypal\.com\//.test(data?.url)) throw new Error('adresse');
  garder();
  location.assign(data.url);
}

// --- Au retour ---
const attendre = (ms) => new Promise((r) => { setTimeout(r, ms); });
function textesAchat(a) {
  const textes = [];
  if (a.status === 'refunded' || a.status === 'refund_pending') textes.push(`Merci pour votre engagement. Le produit est en test, donc offert pour l’instant : le remboursement total de ${euros(a.amount_cents / 100)} a été accepté par PayPal. Le délai dépend de votre moyen de paiement et de votre banque : le jour même sur un solde PayPal, souvent 5 jours ouvrés sur une carte ou un compte bancaire, parfois 30 jours.`);
  else if (a.status === 'refund_failed') textes.push('Le produit est en test : ce paiement doit être remboursé en totalité, mais le remboursement n’a pas abouti. L’équipe voit ce paiement et doit s’en occuper.');
  else textes.push('Le produit est en test : ce paiement doit être remboursé en totalité. La demande est en cours.');
  if (a.email_status === 'sent') textes.push('Un e-mail de confirmation vient de vous être envoyé.');
  return textes;
}
async function retour(sb, compte, n) {
  montrer('Paiement en cours de confirmation', ['Nous demandons la confirmation à PayPal. Ne payez pas une seconde fois.']);
  // Le serveur encaisse, ou constate que c'est fait. Sans réponse, le webhook de PayPal prend le relais : on lit la base.
  const issue = await appeler(sb, { commande }).then((x) => x?.issue, (e) => { if (['reserve', 'session', 'eteint'].includes(e.code)) throw e; console.error(e); return null; });
  if (n !== tour) return;
  if (Object.hasOwn(REFUS, issue ?? '')) {
    refuse = issue;
    if (d() && o()) { await proposer(sb, compte, n); return; }
    montrer(REFUS[issue][0], [REFUS[issue][1]], [lien('Voir les tarifs', lienTarifs(d()))]);
    return;
  }
  // Pas à ce compte : rien n'est lu, rien n'est ouvert.
  if (issue === 'inconnue') { montrer('Paiement inconnu', ['Ce paiement n’est pas celui de ce compte. Connectez-vous avec le compte qui a payé.'], [lien('Voir les tarifs', lienTarifs(d()))]); return; }
  let achat = null;
  for (let i = 0; i < 10 && n === tour; i++) {
    if (i) await attendre(2000);
    achat = await lire(sb.from('purchases').select('reports,amount_cents,status,email_status,anomaly').eq('user_id', compte.id).eq('order_id', commande).maybeSingle());
    if (achat && (achat.status === 'pending' || achat.status === 'declined')) break;
    if (achat && !['paid', 'refund_requested'].includes(achat.status) && achat.email_status !== 'sending' && !(achat.email_status === 'none' && achat.status !== 'refund_failed')) break;
    if (achat?.anomaly) break;
  }
  if (n !== tour) return;
  if (achat?.anomaly || issue === 'anormale') { montrer('Paiement à vérifier', ['Ce paiement ne correspond pas à votre commande : il n’ouvre rien. Il doit vous être remboursé ; l’équipe le voit et doit s’en occuper.'], [lien('Voir les tarifs', lienTarifs(d()))]); return; }
  if (achat?.status === 'declined') { montrer(REFUS.refusee[0], [REFUS.refusee[1]], [lien('Voir les tarifs', lienTarifs(d()))]); return; }
  if (achat?.status === 'pending') { enControle(); return; }
  if (!achat) {
    montrer('Paiement en attente', ['La confirmation de PayPal n’est pas encore arrivée pour ce compte. Si vous avez payé, elle peut prendre quelques minutes : ne payez pas une seconde fois.'], [bouton('Vérifier à nouveau', demarrer)]);
    return;
  }
  // C'est la base qui a ouvert le bien de ce paiement. La page le constate, et ne dépense aucun crédit.
  const ouvert = Boolean(d() && await etatDe(sb, d()).then((e) => e.unlocked, (e) => { console.error(e); return false; }));
  if (n !== tour) return;
  if (ouvert) debloquer(d(), achat.reports);
  const textes = textesAchat(achat);
  if (!ouvert) textes.push('Le rapport du bien choisi au moment de payer est ouvert dans votre compte : repartez de son adresse.');
  else if (achat.reports > 1) textes.push('Les autres crédits attendent dans votre compte.');
  montrer('Paiement reçu', textes, ouvert ? versRapport() : [lien('Choisir une adresse', './')]);
}

async function demarrer() {
  const n = ++tour;
  if (config.paypal !== 'test' || !pret) { montrer('Le paiement n’est pas ouvert', ['Rien n’est débité, aucune donnée de paiement n’est demandée.'], [lien('Voir les tarifs', lienTarifs(d()))]); return; }
  $('mode').hidden = false;
  montrer('Paiement', ['Ouverture…']);
  try {
    const compte = await utilisateur();
    if (n !== tour) return;
    if (!compte) {
      const a = lien('Ouvrir Mon compte', 'compte.html');
      a.target = '_blank';
      montrer('Connectez-vous d’abord', ['Payer demande un compte. Connectez-vous dans l’autre onglet, puis revenez ici.'], [a]);
      return;
    }
    const sb = await supabase();
    if (commande && !refuse) { await retour(sb, compte, n); return; }
    if (await lire(sb.rpc('is_admin')) !== true) {
      if (n === tour) montrer('Réservé à l’équipe', [MESSAGES.reserve], [lien('Voir les tarifs', lienTarifs(d()))]);
      return;
    }
    if (n === tour) await proposer(sb, compte, n);
  } catch (e) {
    console.error(e);
    if (n !== tour) return;
    montrer('Le service ne répond pas', commande ? ['Si vous avez payé, ne payez pas une seconde fois : la confirmation se fait sans cette page.'] : ['Rien n’a été débité depuis cette page.'], [bouton('Réessayer', demarrer)]);
    $('erreur').textContent = dire(e);
  }
}

if (config.paypal === 'test') surChangement(demarrer);
addEventListener('pageshow', (e) => { if (e.persisted) demarrer(); }); // retour arrière depuis PayPal
addEventListener('hashchange', demarrer);
demarrer();
