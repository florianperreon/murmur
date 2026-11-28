import { monter } from './documents.js';
import { surDossier } from './rapport-dossier.js';
import { documentsLus } from './rapport-visite.js';

// La partie « Vos documents » du rapport. Les contrôles suivent le bien affiché ; la liste de visite, ce qui est lu.
let docs = null;
surDossier((dossier) => {
  docs ??= monter(document.getElementById('documents'), { titre: 'Vos documents', surAnalyse: documentsLus });
  docs.majDossier(dossier);
});
