// Reconnaît les documents, page par page : un seul PDF contient souvent tout le dossier de diagnostics.

export const sansAccents = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘`´]/g, "'").replace(/œ/g, 'oe');

// Motifs sur le texte sans accents. L'ordre départage deux titres sur la même ligne.
export const TYPES = [
  { cle: 'contrat', titre: 'Compromis ou promesse', motif: /compromis de vente|promesse (unilaterale |synallagmatique )?de vente/ },
  { cle: 'audit', titre: 'Audit énergétique', motif: /audit energetique/ },
  { cle: 'bruit', titre: 'Diagnostic bruit', motif: /nuisances? sonores? aeriennes?|diagnostic bruit|plan d'exposition au bruit/ },
  { cle: 'erp', titre: 'État des risques', motif: /etat des (risques|servitudes)/ },
  { cle: 'plomb', titre: 'Constat plomb (CREP)', motif: /constat de risque d'exposition au plomb|\bcrep\b/ },
  { cle: 'amiante', titre: 'Repérage amiante', motif: /(reperage|presence ou (l')?absence|recherche)[^.]{0,80}amiante|(rapport|diagnostic|dossier|constat)[^.]{0,40}amiante/ },
  { cle: 'elec', titre: 'Diagnostic électricité', motif: /(etat|diagnostic)[^.]{0,30}installations? (interieures? )?(d'electricite|electriques?)|diagnostic electri/ },
  { cle: 'gaz', titre: 'Diagnostic gaz', motif: /(etat|diagnostic)[^.]{0,30}installations? (interieures? )?de gaz|diagnostic gaz/ },
  { cle: 'termites', titre: 'Termites', motif: /presence (ou absence )?de termites|(etat|diagnostic|rapport)[^.]{0,40}termites/ },
  { cle: 'merule', titre: 'Mérule', motif: /merules?/ },
  { cle: 'assain', titre: 'Assainissement', motif: /(controle|diagnostic|rapport)[^.]{0,50}(assainissement|raccordement)|assainissement non collectif|\bspanc\b/ },
  { cle: 'carnet', titre: 'Carnet d’information du logement', motif: /carnet d'information du logement/ },
  { cle: 'dpe', titre: 'DPE', motif: /diagnostic de performance energetique|^dpe\b|\bdpe (logement|maison|appartement)/ },
  { cle: 'sol', titre: 'Étude de sol', motif: /etude (de sol|geotechnique)/ },
];
export const TITRES = Object.fromEntries(TYPES.map((t) => [t.cle, t.titre]));
/** Reconnus, mais dont le contenu n'est pas analysé ici. */
export const NON_ANALYSES = new Set(['sol', 'carnet']);
/** Toujours dans le tableau, déposés ou non. Les autres n'y sont que déposés. */
export const ATTENDUS = ['erp', 'plomb', 'elec', 'amiante', 'dpe', 'audit', 'gaz', 'termites', 'assain'];

// Le contrat se reconnaît à part (documents-contrat-lecture.js) : beaucoup de diagnostics citent la promesse de vente.
const SANS_CONTRAT = TYPES.filter((t) => t.cle !== 'contrat');
const CITES = 4; // une page qui nomme quatre documents ou plus est un sommaire

function typesCites(lignes) {
  return new Set(lignes.flatMap((l) => TYPES.filter((t) => t.motif.test(sansAccents(l.t))).map((t) => t.cle)));
}

// Le titre est dans le haut de la page. Deux lignes sont lues ensemble : un titre est souvent coupé.
function typePage(lignes) {
  if (typesCites(lignes.slice(0, 40)).size >= CITES) return 'sommaire';
  const haut = lignes.slice(0, 12).map((l) => sansAccents(l.t));
  for (let i = 0; i < haut.length; i++) {
    if (haut[i].length > 160) continue;
    const seule = SANS_CONTRAT.find((t) => t.motif.test(haut[i]));
    if (seule) return seule.cle;
    const suite = haut[i + 1];
    if (suite && haut[i].length + suite.length <= 160 && !SANS_CONTRAT.some((t) => t.motif.test(suite))) {
      const deux = SANS_CONTRAT.find((t) => t.motif.test(`${haut[i]} ${suite}`));
      if (deux) return deux.cle;
    }
  }
  return null;
}

/**
 * Découpe un document lu en pièces, une par type. Une page sans titre suit la précédente.
 * Rend [{ type, pages, lignes: [{ p, t, doute }] }], vide si rien n'est reconnu.
 */
export function pieces(lecture, force = null) {
  const trouvees = new Map();
  const ajouter = (type, page) => {
    if (!trouvees.has(type)) trouvees.set(type, { type, pages: [], lignes: [] });
    const piece = trouvees.get(type);
    piece.pages.push(page);
    piece.lignes.push(...page.lignes.map((l) => ({ p: page.n, t: l.t, doute: l.doute })));
  };
  let courant = force;
  for (const page of lecture.pages) {
    const vu = force ?? typePage(page.lignes);
    if (vu === 'sommaire') { courant = null; continue; }
    courant = vu ?? courant;
    if (courant) ajouter(courant, page);
  }
  return [...trouvees.values()];
}
