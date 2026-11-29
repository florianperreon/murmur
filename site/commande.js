// Aucun champ de paiement, aucun envoi. Après le clic, la page dit aussitôt que rien n'est débité.
import { config } from './config.js';
import { OFFRES, debloquer, euros, lUn, lienRapport, lienTarifs, lireDemande, lireOffre, mesurer, noter, trouver } from './guichet.js';

const $ = (id) => document.getElementById(id);
let d, o;

const montrer = (nom) => { for (const s of ['rien', 'commande', 'fait']) $(s).hidden = s !== nom; };

function peindre() {
  if (config.paypal === 'test' && new URLSearchParams(location.hash.slice(1)).get('paypal') === 'test') { location.replace(`paiement.html${location.hash}`); return; }
  d = lireDemande(); o = lireOffre();
  for (const a of document.querySelectorAll('[data-tarifs]')) a.href = lienTarifs(d);
  document.title = 'Commande · Previo';
  if (!d || !o) {
    $('rien-texte').textContent = d ? 'Aucune offre n’est choisie.' : 'Il faut un bien et une offre. L’aperçu est gratuit : commencez par l’adresse du bien.';
    $('rien-lien').textContent = d ? 'Voir les tarifs' : 'Choisir une adresse';
    if (!d) $('rien-lien').href = './';
    montrer('rien');
    return;
  }
  if (trouver(d)) { reveler(); return; }
  $('r-bien').textContent = d.adresse ?? 'Le bien de votre annonce';
  $('r-offre').textContent = o.offre > 1 ? `${o.nom}, ${lUn(o)}` : o.nom;
  $('r-total').textContent = euros(o.total);
  $('payer').textContent = `Payer ${euros(o.total)}`;
  $('erreur').textContent = '';
  montrer('commande');
}

function reveler() {
  const { offre, repondu } = trouver(d);
  document.title = 'Le paiement n’est pas encore ouvert · Previo';
  $('fait-seul').hidden = offre < 2;
  $('voir').href = lienRapport(d);
  $('q-prix').textContent = offre > 1 ? `${OFFRES[offre].nom} pour ${euros(OFFRES[offre].total)}, ${lUn(OFFRES[offre])}. Facultatif.` : `${euros(OFFRES[offre].total)} le rapport. Facultatif.`;
  $('question').hidden = Boolean(repondu);
  $('merci').textContent = '';
  montrer('fait');
}

$('form').addEventListener('change', (e) => {
  $('erreur').textContent = '';
  mesurer('moyen_choisi', { moyen: e.target.value, offre: o.offre, prix: o.total });
});

let clic = -Infinity;
$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  if ($('commande').hidden) return;
  const moyen = new FormData($('form')).get('moyen');
  if (!moyen) {
    $('erreur').textContent = 'Choisissez un moyen de paiement.';
    $('form').querySelector('input').focus();
    return;
  }
  clic = e.timeStamp;
  const { offre, total: prix } = o;
  mesurer('payer_clic', { offre, prix, moyen });
  debloquer(d, offre);
  reveler();
  scrollTo(0, 0);
  $('t-fait').focus({ preventScroll: true });
  mesurer('revelation_vue', { offre, prix });
});
// Le second clic d'un double clic ne doit ni quitter cette page avant lecture, ni répondre à la question.
for (const type of ['mousedown', 'click']) {
  document.addEventListener(type, (e) => {
    if (e.timeStamp - clic < 700) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
}

$('question').addEventListener('click', (e) => {
  const reponse = e.target.closest?.('[data-reponse]')?.dataset.reponse;
  const x = trouver(d);
  if (!reponse || !x || x.repondu) return;
  noter(d, { repondu: true });
  mesurer('reponse_prix', { reponse, offre: x.offre, prix: OFFRES[x.offre].total });
  $('question').hidden = true;
  $('merci').textContent = 'Merci pour votre réponse.';
  $('merci').focus();
});

addEventListener('hashchange', peindre);
addEventListener('pageshow', (e) => { if (e.persisted) peindre(); });
peindre();
