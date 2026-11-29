// Les textes officiels cités par la lecture du contrat, un par thème, tous relus le 29/11/2026 à ces adresses.
// Un thème sans règle relue n'en cite aucune. `le` : date de vérification affichée par la page officielle.

export const RELU = '29/11/2026';
const SP = 'https://www.service-public.gouv.fr/particuliers/vosdroits/';
const LOI = 'https://www.legifrance.gouv.fr/codes/';
const f = (page, le) => ({ t: `service-public, ${page}`, u: SP + page, le });

const PROMESSE = f('F2965', '10/04/2026');
const L271 = `${LOI}section_lc/LEGITEXT000006074096/LEGISCTA000006176357/`; // art. L271-1 à L271-3
const L313 = `${LOI}section_lc/LEGITEXT000006069565/LEGISCTA000032222275/`; // art. L313-40 à L313-45, en vigueur depuis le 01/07/2016

export const SOURCES_CONTRAT = {
  type: [PROMESSE],
  retractation: [PROMESSE, { t: 'Code de la construction et de l’habitation, art. L271-1', u: L271 }],
  argent: [PROMESSE, { t: 'Code de la construction et de l’habitation, art. L271-2', u: L271 }],
  pret: [f('F188', '24/08/2026'), { t: 'Code de la consommation, art. L313-40 à L313-42', u: L313 }],
  penale: [{ t: 'Code civil, art. 1231-5', u: `${LOI}article_lc/LEGIARTI000032010131` }],
  vices: [{ t: 'Code civil, art. 1641', u: `${LOI}article_lc/LEGIARTI000006441924` }, { t: 'art. 1643', u: `${LOI}article_lc/LEGIARTI000006441953` }],
  occupation: [f('F32001', '01/01/2026'), { t: 'Code civil, art. 1743', u: `${LOI}article_lc/LEGIARTI000020616195` }],
  proprietaires: [f('F1296', '16/04/2026')],
  servitudes: [{ t: 'Code civil, art. 637', u: `${LOI}id/LEGISCTA000006117907/` }],
  travaux: [f('F642', '25/02/2026'), f('F1997', '07/07/2026')],
  ouvrage: [f('F2032', '17/09/2026')],
  preemption: [f('F16', '23/12/2025')],
  copropriete: [f('F2604', '21/08/2025')],
  frais: [f('F17701', '05/08/2026')],
};
