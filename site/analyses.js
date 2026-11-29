// Analyses enregistrées dans le compte : l'adresse et le nombre de points, jamais le rapport ni un document.
// Aucun DOM. La base réserve chaque ligne à son propriétaire (schema.sql, ANALYSES).
// Toute erreur levée a un message français affichable et un `code` : 'deconnecte', 'limite', 'session',
// 'reseau' ou 'serveur'.
import { deconnecter, pret, supabase, utilisateur } from './session.js';
import { fragmentAdresse } from './rapport-fragment.js';

export const MAX = 50; // par compte, imposé par la base
const DELAI = 15000;

const MESSAGES = {
  deconnecte: 'Connectez-vous pour enregistrer cette analyse.',
  limite: `Votre compte garde déjà ${MAX} analyses. Supprimez-en une, puis recommencez.`,
  deja: 'Cette adresse est déjà enregistrée aujourd’hui.', // interne : rendu par `deja`
  session: 'Votre session a expiré. Reconnectez-vous.',
  reseau: 'La connexion a échoué. Vérifiez votre réseau, puis réessayez.',
  serveur: 'Le service ne répond pas comme prévu. Réessayez plus tard.',
};
const echec = (code, cause) => Object.assign(new Error(MESSAGES[code], { cause }), { code });

async function executer(requete) {
  const { data, error, status } = await requete.abortSignal(AbortSignal.timeout(DELAI));
  if (!error) return data;
  // Jeton refusé, session perdue et appel parti en anonyme, ou compte supprimé entre-temps.
  if (status === 401 || error.message === 'compte_requis') {
    await deconnecter().catch(() => {});
    throw echec('session', error);
  }
  if (error.code === '23505') throw echec('deja', error);
  if (error.message === 'limite_analyses') throw echec('limite', error);
  if (!status) throw echec('reseau', error);
  console.error(error);
  throw echec('serveur', error);
}

const table = async () => (await supabase()).from('analyses');

const reel = {
  async enregistrer({ label, lat, lon, codeCommune, points }) {
    try {
      await executer((await table()).insert({ label, lat, lon, city_code: codeCommune, points }));
      return false;
    } catch (e) {
      if (e.code === 'deja') return true;
      throw e;
    }
  },
  lister: async () => executer((await table()).select('id,label,points,created_at').order('created_at', { ascending: false }).limit(MAX)),
  compter: async () => (await executer((await table()).select('id').limit(MAX))).length,
  // Aucune ligne supprimée : elle l'était déjà, depuis un autre onglet.
  supprimer: async (id) => { await executer((await table()).delete().eq('id', id)); },
};

// Mode démo : en mémoire, oublié au rechargement.
let fictives = [{ id: '00000000-0000-4000-8000-0000000000a1', label: '1 Rue Fictive (exemple fictif)', points: 3, created_at: new Date(Date.now() - 26 * 3600e3).toISOString() }];
const demo = {
  async enregistrer({ label, points }) {
    if (fictives.some((a) => a.label === label)) return true;
    fictives.unshift({ id: crypto.randomUUID(), label, points, created_at: new Date().toISOString() });
    return false;
  },
  async lister() { return structuredClone(fictives); },
  async compter() { return fictives.length; },
  async supprimer(id) { fictives = fictives.filter((a) => a.id !== id); },
};

const base = pret ? reel : demo;

async function compte(code) {
  const u = await utilisateur();
  if (!u) throw echec(code);
  return u;
}

/** -> { deja, email }. `deja` : cette adresse était déjà enregistrée aujourd'hui, rien n'a été ajouté. */
export async function enregistrer(analyse) {
  const { email } = await compte('deconnecte');
  return { deja: await base.enregistrer({ ...analyse, label: analyse.label.slice(0, 200) }), email };
}

/** Analyses du compte, la plus récente d'abord : { id, label, points, created_at }. */
export async function mesAnalyses() {
  await compte('session');
  return base.lister();
}

/** Combien d'analyses dans ce compte. */
export async function compterAnalyses() {
  await compte('session');
  return base.compter();
}

export async function supprimerAnalyse({ id }) {
  await compte('session');
  await base.supprimer(id);
}

/** Le rapport de cette adresse. Une commune s'écrit « Nom (code postal) », voir contexte.js. */
export const lienRapport = ({ label }) => `rapport.html#${fragmentAdresse({ libelle: label, echelle: /\(\d{5}\)$/.test(label) ? 'commune' : null })}`;
