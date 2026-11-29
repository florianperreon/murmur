// Mise en forme simple d'un texte saisi : paragraphes, listes, gras, code, tableaux, liens https.
// Le texte n'est jamais lu comme du HTML : chaque morceau passe par textContent, et seule une adresse https
// devient un lien. Ce qui n'est pas reconnu reste tel quel, symboles compris.
// Les textes font 4000 caractères au plus (schema.sql).

const PUCE = /^([ \t]*)(?:[-*•]|(\d{1,3})([.)]))[ \t]+(\S.*)$/;
const PROFONDEUR = 4;  // listes l'une dans l'autre
const COLONNES = 20;   // au-delà, les barres ne font plus un tableau
const HOTE = /^https:\/\/[a-z0-9][a-z0-9.-]*(?::\d{1,5})?(?:[/?#]|$)/i; // sans identifiant ni caractère trompeur
const HORS_ADRESSE = /[\s<>[\]"`«»“”\\\p{Cc}\p{Cf}]/u;
const LETTRE = /[\p{L}\p{N}]/u;

// ---------- Dans une ligne ----------

function adresse(texte) {
  if (!HOTE.test(texte) || HORS_ADRESSE.test(texte)) return null;
  try { return new URL(texte).href; } catch { return null; }
}

// La ponctuation finale n'est pas de l'adresse, ni une parenthèse ouverte avant elle.
function adresseNue(s, debut) {
  let fin = debut;
  while (fin < s.length && !HORS_ADRESSE.test(s[fin]) && s[fin] !== '|') fin++;
  let ouvertes = 0;
  for (let i = debut; i < fin; i++) {
    if (s[i] === '(') ouvertes++;
    else if (s[i] === ')' && --ouvertes < 0) fin = i;
  }
  while (fin > debut && '.,;:!?…*_\'’}'.includes(s[fin - 1])) fin--;
  return s.slice(debut, fin);
}

// [texte](https://…) : les parenthèses de l'adresse vont par paires.
function lienNomme(s, debut) {
  const milieu = s.indexOf('](', debut + 1);
  if (milieu < 0) return null;
  const nom = s.slice(debut + 1, milieu);
  if (!nom.trim() || /[[\]\p{Cc}\p{Cf}]/u.test(nom)) return null;
  let ouvertes = 0;
  for (let i = milieu + 2; i < s.length && !HORS_ADRESSE.test(s[i]); i++) {
    if (s[i] === '(') ouvertes++;
    else if (s[i] === ')' && --ouvertes < 0) {
      const url = s.slice(milieu + 2, i);
      const href = adresse(url);
      // Un nom qui ressemble à une autre adresse tromperait : le texte reste brut.
      const trompeur = /:\/\/|^\s*[\w-]+(\.[\w-]+)+([/?#:]\S*)?\s*$/.test(nom) && nom.trim() !== url;
      return href && !trompeur ? { nom, href, fin: i + 1 } : null;
    }
  }
  return null;
}

function analyserLigne(s, dans = {}) {
  const sortie = [];
  let brut = '';
  const poser = (n) => {
    if (brut) sortie.push({ t: 'texte', texte: brut });
    brut = '';
    if (n) sortie.push(n);
  };
  for (let i = 0; i < s.length;) {
    if (s[i] === '`') {
      let n = 1;
      while (s[i + n] === '`') n++;
      const marque = s.slice(i, i + n);
      let j = s.indexOf(marque, i + n);
      while (j >= 0 && (s[j - 1] === '`' || s[j + n] === '`')) j = s.indexOf(marque, j + n);
      const texte = j < 0 ? '' : s.slice(i + n, j).trim();
      if (texte) poser({ t: 'code', texte }); else brut += marque;
      i = texte ? j + n : i + n;
      continue;
    }
    if (!dans.gras && s.startsWith('**', i)) {
      let j = s[i + 2] === undefined || /[\s*]/.test(s[i + 2]) ? -1 : s.indexOf('**', i + 3);
      while (j >= 0 && /\s/.test(s[j - 1])) j = s.indexOf('**', j + 1);
      if (j >= 0) {
        poser({ t: 'gras', enfants: analyserLigne(s.slice(i + 2, j), { ...dans, gras: true }) });
        i = j + 2;
      } else brut += s[i++];
      continue;
    }
    if (!dans.lien && s[i] === '[') {
      const l = lienNomme(s, i);
      if (l) {
        poser({ t: 'lien', href: l.href, enfants: analyserLigne(l.nom, { ...dans, lien: true }) });
        i = l.fin;
        continue;
      }
    }
    if (!dans.lien && (s[i] === 'h' || s[i] === 'H') && /^https:\/\//i.test(s.slice(i, i + 8)) && !(i && LETTRE.test(s[i - 1]))) {
      const url = adresseNue(s, i);
      const href = adresse(url);
      if (href) {
        poser({ t: 'lien', href, enfants: [{ t: 'texte', texte: url }] });
        i += url.length;
        continue;
      }
    }
    brut += s[i++];
  }
  poser();
  return sortie;
}
const analyserLignes = (lignes) => lignes.flatMap((l, i) => [...(i ? [{ t: 'texte', texte: '\n' }] : []), ...analyserLigne(l)]);

// ---------- Blocs ----------

// | a | b | : une ligne de tableau rend ses cases, `\|` est une barre écrite.
function cases(ligne) {
  const s = ligne.trim();
  if (s.length < 3 || s[0] !== '|' || !s.endsWith('|') || s.endsWith('\\|')) return null;
  const c = s.slice(1, -1).split(/(?<!\\)\|/).map((x) => x.replaceAll('\\|', '|').trim());
  return c.length > COLONNES || c.every((x) => !x) ? null : c;
}
const separation = (c) => c.every((x) => /^:?-+:?$/.test(x));

function lireTableau(lignes, i) {
  if (separation(cases(lignes[i]))) return null;
  const rangs = [];
  for (let c; i + rangs.length < lignes.length && (c = cases(lignes[i + rangs.length])); ) rangs.push(c);
  const corps = rangs.filter((c, n) => n !== 1 || !separation(c));
  if (corps.length < 2) return null;
  const largeur = Math.max(...corps.map((c) => c.length));
  const [tete, ...reste] = corps.map((c) => c.map((x) => analyserLigne(x)));
  return { bloc: { t: 'tableau', largeur, tete, reste }, suite: i + rangs.length };
}

function lirePuce(ligne) {
  const m = PUCE.exec(ligne);
  if (!m) return null;
  return { retrait: m[1].replaceAll('\t', '    ').length, genre: m[2] ? `n${m[3]}` : 'p', valeur: m[2] ? Number(m[2]) : null, texte: m[4] };
}

function lireListe(lignes, i) {
  const racine = { t: 'liste', genre: lirePuce(lignes[i]).genre, elements: [] };
  const pile = [{ retrait: lirePuce(lignes[i]).retrait, liste: racine, parent: null }];
  let vide = false;
  for (; i < lignes.length; i++) {
    const p = lirePuce(lignes[i]);
    if (!lignes[i].trim()) { vide = true; continue; }
    if (!p) {
      // Suite de l'élément : en retrait, sans ligne vide avant elle.
      if (vide || !/^(?: {2}|\t)/.test(lignes[i])) break;
      pile.at(-1).liste.elements.at(-1).lignes.push(lignes[i].trim());
      continue;
    }
    while (pile.length > 1 && p.retrait < pile.at(-1).retrait) pile.pop();
    let haut = pile.at(-1);
    if (p.retrait >= haut.retrait + 2 && pile.length < PROFONDEUR) {
      const parent = haut.liste.elements.at(-1);
      haut = { retrait: p.retrait, liste: { t: 'liste', genre: p.genre, elements: [] }, parent };
      parent.sous.push(haut.liste);
      pile.push(haut);
    } else if (p.genre !== haut.liste.genre) {
      if (pile.length === 1) break;
      haut.liste = { t: 'liste', genre: p.genre, elements: [] };
      haut.parent.sous.push(haut.liste);
    }
    haut.liste.elements.push({ valeur: p.valeur, lignes: [p.texte], sous: [] });
    vide = false;
  }
  return { bloc: racine, suite: i };
}

// Le texte découpé en blocs, sans rien afficher.
export function analyser(texte) {
  const lignes = String(texte ?? '').replace(/\r\n?/g, '\n').split('\n');
  const blocs = [];
  let para = [];
  const finir = () => {
    if (para.length) blocs.push({ t: 'para', enfants: analyserLignes(para) });
    para = [];
  };
  for (let i = 0; i < lignes.length;) {
    if (!lignes[i].trim()) { finir(); i++; continue; }
    const lu = lirePuce(lignes[i]) ? lireListe(lignes, i) : cases(lignes[i]) && lireTableau(lignes, i);
    if (!lu) { para.push(lignes[i++]); continue; }
    finir();
    blocs.push(lu.bloc);
    i = lu.suite;
  }
  finir();
  return blocs;
}

// ---------- Affichage ----------

const el = (nom, ...enfants) => {
  const n = document.createElement(nom);
  n.append(...enfants);
  return n;
};
const dessinerLigne = (noeuds) => noeuds.map((n) => {
  if (n.t === 'texte') return document.createTextNode(n.texte);
  if (n.t === 'code') return el('code', n.texte);
  if (n.t === 'gras') return el('strong', ...dessinerLigne(n.enfants));
  const a = Object.assign(el('a', ...dessinerLigne(n.enfants)), { href: n.href, target: '_blank', rel: 'noopener noreferrer' });
  if (a.textContent !== n.href) a.title = n.href; // où mène le lien
  return a;
});

function dessinerListe({ genre, elements }) {
  const liste = el(genre === 'p' ? 'ul' : 'ol');
  if (genre === 'n)') liste.className = 'parenthese';
  let attendue = 1;
  for (const e of elements) {
    const li = el('li', ...dessinerLigne(analyserLignes(e.lignes)), ...e.sous.map(dessinerListe));
    if (e.valeur !== null && e.valeur !== attendue) li.value = e.valeur; // le numéro écrit est celui affiché
    attendue = (e.valeur ?? 0) + 1;
    liste.append(li);
  }
  return liste;
}

function dessinerTableau({ largeur, tete, reste }) {
  const rang = (c, nom) => {
    const tr = el('tr', ...c.map((x) => el(x.length ? nom : 'td', ...dessinerLigne(x))));
    for (const th of tr.querySelectorAll('th')) th.scope = 'col';
    if (c.length < largeur) tr.append(Object.assign(el('td'), { colSpan: largeur - c.length }));
    return tr;
  };
  const cadre = el('div', el('table', el('thead', rang(tete, 'th')), el('tbody', ...reste.map((c) => rang(c, 'td')))));
  cadre.className = 'forme-tableau'; // défile seul s'il est large, au clavier aussi
  cadre.tabIndex = 0;
  cadre.setAttribute('role', 'group');
  cadre.setAttribute('aria-label', 'Tableau');
  return cadre;
}

const DESSINS = { para: (b) => el('p', ...dessinerLigne(b.enfants)), liste: dessinerListe, tableau: dessinerTableau };
// Les éléments à poser dans un conteneur de classe `forme`.
export const mettreEnForme = (texte) => analyser(texte).map((b) => DESSINS[b.t](b));

// ---------- Extrait ----------

const plat = (noeuds) => noeuds.map((n) => n.texte ?? plat(n.enfants)).join('');
const platListe = ({ genre, elements }) => elements.map((e) => [`${e.valeur === null ? '' : `${e.valeur}${genre[1]} `}${plat(analyserLignes(e.lignes))}`, ...e.sous.map(platListe)].join(' · ')).join(' · ');
// Le texte seul, sans symboles : pour un extrait.
export const enResume = (texte) => analyser(texte).map((b) => (b.t === 'para' ? plat(b.enfants) : b.t === 'liste' ? platListe(b)
  : [b.tete, ...b.reste].map((c) => c.map(plat).filter(Boolean).join(' · ')).join('\n'))).join('\n');
