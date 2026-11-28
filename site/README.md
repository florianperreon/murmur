# Site public : accueil et envoi de photos

HTML, CSS et modules JS, sans framework ni compilation. Supabase reçoit les
demandes et les photos. Tant que `config.js` est vide, le site tourne en mode
démo : tout s'affiche, rien n'est envoyé.

| Fichier | Rôle |
|---|---|
| `index.html`, `accueil.js` | Page d'accueil |
| `diagnostic.html`, `diagnostic.js` | Parcours en quatre étapes ; les vues demandées sont dans `VUES` |
| `db.js` | Tous les échanges avec Supabase |
| `config.js` | Adresse et clé publique Supabase, contact, prix affiché |
| `schema.sql` | Tables, droits et espace de stockage des photos |
| `style.css` | Mise en forme des deux pages |

## Voir le site en local

Depuis la racine du dépôt : `python3 -m http.server 8000 --bind 127.0.0.1 --directory site`,
puis http://localhost:8000. Garder `--bind` et `--directory` : sans eux, tout le
dépôt, notes d'interviews comprises, devient lisible depuis le Wi-Fi. Ouvrir le
fichier directement ne marche pas, à cause des modules JS.

## Brancher Supabase

1. Créer un projet sur supabase.com, région Paris (`eu-west-3`).
2. SQL Editor : coller `schema.sql`, puis Run.
3. Project Settings > API Keys : copier l'adresse du projet et la clé
   **publishable** dans `config.js`. Jamais la clé `secret` ni `service_role` :
   le dépôt est public.
4. Envoyer une demande de test, puis la retrouver dans Table Editor > `demandes`
   et Storage > `photos`.

## Avant de diffuser le lien

- Remplir `contact` dans `config.js` : la mention RGPD l'affiche.
- Valider la durée de conservation annoncée (trois mois) et s'y tenir.
- Faire relire `VUES` et les trois niveaux d'avis par l'expert de l'équipe.
- Choisir si un prix est affiché (`prix` dans `config.js`).
- Le formulaire n'a pas de protection contre les robots : ajouter un captcha
  (Cloudflare Turnstile) si le lien circule au-delà des testeurs.

Les données reçues restent dans Supabase : ne jamais les copier dans ce dépôt.
