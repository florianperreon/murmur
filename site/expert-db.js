// Échanges de l'espace expert avec Supabase. Sans config.js : demandes fictives en mémoire.
import { config } from './config.js';
import { pret } from './db.js';

const EVENEMENTS = ['vue_accueil', 'clic_commencer', 'debut_formulaire', 'compte_cree', 'envoi'];
const DUREE_LIEN = 300; // secondes

// Même fichier figé, même empreinte que dans session.js.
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
    // Session limitée à cet onglet, distincte du compte acheteur : elle disparaît à sa fermeture.
    return m.createClient(config.supabaseUrl, config.supabaseKey, {
      auth: { storage: sessionStorage, storageKey: 'espace-expert', detectSessionInUrl: false },
    });
  }).catch((e) => { client = undefined; throw e; });
  return client;
}

// Une demande reçue avant les comptes n'a ni compte, ni dossier de compte.
const dossierDe = (d) => (d.user_id ? `${d.user_id}/${d.id}` : d.id);

// Les chemins viennent de l'acheteur : on n'ouvre que ceux du dossier de la demande.
export const cheminsSurs = (d) => d.photos.filter((c) => c.startsWith(`${dossierDe(d)}/`) && /^[0-9a-z-]{1,40}\.jpg$/.test(c.slice(dossierDe(d).length + 1)));

async function estMembre(sb) {
  const { data, error } = await sb.from('members').select('user_id').limit(1);
  if (error) throw error;
  return data.length === 1;
}

async function refuser(sb) {
  await sb.auth.signOut({ scope: 'local' });
  throw Object.assign(new Error('Ce compte n’ouvre pas l’espace expert : il est réservé à l’équipe.'), { affichable: true });
}

const reel = {
  // Vrai si une session d'un membre est déjà ouverte dans cet onglet. Refuse un compte sorti de l'équipe.
  async session() {
    const sb = await supabase();
    const { data } = await sb.auth.getSession();
    if (!data.session) return false;
    return (await estMembre(sb)) || refuser(sb);
  },

  async connecter(email, password) {
    const sb = await supabase();
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error?.code === 'email_not_confirmed') throw Object.assign(new Error('Confirmez votre adresse depuis l’e-mail reçu, puis connectez-vous.'), { affichable: true });
    if (error?.status === 400) throw Object.assign(new Error('E-mail ou mot de passe incorrect.'), { affichable: true });
    if (error) throw error;
    if (!await estMembre(sb)) await refuser(sb);
  },

  async deconnecter() { await (await supabase()).auth.signOut({ scope: 'local' }); },

  async surFin(suite) {
    (await supabase()).auth.onAuthStateChange((e) => { if (e === 'SIGNED_OUT') suite(); });
  },

  async demandes() {
    const { data, error } = await (await supabase()).from('requests').select('*').order('created_at');
    if (error) throw error;
    return data;
  },

  async photos(demande) {
    const chemins = cheminsSurs(demande);
    if (!chemins.length) return [];
    const { data, error } = await (await supabase()).storage.from('photos').createSignedUrls(chemins, DUREE_LIEN);
    if (error) throw error;
    return data.map((p, i) => ({ chemin: chemins[i], url: p.error ? null : p.signedUrl }));
  },

  async enregistrer(id, champs) {
    const { data, error } = await (await supabase()).from('requests').update(champs).eq('id', id).select('*');
    if (error) throw error;
    if (!data.length) throw new Error('aucune ligne modifiée');
    return data[0];
  },

  // Les photos d'abord : si une étape échoue, la demande reste visible et on peut recommencer.
  async supprimer(demande) {
    const sb = await supabase();
    const dossier = sb.storage.from('photos');
    const { data: fichiers, error } = await dossier.list(dossierDe(demande), { limit: 1000 });
    if (error) throw error;
    if (fichiers.length) {
      const { data, error: e } = await dossier.remove(fichiers.map((f) => `${dossierDe(demande)}/${f.name}`));
      if (e) throw e;
      if (data.length !== fichiers.length) throw new Error('photos non supprimées');
    }
    const { data, error: e2 } = await sb.from('requests').delete().eq('id', demande.id).select('id');
    if (e2) throw e2;
    if (!data.length) throw new Error('demande non supprimée');
  },

  // Envois abandonnés, photos remplacées, demandes effacées à trois mois : rien d'autre ne les efface tant que le compte existe.
  async photosSansDemande() {
    const { data, error } = await (await supabase()).rpc('orphan_photos');
    if (error) throw error;
    return data;
  },

  async supprimerPhotos(chemins) {
    const { data, error } = await (await supabase()).storage.from('photos').remove(chemins);
    if (error) throw error;
    if (data.length !== chemins.length) throw new Error('photos non supprimées');
  },

  async compteurs() {
    const sb = await supabase();
    return Promise.all(EVENEMENTS.map(async (nom) => {
      const { count, error } = await sb.from('events').select('id', { count: 'exact', head: true }).eq('name', nom);
      if (error) throw error;
      return count;
    }));
  },
};

// ---------- Mode démo ----------

const svg = (dessin) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 400 300"><rect width="400" height="300" fill="#dfe3ec"/>${dessin}<text x="388" y="290" text-anchor="end" font-family="sans-serif" font-size="12" fill="#0c1222">Exemple fictif</text></svg>`)}`;
const PIECE = '<circle cx="270" cy="170" r="22" fill="#d9b44a" stroke="#8a6a14" stroke-width="2"/><circle cx="270" cy="170" r="14" fill="#e8e9ec"/><text x="270" y="175" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700">1€</text>';
const DESSINS = {
  ensemble: svg('<path d="M0 220h400v80H0z" fill="#b9c2d3"/><path d="M60 220V90l140-60 140 60v130z" fill="#f3efe6" stroke="#8b94a7" stroke-width="3"/><path d="M45 96 200 26l155 70" fill="none" stroke="#9a4a32" stroke-width="12"/><path d="M110 120h60v50h-60zM230 120h60v50h-60z" fill="#8fa3bf"/><path d="M180 220v-60h44v60z" fill="#6b4c36"/><path d="m140 170-6 14 12 10-8 14 8 12" fill="none" stroke="#0c1222" stroke-width="2"/>'),
  'fissure-entiere': svg('<path d="M110 0h180v90H110z" fill="#8fa3bf" stroke="#8b94a7" stroke-width="6"/><path d="m250 90 18 30-24 22 20 34-30 26 14 34-22 22 8 42" fill="none" stroke="#0c1222" stroke-width="4"/>'),
  'fissure-pres': svg(`<path d="m190 0 10 50-18 44 22 50-20 46 18 50-12 60 8 0 16-60-14-50 22-46-20-50 20-44-12-50z" fill="#0c1222"/>${PIECE}`),
  'humidite-entiere': svg('<path d="M0 250h400v50H0z" fill="#a98c6b"/><path d="M60 250c-10-70 50-60 70-110 30-50 90-20 110 20 30 20 80 10 90 90z" fill="#b3a98a" opacity=".8"/><path d="M110 250c0-40 40-40 60-70 40 0 70 30 80 70z" fill="#6f7358" opacity=".7"/><path d="M0 236h400v14H0z" fill="#fff" stroke="#8b94a7"/>'),
  'humidite-bas': svg('<path d="M0 220h400v80H0z" fill="#a98c6b"/><path d="M0 180h400v40H0z" fill="#fff" stroke="#8b94a7"/><path d="M40 180c60-70 240-80 320 0z" fill="#6f7358" opacity=".7"/>'),
  'elec-tableau': svg('<rect x="90" y="30" width="220" height="230" rx="6" fill="#fff" stroke="#8b94a7" stroke-width="3"/><path d="M110 60h180v70H110zM110 160h180v70H110z" fill="#cbd1de"/><path d="M124 74h24v42h-24zM160 74h24v42h-24zM196 74h24v42h-24zM124 174h24v42h-24zM160 174h24v42h-24z" fill="#0c1222"/><path d="M240 174c20 10 20 50 60 70" fill="none" stroke="#c2382c" stroke-width="4"/>'),
};

const ilYA = (heures) => new Date(Date.now() - heures * 3600e3).toISOString();
const vierge = { verdict: null, observed: null, unknown: null, who_to_call: null, questions: null, published_at: null };
function fictive(n, d, vues) {
  const id = `00000000-0000-4000-8000-00000000000${n}`;
  const user_id = `00000000-0000-4000-9000-00000000000${n}`;
  return { ...vierge, id, user_id, email: `acheteur${n}@example.org`, consent: true, photos: vues.map((v) => `${user_id}/${id}/${v}.jpg`), ...d };
}
let fictives = [
  fictive(1, {
    created_at: ilYA(30), status: 'envoyée', property_type: 'appartement', location: null, construction_period: '1975-1999', purchase_stage: 'Avant la visite',
    concerns: ['electricite'], description: null, verdict: "rien d'urgent", published_at: ilYA(26),
    observed: 'Un tableau fermé, avec des disjoncteurs. Un fil passe hors du cadre.',
    unknown: 'L’état des circuits et de la prise de terre. Une photo ne suffit pas pour le dire.',
    questions: 'Le document obligatoire sur l’électricité, et la date de la dernière intervention.',
  }, ['ensemble', 'elec-tableau']),
  fictive(2, {
    created_at: ilYA(2), status: 'nouvelle', property_type: 'maison', location: 'Commune fictive', construction_period: '1949-1974', purchase_stage: 'Offre en négociation',
    concerns: ['fissures'], description: 'Exemple fictif. La fissure part de la fenêtre du salon. L’agent dit qu’elle est ancienne.',
  }, ['ensemble', 'fissure-entiere', 'fissure-pres-2']),
  fictive(3, {
    created_at: ilYA(8), status: 'en cours', property_type: 'maison', location: null, construction_period: 'Avant 1949', purchase_stage: 'Après la visite',
    concerns: ['humidite', 'autre'], description: 'Exemple fictif. Odeur de moisi dans la cuisine.', verdict: 'expert recommandé',
    observed: 'Une tache qui monte du sol, au-dessus de la plinthe.',
  }, ['humidite-entiere', 'humidite-bas']),
];
let abandonnees = ['00000000-0000-4000-9000-000000000009/00000000-0000-4000-8000-000000000009/ensemble.jpg'];
let connecte = true;

const demo = {
  async session() { return connecte; },
  async connecter() { connecte = true; },
  async deconnecter() { connecte = false; },
  async surFin() {},
  async demandes() { return structuredClone(fictives); },
  async photos(d) { return d.photos.map((chemin) => ({ chemin, url: DESSINS[chemin.slice(chemin.lastIndexOf('/') + 1, -4).replace(/-\d+$/, '')] })); },
  async enregistrer(id, champs) {
    const d = fictives.find((f) => f.id === id);
    Object.assign(d, champs, champs.published_at && { published_at: new Date().toISOString() });
    return { ...d };
  },
  async supprimer(demande) { fictives = fictives.filter((f) => f.id !== demande.id); },
  async photosSansDemande() { return abandonnees; },
  async supprimerPhotos() { abandonnees = []; },
  async compteurs() { return [12, 7, 5, 4, 3]; },
};

export { pret };
export const base = pret ? reel : demo;
