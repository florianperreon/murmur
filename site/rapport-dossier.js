// Le dossier du bien affiché, pour les autres modules (documents du vendeur). Une seule instance.

const VIDE = {
  pret: false,        // vrai quand toutes les sources ont répondu ou échoué
  libelle: '',        // ce qui est affiché en titre
  adresse: null,      // adresse avec numéro, sinon null
  id: null,           // identifiant de la Base adresse nationale
  echelle: null,      // 'adresse', 'rue' ou 'commune'
  lat: null, lon: null,
  commune: '', codeCommune: null,
  parcelle: null,     // { idu, section, numero }
  annee: null,        // année de construction
  type: null,         // 'maison' ou 'appartement'
  dpe: null,          // { numero, etiquette, ges, etabli, finValidite, surface, certain }
  chapitres: [],      // du plus grave au moins grave, voir rapport-chapitres.js
};
export const dossier = { ...VIDE };

const abonnes = new Set();

/** Appelle `fn(dossier)` tout de suite, puis à chaque changement. Rend la fonction qui désabonne. */
export function surDossier(fn) {
  abonnes.add(fn);
  prevenir(fn);
  return () => abonnes.delete(fn);
}

function prevenir(fn) {
  try { fn(dossier); } catch (e) { console.error(e); } // un abonné en panne ne gêne pas le rapport
}

/** Remplace le dossier. Les champs absents reprennent leur valeur vide. */
export function publierDossier(champs = {}) {
  Object.assign(dossier, VIDE, champs);
  abonnes.forEach(prevenir);
}
