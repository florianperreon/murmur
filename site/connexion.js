// Fenêtre « se connecter ou créer un compte », par-dessus la page, sans la quitter ni rien y perdre.
// Le formulaire et toute la connexion sont ceux de compte-formulaire.js : ici, seulement la fenêtre.
// Rien ne part, pas même la lecture du compte, avant l'ouverture. Une page qui l'a ouverte n'est plus jamais
// enregistrée par mesure.js, prévenu par « connexion-ouverte ». « connexion-faite » : le compte est ouvert.
import { monter } from './compte-formulaire.js';
import { compter } from './db.js';
import { utilisateur } from './session.js';

const creer = (balise, proprietes = {}, ...enfants) => {
  const e = Object.assign(document.createElement(balise), proprietes);
  e.append(...enfants);
  return e;
};

let boite, titre, raison, alerte, place;
let enCours = null;    // la demande affichée
let emailSaisi = '';   // dans cette page seulement : fermer par erreur ne le fait pas retaper

let style;
const feuille = () => style ??= new Promise((r) => {
  const lien = creer('link', { rel: 'stylesheet', href: new URL('connexion.css', import.meta.url).href, onload: r, onerror: r });
  document.head.append(lien);
  setTimeout(r, 2000); // sans elle, la fenêtre marche quand même
});

function construire() {
  titre = creer('h2', { id: 'connexion-titre', tabIndex: -1 });
  titre.autofocus = true; // un titre et non un champ : le clavier d'un mobile ne cache pas ce qui est demandé
  raison = creer('p', { id: 'connexion-raison' });
  alerte = creer('p', { id: 'connexion-alerte', className: 'erreur' });
  place = creer('div');
  const croix = creer('button', { type: 'button', className: 'connexion-croix', textContent: '×' });
  croix.setAttribute('aria-label', 'Fermer');
  boite = creer('dialog', { id: 'connexion' }, titre, croix, raison, alerte, place);
  boite.setAttribute('aria-labelledby', titre.id);
  boite.setAttribute('aria-describedby', `${raison.id} ${alerte.id}`);
  croix.addEventListener('click', () => boite.close());
  // Échap, retour d'Android, croix. L'événement arrive après coup : une autre demande a pu ouvrir entre-temps.
  boite.addEventListener('close', () => { if (!boite.open && enCours?.formulaire) finir(); });

  // À côté de la fenêtre : appui et relâchement, et seulement s'il n'y a rien à perdre.
  let dehors = false;
  boite.addEventListener('pointerdown', (e) => { dehors = e.target === boite && horsCadre(e); });
  boite.addEventListener('click', (e) => { if (dehors && e.target === boite && horsCadre(e) && !occupee()) boite.close(); });
  document.body.append(boite);
  dispatchEvent(new Event('connexion-ouverte'));
}

function horsCadre({ clientX: x, clientY: y }) {
  const c = boite.getBoundingClientRect();
  return x < c.left || x > c.right || y < c.top || y > c.bottom;
}

const champ = (type) => place.querySelector(`input[type=${type}]`);
const mdp = () => place.querySelector('[autocomplete$=-password]');
const occupee = () => Boolean(champ('email')?.value || mdp()?.value || place.querySelector('[type=submit]:disabled, [aria-busy=true]'));

// Une seule sortie par demande : connecté, ou fermée sans compte.
function finir(u, infos) {
  const demande = enCours;
  if (!demande) return;
  enCours = null;
  emailSaisi = u ? '' : champ('email')?.value ?? emailSaisi;
  demande.formulaire?.demonter();
  if (boite?.open) boite.close();
  // Le navigateur ne rend pas toujours le focus : Safari ne le donne pas à un lien ou un bouton cliqué.
  if (demande.origine?.isConnected) demande.origine.focus({ preventScroll: true });
  if (!u) return demande.surFermeture?.();
  dispatchEvent(new Event('connexion-faite'));
  demande.surConnecte?.(u, infos);
}

/**
 * Ouvre la fenêtre. Une seule à la fois : la précédente est fermée. Un compte déjà ouvert : `surConnecte` aussitôt.
 * @param {object} [o]
 * @param {string} [o.titre]
 * @param {string} [o.raison]  pourquoi un compte, en une phrase
 * @param {string} [o.alerte]  ce qui vient d'arriver, par exemple « Votre session a expiré. »
 * @param {boolean} [o.dejaCompte]  « J'ai déjà un compte » coché au départ, sinon « Créer un compte »
 * @param {HTMLElement} [o.origine]  reprend le focus à la fermeture ; par défaut, l'élément actif
 * @param {(u: { id: string, email: string }, infos: { nouveau: boolean, deja: boolean }) => void} [o.surConnecte]
 *   une fois au plus. `nouveau` : compte créé ici (déjà compté) ; `deja` : il était déjà ouvert
 * @param {() => void} [o.surFermeture]  fermée sans compte
 * @returns {{ fermer: () => void }}
 */
export function ouvrirConnexion({ titre: t = 'Se connecter ou créer un compte', raison: r = 'Votre compte garde au même endroit vos demandes, vos avis et les analyses que vous enregistrez.',
  alerte: a = '', dejaCompte = false, origine = document.activeElement, surConnecte, surFermeture } = {}) {
  finir();
  const demande = enCours = { origine, surConnecte, surFermeture };
  afficher(demande, t, r, a, dejaCompte);
  return { fermer() { if (enCours === demande) finir(); } };
}

async function afficher(demande, t, r, a, dejaCompte) {
  if (!boite) construire();
  await feuille();
  if (enCours !== demande) return;
  titre.textContent = t;
  raison.textContent = r;
  alerte.textContent = a;
  demande.formulaire = monter(place, {
    dejaCompte,
    surConnecte(u, { nouveau }) {
      if (nouveau) compter('compte_cree');
      if (enCours === demande) finir(u, { nouveau, deja: false });
    },
  });
  champ('email').value = emailSaisi;
  boite.showModal();
  boite.scrollTop = 0;
  // Après une session perdue, on ne la relit pas : c'est ce qui vient d'échouer.
  if (a) return;
  const u = await utilisateur().catch(() => null);
  if (u && enCours === demande) finir(u, { nouveau: false, deja: true });
}
