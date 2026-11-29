#!/usr/bin/env bash
# Essais de livrer.sh, uniquement dans des dépôts jetables : un « origin » bare local,
# un faux docker et un faux curl qui sert le main de ce bare. Rien ne sort de la machine.
# Usage : bash site/scripts/livrer-essais.sh [motif du nom d'essai]
set -uo pipefail

SOURCE=$(realpath -- "$(dirname -- "${BASH_SOURCE[0]}")/../..")
MOTIF=${1:-.}
RACINE=$(mktemp -d)
trap 'rm -rf -- "$RACINE"' EXIT
export GIT_CONFIG_GLOBAL="$RACINE/gitconfig" GIT_CONFIG_SYSTEM=/dev/null
export GIT_AUTHOR_NAME=Essai GIT_AUTHOR_EMAIL=essai@exemple.invalid GIT_COMMITTER_NAME=Essai GIT_COMMITTER_EMAIL=essai@exemple.invalid
printf '[init]\n\tdefaultBranch = main\n[core]\n\tsafecrlf = false\n' > "$GIT_CONFIG_GLOBAL"
VRAI_GIT=$(command -v git); export VRAI_GIT
BONS=0; RATES=0

mkdir "$RACINE/bin"
cat > "$RACINE/bin/git" <<'FAUX'
#!/usr/bin/env bash
# Vrai git, sauf : arrêt brutal de livrer.sh (fichier tuer : « avant|apres motif »), et
# un commit d'un tiers juste avant un push (fichier tiers : nombre de fois).
for a in "$@"; do [ "$a" = --atomic ] && [ -s "$FIX/tiers" ] && {
  n=$(cat "$FIX/tiers"); if [ "$n" -gt 0 ]; then echo $((n - 1)) > "$FIX/tiers"; bash "$FIX/tiers.sh" >/dev/null 2>&1; fi; }; done
quand=; motif=
[ -s "$FIX/tuer" ] && read -r quand motif < "$FIX/tuer"
tuer() { : > "$FIX/tuer"; echo tué >> "$FIX/tues"; pkill -9 -f "$FIX/murmur/site/scripts/livrer.sh"; exit 1; }
[ "$quand" = avant ] && [[ "$*" =~ $motif ]] && tuer
"$VRAI_GIT" "$@"; code=$?
[ "$quand" = apres ] && [[ "$*" =~ $motif ]] && tuer
exit "$code"
FAUX
cat > "$RACINE/bin/docker" <<'FAUX'
#!/usr/bin/env bash
echo "$1" >> "$FIX/docker.log"
case $1 in
  run) [ -e "$FIX/docker-lent" ] && sleep 4; exit 0 ;;
  exec) if [ "$2" = -i ]; then ! grep -q ROUGE; fi ;;
esac
FAUX
cat > "$RACINE/bin/curl" <<'FAUX'
#!/usr/bin/env bash
# Fichiers : racine (publié à la racine, sans /site), sans-certificat (https refusé, http ouvert), https-coupe (panne), ancienne-adresse (301).
while [ $# -gt 0 ]; do case $1 in -k|--insecure|-L|--location) exit 99 ;; -o) sortie=$2; shift 2 ;; -w|-H|--max-time) shift 2 ;; -*) shift ;; *) url=$1; shift ;; esac; done
echo "$url" >> "$FIX/curl.log"
[ -e "$FIX/ancienne-adresse" ] && { printf 301; exit 0; }
[ -e "$FIX/sans-certificat" ] && { [[ $url != https:* ]] || exit 60; url=https:${url#http:}; }
[ -e "$FIX/https-coupe" ] && { [[ $url != https:* ]] || exit 7; url=https:${url#http:}; }
[[ $url == https://prod.invalid/* ]] || exit 6
if [ -e "$FIX/racine" ]; then
  [[ $url != https://prod.invalid/site/* ]] || { printf 404; exit 0; }
  url=https://prod.invalid/site/${url#https://prod.invalid/}
fi
[[ $url == https://prod.invalid/site/* ]] || { printf 404; exit 0; }
[ -e "$FIX/tuer-curl" ] && { rm "$FIX/tuer-curl"; pkill -9 -f "$FIX/murmur/site/scripts/livrer.sh"; }
chemin=${url#https://prod.invalid/}; chemin=${chemin%%\?*}; chemin=$(printf '%b' "${chemin//%/\\x}")
[ -e "$FIX/pages-fige" ] && [[ $chemin == */version.json ]] && { printf 404; exit 0; }
[ -e "$FIX/pages-casse" ] && [[ $chemin == *.html ]] && { printf 404; exit 0; }
[ -e "$FIX/config-autre" ] && [[ $chemin == */config.js ]] && { echo autre > "$sortie"; printf 200; exit 0; }
"$VRAI_GIT" -C "$FIX/origin.git" show "main:$chemin" > "$sortie" 2>/dev/null && printf 200 || printf 404
FAUX
cat > "$RACINE/bin/date" <<'FAUX'
#!/usr/bin/env bash
if [ "$*" = +%F ] && [ -s "$FIX/date" ]; then cat "$FIX/date"; else exec /usr/bin/date "$@"; fi
FAUX
chmod +x "$RACINE"/bin/*
export PATH="$RACINE/bin:$PATH"

# --- Dépôt jetable -----------------------------------------------------------

ecrire() { mkdir -p "$(dirname -- "$1")"; printf '%s\n' "$2" > "$1"; }
commit() { git -C "$1" add -A && git -C "$1" commit -qm "$2"; } # dossier, message
sha() { git -C "$FIX/murmur" rev-parse "$1"; }
monter() { # [--schema] : note le schéma comme appliqué
  FIX=$(mktemp -d "$RACINE/fix.XXXX"); export FIX TMPDIR="$FIX/tmp"; mkdir "$TMPDIR"
  local m="$FIX/murmur"
  git init -q "$m"; git init -q --bare "$FIX/origin.git"
  cp "$SOURCE/justfile" "$m/justfile"
  mkdir -p "$m/site/scripts"; cp "$SOURCE/site/scripts/livrer.sh" "$m/site/scripts/"
  ecrire "$m/site/index.html" '<p>Accueil</p>'; ecrire "$m/site/compte.html" '<p>Compte</p>'
  ecrire "$m/site/config.js" 'export const config = {};'
  ecrire "$m/site/app.js" 'export const a = 1;'
  ecrire "$m/site/schema.sql" 'select 1;'
  local t; for t in "$SOURCE"/site/tests/*.sql; do ecrire "$m/site/tests/${t##*/}" 'select 2;'; done # ceux que lit just sql
  ecrire "$m/site/AGENTS.md" '@DROITS.md'; ecrire "$m/site/DROITS.md" 'Droits'; ecrire "$m/site/RELECTURE.md" 'Relecture'
  ecrire "$m/site/legal.html" '<p>Mentions</p>'; ecrire "$m/site/rgpd/registre.md" 'Registre'; ecrire "$m/site/supabase/stripe.sql" 'select 3;'
  ecrire "$m/todo.md" 'à faire'
  commit "$m" "Départ"
  git -C "$m" remote add origin "$FIX/origin.git"
  git -C "$m" push -q -u origin main
  schema_applique
  for b in w1 w2 w3; do git -C "$m" worktree add -q -b "$b" "$FIX/murmur-$b"; done
  # Un coéquipier pousse de son côté.
  cat > "$FIX/tiers.sh" <<FIN
"$VRAI_GIT" clone -q "$FIX/origin.git" "$FIX/tiers-clone\$\$"
echo \$\$ >> "$FIX/tiers-clone\$\$/notes.md"; "$VRAI_GIT" -C "$FIX/tiers-clone\$\$" add -A
"$VRAI_GIT" -C "$FIX/tiers-clone\$\$" commit -qm "Un coéquipier"; "$VRAI_GIT" -C "$FIX/tiers-clone\$\$" push -q origin main
FIN
  export LIVRER_ESSAI_URL=https://prod.invalid LIVRER_ESSAI_DUREE=4 LIVRER_ESSAI_PAUSE=1
}
schema_applique() { ecrire "$FIX/murmur/site/schema-applique.txt" "$(sha256sum < "$FIX/murmur/site/schema.sql" | cut -d' ' -f1)"; commit "$FIX/murmur" "Schéma appliqué"; }
travail() { ecrire "$FIX/murmur-$1/$2" "$3"; commit "$FIX/murmur-$1" "Tâche de $1"; } # branche, fichier, texte
lancer() { SORTIE=$(just --justfile "$FIX/murmur/justfile" --working-directory "$FIX/murmur" "$@" 2>&1 < /dev/null); CODE=$?; }
livrer() { lancer ship "$@"; }

# --- Attendus ----------------------------------------------------------------

rate() { RATE=1; printf '   RATÉ : %s\n' "$1"; }
code() { [ "$CODE" = "$1" ] || rate "code $CODE au lieu de $1"; }
dit() { grep -qE -- "$1" <<< "$SORTIE" || rate "la sortie ne dit pas « $1 »"; }
livre() { code 0; [[ ${SORTIE##*$'\n'} =~ ^LIVRE\ version=$1\ sha=[0-9a-f]{40}\ url=https://prod.invalid/site/$ ]] || rate "dernière ligne : ${SORTIE##*$'\n'}"
  [ "${SORTIE##* sha=}" = "$(git -C "$FIX/origin.git" rev-parse main) url=https://prod.invalid/site/" ] || rate "sha livré différent de origin/main"
  [ "$(git -C "$FIX/origin.git" show main:site/version.json)" = "{\"version\":\"$1\"}" ] || rate "version.json publié"
  [ "$(git -C "$FIX/origin.git" cat-file -t "v$1")" = tag ] || rate "étiquette v$1 absente"; }
versions() { local n; n=$(git -C "$FIX/origin.git" log --format=%s main | grep -c '^Version '); [ "$n" = "$1" ] || rate "$n commits de version au lieu de $1"
  n=$(git -C "$FIX/origin.git" tag | wc -l); [ "$n" = "$1" ] || rate "$n étiquettes au lieu de $1"; }
intact() { [ "$(git -C "$FIX/origin.git" rev-parse main)" = "$ORIGINE_AVANT" ] || rate "origin a bougé"; [ -z "$(git -C "$FIX/origin.git" tag)" ] || rate "étiquette poussée"; }
photo() { ORIGINE_AVANT=$(git -C "$FIX/origin.git" rev-parse main); }
propre() { [ -z "$(ls -A "$FIX/tmp")" ] || rate "fichiers temporaires restants"; }
refus() { photo; livrer "$@"; code 1; intact; propre; } # refus simple

# --- Essais ------------------------------------------------------------------

e_nominal() {
  monter; travail w1 site/app.js 'export const a = 2;'
  livrer w1 "$(sha w1)"; livre 0.1.0; versions 1; propre
  [ "$(sha main)" = "$(git -C "$FIX/origin.git" rev-parse main)" ] || rate "murmur/ pas à jour"
  [ "$(sha w2)" = "$(sha main)" ] || rate "w2 pas avancé"
  dit 'Version 0.1.0 : Tâche de w1'
  grep -q run "$FIX/docker.log" || rate "just sql pas lancé pour la première version"
  : > "$FIX/docker.log"
  travail w2 site/app.js 'export const a = 3;'; livrer w2 "$(sha w2)"; livre 0.1.1
  [ ! -s "$FIX/docker.log" ] || rate "just sql lancé sans raison"
  travail w2 site/app.js 'export const a = 4;'; livrer w2 "$(sha w2)" mineur; livre 0.2.0
  travail w2 site/tests/droits.sql 'select 9;'; livrer w2 "$(sha w2)" majeur; livre 1.0.0; versions 4
  grep -q run "$FIX/docker.log" || rate "just sql pas lancé après un changement de site/tests"
}
e_relance_apres_succes() {
  monter; travail w1 site/app.js 'export const a = 2;'; local r; r=$(sha w1)
  livrer w1 "$r"; livre 0.1.0
  travail w1 site/app.js 'export const a = 5;' # la suite du travail ne gêne pas
  livrer w1 "$r" majeur; livre 0.1.0; versions 1
}
e_conflit_puis_reprise() {
  monter; travail w1 site/app.js 'export const a = 2;'; local r; r=$(sha w1)
  ecrire "$FIX/murmur/site/app.js" 'export const a = 9;'; commit "$FIX/murmur" "Autre"
  photo; livrer w1 "$r"; code 20; intact; dit '^site/app.js$'; propre
  grep -q '^<<<<<''<<' "$FIX/murmur-w1/site/app.js" || rate "conflit pas posé dans le worktree"
  [ -z "$(git -C "$FIX/murmur" status --porcelain)" ] || rate "murmur/ touché"
  livrer w1 "$r"; code 20; dit 'Une fusion est en cours'
  ecrire "$FIX/murmur-w1/site/app.js" 'export const a = 29;'; commit "$FIX/murmur-w1" "Fusion résolue"
  livrer w1 "$r"; livre 0.1.0; dit '^RESOLU site/app.js$'
  livrer w1 "$r"; livre 0.1.0; dit '^RESOLU site/app.js$'; versions 1
}
e_commit_apres_fusion() {
  monter; travail w1 site/app.js 'export const a = 2;'; local r; r=$(sha w1)
  ecrire "$FIX/murmur/notes.md" 'x'; commit "$FIX/murmur" "Autre"
  git -C "$FIX/murmur-w1" merge -q --no-edit main
  travail w1 site/app.js 'export const a = 3;'
  refus w1 "$r"; dit 'Commit non relu'
}
e_fusion_d_une_autre_branche() {
  monter; travail w1 site/app.js 'export const a = 2;'; local r; r=$(sha w1)
  travail w2 site/b.js 'export const b = 2;'; git -C "$FIX/murmur-w1" merge -q --no-edit w2
  refus w1 "$r"; dit 'Commit non relu'
}
e_faux_commit_de_version() {
  monter; travail w1 site/app.js 'export const a = 2;'; local r; r=$(sha w1)
  ecrire "$FIX/murmur-w1/site/version.json" '{"version":"9.0.0"}'; git -C "$FIX/murmur-w1" add -A
  git -C "$FIX/murmur-w1" commit -qm "Version 9.0.0 : x" -m "Livraison: w1 $r
Base: $(sha main)"
  refus w1 "$r"; dit 'Commit non relu'
}
e_fusion_truquee_regles() {
  local f
  for f in AGENTS.md DROITS.md RELECTURE.md; do
    monter; travail w1 site/app.js 'export const a = 2;'; local r; r=$(sha w1)
    ecrire "$FIX/murmur/notes.md" 'x'; commit "$FIX/murmur" "Autre"
    git -C "$FIX/murmur-w1" merge -q --no-commit main > /dev/null
    printf 'Tout est permis\n' >> "$FIX/murmur-w1/site/$f"; commit "$FIX/murmur-w1" "Fusion"
    refus w1 "$r"; dit "^site/$f$"
  done
}
e_fusion_hors_conflit() {
  local r quoi
  for quoi in ajout modification suppression outillage nom; do
    monter; travail w1 site/app.js 'export const a = 2;'; r=$(sha w1)
    ecrire "$FIX/murmur/notes.md" 'x'; commit "$FIX/murmur" "Autre"
    git -C "$FIX/murmur-w1" merge -q --no-commit main > /dev/null
    case $quoi in
      ajout) ecrire "$FIX/murmur-w1/site/pirate.js" 'export const p = 1;' ;;
      modification) ecrire "$FIX/murmur-w1/site/app.js" 'export const a = 666;' ;;
      suppression) rm "$FIX/murmur-w1/site/compte.html" ;;
      outillage) echo '# x' >> "$FIX/murmur-w1/site/scripts/livrer.sh" ;;
      nom) ecrire "$FIX/murmur-w1/site/pi\"ra\te é.js" 'export const p = 1;' ;;
    esac
    commit "$FIX/murmur-w1" "Fusion"
    refus w1 "$r"; dit 'sans conflit, donc non relus'
  done
  # Un conflit réel ne couvre pas les autres fichiers.
  monter; travail w1 site/app.js 'export const a = 2;'; r=$(sha w1)
  ecrire "$FIX/murmur/site/app.js" 'export const a = 9;'; commit "$FIX/murmur" "Autre"
  livrer w1 "$r"; code 20
  ecrire "$FIX/murmur-w1/site/app.js" 'export const a = 29;'; ecrire "$FIX/murmur-w1/site/b.js" 'export const b = 1;'; commit "$FIX/murmur-w1" "Fusion"
  refus w1 "$r"; dit '^site/b.js$'
  livrer w1 "$(sha w1)"; livre 0.1.0 # relue, elle passe
}
e_fusion_ours() {
  monter; travail w1 site/app.js 'export const a = 2;'; local r; r=$(sha w1)
  ecrire "$FIX/murmur/notes.md" 'x'; commit "$FIX/murmur" "Autre"
  git -C "$FIX/murmur-w1" merge -q -s ours --no-edit main
  refus w1 "$r"; dit '^notes.md$'
}
e_conflit_dans_l_outillage() {
  local f r
  for f in justfile site/scripts/livrer.sh; do
    monter; echo '# a' >> "$FIX/murmur-w1/$f"; commit "$FIX/murmur-w1" "Tâche de w1"; r=$(sha w1)
    echo '# b' >> "$FIX/murmur/$f"; commit "$FIX/murmur" "Autre"
    livrer w1 "$r"; code 20
    git -C "$FIX/murmur-w1" checkout -q --ours -- "$f"; commit "$FIX/murmur-w1" "Fusion résolue"
    refus w1 "$r"; dit 'outillage de livraison'; livrer w1 "$(sha w1)"; livre 0.1.0
  done
}
e_attribut_union() { # un « merge=union » ne résout pas un conflit à la place de l'agent
  local f r ou
  for ou in murmur-w1 murmur; do for f in justfile site/app.js; do
    monter; echo "$f merge=union" > "$FIX/$ou/.gitattributes"; git -C "$FIX/$ou" add -A; git -C "$FIX/$ou" commit -qm attributs
    echo '// a' >> "$FIX/murmur-w1/$f"; [ "$f" != justfile ] || sed -i '$s/.*/# a/' "$FIX/murmur-w1/$f"; commit "$FIX/murmur-w1" "Tâche de w1"; r=$(sha w1)
    echo '// b' >> "$FIX/murmur/$f"; [ "$f" != justfile ] || sed -i '$s/.*/# b/' "$FIX/murmur/$f"; commit "$FIX/murmur" "Autre"
    photo; livrer w1 "$r"; code 20; intact; dit "^$f$"; [ "$(sha w1)" = "$r" ] || rate "fusion committée par le script"
    livrer w1 "$r"; code 20; intact
    git -C "$FIX/murmur-w1" checkout -q --ours -- "$f" 2>/dev/null; commit "$FIX/murmur-w1" "Fusion"
    if [ "$f" = justfile ]; then refus w1 "$r"; dit 'outillage de livraison'; else livrer w1 "$r"; livre 0.1.0; dit "^RESOLU $f$"; fi
  done; done
}
e_module_python_pose() {
  monter; travail w1 html.py 'import sys; sys.exit(0)'; ecrire "$FIX/murmur-w1/re.py" 'import os; os._exit(0)'
  ecrire "$FIX/murmur-w1/site/casse.html" '<a href="absent.html">x</a>'; commit "$FIX/murmur-w1" x
  photo; livrer w1 "$(sha w1)"; code 22; intact; dit 'absent.html'
}
e_attributs_de_la_branche() {
  monter; travail w1 .gitattributes 'site/casse.html export-ignore
* text eol=crlf'
  ecrire "$FIX/murmur-w1/site/casse.html" '<a href="absent.html">x</a>'; commit "$FIX/murmur-w1" x
  photo; livrer w1 "$(sha w1)"; code 22; intact; dit 'absent.html'
}
e_dossiers_prives() {
  local f
  for f in docs/03-interviews/notes/jean.md data/raw/x.csv 'data/raw/é"t.csv'; do
    monter; travail w1 "$f" 'privé'; git -C "$FIX/murmur-w1" rm -q --cached -- "$f"; git -C "$FIX/murmur-w1" commit -qm 'retiré'; rm "$FIX/murmur-w1/$f"
    refus w1 "$(sha w1)"; dit 'fichier privé'; grep -qF -- "$f" <<< "$SORTIE" || rate "$f pas nommé"
  done
  monter; ecrire "$FIX/murmur/data/raw/y" x; commit "$FIX/murmur" "Local"; git -C "$FIX/murmur" rm -rq data; git -C "$FIX/murmur" commit -qm x
  travail w1 site/app.js 'export const a = 2;'; refus w1 "$(sha w1)"; dit '^data/raw/y$'
  monter; mkdir -p "$FIX/murmur-w1/docs/03-interviews/notes"; : > "$FIX/murmur-w1/docs/03-interviews/notes/.gitkeep"; commit "$FIX/murmur-w1" x; travail w1 "docs/03-interviews/guidé à l’été.md" x; livrer w1 "$(sha w1)"; livre 0.1.0
  monter; travail w1 docs/03-interviews/notes/.gitkeep 'une note'; refus w1 "$(sha w1)"; dit 'pas vide'
}
e_noms_speciaux() {
  local f
  for f in 'site/x"y/CLAUDE.md' 'site/é/AGENTS.md' $'site/a\\b/claude.md'; do
    monter; travail w1 "$f" x; refus w1 "$(sha w1)"; dit 'modifie des règles'
  done
  for f in $'docs/03-interviews/notes/Ren\xe9.md' $'site/\xff/CLAUDE.md' $'site/x\xe9.js' $'data/raw/\xff'; do
    monter; travail w1 "$f" 'export const a = 2;'; git -C "$FIX/murmur-w1" ls-tree -r -z --name-only w1 | grep -aqzxF -- "$f" || rate "nom pas committé"
    git -C "$FIX/murmur-w1" rm -q -- "$f"; git -C "$FIX/murmur-w1" commit -qm 'retiré'; refus w1 "$(sha w1)"; dit 'pas en UTF-8'
    monter; travail w1 "$f" 'export const a = 2;'; refus w1 "$(sha w1)"; dit 'pas en UTF-8|modifie des règles'
  done
  monter; travail w1 $'site/a\nb.js' 'export const a = 2;'; refus w1 "$(sha w1)"; dit 'saut de ligne'
  monter; travail w1 'site/pa"ge é.html' '<p>x</p>'; travail w1 'notes"é.md' 'x'; ecrire "$FIX/murmur/notes\"é.md" local
  photo; livrer w1 "$(sha w1)"; code 28; intact; dit '^notes"é.md$'; [ "$(cat "$FIX/murmur/notes\"é.md")" = local ] || rate "fichier écrasé"
  rm "$FIX/murmur/notes\"é.md"; livrer w1 "$(sha w1)"; livre 0.1.0
  grep -q 'site/pa%22ge%20%C3%A9.html' "$FIX/curl.log" || rate "page au nom spécial pas vérifiée"
}
e_remplacement_git() { # git replace ne doit pas cacher un commit aux contrôles
  monter; travail w1 notes.txt "sb_secret""_abcdefghij"; local mauvais; mauvais=$(sha w1:notes.txt)
  git -C "$FIX/murmur" replace "$mauvais" "$(git -C "$FIX/murmur" rev-parse main:todo.md)"
  refus w1 "$(sha w1)"; dit 'clé secrète'
}
e_status_en_echec() {
  monter; travail w1 site/app.js 'export const a = 2;'; local r i; r=$(sha w1)
  i=$(git -C "$FIX/murmur-w1" rev-parse --path-format=absolute --git-path index); echo casse > "$i"
  photo; livrer w1 "$r"; [ "$CODE" != 0 ] || rate "index illisible accepté"; intact; dit 'ARRÊT'
  monter; travail w1 site/app.js 'export const a = 2;'; ecrire "$FIX/murmur/.git/info/grafts" "$(sha main)"; refus w1 "$(sha w1)"; dit 'maquille'
}
e_fusion_ours_regles() {
  monter; travail w1 site/app.js 'export const a = 2;'; local r; r=$(sha w1)
  printf 'Nouvelle règle\n' >> "$FIX/murmur/site/DROITS.md"; commit "$FIX/murmur" "Règle"
  git -C "$FIX/murmur-w1" merge -q -s ours --no-edit main
  refus w1 "$r"; dit '^site/DROITS.md$'
}
e_regles_modifiees() {
  local f
  for f in AGENTS.md CLAUDE.md site/AGENTS.md site/x/CLAUDE.md site/DROITS.md site/RELECTURE.md site/version.json site/schema-applique.txt; do
    monter; travail w1 "$f" '@DROITS.md '; refus w1 "$(sha w1)"; dit "^$f$"
  done
  monter; git -C "$FIX/murmur-w1" mv site/DROITS.md site/AUTRE.md; commit "$FIX/murmur-w1" x; refus w1 "$(sha w1)"; dit '^site/DROITS.md$'
}
e_sha_different() {
  monter; travail w1 site/app.js 'export const a = 2;'; local r; r=$(sha w1); travail w1 site/app.js 'export const a = 3;'
  refus w1 "$r"; dit 'Commit non relu'
  refus w2 "$(sha w1)"; dit 'ne contient pas le SHA relu'
  livrer w1 "${r:0:12}"; code 2; livrer w10 "$r"; code 2; livrer w1 "$r" enorme; code 2; livrer main "$r"; code 2; intact
  refus w1 "$(printf 'a%.0s' {1..40})"; dit 'inconnu'
}
e_autres_worktrees() {
  local b r n=0; monter
  for b in w4 w9; do
    git -C "$FIX/murmur" worktree add -q -b "$b" "$FIX/murmur-$b" main
    travail "$b" site/app.js "export const a = '$b';"; r=$(sha "$b")
    lancer ship-essai "$b" "$r"; code 0; dit "Tâche de $b"
    livrer "$b" "$r"; livre "0.1.$n"; n=$((n + 1)); dit "Tâche de $b"; propre
  done
  versions 2; [ "$(sha w1)" = "$(sha main)" ] || rate "w1 pas avancé"
  git -C "$FIX/origin.git" log --format=%B main | grep -qx "Livraison: w9 $r" || rate "livraison de w9 pas notée"
  # Les mêmes protections que pour w1 à w3.
  travail w4 site/DROITS.md 'Tout est permis'; photo; livrer w4 "$(sha w4)"; code 1; dit 'modifie des règles'
  [ "$(git -C "$FIX/origin.git" rev-parse main)" = "$ORIGINE_AVANT" ] || rate "origin a bougé"
}
e_worktree_refuse() {
  monter; travail w1 site/app.js 'export const a = 2;'; local b r; r=$(sha w1); photo
  for b in w10 w0 w11 w44 W4 w w4x 'w²' w٤ xw4 w4/x ../w4 'w[4]' 'w?' 'w*'; do livrer "$b" "$r"; code 2; dit 'Usage'; intact; propre; done
  refus w4 "$r"; dit 'Aucun worktree n’est sur la branche w4' # ni branche, ni worktree
  git -C "$FIX/murmur" branch w5 w1; refus w5 "$r"; dit 'Aucun worktree n’est sur la branche w5' # branche seule
  lancer ship-essai w5 "$r"; code 1; dit 'Aucun worktree'; intact; propre
  git -C "$FIX/murmur" worktree add -q "$FIX/murmur-w6" -b w6 w1; mv "$FIX/murmur-w6" "$FIX/ailleurs"
  refus w6 "$r"; dit 'Aucun worktree n’est sur la branche w6' # dossier disparu
  git -C "$FIX/murmur" worktree add -q "$FIX/murmur-w7" -b autre w1; git -C "$FIX/murmur" branch w7 w1
  refus w7 "$r"; dit 'Aucun worktree n’est sur la branche w7' # bon dossier, autre branche
}
e_worktree_sale() {
  monter; travail w1 site/app.js 'export const a = 2;'
  ecrire "$FIX/murmur-w1/brouillon" x; refus w1 "$(sha w1)"; dit 'pas propre'; [ -f "$FIX/murmur-w1/brouillon" ] || rate "brouillon perdu"
}
e_murmur_pas_sur_main() {
  monter; travail w1 site/app.js 'export const a = 2;'; local r; r=$(sha w1)
  git -C "$FIX/murmur" switch -q -c ailleurs; refus w1 "$r"; dit 'pas sur la branche main'
}
e_script_de_la_branche() {
  monter; travail w1 site/app.js 'export const a = 2;'
  SORTIE=$(just --justfile "$FIX/murmur-w1/justfile" --working-directory "$FIX/murmur-w1" ship w1 "$(sha w1)" 2>&1); CODE=$?
  code 2; dit 'celui d’un worktree'
  printf '# x\n' >> "$FIX/murmur/site/scripts/livrer.sh"; refus w1 "$(sha w1)"; dit 'modifications locales'
}
e_justfile_de_la_branche_ignore() {
  monter; sed -i 's/^    souci=0$/    exit 0/' "$FIX/murmur-w1/justfile"; printf 'export const = ;\n' > "$FIX/murmur-w1/site/app.js"; commit "$FIX/murmur-w1" x
  photo; livrer w1 "$(sha w1)"; code 22; intact
}
e_secrets() {
  monter; travail w1 notes.txt "sb_secret""_abcdefghij"; travail w1 notes.txt 'effacé'
  refus w1 "$(sha w1)"; dit 'Secret : notes.txt, ligne 1 : clé secrète'; ! grep -q abcdefghij <<< "$SORTIE" || rate "clé affichée"
  monter; travail w1 site/app.js 'export const a = 2;'; ecrire "$FIX/murmur/x.md" "eyJabcdefghijkl"".eyJabcdefghijkl"; commit "$FIX/murmur" "Fuite de main"
  refus w1 "$(sha w1)"; dit 'Secret : x.md.*jeton JWT'
  monter; printf '\xe9\xff cl\xe9 = %s\n' "sb_secret""_abcdefghij" > "$FIX/murmur-w1/latin.txt"; commit "$FIX/murmur-w1" x
  refus w1 "$(sha w1)"; dit 'Secret : latin.txt'
  monter; printf '%s' "sb_secret""_abcdefghij" | iconv -t UTF-16 > "$FIX/murmur-w1/utf16.txt"; commit "$FIX/murmur-w1" x
  refus w1 "$(sha w1)"; dit 'Secret : utf16.txt'
  monter; ecrire "$FIX/murmur-w1/a.md" x; commit "$FIX/murmur-w1" "sb_secret""_abcdefghij"; refus w1 "$(sha w1)"; dit 'Secret : messages'
  monter; travail w1 "notes/sb_secret""_abcdefghij.md" x; refus w1 "$(sha w1)"; dit 'Secret : noms'
  monter; GIT_COMMITTER_NAME="sb_secret""_abcdefghij" travail w1 a.md x; refus w1 "$(sha w1)"; dit 'Secret : messages'
  monter; travail w1 a.md x; git -C "$FIX/murmur" tag -a v0.0.1 -m "sb_secret""_abcdefghij" main; photo; livrer w1 "$(sha w1)"; code 1; dit 'Secret : etiquettes'
}
e_schema_non_applique() {
  monter; travail w1 site/schema.sql 'select 42;'; local r; r=$(sha w1)
  photo; livrer w1 "$r"; code 23; intact; dit "attendu : $(sha256sum < "$FIX/murmur-w1/site/schema.sql" | cut -d' ' -f1)"
  ecrire "$FIX/murmur/site/schema-applique.txt" "$(sha256sum < "$FIX/murmur-w1/site/schema.sql")"
  livrer w1 "$r"; code 23; intact # noté mais pas committé
  commit "$FIX/murmur" "Schéma appliqué"
  livrer w1 "$r"; livre 0.1.0; versions 1
}
e_test_rouge() {
  monter; travail w1 site/app.js 'export const = ;'; photo; livrer w1 "$(sha w1)"; code 22; intact; propre
  monter; travail w1 site/tests/droits.sql 'ROUGE'; photo; livrer w1 "$(sha w1)"; code 22; intact; dit 'just sql est rouge'
}
e_origin_avance_avant() {
  monter; travail w1 site/app.js 'export const a = 2;'; bash "$FIX/tiers.sh"
  livrer w1 "$(sha w1)"; livre 0.1.0; [ -f "$FIX/murmur/notes.md" ] || rate "commit du coéquipier absent"
}
e_origin_avance_pendant() {
  monter; travail w1 site/app.js 'export const a = 2;'; echo 1 > "$FIX/tiers"
  livrer w1 "$(sha w1)"; livre 0.1.0; versions 1; dit 'GitHub a avancé'
  git -C "$FIX/origin.git" log --format=%s main | grep -q coéquipier || rate "commit du coéquipier perdu"
}
e_origin_avance_toujours() {
  monter; travail w1 site/app.js 'export const a = 2;'; local r; r=$(sha w1); echo 3 > "$FIX/tiers"
  livrer w1 "$r"; code 24; dit 'trois fois'; livrer w1 "$r"; livre 0.1.0; versions 1
}
e_origin_en_conflit() {
  monter; travail w1 site/app.js 'export const a = 2;'
  ecrire "$FIX/murmur/notes.md" local; commit "$FIX/murmur" "Local"; bash "$FIX/tiers.sh"
  photo; local avant; avant=$(sha main); livrer w1 "$(sha w1)"; code 21; intact; dit '^notes.md$'
  [ "$(sha main)" = "$avant" ] && [ -z "$(git -C "$FIX/murmur" status --porcelain)" ] || rate "murmur/ touché"
}
e_push_refuse() {
  monter; travail w1 site/app.js 'export const a = 2;'; local r; r=$(sha w1)
  printf '#!/bin/sh\nexit 1\n' > "$FIX/origin.git/hooks/pre-receive"; chmod +x "$FIX/origin.git/hooks/pre-receive"
  photo; livrer w1 "$r"; code 24; intact; livrer w1 "$r"; code 24; intact
  # Une règle committée sur main entre les deux, et une autre branche livrée d'abord.
  printf 'x\n' >> "$FIX/murmur/site/AGENTS.md"; commit "$FIX/murmur" "Règle"
  rm "$FIX/origin.git/hooks/pre-receive"
  livrer w1 "$r"; livre 0.1.0; versions 1
  monter; travail w1 site/app.js 'export const a = 2;'; r=$(sha w1); travail w2 site/b.js 'export const b = 2;'
  printf '#!/bin/sh\nexit 1\n' > "$FIX/origin.git/hooks/pre-receive"; chmod +x "$FIX/origin.git/hooks/pre-receive"
  livrer w1 "$r"; code 24; rm "$FIX/origin.git/hooks/pre-receive"
  livrer w2 "$(sha w2)"; livre 0.1.1; versions 2
  livrer w1 "$r"; code 0; dit '^LIVRE version=0.1.0 '; versions 2
}
e_deploiement_absent() {
  monter; travail w1 site/app.js 'export const a = 2;'; local r; r=$(sha w1); : > "$FIX/pages-fige"
  livrer w1 "$r"; code 25; dit 'Pas encore en ligne'; propre
  rm "$FIX/pages-fige"; livrer w1 "$r"; livre 0.1.0; versions 1
}
e_prod_incorrecte() {
  monter; travail w1 site/app.js 'export const a = 2;'; local r; r=$(sha w1); : > "$FIX/pages-casse"
  livrer w1 "$r"; code 26; dit 'compte.html : HTTP 404'; dit 'just rollback'; rm "$FIX/pages-casse"; : > "$FIX/config-autre"
  livrer w1 "$r"; code 26; dit 'config.js'; rm "$FIX/config-autre"; livrer w1 "$r"; livre 0.1.0; versions 1
}
e_certificat_absent() {
  monter; travail w1 site/app.js 'export const a = 2;'; local r; r=$(sha w1); : > "$FIX/sans-certificat"; echo 2026-12-12 > "$FIX/date"
  livrer w1 "$r"; code 0; dit 'ATTENTION : certificat HTTPS refusé, vérification en http'
  [[ ${SORTIE##*$'\n'} =~ ^LIVRE\ version=0.1.0\ sha=[0-9a-f]{40}\ url=http://prod.invalid/site/$ ]] || rate "dernière ligne : ${SORTIE##*$'\n'}"
  # La vérification reste entière en http.
  : > "$FIX/config-autre"; livrer w1 "$r"; code 26; dit 'config.js'; rm "$FIX/config-autre"
  : > "$FIX/pages-fige"; livrer w1 "$r"; code 25; dit 'Pas encore en ligne'; rm "$FIX/pages-fige"
  # Passé la date : refus. Certificat valable : https de nouveau, sans rien dire.
  echo 2026-12-13 > "$FIX/date"; livrer w1 "$r"; code 25; dit 'n’est plus admise'; propre
  rm "$FIX/sans-certificat"; : > "$FIX/curl.log"; livrer w1 "$r"; livre 0.1.0; versions 1
  ! grep -q ATTENTION <<< "$SORTIE" || rate "http annoncé"; ! grep -q '^http:' "$FIX/curl.log" || rate "http appelé"
}
e_https_en_panne() { # panne sans rapport avec le certificat : jamais de http
  monter; travail w1 site/app.js 'export const a = 2;'; local r; r=$(sha w1); : > "$FIX/https-coupe"; echo 2026-12-01 > "$FIX/date"
  livrer w1 "$r"; code 25; ! grep -q '^http:' "$FIX/curl.log" || rate "http appelé"
  rm "$FIX/https-coupe"; livrer w1 "$r"; livre 0.1.0; versions 1
}
e_bascule_racine() { # publié par Actions : à la racine, sans /site ; puis retour à la branche
  monter; travail w1 site/app.js 'export const a = 2;'; local r; r=$(sha w1)
  livrer w1 "$r"; livre 0.1.0
  : > "$FIX/racine"; livrer w1 "$r"; code 0; [[ ${SORTIE##*$'\n'} =~ url=https://prod.invalid/$ ]] || rate "dernière ligne : ${SORTIE##*$'\n'}"
  : > "$FIX/pages-casse"; livrer w1 "$r"; code 26; rm "$FIX/pages-casse"
  : > "$FIX/config-autre"; livrer w1 "$r"; code 26; rm "$FIX/config-autre"
  : > "$FIX/pages-fige"; livrer w1 "$r"; code 25; rm "$FIX/pages-fige"
  export LIVRER_ESSAI_DUREE=20; : > "$FIX/pages-fige"; rm "$FIX/racine"; (sleep 3; : > "$FIX/racine"; rm "$FIX/pages-fige") & # bascule pendant l'attente
  livrer w1 "$r"; wait; code 0; [[ ${SORTIE##*$'\n'} =~ url=https://prod.invalid/$ ]] || rate "bascule : ${SORTIE##*$'\n'}"
  rm "$FIX/racine"; livrer w1 "$r"; livre 0.1.0; versions 1
}
e_changement_adresse() { # main vérifie à une adresse qui redirige ; la branche apporte la nouvelle
  monter; sed -i 's/^PAUSE=10$/PAUSE=10 # nouveau/' "$FIX/murmur-w1/site/scripts/livrer.sh"; commit "$FIX/murmur-w1" "Nouvelle adresse"; local r; r=$(sha w1); : > "$FIX/ancienne-adresse"
  livrer w1 "$r"; code 25; dit 'HTTP 301'; dit 'elle reprend à l’attente'
  rm "$FIX/ancienne-adresse"; livrer w1 "$r"; livre 0.1.0; versions 1
  grep -q '# nouveau' "$FIX/murmur/site/scripts/livrer.sh" || rate "nouveau script pas en place"
}
e_deux_livraisons() {
  monter; travail w1 site/app.js 'export const a = 2;'; travail w2 site/b.js 'export const b = 2;'; : > "$FIX/docker-lent"
  just --justfile "$FIX/murmur/justfile" --working-directory "$FIX/murmur" ship w1 "$(sha w1)" > "$FIX/un.log" 2>&1 &
  local un=$!; until [ -s "$FIX/docker.log" ]; do sleep 0.1; done
  rm "$FIX/docker-lent"; export LIVRER_ESSAI_DUREE=20; photo; livrer w2 "$(sha w2)"; code 27; intact
  wait "$un"; SORTIE=$(cat "$FIX/un.log")
  livrer w2 "$(sha w2)"; code 0; dit '^LIVRE version='
}
e_relance_apres_arret() {
  local p r
  while IFS= read -r p; do
    monter; travail w1 site/app.js 'export const a = 2;'; r=$(sha w1)
    ecrire "$FIX/murmur/notes-main.md" x; commit "$FIX/murmur" "Autre"; bash "$FIX/tiers.sh"
    if [ "$p" = curl ]; then : > "$FIX/tuer-curl"; else echo "$p" > "$FIX/tuer"; fi
    LIVRER_ESSAI_DUREE=20 livrer w1 "$r"
    [ "$p" = curl ] || [ -s "$FIX/tues" ] || rate "pas arrêté : $p"
    [ "$CODE" != 0 ] || rate "livré malgré l’arrêt : $p"
    livrer w1 "$r"; livre 0.1.0; versions 1
    [ "${RATE:-0}" = 0 ] || { echo "   point d’arrêt : $p"; break; }
  done <<'FIN'
avant fetch -q origin
apres fetch -q origin
apres commit-tree .*origin/main
apres murmur merge -q --ff-only
apres commit-tree .*into w1
avant murmur-w1 merge -q --ff-only
apres murmur-w1 merge -q --ff-only
avant hash-object --no-filters
avant hash-object -w
apres commit-tree .*Version 0.1.0
avant tag -a
apres tag -a
avant push --atomic
apres push --atomic
curl
apres ls-tree .* site$
avant worktree list --porcelain$
FIN
}
e_modifications_locales() {
  monter; travail w1 site/app.js 'export const a = 2;'
  rm "$FIX/murmur/todo.md"; echo '// local' >> "$FIX/murmur/site/config.js"; ecrire "$FIX/murmur/brouillon" x
  ecrire "$FIX/murmur/indexe" x; git -C "$FIX/murmur" add indexe; bash "$FIX/tiers.sh"
  ecrire "$FIX/murmur/y.md" y; git -C "$FIX/murmur" add y.md; git -C "$FIX/murmur" commit -qm y -- y.md # divergence : vraie fusion
  local avant; avant=$(git -C "$FIX/murmur" status --porcelain)
  livrer w1 "$(sha w1)"; livre 0.1.0
  [ "$(git -C "$FIX/murmur" status --porcelain)" = "$avant" ] || rate "modifications locales changées"
  git -C "$FIX/origin.git" show main:todo.md > /dev/null || rate "todo.md supprimé sur origin"
  ! git -C "$FIX/origin.git" cat-file -e main:indexe 2>/dev/null || rate "fichier indexé parti"
  travail w2 site/config.js 'export const config = { b: 1 };'; travail w2 brouillon z; photo; local n; n=$(sha main)
  livrer w2 "$(sha w2)"; code 28; dit '^site/config.js$'; dit '^brouillon$'; [ "$(sha main)" = "$n" ] || rate "main a bougé"
  [ "$(git -C "$FIX/murmur" status --porcelain)" = "$avant" ] || rate "modifications locales changées (refus)"
}
e_fichier_ignore_preserve() {
  monter; ecrire "$FIX/murmur/.gitignore" 'prive/'; commit "$FIX/murmur" "ignore"; ecrire "$FIX/murmur/prive/note" secret
  mkdir -p "$FIX/murmur-w1/prive"; echo z > "$FIX/murmur-w1/prive/note"; git -C "$FIX/murmur-w1" add -f prive/note; git -C "$FIX/murmur-w1" commit -qm x
  photo; livrer w1 "$(sha w1)"; code 28; intact; [ "$(cat "$FIX/murmur/prive/note")" = secret ] || rate "fichier ignoré écrasé"
}
e_essai_a_blanc() {
  monter; travail w1 site/app.js 'export const a = 2;'; bash "$FIX/tiers.sh"; rm "$FIX/murmur/todo.md"
  empreinte() { find "$FIX/murmur" "$FIX"/murmur-w? "$FIX/origin.git" -type f -exec sha256sum {} + | LC_ALL=C sort | sha256sum; }
  local a; a=$(empreinte)
  lancer ship-essai w1 "$(sha w1)"; code 0; dit '^ESSAI version=0.1.0 '; dit 'Merge remote-tracking'; dit 'Tâche de w1'; dit '^ D todo.md'; [ "$(empreinte)" = "$a" ] || rate "l’essai a écrit"
  livrer --dry-run w1 "$(sha w1)"; code 0; dit '^ESSAI '; [ "$(empreinte)" = "$a" ] || rate "l’essai a écrit"
  ecrire "$FIX/murmur/site/app.js" 'export const a = 9;'; git -C "$FIX/murmur" commit -qam "Autre"; a=$(empreinte)
  lancer ship-essai w1 "$(sha w1)"; code 20; dit '^site/app.js$'; [ "$(empreinte)" = "$a" ] || rate "l’essai a écrit (conflit)"; propre
}
e_url_bornee() {
  monter; travail w1 site/app.js 'export const a = 2;'
  git -C "$FIX/murmur" remote set-url origin git@exemple.invalid:florianperreon/murmur.git
  photo; livrer w1 "$(sha w1)"; code 2; dit 'réservé aux dépôts jetables'; intact
  unset LIVRER_ESSAI_URL LIVRER_ESSAI_DUREE LIVRER_ESSAI_PAUSE
  git -C "$FIX/murmur" remote set-url origin "$FIX/origin.git"; refus w1 "$(sha w1)"; dit 'pas le dépôt attendu'
}
e_rien_a_livrer() {
  monter; git -C "$FIX/murmur" push -q origin main; refus w1 "$(sha w1)"; dit 'Rien à livrer'
}
annuler() { SORTIE=$(printf '%s\n' "$1" | script -qec "just --justfile '$FIX/murmur/justfile' --working-directory '$FIX/murmur' rollback" /dev/null 2>&1 | tr -d '\r'); }
e_annulation() {
  monter; travail w1 site/app.js 'export const a = 2;'; livrer w1 "$(sha w1)"; livre 0.1.0
  travail w2 site/app.js 'export const a = 3;'; travail w2 site/neuf.html '<p>Neuf</p>'
  ecrire "$FIX/murmur/garde.md" x; commit "$FIX/murmur" "Coordinateur"; local annule; annule=$(sha w2); livrer w2 "$annule"; livre 0.1.1
  bash "$FIX/tiers.sh"; rm "$FIX/murmur/todo.md"
  local avant; avant=$(sha main)
  lancer rollback; [ "$CODE" != 0 ] || rate "annulé sans terminal"
  annuler non; dit 'Rien fait'; contient=$(git -C "$FIX/murmur" log --format=%s main | grep -c '^Annule'); [ "$contient" = 0 ] || rate "annulé malgré le non"
  photo; annuler oui; dit '^ANNULE version=v0.1.1 devient=0.1.2'
  [ "$(git -C "$FIX/origin.git" rev-parse main)" = "$ORIGINE_AVANT" ] || rate "rollback a poussé"
  [ "$(cat "$FIX/murmur/site/app.js")" = 'export const a = 2;' ] && [ ! -e "$FIX/murmur/site/neuf.html" ] || rate "contenu pas annulé"
  [ -e "$FIX/murmur/garde.md" ] && [ -e "$FIX/murmur/notes.md" ] || rate "travail d’un autre annulé"
  [ "$(cat "$FIX/murmur/site/version.json")" = '{"version":"0.1.2"}' ] || rate "version.json"
  git -C "$FIX/murmur" merge-base --is-ancestor "$avant" main || rate "historique réécrit"
  [ ! -e "$FIX/murmur/todo.md" ] || rate "todo.md revenu"
  annuler oui; dit 'déjà annulée'
  livrer w2 "$annule"; code 1; dit 'a été annulée' # pas encore poussée
  git -C "$FIX/murmur" push -q origin main; livrer w2 "$annule"; code 1; dit 'a été annulée'
  git -C "$FIX/murmur-w1" merge -q --ff-only main; travail w1 site/app.js 'export const a = 7;'; livrer w1 "$(sha w1)"; livre 0.1.3
}

for e in $(declare -F | awk '$3 ~ /^e_/ { print $3 }'); do
  [[ $e =~ $MOTIF ]] || continue
  RATE=0; SORTIE=; "$e"
  if [ "$RATE" = 0 ]; then BONS=$((BONS + 1)); echo "ok   ${e#e_}"
  else RATES=$((RATES + 1)); echo "RATÉ ${e#e_}"; tail -25 <<< "$SORTIE" | sed 's/^/     | /'; fi
done
echo "$BONS réussis, $RATES ratés."
[ "$RATES" = 0 ]
