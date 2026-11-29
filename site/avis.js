import { extrait, lienContact, montrerAdresse } from './contact.js';
import { pret, lireAvis } from './db.js';

// La phrase fixe qui accompagne chaque niveau. À relire par l'expert de l'équipe.
const NIVEAUX = new Map([
  ['rien d\'urgent', { classe: 'ok', sens: 'Les photos reçues ne montrent rien qui presse. Elles ne montrent pas tout le logement.' }],
  ['expert recommandé', { classe: 'attention', sens: 'Faites voir ce défaut par un expert avant de vous engager.' }],
  ['expert urgent', { classe: 'urgent', sens: 'Faites venir un expert sans attendre.' }],
]);
const DOUTES = { fissures: 'fissures', humidite: 'humidité', electricite: 'électricité', toiture: 'toiture', autre: 'autre' };
const BIENS = { maison: 'Maison', appartement: 'Appartement' };

// Mode démo seulement. Tout est inventé, et marqué « Exemple fictif » à l'écran comme sur papier.
const racine = '00000000-0000-4000-8000-00000000000';
const EXEMPLES = new Map([
  [`${racine}1`, {
    verdict: 'rien d\'urgent', property_type: 'appartement', concerns: ['fissures'], published_at: '2026-11-28T10:00:00Z',
    observed: 'Une fissure fine et droite, au raccord entre le plafond et la cloison. Elle ne dépasse pas l’enduit sur la photo de près.',
    unknown: 'L’autre côté de la cloison n’a pas été photographié.',
    who_to_call: 'Rien ne presse. Si la fissure s’élargit, un bureau d’études structure.',
    questions: 'Depuis quand la fissure est là.\nSi des travaux ont eu lieu dans la pièce ou à l’étage du dessus.',
  }],
  [`${racine}2`, {
    verdict: 'expert recommandé', property_type: 'maison', concerns: ['fissures', 'humidite'], published_at: '2026-11-28T10:00:00Z',
    observed: 'Une fissure en escalier sous la fenêtre, plus large en haut. Une trace d’humidité en bas du même mur.',
    unknown: 'Si la fissure évolue, et si elle traverse le mur. Une photo ne suffit pas pour le dire.',
    who_to_call: 'Un bureau d’études structure.',
    questions: 'Depuis quand la fissure est là.\nSi un sinistre a été déclaré à l’assurance.\nSi le mur a déjà été réparé, avec les factures.',
  }],
  [`${racine}3`, {
    verdict: 'expert urgent', property_type: 'maison', concerns: ['electricite'], published_at: '2026-11-28T10:00:00Z',
    observed: 'Des fils dénudés à côté du tableau. Des traces noires autour d’une protection.',
    unknown: 'L’état des fils dans les murs, et si la partie noircie est encore alimentée.',
    who_to_call: 'Un électricien qualifié. D’ici là, ne touchez pas au tableau et prévenez l’occupant.',
    questions: 'Si la partie noircie est encore en service.\nDe quand date l’installation.\nSi quelqu’un est intervenu dessus, avec les factures.',
  }],
]);

const $ = (s) => document.querySelector(s);
const UUID = /^#([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
let lecture = 0;

function montrer(etat) {
  for (const s of document.querySelectorAll('[data-etat]')) s.hidden = s.dataset.etat !== etat;
  const titre = $(`[data-etat=${etat}] h1`);
  document.title = `${etat === 'publie' ? `Premier avis : ${titre.textContent}` : titre.textContent} · Previo`;
  return titre;
}

// « Maison, fissures, humidité » : de quoi reconnaître sa demande, sans rien d'identifiant.
function sujet({ property_type, concerns }) {
  return [BIENS[property_type], ...(concerns ?? []).map((d) => DOUTES[d])].filter(Boolean).join(', ');
}

function remplir(ref, ligne, fictif) {
  const { classe, sens } = NIVEAUX.get(ligne.verdict);
  $('#fictif').hidden = !fictif;
  $('#bloc-niveau').className = `niveau-avis ${classe}`;
  $('#niveau').textContent = ligne.verdict.replace('\'', '’');
  $('#sens').textContent = sens;
  for (const dd of document.querySelectorAll('[data-champ]')) {
    const texte = ligne[dd.dataset.champ]?.trim() ?? '';
    dd.textContent = texte;
    dd.parentElement.hidden = !texte;
  }
  const date = new Date(ligne.published_at);
  $('#date').dateTime = ligne.published_at;
  $('#date').textContent = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#reference').textContent = ref.slice(0, 8);
  proposerExpert(ligne, fictif);
}

// Un e-mail préparé avec ce que la fiche affiche : ni référence, ni lien de l'avis, ni donnée de compte. Rien pour un exemple fictif.
function proposerExpert(ligne, fictif) {
  const presse = ligne.verdict !== 'rien d\'urgent';
  const affiche = [['Logement et inquiétude', sujet(ligne)], ['Premier avis', $('#niveau').textContent], ['Ce qui se voit', extrait(ligne.observed, 300)]];
  const lien = lienContact({
    sujet: 'Previo : mise en relation avec un expert',
    lignes: ['Bonjour,', '', 'Je souhaite être mis en relation avec un expert.', '',
      ...affiche.filter(([, t]) => t).map(([nom, t]) => `${nom} : ${t}`), '',
      'Commune du logement : ', 'Mes disponibilités : ', 'Mon téléphone : '],
  });
  $('#expert').hidden = fictif || !lien;
  $('#expert-lien').href = lien;
  $('#expert-lien').classList.toggle('sec', !presse);
  $('#imprimer').classList.toggle('sec', presse && !$('#expert').hidden);
}

async function charger() {
  const moi = ++lecture;
  const ref = location.hash.match(UUID)?.[1].toLowerCase();
  for (const a of document.querySelectorAll('#exemples a')) {
    if (a.hash === `#${ref}`) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  }
  let etat = 'lien';
  if (ref) {
    montrer('chargement');
    try {
      const exemple = pret ? undefined : EXEMPLES.get(ref);
      const ligne = exemple ?? await lireAvis(ref);
      if (moi !== lecture) return; // le lien a changé entre-temps
      etat = !ligne ? 'inconnue' : ligne.published_at && NIVEAUX.has(ligne.verdict) ? 'publie' : 'attente';
      if (etat === 'publie') remplir(ref, ligne, Boolean(exemple));
      const s = ligne ? sujet(ligne) : '';
      $('#avis [data-sujet]').textContent = s && ` · ${s}`;
      $('[data-etat=attente] [data-sujet]').textContent = s && `Votre demande : ${s}. Référence : ${ref.slice(0, 8)}.`;
    } catch (err) {
      if (moi !== lecture) return;
      console.error(err);
      etat = 'erreur';
    }
  }
  montrer(etat).focus({ preventScroll: true }); // annonce le résultat aux lecteurs d'écran
}

$('#demo').hidden = pret;
$('#exemples').hidden = pret;
if (!pret && !location.hash) history.replaceState(null, '', `#${racine}2`);
for (const b of document.querySelectorAll('[data-relire]')) b.addEventListener('click', () => charger());
montrerAdresse($('#expert-adresse'));
$('#imprimer').addEventListener('click', () => window.print());
window.addEventListener('hashchange', () => { window.scrollTo(0, 0); charger(); });
charger();
