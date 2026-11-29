import './profil.js';
import { lienContact, montrerAdresse } from './contact.js';
import { OFFRES, lienCommande, lienRapport, lireDemande, mesurer, trouver } from './guichet.js';

const $ = (id) => document.getElementById(id);

function peindre() {
  const d = lireDemande();
  $('retour').hidden = !d;
  if (d) $('retour-lien').href = lienRapport(d);
  $('pour').textContent = !d ? 'L’aperçu est gratuit : commencez par l’adresse du bien.'
    : `${d.annonce ? 'Pour le rapport de votre annonce.' : `Pour le rapport : ${d.adresse}.`}${trouver(d) ? ' Il est déjà débloqué dans cet onglet.' : ''}`;
  $('apercu').href = d ? lienRapport(d) : './';
  $('apercu').textContent = !d ? 'Choisir une adresse' : trouver(d) ? 'Voir le rapport' : 'Voir l’aperçu';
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
const devis = lienContact({
  sujet: 'Previo : demande de devis pro',
  lignes: ['Bonjour,', '', 'Je souhaite recevoir un devis pour l’offre professionnels de Previo.', '',
    'Profession (agent immobilier, notaire, courtier…) : ', 'Société : ', 'Nombre de rapports par mois : ', 'Téléphone : '],
});
$('devis').href = devis;
$('devis').hidden = $('devis-note').hidden = !devis;
montrerAdresse($('devis-adresse'));
// Le clic, une fois par page : ni le message, ni son envoi ne sont connus du site.
$('devis').addEventListener('click', () => mesurer('offre_choisie', { offre: 'pro' }), { once: true });
addEventListener('hashchange', peindre);
addEventListener('pageshow', (e) => { if (e.persisted) peindre(); });
peindre();
mesurer('tarifs_vus');
