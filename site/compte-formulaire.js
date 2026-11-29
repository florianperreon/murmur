// « Continuer avec Google », puis formulaire « Créer un compte » / « J'ai déjà un compte », sans rechargement.
// Se monte n'importe où, y compris dans un autre <form> : ses champs n'ont pas de `name`, son
// formulaire est le sien et ses événements ne remontent pas. N'a besoin que de style.css.
import { contact, ecrire } from './contact.js';
import { connecter, erreurGoogle, inscrire, MDP_MIN, preparerGoogle, pret, surChangement, surRetourGoogle, utilisateur } from './session.js';

let numero = 0;

// Bouton aux couleurs fixées par Google : fond blanc, filet #747775, texte #1F1F1F, logo officiel en quatre
// couleurs, jamais recoloré. Le logo est dans la page : rien n'est chargé depuis Google avant le clic.
export const LOGO = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
export const STYLE = `
.google { display: flex; justify-content: center; align-items: center; gap: 12px; width: 100%; min-height: 50px; padding: 12px 16px; border: 1px solid #747775; border-radius: var(--rayon); background: #fff; color: #1f1f1f; font: 600 var(--t-corps)/1.2 var(--police); cursor: pointer; }
.google:hover { background: #f2f2f2; } .google svg { flex: none; } .google[aria-busy=true] { cursor: progress; }
.google-erreur.erreur { margin: 0; padding-top: 10px; } .google-erreur.erreur:empty { display: none; }
.google-ou { display: flex; align-items: center; gap: 12px; margin: 20px 0; color: var(--doux); font-size: .95rem; }
.google-ou::before, .google-ou::after { content: ''; flex: 1; border-top: 1px solid var(--trait); }
`;

const creer = (balise, proprietes = {}, ...enfants) => {
  const e = Object.assign(document.createElement(balise), proprietes);
  e.append(...enfants);
  return e;
};

/**
 * @param {HTMLElement} conteneur
 * @param {{ surConnecte: (utilisateur: { id: string, email: string }, infos: { nouveau: boolean }) => void, redirection?: boolean, dejaCompte?: boolean }} options
 *   appelé une fois ; `nouveau` : le compte vient d'être créé ici (à compter, `compter('compte_cree')`)
 *   `redirection` : cette page peut être quittée sans rien perdre, et le retour se fait sur compte.html.
 *   Google s'ouvre alors dans la page même sur mobile, ou si la fenêtre est bloquée. Sinon, jamais.
 *   `dejaCompte` : « J'ai déjà un compte » coché au départ.
 */
export function monter(conteneur, { surConnecte, redirection = false, dejaCompte: connu = false }) {
  const id = `compte-${++numero}`;
  let creation = true;
  let termine = false;
  let nouveau = false;
  let enCours = false;

  const radio = (valeur) => creer('input', { type: 'radio', value: valeur, checked: valeur === 'creer' });
  const creerCompte = radio('creer');
  const dejaCompte = radio('deja');
  for (const r of [creerCompte, dejaCompte]) r.name = `${id}-mode`; // groupe les deux choix dans ce formulaire seul
  const choix = creer('fieldset', {}, creer('legend', { textContent: 'Votre compte' }),
    creer('div', { className: 'choix' },
      creer('label', {}, creerCompte, ' Créer un compte'),
      creer('label', {}, dejaCompte, ' J’ai déjà un compte')));

  const email = creer('input', { type: 'email', id: `${id}-email`, maxLength: 200, autocapitalize: 'none', spellcheck: false });
  const mdp = creer('input', { type: 'password', id: `${id}-mdp`, autocapitalize: 'none', spellcheck: false });
  const aide = creer('small', { id: `${id}-aide`, textContent: `${MDP_MIN} caractères au moins` });
  const voir = creer('input', { type: 'checkbox' });
  const message = creer('p', { id: `${id}-message`, className: 'erreur' });
  const bouton = creer('button', { type: 'submit', className: 'bouton' });
  for (const champ of [email, mdp]) champ.setAttribute('aria-required', 'true');
  message.setAttribute('role', 'alert');

  const oubli = creer('p', { className: 'note' });
  ecrire(oubli, `Mot de passe oublié ? Écrivez-nous depuis l’adresse de votre compte : ${contact}. N’envoyez jamais de mot de passe.`, 'Previo : mot de passe oublié');

  const formulaire = creer('form', { noValidate: true }, choix,
    creer('label', { className: 'champ' }, 'E-mail', email),
    creer('label', { className: 'champ' }, 'Mot de passe ', aide, mdp),
    creer('label', { className: 'accord' }, voir, creer('span', { textContent: 'Afficher le mot de passe' })),
    message, creer('p', { className: 'action' }, bouton), oubli,
    creer('p', { className: 'note', innerHTML: 'Avant de continuer, vous pouvez lire <a href="legal.html#confidentialite" target="_blank">ce que deviennent vos données</a> et les <a href="legal.html#cgu" target="_blank">conditions d’utilisation</a>.' }));

  // ---------- Google ----------

  const libelle = creer('span');
  const google = creer('button', { type: 'button', className: 'google', innerHTML: LOGO });
  google.append(libelle);
  const messageGoogle = creer('p', { id: `${id}-google`, className: 'erreur google-erreur' });
  messageGoogle.setAttribute('role', 'alert');
  google.setAttribute('aria-describedby', messageGoogle.id);
  // Dans ce formulaire, pour ne pas s'ajouter aux champs d'un formulaire hôte.
  formulaire.prepend(creer('style', { textContent: STYLE }), google, messageGoogle,
    creer('p', { className: 'google-ou', textContent: 'ou avec votre e-mail' }));
  let essai = null; // connexion Google en cours : { fenetre }
  let oublierEchec = () => {};

  function attente(oui) {
    libelle.textContent = oui ? 'Suite dans la fenêtre Google' : 'Continuer avec Google';
    google.setAttribute('aria-busy', String(oui));
  }

  function finirEssai(e) {
    essai = null;
    attente(false);
    messageGoogle.textContent = e?.message ?? '';
  }

  async function continuerAvecGoogle() {
    if (essai) { essai.fenetre?.focus(); return; } // double clic : une seule fenêtre
    oublierEchec();
    dire('');
    const surPlace = redirection && matchMedia('(pointer: coarse)').matches;
    // Dès le clic, sans quoi le navigateur la bloque. La démo n'ouvre rien.
    const fenetre = pret && !surPlace ? window.open('', '_blank', 'popup,width=480,height=640') : null;
    const bloquee = pret && (!fenetre || fenetre.closed);
    const cet = essai = { fenetre };
    messageGoogle.textContent = '';
    try {
      if (fenetre && !bloquee) {
        fenetre.opener = null; // les pages de Google ne peuvent pas agir sur celle-ci
        fenetre.document.title = 'Connexion Google';
        fenetre.document.body.textContent = 'Ouverture de Google…';
      }
      if (bloquee && !redirection) throw erreurGoogle('bloque');
      attente(true);
      const { url, flux, utilisateur: fictif } = await preparerSiDeconnecte();
      if (termine) { fenetre?.close(); return; }
      if (fictif) { fenetre?.close(); fini(fictif); return; }
      if (bloquee) {
        sessionStorage.setItem('retour-google', flux); // pour revenir dans cet onglet, et lui seul
        location.assign(url);
        // Le bouton Retour du navigateur peut ramener cette page telle quelle.
        addEventListener('pageshow', () => { if (essai === cet) finirEssai(); }, { once: true });
        return;
      }
      if (fenetre.closed) throw erreurGoogle('ferme');
      fenetre.location.replace(url);
      oublierEchec = surRetourGoogle(flux, (e) => { if (e && !termine) finirEssai(e); });
      surveiller(cet);
    } catch (e) {
      fenetre?.close();
      if (!termine) finirEssai(e);
    }
  }

  // Un autre onglet a pu se connecter entre-temps.
  async function preparerSiDeconnecte() {
    const u = await utilisateur();
    return u ? { utilisateur: u } : preparerGoogle();
  }

  // La réussite arrive par surChangement. La fermeture n'est qu'un indice : une page de Google peut couper le
  // lien avec sa fenêtre, qui paraît alors fermée. On reste donc à l'écoute, et une réussite tardive compte.
  function surveiller(cet) {
    const minuteur = setInterval(async () => {
      if (termine || essai !== cet) return clearInterval(minuteur);
      if (!cet.fenetre.closed) return;
      clearInterval(minuteur);
      await new Promise((r) => setTimeout(r, 1000));
      const u = await utilisateur().catch(() => null);
      if (termine || essai !== cet) return;
      if (u) fini(u); else finirEssai(erreurGoogle('ferme'));
    }, 400);
  }

  function dire(texte, champ) {
    message.textContent = texte;
    for (const c of [email, mdp]) {
      c.setAttribute('aria-invalid', String(c === champ));
      const aides = [c === mdp && creation && aide.id, c === champ && message.id].filter(Boolean).join(' ');
      if (aides) c.setAttribute('aria-describedby', aides); else c.removeAttribute('aria-describedby');
    }
    champ?.focus();
  }

  function mode(nouveau) {
    creation = nouveau;
    creerCompte.checked = creation;
    dejaCompte.checked = !creation;
    aide.hidden = !creation;
    oubli.hidden = creation || !contact;
    email.autocomplete = 'username';
    mdp.autocomplete = creation ? 'new-password' : 'current-password';
    bouton.textContent = creation ? 'Créer mon compte' : 'Me connecter';
    dire('');
  }

  function fini(utilisateur) {
    if (termine) return;
    termine = true;
    demonter();
    surConnecte(utilisateur, { nouveau });
  }

  function demonter() {
    termine = true;
    arreter();
    oublierEchec();
    mdp.value = '';
    formulaire.remove();
  }

  async function envoyer() {
    const inscription = creation;
    dire('');
    messageGoogle.textContent = '';
    bouton.disabled = enCours = true;
    bouton.textContent = inscription ? 'Création…' : 'Connexion…';
    try {
      if (!inscription) return fini(await connecter(email.value, mdp.value));
      const { utilisateur, aConfirmer } = await inscrire(email.value, mdp.value);
      nouveau = true;
      if (!aConfirmer) return fini(utilisateur);
      if (termine) return;
      mode(false); // l'e-mail et le mot de passe restent saisis : un clic suffira après confirmation
      dire('Confirmez votre adresse depuis l’e-mail reçu, puis connectez-vous.');
    } catch (e) {
      if (termine) return;
      if (e.code === 'existant') mode(false);
      dire(e.message, { email, faible: mdp, identifiants: mdp, existant: mdp }[e.code]);
    } finally {
      bouton.disabled = enCours = false;
      bouton.textContent = creation ? 'Créer mon compte' : 'Me connecter';
    }
  }

  formulaire.addEventListener('submit', (e) => { e.preventDefault(); if (!bouton.disabled) envoyer(); });
  for (const type of ['submit', 'input', 'change', 'invalid']) formulaire.addEventListener(type, (e) => e.stopPropagation());
  google.addEventListener('click', continuerAvecGoogle);
  creerCompte.addEventListener('change', () => mode(true));
  dejaCompte.addEventListener('change', () => mode(false));
  voir.addEventListener('change', () => { mdp.type = voir.checked ? 'text' : 'password'; });
  // Connexion faite dans un autre onglet, par exemple après avoir confirmé l'e-mail.
  const arreter = surChangement((u) => { if (u && !enCours) fini(u); });

  mode(!connu);
  attente(false);
  conteneur.append(formulaire);
  return { demonter };
}
