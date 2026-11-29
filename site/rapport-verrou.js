// L'aperçu du rapport : le chapitre le plus grave reste lisible, les autres montrent leur titre et leur niveau.
// Simple affichage (classe « apercu », guichet.css) : rien n'est protégé.
import { afficherSynthese, creer } from './rapport-affichage.js';
import { icone } from './rapport-icones.js';
import { bandeauApercu } from './bandeau.js';
import { aRegarder } from './rapport-chapitres.js';
import { dossier, surDossier } from './rapport-dossier.js';
import { rubriques } from './rapport-autour.js';
import { OFFRES, accepterLien, demandeDe, euros, lienTarifs, mesurer, noter, trouver } from './guichet.js';

const $ = (id) => document.getElementById(id);
let courant = null; // { demande, bien, liste, vu }

// Un seul bouton dans la page, posé sur les chapitres floutés (la barre du haut a le sien) ; le prix est dit plus haut, dans l'encart.
const bouton = creer('a', 'bouton debloquer', 'Débloquer le rapport');
bouton.setAttribute('aria-describedby', 'gate-prix');
const pose = creer('div', 'verrou verrou-bouton', bouton);
const verrou = (texte) => creer('p', 'verrou', icone('cadenas'), creer('span', '', texte));
const visiteDit = verrou(''), visiteFloue = creer('div', 'verrou verrou-themes visite-liste');
const autourDit = verrou(''), autourFlou = creer('div', 'verrou verrou-themes rubriques');
$('visite').append(visiteDit, visiteFloue);
$('autour').append(autourDit, autourFlou);

// Les thèmes restent écrits, leur contenu est un faux texte flouté : rien à lire, à cocher ni à copier dessous.
const FAUX = ['Cette ligne se lit dans le rapport complet de ce bien.', 'La suite est à débloquer avec le rapport complet.', 'Une autre ligne, dans le rapport complet de ce bien.', 'Le reste est dans le rapport complet.'];
function lignesFloues(n) {
  const ul = creer('ul', 'flou', ...FAUX.slice(0, n).map((t) => creer('li', '', t)));
  ul.setAttribute('aria-hidden', 'true');
  return ul;
}
function peindreThemes() {
  // Les colonnes de la vraie liste, déjà sans celles qui seraient vides.
  const colonnes = [...$('visite-liste').querySelectorAll('.visite-colonne')].map((c) => ({ titre: c.querySelector('h3').textContent, n: c.querySelectorAll('li').length }));
  visiteFloue.replaceChildren(...colonnes.map((c) => creer('div', 'visite-colonne', creer('h3', '', c.titre), lignesFloues(c.n))));
  visiteDit.lastChild.textContent = colonnes.length ? 'Les lignes à cocher sont dans le rapport complet.' : 'Rien de particulier à vérifier en plus des diagnostics obligatoires.';
  const titres = dossier.pret ? rubriques(dossier) : [];
  autourFlou.replaceChildren(...titres.map((t) => creer('div', 'rubrique', creer('h3', '', t), lignesFloues(2))));
  autourDit.lastChild.textContent = 'La carte et ces données sont dans le rapport complet.';
}
new MutationObserver(peindreThemes).observe($('visite-liste'), { childList: true });

surDossier((d) => { if (!d.pret) bandeauApercu(); }); // nouvelle recherche

/** Verrouille ou ouvre le rapport affiché. `demande` : ce que dit le fragment ; `liste` : les chapitres, du plus grave au moins grave. */
export function verrouiller(demande, bien, liste) {
  const vu = courant?.demande === demande;
  courant = { demande, bien, liste };
  delete bouton.dataset.rang;
  for (const [i, c] of liste.entries()) {
    const article = $(`ch-${c.cle}`);
    article.classList.toggle('offert', !i);
    if (i) article.querySelector('.ico').append(icone('cadenas'));
    else article.querySelector('h3').prepend(creer('span', 'offert-mot', 'Offert'), ' ');
  }
  // Au milieu des floutés, à cheval sur deux chapitres : aucun titre n'est dessous (guichet.css).
  if (liste.length > 1) $(`ch-${liste[Math.floor((liste.length - 1) / 2)].cle}`).after(pose);
  accepterLien(demandeDe(demande, bien));
  if (!vu) mesurer('rapport_vu');
  peindre();
}

function peindre() {
  const { demande, bien, liste } = courant, d = demandeDe(demande, bien);
  const ouvert = trouver(d), n = aRegarder(liste);
  $('rapport').classList.toggle('apercu', !ouvert);
  afficherSynthese(liste, ouvert ? null : [liste[0].cle]);
  // Flouté à l'écran : le lecteur d'écran et le papier disent ce qui manque au lieu de le lire.
  for (const e of document.querySelectorAll(':is(.chap, .tuile):not(.offert) :is(.resume, .niv, .masque)')) {
    const cache = e.matches('.masque') === Boolean(ouvert);
    if (cache) e.setAttribute('aria-hidden', 'true'); else e.removeAttribute('aria-hidden');
  }
  if (!ouvert) for (const c of liste.slice(1)) $(`ch-${c.cle}`).open = false;
  peindreThemes();
  bandeauApercu(ouvert ? null : lienTarifs(d));
  for (const a of [bouton, ...document.querySelectorAll('a[data-tarifs]')]) a.href = lienTarifs(d);
  $('t-gate').textContent = ouvert ? 'Rapport complet' : 'Aperçu gratuit';
  $('gate-etat').textContent = ouvert ? 'Offert pour ce bien, jusqu’à la fermeture de cet onglet. Rien n’a été débité.'
    : `${n ? `${n} point${n > 1 ? 's' : ''} sur ${liste.length} en alerte ou en vigilance. ` : ''}La synthèse et le premier point sont lisibles, et vos documents peuvent être déposés. Le rapport complet ouvre les ${liste.length - 1} autres points, ce qui est attendu de chaque diagnostic, votre liste pour la visite et ce qui entoure le bien.`;
  $('gate-prix').textContent = `${euros(OFFRES[1].total)} le rapport, ${euros(OFFRES[3].total)} les 3, ${euros(OFFRES[10].total)} les 10.`;
  $('gate-actions').hidden = Boolean(ouvert);
  $('annonce-etat').textContent = `Rapport prêt. ${$('bilan').textContent} ${$('pannes').hidden ? '' : `${$('pannes-texte').textContent} `}${ouvert ? 'Rapport complet.' : 'Aperçu gratuit.'}`;
  if (ouvert && !ouvert.vu) {
    noter(d, { vu: true });
    mesurer('rapport_debloque', { offre: ouvert.offre, prix: OFFRES[ouvert.offre].total });
  }
}

// « J'ai déjà un compte » : la fenêtre de connexion ; si elle ne se charge pas, le compte, dans un nouvel onglet.
const connecte = () => { try { return localStorage.getItem('compte-acheteur') !== null; } catch { return false; } };
const peindreCompte = () => { $('gate-compte').hidden = connecte(); };
$('gate-compte').addEventListener('click', async (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || $('gate-compte').target) return;
  e.preventDefault();
  let ouvrirConnexion;
  try { ({ ouvrirConnexion } = await import('./connexion.js')); } catch (x) {
    console.error(x);
    Object.assign($('gate-compte'), { target: '_blank', rel: 'noopener', textContent: 'Ouvrir mon compte (nouvel onglet)' });
    $('annonce-etat').textContent = 'La fenêtre de connexion ne se charge pas. Le bouton ouvre maintenant votre compte dans un nouvel onglet.';
    return;
  }
  ouvrirConnexion({
    titre: 'Retrouver mon compte', raison: 'Le rapport reste ouvert. Connecté, vous pouvez y enregistrer cette analyse ; cela ne débloque pas encore le rapport.',
    dejaCompte: true, origine: $('gate-compte'),
    surConnecte: () => { peindreCompte(); if ($('gate-compte').hidden) $('t-gate').focus({ preventScroll: true }); },
  });
});
for (const nom of ['connexion-faite', 'storage', 'pageshow', 'focus']) addEventListener(nom, peindreCompte);
peindreCompte();

// Un chapitre ou un thème flouté ne s'ouvre pas : il mène au bouton.
$('chapitre-par-chapitre').addEventListener('click', (e) => {
  const flou = e.target.closest?.('.apercu :is(.chap, .tuile):not(.offert)');
  if (!flou) return;
  e.preventDefault();
  e.stopPropagation();
  const id = flou.id || flou.querySelector('a').dataset.vers;
  bouton.dataset.rang = courant.liste.findIndex((c) => id === `ch-${c.cle}`) + 1;
  bouton.focus({ preventScroll: true });
  bouton.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});

document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a.debloquer');
  if (!a) return;
  if (document.querySelector('#documents .doc-fichiers li') && !e.metaKey && !e.ctrlKey && !e.shiftKey
    && !confirm('Vos documents ne sont pas gardés : il faudra les déposer à nouveau. Continuer ?')) { e.preventDefault(); return; }
  mesurer('verrou_clic', a.dataset.rang ? { rang: Number(a.dataset.rang) } : {});
});
// Page rendue telle quelle par « Précédent » : elle a pu être débloquée entre-temps.
addEventListener('pageshow', (e) => { if (e.persisted && courant && document.body.dataset.etat === 'pret') peindre(); });
