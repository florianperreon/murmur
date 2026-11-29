// Réglages du site. Ce fichier est public : n'y mettre que la clé « publishable »
// (ou « anon ») de Supabase, jamais la clé « secret » ni « service_role ».
export const config = {
  supabaseUrl: 'https://sizikpzfgymyysgbeqdr.supabase.co',
  supabaseKey: 'sb_publishable_C_RH9ADGLahX4cjlsZh5YQ_APsI-xge', // clé publique, protégée par les droits de schema.sql
  contact: 'previo.immo@gmail.com', // adresse publique de l'équipe ; aussi en dur dans les pages HTML et CONTACT (supabase/functions/_shared/paypal.ts), comparées par scripts/assembler.py
  prix: null,        // ex. 29 pour afficher « 29 € » ; null : aucun prix affiché
  posthogKey: 'phc_mTB7WQhtLN6SmLSomVGoEveZYhskBxXMuWxhvU4RUoNo', // clé publique PostHog, région UE ; vide : aucune mesure, aucune requête
  paypal: false,     // paiement : false, éteint ; 'test', essai réservé aux admins, par un lien à part (README.md)
};
