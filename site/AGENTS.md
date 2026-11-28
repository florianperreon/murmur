# Site : règles de développement

## Droits d'accès : obligatoires

[DROITS.md](DROITS.md) liste chaque fonctionnalité et ce qu'ont le droit d'en
faire le visiteur, le résident, l'expert et l'admin. **Le lire avant toute tâche
et s'y conformer.**

@DROITS.md

- **Refus par défaut.** Ce qui n'est pas dans `DROITS.md` est interdit.
- **La base décide.** Chaque droit est appliqué dans `schema.sql` (droits, RLS,
  fonctions). Masquer un bouton ne protège rien.
- **Pas de droit nouveau sans accord.** Une fonctionnalité absente du tableau, ou
  un droit à changer : le proposer au coordinateur, qui demande à l'utilisateur.
- **L'état est tenu par le coordinateur.** L'agent indique dans son rapport les
  lignes qu'il livre et les écarts qu'il comble ; il ne modifie pas le tableau.
- **Un rôle ne vient jamais du client** : ni `user_metadata`, ni un champ de
  formulaire, ni une colonne que l'utilisateur peut écrire.
- **Tester chaque type d'utilisateur**, refus compris : visiteur, résident, autre
  résident, expert, admin. Un droit sans test de refus n'est pas livré.

## Qui change les règles

**Seul le coordinateur modifie les règles** : tous les `AGENTS.md` et `CLAUDE.md`,
et `site/DROITS.md`. Les agents les appliquent. Pour en changer une, ils le
proposent dans leur rapport.

- La version de `murmur/` (branche `main`) fait foi. Une copie plus ancienne dans
  un worktree ne vaut rien.
- Avant de lancer un agent, le coordinateur avance son worktree sur `main`.
- Une livraison qui modifie un fichier de règles n'est pas fusionnée telle quelle :
  le coordinateur en retire ces changements.

## Worktrees et livraison

Le développement se fait dans trois worktrees permanents, à côté de `murmur/`.
On les réutilise d'une tâche à l'autre, on ne les recrée pas.

| Worktree | Branche locale |
|---|---|
| `murmur-expert` | `site-expert` |
| `murmur-avis` | `site-avis` |
| `murmur-accueil` | `site-accueil` |

Ces branches restent locales : seul `main` est poussé.

**Au début d'une tâche**, worktree propre :
`git fetch origin`, puis `git merge --ff-only origin/main`.

**Chaque fois qu'un agent a fini**, il livre lui-même sur `main` :

1. Committer, fichier par fichier, uniquement ses fichiers.
2. `git fetch origin`, puis `git rebase origin/main`.
3. Relancer ses tests sur le résultat, vérifier qu'il ne reste aucun marqueur de conflit.
4. `git push origin HEAD:main`. Si le push est refusé parce que `main` a avancé, reprendre à l'étape 2.

Jamais de `--force`. En cas de conflit dans un fichier d'un autre, s'arrêter et
prévenir le coordinateur au lieu de trancher.

Si le push est refusé par les autorisations : ne pas insister. Fusionner le
`main` local dans sa branche (`git merge main`), relancer les tests, et prévenir
le coordinateur.

**Une seule adresse.** Le site se regarde toujours depuis le dépôt principal,
`murmur/site/`, jamais depuis un worktree. `main` est extrait dans `murmur/` : le
coordinateur l'actualise et le teste après chaque livraison.

Les tests remplacent `config.js` et n'envoient rien au vrai Supabase.
