import { config } from './config.js';

export const pret = Boolean(config.supabaseUrl && config.supabaseKey);

let client;
function supabase() {
  client ??= import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/+esm').then((m) => {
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

// `dejaEnvoyees` survit à un échec : un second essai ne renvoie que ce qui manque.
const dejaEnvoyees = new Set();

export async function deposer(demande, photos, progres) {
  if (!pret) { console.info('Mode démo, rien n’est envoyé :', demande, photos); return; }
  const sb = await supabase();
  const chemins = [];
  for (const [i, { nom, fichier }] of photos.entries()) {
    const chemin = `${demande.id}/${nom}.jpg`;
    if (!dejaEnvoyees.has(nom)) {
      progres(i + 1, photos.length);
      const { error } = await sb.storage.from('photos').upload(chemin, fichier, { contentType: 'image/jpeg' });
      if (error && String(error.statusCode) !== '409') throw error; // 409 : déjà arrivée
      dejaEnvoyees.add(nom);
    }
    chemins.push(chemin);
  }
  // Pas de .select() : le public n'a pas le droit de relire.
  const { error } = await sb.from('demandes').insert({ ...demande, photos: chemins });
  if (error && error.code !== '23505') throw error; // 23505 : demande déjà enregistrée
}
