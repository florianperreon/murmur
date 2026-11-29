// Faux guichet : il mesure l'envie de payer. Rien n'est vendu, aucune donnée de paiement n'est demandée.
// Le verrou n'est qu'un affichage : les données du rapport sont publiques et déjà dans le navigateur.
import { fragmentAdresse, fragmentLien, lireFragment } from './rapport-fragment.js';

export { mesurer } from './mesure.js'; // ni adresse, ni texte saisi : ce qui n'est pas dans sa liste ne part pas

// Seul endroit des scripts de page où vivent les offres : nombre de rapports → prix total en euros. Le serveur a le sien,
// PRIX (supabase/functions/_shared/offres.ts) ; `just check` refuse un écart, ou un prix absent de tarifs.html ou legal.html.
const TOTAUX = { 1: 1.99, 3: 4.99, 10: 9.99 };
/** Prix en euros : `total` pour l'offre, `unite` par rapport, arrondi au centime (`rond` : sans reste). */
export const OFFRES = Object.fromEntries(Object.entries(TOTAUX).map(([cle, total]) => {
  const offre = Number(cle);
  const cents = Math.round(total * 100);
  return [cle, { offre, nom: `${cle} rapport${offre > 1 ? 's' : ''}`, unite: Math.round(cents / offre) / 100, rond: cents % offre === 0, total }];
}));
export const euros = (n) => `${n.toFixed(2).replace('.', ',')} €`;
export const lUn = ({ unite, rond }) => `${rond ? '' : 'environ '}${euros(unite)} l’un`;

// --- Le bien demandé, toujours dans le fragment ---
/** `bien` est celui trouvé par le rapport ; une annonce garde son lien. */
export const demandeDe = (demande, bien) => (demande.annonce ? { annonce: demande.annonce } : { adresse: bien.libelle, id: bien.id, echelle: bien.echelle, type: bien.type });
const fragment = (d) => (d.annonce ? fragmentLien(d.annonce) : fragmentAdresse({ ...d, libelle: d.adresse }));
export const lireDemande = () => lireFragment(location.hash);
export const lireOffre = () => OFFRES[new URLSearchParams(location.hash.slice(1)).get('offre')] ?? null;
export const lienTarifs = (d) => `tarifs.html${d ? `#${fragment(d)}` : ''}`;
export const lienCommande = (d, { offre }) => `commande.html#${fragment(d)}&offre=${offre}`;
// Le navigateur refuse le stockage : l'accord passe dans le lien, pour tenir ce qui est annoncé.
export const lienRapport = (d) => `rapport.html#${fragment(d)}${!stockage() && trouver(d) ? '&offert=1' : ''}`;

// --- Rapports débloqués dans cet onglet : [{ cle, offre, vu, repondu }] ---
const CLE = 'guichet';
let memoire = [];
function stockage() {
  try { sessionStorage.setItem(`${CLE}:essai`, '1'); sessionStorage.removeItem(`${CLE}:essai`); return true; } catch { return false; }
}
function lire() {
  try {
    const lu = JSON.parse(sessionStorage.getItem(CLE) ?? '[]');
    // Une offre retirée depuis : le rapport reste ouvert jusqu'à la fermeture de l'onglet, sans être compté à un autre prix.
    return Array.isArray(lu) ? lu.filter((x) => typeof x?.cle === 'string' && x.offre > 0).map((x) => (OFFRES[x.offre] ? x : { ...x, offre: 1, vu: true, repondu: true })) : [];
  } catch { return memoire; }
}
function garder(liste) {
  memoire = liste;
  try { sessionStorage.setItem(CLE, JSON.stringify(liste)); } catch { /* refusé : voir lienRapport */ }
}
const cles = (d) => (d.annonce ? [`annonce ${d.annonce}`] : [d.id && `id ${d.id}`, `adresse ${d.adresse.toLowerCase()}`].filter(Boolean));

/** { cle, offre, vu, repondu } si le rapport de ce bien est débloqué, sinon undefined. */
export const trouver = (d) => lire().find((x) => cles(d).includes(x.cle));
export function debloquer(d, offre) {
  if (!trouver(d)) garder([...lire(), { cle: cles(d)[0], offre }]);
}
export function noter(d, champs) {
  const x = trouver(d);
  if (x) garder(lire().map((y) => (y.cle === x.cle ? { ...y, ...champs } : y)));
}
/** Rapport ouvert par un lien de retour, dans un navigateur qui refuse le stockage. */
export function accepterLien(d) {
  if (!stockage() && new URLSearchParams(location.hash.slice(1)).get('offert') === '1') debloquer(d, 1);
}
