// L'encart « Expert » de l'accueil et du rapport : un e-mail préparé, que la personne relit et envoie. Réductible ; rien
// n'est gardé. Son balisage est ici, pour les deux pages, et se place après le pied.
import { lienContact, montrerAdresse } from './contact.js';
import { surDossier } from './rapport-dossier.js';

const encart = document.createElement('aside');
Object.assign(encart, { id: 'encart', className: 'encart', hidden: true });
encart.setAttribute('aria-label', 'Consulter un spécialiste');
encart.innerHTML = `
  <a target="_blank" rel="noopener">
    <span class="ex-pastille"><svg class="ex-dessin" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><defs><linearGradient id="ex-deg" gradientUnits="userSpaceOnUse" x1="0" y1="114" x2="0" y2="28"><stop offset="0" stop-color="#21a3bc"/><stop offset="0.2" stop-color="#1dc5ae"/><stop offset="0.45" stop-color="#95db6c"/><stop offset="0.66" stop-color="#ffd24b"/><stop offset="0.82" stop-color="#ffa14c"/><stop offset="1" stop-color="#fd7837"/></linearGradient><clipPath id="ex-disque"><circle cx="60" cy="60" r="51"/></clipPath><clipPath id="ex-buste"><path d="M12 124 C13 103 29 91.5 51 86.5 L60 116 L69 86.5 C91 91.5 107 103 108 124 Z"/></clipPath></defs><circle cx="60" cy="60" r="57" fill="#0b1423"/><circle cx="60" cy="60" r="56.5" fill="none" stroke="url(#ex-deg)" stroke-width="3"/><circle cx="60" cy="60" r="51.5" fill="none" stroke="url(#ex-deg)" stroke-width="1.4" stroke-linecap="round" pathLength="96" stroke-dasharray="0.001 1" opacity=".75"/><g clip-path="url(#ex-disque)" fill="none" stroke="url(#ex-deg)" stroke-linecap="round" stroke-linejoin="round"><g clip-path="url(#ex-buste)"><path d="M-40 126 L4 84 M-33.5 126 L10.5 84 M-27 126 L17 84 M-20.5 126 L23.5 84 M-14 126 L30 84 M-7.5 126 L36.5 84 M-1 126 L43 84 M5.5 126 L49.5 84 M12 126 L56 84 M18.5 126 L62.5 84 M25 126 L69 84 M31.5 126 L75.5 84 M38 126 L82 84 M44.5 126 L88.5 84 M51 126 L95 84 M57.5 126 L101.5 84 M64 126 L108 84 M70.5 126 L114.5 84 M77 126 L121 84 M83.5 126 L127.5 84 M90 126 L134 84 M96.5 126 L140.5 84 M103 126 L147 84 M109.5 126 L153.5 84" stroke-width="1.6"/></g><path d="M12 124 C13 103 29 91.5 51 86.5 L60 116 L69 86.5 C91 91.5 107 103 108 124" stroke-width="2.6"/><path d="M57.4 89 H62.6 L61.6 93 H58.4 Z M58.4 93 L56.9 102 L60 105.5 L63.1 102 L61.6 93" stroke-width="1.8"/><path d="M54.5 74.5 V84 L57.4 89 M65.5 74.5 V84 L62.6 89" stroke-width="2.4"/><g class="ex-tete"><path d="M44.5 51.5 C44.5 66 51 76.5 60 76.5 C69 76.5 75.5 66 75.5 51.5" stroke-width="2.6"/><path d="M44.6 57.5 C41.2 57 40.6 65 45 65.5 M75.4 57.5 C78.8 57 79.4 65 75 65.5" stroke-width="2.2"/><path d="M56 28.8 C54.6 35 54.4 43 54.8 50.5 M64 28.8 C65.4 35 65.6 43 65.2 50.5" stroke-width="1.8"/><path d="M42 50 C42 36.5 50 28 60 28 C70.5 28 78 36.5 78 50" stroke-width="2.6"/><path class="ex-sourcils" d="M50.8 55 Q54 53.4 57.2 54.8 M62.8 54.8 Q66 53.4 69.2 55" stroke-width="1.8"/><path d="M36.5 50 Q60 55.5 83.5 50" stroke-width="3"/><g class="ex-yeux" fill="url(#ex-deg)" stroke="none"><circle cx="54" cy="59.8" r="2.1"/><circle cx="66" cy="59.8" r="2.1"/></g><path class="ex-yeux-joie" d="M51 61.2 Q54 56.8 57 61.2 M63 61.2 Q66 56.8 69 61.2" stroke-width="2.2"/><path class="ex-bouche" d="M52.5 66.2 Q60 76 67.5 66.2 Z" stroke-width="2.2" fill="url(#ex-deg)" fill-opacity=".22"/></g><path class="ex-plus ex-plus-1" d="M22 42 H30 M26 38 V46" stroke-width="2"/><path class="ex-plus ex-plus-2" d="M89.4 37 H98.6 M94 32.4 V41.6" stroke-width="2"/><path class="ex-plus ex-plus-3" d="M96 65 H102 M99 62 V68" stroke-width="2"/><path class="ex-plus ex-plus-4" d="M18.2 68 H23.8 M21 65.2 V70.8" stroke-width="2"/></g></svg></span>
    <div class="ex-texte"><b>Consulter un spécialiste</b><ul><li><b aria-hidden="true">+</b><span class="ex-dit">plus </span>une visite sur place</li><li><b aria-hidden="true">+</b><span class="ex-dit">plus </span>un avis de professionnel</li><li><b aria-hidden="true">+</b><span class="ex-dit">plus </span>de sécurité avant de décider</li></ul><small>E-mail prêt, à envoyer vous-même</small></div>
    <span class="ex-fleche"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 9h11M10 4.5 14.5 9 10 13.5"/></svg></span>
  </a>
  <button type="button" aria-expanded="true" aria-label="Réduire l’encart"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5 8 10.5 12 6.5"/></svg></button>
`;
document.querySelector('footer').after(encart);
const lien = encart.querySelector('a'), bouton = encart.querySelector('button');

// `logement` : ce que le rapport affiche, ou rien sur l'accueil.
function proposer(logement) {
  const href = lienContact({
    sujet: 'Previo : mise en relation avec un expert',
    lignes: ['Bonjour,', '', 'Je souhaite être mis en relation avec un expert.', '', ...(logement ? [`Logement : ${logement}`, ''] : []), 'Ce que je veux faire regarder : ', 'Mes disponibilités : ', 'Mon téléphone : '],
  });
  encart.hidden = !href;
  if (href) lien.href = href;
}
if (document.body.classList.contains('page-rapport')) {
  surDossier((d) => { if (d.pret) proposer(d.libelle); else encart.hidden = true; });
} else {
  // Petit écran : pas avant que la recherche soit dépassée, pour ne pas cacher « Voir le bien » (rapport-expert.css).
  encart.classList.add('attend');
  // Tout ce qui est plus bas que l'écran compte comme vu : un saut d'un bout à l'autre de la page n'est pas manqué.
  new IntersectionObserver((l) => encart.classList.toggle('attend', l.at(-1).isIntersecting), { rootMargin: '0px 0px 1000000px 0px' }).observe(document.querySelector('form.cherche'));
  proposer();
}
montrerAdresse(document.getElementById('adresse-equipe')); // au bas de la page : l'encart n'a pas la place

bouton.addEventListener('click', () => {
  const reduit = encart.classList.toggle('reduit');
  bouton.setAttribute('aria-expanded', String(!reduit));
  bouton.setAttribute('aria-label', reduit ? 'Afficher l’encart : consulter un spécialiste' : 'Réduire l’encart');
  lien.inert = reduit;
  if (!reduit) lien.focus();
});
new ResizeObserver(() => document.documentElement.style.setProperty('--h-encart', `${encart.offsetHeight}px`)).observe(encart);
