// Le rapport à l'écran. Tout texte venu d'une source passe par textContent.
import { lienContact, montrerAdresse } from './contact.js';
import { NIVEAUX } from './rapport-chapitres.js';
import { icone, tracer } from './rapport-icones.js';
import { lireFragment } from './rapport-fragment.js';
import { SOURCES, lienSur, pannes } from './rapport-sources.js';
import { pastilles, resumer, synthese, themes } from './rapport-synthese.js';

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

// Demi-anneau : une part par niveau présent, proportionnelle à son nombre de chapitres. Il n'y a pas d'aiguille :
// rien n'est noté. Son nom dit toutes les parts.
function anneau(parts) {
  const total = parts.reduce((t, p) => t + p.nombre, 0), blanc = parts.length > 1 ? 2.5 : 0;
  const point = (degres) => `${(100 - 80 * Math.cos(Math.PI * degres / 180)).toFixed(1)} ${(96 - 80 * Math.sin(Math.PI * degres / 180)).toFixed(1)}`;
  let debut = 0;
  return tracer('svg', { viewBox: '0 0 200 104', role: 'img', 'aria-label': parts.toReversed().map((p) => `${p.nombre} ${p.texte}`).join(', ') }, ...parts.map((p, i) => {
    const fin = debut + 180 * p.nombre / total;
    const arc = tracer('path', { class: `n-${p.niveau}`, d: `M${point(debut + (i ? blanc / 2 : 0))}A80 80 0 0 1 ${point(fin - (i < parts.length - 1 ? blanc / 2 : 0))}` });
    arc.append(tracer('title', {}, `${p.nombre} ${p.texte}`));
    debut = fin;
    return arc;
  }));
}

/** `nommes` : les clés des chapitres que la phrase peut nommer (tous si absent : rapport complet). */
export function afficherSynthese(chapitres, nommes) {
  const s = synthese(chapitres, nommes);
  $('jauge').replaceChildren(anneau(s.parts));
  $('bilan').replaceChildren(...(s.nombre ? [creer('strong', 'a-voir', String(s.nombre))] : []), s.bilan);
  $('phrase').replaceChildren(creer('strong', s.nombre ? 'a-voir' : '', s.fort), s.phrase);
}

/** Les pastilles du bien, sous son titre. `resultats` absent : rien. */
export function afficherIdentite(ctx, resultats) {
  const { liste: l, note } = resultats ? pastilles(ctx, resultats) : { liste: [], note: '' };
  $('pastilles').replaceChildren(...l.map((p) => creer('li', '', icone(p.sorte), p.texte)));
  $('pastilles').hidden = $('pastilles-note').hidden = !l.length;
  $('pastilles-note').textContent = note;
}

const CONSTAT = 5, SIGNES = 5, QUESTIONS = 3;

// Sous l'aperçu, « masque » remplace le niveau et le texte floutés (rapport-verrou.js).
function creerMasque() {
  const masque = creer('span', 'masque hors-ecran', 'Niveau et résumé dans le rapport complet');
  masque.setAttribute('aria-hidden', 'true');
  return masque;
}

function tuile({ titre, icone: nom, chapitre: c, texte }, offert) {
  const resume = creer('span', 'resume', texte);
  if (c.impact) resume.append(creer('span', 'impact', creer('b', '', 'Ce que ça peut faire : '), c.impact));
  const a = creer('a', '', creer('span', 'tuile-tete', creer('span', `ico n-${c.niveau}`, icone(nom)), creer('b', '', titre), niveau(c.niveau)), resume, creerMasque());
  a.dataset.vers = `ch-${c.cle}`;
  return creer('li', `tuile c-${c.niveau}${offert ? ' offert' : ''}`, a);
}

function chapitre(c) {
  const ico = creer('span', `ico n-${c.niveau}`, icone(c.cle));
  const article = creer('details', `chap c-${c.niveau}`, creer('summary', '', ico,
    creer('span', 'chap-texte', creer('h3', '', c.titre), creer('span', 'resume', resumer(c)), creerMasque()), niveau(c.niveau)));
  article.id = `ch-${c.cle}`;
  const corps = creer('div', 'corps');
  article.append(corps);

  const constat = bloc('Le constat', liste('ul', c.constat.slice(0, CONSTAT)), 'constat');
  if (c.constat.length > CONSTAT) {
    const reste = c.constat.slice(CONSTAT);
    constat.append(creer('details', '', creer('summary', '', `${reste.length} autre${reste.length > 1 ? 's' : ''} ligne${reste.length > 1 ? 's' : ''}`), liste('ul', reste)));
  }
  corps.append(constat);
  if (c.effet) corps.append(bloc('Ce que ça peut faire à la maison', creer('p', '', c.effet)));
  if (c.regarder.length) corps.append(bloc('À regarder pendant la visite', liste('ul', c.regarder.slice(0, SIGNES))));
  if (c.demander.length) corps.append(bloc('À demander au vendeur', liste('ul', c.demander.slice(0, QUESTIONS).map((t) => `${t}.`))));
  if (c.photos) {
    corps.append(creer('div', 'vers-expert', creer('p', '', 'Vous voyez une fissure, une trace d’eau, un mur qui penche ? Un expert du bâtiment regarde vos photos.'), lienPhotos('Envoyer mes photos')));
  }
  const sources = creer('p', 'src', `Sources : ${c.sources}`);
  for (const l of c.liens) sources.append(' ', lienExterne(l.texte, l.adresse));
  corps.append(sources);
  return article;
}

const deplies = () => [...document.querySelectorAll('#chapitres > .chap')];
function majDeplier() { $('tout-deplier').textContent = deplies().every((d) => d.open) ? 'Tout replier' : 'Tout déplier'; }
$('tout-deplier').addEventListener('click', () => {
  const ouvrir = !deplies().every((d) => d.open);
  for (const d of deplies()) d.open = ouvrir;
});
$('chapitres').addEventListener('toggle', majDeplier, true);

/** Affiche la synthèse et les chapitres. `deja` : le même bien est déjà affiché, ce qui est déplié le reste. */
export function afficherChapitres(chapitres, resultats, deja) {
  const ouverts = deja ? deplies().filter((d) => d.open).map((d) => d.id) : [`ch-${chapitres[0].cle}`];
  $('tuiles').replaceChildren(...themes(chapitres).map((t) => tuile(t, t.chapitre === chapitres[0])));
  $('chapitres').replaceChildren(...chapitres.map(chapitre));
  for (const d of deplies()) d.open = ouverts.includes(d.id);
  majDeplier();

  const enPanne = pannes(resultats);
  $('pannes').hidden = !enPanne.length;
  const noms = enPanne.length > 4 ? [...new Set(enPanne.map((s) => s.nom.split(',')[0]))].join(', ') : enPanne.map((s) => s.nom).join(' ; ');
  $('pannes-texte').textContent = `${enPanne.length} source${enPanne.length > 1 ? 's' : ''} sur ${SOURCES.length} sans réponse : ${noms}. Rien n’en est conclu.`;

  const officiel = resultats.risques?.etat === 'ok' ? resultats.risques.valeur.lien : null;
  $('rapport-officiel').replaceChildren(...(officiel ? [lienExterne('Rapport officiel Géorisques pour cette position', officiel)] : []));
}

const ECHELLES = { adresse: 'Rapport', rue: 'Rapport à l’échelle de la rue', commune: 'Rapport à l’échelle de la commune' };
const IMPRECIS = {
  rue: 'Sans numéro de rue, les données sont lues à un seul point de la rue. Elles peuvent différer devant le logement.',
  commune: 'À l’échelle de la commune, la plupart des données ne disent rien du logement. Précisez l’adresse, en haut de la page, dès que vous l’avez.',
};

export function afficherTitre(ctx) {
  $('titre').textContent = ctx.libelle;
  document.title = `${ctx.libelle} · Rapport Previo`;
  const jour = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  $('meta').textContent = `${ECHELLES[ctx.echelle]} du ${jour}`;
  $('imprecis').textContent = IMPRECIS[ctx.echelle] ?? '';
  $('imprecis').hidden = !IMPRECIS[ctx.echelle];
}

/** Ce qu'on a lu dans un lien d'annonce. `lien` null : rien à montrer. */
export function afficherAnnonce(lien, commune) {
  $('annonce').hidden = !lien;
  $('annonce').replaceChildren();
  if (!lien) return;
  const bien = { maison: 'Maison', appartement: 'Appartement' }[lien.type] ?? 'Bien';
  $('annonce').replaceChildren(
    creer('p', '', creer('strong', '', `Annonce ${lien.site} : ${bien.toLowerCase()}${commune ? ` à ${commune}` : ''}${lien.reference ? `, référence ${lien.reference}` : ''}.`)),
    creer('p', 'note', 'Seul le lien a été lu : la page de l’annonce n’est pas consultée, et le lien ne donne pas l’adresse.'),
  );
}

const n = (v) => new Intl.NumberFormat('fr-FR').format(v);

/** « Demander une évaluation du bien » : un e-mail préparé avec ce qui est affiché, rien d'autre. Sans adresse de contact : rien. */
export function evaluation() {
  const { prix, surface } = lireFragment(location.hash) ?? {}, affiche = prix && surface; // comme afficherPrix
  const lien = lienContact({
    sujet: 'Previo : demande d’évaluation du bien',
    lignes: ['Bonjour,', '', 'Je souhaite une évaluation de ce bien.', '', `Logement : ${$('titre').textContent}`,
      ...(affiche ? [`Prix demandé : ${n(prix)} €`] : []), '', `Surface : ${affiche ? `${n(surface)} m²` : ''}`, 'Mon téléphone : '],
  });
  if (!lien) return '';
  const a = Object.assign(creer('a', 'bouton sec petit', 'Demander une évaluation du bien'), { href: lien, target: '_blank', rel: 'noopener' });
  const adresse = creer('p', 'note');
  montrerAdresse(adresse);
  return creer('div', 'evaluation', a, creer('p', 'note', 'Votre messagerie s’ouvre sur un message à l’équipe : relisez-le, complétez-le, puis envoyez-le vous-même. Le rapport ne donne aucune estimation, et nous ne garantissons ni réponse ni délai.'), adresse);
}

/** Le prix et la surface lus dans l'annonce, s'il y a les deux. */
export function afficherPrix({ prix, surface }) {
  if (!prix || !surface) return;
  $('annonce').append(creer('p', '', creer('strong', '', `Prix affiché dans l’annonce : ${n(prix)} €, soit ${n(Math.round(prix / surface))} €/m²`), ` pour ${n(surface)} m².`),
    creer('p', 'note', 'C’est le prix demandé, pas une estimation.'), evaluation());
  $('annonce').hidden = false;
}

export function avancement(faites, total) {
  $('progression').max = Math.max(total, 1);
  $('progression').value = faites;
  $('progression-texte').textContent = `Sources consultées, du sol au toit : ${faites} sur ${total}`;
}
