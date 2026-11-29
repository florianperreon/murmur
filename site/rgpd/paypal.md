# Textes préparés pour le paiement : PAS PUBLIÉS, RIEN N'EST ACTIVÉ

Aujourd'hui, le site ne vend rien et n'appelle ni PayPal ni Brevo. Ces textes remplaceront
ceux du registre et de `legal.html` **dans la livraison qui active le paiement**. Les droits
sont dans [DROITS.md](../DROITS.md). Rédigés le 29 novembre 2026, pas relus par un juriste.

## Fiche 12 du registre. Paiements et remboursements

| | |
|---|---|
| Finalité | Encaisser un paiement, le rembourser en totalité, l'expliquer à l'acheteur, ouvrir le rapport |
| Base légale (à valider) | Contrat ; obligation légale pour les pièces comptables (mode réel) |
| Personnes | Comptes qui paient. Mode test : admins seulement |
| Données chez nous | Page de paiement ouverte : compte, offre, prix, numéro de commande, empreinte du bien. Paiement : compte, nombre de rapports, montant, mode test ou réel, numéros de commande et d'encaissement PayPal, numéro du remboursement, états du paiement, du remboursement, d'un litige et de l'e-mail, dates ; empreinte du bien dont le rapport est ouvert (SHA-256 de l'adresse : pseudonyme, pas anonyme) |
| Jamais gardé chez nous | Moyen de paiement, nom, adresse, e-mail PayPal de l'acheteur ; l'e-mail du compte n'est pas recopié. Les réponses de PayPal peuvent contenir le nom et l'e-mail PayPal : ils ne sont ni lus, ni enregistrés, ni journalisés |
| Tables | `purchase_orders`, `purchases`, `purchase_reports` |
| Accès | La personne : ses achats. Admin : tous les achats, pas les empreintes. Personne ne lit les pages ouvertes. Seul le serveur de paiement écrit, par ses fonctions |
| Destinataires | PayPal : nombre de rapports, montant (ni le compte, ni son e-mail, ni le bien), et ce que la personne saisit sur sa page. Brevo : e-mail du compte, texte du message, donc le montant. Ni l'un ni l'autre ne reçoit l'adresse du bien de notre part |
| Rôles (à valider) | PayPal (Europe) S.à r.l. et Cie, S.C.A., 22-24 boulevard Royal, Luxembourg, est une banque : responsable de ses propres traitements. Brevo : sous-traitant, accord à signer. Une réponse à l'e-mail arrive dans la boîte de contact (Gmail, fiche 11) |
| Hors UE | PayPal : sa maison mère, PayPal Holdings, Inc., est aux États-Unis ; transferts et garanties à lire dans sa déclaration de confidentialité. Brevo : à confirmer |
| Durée | Page ouverte sans paiement : après 30 jours, effacée à la prochaine page ouverte par n'importe quel compte (sans nouvelle page, elle reste). Page payée : avec l'achat. Mode test : [à décider, proposé : 3 mois après la fin des essais]. Mode réel : pièces comptables, 10 ans (article L. 123-22 du code de commerce, à valider). Empreintes : avec le compte. Chez PayPal et Brevo : leurs durées, [à confirmer] |
| Compte supprimé | L'achat reste, sans lien avec le compte chez nous ; les empreintes partent, y compris celle de chaque page de paiement ouverte, qui perd aussi son compte. PayPal connaît l'acheteur, et nous gardons les numéros de commande et d'encaissement : le rapprochement reste possible avec PayPal, durée à décider |
| Sécurité | Aucun champ ni script de paiement : page hébergée par PayPal. Montant fixé par le serveur. Adresse du webhook secrète ; événements vérifiés par PayPal, puis relus chez lui. Secrets dans les réglages de la fonction. E-mail sans lien ni image ; suivi à couper dans Brevo |
| Écarts | États « à traiter » lus à la main dans Supabase ; rapport encore déverrouillé à l'affichage seulement |

Hôtes du serveur : `api-m.sandbox.paypal.com`, puis `api-m.paypal.com` en réel, et
`api.brevo.com`. Page ouverte dans le navigateur : `www.sandbox.paypal.com`, puis `www.paypal.com`.

Source : [conditions d'utilisation de PayPal France](https://www.paypalobjects.com/marketing/ua/OA/useragreement-full/fr-FR-012226.pdf),
version du 22 janvier 2026, lue le 29 novembre 2026. Une version plus récente peut exister.

## Politique de protection des données (`legal.html`)

- Données : « Si vous payez : votre compte, le nombre de rapports, le montant, la date et l'état
  du paiement et du remboursement. Votre moyen de paiement est saisi chez PayPal ; nous ne le voyons jamais. »
- Destinataires : « PayPal encaisse et rembourse. Brevo envoie l'e-mail qui l'annonce : il
  reçoit l'adresse de votre compte et le montant. »
- Navigateur : « Pendant le paiement, le bien choisi est gardé dans l'onglet, jusqu'à sa
  fermeture (`paiement`, sessionStorage). PayPal ne le reçoit pas. »
- Suppression du compte : « L'achat est gardé, sans lien avec votre compte chez nous, le
  temps demandé par la loi. PayPal garde votre paiement de son côté. »
- À retirer : « Rien n'est vendu », « aucun prestataire de paiement n'est appelé », et la
  partie « Pourquoi des prix et un bouton Payer » si le faux guichet ferme.

## Avant le clic, si l'utilisateur le veut

> Previo est en test. Vous allez vraiment payer par PayPal, puis nous vous remboursons tout,
> automatiquement. Le rapport vous est offert. Le remboursement arrive le jour même sur un
> solde PayPal, souvent en 5 jours ouvrés sur une carte ou un compte bancaire, parfois en 30 jours.

## Conditions de vente

Le plan à remplir est dans [legal.html](../legal.html#cgv). S'y ajoute : « Pendant la
période de test, tout paiement est remboursé en totalité sans que vous ayez à le demander.
Ce geste ne remplace pas vos droits : rétractation, garanties légales, médiateur. »
À faire qualifier par un juriste : vente remboursée d'office, ou service gratuit.
