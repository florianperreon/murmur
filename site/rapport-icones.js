// Icônes du rapport, reprises de la maquette : un tracé par icône, sur une grille de 24.
const TRACES = {
  sol: 'M3 15c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5M3 19c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5M3 10h18M3 6h18',
  murs: 'M3 5h18v14H3zM3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19',
  toiture: 'M2 12L12 4l10 8M5 10v10h14V10',
  fenetres: 'M4 3h16v18H4zM12 3v18M4 12h16',
  electricite: 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4',
  chauffage: 'M12 3c3 4 5 6 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3 1-5.5 1-8.5z',
  aeration: 'M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7',
  'plomb-amiante': 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3M7.5 15h9',
  'eaux-usees': 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  energie: 'M13 3L5 13.5h6L10 21l8-10.5h-6z',
  commune: 'M3 21h18M5 21V10M19 21V10M9 21v-6h6v6M2 10l10-6 10 6',
  type: 'M4 11l8-7 8 7v9H4z',
  annee: 'M4 5.5h16V20H4zM4 10h16M8.5 3v5M15.5 3v5',
  surface: 'M4.5 4.5h15v15h-15zM4.5 10.5h6v-6',
  dpe: 'M4 6h9M4 12h12M4 18h16',
  cadenas: 'M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3',
};
const SVG = 'http://www.w3.org/2000/svg';

export function tracer(balise, attributs, ...enfants) {
  const e = document.createElementNS(SVG, balise);
  for (const [nom, valeur] of Object.entries(attributs)) e.setAttribute(nom, valeur);
  e.append(...enfants);
  return e;
}
export const icone = (nom) => tracer('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'icone' }, tracer('path', { d: TRACES[nom] ?? '' }));
