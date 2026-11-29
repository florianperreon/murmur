# Previo, site public : accueil et envoi de photos

HTML, CSS et modules JS, sans framework ni compilation. Supabase reçoit les
demandes et les photos. Tant que `config.js` est vide, le site tourne en mode
démo : tout s'affiche, rien n'est envoyé.

| Fichier | Rôle |
|---|---|
| `DROITS.md`, `AGENTS.md` | Droits d'accès par type d'utilisateur, règles de développement |
| `index.html`, `accueil.js`, `accueil.css`, `contexte.css` | Accueil et recherche d'une adresse |
| `accueil-maison.js`, `animation-maison.html`, `maison.webp` | Maison animée de l'accueil, dans un cadre, chargée après la page ; image fixe sinon |
| `bandeau.js`, `bandeau.css` | Bandeau « À savoir » de la barre du haut : chiffres publics et leur source ; `bandeauApercu(lien)` pour le rapport |
| `fond-pied.svg` | Fond du pied de page (`.pied-nuit`, dans `accueil.css`) |
| `contexte.js`, `rapport-recherche.js`, `rapport-lien.js` | Adresses (IGN), champ de recherche, lien d'annonce |
| `profil.js` | « Vous êtes » : acheteur ou propriétaire, demandé avant la recherche, gardé sur l'appareil seulement ; `.si-acheteur` |
| `annonce-collee.js`, `annonce-lecture.js`, `annonce-recherche.js` | Texte d'annonce collé, accueil et rapport : lu dans le navigateur, adresses probables par les DPE (ADEME) |
| `rapport.html`, `rapport.js`, `rapport.css`, `rapport-affichage.js` | Rapport d'un bien ; l'adresse est dans le fragment (`rapport-fragment.js`) |
| `rapport-sources.js`, `rapport-chapitres.js` | Sources publiques, puis les 11 chapitres et leur niveau |
| `rapport-nav.js` | Navigation du rapport en cartes : une ligne tirée du rapport affiché, partie lue mise en valeur |
| `rapport-visite.js`, `rapport-visite.css` | Liste de visite à cocher ; `documentsLus` y ajoute les documents |
| `rapport-autour.js`, `rapport-autour-sources.js`, `rapport-carte.js`, `rapport-autour.css` | « Autour du bien » : carte et données détaillées |
| `rapport-synthese.js`, `rapport-icones.js` | Pastilles du bien, synthèse et résumés, sans DOM ; icônes |
| `scan-depart.js`, `rapport-scan.js`, `animation-scan.html` | Scan de la maison pendant la lecture, dès le premier affichage, au rythme des sources reçues |
| `rapport-vue.js` | Vue 3D du bien (MapLibre, données IGN) ; plan en images sinon |
| `documents.*`, `documents-*.js` | Dépôt et lecture des PDF dans le navigateur : diagnostics du vendeur |
| `documents-contrat*.js`, `.css` | Compromis ou promesse de vente : 15 thèmes, lecture factuelle ; textes officiels relus dans `documents-contrat-sources.js` |
| `rapport-expert.js`, `.css` | Encart « Expert » du rapport : e-mail préparé |
| `rapport-dossier.js` | Le bien affiché, pour les autres modules (`dossier`, `surDossier`) |
| `tarifs.html`, `.js` ; `commande.html`, `.js` ; `guichet.js`, `.css` | Offres et faux guichet : ni vente, ni champ de paiement (`AGENTS.md`) |
| `paiement.html`, `.js` ; `supabase/` | Paiement PayPal, préparé et éteint : voir « PayPal » |
| `rapport-verrou.js` | Aperçu du rapport : simple affichage, sans protection |
| `mesure.js`, `mesure.css` | Mesure d'audience (PostHog) : étapes sans cookie ; clics et visite après accord, masqués |
| `departs.js` | Comptage des départs vers l'envoi de photos |
| `diagnostic.html`, `diagnostic.js` | Parcours photo ; les vues demandées sont dans `VUES` |
| `avis.html`, `avis.js`, `avis.css` | Lecture et impression d'un avis, par son lien |
| `compte.html`, `compte.js`, `compte.css`, `compte-suppression.js` | Mon compte : connexion, demandes, analyses, suppression du compte |
| `analyses.js`, `rapport-enregistrer.js` | Analyses du compte, et le bouton qui en enregistre une |
| `expert.html`, `expert.js`, `expert.css`, `expert-db.js` | Espace expert |
| `roadmap.html`, `roadmap.js`, `roadmap.css` | Roadmap de l'équipe, réservée aux admins |
| `roadmap-texte.js` | Mise en forme des textes de la roadmap (listes, gras, tableaux, liens), sans HTML |
| `design-system.html`, `.js`, `.css` | Charte et composants, affichés aux admins |
| `retour-google.html`, `.js` | Retour de la connexion Google |
| `legal.html`, `legal.css` | Mentions légales, politique de protection des données, conditions d’utilisation et de vente |
| `rgpd/registre.md` | Registre RGPD, à tenir à jour avec `legal.html` (contrôlé par `just check`) |
| `rgpd/paypal.md` | Textes préparés pour le paiement, pas publiés |
| `session.js`, `compte-formulaire.js` | Compte, et seul client Supabase des pages publiques |
| `connexion.js`, `.css` ; `connexion-lien.js` | Fenêtre de connexion (`ouvrirConnexion`) par-dessus une page ; lien « Se connecter » / « Mon compte » des en-têtes |
| `menu-compte.js`, `.css` | Menu du compte des en-têtes, une fois connecté (monté par `connexion-lien.js`) |
| `contact.js` | Adresse de contact (`config.js`) et e-mails préparés (`lienContact`) ; le site n'envoie rien |
| `db.js` | Dépôt des demandes, lecture d'un avis, comptage |
| `config.js` | Adresse et clé publique Supabase (l'adresse est aussi dans la CSP de `rapport.html`), contact, prix affiché, clé publique PostHog |
| `schema.sql`, `tests/` | Tables, droits, stockage des photos, et leurs contrôles |
| `style.css` | Charte : tous les jetons (couleurs, polices, formes), thèmes Papier et Nuit, mise en forme commune |
| `scripts/assembler.py` | Ce que GitHub Pages publie : voir « Adresse du site » |
| `favicon.ico`, `favicon.svg`, `apple-touch-icon.png` | Icône du site, liée dans chaque page, renvois `/site/` compris |
| `pied-3d.js`, `pied-3d-donnees.js` | Pied de page : la vue aérienne se couche en perspective (canvas, sans réseau) ; repris de la maquette, données tirées de `fond-pied.svg` |
| `sw.js`, `fraicheur.js` | Service worker qui revalide chaque fichier du site, inscrit par chaque page ; message si « Ouverture… » dure |

Retirer le service worker : dans la même livraison, enlever son inscription de `fraicheur.js` et remplacer tout `sw.js` par
`addEventListener('install', () => skipWaiting()); addEventListener('activate', (e) => e.waitUntil(registration.unregister()));`,
à laisser en ligne : chaque navigateur se désinscrit à sa visite suivante.

## Commandes

Depuis la racine du dépôt, `just` liste toutes les cibles. `just up` sert le site
sur http://127.0.0.1:8000, sans exposer le reste du dépôt, qui contient des notes
d'interviews. Ouvrir un fichier directement ne marche pas, à cause des modules JS.

## Brancher Supabase

1. Créer un projet sur supabase.com, région Paris (`eu-west-3`).
2. `just copier-schema` copie `schema.sql` : le coller dans SQL Editor, puis Run. Il peut
   être relancé sans risque. Une base aux anciens noms français est renommée sur place,
   lignes gardées : le faire en même temps que la mise en ligne du site.
3. Authentication > Sign In / Providers : inscriptions ouvertes, connexion anonyme
   désactivée, « Confirm email » désactivé, mot de passe de 8 caractères au moins.
   Google (facultatif) : client OAuth « Application Web » chez Google, au nom de Previo, avec l'URI de retour
   `https://<projet>.supabase.co/auth/v1/callback` ; identifiant et secret saisis dans
   Providers > Google, jamais dans le dépôt ; URL Configuration : Site URL et Redirect URLs
   (`https://previo.immo/**`).
4. Project Settings > API Keys : copier l'adresse du projet et la clé
   **publishable** dans `config.js`. Jamais la clé `secret` ni `service_role` :
   le dépôt est public.
5. `just supabase` contrôle le tout, en lecture seule.
6. Expert : il crée son compte sur le site, puis, dans SQL Editor, avec son adresse
   (jamais dans ce dépôt) :
   `insert into public.members (user_id) select id from auth.users where email = 'ADRESSE';`
7. Admin : il crée son compte sur le site, puis, dans Table Editor > `profiles`, mettre
   `is_admin` à vrai sur sa ligne (`user_id` : Authentication > Users). Rien d'autre
   ne le permet.

## PayPal : préparé, éteint

`paypal: false` dans `config.js` : aucune requête, le faux guichet reste seul. `'test'` n'ouvre rien aux
visiteurs : il faut ajouter `&paypal=test` à l'adresse de la page Commande (bien et offre choisis), et être admin,
ce que le serveur vérifie. Le mode réel est fermé par `REEL_AUTORISE` (`supabase/functions/_shared/paypal.ts`) :
seul le bac à sable est appelé, et il refuse un identifiant réel.

**Choix : page PayPal hébergée (Orders v2), sans SDK.** Ni champ ni script de paiement chez nous ; offre, montant et compte fixés par
le serveur. Le bouton PayPal dans la page chargerait son SDK et ouvrirait la CSP ; un lien PayPal.Me ne vérifie ni le compte ni le prix.

Parcours : `paiement.html` envoie l'offre et l'empreinte du bien → `paypal-commande` vérifie le compte, ouvre la commande chez PayPal et la note en base
(`purchase_orders` : compte, offre, prix, vendeur, bien) avant de montrer sa page → au retour, la même fonction
encaisse ; `paypal-webhook` fait pareil de son côté. Le premier arrivé avance, l'autre ne fait rien. Tous deux suivent `_shared/achat.ts` :
relire la commande chez PayPal et la comparer à celle notée, encaisser, enregistrer (la base ouvre ce bien-là, et aucun autre), rembourser tout, écrire par Brevo. Chaque étape est notée et se reprend, avec un
`PayPal-Request-Id` fixe. Le remboursement n'a pas d'interrupteur. Un événement est vérifié par PayPal (`verify-webhook-signature`) :
pas de certificat à télécharger ni à lire ici, au prix d'un appel par événement. Le rejouer ne fait rien. L'adresse du
webhook se termine par une clé secrète : sans elle, un envoi est refusé sans un appel, aussi nombreux soient-ils.
Une commande que notre serveur n'a pas ouverte ne vaut rien. Une erreur inattendue de PayPal (400, 403, 404) rend 503 : l'événement sera répété.

| `purchases` | Sens | Que faire |
|---|---|---|
| `status` : `pending` | PayPal contrôle le paiement : ni crédit ni remboursement | Attendre ; regarder dans PayPal si cela dure |
| `status` : `declined` | Refusé, rien de débité | Rien |
| `status` : `refund_failed` | PayPal a refusé ou rendu une partie | Renvoyer l'événement du paiement ; sinon rembourser dans PayPal (180 jours), puis le renvoyer |
| `status` : `paid`, `refund_requested` qui durent | Panne | Renvoyer l'événement du paiement |
| `refund_doubt` | PayPal annonce l'échec d'un remboursement inconnu, et l'encaissement n'est pas remboursé | Renvoyer l'événement ne change rien : rembourser dans PayPal, puis lever le doute dans SQL Editor (`update public.purchases set refund_doubt = false where order_id = '…'`) |
| `anomaly` | Encaissé, mais pas comme la page notée (montant, devise, vendeur…) : ni crédit ni e-mail, remboursé | Comprendre pourquoi ; rembourser dans PayPal si `refund_failed` |
| `dispute` : `open`, `reversed` | Litige, ou paiement repris par PayPal ; les crédits restent | Répondre dans PayPal |
| `email_status` : `failed` | Brevo a refusé (clé, expéditeur) | Corriger, puis renvoyer l'événement : un seul e-mail part |
| `email_status` : `unknown`, ou `sending` qui dure | Pas de réponse claire : jamais renvoyé seul | Regarder dans Brevo ; non parti : remettre `none`, puis renvoyer |

`needs_action` vaut vrai pour tout ce qui est à traiter. PayPal répète seul un événement refusé, 25 fois en trois jours ; ensuite, le
renvoyer par son API (`webhooks-events/{id}/resend`).

**Prix.** Deux lignes : `TOTAUX` (`guichet.js`) et `PRIX` (`supabase/functions/_shared/offres.ts`, puis redéployer). La clé est le nombre de
rapports, donc de crédits : rien d'autre à changer côté serveur ni en base. `just check` refuse un écart, et dit quoi reprendre dans
`tarifs.html`, `legal.html` et les scripts qui citent une offre. Une commande ouverte à l'ancien prix n'est pas encaissée.
Un changement de prix coupe les mesures : celles d'avant ne se comparent pas. Les lire par leur propriété `prix`. Le 29 novembre 2026,
1, 2 et 3 rapports à 32,99, 43,98 et 59,97 € sont devenus 1, 3 et 10 rapports à 1,99, 4,99 et 9,99 €.

**Crédits.** Un achat de N rapports donne N crédits au compte, tenus par la base (règles dans `paypal.sql`).
`unlock_report` en consomme un, une fois par bien ; un bien, c'est l'adresse telle qu'affichée, ou le lien d'annonce.
Pas encore fait : le nombre de crédits dans Mon compte, et le rapport qui s'ouvre seul depuis un autre appareil.

Mettre en route le mode test (l'utilisateur) :

1. Les droits sont dans `DROITS.md`. Le coordinateur applique `supabase/paypal.sql` après relecture. Retrait écrit en tête du fichier.
2. [developer.paypal.com](https://developer.paypal.com) > Apps & Credentials, **Sandbox** : Default Application, ou Create App.
   Copier le Client ID et le Secret dans Supabase > Edge Functions > Secrets : `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`. Nulle part ailleurs.
3. Testing Tools > Sandbox Accounts : un compte Business (vendeur) et un compte Personal (acheteur) existent déjà ; e-mail et mot de passe
   dans View/Edit Account.
4. Avec la CLI Supabase, depuis la racine : `supabase login`, puis
   `supabase functions deploy --workdir site --project-ref sizikpzfgymyysgbeqdr`. `supabase/config.toml` règle `verify_jwt`.
5. Choisir une longue clé (`openssl rand -hex 32`) et la mettre dans le secret `PAYPAL_WEBHOOK_CLE`. Dans l'application bac à sable, ajouter un webhook :
   `https://sizikpzfgymyysgbeqdr.supabase.co/functions/v1/paypal-webhook/CETTE_CLE`, événements
   `CHECKOUT.ORDER.APPROVED`, `PAYMENT.CAPTURE.COMPLETED`, `.PENDING`, `.DENIED`, `.DECLINED`, `.REFUNDED`, `.REVERSED`, `PAYMENT.REFUND.PENDING`, `PAYMENT.REFUND.FAILED`,
   `CUSTOMER.DISPUTE.CREATED`, `.UPDATED`, `.RESOLVED`. Copier son Webhook ID dans `PAYPAL_WEBHOOK_ID`. Le simulateur de PayPal ne sert pas : sa signature ne se vérifie pas ainsi.
6. Brevo : domaine `previo.immo` vérifié, expéditeur `contact@previo.immo` (une adresse Gmail ne peut pas l'être), réponses vers
   `previo.immo@gmail.com` (`replyTo`), suivi des ouvertures et des clics coupé dans le compte. Clé API dans le secret `BREVO_API_KEY`.
   Sans elle, paiement et remboursement marchent.
7. `paypal: 'test'` dans `config.js`, par une livraison. Les retours sont fixés dans `SITE`.
8. Essayer en admin, avec le compte Personal : payer, annuler, double clic, autre compte non admin, trois rapports. Au premier essai, vérifier dans PayPal
   ce que la doc lue ne montre pas : le `token` ajouté aux adresses de retour et d'annulation, `payee.merchant_id` dans la commande (sans lui, rien ne s'ouvre), le lien `up` d'un remboursement, `disputed_transactions` d'un litige.

Avant le mode réel : compte PayPal **Business** vérifié au nom de la société (SIRET, TVA, facturation), CGV, rétractation et sa renonciation, médiateur, accord Brevo,
textes de `rgpd/paypal.md`, rapport lu sur le compte et non sur l'onglet, bouton conforme, `REEL_AUTORISE`. PayPal
[ne rend pas ses frais](https://www.paypal.com/fr/cshelp/article/comment-%C3%A9mettre-un-remboursement%C2%A0-help101) sur un remboursement. Il peut bloquer une partie du solde selon, entre autres,
[le nombre de retours, d'oppositions et de litiges](https://www.paypalobjects.com/marketing/ua/OA/useragreement-full/fr-FR-012226.pdf), et suspendre des paiements si les annulations augmentent soudain : lui faire valider une offre remboursée à 100 %.

Sources, lues le 29 novembre 2026. PayPal : schémas officiels [Orders 2.36](https://developer.paypal.com/api/orders/v2/schema.json), [Payments](https://developer.paypal.com/api/payments/v2/schema.json) et
[Webhooks](https://developer.paypal.com/api/webhooks/v1/schema.json), [événements](https://developer.paypal.com/api/rest/webhooks/event-names/), [signature et répétitions](https://developer.paypal.com/api/rest/webhooks/rest/),
[paiement en attente](https://developer.paypal.com/payment-methods/webhooks.md), [idempotence](https://developer.paypal.com/api/rest/reference/idempotency/), [réponses](https://developer.paypal.com/api/rest/responses/), [identifiants](https://developer.paypal.com/api/rest/).
`paypal.com` refuse la lecture automatique : frais et [délais](https://www.paypal.com/fr/cshelp/article/where-is-my-refund-help130) viennent d'extraits d'un moteur de recherche, à relire à la main.
Supabase : [secrets](https://supabase.com/docs/guides/functions/secrets), [réglages](https://supabase.com/docs/guides/functions/function-configuration), [clés](https://supabase.com/docs/guides/api/api-keys), [déploiement](https://supabase.com/docs/guides/functions/deploy).
Brevo : [envoi](https://developers.brevo.com/reference/sendtransacemail), [idempotence](https://developers.brevo.com/docs/heterogenous-versions-batch-emails.md).

## Adresse du site

`https://previo.immo/` : fichier `CNAME` à la racine du dépôt, GitHub Pages, HTTPS imposé. `florianperreon.github.io/murmur/` y renvoie (301).
`.github/workflows/pages.yml` assemble le site à la racine et les pages de l'équipe à leur place (`/equipe/`, et les dossiers
`artefact`, `platform`, `visuels`), avec une page de renvoi par ancienne adresse `/site/…`. À la main, dans un dossier neuf :
`python3 -I site/scripts/assembler.py . <dossier>`. Un nouveau dossier à publier se déclare dans ce script.

Pages : Source **GitHub Actions**, **Enforce HTTPS** coché. Retour arrière : Source **Deploy from a branch** (`main`, `/`) ; le site
revient à `/site/`, que `just ship` ne sait plus vérifier.

L'adresse est aussi écrite dans `scripts/livrer.sh` (`URL_PROD`), dans `SITE` (`supabase/functions/_shared/paypal.ts` : redéployer
`paypal-commande` après un changement) et dans Supabase (URL Configuration). L’URI de retour déclarée chez Google est celle de Supabase : elle ne change pas.

## Avant de diffuser le lien

- Contact : `previo.immo@gmail.com`, une boîte Gmail. Décider qui la lit, sa durée de conservation et comment vérifier qui écrit, et y activer la
  double authentification. L'adresse s'écrit dans `config.js` (messages des scripts), en dur dans `legal.html`, `expert.html`, `tarifs.html` et `avis.html`
  (lisibles sans JavaScript) et dans `CONTACT` (`supabase/functions/_shared/paypal.ts`) : `assembler.py` refuse un écart.
- Chaque semaine, effacer dans l'espace expert les photos sans demande : `schema.sql` efface seul les demandes
  à trois mois (`pg_cron`, journal dans `erasures`), pas les fichiers.
- Faire relire `VUES` et les trois niveaux d'avis par l'expert de l'équipe.
- Choisir si un prix est affiché (`prix` dans `config.js`).
- Le formulaire n'a pas de protection contre les robots : ajouter un captcha
  (Cloudflare Turnstile) si le lien circule au-delà des testeurs.

Les données reçues restent dans Supabase : ne jamais les copier dans ce dépôt.
