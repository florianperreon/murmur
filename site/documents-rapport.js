import { monter } from './documents.js';
import { surDossier } from './rapport-dossier.js';
import { documentsLus } from './rapport-visite.js';
import { documentsDansNav } from './rapport-nav.js';

// La partie « Vos documents » du rapport. Les contrôles suivent le bien affiché ; la liste de visite, ce qui est lu.
let docs = null;
surDossier((dossier) => {
  docs ??= monter(document.getElementById('documents'), { titre: 'Vos documents', surAnalyse: (lu) => { documentsLus(lu); documentsDansNav(lu); } });
  docs.majDossier(dossier);
});
const rapport = document.getElementById('rapport');
const suivre = () => docs.apercu(rapport.classList.contains('apercu'));
new MutationObserver(suivre).observe(rapport, { attributes: true, attributeFilter: ['class'] });
suivre();
