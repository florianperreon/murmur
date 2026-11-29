"""Assemble ce que GitHub Pages publie, puis contrôle tous les liens internes.
Usage : python3 -I site/scripts/assembler.py <dépôt> <dossier neuf>   (lancé par .github/workflows/pages.yml)
Refus par défaut : seul ce qui est nommé ici est publié. docs/, data/ et le reste du dépôt ne le sont jamais."""
import base64, hashlib, html, os, re, shutil, sys, urllib.parse
from html.parser import HTMLParser
from pathlib import Path

depot, sortie = Path(sys.argv[1]).resolve(), Path(sys.argv[2])
EQUIPE = ['artefact', 'platform', 'slides', 'visuels'] # dossiers copiés tels quels
RACINE = ['auto-refresh.js', 'CNAME']                  # fichiers copiés tels quels
PUBLICS = {'.html', '.js', '.css', '.svg', '.webp', '.png', '.jpg', '.ico', '.json', '.woff2'}
PRIVES = {'.md', '.sql', '.txt'}                       # fichiers de site/ jamais publiés
DOSSIERS_PRIVES = {'scripts', 'tests', 'supabase', 'rgpd'}
RESERVES = {*EQUIPE, *RACINE, 'equipe', 'site'}

erreurs, avis = [], []
def copier(source, cible):
    if source.is_symlink(): return erreurs.append(f'{source.relative_to(depot)} : lien symbolique')
    cible.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(source, cible)

sortie.mkdir(parents=True) # doit être neuf

# 1. Notre site, à la racine.
pages = []
for f in sorted((depot / 'site').iterdir()):
    if f.is_dir():
        if f.name not in DOSSIERS_PRIVES: erreurs.append(f'site/{f.name}/ : dossier inconnu, à publier ou à déclarer privé dans assembler.py')
    elif f.name.casefold() in {r.casefold() for r in RESERVES}: erreurs.append(f'site/{f.name} : nom déjà pris à la racine du dépôt')
    elif f.suffix in PUBLICS:
        copier(f, sortie / f.name)
        if f.suffix == '.html': pages.append(f.name)
    elif f.suffix not in PRIVES: erreurs.append(f'site/{f.name} : type inconnu, à publier ou à déclarer privé dans assembler.py')

# 2. Les fichiers de l'équipe. La page d'équipe de la racine devient /equipe/, ses liens inchangés.
for nom in RACINE: copier(depot / nom, sortie / nom)
for nom in EQUIPE:
    for f in sorted((depot / nom).rglob('*')):
        if f.is_symlink() or f.is_file():
            if not any(p.startswith('.') for p in f.relative_to(depot).parts): copier(f, sortie / f.relative_to(depot))
texte, n = re.subn(r'<head>', '<head>\n  <base href="/">', (depot / 'index.html').read_text(encoding='utf-8'), count=1)
if n != 1: erreurs.append('index.html : pas de <head>, la page d’équipe ne peut pas être déplacée')
(sortie / 'equipe').mkdir(exist_ok=True)
(sortie / 'equipe/index.html').write_text(texte, encoding='utf-8')

# 3. Les anciens liens /site/… : paramètres et fragment gardés, rien d'envoyé.
(sortie / 'site').mkdir(exist_ok=True)
for nom in pages:
    vers = '../' if nom == 'index.html' else '../' + nom
    script = f"location.replace('{vers}' + location.search + location.hash);"
    sha = base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()
    (sortie / 'site' / nom).write_text(f'''<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-{sha}'; img-src 'self'; base-uri 'none'; form-action 'none'">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <meta name="referrer" content="no-referrer">
  <title>Nouvelle adresse · Previo</title>
  <script>{script}</script>
  <link rel="icon" href="../favicon.ico" sizes="48x48">
  <link rel="icon" href="../favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="../apple-touch-icon.png">
</head>
<body><p>Cette page a changé d’adresse : <a href="{html.escape(vers)}">continuer</a>.</p></body>
</html>
''', encoding='utf-8')
# L'ancien service worker de /site/ se retire de lui-même.
(sortie / 'site/sw.js').write_text("addEventListener('install', () => skipWaiting());\naddEventListener('activate', (e) => e.waitUntil(registration.unregister()));\n", encoding='utf-8')

# 4. Contrôles sur le résultat.
class Liens(HTMLParser):
    def __init__(self): super().__init__(); self.trouves, self.base = [], ''
    def handle_starttag(self, nom, attributs):
        a = dict(attributs)
        if nom == 'base': self.base = a.get('href') or ''; return
        self.trouves += [v for k, v in a.items() if k in ('href', 'src', 'poster', 'action') and v]
noms = {p.relative_to(sortie).as_posix() for p in sortie.rglob('*') if p.is_file()}
for nom in sorted(noms):
    p = sortie / nom
    nous = nom.split('/')[0] not in {*EQUIPE, 'equipe'}
    if p.suffix not in ('.html', '.js', '.css'): continue
    t = p.read_text(encoding='utf-8', errors='replace')
    base, liens = '/' + nom, []
    if p.suffix == '.html':
        l = Liens(); l.feed(t); liens = l.trouves
        if l.base: base = urllib.parse.urljoin(base, l.base)
    if p.suffix == '.js': liens = re.findall(r'''(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]''', t) + re.findall(r'''['"`]([\w./-]+\.(?:html|css))(?=[#?'"`])''', t)
    if p.suffix == '.css': liens = re.findall(r'''url\(\s*['"]?([^'")]+)''', t)
    for lien in liens:
        if re.match(r'[a-z][a-z0-9+.-]*:|//|#|\?', lien, re.I) or '${' in lien: continue
        if nous and lien.startswith('/'): erreurs.append(f'/{nom} : « {lien} » part de la racine du domaine')
        cible = urllib.parse.unquote(urllib.parse.urlsplit(urllib.parse.urljoin(base, lien)).path).lstrip('/')
        if cible in noms or (cible == '' or cible.endswith('/')) and cible + 'index.html' in noms: continue
        (erreurs if nous else avis).append(f'/{nom} : « {lien} » introuvable')
interdits = [n for n in noms if re.match(r'(docs|data)/', n) or n.endswith(tuple(PRIVES)) and n.split('/')[0] not in EQUIPE]
erreurs += [f'/{n} : ne doit pas être publié' for n in interdits]

# 5. Une seule adresse de contact : config.js, les liens mailto: des pages et l'e-mail de paiement.
def lue(chemin, motif):
    m = re.search(motif, (depot / 'site' / chemin).read_text(encoding='utf-8'))
    return m[1] if m else ''
contact = lue('config.js', r"contact:\s*'([^']*)'")
ailleurs = [(f'site/{n}', m) for n in pages for m in re.findall(r'mailto:([^"?]*)', (depot / 'site' / n).read_text(encoding='utf-8'))]
ailleurs.append(('site/supabase/functions/_shared/paypal.ts', lue('supabase/functions/_shared/paypal.ts', r"CONTACT = '([^']*)'")))
if not contact: erreurs.append('site/config.js : contact absent')
erreurs += [f'{ou} : contact « {m} », « {contact} » dans config.js' for ou, m in ailleurs if m != contact]

for a in avis: print(('::warning::' if os.environ.get('GITHUB_ACTIONS') else 'À signaler à l’équipe : ') + a)
for e in erreurs: print(('::error::' if os.environ.get('GITHUB_ACTIONS') else 'ERREUR ') + e)
print(f'{len(noms)} fichiers, {len(pages)} pages du site, {len(avis)} avis, {len(erreurs)} erreurs.')
sys.exit(bool(erreurs))
