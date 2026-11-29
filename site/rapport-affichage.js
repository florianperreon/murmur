// Le rapport à l'écran. Tout texte venu d'une source passe par textContent.
import { NIVEAUX, aRegarder } from './rapport-chapitres.js';
import { SOURCES, lienSur, pannes } from './rapport-sources.js';

const $ = (id) => document.getElementById(id);

export function creer(balise, classe = '', ...contenu) {
  const e = document.createElement(balise);
  if (classe) e.className = classe;
  e.append(...contenu);
  return e;
}

export function lienExterne(texte, adresse) {
  const href = lienSur(adresse);
  if (!href) return texte;
  const a = creer('a', '', texte);
  Object.assign(a, { href, target: '_blank', rel: 'noopener noreferrer' });
  a.setAttribute('aria-label', `${texte} (nouvel onglet)`);
  return a;
}

const niveau = (n) => creer('span', `niv n-${n}`, NIVEAUX[n]);
const liste = (balise, lignes) => creer(balise, '', ...lignes.map((t) => creer('li', '', t)));
function bloc(titre, contenu, classe = 'bloc') {
  return creer('div', classe, creer('h4', '', titre), contenu);
}

function lienPhotos(texte) {
  const a = creer('a', 'bouton', texte);
  a.href = 'diagnostic.html';
  a.dataset.commencer = '';
  return a;
}

// « En bref » : les 11 chapitres du plus grave au moins grave.
function sommaire(chapitres, vers) {
  const n = aRegarder(chapitres), muets = chapitres.filter((c) => c.niveau === 'indispo').length;
  const suite = `${muets} chapitre${muets > 1 ? 's' : ''} sur ${chapitres.length} sans donnée disponible`;
  $('bilan').replaceChildren(...(n
    ? [creer('strong', 'a-voir', String(n)), ` point${n > 1 ? 's' : ''} à regarder de près, sur ${chapitres.length} chapitres.${muets ? ` ${suite}.` : ''}`]
    : [muets ? `${suite} : on ne peut pas conclure.` : `Aucun point signalé par ces sources, sur ${chapitres.length} chapitres.`]));
  $('sommaire').replaceChildren(...chapitres.map((c) => {
    const a = creer('a', 'ligne', creer('b', '', `${c.numero}. ${c.titre}`), ' ', niveau(c.niveau));
    a.href = vers(`ch-${c.cle}`);
    a.dataset.vers = `ch-${c.cle}`;
    return creer('li', '', a);
  }));
}

const CONSTAT = 5, SIGNES = 5, QUESTIONS = 3;

function chapitre(c) {
  const titre = creer('h3', '', `${c.numero}. ${c.titre}`);
  titre.tabIndex = -1;
  const article = creer('article', `chap c-${c.niveau}`, creer('header', '', titre, niveau(c.niveau)));
  article.id = `ch-${c.cle}`;

  const constat = bloc('Le constat', liste('ul', c.constat.slice(0, CONSTAT)), 'constat');
  if (c.constat.length > CONSTAT) {
    const reste = c.constat.slice(CONSTAT);
    constat.append(creer('details', '', creer('summary', '', `${reste.length} autre${reste.length > 1 ? 's' : ''} ligne${reste.length > 1 ? 's' : ''}`), liste('ul', reste)));
  }
  article.append(constat);
  if (c.effet) article.append(bloc('Ce que ça peut faire à la maison', creer('p', '', c.effet)));
  if (c.regarder.length) article.append(bloc('À regarder pendant la visite', liste('ul', c.regarder.slice(0, SIGNES))));
  if (c.demander.length) article.append(bloc('À demander au vendeur', liste('ul', c.demander.slice(0, QUESTIONS).map((t) => `${t}.`))));
  if (c.photos) {
    article.append(creer('div', 'vers-expert', creer('p', '', 'Vous voyez une fissure, une trace d’eau, un mur qui penche ? Un expert du bâtiment regarde vos photos.'), lienPhotos('Envoyer mes photos')));
  }
  const sources = creer('p', 'src', `Sources : ${c.sources}`);
  for (const l of c.liens) sources.append(' ', lienExterne(l.texte, l.adresse));
  article.append(sources);
  return article;
}

/** Affiche les chapitres. `vers(id)` rend l'adresse d'une partie de la page. */
export function afficherChapitres(chapitres, resultats, vers) {
  sommaire(chapitres, vers);
  $('chapitres').replaceChildren(...chapitres.map(chapitre));

  const enPanne = pannes(resultats);
  $('pannes').hidden = !enPanne.length;
  const noms = enPanne.length > 4 ? [...new Set(enPanne.map((s) => s.nom.split(',')[0]))].join(', ') : enPanne.map((s) => s.nom).join(' ; ');
  $('pannes-texte').textContent = `${enPanne.length} source${enPanne.length > 1 ? 's' : ''} sur ${SOURCES.length} sans réponse : ${noms}. Rien n’en est conclu.`;

  const officiel = resultats.risques?.etat === 'ok' ? resultats.risques.valeur.lien : null;
  $('rapport-officiel').replaceChildren(...(officiel ? [lienExterne('Rapport officiel Géorisques pour cette position', officiel)] : []));
}

const ECHELLES = { adresse: 'Rapport à l’adresse', rue: 'Rapport à l’échelle de la rue', commune: 'Rapport à l’échelle de la commune' };
const IMPRECIS = {
  rue: 'Sans numéro de rue, les données sont lues à un seul point de la rue. Elles peuvent différer devant le logement.',
  commune: 'À l’échelle de la commune, la plupart des données ne disent rien du logement. Précisez l’adresse dès que vous l’avez.',
};

export function afficherTitre(ctx) {
  $('titre').textContent = ctx.libelle;
  document.title = `${ctx.libelle} · Rapport Previo`;
  const jour = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  $('meta').textContent = `${ECHELLES[ctx.echelle]} · ${jour}`;
  $('imprecis').textContent = IMPRECIS[ctx.echelle] ?? '';
  $('imprecis').hidden = !IMPRECIS[ctx.echelle];
}

/** Ce qu'on a lu dans un lien d'annonce. `lien` null : rien à montrer. */
export function afficherAnnonce(lien, commune) {
  $('annonce').hidden = !lien;
  if (!lien) return;
  const bien = { maison: 'Maison', appartement: 'Appartement' }[lien.type] ?? 'Bien';
  $('annonce').replaceChildren(
    creer('p', '', creer('strong', '', `Annonce ${lien.site} : ${bien.toLowerCase()}${commune ? ` à ${commune}` : ''}${lien.reference ? `, référence ${lien.reference}` : ''}.`)),
    creer('p', 'note', 'Seul le lien a été lu : la page de l’annonce n’est pas consultée, et le lien ne donne pas l’adresse.'),
  );
}

export function avancement(faites, total) {
  $('progression').max = Math.max(total, 1);
  $('progression').value = faites;
  $('progression-texte').textContent = `Lecture des sources, du sol au toit : ${faites} sur ${total}`;
}
