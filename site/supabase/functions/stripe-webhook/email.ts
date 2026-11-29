// E-mail de remerciement, envoyé par Brevo. Aucun lien ni image : rien à suivre. L'adresse du compte n'est ni gardée ni journalisée.
import { cleBrevo } from '../_shared/stripe.ts';

type Achat = { cle: string; cents: number; offre: number; reel: boolean };

export function message({ cents, offre, reel }: Omit<Achat, 'cle'>) {
  const montant = `${(cents / 100).toFixed(2).replace('.', ',')} €`;
  const rapports = offre > 1 ? `Vos ${offre} rapports vous sont offerts` : 'Votre rapport vous est offert';
  const paragraphes = [
    ...(reel ? [] : ['[Test] Cet e-mail vient d’un essai : aucune vraie carte n’a été débitée et aucune somme ne circule.']),
    'Bonjour,',
    'Merci pour votre engagement : en allant jusqu’au paiement, vous nous aidez à savoir si Previo est utile.',
    `Previo est encore en test. Pour l’instant, il est donc offert : nous avons demandé le remboursement total de votre paiement de ${montant}, sur la carte utilisée, et Stripe, notre prestataire de paiement, l’a accepté. Vous n’avez rien à faire.`,
    'Le délai dépend de votre banque : souvent de 5 à 10 jours ouvrés, parfois plus. Le paiement peut aussi disparaître simplement de votre relevé.',
    `${rapports}.`,
    'Une question, ou un remboursement qui n’arrive pas ? Répondez à cet e-mail.',
    'L’équipe Previo',
  ];
  return {
    subject: `${reel ? '' : '[Test] '}Merci ! Votre paiement Previo est remboursé`,
    textContent: paragraphes.join('\n\n'),
    // Aucun texte venu d'ailleurs : rien à échapper.
    htmlContent: `<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body>${paragraphes.map((p) => `<p>${p}</p>`).join('')}</body></html>`,
  };
}

/** `failed` : Brevo a refusé, rien n'est parti. `unknown` : pas de réponse claire, donc jamais renvoyé tout seul. */
export async function envoyer(adresse: string, achat: Achat): Promise<{ etat: 'sent' | 'failed' | 'unknown'; reessayer: boolean }> {
  const cle = cleBrevo();
  if (!cle) { console.error('brevo', 'clé absente'); return { etat: 'failed', reessayer: false }; }
  // Dans les 30 minutes, Brevo refuse un second envoi de même clé (un UUID) : un essai sans réponse peut être répété.
  for (let essai = 0; essai < 2; essai++) {
    try {
      const r = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': cle, 'content-type': 'application/json' },
        body: JSON.stringify({
          sender: { name: 'Previo', email: 'contact@previo.immo' },
          to: [{ email: adresse, contactPixelTrackingConsent: false }],
          ...message(achat), headers: { idempotencyKey: achat.cle },
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (r.ok) return { etat: 'sent', reessayer: false };
      const code = (await r.json().catch(() => null))?.code;
      console.error('brevo', r.status, code);
      if (code === 'duplicate_parameter' || code === 'duplicate_request') return { etat: essai ? 'sent' : 'unknown', reessayer: false };
      if (r.status === 429 || r.status === 503) return { etat: 'failed', reessayer: true };
      if (r.status < 500) return { etat: 'failed', reessayer: false };
    } catch (e) { console.error('brevo', String(e)); }
  }
  return { etat: 'unknown', reessayer: false };
}
