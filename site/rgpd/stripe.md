# Textes préparés pour le paiement : PAS PUBLIÉS, RIEN N'EST ACTIVÉ

Aujourd'hui, le site ne vend rien et n'appelle ni Stripe ni Brevo. Ces textes remplaceront
ceux du registre et de `legal.html` **dans la livraison qui active le paiement**, après
accord sur les droits des crédits. Rédigés le 29 novembre 2026, pas relus par un juriste.

## Fiche 12 du registre. Paiements et remboursements

| | |
|---|---|
| Finalité | Encaisser un paiement, le rembourser en totalité, l'expliquer à l'acheteur, ouvrir le rapport |
| Base légale (à valider) | Contrat ; obligation légale pour les pièces comptables (mode réel) |
| Personnes | Comptes qui paient. Mode test : admins seulement |
| Données chez nous | Compte, offre, montant, mode test ou réel, numéro de session Stripe, états du remboursement et de l'e-mail, dates ; empreinte du bien dont le rapport est ouvert (SHA-256 de l'adresse : pseudonyme, pas anonyme) |
| Jamais chez nous | Carte, nom, adresse de facturation ; l'e-mail du compte n'est pas recopié |
| Tables | `purchases`, `purchase_reports` |
| Accès | La personne : ses achats. Admin : tous les achats, pas les empreintes. Seul le webhook écrit, par quatre fonctions |
| Destinataires | Stripe : numéro du compte, offre, montant, et ce que la personne saisit sur sa page (carte, e-mail). Brevo : e-mail du compte, texte du message, donc le montant. Ni l'un ni l'autre ne reçoit l'adresse du bien de notre part |
| Hors UE | Stripe : Stripe, LLC (États-Unis) parmi les destinataires, selon son accord. Brevo : à confirmer |
| Durée | Mode test : [à décider, proposé : 3 mois après la fin des essais]. Mode réel : pièces comptables, 10 ans (article L. 123-22 du code de commerce, à valider). Empreintes : avec le compte. Chez Stripe et Brevo : leurs durées, [à confirmer] |
| Compte supprimé | L'achat reste, sans lien avec le compte chez nous ; les empreintes partent. Stripe garde le numéro du compte (`client_reference_id`) et nous le numéro de session (`session_id`) : le rapprochement reste possible par Stripe, durée à décider |
| Sécurité | Aucun champ de carte : page hébergée par Stripe. Montant fixé par le serveur. Envois de Stripe signés (cinq minutes). Secrets dans les réglages de la fonction. E-mail sans lien ni image ; suivi à couper dans Brevo |
| Écarts | États « à traiter » lus à la main dans Supabase ; rapport encore déverrouillé à l'affichage seulement |

Destinataires : Stripe ([accord de traitement](https://stripe.com/legal/dpa), version du
28 septembre 2026 : sous-traitant pour le paiement, responsable pour la fraude et la
lutte contre le blanchiment ; société contractante à lire dans le contrat) ; Brevo
(sous-traitant : accord à signer). Une réponse à l'e-mail arrive dans la boîte de contact (Gmail, fiche 11). Hôtes du serveur : `api.stripe.com`, `api.brevo.com` ;
page ouverte dans le navigateur : `checkout.stripe.com`.

## Politique de protection des données (`legal.html`)

- Données : « Si vous payez : votre compte, l'offre, le montant, la date et l'état du
  remboursement. Votre carte est saisie chez Stripe ; nous ne la voyons jamais. »
- Destinataires : « Stripe encaisse et rembourse. Brevo envoie l'e-mail qui l'annonce : il
  reçoit l'adresse de votre compte et le montant. »
- Navigateur : « Pendant le paiement, le bien choisi est gardé dans l'onglet, jusqu'à sa
  fermeture (`paiement`, sessionStorage). Stripe ne le reçoit pas. »
- Suppression du compte : « L'achat est gardé, sans lien avec votre compte chez nous, le
  temps demandé par la loi. Stripe garde le numéro de votre compte avec le paiement. »
- À retirer : « Rien n'est vendu », « aucun prestataire de paiement n'est appelé », et la
  partie « Pourquoi des prix et un bouton Payer » si le faux guichet ferme.

## Avant le clic, si l'utilisateur le veut

> Previo est en test. Vous allez vraiment payer 32,99 € par carte, puis nous vous
> remboursons tout, automatiquement. Le rapport vous est offert. Le remboursement peut
> prendre 5 à 10 jours ouvrés, parfois plus, selon votre banque.

## Conditions de vente

Le plan à remplir est dans [legal.html](../legal.html#cgv). S'y ajoute : « Pendant la
période de test, tout paiement est remboursé en totalité sans que vous ayez à le demander.
Ce geste ne remplace pas vos droits : rétractation, garanties légales, médiateur. »
À faire qualifier par un juriste : vente remboursée d'office, ou service gratuit.
