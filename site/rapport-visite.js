// La liste à cocher pendant la visite, tirée des chapitres et, s'il y en a, des documents lus.
// Aucun appel : une fois la page chargée, elle marche sans réseau. Les coches restent dans ce navigateur.
import { surDossier } from './rapport-dossier.js';
import { NIVEAUX } from './rapport-chapitres.js';
import { creer } from './rapport-affichage.js';

const SIGNES = 3, QUESTIONS = 2; // par chapitre à problème et par document
const $ = (id) => document.getElementById(id);

let bien = null;      // { cle, libelle, chapitres }
let documents = [];   // { titre, regarder, demander }
let coches = new Set();
let passagers = new Set(); // coches venues des documents : jamais enregistrées
let entrees = [];     // { id, texte, groupe, sorte, passager, case }

// Empreinte courte (cyrb53) : le stockage ne contient ni l'adresse ni le texte des lignes.
function empreinte(texte) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (const c of texte) {
    const n = c.codePointAt(0);
    a = Math.imul(a ^ n, 2654435761); b = Math.imul(b ^ n, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

// --- Enregistrement sur cet appareil ---
function lireCoches(cle) {
  try {
    const lu = JSON.parse(localStorage.getItem(cle) ?? '[]');
    return new Set(Array.isArray(lu) ? lu.filter((x) => typeof x === 'string' && /^[0-9a-z]{1,12}$/.test(x)).slice(0, 500) : []);
  } catch { return new Set(); }
}
function garder() {
  try {
    if (coches.size) localStorage.setItem(bien.cle, JSON.stringify([...coches])); else localStorage.removeItem(bien.cle);
    return true;
  } catch { return false; }
}
function stockageMarche() {
  try { localStorage.setItem('visite:essai', '1'); localStorage.removeItem('visite:essai'); return true; } catch { return false; }
}
const ICI = 'Vos coches restent sur cet appareil, pour cette adresse seulement. Elles ne sont pas envoyées.';
const PERDUES = 'Ce navigateur refuse d’enregistrer : vos coches seront perdues en quittant cette page. Copiez la liste avant de partir.';
const dire = (marche) => { $('visite-ou').textContent = marche ? ICI : PERDUES; $('visite-ou').classList.toggle('perdues', !marche); };

// --- Ce qu'il y a dans la liste ---
const texteDe = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 300) : '');
const textes = (v, max) => [v].flat(2).map(texteDe).filter(Boolean).slice(0, max);

function composer() {
  const vus = new Set();
  const groupe = (titre, niveau, regarder, demander, passager = false) => ['regarder', 'demander'].map((sorte) => ({
    titre, niveau, sorte,
    lignes: (sorte === 'regarder' ? regarder : demander).flatMap((texte) => {
      const id = empreinte(`${sorte} ${texte}`);
      if (vus.has(id)) return [];
      vus.add(id);
      return [{ id, texte, passager }];
    }),
  }));
  return [
    ...bien.chapitres.filter((c) => c.niveau !== 'sans').flatMap((c) => groupe(c.titre, NIVEAUX[c.niveau], textes(c.regarder, SIGNES), textes(c.demander, QUESTIONS))),
    ...documents.flatMap((d) => groupe(`Document : ${d.titre}`, '', d.regarder, d.demander, true)),
  ].filter((g) => g.lignes.length);
}

// --- Affichage ---
const compter = () => {
  const n = entrees.filter((e) => e.case.checked).length;
  $('visite-compte').textContent = `${n} coché${n > 1 ? 's' : ''} sur ${entrees.length}`;
  $('visite-effacer').disabled = !n && !coches.size;
};
const cochee = (e) => (e.passager ? passagers : coches).has(e.id);

function ligne(e, groupe) {
  const c = creer('input');
  c.type = 'checkbox';
  c.checked = cochee(e);
  entrees.push({ ...e, groupe, case: c });
  c.addEventListener('change', () => {
    // Un autre onglet a pu cocher entre-temps : on repart de ce qui est enregistré, s'il y en a.
    if (!e.passager && stockage) for (const id of lireCoches(bien.cle)) coches.add(id);
    const ou = e.passager ? passagers : coches;
    if (c.checked) ou.add(e.id); else ou.delete(e.id);
    if (!e.passager) { stockage = garder(); dire(stockage); }
    compter();
  });
  return creer('li', '', creer('label', '', c, creer('span', '', e.texte)));
}

function colonne(titre, groupes) {
  const boite = creer('div', 'visite-colonne', creer('h3', '', titre));
  for (const g of groupes) {
    const h = creer('h4', '', g.titre);
    if (g.niveau) h.append(creer('span', 'note', ` ${g.niveau}`));
    boite.append(h, creer('ul', 'coches', ...g.lignes.map((l) => ligne(l, g))));
  }
  return boite;
}

let stockage = true;
function afficher() {
  if (!bien) return;
  // Garde la case sous le doigt quand les documents changent la liste.
  const active = entrees.find((e) => e.case === document.activeElement)?.id;
  entrees = [];
  const groupes = composer();
  const vide = !groupes.length;
  $('visite-liste').replaceChildren(...(vide ? [creer('p', '', 'Rien de particulier à vérifier en plus des diagnostics obligatoires.')] : [
    colonne('Pendant la visite', groupes.filter((g) => g.sorte === 'regarder')),
    colonne('À demander au vendeur', groupes.filter((g) => g.sorte === 'demander')),
  ].filter((c) => c.querySelector('li'))));
  $('visite-actions').hidden = vide;
  $('visite-copie').hidden = true;
  compter();
  if (active) entrees.find((e) => e.id === active)?.case.focus({ preventScroll: true });
}

surDossier((d) => {
  if (!d.pret) return; // la lecture suivante remplacera la liste
  const cle = `visite:${empreinte(`${d.codeCommune ?? ''} ${d.libelle}`.toLowerCase())}`;
  if (cle !== bien?.cle) {
    documents = []; passagers = new Set();
    coches = lireCoches(cle);
    stockage = stockageMarche();
    dire(stockage);
  }
  bien = { cle, libelle: d.libelle, chapitres: d.chapitres };
  afficher();
});

/**
 * Ajoute à la liste ce qu'il faut vérifier d'après les documents lus : même forme que `surAnalyse` de documents.js,
 * { cartes: [{ titre, surprises: [{ regarder, demander }] }] }. Remplace l'appel précédent ; rien n'est enregistré.
 */
export function documentsLus({ cartes } = {}) {
  documents = (Array.isArray(cartes) ? cartes : []).flatMap((c) => {
    const surprises = Array.isArray(c?.surprises) ? c.surprises : [];
    const titre = texteDe(c?.titre);
    const prendre = (champ, max) => [...new Set(textes(surprises.map((s) => s?.[champ] ?? []), 99))].slice(0, max);
    return titre ? [{ titre, regarder: prendre('regarder', SIGNES), demander: prendre('demander', QUESTIONS) }] : [];
  });
  afficher();
}

function enTexte() {
  const partie = (titre, sorte) => {
    const lignes = [];
    let groupe;
    for (const e of entrees.filter((x) => x.groupe.sorte === sorte)) {
      if (e.groupe !== groupe) { groupe = e.groupe; lignes.push('', groupe.titre); }
      lignes.push(`[${e.case.checked ? 'x' : ' '}] ${e.texte}`);
    }
    return lignes.length ? ['', titre.toUpperCase(), ...lignes] : [];
  };
  return [`Visite : ${bien.libelle}`, ...partie('Pendant la visite', 'regarder'), ...partie('À demander au vendeur', 'demander')].join('\n');
}

$('visite-copier').addEventListener('click', async () => {
  const texte = enTexte(), bouton = $('visite-copier');
  try {
    await navigator.clipboard.writeText(texte);
    $('visite-copie').hidden = true;
    bouton.textContent = 'Liste copiée';
  } catch {
    // Copie refusée par le navigateur : le texte est montré, sélectionné.
    const zone = $('visite-copie').querySelector('textarea');
    $('visite-copie').hidden = false;
    zone.value = texte;
    zone.focus(); zone.select();
    bouton.textContent = 'Copie impossible';
  }
  setTimeout(() => { bouton.textContent = 'Copier la liste'; }, 1800);
});

$('visite-effacer').addEventListener('click', () => {
  if (!confirm('Effacer toutes vos coches pour cette adresse ?')) return;
  coches.clear(); passagers.clear();
  stockage = garder(); dire(stockage);
  for (const e of entrees) e.case.checked = false;
  compter();
  $('visite-copier').focus();
});

// La même adresse ouverte dans un autre onglet.
addEventListener('storage', (evt) => {
  if (!bien || (evt.key !== null && evt.key !== bien.cle)) return;
  coches = lireCoches(bien.cle);
  for (const e of entrees) e.case.checked = cochee(e);
  compter();
});
