import { monter } from './documents.js';
import { dossier, surDossier } from './rapport-dossier.js';
import { documentsLus } from './rapport-visite.js';
import { documentsDansNav } from './rapport-nav.js';
import { proprietaire, surProfil } from './profil.js';

// La partie « Vos documents » du rapport. Les contrôles suivent le bien affiché ; la liste de visite, ce qui est lu.
let docs = null;
surDossier((d) => {
  docs ??= monter(document.getElementById('documents'), { titre: 'Vos documents', contrat: () => !proprietaire(), surAnalyse: (lu) => { documentsLus(lu); documentsDansNav(lu); } });
  docs.majDossier(d);
});
surProfil(() => docs?.majDossier(dossier));
const rapport = document.getElementById('rapport');
const suivre = () => docs.apercu(rapport.classList.contains('apercu'));
new MutationObserver(suivre).observe(rapport, { attributes: true, attributeFilter: ['class'] });
suivre();
