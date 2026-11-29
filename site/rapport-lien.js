// Un lien d'annonce n'est lu que dans ce qu'il contient : la page de l'annonce n'est jamais appelée.

// « .example » est réservé : aucun site n'y existe, l'exemple de l'accueil ne désigne aucune annonce.
export const EXEMPLE = 'd’exemple';
const SITES = [['leboncoin.fr', 'Leboncoin'], ['seloger.com', 'SeLoger'], ['pap.fr', 'PAP'], ['bienici.com', 'Bien’ici'], ['logic-immo.com', 'Logic-Immo'], ['lefigaro.fr', 'Figaro Immobilier'], ['orpi.com', 'Orpi'], ['century21.fr', 'Century 21'], ['laforet.com', 'Laforêt'], ['iadfrance.fr', 'iad'], ['safti.fr', 'Safti'], ['meilleursagents.com', 'Meilleurs Agents'], ['paruvendu.fr', 'ParuVendu'], ['ouestfrance-immo.com', 'Ouest-France Immo'], ['annonce.example', EXEMPLE]];

// Avec ou sans « https:// ». Une adresse postale ne ressemble jamais à un lien : elle contient des espaces.
export const estLien = (texte) => /^(https?:\/\/|www\.)/i.test(texte.trim())
  || /^[a-z0-9-]+(\.[a-z0-9-]+)+\/\S*$/i.test(texte.trim());

/** Ce que dit le lien : { site, type, ville, cp, departement, reference }. null s'il n'est pas lisible. */
export function lireLien(texte) {
  let url, chemin;
  try {
    const brut = texte.trim();
    url = new URL(/^https?:\/\//i.test(brut) ? brut : `https://${brut}`);
    chemin = decodeURIComponent(`${url.pathname}${url.search}`).toLowerCase();
  } catch { return null; }
  if (!/^https?:$/.test(url.protocol) || !url.hostname.includes('.')) return null;
  const hote = url.hostname.replace(/^www\./, '');
  const site = SITES.find(([h]) => hote === h || hote.endsWith(`.${h}`))?.[1] ?? hote.slice(0, 60);
  const type = /maison|villa|pavillon/.test(chemin) ? 'maison' : /appartement|studio|duplex|loft/.test(chemin) ? 'appartement' : null;

  let ville = null, cp = null, departement = null, m;
  const NOM = "([a-zà-ÿ][a-zà-ÿ0-9']*(?:-[a-zà-ÿ0-9']+)*)"; // « paris-17eme » compris
  if ((m = chemin.match(new RegExp(`${NOM}-(\\d{5})(?!\\d)`)))) [, ville, cp] = m;
  else if ((m = chemin.match(new RegExp(`/${NOM}-(\\d{2}|2a|2b)(?=/|$)`)))) [, ville, departement] = m;
  else if ((m = chemin.match(new RegExp(`/(?:vente|achat)/${NOM}/(?:maison|appartement)`)))) [, ville] = m;
  if (ville) ville = ville.replace(/^((maison|appartement|villa|vente|achat|annonces?|immobilier|a|t\d|f\d)-)+/, '').replace(/-/g, ' ').trim();
  if (ville && ville.length < 2) ville = null;

  const nombres = (chemin.match(/\d{6,15}/g) ?? []).filter((n) => n !== cp);
  return { site, type, ville, cp, departement, reference: nombres.at(-1) ?? null };
}
