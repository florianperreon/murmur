# Site : règles de développement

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
