// E-mail de remerciement, envoyé par Brevo. Aucun lien ni image : rien à suivre. L'adresse du compte n'est ni gardée ni journalisée.
import { CONTACT, cleBrevo } from './paypal.ts';

type Achat = { cle: string; cents: number; rapports: number; reel: boolean };

export function message({ cents, rapports, reel }: Omit<Achat, 'cle'>) {
  const montant = `${(cents / 100).toFixed(2).replace('.', ',')} €`;
  const offerts = rapports > 1 ? `Vos ${rapports} rapports vous sont offerts` : 'Votre rapport vous est offert';
  const paragraphes = [
    ...(reel ? [] : ['[Test] Cet e-mail vient d’un essai : aucun vrai compte n’a été débité et aucune somme ne circule.']),
    'Bonjour,',
    'Merci pour votre engagement : en allant jusqu’au paiement, vous nous aidez à savoir si Previo est utile.',
    `Previo est encore en test. Pour l’instant, il est donc offert : nous avons demandé le remboursement total de votre paiement de ${montant}, vers le moyen de paiement utilisé, et PayPal, notre prestataire de paiement, l’a accepté. Vous n’avez rien à faire.`,
    'Le délai dépend de votre moyen de paiement et de votre banque : le jour même sur un solde PayPal, souvent 5 jours ouvrés sur une carte ou un compte bancaire, parfois 30 jours.',
    `${offerts}.`,
    'Une question, ou un remboursement qui n’arrive pas ? Répondez à cet e-mail.',
    'L’équipe Previo',
  ];
  return {
    subject: `${reel ? '' : '[Test] '}Merci ! Votre remboursement Previo est en cours`,
    textContent: paragraphes.join('\n\n'),
    // Aucun texte venu d'ailleurs : rien à échapper.
    htmlContent: `<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body>${paragraphes.map((p) => `<p>${p}</p>`).join('')}</body></html>`,
  };
}

/** `failed` : Brevo a refusé dès le premier essai, rien n'est parti. `unknown` : pas de réponse claire, jamais renvoyé tout seul. */
export async function envoyer(adresse: string, achat: Achat): Promise<{ etat: 'sent' | 'failed' | 'unknown'; reessayer: boolean }> {
  const cle = cleBrevo();
  if (!cle) { console.error('brevo', 'clé absente'); return { etat: 'failed', reessayer: false }; }
  // Dans les 30 minutes, Brevo refuse un second envoi de même clé (un UUID) : un essai sans réponse claire peut être
  // répété, une fois. Après lui, seul un succès est une certitude : le premier a pu partir, quel que soit le refus du second.
  for (let essai = 0; essai < 2; essai++) {
    try {
      const r = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': cle, 'content-type': 'application/json' },
        body: JSON.stringify({
          // Expéditeur sur le domaine vérifié chez Brevo : Gmail ne peut pas l'être. Les réponses vont à l'adresse de contact.
          sender: { name: 'Previo', email: 'contact@previo.immo' },
          replyTo: { name: 'Previo', email: CONTACT },
          to: [{ email: adresse, contactPixelTrackingConsent: false }],
          ...message(achat), headers: { idempotencyKey: achat.cle },
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (r.ok) return { etat: 'sent', reessayer: false };
      const code = (await r.json().catch(() => null))?.code;
      console.error('brevo', r.status, code);
      if (r.status >= 500) continue;
      const doublon = code === 'duplicate_parameter' || code === 'duplicate_request';
      if (essai || doublon) break;
      return { etat: 'failed', reessayer: r.status === 429 };
    } catch (e) { console.error('brevo', (e as Error)?.name); }
  }
  return { etat: 'unknown', reessayer: false };
}
