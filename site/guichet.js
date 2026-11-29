// Faux guichet : il mesure l'envie de payer. Rien n'est vendu, aucune donnée de paiement n'est demandée.
// Le verrou n'est qu'un affichage : les données du rapport sont publiques et déjà dans le navigateur.
import { fragmentAdresse, fragmentLien, lireFragment } from './rapport-fragment.js';

/** Prix en euros : `unite` par rapport, `total` pour l'offre. */
export const OFFRES = {
  1: { offre: 1, nom: '1 rapport', unite: 32.99, total: 32.99 },
  2: { offre: 2, nom: '2 rapports', unite: 21.99, total: 43.98 },
  3: { offre: 3, nom: '3 rapports', unite: 19.99, total: 59.97 },
};
export const euros = (n) => `${n.toFixed(2).replace('.', ',')} €`;

// --- Mesure : ni adresse, ni texte saisi. Sans mesure.js, rien ne se passe. ---
const MODULE = './mesure.js';
const module = import(MODULE).catch(() => null);
let pret = null;
module.then((m) => { pret = m; });
/** À n'appeler qu'avec offre, prix, moyen, reponse, rang. */
export function mesurer(nom, props = {}) {
  const dire = (m) => { try { Promise.resolve(m?.mesurer?.(nom, props)).catch(() => {}); } catch { /* la mesure ne gêne jamais la page */ } };
  if (pret) dire(pret); else module.then(dire); // tout de suite si possible : un lien peut quitter la page
}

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
    return Array.isArray(lu) ? lu.filter((x) => typeof x?.cle === 'string' && OFFRES[x.offre]) : [];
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
