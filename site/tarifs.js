import { OFFRES, lienCommande, lienRapport, lireDemande, mesurer, trouver } from './guichet.js';

const $ = (id) => document.getElementById(id);

function peindre() {
  const d = lireDemande();
  $('retour').hidden = !d;
  if (d) $('retour-lien').href = lienRapport(d);
  $('pour').textContent = !d ? 'L’aperçu est gratuit : commencez par l’adresse du bien.'
    : `${d.annonce ? 'Pour le rapport de votre annonce.' : `Pour le rapport : ${d.adresse}.`}${trouver(d) ? ' Il est déjà débloqué dans cet onglet.' : ''}`;
  for (const a of document.querySelectorAll('[data-offre]')) {
    const o = OFFRES[a.dataset.offre];
    a.href = d ? lienCommande(d, o) : './';
    a.textContent = d ? `Choisir ${o.nom}` : 'Choisir une adresse';
  }
}

document.addEventListener('click', (e) => {
  const o = OFFRES[e.target.closest?.('[data-offre]')?.dataset.offre];
  if (o && lireDemande()) mesurer('offre_choisie', { offre: o.offre, prix: o.total });
});
$('devis').hidden = false;
$('devis').addEventListener('click', () => {
  if (!$('devis-etat').textContent) mesurer('offre_choisie', { offre: 'pro' });
  $('devis-etat').textContent = 'Les devis ne sont pas encore ouverts : rien n’est envoyé, rien n’est enregistré.';
});
addEventListener('hashchange', peindre);
addEventListener('pageshow', (e) => { if (e.persisted) peindre(); });
peindre();
mesurer('tarifs_vus');
