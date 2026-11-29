// Charte et composants. Page réservée aux admins (is_admin, voir DROITS.md) : l'affichage seulement, le code
// d'un dépôt public se lit sans compte. Rien de sensible ici. Rien d'autre que is_admin() n'est demandé à la base.
import { compter } from './db.js';
import { monter } from './compte-formulaire.js';
import { deconnecter, pret, supabase, surChangement, utilisateur } from './session.js';

const FEUILLES = ['style', 'accueil', 'contexte', 'rapport', 'rapport-visite', 'rapport-autour', 'documents', 'guichet', 'avis', 'compte', 'expert', 'roadmap', 'legal', 'mesure']; // une nouvelle feuille s'ajoute ici
const USAGES = {
  '--encre': 'Texte, titres, traits forts, fond du choix actif.',
  '--doux': 'Texte secondaire : notes, aides, liens discrets.',
  '--fond': 'Fond de page.',
  '--creux': 'Colonne, ligne survolée.',
  '--carte': 'Fond des fiches, des champs et des fenêtres.',
  '--trait': 'Filets et séparations. Décoratif : ne porte jamais seul une information.',
  '--contour': 'Contour de champ, de choix, de zone de dépôt : 3 au moins avec son fond.',
  '--accent': 'Bouton principal et filets décoratifs. Trop clair pour du texte, un tracé ou un contour : --trace, --focus.',
  '--accent-survol': 'Bouton principal survolé.', '--sur-accent': 'Texte sur --accent.',
  '--lien': 'Liens et boutons-liens, soulignés.', '--trace': 'Barres, progression, coches, tracés de carte.', '--focus': 'Contour de focus au clavier.',
  '--ok-aplat': 'Pastille et étiquette « sans vigilance ».', '--attention-aplat': 'Pastille, étiquette, filet « vigilance ».', '--document-aplat': 'Pastille et étiquette « document à demander », réponse à lire (roadmap).',
  '--urgent-aplat': 'Pastille, étiquette, bouton de suppression.', '--indispo-aplat': 'Pastille « donnée indisponible ».',
  '--sur-aplat': 'Texte sur un aplat clair.', '--sur-urgent': 'Texte sur --urgent-aplat.', '--urgent-survol': 'Suppression survolée, texte sur --urgent-pale.',
  '--teinte': 'Encadré d’information.', '--attention-pale': 'Encadré d’attention.', '--avertissement': 'Bandeau, exemple fictif, conflit, point à compléter, carte à la réponse pas encore lue.', '--urgent-pale': 'Carte bloquée par une question.',
  '--extrait': 'Citation d’un document.', '--extrait-trait': 'Contour d’une citation.', '--bien': 'Le bien, sur la carte, cerné d’encre.',
  '--voile': 'Derrière une fenêtre.',
  '--ok': 'Niveau « rien d’urgent ».',
  '--attention': 'Niveau « expert recommandé », fait à vérifier.',
  '--urgent': 'Niveau « expert urgent », erreurs, suppressions.',
};
const FONDS = ['--fond', '--carte', '--creux'];
const DELAI = 15000;

const $ = (s) => document.querySelector(s);
const el = (nom, texte, classe = '') => Object.assign(document.createElement(nom), { textContent: texte ?? '', className: classe });
let moi = null;        // compte affiché
let formulaire = null; // formulaire de compte monté
let tour = 0;          // annule ce qui vient d'un compte ou d'un affichage dépassé

// ---------- Accès ----------

async function estAdmin() {
  if (!pret) return true; // mode démo : compte fictif
  const sb = await supabase();
  const { data, error, status } = await sb.rpc('is_admin').abortSignal(AbortSignal.timeout(DELAI));
  if (!error) return data === true;
  // 401 : jeton refusé, ou session perdue et appel parti en anonyme.
  if (status === 401) {
    await sb.auth.signOut({ scope: 'local' });
    throw Object.assign(new Error('Votre session a expiré. Reconnectez-vous.'), { code: 'session' });
  }
  if (!status) throw new Error('La connexion a échoué. Vérifiez votre réseau, puis réessayez.');
  console.error(error);
  throw new Error('Le service ne répond pas comme prévu. Réessayez plus tard.');
}

function montrer(vue) {
  for (const s of document.querySelectorAll('[data-vue]')) s.hidden = s.dataset.vue !== vue;
  $('#sortir').hidden = vue === 'connexion' || vue === 'attente' || !moi;
  if (vue !== 'attente') $(`[data-vue=${vue}] h1`).focus();
}

function vider() {
  tour++;
  moi = null;
  aRemesurer = [];
  $('#email').textContent = '';
  $('#charte').replaceChildren();
}

function demanderConnexion(raison = '') {
  vider();
  $('#raison').textContent = raison;
  montrer('connexion');
  formulaire ??= monter($('#formulaire-compte'), {
    surConnecte(u, { nouveau }) {
      formulaire = null;
      if (nouveau) compter('compte_cree');
      ouvrir(u);
    },
  });
}

function ouvrir(u) {
  if (moi?.id === u.id) return;
  vider();
  formulaire?.demonter();
  formulaire = null;
  moi = u;
  entrer();
}

async function entrer() {
  const n = ++tour;
  montrer('attente');
  try {
    const admin = await estAdmin();
    if (n !== tour) return;
    if (!admin) return montrer('refus');
    const textes = await lireFeuilles();
    if (n !== tour) return;
    $('#email').textContent = moi.email;
    montrer('charte');
    dessiner(textes);
  } catch (e) {
    if (n !== tour && !(e.code === 'session' && !moi)) return;
    if (e.code === 'session') return demanderConnexion(e.message);
    $('#panne').textContent = e.message;
    montrer('panne');
  }
}

async function demarrer() {
  montrer('attente');
  try {
    const u = await utilisateur();
    if (moi || formulaire) return; // l'état a changé entre-temps
    if (u) ouvrir(u); else demanderConnexion();
  } catch (e) {
    $('#panne').textContent = e.message;
    montrer('panne');
  }
}

// ---------- Feuilles de style ----------

async function lireFeuilles() {
  try {
    const textes = await Promise.all(FEUILLES.map(async (nom) => {
      const r = await fetch(`${nom}.css`, { cache: 'no-cache', signal: AbortSignal.timeout(DELAI) });
      if (!r.ok) throw new Error(`${nom}.css : ${r.status}`);
      return (await r.text()).replace(/\/\*[\s\S]*?\*\//g, '');
    }));
    return new Map(FEUILLES.map((nom, i) => [nom, textes[i]]));
  } catch (e) {
    console.error(e);
    throw new Error('Les feuilles de style du site n’ont pas pu être lues. Vérifiez votre réseau, puis réessayez.');
  }
}

const feuille = (texte) => { const f = new CSSStyleSheet(); f.replaceSync(texte); return f; };
// Les états se figent avec data-force, sans recopier une seule règle et à spécificité égale.
// Dans un exemple, :root et body sont l'hôte : chaque exemple a ainsi la palette et la police de sa page.
const adapter = (texte) => texte.replace(/:(hover|focus-visible|focus-within)\b/g, ':is(:$1, [data-force~="$1"])')
  .replace(/(^|[\s{},]):root(?=\s*[{,])/g, '$1:host').replace(/(^|[\s{},])body(?=\s*[{,])/g, '$1:host');
const HOTE = feuille(`:host { display: block; contain: layout paint; padding: 20px; }
  .ds-ouvrir { margin-bottom: 8px; }
  #annonces { max-width: calc(100% - 24px) !important; } /* dans l'exemple, sa largeur n'est plus celle de la fenêtre */`);

const blocs = (texte) => [...texte.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selecteur, corps]) => ({ selecteur: selecteur.trim(), corps }));

// Valeurs d'une propriété, de la plus fréquente à la moins fréquente : { valeur, n, ou }.
function inventaire(textes, motif) {
  const trouves = new Map();
  for (const [nom, texte] of textes) {
    for (const { selecteur, corps } of blocs(texte)) {
      if (selecteur === ':root') continue;
      for (const m of corps.matchAll(motif)) {
        const valeur = (m[1] ?? m[0]).trim();
        const t = trouves.get(valeur) ?? { valeur, n: 0, ou: new Set() };
        t.n++;
        t.ou.add(`${nom}.css`);
        trouves.set(valeur, t);
      }
    }
  }
  return [...trouves.values()].sort((a, b) => b.n - a.n);
}

// ---------- Couleurs et contraste ----------

const virgule = (x, n = 2) => x.toLocaleString('fr-FR', { maximumFractionDigits: n });
const tronquer = (x) => Math.floor(x * 100) / 100; // 4,496 ne s'affiche pas 4,5

function rgba(texte) {
  const m = texte.match(/^rgba?\(([^)]+)\)$/);
  if (!m) return null;
  const [r, v, b, a = 1] = m[1].split(/[\s,/]+/).map(Number);
  return [r, v, b, a];
}
const poser = ([r, v, b, a], fond) => [r, v, b].map((x, i) => x * a + fond[i] * (1 - a));
const hexa = (c) => `#${c.slice(0, 3).map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`;
function luminance(c) {
  const [r, v, b] = c.slice(0, 3).map((x) => ((x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * v + 0.0722 * b;
}
function contraste(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

const parent = (e) => e.assignedSlot ?? e.parentElement ?? (e.getRootNode() instanceof ShadowRoot ? e.getRootNode().host : null);
// Le fond réellement derrière un élément, bandes ::before comprises (accueil).
function fond(e) {
  const couches = [];
  for (let x = e; x; x = parent(x)) {
    const avant = getComputedStyle(x, '::before');
    const bande = avant.content !== 'none' && avant.position === 'absolute' && Number(avant.zIndex) < 0 ? [rgba(avant.backgroundColor)] : [];
    for (const c of [...bande, rgba(getComputedStyle(x).backgroundColor)]) if (c?.[3]) couches.push(c);
    if (couches.at(-1)?.[3] === 1) break;
  }
  return couches.reduceRight((dessous, c) => poser(c, dessous), [255, 255, 255]);
}
function opacite(e) {
  let o = 1;
  for (let x = e; x; x = parent(x)) o *= Number(getComputedStyle(x).opacity);
  return o;
}

// Textes, contours de champ et contours de focus d'un exemple, un couple de couleurs une fois chacun.
function mesurer(racine) {
  const releves = new Map();
  const noter = (quoi, e, couleur, derriere, seuil) => {
    if (!couleur?.[3]) return;
    const devant = poser([couleur[0], couleur[1], couleur[2], couleur[3] * opacite(e)], derriere);
    const releve = { quoi, devant: hexa(devant), derriere: hexa(derriere), ratio: contraste(devant, derriere), seuil, inactif: Boolean(e.closest(':disabled')) };
    const cle = [quoi, releve.devant, releve.derriere, seuil, releve.inactif].join();
    if (!releves.has(cle)) releves.set(cle, releve);
  };
  for (const e of racine.querySelectorAll('*')) {
    if (e.closest('svg, .ds-ouvrir') || !e.checkVisibility() || e.tagName === 'OPTION') continue;
    const s = getComputedStyle(e);
    const champ = e.matches('input:not([type=radio], [type=checkbox], [type=file]), select, textarea');
    const ecrit = [...e.childNodes].some((x) => x.nodeType === 3 && x.data.trim()) || (champ && e.value);
    const grand = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && Number(s.fontWeight) >= 700);
    if (ecrit) noter('Texte', e, rgba(s.color), fond(e), grand ? 3 : 4.5);
    if (champ && e.placeholder && !e.value) noter('Texte indicatif', e, rgba(getComputedStyle(e, '::placeholder').color), fond(e), 4.5);
    if (champ && parseFloat(s.borderTopWidth)) noter('Contour de champ', e, rgba(s.borderTopColor), fond(parent(e)), 3);
    if (e.dataset.force === 'focus-visible') noter('Contour de focus', e, rgba(s.outlineColor), fond(parent(e)), 3);
  }
  return [...releves.values()].sort((a, b) => a.ratio - b.ratio);
}

const insuffisant = (r) => r.ratio < r.seuil && !r.inactif;
const lire = (r) => `${r.quoi} ${r.devant} sur ${r.derriere} : ${virgule(tronquer(r.ratio))}${r.inactif ? ' (inactif, sans seuil)' : insuffisant(r) ? `, il faut ${virgule(r.seuil)}` : ''}`;

// ---------- Exemples ----------

// Le HTML de la variante, sans ce qui ne sert qu'à cette page.
function code(modele) {
  const copie = modele.content.cloneNode(true);
  for (const e of copie.querySelectorAll('[data-force]')) e.removeAttribute('data-force');
  const boite = el('div');
  boite.append(copie);
  return boite.innerHTML.trim().replace(/ (data-[\w-]+|alt|autofocus|checked|disabled|hidden|novalidate|open|popover|readonly|required|selected)=""/g, (t, nom) => (nom === 'alt' ? t : ` ${nom}`));
}

async function copier(texte, bouton, pre) {
  try {
    await navigator.clipboard.writeText(texte);
    bouton.textContent = 'Code copié';
  } catch {
    const details = pre.closest('details');
    if (details) details.open = true;
    getSelection().selectAllChildren(pre);
    bouton.textContent = 'Sélectionné, copiez-le';
  }
  setTimeout(() => { bouton.textContent = 'Copier le code'; }, 2500);
}

// Rien ne part et rien ne navigue depuis un exemple ; les fenêtres s'ouvrent et se ferment vraiment.
function neutraliser(racine, modele) {
  racine.addEventListener('click', (e) => {
    if (e.target.closest('a, [type=file]') || e.target.querySelector?.('[type=file]')) e.preventDefault();
    const bouton = e.target.closest('button');
    const boite = bouton?.closest('dialog');
    if (boite && boite.querySelector('form')?.method !== 'dialog') boite.close();
  });
  racine.addEventListener('submit', (e) => {
    if (e.target.method === 'dialog') return;
    e.preventDefault();
    e.target.closest('dialog')?.close();
  });
  const boite = racine.querySelector('dialog, [popover]');
  if (!boite) return;
  const ouvrir = Object.assign(el('button', boite.matches('dialog') ? 'Ouvrir la fenêtre' : 'Ouvrir le menu', 'bouton petit ds-ouvrir'), { type: 'button' });
  ouvrir.setAttribute('aria-label', `${ouvrir.textContent} : ${modele.dataset.nom}`);
  boite.before(ouvrir);
  if (boite.matches('dialog')) return ouvrir.addEventListener('click', () => boite.showModal());
  ouvrir.popoverTargetElement = boite;
  boite.addEventListener('toggle', (e) => {
    if (e.newState !== 'open') {
      // Fermé par Échap : sans cela, le focus se perd avec le bouton du menu.
      if (document.activeElement === document.body || boite.contains(racine.activeElement)) ouvrir.focus();
      return;
    }
    const b = ouvrir.getBoundingClientRect();
    Object.assign(boite.style, { left: `${Math.max(8, Math.min(b.left, innerWidth - boite.offsetWidth - 8))}px`, top: `${Math.max(8, Math.min(b.bottom + 4, innerHeight - boite.offsetHeight - 8))}px` });
    boite.querySelector('button:enabled').focus();
  });
  boite.addEventListener('click', (e) => { if (e.target.closest('button')) boite.hidePopover(); });
}

let aRemesurer = []; // tailles qui dépendent de la largeur de la fenêtre

function variante(modele, feuilles, composant, releves) {
  const { nom, css, corps, haut } = modele.dataset;
  const figure = el('figure', '', `ds-variante${'large' in modele.dataset ? ' ds-large' : ''}`);
  const titre = el('figcaption');
  titre.append(el('span', nom));
  const hote = el('div', '', 'ds-exemple');
  if ('bord' in modele.dataset) hote.style.padding = '0 0 8px';
  if (haut) hote.style.minHeight = `${haut}px`;
  const racine = hote.attachShadow({ mode: 'open' });
  racine.adoptedStyleSheets = [HOTE, feuilles.get('style'), ...(css ? css.split(' ').map((f) => feuilles.get(f)) : [])];
  const enveloppe = el('div', '', corps ?? '');
  enveloppe.append(modele.content.cloneNode(true));
  racine.append(enveloppe);
  neutraliser(racine, modele);
  figure.append(titre, hote);
  figure.setAttribute('aria-label', `${composant} : ${nom}`);
  modele.replaceWith(figure);

  if ('typo' in modele.dataset) {
    const ligne = el('p', '', 'note');
    const calculer = () => {
      const s = getComputedStyle(enveloppe.querySelector('h1, h2, h3, p, a'));
      const taille = parseFloat(s.fontSize);
      const lettres = parseFloat(s.letterSpacing) || 0;
      ligne.textContent = `${virgule(taille, 1)} px, graisse ${s.fontWeight}, interligne ${virgule(parseFloat(s.lineHeight) / taille)}${lettres ? `, lettres ${virgule(lettres / taille, 3)} em` : ''}`;
    };
    calculer();
    aRemesurer.push(calculer);
    figure.append(ligne);
  }

  const mesures = mesurer(racine);
  for (const r of mesures.filter(insuffisant)) {
    releves.push({ ...r, nom: `${composant} : ${nom}` });
    figure.append(el('p', lire(r), 'urgent'));
  }
  const details = el('details');
  const fige = modele.content.querySelector('[data-force]');
  details.append(el('summary', fige ? 'Contraste' : 'Code et contraste'));
  details.firstChild.setAttribute('aria-label', `${details.firstChild.textContent} : ${composant}, ${nom}`);
  if (!fige) {
    const texte = code(modele);
    const pre = el('pre', texte);
    pre.tabIndex = 0;
    pre.setAttribute('role', 'region');
    pre.setAttribute('aria-label', `Code : ${nom}`);
    const bouton = Object.assign(el('button', 'Copier le code', 'discret'), { type: 'button' });
    bouton.addEventListener('click', async () => {
      await copier(texte, bouton, pre);
      $('#ds-copie').textContent = `${bouton.textContent} : ${nom}`;
    });
    titre.append(bouton);
    details.append(pre);
  }
  if (corps || css) details.append(el('p', [`Feuilles : style.css${css ? `, ${css.split(' ').map((f) => `${f}.css`).join(', ')}` : ''}`, corps && `classes du body : ${corps}`].filter(Boolean).join(' ; '), 'note'));
  const liste = el('ul');
  liste.append(...mesures.map((r) => el('li', lire(r), insuffisant(r) ? 'urgent' : '')));
  if (mesures.length) details.append(liste);
  if (details.childElementCount > 1) figure.append(details);
}

// ---------- Tableaux ----------

function tableau(entetes, lignes, vide) {
  if (!lignes.length) return el('p', vide);
  const t = el('table');
  const tete = el('tr');
  tete.append(...entetes.map((x) => Object.assign(el('th', x), { scope: 'col' })));
  t.createTHead().append(tete);
  t.createTBody().append(...lignes.map((cases) => {
    const tr = el('tr');
    tr.append(...cases.map((c) => { const td = el('td'); td.append(...(Array.isArray(c) ? c : [c])); return td; }));
    return tr;
  }));
  return t;
}
const pastille = (couleur) => { const p = el('span', '', 'ds-pastille'); p.style.background = couleur; return p; };

// Toute notation (#fff, mot-clé, variable) ramenée à une couleur calculée.
function calculer(couleur) {
  const e = el('i');
  e.style.color = couleur;
  $('#charte').append(e);
  const c = rgba(getComputedStyle(e).color);
  e.remove();
  return c;
}

// Les jetons de style.css, tels que les voit la page (thème Papier) ou l'en-tête (classe « haut », thème Nuit).
function palette(textes, feuilles, noms, classe = '') {
  const sonde = el('div');
  const racine = sonde.attachShadow({ mode: 'open' });
  racine.adoptedStyleSheets = [HOTE, ...noms.map((n) => feuilles.get(n))];
  const dedans = el('div', '', classe);
  racine.append(dedans);
  $('#charte').append(sonde);
  const valeurs = getComputedStyle(dedans);
  const variables = [...new Set(noms.flatMap((n) => blocs(textes.get(n)).filter((b) => b.selecteur === ':root').flatMap((b) => [...b.corps.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]))))];
  const jetons = variables.filter((n) => n !== '--logo');
  const lues = new Map(jetons.map((n) => [n, valeurs.getPropertyValue(n).trim()]));
  sonde.remove();
  const estPolice = (v) => !CSS.supports('color', v) && CSS.supports('font-family', v) && v.includes(',');
  return { couleurs: new Map([...lues].filter(([, v]) => CSS.supports('color', v))), polices: [...lues].filter(([, v]) => estPolice(v)), formes: [...lues].filter(([, v]) => v && !CSS.supports('color', v) && !estPolice(v)) };
}

function dessinerCouleurs(textes, feuilles) {
  const papier = palette(textes, feuilles, ['style']);
  const nuit = palette(textes, feuilles, ['style'], 'haut');
  // En thème Nuit, seules les variables redéfinies sont montrées.
  for (const [nom, v] of [...nuit.couleurs]) if (papier.couleurs.get(nom) === v && !FONDS.includes(nom)) nuit.couleurs.delete(nom);
  const palettes = [['Thème Papier', papier], ['Thème Nuit (en-tête, haut de l’accueil, pied)', { ...nuit, polices: [] }]];
  for (const [titre, { couleurs, polices }] of palettes) {
    const ul = el('ul', '', 'ds-couleurs');
    ul.append(...[...couleurs].map(([nom, valeur]) => {
      const li = el('li');
      const aplat = el('div', '', 'ds-aplat');
      aplat.style.background = valeur;
      const texte = el('div');
      const h4 = el('h4');
      h4.append(el('code', nom));
      const ratios = FONDS.filter((f) => f !== nom).map((f) => `${f.slice(2)} ${virgule(tronquer(contraste(calculer(valeur), calculer(couleurs.get(f)))))}`);
      texte.append(h4, el('p', valeur), el('p', USAGES[nom] ?? 'Usage à écrire.'), el('p', `Contraste avec ${ratios.join(', ')}.`, 'note'));
      li.append(aplat, texte);
      return li;
    }));
    $('#ds-variables').append(el('h3', titre), ul);
    $('#ds-police').append(...polices.flatMap(([nom, v], i) => [...(i ? [' ; '] : []), el('code', `${nom} : ${v}`)]));
  }
  $('#ds-formes').append(tableau(['Jeton', 'Valeur'], papier.formes.map(([nom, v]) => [[el('code', nom)], [el('code', v)]]), 'Aucun.'));
  const dures = inventaire(textes, /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi);
  $('#ds-dures').append(tableau(['Couleur', 'Écrite', 'Feuilles'], dures.map((d) => [[pastille(d.valeur), el('code', d.valeur)], `${d.n} fois`, [...d.ou].join(', ')]), 'Aucune.'));
  const copies = dures.flatMap((d) => {
    const c = calculer(d.valeur);
    const jumelles = palettes.flatMap(([titre, p]) => [...p.couleurs].filter(([, v]) => hexa(calculer(v)) === hexa(c)).map(([nom]) => `${nom} (${titre.toLowerCase()})`));
    return jumelles.length ? [[[pastille(d.valeur), el('code', d.valeur)], `${jumelles.join(' ; ')}${c[3] < 1 ? ', avec transparence' : ''}`, `${d.n} fois`, [...d.ou].join(', ')]] : [];
  });
  $('#ds-copies').append(tableau(['Écrite', 'Variable de même valeur', 'Nombre', 'Feuilles'], copies, 'Aucune.'));
}

function dessinerMesures(textes) {
  const groupes = [
    ['Rayons', /border-radius:\s*([^;]+)/g], ['Espaces entre éléments', /(?:^|[\s;])gap:\s*([^;]+)/g],
    ['Marges intérieures', /padding:\s*([^;]+)/g], ['Tailles de texte', /font-size:\s*([^;]+)/g],
    ['Épaisseurs de trait', /border(?:-(?:top|right|bottom|left|block|inline))?:\s*([\d.]+px)/g],
  ];
  const listes = groupes.map(([nom, motif]) => [nom, inventaire(textes, motif)]);
  const bascules = new Map();
  for (const [nom, texte] of textes) for (const [, px] of texte.matchAll(/@media[^{]*\((?:max|min)-width:\s*([^)]+)\)/g)) bascules.set(px, [...bascules.get(px) ?? [], `${nom}.css`]);
  listes.push(['Points de bascule', [...bascules].map(([valeur, ou]) => ({ valeur, n: ou.length })).sort((a, b) => b.n - a.n)]);
  $('#ds-mesures').append(...listes.map(([nom, trouves]) => {
    const bloc = el('div');
    const ul = el('ul');
    ul.append(...trouves.slice(0, 10).map((t) => { const li = el('li'); li.append(el('code', t.valeur), ` ${t.n} fois`); return li; }));
    bloc.append(el('h3', nom), ul);
    if (trouves.length > 10) bloc.append(el('p', `et ${trouves.length - 10} autres valeurs.`, 'note'));
    return bloc;
  }));
}

function dessinerIncoherences(textes, releves) {
  const parCouple = new Map();
  for (const r of releves) {
    const cle = [r.quoi, r.devant, r.derriere, r.seuil].join();
    parCouple.set(cle, { ...r, ou: [...parCouple.get(cle)?.ou ?? [], r.nom] });
  }
  $('#ds-contrastes').append(tableau(['Quoi', 'Couleurs', 'Contraste', 'Il faut', 'Où'], [...parCouple.values()].sort((a, b) => a.ratio - b.ratio)
    .map((r) => [r.quoi, [pastille(r.devant), `${r.devant} sur `, pastille(r.derriere), r.derriere], virgule(tronquer(r.ratio)), virgule(r.seuil), r.ou.join(' ; ')]), 'Aucun dans les exemples de cette page.'));
  const selecteurs = new Map();
  for (const [nom, texte] of textes) {
    for (const regle of feuille(texte).cssRules) {
      if (!(regle instanceof CSSStyleRule)) continue; // l'impression et les bascules redéfinissent exprès
      for (const s of regle.selectorText.split(/,(?![^()]*\))/)) selecteurs.set(s.trim(), (selecteurs.get(s.trim()) ?? new Set()).add(`${nom}.css`));
    }
  }
  $('#ds-doublons').append(tableau(['Sélecteur', 'Feuilles'], [...selecteurs].filter(([, f]) => f.size > 1).map(([s, f]) => [el('code', s), [...f].join(', ')]), 'Aucun.'));
}

function dessiner(textes) {
  $('#charte').replaceChildren($('#modele-charte').content.cloneNode(true));
  const annonce = el('p', '', 'note');
  annonce.id = 'ds-copie';
  annonce.setAttribute('role', 'status');
  $('#charte').append(annonce);
  $('#charte .ds-sommaire ul').append(...[...document.querySelectorAll('.ds-corps > section')].map((s) => {
    const li = el('li');
    li.append(Object.assign(el('a', s.querySelector('h2').textContent), { href: `#${s.id}` }));
    s.querySelector('h2').tabIndex = -1;
    return li;
  }));
  const feuilles = new Map([...textes].map(([nom, texte]) => [nom, feuille(adapter(texte))]));
  const releves = [];
  for (const modele of document.querySelectorAll('#charte template')) variante(modele, feuilles, modele.closest('section').querySelector('h2').textContent, releves);
  dessinerCouleurs(textes, feuilles);
  dessinerMesures(textes);
  dessinerIncoherences(textes, releves);
  const largeur = () => { if ($('#ds-largeur')) $('#ds-largeur').textContent = `${innerWidth} px`; };
  largeur();
  aRemesurer.push(largeur);
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

// ---------- Gestes de la page ----------

$('#sortir').addEventListener('click', () => {
  deconnecter().catch((e) => console.error(e)); // efface la session d'ici sans attendre le réseau
  demanderConnexion();
});
for (const b of document.querySelectorAll('[data-reessayer]')) b.addEventListener('click', () => (moi ? entrer() : demarrer()));
addEventListener('resize', () => { for (const f of aRemesurer) f(); });
surChangement((u) => { if (u) ouvrir(u); else if (moi) demanderConnexion('Vous êtes déconnecté.'); });

if (!pret) $('#demo').hidden = false;
demarrer();
