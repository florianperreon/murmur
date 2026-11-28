// Réglages du site. Ce fichier est public : n'y mettre que la clé « publishable »
// (ou « anon ») de Supabase, jamais la clé « secret » ni « service_role ».
export const config = {
  supabaseUrl: '',   // ex. https://abcdefgh.supabase.co
  supabaseKey: '',   // ex. sb_publishable_…
  contact: '',       // adresse e-mail de l'équipe, affichée dans la mention RGPD
  prix: null,        // ex. 29 pour afficher « 29 € » ; null : aucun prix affiché
};
