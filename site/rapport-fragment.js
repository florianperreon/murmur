// Le bien demandé, écrit dans le fragment de l'adresse web (#…), jamais dans la requête.
// Le fragment est une saisie libre : rien n'y est cru, l'adresse est toujours recherchée à nouveau.

const ECHELLES = ['adresse', 'rue', 'commune'];
const TYPES = ['maison', 'appartement'];

// Lus dans une annonce. Hors bornes, ou mal écrits : oubliés.
const entre = (v, min, max) => (/^\d{1,8}(\.\d{1,2})?$/.test(String(v ?? '')) && +v >= min && +v <= max ? +v : null);
const lirePrix = (v) => (Number.isInteger(entre(v, 10000, 20000000)) ? +v : null);
const lireSurface = (v) => entre(v, 9, 1000);

export const fragmentAdresse = ({ libelle, id, echelle, type, prix, surface }) => new URLSearchParams({
  adresse: libelle, ...(id && { id }), ...(echelle && { echelle }), ...(type && { type }),
  ...(lirePrix(prix) && { prix }), ...(lireSurface(surface) && { surface }),
}).toString();

export const fragmentLien = (lien) => new URLSearchParams({ annonce: lien.trim().slice(0, 1000) }).toString();

/** { adresse, id, echelle, type, prix, surface } ou { annonce } ; null si le fragment ne demande rien. */
export function lireFragment(fragment) {
  const p = new URLSearchParams(fragment.replace(/^#/, ''));
  const vers = /^[a-z-]{1,40}$/.test(p.get('vers') ?? '') ? p.get('vers') : null;
  const adresse = (p.get('adresse') ?? '').trim().slice(0, 200);
  if (adresse.length >= 3) {
    return {
      adresse, vers,
      id: /^[0-9A-Za-z_]{1,40}$/.test(p.get('id') ?? '') ? p.get('id') : null,
      echelle: ECHELLES.includes(p.get('echelle')) ? p.get('echelle') : null,
      type: TYPES.includes(p.get('type')) ? p.get('type') : null,
      prix: lirePrix(p.get('prix')),
      surface: lireSurface(p.get('surface')),
    };
  }
  const annonce = (p.get('annonce') ?? '').trim().slice(0, 1000);
  return annonce ? { annonce, vers } : null;
}
