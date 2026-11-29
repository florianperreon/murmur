# Raccourcis du projet. `just` seul affiche la liste. Rien à installer en plus de just :
# python3, node, docker, git et curl. Aucune recette n'ajoute ni ne supprime vos fichiers.

# Écrit pour just 1.21 : les groupes [group] n'existent qu'à partir de 1.27, d'où les titres « #== ».
_liste:
    #!/usr/bin/env bash
    awk '/^#== /{ printf "\n%s\n", substr($0, 5); next }
         /^# /{ doc = substr($0, 3); next }
         /^[a-z][a-z-]*( [^:]*)?:([^=]|$)/{ nom = $0; sub(/:.*/, "", nom); sub(/ dossier=.*/, "", nom); gsub(/\$/, "", nom); gsub(/"/, "", nom)
           if (doc != "") printf "  just %-16s %s\n", nom, doc }
         { doc = "" }' "{{justfile()}}"

_besoin +outils:
    @for o in {{outils}}; do command -v "$o" >/dev/null || { echo "Il manque l'outil « $o » : installez-le puis relancez." >&2; exit 1; }; done

#== Voir le site

# Sert le site du dépôt principal sur 127.0.0.1, sans cache (autre port : just up 8080)
up $port="8000": (_besoin "python3" "git")
    #!/usr/bin/env bash
    set -euo pipefail
    principal=$(git rev-parse --path-format=absolute --git-common-dir); principal=${principal%/.git}
    # Jamais la racine du dépôt : elle contient des notes d'interviews privées.
    exec python3 -I -c '
    import errno, functools, http.server, os, sys
    dossier, port = sys.argv[1], sys.argv[2]
    if not os.path.isfile(os.path.join(dossier, "index.html")) or os.path.basename(dossier) != "site":
        sys.exit("Site introuvable : " + dossier)
    if not port.isascii() or not port.isdigit() or not 1024 <= int(port) <= 65535:
        sys.exit("Port incorrect : choisissez un nombre entre 1024 et 65535.")

    class SansCache(http.server.SimpleHTTPRequestHandler):
        def send_head(self):
            del self.headers["If-Modified-Since"]
            # Un lien symbolique ne doit pas faire sortir de site/.
            reel = os.path.realpath(self.translate_path(self.path))
            if os.path.commonpath([reel, os.path.realpath(dossier)]) != os.path.realpath(dossier):
                self.send_error(404)
                return None
            return super().send_head()
        def list_directory(self, chemin):
            self.send_error(404)
        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

    try:
        serveur = http.server.ThreadingHTTPServer(("127.0.0.1", int(port)), functools.partial(SansCache, directory=dossier))
    except OSError as e:
        if e.errno == errno.EADDRINUSE:
            sys.exit("Le port " + port + " est déjà pris. Le site y tourne peut-être déjà (just open), sinon : just up 8080")
        raise
    print("Site : http://127.0.0.1:" + port + "  (Ctrl+C pour arrêter)\nDossier servi : " + dossier, flush=True)
    try:
        serveur.serve_forever()
    except KeyboardInterrupt:
        print("\nArrêté.")
    ' "$principal/site" "$port"

# Ouvre le site dans le navigateur (autre port : just open 8080)
open $port="8000": (_besoin "curl")
    #!/usr/bin/env bash
    set -euo pipefail
    url="http://127.0.0.1:$port/"
    curl -fsS -o /dev/null --max-time 3 "$url" 2>/dev/null || { echo "Rien ne répond sur $url : lancez d'abord « just up $port »." >&2; exit 1; }
    for o in xdg-open open; do command -v "$o" >/dev/null && { "$o" "$url" >/dev/null 2>&1; exit; }; done
    echo "Ouvrez $url dans votre navigateur."

#== Contrôler

# Vérifie site/ : syntaxe JS, conflits, fichiers liés, clés secrètes, droits d'accès, registre RGPD
check dossier=justfile_directory(): (_besoin "python3" "node")
    #!/usr/bin/env bash
    set -uo pipefail
    cd -- {{quote(dossier)}} || exit 1
    [ -d site ] || { echo "Pas de dossier site/ dans $PWD" >&2; exit 1; }
    souci=0
    # En module explicite : « node --check fichier.js » laisse passer des erreurs dans un module.
    while IFS= read -r -d '' f; do
      erreur=$(node --input-type=module --check - < "$f" 2>&1) || { souci=1; echo "Syntaxe : $f"; echo "$erreur" | head -5; }
    done < <(find site -name '*.js' -print0)
    # -I : sans lui, un html.py posé dans le dossier contrôlé remplacerait le module de Python.
    python3 -I - <<'PY' || souci=1
    import os, re, sys
    from html.parser import HTMLParser
    soucis = []
    MOTIFS = [
        (re.compile(r'^(<{7} |>{7} |={7}$)', re.M), 'marqueur de conflit'),
        (re.compile(r'sb_secret_[A-Za-z0-9_-]{6,}'), 'clé secrète'),
        (re.compile(r'eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}'), 'jeton JWT'),
        (re.compile(r'service_role\w*["\x27]?\s*[:=]\s*["\x27]?[A-Za-z0-9_-]{6,}', re.I), 'clé service_role'),
        (re.compile(r'(?:\b[sr]k_(?:test|live)_|whsec_|xkeysib-)[A-Za-z0-9]{8,}'), 'clé Stripe ou Brevo'),
        # Identifiant (A…) et secret (E…) PayPal : 80 caractères.
        (re.compile(r'(?<![\w+/-])[AE][A-Za-z0-9_-]{79}(?![\w+/=-])|PAYPAL_(?:CLIENT_ID|CLIENT_SECRET|WEBHOOK_ID|WEBHOOK_CLE)["\x27]?\s*[:=]\s*["\x27]?[A-Za-z0-9_-]{8,}'), 'clé PayPal'),
        (re.compile(r'platform/'), 'mention de platform/'),
    ]
    class Liens(HTMLParser):
        def __init__(self): super().__init__(); self.trouves = []
        def handle_starttag(self, nom, attributs):
            self.trouves += [v for k, v in attributs if k in ('href', 'src', 'poster', 'action') and v]
    for racine, _, noms in os.walk('site'):
        for nom in sorted(noms):
            chemin = os.path.join(racine, nom)
            # Aucun fichier sauté : une clé reste lisible dans un fichier qui n'est pas en UTF-8.
            texte = open(chemin, encoding='utf-8', errors='replace').read().replace('\0', '')
            for motif, quoi in MOTIFS:
                for m in motif.finditer(texte):
                    # La clé elle-même n'est pas affichée.
                    soucis.append('%s:%d : %s' % (chemin, texte.count('\n', 0, m.start()) + 1, quoi))
            liens = []
            if nom.endswith('.html'):
                lecteur = Liens(); lecteur.feed(texte); liens = lecteur.trouves
            elif nom.endswith('.js'):
                liens = re.findall(r'''(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]''', texte)
                liens += re.findall(r'''['"`]([\w./-]+\.(?:html|css))(?=[#?'"`])''', texte)
            elif nom.endswith('.css'):
                liens = re.findall(r'''url\(\s*['"]?([^'")]+)''', texte)
            for lien in liens:
                if re.match(r'[a-z][a-z0-9+.-]*:|//|#', lien, re.I): continue
                cible = re.split(r'[?#]', lien)[0]
                if not cible: continue
                if cible.startswith('/'):
                    soucis.append('%s : « %s » part de la racine du domaine' % (chemin, lien)); continue
                vise = os.path.normpath(os.path.join(racine, cible))
                if os.path.isdir(vise): vise = os.path.join(vise, 'index.html')
                if not os.path.isfile(vise): soucis.append('%s : « %s » introuvable' % (chemin, lien))
    # Les offres : une liste côté page, une côté serveur, et les pages lisibles sans script.
    def lu(chemin):
        return open(chemin, encoding='utf-8', errors='replace').read() if os.path.isfile(chemin) else ''
    def offres(chemin, nom, unite):
        bloc = re.search(nom + r'[^=]*= \{([^}]*)\}', lu(chemin))
        return {int(k): round(float(v) * unite) for k, v in re.findall(r'(\d+): ([\d.]+)', bloc[1] if bloc else '')}
    page, serveur = offres('site/guichet.js', 'const TOTAUX', 100), offres('site/supabase/functions/_shared/offres.ts', 'export const PRIX', 1)
    if page or serveur:
        if page != serveur: soucis.append('offres différentes : guichet.js %s, offres.ts %s' % (page, serveur))
        for chemin in ('site/tarifs.html', 'site/legal.html'):
            prix = {t.replace('&nbsp;', ' ').replace('\xa0', ' ') for t in re.findall(r'\d+,\d\d(?:&nbsp;|\xa0| )€', lu(chemin))}
            for n, cents in page.items():
                if '%d,%02d €' % divmod(cents, 100) not in prix: soucis.append('%s : le prix de %d rapport(s) manque' % (chemin, n))
        if {int(n) for n in re.findall(r'data-offre="(\d+)"', lu('site/tarifs.html'))} != set(page): soucis.append('site/tarifs.html : data-offre différents des offres')
        for f in sorted(os.listdir('site')):
            if f.endswith('.js'): soucis += ['site/%s : OFFRES[%s] n’existe pas' % (f, n) for n in re.findall(r'OFFRES\[(\d+)\]', lu('site/' + f)) if int(n) not in page]
    if soucis: print("\n".join(soucis))
    sys.exit(bool(soucis))
    PY
    # RGPD : chaque hôte appelé et chaque table sont cités, entre ` ` dans le registre ou en <code> dans legal.html.
    python3 -I - <<'PY' || souci=1
    import os, re, sys
    from html.parser import HTMLParser
    def lire(chemin): return open(chemin, encoding='utf-8', errors='replace').read()
    HOTE = r'([a-z0-9-]+(?:\.[a-z0-9-]+)+)'
    # Adresse complète, ou « //hote » au début d'une chaîne ou d'un url(). w3.org nomme un format, .invalid n'existe pas.
    def hotes(texte):
        trouves = re.findall(r'(?:https?|wss?):(?:\\?/){2}' + HOTE, texte, re.I) + re.findall(r'["\x27`(]//' + HOTE, texte, re.I)
        return {h.lower() for h in trouves if h.lower() != 'www.w3.org' and not h.lower().endswith('.invalid')}
    class Page(HTMLParser):
        # Ce qu'une page appelle : CSP, ressources, formulaires, scripts et styles écrits dedans. Pas ses liens à cliquer.
        def __init__(self): super().__init__(); self.appels, self.cites, self.dans = [], [], None
        def handle_starttag(self, nom, attributs):
            a = dict(attributs)
            if nom in ('script', 'style', 'code'): self.dans = nom
            if nom == 'meta' and (a.get('http-equiv') or '').lower() == 'content-security-policy':
                # Une source de CSP peut s'écrire sans https://.
                self.appels += [s if '://' in s else 'https://' + s.removeprefix('*.') for s in re.split(r'[\s;]+', a.get('content') or '') if '.' in s]
            noms = ['src', 'srcset', 'poster', 'data', 'action', 'formaction', 'style'] + ['href'] * (nom == 'link')
            self.appels += ['"%s"' % a[n] for n in noms if a.get(n)]
        def handle_endtag(self, nom):
            if nom == self.dans: self.dans = None
        def handle_data(self, texte):
            if self.dans == 'code': self.cites.append(texte.strip())
            elif self.dans: self.appels.append(texte)
    ou = {}
    for racine, _, noms in os.walk('site'):
        for nom in sorted(noms):
            chemin = os.path.join(racine, nom)
            if nom.endswith(('.js', '.mjs', '.css')): texte = lire(chemin)
            elif nom.endswith('.html'): page = Page(); page.feed(lire(chemin)); texte = '\n'.join(page.appels)
            else: continue
            for h in hotes(texte): ou.setdefault(h, (chemin, 'hôte'))
    sql = re.sub(r'--[^\n]*', '', lire('site/schema.sql'))
    for t in re.findall(r'create\s+(?:unlogged\s+)?table\s+(?:if\s+not\s+exists\s+)?(?:"?public"?\.)?"?(\w+)', sql, re.I):
        ou.setdefault(t.lower(), ('site/schema.sql', 'table'))
    if not os.path.isfile('site/rgpd/registre.md'): sys.exit(print('site/rgpd/registre.md manque : le registre RGPD est obligatoire.') or 1)
    legal = Page(); legal.feed(lire('site/legal.html'))
    registre = re.sub(r'<!--.*?-->', '', lire('site/rgpd/registre.md'), flags=re.S)
    cites = {c.lower() for c in re.findall(r'`([^`\n]+)`', registre) + legal.cites}
    absents = sorted(n for n in ou if n not in cites)
    for n in absents:
        print('%s : %s « %s » cité(e) ni dans site/rgpd/registre.md ni dans site/legal.html' % (ou[n][0], ou[n][1], n))
    if absents: print('Décrire ce que cela change pour les données (site/AGENTS.md), ou classer l’hôte en simple lien dans le registre.')
    sys.exit(bool(absents))
    PY
    [ -f site/DROITS.md ] || { souci=1; echo "site/DROITS.md manque : c'est la liste des droits d'accès, obligatoire."; }
    grep -qsx '@DROITS.md' site/AGENTS.md || { souci=1; echo "site/AGENTS.md n'importe pas DROITS.md (ligne « @DROITS.md »)."; }
    [ "$souci" = 0 ] && echo "Tout est bon." || { echo "À corriger avant de publier." >&2; exit 1; }

# Joue schema.sql et les contrôles de droits (base neuve et migrations), dans un Postgres jetable sans réseau
sql: (_besoin "docker")
    #!/usr/bin/env bash
    set -euo pipefail
    docker info >/dev/null 2>&1 || { echo "Docker ne répond pas : démarrez-le puis relancez." >&2; exit 1; }
    nom="murmur-sql-$$"
    trap 'docker rm -f "$nom" >/dev/null 2>&1 || true' EXIT
    trap 'exit 130' INT TERM
    docker run -d --rm --network none --name "$nom" -e POSTGRES_PASSWORD=jetable postgres:17.12 >/dev/null
    for essai in {1..60}; do
      # Par TCP : le serveur provisoire de l'initialisation n'écoute que sur le socket.
      docker exec "$nom" pg_isready -q -h 127.0.0.1 -U postgres && break
      [ "$essai" = 60 ] && { echo "Postgres n'a pas démarré." >&2; exit 1; }
      sleep 0.5
    done
    jouer() { docker exec -i "$nom" psql -qU postgres -d "$1" -v ON_ERROR_STOP=1 -c 'set client_min_messages = warning' -f -; }
    # Une base par départ : neuve, aux anciens noms sans la roadmap, aux anciens noms avec elle.
    jouer postgres < site/tests/bouchon-supabase.sql
    for base in neuve production complete; do
      docker exec "$nom" psql -qU postgres -d template1 -c "create database $base template postgres"
      echo "Base $base"
      case $base in
        production) sed '/^-- ROADMAP/,$d' site/tests/schema-francais.sql | jouer $base ;;
        complete) jouer $base < site/tests/schema-francais.sql ;;
      esac
      [ $base = neuve ] || jouer $base < site/tests/migration-avant.sql
      for fois in 1 2; do jouer $base < site/schema.sql; done
      [ $base = neuve ] || jouer $base < site/tests/migration-apres.sql
      structure=$(docker exec "$nom" pg_dump -sU postgres -d $base | sed -E '/^\\(un)?restrict /d')
      [ $base != neuve ] || attendue=$structure
      diff <(echo "$attendue") <(echo "$structure") || { echo "La base migrée diffère d'une base neuve." >&2; exit 1; }
      jouer $base < site/tests/droits.sql
      # Hors de schema.sql : chaque site/supabase/*.sql, avec ses contrôles du même nom dans site/tests/.
      for f in site/supabase/*.sql; do
        [ -f "$f" ] && [ -f "site/tests/${f##*/}" ] || { echo "Introuvable : $f, ou site/tests/${f##*/}. Rien n'a été contrôlé hors de schema.sql." >&2; exit 1; }
        for fois in 1 2; do jouer $base < "$f"; done
        jouer $base < "site/tests/${f##*/}"
      done
    done
    echo "schema.sql passe, se relance sans erreur, et migre les anciens noms sans rien perdre."

# Contrôle le vrai Supabase en lecture seule, avec config.js
supabase: (_besoin "node")
    #!/usr/bin/env bash
    set -euo pipefail
    node --input-type=module - <<'JS'
    import { pathToFileURL } from 'node:url';
    const { config } = await import(pathToFileURL('site/config.js'));
    const url = String(config.supabaseUrl ?? '').replace(/\/+$/, '');
    const cle = String(config.supabaseKey ?? '');
    const arret = (m) => { console.error(m); process.exit(1); };
    if (!url || !cle) arret('site/config.js est vide : remplissez supabaseUrl et supabaseKey, puis relancez.');
    if (!cle.startsWith('sb_publishable_')) arret('La clé de site/config.js n’est pas une clé « publishable ». Une clé secrète publiée doit être révoquée.');
    let souci = false;
    const dire = (bon, texte) => { souci ||= !bon; console.log(`${bon ? 'ok   ' : 'SOUCI'} ${texte}`); };
    async function lire(chemin) { // GET seulement
      try {
        const r = await fetch(url + chemin, { headers: { apikey: cle }, signal: AbortSignal.timeout(15000) });
        return { statut: r.status, corps: await r.json().catch(() => null) };
      } catch (e) { arret(`Supabase ne répond pas : ${e.cause?.code ?? e.message}`); }
    }
    const reglages = await lire('/auth/v1/settings');
    if (reglages.statut !== 200) arret(`Supabase refuse la clé ou l’adresse (HTTP ${reglages.statut}).`);
    for (const table of ['requests', 'events', 'members', 'profiles', 'tasks', 'task_comments', 'analyses']) {
      const { statut, corps } = await lire(`/rest/v1/${table}?select=*&limit=1`);
      if (statut === 404) dire(false, `table ${table} absente : jouer schema.sql (just copier-schema)`);
      else if (corps?.code === '42501') dire(true, `table ${table} présente, lecture anonyme refusée`);
      else if (statut < 300) dire(false, `table ${table} LISIBLE SANS COMPTE : rejouer schema.sql tout de suite`);
      else dire(false, `table ${table} : réponse inattendue (HTTP ${statut}, ${corps?.code ?? 'sans code'})`);
    }
    const avis = await lire('/rest/v1/rpc/read_opinion?ref=00000000-0000-0000-0000-000000000000');
    dire(avis.statut === 200 && Array.isArray(avis.corps) && !avis.corps.length, `read_opinion répond, sans rien pour une référence inconnue (HTTP ${avis.statut})`);
    const mes = await lire('/rest/v1/rpc/my_requests');
    dire(mes.corps?.code === '42501', `my_requests refusée sans compte (HTTP ${mes.statut})`);
    dire(!reglages.corps.disable_signup, 'attendu : inscriptions ouvertes');
    dire(reglages.corps.mailer_autoconfirm === true, 'attendu : confirmation par e-mail désactivée (« Confirm email »)');
    dire(!reglages.corps.external?.anonymous_users, 'attendu : connexion anonyme désactivée');
    process.exit(souci ? 1 : 0);
    JS

# Copie schema.sql dans le presse-papiers, à coller dans Supabase > SQL Editor
copier-schema:
    #!/usr/bin/env bash
    set -euo pipefail
    for outil in "wl-copy" "xclip -selection clipboard" "xsel --clipboard --input" "pbcopy"; do
      command -v "${outil%% *}" >/dev/null || continue
      $outil < site/schema.sql >/dev/null 2>&1 || continue
      echo "site/schema.sql copié ($(wc -l < site/schema.sql) lignes)."
      exit
    done
    echo "Pas d'accès au presse-papiers (wl-copy, xclip, xsel ou pbcopy). Ouvrez site/schema.sql et copiez-le." >&2
    exit 1

schema:
    @echo "Rien de copié : utilisez just copier-schema."

#== Git

# Montre main et les worktrees : branche, propre ou non, avance et retard sur main
status: (_besoin "git")
    #!/usr/bin/env bash
    set -euo pipefail
    printf '%-18s %-16s %-24s %s\n' Dossier Branche Fichiers "Par rapport à main"
    git worktree list --porcelain | sed -n 's/^worktree //p' | while IFS= read -r d; do
      [ -d "$d" ] || continue
      branche=$(git -C "$d" symbolic-ref --short -q HEAD || echo "(détachée)")
      n=$(git -C "$d" status --porcelain | wc -l)
      etat=propre; [ "$n" = 0 ] || etat="$n modification(s)"
      if [ "$branche" = main ]; then
        ecart=$(git -C "$d" rev-list --left-right --count origin/main...main 2>/dev/null) && read -r retard avance <<< "$ecart" && suite="$avance à pousser, $retard à récupérer (dernier fetch)" || suite="origin/main inconnu"
      else
        read -r retard avance <<< "$(git -C "$d" rev-list --left-right --count main...HEAD)"
        suite="$avance en avance, $retard en retard"
      fi
      printf '%-18s %-16s %-24s %s\n' "$(basename "$d")" "$branche" "$etat" "$suite"
    done

# Avance sur main les worktrees propres, sans jamais rien écraser
sync: (_besoin "git")
    #!/usr/bin/env bash
    set -euo pipefail
    git worktree list --porcelain | sed -n 's/^worktree //p' | while IFS= read -r d; do
      [ -d "$d" ] || continue
      branche=$(git -C "$d" symbolic-ref --short -q HEAD || true)
      [ "$branche" = main ] && continue
      nom=$(basename "$d")
      if [ -z "$branche" ]; then echo "$nom : laissé tel quel, aucune branche"
      elif [ -n "$(git -C "$d" status --porcelain)" ]; then echo "$nom : laissé tel quel, modifications en cours"
      elif git -C "$d" merge-base --is-ancestor main HEAD; then echo "$nom : contient déjà main"
      elif ! git -C "$d" merge-base --is-ancestor HEAD main; then echo "$nom : laissé tel quel, a ses propres commits (git merge main à la main)"
      else git -C "$d" merge -q --ff-only main && echo "$nom : avancé sur main"; fi
    done

# Récupère GitHub dans main, en gardant vos modifications et commits locaux
pull: (_besoin "git")
    #!/usr/bin/env bash
    set -euo pipefail
    principal=$(git rev-parse --path-format=absolute --git-common-dir); principal=${principal%/.git}
    [ "$(git -C "$principal" symbolic-ref --short -q HEAD)" = main ] || { echo "$principal n'est pas sur main : rien fait." >&2; exit 1; }
    git -C "$principal" fetch origin
    if git -C "$principal" merge-base --is-ancestor origin/main main; then echo "main contient déjà tout GitHub."; exit; fi
    # --rebase-merges garde les fusions des branches de travail au lieu de les aplatir.
    git -C "$principal" rebase --autostash --rebase-merges origin/main || {
      echo "Le rebase s'est arrêté. Pour revenir en arrière : git -C \"$principal\" rebase --abort" >&2; exit 1; }

# Contrôle puis pousse main sur GitHub, après confirmation
push: (_besoin "git" "tar")
    #!/usr/bin/env bash
    set -euo pipefail
    sha=$(git rev-parse --verify main)
    git fetch origin
    git merge-base --is-ancestor origin/main "$sha" || { echo "GitHub a des commits que main n'a pas : just pull d'abord." >&2; exit 1; }
    [ "$(git rev-parse origin/main)" != "$sha" ] || { echo "Rien à pousser."; exit; }
    # On contrôle ce qui part vraiment, pas les fichiers en cours de modification.
    tmp=$(mktemp -d); trap 'rm -rf -- "$tmp"' EXIT
    git archive "$sha" | tar -x -C "$tmp"
    "{{just_executable()}}" --justfile "{{justfile()}}" check "$tmp"
    echo; echo "Part sur GitHub (dépôt public) :"
    git --no-pager log --oneline origin/main.."$sha"
    git --no-pager diff --stat origin/main "$sha"
    read -r -p "Pousser ? Tapez oui : " reponse < /dev/tty || { echo "Pas de terminal : rien poussé." >&2; exit 1; }
    [ "$reponse" = oui ] || { echo "Rien poussé."; exit 1; }
    git push origin "$sha:refs/heads/main"

#== Livrer

# Livre une branche relue, w1 à w9 : fusion, contrôles, version, push, vérification (ship w1 SHA mineur, ou --dry-run)
ship $branche $relu *$suite:
    #!/usr/bin/env bash
    set -euf
    exec bash "{{justfile_directory()}}/site/scripts/livrer.sh" "$branche" "$relu" $suite

# Montre tout ce qui partirait, sans rien écrire ni pousser
ship-essai $branche $relu *$suite:
    #!/usr/bin/env bash
    set -euf
    exec bash "{{justfile_directory()}}/site/scripts/livrer.sh" "$branche" "$relu" $suite --dry-run

# Crée le commit qui annule la dernière version livrée, après confirmation
rollback:
    #!/usr/bin/env bash
    exec bash "{{justfile_directory()}}/site/scripts/livrer.sh" --annuler
