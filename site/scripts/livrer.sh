#!/usr/bin/env bash
# Livre une branche relue : fusion, contrôles, version, push, attente du déploiement,
# vérification en production. Lancé par « just ship » et « just rollback ».
# Relancer la même commande est toujours sûr : le script retrouve où il en était dans
# l'historique git (ligne « Livraison: » du commit de version), sans fichier d'état.
# N'accède jamais à la base. Ne réécrit, ne force et ne supprime rien.
#
# Codes de sortie : 1 refus, 2 usage, 20 conflit à résoudre dans le worktree,
# 21 main et GitHub en conflit, 22 contrôle rouge, 23 schéma non appliqué,
# 24 push refusé, 25 déploiement pas arrivé, 26 production incorrecte,
# 27 autre livraison en cours, 28 modifications locales de murmur/ en travers.
set -Eeuo pipefail
shopt -s inherit_errexit

URL_PROD=https://previo.immo
BASE=/site        # ou vide : voir version_en_ligne
REPLI_HTTP_FIN=2026-12-13 # ensuite, plus de vérification en http : voir choisir_adresse
DEPOT_PROD='[:/]florianperreon/murmur(\.git)?$'
DUREE_MAX=540   # toute la commande : le lanceur de l'agent coupe à 600 secondes
PAUSE=10

ETAPE="0/8 contrôles"
MESSAGE_DIT=0
ESSAI=0
AVANCE=0
TMP=

dire() { printf '%s\n' "$*"; }
etape() { ETAPE=$1; dire "== Étape $1"; }
arret() { # code, message, reprise
  MESSAGE_DIT=1
  printf '\nARRÊT à l’étape %s.\n%s\n' "$ETAPE" "$2" >&2
  [ -z "${3:-}" ] || printf 'Reprise : %s\n' "$3" >&2
  exit "$1"
}
RELANCER="corrigez, puis relancez la même commande."
fin() {
  local code=$?
  [ -z "$TMP" ] || rm -rf -- "$TMP"
  if [ "$code" != 0 ] && [ "$MESSAGE_DIT" = 0 ]; then
    printf '\nARRÊT inattendu à l’étape %s (code %s).\nReprise : relancez la même commande, c’est sans risque.\n' "$ETAPE" "$code" >&2
  fi
}
usage() { MESSAGE_DIT=1; printf 'Usage : just ship <w1 à w9> <sha relu, 40 caractères> [mineur|majeur] [--dry-run]\n        just rollback\n' >&2; exit 2; }

g() { git -C "$PRINCIPAL" "$@"; }
contenu() { g merge-base --is-ancestor "$1" "$2"; } # $1 est-il contenu dans $2 ?
court() { g rev-parse --short "$1"; }

# --- Préparation -------------------------------------------------------------

preparer() {
  local o ici urls
  for o in git just python3 node curl flock sha256sum; do
    command -v "$o" >/dev/null || arret 1 "Il manque l’outil « $o »." "installez-le, puis relancez."
  done
  # Aucun ménage git en arrière-plan : il garderait le verrou. Noms de fichiers bruts.
  export GIT_CONFIG_COUNT=4 GIT_CONFIG_KEY_0=gc.auto GIT_CONFIG_VALUE_0=0 \
    GIT_CONFIG_KEY_1=maintenance.auto GIT_CONFIG_VALUE_1=false \
    GIT_CONFIG_KEY_2=core.quotePath GIT_CONFIG_VALUE_2=false \
    GIT_CONFIG_KEY_3=core.attributesFile GIT_CONFIG_VALUE_3=/dev/null GIT_ATTR_NOSYSTEM=1
  # Octets bruts : selon la langue de la machine, grep sauterait un nom qui n'est pas en UTF-8.
  export LC_ALL=C
  # L'historique réel, sans les remplacements locaux de git.
  export GIT_NO_REPLACE_OBJECTS=1
  unset GIT_GRAFT_FILE GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_COMMON_DIR GIT_NAMESPACE GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES
  ici=$(realpath -- "${BASH_SOURCE[0]}")
  COMMUN=$(git -C "$(dirname -- "$ici")" rev-parse --path-format=absolute --git-common-dir)
  PRINCIPAL=$(realpath -- "${COMMUN%/.git}")
  TMP=$(mktemp -d)
  for o in grafts attributes; do
    [ ! -e "$COMMUN/info/$o" ] || arret 1 "$COMMUN/info/$o maquille l’historique ou les fusions." "prévenez le coordinateur."
  done
  [ "$ici" = "$PRINCIPAL/site/scripts/livrer.sh" ] \
    || arret 2 "Ce script est celui d’un worktree : seul celui de murmur/ (main) livre." \
      "just --justfile murmur/justfile --working-directory murmur ship …"
  [ "$(g symbolic-ref --short -q HEAD || true)" = main ] \
    || arret 1 "$PRINCIPAL n’est pas sur la branche main." "remettez-le sur main, puis relancez."
  [ ! -e "$COMMUN/MERGE_HEAD" ] && [ ! -e "$COMMUN/REVERT_HEAD" ] && [ ! -e "$COMMUN/CHERRY_PICK_HEAD" ] \
    && [ ! -d "$COMMUN/rebase-merge" ] && [ ! -d "$COMMUN/rebase-apply" ] \
    || arret 1 "Une fusion ou un rebase est en cours dans $PRINCIPAL." "terminez-le, puis relancez."
  g diff --quiet HEAD -- justfile site/scripts/livrer.sh \
    || arret 1 "justfile ou livrer.sh ont des modifications locales dans murmur/ : seule la version de main livre." "$RELANCER"
  g show HEAD:justfile > "$TMP/justfile"

  # L'adresse de production ne se remplace que dans un dépôt jetable, dont origin est
  # un dossier local : le vrai origin, distant, ne peut jamais satisfaire ce contrôle.
  urls=$(g remote get-url --all origin; g remote get-url --push --all origin)
  if [ -n "${LIVRER_ESSAI_URL:-}${LIVRER_ESSAI_DUREE:-}${LIVRER_ESSAI_PAUSE:-}" ]; then
    while IFS= read -r o; do
      [[ $o == /* && -d $o ]] || arret 2 "LIVRER_ESSAI_* est réservé aux dépôts jetables." "enlevez ces variables."
    done <<< "$urls"
    [ -n "${LIVRER_ESSAI_URL:-}" ] || arret 2 "LIVRER_ESSAI_URL manque."
    URL_PROD=$LIVRER_ESSAI_URL DUREE_MAX=${LIVRER_ESSAI_DUREE:-$DUREE_MAX} PAUSE=${LIVRER_ESSAI_PAUSE:-$PAUSE}
  else
    while IFS= read -r o; do
      [[ $o =~ $DEPOT_PROD ]] || arret 1 "origin n’est pas le dépôt attendu : $o" "vérifiez « git remote -v »."
    done <<< "$urls"
  fi
}

prendre_verrou() {
  exec 9>>"$COMMUN/livraison.lock"
  flock -n 9 || arret 27 "Une autre livraison est en cours." "attendez qu’elle finisse, puis relancez la même commande."
}

# --- Outils git --------------------------------------------------------------

# Noms de fichiers bruts, un par ligne. Avec -z, git ne met pas de guillemets, qui
# cacheraient un nom aux contrôles ; un saut de ligne dans un nom est refusé ailleurs.
lignes() { tr '\0' '\n' | sed '/^$/d' | sort -u; }
# grep dont seul « rien trouvé » est admis : une erreur arrête le script.
filtrer() { local code=0; grep -a "$@" || code=$?; [ "$code" -le 1 ] || return "$code"; }
changes() { g diff -z --name-only --no-renames "$@" | lignes; }
# Fusion automatique de $1 et $2, sans aucun attribut : un « merge=union » versionné
# résoudrait un conflit sans le dire. Donne l'arbre en première ligne, puis fichiers en conflit.
fusion_auto() {
  local code=0 vide
  vide=$(g hash-object -t tree /dev/null)
  g --attr-source="$vide" merge-tree --write-tree -z --name-only --no-messages "$1" "$2" > "$TMP/fusion" || code=$?
  [ "$code" -le 1 ] || return "$code"
  tr '\0' '\n' < "$TMP/fusion" | sed '/^$/d'
  return "$code"
}

# Fusionne $1 et $2 sans toucher à aucun dossier. FUSION = commit, vide si conflit.
fusionner() {
  local sortie code=0
  sortie=$(fusion_auto "$1" "$2") || code=$?
  FUSION= CONFLITS=
  case $code in
    0) FUSION=$(g commit-tree "$sortie" -p "$1" -p "$2" -m "$3") ;;
    1) CONFLITS=$(tail -n +2 <<< "$sortie") ;;
    *) arret 1 "git merge-tree a échoué entre $1 et $2." ;;
  esac
}

# Les fichiers modifiés dans murmur/ sont-ils touchés entre $1 et $2 ?
verifier_locaux() {
  local touches
  changes "$1" "$2" > "$TMP/arrivent"
  { g diff -z --name-only --no-renames HEAD && g ls-files -z -o --exclude-standard; } > "$TMP/locaux"
  lignes < "$TMP/locaux" > "$TMP/locaux-tries"
  touches=$(LC_ALL=C comm -12 "$TMP/arrivent" "$TMP/locaux-tries")
  [ -z "$touches" ] || arret 28 "Ces fichiers arrivent dans murmur/ mais y ont des modifications locales, que je ne touche pas :
$touches" "leur propriétaire les commite ou les met de côté, puis relancez la même commande."
}

# Avance rapide de murmur/ : git garde les modifications locales, ou refuse.
avancer_murmur() {
  verifier_locaux "$(g rev-parse HEAD)" "$1"
  g merge -q --ff-only --no-overwrite-ignore "$1" \
    || arret 28 "murmur/ ne peut pas avancer sur $1 sans toucher à des fichiers locaux." "$RELANCER"
}

fichiers_regles() { filtrer -iE '(^|/)(AGENTS|CLAUDE)\.md$|^site/(DROITS|RELECTURE)\.md$'; }
fichiers_coordinateur() { filtrer -E '^site/(version\.json|schema-applique\.txt)$'; }
refuser_proteges() { # plage de diff
  local noms trouve
  noms=$(changes "$@")
  trouve=$(fichiers_regles <<< "$noms")
  [ -z "$trouve" ] || arret 1 "La branche modifie des règles, réservées au coordinateur :
$trouve" "remettez la version de main (git checkout main -- <fichier>), puis nouvelle relecture."
  trouve=$(fichiers_coordinateur <<< "$noms")
  [ -z "$trouve" ] || arret 1 "La branche modifie un fichier tenu par le coordinateur ou par ce script :
$trouve" "remettez la version de main, puis nouvelle relecture."
}

# Commit de version de cette livraison dans $1 : celui qui porte la ligne « Livraison: ».
chercher_livraison() {
  local c
  LIVRAISON=
  g log --no-merges --format=%H --grep="^Livraison: $BRANCHE $RELU\$" "$1" > "$TMP/livraisons"
  while IFS= read -r c; do
    if [ "$(changes "$c^" "$c")" = site/version.json ] && contenu "$RELU" "$c"; then LIVRAISON=$c; fi
  done < "$TMP/livraisons"
  [ -z "$LIVRAISON" ] || refuser_annulee
}
# « Livrée » serait faux si just rollback l'a retirée depuis, même sans l'avoir poussé.
annulation_de() { g log -1 --format=%h --grep="^Annule: ${1//./\\.}\$" main "$ORIGINE"; }
refuser_annulee() {
  local v a
  v=v$(version_de "$LIVRAISON")
  a=$(annulation_de "$v")
  [ -z "$a" ] || arret 1 "Cette livraison ($v) a été annulée par $a : elle n’est plus en ligne." "pour la remettre, un nouveau commit relu, donc un nouveau SHA."
}
version_de() { # commit ; vide si pas de version.json
  g show "$1:site/version.json" 2>/dev/null | sed -nE 's/^\{"version":"([0-9]+\.[0-9]+\.[0-9]+)"\}$/\1/p' || true
}
etiquettes_de() { g tag --merged "$1" --list 'v[0-9]*' --sort=-v:refname | sed -nE '/^v[0-9]+\.[0-9]+\.[0-9]+$/p'; }

# Remonte les premiers parents de $1 jusqu'à RELU : seules des fusions de main sont admises.
# Une fusion ne peut différer de la fusion automatique que dans les fichiers en conflit ;
# ceux-là sont listés dans RESOLUS. Le justfile et ce script se font relire dans tous les cas.
verifier_pointe() {
  local c=$1 parents auto code liste conflits f
  RESOLUS=
  while [ "$c" != "$RELU" ]; do
    # Déjà dans main : mis là par ce script ou par le coordinateur, pas par l'agent.
    if contenu "$RELU" "$c" && contenu "$c" "$MAIN"; then break; fi
    read -r -a parents <<< "$(g rev-list --parents -1 "$c")"
    if [ "${#parents[@]}" != 3 ] || ! contenu "${parents[2]}" "$MAIN"; then
      contenu "$RELU" "$1" || arret 1 "La pointe de $BRANCHE ($1) ne contient pas le SHA relu ($RELU)." "demandez une relecture de la pointe actuelle."
      arret 1 "Commit non relu dans $BRANCHE après $RELU :
$(g log -1 --format='%h %s' "$c")
Seules des fusions de main sont admises après la relecture." "faites valider la pointe actuelle (GO ou RELU), puis lancez avec son SHA."
    fi
    code=0
    auto=$(fusion_auto "${parents[1]}" "${parents[2]}") || code=$?
    [ "$code" -le 1 ] || arret 1 "git merge-tree a échoué sur $c."
    conflits=$(tail -n +2 <<< "$auto")
    changes "$(sed -n 1p <<< "$auto")" "$c" > "$TMP/ecarts"
    liste=$(LC_ALL=C sort -u <<< "$conflits" | LC_ALL=C comm -13 - "$TMP/ecarts")
    [ -z "$liste" ] || arret 1 "La fusion $(court "$c") change des fichiers sans conflit, donc non relus :
$liste" "faites valider la pointe actuelle (GO ou RELU), puis lancez avec son SHA."
    liste=$(filtrer -E '^(justfile$|site/scripts/)' <<< "$conflits")
    [ -z "$liste" ] || arret 1 "La fusion $(court "$c") résout un conflit dans l’outillage de livraison :
$liste" "faites valider la pointe actuelle (GO ou RELU), puis lancez avec son SHA."
    while IFS= read -r f; do
      [ -z "$f" ] || RESOLUS+="RESOLU $f"$'\n'
    done <<< "$conflits"
    c=${parents[1]}
  done
  RESOLUS=$(LC_ALL=C sort -u <<< "$RESOLUS" | sed '/^$/d')
}
dire_resolus() {
  [ -z "$RESOLUS" ] || dire "Fusions résolues à la main, à relire après coup :
$RESOLUS"
}

# Passe à « just check » chaque contenu et chaque message encore jamais publié, y compris
# ceux effacés depuis : l'historique entier part sur GitHub. Refuse aussi les dossiers privés.
controler_historique() { # SHAs
  local d="$TMP/secrets" type sha chemin sortie trouve n c
  rm -rf -- "$d"; mkdir -p "$d/site"
  g rev-list "$@" --not "$ORIGINE" > "$TMP/commits"
  : > "$TMP/noms"
  while IFS= read -r c; do
    g ls-tree -r -z --name-only "$c" >> "$TMP/noms" || arret 1 "Commit illisible : $c"
    chemin=$(g ls-tree -r --format='%(objectname)' "$c" -- docs/03-interviews/notes/.gitkeep)
    [ -z "$chemin" ] || [ "$(g cat-file -s "$chemin")" = 0 ] || arret 1 "docs/03-interviews/notes/.gitkeep n’est pas vide dans $(court "$c")." "prévenez le coordinateur : il faut refaire l’historique local, à la main."
  done < "$TMP/commits"
  python3 -I -c 'import sys; open(sys.argv[1], "rb").read().decode("utf-8")' "$TMP/noms" 2>/dev/null \
    || arret 1 "Un commit jamais publié contient un nom de fichier qui n’est pas en UTF-8." "renommer ne suffit pas, l’historique part aussi : prévenez le coordinateur."
  n=$(filtrer -zc $'[\x01-\x1f\x7f]' "$TMP/noms")
  [ "$n" = 0 ] || arret 1 "Un commit jamais publié contient un nom de fichier avec un saut de ligne ou un caractère invisible." "renommer ne suffit pas, l’historique part aussi : prévenez le coordinateur."
  lignes < "$TMP/noms" > "$TMP/noms-tries"
  trouve=$(filtrer -iE '^(docs/03-interviews/notes|data/raw)(/|$)' "$TMP/noms-tries" | filtrer -vxF docs/03-interviews/notes/.gitkeep)
  [ -z "$trouve" ] || arret 1 "Un commit jamais publié contient un fichier privé, même s’il a été effacé ensuite :
$trouve" "prévenez le coordinateur : il faut refaire l’historique local, à la main."
  # Témoin : s'il n'est pas signalé, le contrôle n'a pas tourné.
  printf '%s temoin\n' '<<<<''<<<' > "$d/site/temoin.txt"
  g log --format='%an %ae%n%cn %ce%n%B' "$@" --not "$ORIGINE" > "$d/site/messages.txt"
  g for-each-ref --format='%(refname) %(taggername) %(taggeremail)%0a%(contents)' 'refs/tags/v*' > "$d/site/etiquettes.txt"
  cp -- "$TMP/noms-tries" "$d/site/noms.txt"
  g rev-list --objects "$@" --not "$ORIGINE" | g cat-file --batch-check='%(objecttype) %(objectname) %(rest)' > "$TMP/objets"
  while read -r type sha chemin; do
    [ "$type" = blob ] || continue
    g cat-file blob "$sha" > "$d/site/$sha.txt" || arret 1 "Contenu illisible : $sha ($chemin)"
  done < "$TMP/objets"
  n=$(filtrer -c '^blob ' "$TMP/objets")
  [ "$(find "$d/site" -type f | wc -l)" = "$((n + 4))" ] || arret 1 "Recherche de secrets incomplète."
  sortie=$(just --justfile "$TMP/justfile" --working-directory "$d" check "$d" 2>&1) || true
  grep -q '^site/temoin.txt:1 : marqueur de conflit$' <<< "$sortie" || arret 1 "La recherche de secrets n’a pas tourné :
$sortie"
  trouve=$(sed -nE 's/^site\/([^:]+)\.txt:([0-9]+) : (clé secrète|jeton JWT|clé service_role)$/\1 \2 \3/p' <<< "$sortie")
  [ -z "$trouve" ] && return
  while read -r sha n type; do
    chemin=$(awk -v s="$sha" '$2 == s { sub(/^[^ ]+ [^ ]+ /, ""); print; exit }' "$TMP/objets")
    printf 'Secret : %s, ligne %s : %s\n' "${chemin:-$sha de l’historique git}" "$n" "$type" >&2
  done <<< "$trouve"
  arret 1 "Un commit jamais publié contient un secret, même s’il a été effacé ensuite." "prévenez le coordinateur : il faut révoquer la clé et refaire l’historique local, à la main."
}

# --- Étapes ------------------------------------------------------------------

controles() {
  etape "0/8 contrôles"
  local unis etat
  WT=$(g worktree list --porcelain | awk -v b="branch refs/heads/$BRANCHE" '/^worktree /{ d = substr($0, 10) } $0 == b { print d; exit }')
  [ -n "$WT" ] && [ -d "$WT" ] || arret 1 "Aucun worktree n’est sur la branche $BRANCHE." "remettez le worktree sur sa branche."
  if git -C "$WT" rev-parse -q --verify MERGE_HEAD >/dev/null; then
    unis=$(git -C "$WT" diff --name-only --diff-filter=U)
    arret 20 "Une fusion est en cours dans $WT. Fichiers en conflit : ${unis:-aucun, il reste à committer}" \
      "résolvez dans ce worktree, committez la fusion, puis relancez la même commande."
  fi
  etat=$(git -C "$WT" status --porcelain) || arret 1 "git status échoue dans $WT." "$RELANCER"
  [ -z "$etat" ] || arret 1 "Le worktree $WT n’est pas propre :
$etat" "committez vos fichiers (nouvelle relecture) ou rangez-les, puis relancez."
  MAIN=$(g rev-parse refs/heads/main)
  POINTE=$(g rev-parse "refs/heads/$BRANCHE")
  verifier_pointe "$POINTE"
  dire_resolus
  refuser_proteges "$MAIN...$POINTE"
  controler_historique "$MAIN" "$POINTE"
}

actualiser_main() {
  local cible
  if [ "$ESSAI" = 1 ]; then
    ORIGINE=$(g ls-remote origin refs/heads/main | cut -f1)
    [ -n "$ORIGINE" ] || arret 1 "GitHub ne répond pas."
    g cat-file -e "$ORIGINE" 2>/dev/null || g fetch -q --no-tags --no-write-fetch-head --refmap= origin refs/heads/main \
      || arret 1 "GitHub ne répond pas." "relancez la même commande."
  else
    g fetch -q origin || arret 1 "GitHub ne répond pas (git fetch)." "vérifiez la connexion, puis relancez la même commande."
    ORIGINE=$(g rev-parse refs/remotes/origin/main)
  fi
  MAIN=$(g rev-parse refs/heads/main)
  contenu "$ORIGINE" "$MAIN" && return
  if contenu "$MAIN" "$ORIGINE"; then cible=$ORIGINE
  else
    fusionner "$MAIN" "$ORIGINE" "Merge remote-tracking branch 'origin/main'"
    [ -n "$FUSION" ] || arret 21 "main et GitHub sont en conflit, rien n’a été fait dans murmur/. Fichiers :
$CONFLITS" "le coordinateur fusionne origin/main dans murmur/ et committe, puis relancez la même commande."
    cible=$FUSION
  fi
  if [ "$ESSAI" = 1 ]; then verifier_locaux "$MAIN" "$cible"; else avancer_murmur "$cible"; fi
  MAIN=$cible
  dire "main actualisé avec GitHub."
}

actualiser() {
  etape "1/8 actualisation"
  actualiser_main
  if [ "$ESSAI" = 0 ]; then POINTE=$(g rev-parse "refs/heads/$BRANCHE"); fi
  verifier_pointe "$POINTE" >/dev/null
  local avant=$POINTE
  if contenu "$MAIN" "$POINTE"; then :
  elif contenu "$POINTE" "$MAIN"; then POINTE=$MAIN
  else
    fusionner "$POINTE" "$MAIN" "Merge branch 'main' into $BRANCHE"
    if [ -z "$FUSION" ] && [ "$ESSAI" = 1 ]; then
      arret 20 "La fusion de main serait en conflit (rien n’a été écrit). Fichiers :
$CONFLITS" "lancez la livraison, ou git merge main dans $WT, et résolvez."
    elif [ -z "$FUSION" ]; then
      # Jamais committée ici, même si un attribut de la branche a tout résolu : l'agent
      # regarde, committe, et la relance contrôle cette fusion comme toute autre.
      git -C "$WT" merge -q --no-commit --no-ff "$MAIN" >/dev/null 2>&1 || true
      git -C "$WT" rev-parse -q --verify MERGE_HEAD >/dev/null || arret 1 "git merge main n’a pas pu commencer dans $WT." "$RELANCER"
      arret 20 "main et $BRANCHE sont en conflit. La fusion est posée dans $WT. Fichiers :
$CONFLITS" "résolvez-les dans ce worktree, committez la fusion (seulement elle), puis relancez la même commande."
    fi
    POINTE=$FUSION
  fi
  if [ "$ESSAI" = 0 ] && [ "$POINTE" != "$avant" ]; then
    git -C "$WT" merge -q --ff-only --no-overwrite-ignore "$POINTE" \
      || arret 1 "Le worktree $WT ne peut pas avancer sur $POINTE." "$RELANCER"
    dire "$BRANCHE actualisée avec main."
  fi
  refuser_proteges "$MAIN" "$POINTE"
  verifier_locaux "$MAIN" "$POINTE"
  controler_historique "$MAIN" "$POINTE"
  # Référence : la dernière version publiée. Sans elle, tout est considéré comme changé.
  DERNIERE=$(etiquettes_de "$ORIGINE" | sed -n 1p)
}

a_change() { [ -z "$DERNIERE" ] || ! g diff --quiet "$DERNIERE" "$POINTE" -- "$@"; }

# Écrit $1 dans $2, octet pour octet : ni git archive ni checkout, qui suivent le
# .gitattributes de la branche (export-ignore, filtres). Un lien symbolique devient un
# fichier ordinaire, pour qu'aucun contrôle n'en sorte.
extraire() {
  local ligne mode type sha chemin n=0
  rm -rf -- "$2"; mkdir -p "$2"
  g ls-tree -r -z "$1" > "$TMP/arbre"
  while IFS= read -r -d '' ligne; do
    chemin=${ligne#*$'\t'}
    read -r mode type sha <<< "${ligne%%$'\t'*}"
    [ "$type" = blob ] || arret 1 "Sous-module refusé : $chemin"
    [[ ! /$chemin/ =~ /(\.|\.\.|\.git)/ ]] || arret 1 "Chemin refusé : $chemin"
    mkdir -p -- "$2/$(dirname -- "$chemin")"
    g cat-file blob "$sha" > "$2/$chemin" || arret 1 "Extraction impossible : $chemin"
    [ "$(g hash-object --no-filters -- "$2/$chemin")" = "$sha" ] || arret 1 "Extraction différente de git : $chemin"
    n=$((n + 1))
  done < "$TMP/arbre"
  [ "$n" != 0 ] && [ "$(find "$2" -type f -printf x | wc -c)" = "$n" ] || arret 1 "Extraction incomplète de $1."
}

controler() {
  etape "2/8 contrôles du résultat ($(court "$POINTE"))"
  local d="$TMP/resultat"
  extraire "$POINTE" "$d"
  just --justfile "$TMP/justfile" --working-directory "$d" check "$d" \
    || arret 22 "just check est rouge sur le résultat de la fusion." "l’agent corrige, nouvelle relecture, nouveau SHA."
  if ! a_change site/schema.sql site/tests; then dire "schema.sql et site/tests inchangés depuis ${DERNIERE} : pas de just sql."
  elif [ "$ESSAI" = 1 ]; then dire "just sql serait lancé."
  else
    just --justfile "$TMP/justfile" --working-directory "$d" sql \
      || arret 22 "just sql est rouge sur le résultat de la fusion." "l’agent corrige (nouvelle relecture), ou démarrez Docker et relancez la même commande."
  fi
}

verifier_schema() {
  etape "3/8 base"
  local voulu applique
  if ! a_change site/schema.sql; then dire "schema.sql inchangé depuis $DERNIERE."; return; fi
  voulu=$(g show "$POINTE:site/schema.sql" | sha256sum | cut -d' ' -f1)
  applique=$(g show "$POINTE:site/schema-applique.txt" 2>/dev/null | awk 'NR == 1 { print $1 }' || true)
  if [ "$voulu" = "$applique" ]; then dire "schema.sql appliqué en production."; return; fi
  [ "$ESSAI" = 0 ] || { dire "BLOQUERAIT : schema.sql ($voulu) n’est pas noté appliqué dans site/schema-applique.txt de main."; return; }
  arret 23 "schema.sql a changé et n’est pas noté appliqué en production.
attendu : $voulu
noté    : ${applique:-rien}" "le coordinateur applique le schéma, committe ce SHA-256 dans site/schema-applique.txt sur main, puis relancez la même commande."
}

version_suivante() { # commit de base, niveau
  local a b c v distantes
  distantes=$(g ls-remote --tags origin 'refs/tags/v*') || arret 1 "GitHub ne répond pas." "relancez la même commande."
  v=$({ version_de "$1"; etiquettes_de "$1" | sed 's/^v//'; } | sort -V | tail -n 1)
  if [ -z "$v" ]; then VERSION=0.1.0
  else
    IFS=. read -r a b c <<< "$v"
    case $2 in
      majeur) VERSION=$((a + 1)).0.0 ;;
      mineur) VERSION=$a.$((b + 1)).0 ;;
      *) VERSION=$a.$b.$((c + 1)) ;;
    esac
  fi
  # Numéro déjà pris par une étiquette : on passe au correctif suivant.
  while g rev-parse -q --verify "refs/tags/v$VERSION" >/dev/null || grep -qE "refs/tags/v${VERSION//./\\.}(\^\{\})?$" <<< "$distantes"; do
    VERSION=${VERSION%.*}.$((${VERSION##*.} + 1))
  done
}

# Arbre de $1 avec version.json à VERSION.
arbre_version() {
  local blob
  blob=$(printf '{"version":"%s"}\n' "$VERSION" | g hash-object -w --stdin)
  rm -f -- "$TMP/index"
  GIT_INDEX_FILE="$TMP/index" g read-tree "$1"
  GIT_INDEX_FILE="$TMP/index" g update-index --add --cacheinfo "100644,$blob,site/version.json"
  ARBRE=$(GIT_INDEX_FILE="$TMP/index" g write-tree)
}

# Le commit de version est créé hors de toute branche, puis main avance dessus : arrêté
# avant, rien n'est consommé ; arrêté après, la ligne « Livraison: » le retrouve.
versionner() {
  etape "4/8 version"
  chercher_livraison "$MAIN"
  if [ -n "$LIVRAISON" ]; then
    VERSION=$(version_de "$LIVRAISON") RESULTAT=$POINTE
    dire "Version $VERSION déjà créée pour cette livraison : reprise, sans nouveau numéro."
    return
  fi
  version_suivante "$POINTE" "$NIVEAU"
  TITRE=$(g log -1 --first-parent --no-merges --format=%s "$RELU" --not "$ORIGINE")
  [ -n "$TITRE" ] || TITRE=$(g log -1 --format=%s "$RELU")
  arbre_version "$POINTE"
  LIVRAISON=$(g commit-tree "$ARBRE" -p "$POINTE" -m "Version $VERSION : $TITRE" -m "Livraison: $BRANCHE $RELU
Base: $MAIN")
  RESULTAT=$LIVRAISON
  dire "Version $VERSION : $TITRE"
}

# Étiquettes contenues dans $1 et absentes de GitHub.
etiquettes_a_pousser() {
  local distantes t ici la toutes
  distantes=$(g ls-remote --tags origin 'refs/tags/v*') || arret 24 "GitHub ne répond pas." "relancez la même commande."
  ETIQUETTES=()
  toutes=$(etiquettes_de "$1")
  for t in $toutes; do
    ici=$(g rev-parse "refs/tags/$t")
    la=$(awk -v r="refs/tags/$t" '$2 == r { print $1 }' <<< "$distantes")
    [ -z "$la" ] || [ "$la" = "$ici" ] || arret 24 "L’étiquette $t existe déjà sur GitHub, sur un autre commit." "prévenez le coordinateur : rien n’est forcé."
    [ -n "$la" ] || ETIQUETTES+=("refs/tags/$t:refs/tags/$t")
  done
}

etiqueter() {
  if g rev-parse -q --verify "refs/tags/v$VERSION" >/dev/null; then
    [ "$(g rev-parse "v$VERSION^{commit}")" = "$LIVRAISON" ] \
      || arret 1 "L’étiquette v$VERSION désigne déjà un autre commit." "prévenez le coordinateur : rien n’est réécrit."
  else
    g tag -a "v$VERSION" -m "$(g log -1 --format=%s "$LIVRAISON")" "$LIVRAISON"
  fi
}

publier() {
  etape "5/8 fusion dans main et push"
  AVANCE=0
  avancer_murmur "$RESULTAT"
  etiqueter
  etiquettes_a_pousser "$RESULTAT"
  dire "Part sur GitHub :"
  g --no-pager log --oneline "$ORIGINE..$RESULTAT"
  if ! g push --atomic origin "$RESULTAT:refs/heads/main" "${ETIQUETTES[@]}" < /dev/null; then
    g fetch -q origin || arret 24 "Le push a échoué et GitHub ne répond plus." "relancez la même commande : la version $VERSION sera reprise."
    ORIGINE=$(g rev-parse refs/remotes/origin/main)
    if contenu "$RESULTAT" "$ORIGINE"; then dire "Le push était bien arrivé."
    elif ! contenu "$ORIGINE" "$RESULTAT"; then AVANCE=1; dire "GitHub a avancé entre-temps."; return
    else arret 24 "Le push a été refusé. La version $VERSION est prête dans main, en local, et rien n’est sur GitHub." "faites lever le refus, puis relancez la même commande : même numéro de version."
    fi
  fi
  ORIGINE=$(g rev-parse refs/remotes/origin/main)
}

lire_prod() { # chemin, fichier : affiche le code HTTP
  local chemin reste=$((DUREE_MAX + 30 - SECONDS)) # une réponse lente ne doit pas dépasser la durée totale
  chemin=$(python3 -I -c 'import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1]))' "$1")
  reste=$((reste < 1 ? 1 : reste > 20 ? 20 : reste))
  curl -sS --max-time "$reste" -H 'Cache-Control: no-cache' -o "$2" -w '%{http_code}' \
    "$URL_PROD$BASE/$chemin?sans-cache=$RANDOM$RANDOM" 2>/dev/null || true
}

# https, sauf si le certificat est refusé (code 60 de curl) pendant que GitHub émet celui du
# domaine : http jusqu'à REPLI_HTTP_FIN. Toute autre panne reste une panne.
choisir_adresse() {
  local code=0 reste=$((DUREE_MAX + 30 - SECONDS))
  HTTP=0
  curl -sS --max-time "$((reste < 1 ? 1 : reste > 20 ? 20 : reste))" -o /dev/null "$URL_PROD/version.json" 2>/dev/null || code=$?
  [ "$code" = 60 ] || return 0
  [[ $(date +%F) < $REPLI_HTTP_FIN ]] \
    || arret 25 "Le certificat HTTPS de $URL_PROD est refusé, et la vérification en http n’est plus admise depuis le $REPLI_HTTP_FIN." \
      "faites réparer le certificat (GitHub, Settings > Pages), puis relancez la même commande."
  URL_PROD=http:${URL_PROD#https:} HTTP=1
  dire_http
}
dire_http() { [ "$HTTP" = 0 ] || dire "ATTENTION : certificat HTTPS refusé, vérification en http, sans chiffrement ($URL_PROD). Admis jusqu’au $REPLI_HTTP_FIN exclu."; }

# Le site est à la racine (Pages publié par GitHub Actions) si version.json y répond, sinon dans /site
# (Pages publié depuis la branche). Relu à chaque essai : la bascule peut arriver pendant l'attente.
version_en_ligne() { # annoncee, code
  for BASE in "" /site; do
    rm -f -- "$TMP/version"
    code=$(lire_prod version.json "$TMP/version")
    annoncee=
    [ "$code" != 200 ] || annoncee=$(sed -nE 's/^\{"version":"([0-9.]+)"\}$/\1/p' "$TMP/version" 2>/dev/null || true)
    [ -z "$annoncee" ] || return 0
  done
}

attendre() {
  etape "6/8 déploiement"
  local attendue annoncee code
  attendue=$(version_de "$ORIGINE")
  [ -n "$attendue" ] || arret 25 "site/version.json de GitHub est illisible."
  choisir_adresse
  while :; do
    version_en_ligne
    if [ "$code" = 200 ] && [ "$annoncee" = "$attendue" ]; then dire "Version $attendue en ligne."; return; fi
    [ $((SECONDS + PAUSE)) -lt "$DUREE_MAX" ] || arret 25 "GitHub a reçu la version $VERSION mais le site annonce encore « ${annoncee:-rien, HTTP $code} » au lieu de $attendue." \
      "regardez l’onglet Actions du dépôt, puis relancez la même commande : elle reprend à l’attente."
    dire "Pas encore en ligne (HTTP ${code:-aucun}, version ${annoncee:-inconnue}, ${SECONDS} s sur $DUREE_MAX)."
    sleep "$PAUSE"
  done
}

verifier_prod() {
  etape "7/8 vérification en production"
  local essai soucis f code
  g ls-tree -r -z --name-only "$ORIGINE" site > "$TMP/pages"
  grep -zq '\.html$' "$TMP/pages" || arret 26 "Aucune page HTML dans site/ : vérification impossible."
  for essai in 1 2 3; do
    soucis=
    while IFS= read -r -d '' f; do
      [[ $f == *.html ]] || continue
      code=$(lire_prod "${f#site/}" /dev/null)
      [ "$code" = 200 ] || soucis+="$f : HTTP ${code:-aucun}"$'\n'
    done < "$TMP/pages"
    rm -f -- "$TMP/config"
    code=$(lire_prod config.js "$TMP/config")
    g show "$ORIGINE:site/config.js" > "$TMP/config-main"
    [ "$code" = 200 ] && cmp -s "$TMP/config" "$TMP/config-main" || soucis+="site/config.js n’est pas celui de main (HTTP ${code:-aucun})"$'\n'
    [ -n "$soucis" ] || { dire "Pages et config.js corrects."; return; }
    [ "$essai" = 3 ] || [ $((SECONDS + PAUSE + 30)) -ge "$DUREE_MAX" ] && break
    dire "Vérification à refaire dans $PAUSE s."; sleep "$PAUSE"
  done
  arret 26 "La version $VERSION est en ligne mais incorrecte :
$soucis" "relancez la même commande pour revérifier. Sinon, pour annuler : l’utilisateur lance « just rollback » dans un terminal, puis « just push »."
}

nettoyer() {
  etape "8/8 nettoyage"
  just --justfile "$TMP/justfile" --working-directory "$PRINCIPAL" sync || dire "just sync a échoué : sans conséquence sur la livraison."
}

resumer() {
  etape "essai terminé, rien n’a été écrit ni poussé"
  dire "Commits qui partiraient (le dernier est celui de version) :"
  g --no-pager log --oneline "$ORIGINE..$RESULTAT"
  g --no-pager diff --stat "$ORIGINE" "$RESULTAT"
  dire "Modifications locales de murmur/ qui resteraient sur place :"
  g status --short
  dire "Puis : étiquette v$VERSION, push de main et de l’étiquette, attente de version.json sur $URL_PROD/ ou $URL_PROD/site/, vérification, just sync."
  dire "ESSAI version=$VERSION relu=$RELU url=$URL_PROD/"
}

livrer() {
  local a
  BRANCHE= RELU= NIVEAU=correctif
  for a in "$@"; do
    case $a in
      --dry-run|--essai) ESSAI=1 ;;
      correctif|mineur|majeur) NIVEAU=$a ;;
      w[123456789]) BRANCHE=$a ;; # son worktree doit exister : voir controles
      *) [ -z "$RELU" ] && [[ $a =~ ^[0-9a-f]{40}$ ]] || usage; RELU=$a ;;
    esac
  done
  [ -n "$BRANCHE" ] && [ -n "$RELU" ] || usage
  preparer
  if [ "$ESSAI" = 1 ]; then
    # Les objets de l'essai vont dans un dossier temporaire, effacé à la fin.
    mkdir "$TMP/objets-essai"
    export GIT_OPTIONAL_LOCKS=0 GIT_ALTERNATE_OBJECT_DIRECTORIES="$COMMUN/objects" GIT_OBJECT_DIRECTORY="$TMP/objets-essai"
  else
    prendre_verrou
  fi
  g cat-file -e "$RELU^{commit}" 2>/dev/null || arret 1 "SHA relu inconnu : $RELU" "vérifiez le SHA complet."
  ORIGINE=$(g rev-parse refs/remotes/origin/main)
  MAIN=$(g rev-parse refs/heads/main)

  # Déjà sur GitHub : il ne reste qu'à attendre et vérifier, quel que soit l'état du worktree.
  chercher_livraison "$ORIGINE"
  if [ -z "$LIVRAISON" ]; then
    controles
    for a in 1 2 3; do
      actualiser
      chercher_livraison "$ORIGINE"
      [ -z "$LIVRAISON" ] || break
      ! contenu "$RELU" "$ORIGINE" || arret 1 "Rien à livrer : $RELU est déjà sur GitHub, hors de ce script."
      controler
      verifier_schema
      versionner
      [ "$ESSAI" = 0 ] || { resumer; return; }
      publier
      [ "$AVANCE" = 1 ] || break
      [ "$a" != 3 ] || arret 24 "GitHub a avancé trois fois de suite pendant le push." "relancez la même commande : la version $VERSION sera reprise."
    done
  fi
  VERSION=$(version_de "$LIVRAISON")
  if [ "$ESSAI" = 1 ]; then dire "Déjà livrée : version $VERSION."; return; fi
  if [ -z "${RESULTAT:-}" ]; then
    dire "Version $VERSION déjà sur GitHub : reprise à l’attente du déploiement."
    MAIN=$(g rev-parse "$(g log -1 --format='%(trailers:key=Base,valueonly)' "$LIVRAISON" | sed -n 1p)")
    verifier_pointe "$(g rev-parse "$LIVRAISON^")"
    dire_resolus
    ETAPE="5/8 push de l’étiquette"
    etiqueter
    etiquettes_a_pousser "$LIVRAISON"
    if [ "${#ETIQUETTES[@]}" != 0 ]; then
      g push origin "${ETIQUETTES[@]}" < /dev/null || arret 24 "Le push de l’étiquette a été refusé." "relancez la même commande."
    fi
  fi
  attendre
  verifier_prod
  nettoyer
  dire_http
  dire "LIVRE version=$VERSION sha=$ORIGINE url=$URL_PROD$BASE/"
}

# Crée sur main, en local, le commit qui retire ce que la dernière version a apporté.
annuler() {
  local base sortie code=0 reponse t
  ETAPE="annulation"
  preparer
  prendre_verrou
  ORIGINE= DERNIERE=
  actualiser_main
  DERNIERE=$(etiquettes_de "$MAIN" | sed -n 1p)
  [ -n "$DERNIERE" ] || arret 1 "Aucune version livrée à annuler."
  t=$(annulation_de "$DERNIERE")
  [ -z "$t" ] || arret 1 "$DERNIERE est déjà annulée par $t." "pour l’envoyer : just push."
  LIVRAISON=$(g rev-parse "$DERNIERE^{commit}")
  base=$(g log -1 --format='%(trailers:key=Base,valueonly)' "$LIVRAISON" | sed -n 1p)
  g cat-file -e "$base^{commit}" 2>/dev/null || arret 1 "$DERNIERE n’a pas été faite par just ship : annulez à la main."
  [ "$(changes "$base" "$LIVRAISON")" != site/version.json ] || arret 1 "$DERNIERE ne contient rien d’autre que son numéro : rien à annuler."
  # version.json suit son propre chemin : on l'aligne pour qu'il ne crée pas de conflit.
  VERSION=$(version_de "$LIVRAISON"); arbre_version "$base"; base=$(g commit-tree "$ARBRE" -p "$base" -m "base d’annulation")
  sortie=$(g merge-tree --write-tree --name-only --no-messages --merge-base="$LIVRAISON" "$MAIN" "$base") || code=$?
  [ "$code" = 0 ] || arret 21 "La suite de main empêche d’annuler $DERNIERE automatiquement. Fichiers :
$(tail -n +2 <<< "$sortie")" "le coordinateur annule à la main."
  version_suivante "$MAIN" correctif
  arbre_version "$sortie"
  dire "Annule $DERNIERE ($(g log -1 --format=%s "$LIVRAISON")), sans toucher au reste. Le site deviendra $VERSION :"
  g --no-pager diff --stat "$MAIN" "$ARBRE"
  g diff --quiet "$MAIN" "$ARBRE" -- site/schema.sql || dire "ATTENTION : schema.sql revient en arrière dans les fichiers, pas dans la base."
  if ! { exec 8<>/dev/tty; } 2>/dev/null; then arret 1 "Pas de terminal : rien fait." "l’utilisateur lance « just rollback » dans un terminal."; fi
  read -r -u 8 -p "Créer ce commit d’annulation sur main ? Tapez oui : " reponse || reponse=
  [ "$reponse" = oui ] || arret 1 "Rien fait."
  RESULTAT=$(g commit-tree "$ARBRE" -p "$MAIN" -m "Annule la version ${DERNIERE#v} (devient $VERSION)" -m "Annule: $DERNIERE")
  avancer_murmur "$RESULTAT"
  dire "Commit d’annulation $(court "$RESULTAT") créé sur main, pas encore envoyé : just push."
  dire "ANNULE version=$DERNIERE devient=$VERSION sha=$RESULTAT"
}

trap fin EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
# Sur une seule ligne : bash a tout lu avant que la fusion ne remplace ce fichier.
if [ "${1:-}" = --annuler ] && [ $# = 1 ]; then annuler; else livrer "$@"; fi; exit
