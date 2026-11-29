// Réglages du site. Ce fichier est public : n'y mettre que la clé « publishable »
// (ou « anon ») de Supabase, jamais la clé « secret » ni « service_role ».
export const config = {
  supabaseUrl: 'https://sizikpzfgymyysgbeqdr.supabase.co',
  supabaseKey: 'sb_publishable_C_RH9ADGLahX4cjlsZh5YQ_APsI-xge', // clé publique, protégée par les droits de schema.sql
  contact: '',       // adresse e-mail de l'équipe, affichée dans la mention RGPD
  prix: null,        // ex. 29 pour afficher « 29 € » ; null : aucun prix affiché
  posthogKey: 'phc_mTB7WQhtLN6SmLSomVGoEveZYhskBxXMuWxhvU4RUoNo', // clé publique PostHog, région UE ; vide : aucune mesure, aucune requête
  stripe: false,     // paiement : false, éteint ; 'test', essai réservé aux admins, par un lien à part (README.md)
};
