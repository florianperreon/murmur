import { config } from './config.js';

export const pret = Boolean(config.supabaseUrl && config.supabaseKey);

// Un seul fichier figé, vérifié par son empreinte. Changer de version : recalculer `integrity` avec
// `openssl dgst -sha384 -binary supabase.js | base64 -w0`.
function chargerSupabase() {
  return new Promise((reussi, rate) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js';
    script.integrity = 'sha384-A97u3Qnt9GZHURO9YJZRe7VQgGUeFzcv6I1oIGnUTxQrCxnpQMwR0/G8F2zt9abZ';
    script.crossOrigin = 'anonymous';
    script.onload = () => reussi(window.supabase);
    script.onerror = () => { script.remove(); rate(new Error('supabase-js inaccessible')); };
    document.head.append(script);
  });
}

let client;
function supabase() {
  client ??= chargerSupabase().then((m) => {
    if (config.supabaseKey.startsWith('sb_secret_')) throw new Error('Clé secrète dans config.js : à retirer et à révoquer.');
    return m.createClient(config.supabaseUrl, config.supabaseKey, { auth: { persistSession: false } });
  }).catch((e) => { client = undefined; throw e; }); // un échec réseau ne bloque pas la tentative suivante
  return client;
}

// Compte une étape, sans identifiant. Ne bloque et n'échoue jamais côté visiteur.
export async function compter(nom) {
  if (!pret) return;
  try { await (await supabase()).from('evenements').insert({ nom }); } catch { /* sans effet */ }
}

// Storage annonce un fichier déjà présent de plusieurs façons selon sa version : statusCode « 409 »
// (avec un HTTP 400), ou un code textuel recopié par storage-js dans statusCode et code.
const DEJA_LA = ['409', 'Duplicate', 'already_exists', 'ResourceAlreadyExists', 'KeyAlreadyExists'];
const dejaLa = (e) => [e.statusCode, e.status, e.code].some((c) => DEJA_LA.includes(String(c)));

// Ce qui suit survit à un échec : un second essai ne renvoie que ce qui manque.
const envois = new Map(); // nom de la vue -> { fichier, essai, chemin, arrive }
let insertionDouteuse = ''; // demande dont la réponse s'est perdue : elle est peut-être enregistrée
let nouvelId = null;

// Renvoie la référence sous laquelle la demande est enregistrée.
export async function deposer(demande, photos, progres) {
  if (!pret) { console.info('Mode démo, rien n’est envoyé :', demande, photos); return demande.id; }
  const sb = await supabase();

  // Réponses ou photos modifiées après une insertion au sort inconnu : sous la même référence, la base
  // garderait en silence l'ancienne version. On repart avec une autre.
  const contenu = JSON.stringify(demande) + photos.map((p) => `${p.nom}:${p.numero}`);
  if (insertionDouteuse && insertionDouteuse !== contenu) {
    nouvelId = crypto.randomUUID();
    envois.clear();
    insertionDouteuse = '';
  }
  const id = nouvelId ?? demande.id;

  const chemins = [];
  for (const [i, { nom, fichier }] of photos.entries()) {
    let envoi = envois.get(nom);
    if (envoi?.fichier !== fichier) {
      // Une photo remplacée après un essai prend un autre nom : le public n'a pas le droit d'écraser.
      const essai = (envoi?.essai ?? 0) + 1;
      envoi = { fichier, essai, chemin: `${id}/${nom}${essai > 1 ? `-${essai}` : ''}.jpg`, arrive: false };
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

  // Pas de .select() : le public n'a pas le droit de relire.
  const { error } = await sb.from('demandes').insert({ ...demande, id, photos: chemins });
  if (error && error.code !== '23505') { // 23505 : demande déjà enregistrée par un essai précédent
    if (!error.code) insertionDouteuse = contenu; // sans code : la réponse du serveur s'est perdue
    throw error;
  }
  return id;
}

// null : référence inconnue. `publie_le` vide : l'avis n'est pas encore publié.
export async function lireAvis(ref) {
  if (!pret) return { avis: null, publie_le: null, doutes: [], type_bien: null };
  const { data, error } = await (await supabase()).rpc('lire_avis', { ref }).abortSignal(AbortSignal.timeout(15000));
  if (error) throw error;
  return data?.[0] ?? null;
}
