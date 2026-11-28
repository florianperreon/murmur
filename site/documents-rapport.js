import { monter } from './documents.js';
import { surDossier } from './rapport-dossier.js';

// La partie « Vos documents » du rapport. Les contrôles suivent le bien affiché.
let docs = null;
surDossier((dossier) => {
  docs ??= monter(document.getElementById('documents'), { titre: 'Vos documents' });
  docs.majDossier(dossier);
});
