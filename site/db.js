import { pret, supabase, utilisateur, mesDemandes } from './session.js';

export { pret };

// Compte une étape, sans identifiant. Ne bloque et n'échoue jamais côté visiteur.
export async function compter(nom) {
  if (!pret) return;
  try { await (await supabase()).from('events').insert({ name: nom }); } catch { /* sans effet */ }
}

// Storage annonce un fichier déjà présent de plusieurs façons selon sa version : statusCode « 409 »
// (avec un HTTP 400), ou un code textuel recopié par storage-js dans statusCode et code.
const DEJA_LA = ['409', 'Duplicate', 'already_exists', 'ResourceAlreadyExists', 'KeyAlreadyExists'];
const dejaLa = (e) => [e.statusCode, e.status, e.code].some((c) => DEJA_LA.includes(String(c)));

// Jeton expiré ou refusé : PostgREST le dit par son code, Storage surtout par son message.
const jetonRefuse = (e) => /^(PGRST30[1-3]|InvalidJWT)$/.test(e.code) || /\bjwt\b|"exp" claim|compte_requis/i.test(e.message);

const LIMITE_DEMANDES = 10; // par compte, imposée par la base (schema.sql)

// Ce que la page sait traiter autrement qu'un échec : `cas` vaut 'deconnecte', 'compte-change' ou 'limite'.
class ErreurCompte extends Error {
  constructor(cas) { super(cas); this.cas = cas; }
}

// Ce qui suit survit à un échec : un second essai ne renvoie que ce qui manque.
const envois = new Map(); // nom de la vue -> { fichier, essai, chemin, arrive }
let proprietaire = null; // le compte sous lequel ces photos ont été envoyées
let insertionDouteuse = ''; // demande dont la réponse s'est perdue : elle est peut-être enregistrée
let nouvelId = null;

// `compte` est celui affiché à l'acheteur : on n'envoie jamais sous un autre.
// Renvoie la référence sous laquelle la demande est enregistrée.
export async function deposer(demande, photos, compte, progres) {
  const actuel = await utilisateur();
  if (!actuel) throw new ErreurCompte('deconnecte');
  if (actuel.id !== compte?.id) throw new ErreurCompte('compte-change');
  if (!pret) { console.info('Mode démo, rien n’est envoyé :', demande, photos); return demande.id; }
  try {
    return await envoyer(demande, photos, compte, progres);
  } catch (e) {
    if (e.cas) throw e;
    if (e.message === 'limite_demandes') throw new ErreurCompte('limite');
    if (jetonRefuse(e)) throw new ErreurCompte('deconnecte');
    // Un refus peut aussi venir d'une session perdue ou remplacée (autre onglet) pendant l'envoi.
    const apres = await utilisateur().catch(() => compte);
    if (!apres) throw new ErreurCompte('deconnecte');
    if (apres.id !== compte.id) throw new ErreurCompte('compte-change');
    throw e;
  }
}

async function envoyer(demande, photos, compte, progres) {
  const sb = await supabase();

  if (proprietaire !== compte.id) { // chaque compte n'écrit que dans son dossier : tout est à renvoyer
    envois.clear();
    proprietaire = compte.id;
  }
  // Réponses, photos ou compte modifiés après une insertion au sort inconnu : sous la même référence, la
  // base garderait en silence l'ancienne version. On repart avec une autre.
  const contenu = JSON.stringify([compte.id, demande, photos.map((p) => `${p.nom}:${p.numero}`)]);
  if (insertionDouteuse && insertionDouteuse !== contenu) {
    nouvelId = crypto.randomUUID();
    envois.clear();
    insertionDouteuse = '';
  }
  const id = nouvelId ?? demande.id;

  // La base refuserait la demande, mais après l'envoi des photos. En cas de doute, elle tranchera.
  const deja = await mesDemandes().catch((e) => {
    if (e.code === 'session') throw new ErreurCompte('deconnecte');
    return [];
  });
  if (deja.length >= LIMITE_DEMANDES && !deja.some((d) => d.id === id)) throw new ErreurCompte('limite');

  const chemins = [];
  for (const [i, { nom, fichier }] of photos.entries()) {
    let envoi = envois.get(nom);
    if (envoi?.fichier !== fichier) {
      // Une photo remplacée après un essai prend un autre nom : le public n'a pas le droit d'écraser.
      const essai = (envoi?.essai ?? 0) + 1;
      envoi = { fichier, essai, chemin: `${compte.id}/${id}/${nom}${essai > 1 ? `-${essai}` : ''}.jpg`, arrive: false };
      envois.set(nom, envoi);
    }
    if (!envoi.arrive) {
      progres(i + 1, photos.length);
      const { error } = await sb.storage.from('photos').upload(envoi.chemin, fichier, { contentType: 'image/jpeg' });
      if (error && !dejaLa(error)) throw error;
      envoi.arrive = true;
    }
    chemins.push(envoi.chemin);
  }

  // Pas de .select() : la table ne se relit pas directement. La base ajoute le compte et son e-mail.
  const { error } = await sb.from('requests').insert({ ...demande, id, photos: chemins });
  if (error && error.code !== '23505') { // 23505 : demande déjà enregistrée par un essai précédent
    if (!error.code) insertionDouteuse = contenu; // sans code : la réponse du serveur s'est perdue
    throw error;
  }
  return id;
}

// null : référence inconnue. `published_at` vide : l'avis n'est pas encore publié.
export async function lireAvis(ref) {
  if (!pret) return { verdict: null, published_at: null, concerns: [], property_type: null };
  const { data, error } = await (await supabase()).rpc('read_opinion', { ref }).abortSignal(AbortSignal.timeout(15000));
  if (error) throw error;
  return data?.[0] ?? null;
}
