# murmur — consignes

Projet d'équipe du Startup Weekend 2026 (54 h). Ce dépôt structure les
informations au fil du week-end. Voir [README.md](README.md) pour l'organisation
et l'avancement.

- Tout est en français.
- Git : pas de branche ni de PR, on commit et on pousse directement sur `main`.
- **Le dépôt est public.** Ne jamais y versionner de données personnelles (notes
  d'interviews : `docs/03-interviews/notes/`) ni de fichiers de sources tierces
  (`data/raw/`). Le `.gitignore` les exclut : ne pas le contourner.
- Chaque nouvelle information va dans le dossier de son étape (`docs/0X-…`),
  jamais dans un fichier à part créé pour l'occasion.
- Une transcription de photo indique sa source et marque `(?)` les lectures
  incertaines.
- Distinguer ce que les gens font aujourd'hui (alternatives existantes) de nos
  idées de solution.
- Toujours distinguer le **client** (qui paie) de l'**utilisateur** (qui a le
  souci).
- Chaque chiffre cite l'identifiant de sa source (T.., C.., A.., P.., U.., N..,
  L.., E.., D..), retrouvable dans `data/sources/` et
  `docs/04-etude-marche/bibliographie.md`.
- Une hypothèse invalidée reste dans `hypotheses.md`, avec son résultat.
- Après chaque étape franchie ou décision prise, mettre à jour la checklist et
  le tableau des décisions du README.
- Chaque nouveau dossier créé à la racine du dépôt a son lien dans `index.html`
  (celui de la racine), ajouté dans le même commit. Le lien pointe vers
  `dossier/` si le dossier contient un `index.html`, sinon vers sa page GitHub
  (`https://github.com/florianperreon/murmur/tree/main/dossier`). Un dossier
  renommé ou supprimé : son lien est corrigé ou retiré.

## Site public : `site/`

Avant toute tâche dans `site/`, lire [site/AGENTS.md](site/AGENTS.md) et
[site/DROITS.md](site/DROITS.md) : fonctionnalités et droits d'accès par type
d'utilisateur. Les respecter est obligatoire.

## Site du projet : `artefact/index.html`

Le tableau de bord de l'équipe, publié par GitHub Pages
(https://florianperreon.github.io/murmur/artefact/). Il doit toujours refléter
l'état du dépôt.

**À chaque modification du contenu** (`docs/`, `data/grilles/`, décisions du
README), mettre à jour le site **dans le même commit** :

1. Modifier l'onglet concerné (`<section class="tab" data-tab="…">`) :

   | Ce qui change | Onglets |
   |---|---|
   | Décision, avancement, jury, équipe, naming | `decision`, `a-valider`, `jury`, `equipe`, `naming` |
   | Problème, segments, impacts, brainstorming | `acteurs`, `impacts`, `mur` |
   | Étude de marché, concurrents, données | `cibles`, `concurrents`, `habiscope`, `sinistres`, `veille` |
   | Solution, business model, technique | `solution`, `business`, `moteur`, `sources` |
   | Hypothèses, interviews, terrain | `terrain`, `interview`, `comptes-rendus`, `a-valider` |

   Pas d'onglet adapté : en créer un dans le bon groupe (`data-group`) et
   l'ajouter à la navigation.
2. Mettre à jour la ligne de date de l'en-tête (« à jour au … »).
3. Ne jamais y mettre ce qui est exclu du dépôt : données personnelles des
   interviews, contenu des fichiers de `data/raw/`.
4. Ouvrir la page dans un navigateur, ou au minimum vérifier que le HTML reste
   valide, avant de pousser.

Le `index.html` de la racine n'est qu'une page d'accueil : on n'y touche que
pour tenir à jour les liens vers les dossiers (règle ci-dessus).

**Comptes rendus d'interviews.** Chaque entretien a une section dans
`docs/03-interviews/comptes-rendus.md` (modèle en tête du fichier) et un bloc
dépliable dans l'onglet `comptes-rendus`, intitulés « Intervieweur : prénom ».
Prénom seul : ni nom de famille, ni employeur, ni détail qui permette de
reconnaître la personne. Dans nos mots, sans citation entre guillemets tirée
d'une transcription. Les verdicts restent dans le compte rendu ; on ne les
reporte dans `hypotheses.md` que lorsque plusieurs entretiens concordent.

**Rafraîchissement automatique.** Toute page HTML publiée inclut
`auto-refresh.js` (à la racine) juste avant `</body>`, y compris les pages
générées : `<script src="../auto-refresh.js" defer></script>`, chemin à adapter.
La page se recharge alors seule après chaque déploiement, sans perdre l'onglet
ni la position de lecture.
