// L'aperçu du rapport : le chapitre le plus grave reste lisible, les autres montrent leur titre et leur niveau.
// Simple affichage (classe « apercu », guichet.css) : rien n'est protégé.
import { afficherSynthese, creer } from './rapport-affichage.js';
import { icone } from './rapport-icones.js';
import { aRegarder } from './rapport-chapitres.js';
import { OFFRES, accepterLien, demandeDe, euros, lienTarifs, mesurer, noter, trouver } from './guichet.js';

const $ = (id) => document.getElementById(id);
let courant = null; // { demande, bien, liste, vu }

function bouton(nom, rang) {
  const a = creer('a', `bouton debloquer${rang ? ' sec petit' : ''}`, 'Débloquer le rapport');
  if (nom) a.append(creer('span', 'hors-ecran', ` : ${nom}`));
  if (rang) a.dataset.rang = rang;
  return a;
}
const verrou = (texte, ...b) => creer('div', 'verrou', icone('cadenas'), ...(texte ? [creer('p', '', texte)] : []), bouton(...b));
$('visite').append(verrou('Ce qu’il faut regarder sur place, et demander au vendeur.', 'liste de visite'));
const reste = creer('p');
const tout = verrou('', 'tous les chapitres');
tout.classList.add('verrou-tout');
tout.querySelector('svg').after(reste);
$('chapitres').after(tout);
$('autour').append(verrou('La carte, le bâtiment, le sol, l’énergie, les prix de vente et l’environnement proche.', 'autour du bien'));

/** Verrouille ou ouvre le rapport affiché. `demande` : ce que dit le fragment ; `liste` : les chapitres, du plus grave au moins grave. */
export function verrouiller(demande, bien, liste) {
  const vu = courant?.demande === demande;
  courant = { demande, bien, liste };
  for (const [i, c] of liste.entries()) {
    const article = $(`ch-${c.cle}`);
    article.classList.toggle('offert', !i);
    if (i) {
      article.querySelector('.ico').append(icone('cadenas'));
      article.querySelector('.corps').append(verrou('Le détail est dans le rapport complet.', c.titre, i + 1));
    } else article.querySelector('h3').prepend(creer('span', 'offert-mot', 'Offert'), ' ');
  }
  accepterLien(demandeDe(demande, bien));
  if (!vu) mesurer('rapport_vu');
  peindre();
}

const resteTexte = (l) => {
  const n = aRegarder(l);
  return `${n ? `Dont ${n} avec une alerte ou un point de vigilance. ` : ''}Avec votre liste pour la visite et ce qui entoure le bien.`;
};

function peindre() {
  const { demande, bien, liste } = courant, d = demandeDe(demande, bien);
  const ouvert = trouver(d), n = aRegarder(liste);
  $('rapport').classList.toggle('apercu', !ouvert);
  afficherSynthese(liste, ouvert ? null : [liste[0].cle]);
  // Flouté à l'écran : le lecteur d'écran et le papier disent ce qui manque au lieu de le lire.
  for (const e of document.querySelectorAll('.chap:not(.offert) :is(.resume, .niv, .masque)')) {
    const cache = e.matches('.masque') === Boolean(ouvert);
    if (cache) e.setAttribute('aria-hidden', 'true'); else e.removeAttribute('aria-hidden');
  }
  for (const a of document.querySelectorAll('a.debloquer, a[data-tarifs]')) a.href = lienTarifs(d);
  $('t-gate').textContent = ouvert ? 'Rapport complet' : 'Aperçu gratuit';
  $('gate-etat').textContent = ouvert ? 'Offert pour ce bien, jusqu’à la fermeture de cet onglet. Rien n’a été débité.'
    : `${n ? `${n} chapitre${n > 1 ? 's' : ''} sur ${liste.length} avec une alerte ou un point de vigilance. ` : ''}La synthèse et le premier chapitre sont lisibles, et vos documents peuvent être déposés.`;
  reste.replaceChildren(creer('strong', '', `${liste.length - 1} autres chapitres dans le rapport complet`), ` ${resteTexte(liste.slice(1))}`);
  $('gate-prix').textContent = `${euros(OFFRES[1].total)} le rapport, ${euros(OFFRES[3].unite)} l’un pour trois.`;
  $('gate-prix').hidden = $('gate-actions').hidden = Boolean(ouvert);
  $('annonce-etat').textContent = `Rapport prêt. ${$('bilan').textContent} ${ouvert ? 'Rapport complet.' : 'Aperçu gratuit.'}`;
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
    surConnecte: () => { peindreCompte(); if ($('gate-compte').hidden) $('gate').querySelector('.debloquer').focus({ preventScroll: true }); },
  });
});
for (const nom of ['connexion-faite', 'storage', 'pageshow', 'focus']) addEventListener(nom, peindreCompte);
peindreCompte();

document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a.debloquer');
  if (!a) return;
  if (document.querySelector('#documents .doc-fichiers li') && !e.metaKey && !e.ctrlKey && !e.shiftKey
    && !confirm('Vos documents ne sont pas gardés : il faudra les déposer à nouveau. Continuer ?')) { e.preventDefault(); return; }
  mesurer('verrou_clic', a.dataset.rang ? { rang: Number(a.dataset.rang) } : {});
});
// Page rendue telle quelle par « Précédent » : elle a pu être débloquée entre-temps.
addEventListener('pageshow', (e) => { if (e.persisted && courant && document.body.dataset.etat === 'pret') peindre(); });
