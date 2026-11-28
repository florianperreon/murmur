# Brief — étude de marché

**Question centrale** : en France, existe-t-il un marché non adressé pour aider
les acheteurs immobiliers à éviter les mauvaises surprises sur le bâtiment et son
environnement ? Quelle taille, qui y répond déjà, avec quels modèles économiques ?

## Périmètre (décidé le 28/11/2026)

| Paramètre | Choix |
|---|---|
| Géographie | France uniquement |
| Cibles | Les acheteurs : particulier, à distance, investisseur locatif, pro non connaisseur |
| Profondeur | Environ 1 h |
| Livrables | Synthèses markdown, données brutes locales, bibliographie |

## Quatre axes de recherche

| Axe | Contenu | Hypothèses éclairées |
|---|---|---|
| Taille du marché et douleur | Nombre de ventes par an, prix, part de primo-accédants et d'investisseurs ; fréquence et coût des mauvaises surprises (vices cachés, travaux imprévus, litiges) | H1, H2 |
| Concurrents directs | Services numériques qui analysent les risques d'un bien avant achat (proptech, données, IA) : offre, prix, modèle, traction | H5, H6 |
| Alternatives indirectes | Experts bâtiment, diagnostiqueurs, notaires, agents, courtiers, assurances : offre, prix, modèle économique, limites | H4, H7 |
| Initiatives publiques | Diagnostics obligatoires, état des risques, Géorisques, DPE et audit, carnet d'information du logement, données ouvertes, conseil gratuit (ADIL) | H4, H5 |

## Règles de qualité

- Chaque chiffre a une source, une date et un lien. On distingue fait,
  estimation et hypothèse, avec un niveau de confiance.
- Sources officielles d'abord (INSEE, Notaires de France, ministères,
  data.gouv.fr, rapports d'entreprises), presse spécialisée ensuite.
- Taille de marché calculée de deux façons (du haut vers le bas, du bas vers le
  haut), puis présentée en TAM / SAM / SOM.
- Même grille pour chaque concurrent : cible, offre, prix, modèle économique,
  canal, traction, points faibles.
- Les données brutes sont téléchargées quand c'est possible (PDF, CSV, XLSX,
  pages HTML) ; sinon le passage utile est recopié avec son URL.

## Organisation des fichiers

| Chemin | Contenu |
|---|---|
| `brief.md` | Ce document |
| `notes/phase-1/` | Notes de chaque axe |
| `data/raw/<axe>/` | Fichiers téléchargés et `sources.csv` (un par axe) |
| `synthese-phase-1.md` | Synthèse finale |
| `bibliographie.md` | Toutes les sources, regroupées |

## Phase 2 (demandée le 28/11/2026, après la synthèse de la phase 1)

**Constat de départ** : aucun contrôle technique du bâtiment n'existe aujourd'hui
à l'achat, contrairement à l'automobile.

**Règle pour toute la suite** : toujours distinguer le **client** (qui paie) de
l'**utilisateur** (qui a le souci). Ce ne sont pas forcément les mêmes : l'acheteur
a le souci, mais le vendeur, l'agent, la banque ou l'assureur peuvent payer.

À produire :

| Sujet | Contenu |
|---|---|
| Concurrents relus sous l'angle client / utilisateur | Pour chaque offre de la phase 1 : qui paie, qui l'utilise, à quel moment |
| Équivalents dans d'autres domaines | Historique de véhicule (carVertical, Histovec), contrôle technique automobile, et tout autre cas où un tiers certifie un bien avant achat ; qui paie, qui utilise, comment ils ont imposé leur modèle |
| Obligations légales | Ce que la loi impose à chaque acteur de la vente (vendeur, agent, notaire, diagnostiqueur), à quel moment, avec quelles sanctions |
| Expertises possibles | Tous les types d'expertise et de diagnostic existants ou facultatifs : périmètre, prix, délai, qui peut les faire |
| Problèmes les plus courants | Les défauts et mauvaises surprises les plus fréquents, classés par fréquence et par coût |

## Points de décision

Faute de temps, les concurrents à creuser sont choisis par la recherche
elle-même. On s'arrête pour demander seulement si un chiffre clé est
introuvable ou contradictoire. Les autres choix sont notés dans la synthèse,
section « Choix faits ».
