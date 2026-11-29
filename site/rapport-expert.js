// L'encart « Expert » du rapport : un e-mail préparé, que la personne relit et envoie. Réductible ; rien n'est gardé.
import { lienContact, montrerAdresse } from './contact.js';
import { surDossier } from './rapport-dossier.js';

const encart = document.getElementById('encart');
const lien = encart.querySelector('a'), bouton = encart.querySelector('button');

surDossier((d) => {
  const href = d.pret ? lienContact({
    sujet: 'Previo : mise en relation avec un expert',
    lignes: ['Bonjour,', '', 'Je souhaite être mis en relation avec un expert.', '', `Logement : ${d.libelle}`, '', 'Ce que je veux faire regarder : ', 'Mes disponibilités : ', 'Mon téléphone : '],
  }) : '';
  encart.hidden = !href;
  if (href) lien.href = href;
});
montrerAdresse(document.getElementById('adresse-equipe')); // au bas du rapport : l'encart n'a pas la place

bouton.addEventListener('click', () => {
  const reduit = encart.classList.toggle('reduit');
  bouton.setAttribute('aria-expanded', String(!reduit));
  bouton.setAttribute('aria-label', reduit ? 'Afficher l’encart : consulter un spécialiste' : 'Réduire l’encart');
  lien.inert = reduit;
  if (!reduit) lien.focus();
});
new ResizeObserver(() => document.documentElement.style.setProperty('--h-encart', `${encart.offsetHeight}px`)).observe(encart);
