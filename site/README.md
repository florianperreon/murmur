# Previo, site public : accueil et envoi de photos

HTML, CSS et modules JS, sans framework ni compilation. Supabase reçoit les
demandes et les photos. Tant que `config.js` est vide, le site tourne en mode
démo : tout s'affiche, rien n'est envoyé.

| Fichier | Rôle |
|---|---|
| `DROITS.md`, `AGENTS.md` | Droits d'accès par type d'utilisateur, règles de développement |
| `index.html`, `accueil.js`, `accueil.css`, `contexte.css` | Accueil et recherche d'une adresse |
| `accueil-maison.js`, `animation-maison.html`, `maison.webp` | Maison animée de l'accueil, dans un cadre, chargée après la page ; image fixe sinon |
| `fond-pied.svg` | Fond du pied de page (`.pied-nuit`, dans `accueil.css`) |
| `contexte.js`, `rapport-recherche.js`, `rapport-lien.js` | Adresses (IGN), champ de recherche, lien d'annonce |
| `annonce-collee.js`, `annonce-lecture.js`, `annonce-recherche.js` | Texte d'annonce collé, accueil et rapport : lu dans le navigateur, adresses probables par les DPE (ADEME) |
| `rapport.html`, `rapport.js`, `rapport.css`, `rapport-affichage.js` | Rapport d'un bien ; l'adresse est dans le fragment (`rapport-fragment.js`) |
| `rapport-sources.js`, `rapport-chapitres.js` | Sources publiques, puis les 11 chapitres et leur niveau |
| `rapport-visite.js`, `rapport-visite.css` | Liste de visite à cocher ; `documentsLus` y ajoute les documents |
| `rapport-autour.js`, `rapport-autour-sources.js`, `rapport-carte.js`, `rapport-autour.css` | « Autour du bien » : carte et données détaillées |
| `rapport-synthese.js`, `rapport-icones.js` | Pastilles du bien, synthèse et résumés, sans DOM ; icônes |
| `rapport-scan.js`, `animation-scan.html` | Scan de la maison pendant la lecture, au rythme des sources reçues |
| `rapport-vue.js` | Vue 3D du bien (MapLibre, données IGN) ; plan en images sinon |
| `documents.*`, `documents-*.js` | Dépôt et lecture des PDF dans le navigateur : diagnostics du vendeur |
| `documents-contrat*.js`, `.css` | Compromis ou promesse de vente : 15 thèmes, lecture factuelle ; textes officiels relus dans `documents-contrat-sources.js` |
| `rapport-dossier.js` | Le bien affiché, pour les autres modules (`dossier`, `surDossier`) |
| `tarifs.html`, `.js` ; `commande.html`, `.js` ; `guichet.js`, `.css` | Offres et faux guichet : ni vente, ni champ de paiement (`AGENTS.md`) |
| `paiement.html`, `.js` ; `supabase/` | Paiement Stripe, préparé et éteint : voir « Stripe » |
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
| `rgpd/stripe.md` | Textes préparés pour le paiement, pas publiés |
| `session.js`, `compte-formulaire.js` | Compte, et seul client Supabase des pages publiques |
| `connexion.js`, `.css` ; `connexion-lien.js` | Fenêtre de connexion (`ouvrirConnexion`) par-dessus une page ; lien « Se connecter » / « Mon compte » des en-têtes |
| `contact.js` | Adresse de contact (`config.js`) en lien d'e-mail dans les messages |
| `db.js` | Dépôt des demandes, lecture d'un avis, comptage |
| `config.js` | Adresse et clé publique Supabase (l'adresse est aussi dans la CSP de `rapport.html`), contact, prix affiché, clé publique PostHog |
| `schema.sql`, `tests/` | Tables, droits, stockage des photos, et leurs contrôles |
| `style.css` | Charte : tous les jetons (couleurs, polices, formes), thèmes Papier et Nuit, mise en forme commune |
| `scripts/assembler.py` | Ce que GitHub Pages publie : voir « Adresse du site » |
| `favicon.ico`, `favicon.svg`, `apple-touch-icon.png` | Icône du site, liée dans chaque page, renvois `/site/` compris |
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

## Stripe : préparé, éteint

`stripe: false` dans `config.js` : aucune requête, le faux guichet reste seul. `'test'` n'ouvre rien aux
visiteurs : il faut ajouter `&stripe=test` à l'adresse de la page Commande (bien et offre choisis), et être admin,
ce que le serveur vérifie. Le mode réel est fermé par `REEL_AUTORISE` (`supabase/functions/_shared/stripe.ts`) :
une clé ou un événement réel est refusé.

**Choix : Checkout hébergé, ouvert par une fonction Supabase.**

| Solution | Pour | Contre |
|---|---|---|
| Payment Links | Sans code serveur | Lien ouvert à tous, compte non vérifié ; prix convertis dans la devise locale (toujours actif) |
| **Checkout hébergé** | Aucun champ de carte ni script Stripe chez nous ; offre, montant et compte fixés par le serveur | Une fonction à déployer |
| Elements | Intégré à la page | Scripts et cadres Stripe chez nous, CSP ouverte, plus de code |

Parcours : `paiement.html` envoie le numéro de l'offre → `stripe-session` vérifie le compte et ouvre la page de Stripe →
`stripe-webhook` vérifie la signature (cinq minutes), enregistre l'achat, rembourse tout (clé d'idempotence), puis écrit par Brevo.
Un événement répété reprend là où il en était. Le remboursement n'a pas d'interrupteur. Version d'API figée : `2026-11-18.endive`.

| `purchases` | Sens | Que faire |
|---|---|---|
| `status` : `refund_failed` | Stripe a refusé ou rendu une partie | « Renvoyer » l'événement ; sinon rembourser dans Stripe, puis « Renvoyer » |
| `status` : `paid`, `refund_requested` qui durent | Panne | « Renvoyer » l'événement dans Stripe |
| `email_status` : `failed` | Brevo a refusé (clé, expéditeur) | Corriger, puis « Renvoyer » l'événement : un seul e-mail part |
| `email_status` : `unknown`, ou `sending` qui dure | Pas de réponse claire : jamais renvoyé seul | Regarder dans Brevo ; non parti : remettre `none`, puis « Renvoyer » |

**Crédits.** Un achat de 1, 2 ou 3 rapports donne autant de crédits au compte, tenus par la base (règles dans `stripe.sql`).
`unlock_report` en consomme un, une fois par bien ; un bien, c'est l'adresse telle qu'affichée, ou le lien d'annonce.
Pas encore fait : le nombre de crédits dans Mon compte, et le rapport qui s'ouvre seul depuis un autre appareil.

Stripe répète seul un événement refusé : en test, trois fois en quelques heures ; en réel, pendant trois jours. Ensuite, cliquer
« Renvoyer », possible 15 jours ([règles](https://docs.stripe.com/events/how-events-work.md)). Un remboursement fait à la main dans Stripe n'est pas marqué
comme venant du site : l'état de `purchases` reste en retard jusqu'à ce qu'on renvoie l'événement du paiement.

`needs_action` vaut vrai pour tout ce qui est à traiter. Un changement de prix se fait aussi dans `PRIX`, une heure après avoir éteint.

Mettre en route le mode test (l'utilisateur) :

1. Accorder les droits des crédits (ceux des achats sont dans `DROITS.md`), puis coller `supabase/stripe.sql` dans SQL Editor. Retrait écrit en tête du fichier.
2. Stripe : créer un compte, ouvrir un **environnement de test** (sélecteur de compte). Clés API > Créer une clé limitée :
   Checkout Sessions et Refunds en écriture, le reste à Aucune. Elle commence par `rk_test_`.
3. Supabase > Edge Functions > Secrets : `STRIPE_SECRET_KEY`. Jamais dans un fichier ni un message.
4. Avec la CLI Supabase, depuis la racine : `supabase login`, puis
   `supabase functions deploy --workdir site --project-ref sizikpzfgymyysgbeqdr`. `supabase/config.toml` règle `verify_jwt`.
5. Stripe, Workbench > Webhooks > Ajouter une destination : événements `checkout.session.completed`, `refund.updated`,
   `refund.failed` (instantanés), version `2026-11-18.endive`, adresse
   `https://sizikpzfgymyysgbeqdr.supabase.co/functions/v1/stripe-webhook`. Copier son secret (`whsec_…`) dans le secret `STRIPE_WEBHOOK_SECRET`.
6. Brevo : domaine `previo.immo` vérifié, expéditeur `contact@previo.immo` (une adresse Gmail ne peut pas l'être), réponses vers
   `previo.immo@gmail.com` (`replyTo`), suivi des ouvertures et des clics
   coupé dans le compte. Clé API dans le secret `BREVO_API_KEY`. Sans elle, paiement et remboursement marchent.
7. `stripe: 'test'` dans `config.js`, par une livraison. Les retours (`paiement.html`) sont fixés dans `SITE`, rien à déclarer chez Stripe.
8. Essayer, date future et code quelconques : `4242 4242 4242 4242` ; refus `4000 0000 0000 0002` et `4000 0000 0000 9995` ;
   3D Secure `4000 0000 0000 3220` ; remboursement en attente `4000 0000 0000 7726`, qui échoue ensuite `4000 0000 0000 5126` ;
   solde disponible tout de suite `4000 0000 0000 0077`. Puis : bouton Annuler, double clic, compte non admin, « Renvoyer » l'événement.

Avant le mode réel : société (SIRET, TVA, facturation), CGV, rétractation et sa renonciation, médiateur, accords Stripe et Brevo,
textes de `rgpd/stripe.md`, rapport lu sur le compte et non sur l'onglet, bouton conforme. Stripe ne rend pas ses frais
sur un remboursement, le prend sur le solde **disponible** (sinon en attente, échec au bout de 45 jours), et une forte hausse des
remboursements est pour lui un signal de risque. Ses conditions interdisent de tester en mode réel avec une vraie carte.
Autoriser sans encaisser, puis annuler, évite ces frais.

Sources, lues le 29 novembre 2026. Stripe : [versions](https://docs.stripe.com/api/versioning), [session](https://docs.stripe.com/api/checkout/sessions/create),
[protéger sa création](https://docs.stripe.com/payments/accept-a-payment.md?payment-ui=elements&api-integration=checkout), [traiter une commande](https://docs.stripe.com/checkout/fulfillment.md?ui=full-page),
[signature](https://docs.stripe.com/webhooks?verify=verify-manually), [événements](https://docs.stripe.com/events/set-up-events.md), [remboursements](https://docs.stripe.com/refunds.md),
[frais](https://support.stripe.com/questions/understanding-fees-for-refunded-payments), [risque](https://support.stripe.com/questions/credit-account-review-process-frequently-asked-questions), [idempotence](https://docs.stripe.com/api/idempotent_requests.md),
[devises](https://docs.stripe.com/payments/currencies/localize-prices/adaptive-pricing.md?payment-ui=stripe-hosted), [clés limitées](https://docs.stripe.com/keys/restricted-api-keys.md), [cartes de test](https://docs.stripe.com/testing), [CSP](https://docs.stripe.com/security/guide.md).
Supabase : [secrets](https://supabase.com/docs/guides/functions/secrets), [réglages](https://supabase.com/docs/guides/functions/function-configuration), [clés](https://supabase.com/docs/guides/api/api-keys), [déploiement](https://supabase.com/docs/guides/functions/deploy).
Brevo : [envoi](https://developers.brevo.com/reference/sendtransacemail), [idempotence](https://developers.brevo.com/docs/heterogenous-versions-batch-emails.md).

## Adresse du site

`https://previo.immo/` : fichier `CNAME` à la racine du dépôt, GitHub Pages. `florianperreon.github.io/murmur/` y renvoie (301).
`.github/workflows/pages.yml` assemble le site à la racine et les pages de l'équipe à leur place (`/equipe/`, et les dossiers
`artefact`, `platform`, `visuels`), avec une page de renvoi par ancienne adresse `/site/…`. À la main, dans un dossier neuf :
`python3 -I site/scripts/assembler.py . <dossier>`. Un nouveau dossier à publier se déclare dans ce script.

Bascule : GitHub, Settings > Pages > Source : **GitHub Actions**, puis Actions > Publier > **Run workflow**. Avant, le
workflow contrôle sans publier et le site reste à `/site/`. Retour arrière : Source : **Deploy from a branch** (`main`, `/`).

L'adresse est aussi écrite dans `scripts/livrer.sh` (`URL_PROD`), dans `SITE` (`supabase/functions/_shared/stripe.ts` : redéployer
`stripe-session` après un changement) et dans Supabase (URL Configuration). L’URI de retour déclarée chez Google est celle de Supabase : elle ne change pas.

Dès que le certificat est émis : GitHub, Settings > Pages > **Enforce HTTPS**. Jusqu'au 13 décembre 2026, une livraison se vérifie
en http si le certificat est refusé, et le dit. Ensuite, retirer ce repli (`choisir_adresse`) et `crypto.randomUUID` de `session.js`.

## Avant de diffuser le lien

- HTTPS imposé sur previo.immo.
- Contact : `previo.immo@gmail.com`, une boîte Gmail. Décider qui la lit, sa durée de conservation et comment vérifier qui écrit, et y activer la
  double authentification. L'adresse s'écrit dans `config.js` (messages des scripts), en dur dans `legal.html` et `expert.html`
  (lisibles sans JavaScript) et dans `CONTACT` (`supabase/functions/_shared/stripe.ts`) : `assembler.py` refuse un écart.
- Chaque semaine, effacer dans l'espace expert les photos sans demande : `schema.sql` efface seul les demandes
  à trois mois (`pg_cron`, journal dans `erasures`), pas les fichiers.
- Faire relire `VUES` et les trois niveaux d'avis par l'expert de l'équipe.
- Choisir si un prix est affiché (`prix` dans `config.js`).
- Le formulaire n'a pas de protection contre les robots : ajouter un captcha
  (Cloudflare Turnstile) si le lien circule au-delà des testeurs.

Les données reçues restent dans Supabase : ne jamais les copier dans ce dépôt.
