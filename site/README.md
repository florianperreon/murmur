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
| `rapport-dossier.js` | Le bien affiché, pour les autres modules (`dossier`, `surDossier`) |
| `tarifs.html`, `.js` ; `commande.html`, `.js` ; `guichet.js`, `.css` | Offres et faux guichet : ni vente, ni champ de paiement (`AGENTS.md`) |
| `rapport-verrou.js` | Aperçu du rapport : simple affichage, sans protection |
| `mesure.js`, `mesure.css` | Mesure d'audience (PostHog) : étapes sans cookie ; clics et visite après accord, masqués |
| `departs.js` | Comptage des départs vers l'envoi de photos |
| `diagnostic.html`, `diagnostic.js` | Parcours photo ; les vues demandées sont dans `VUES` |
| `avis.html`, `avis.js`, `avis.css` | Lecture et impression d'un avis, par son lien |
| `compte.html`, `compte.js`, `compte.css`, `compte-suppression.js` | Mon compte : connexion, demandes, analyses, suppression du compte |
| `analyses.js`, `rapport-enregistrer.js` | Analyses du compte, et le bouton qui en enregistre une |
| `expert.html`, `expert.js`, `expert.css`, `expert-db.js` | Espace expert |
| `roadmap.html`, `roadmap.js`, `roadmap.css` | Roadmap de l'équipe, réservée aux admins |
| `design-system.html`, `.js`, `.css` | Charte et composants, affichés aux admins |
| `retour-google.html`, `.js` | Retour de la connexion Google |
| `legal.html`, `legal.css` | Mentions légales, politique de protection des données, conditions d’utilisation et de vente |
| `rgpd/registre.md` | Registre RGPD, à tenir à jour avec `legal.html` (contrôlé par `just check`) |
| `session.js`, `compte-formulaire.js` | Compte, et seul client Supabase des pages publiques |
| `db.js` | Dépôt des demandes, lecture d'un avis, comptage |
| `config.js` | Adresse et clé publique Supabase (l'adresse est aussi dans la CSP de `rapport.html`), contact, prix affiché, clé publique PostHog |
| `schema.sql`, `tests/` | Tables, droits, stockage des photos, et leurs contrôles |
| `style.css` | Charte : tous les jetons (couleurs, polices, formes), thèmes Papier et Nuit, mise en forme commune |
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
   (`…/site/**`).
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

## Avant de diffuser le lien

- Remplir `contact` dans `config.js`, vide pour l'instant : `legal.html` dit alors que l'adresse n'est
  pas ouverte. Rempli, il s'affiche dans `legal.html` et dans le message d'un envoi refusé.
- Chaque semaine, effacer dans l'espace expert les photos sans demande : `schema.sql` efface seul les demandes
  à trois mois (`pg_cron`, journal dans `erasures`), pas les fichiers.
- Faire relire `VUES` et les trois niveaux d'avis par l'expert de l'équipe.
- Choisir si un prix est affiché (`prix` dans `config.js`).
- Le formulaire n'a pas de protection contre les robots : ajouter un captcha
  (Cloudflare Turnstile) si le lien circule au-delà des testeurs.

Les données reçues restent dans Supabase : ne jamais les copier dans ce dépôt.
