// Formulaire « Créer un compte » / « J'ai déjà un compte », sans rechargement.
// Se monte n'importe où, y compris dans un autre <form> : ses champs n'ont pas de `name`, son
// formulaire est le sien et ses événements ne remontent pas. N'a besoin que de style.css.
import { connecter, inscrire, MDP_MIN, surChangement } from './session.js';

let numero = 0;

const creer = (balise, proprietes = {}, ...enfants) => {
  const e = Object.assign(document.createElement(balise), proprietes);
  e.append(...enfants);
  return e;
};

/**
 * @param {HTMLElement} conteneur
 * @param {{ surConnecte: (utilisateur: { id: string, email: string }, infos: { nouveau: boolean }) => void }} options
 *   appelé une fois ; `nouveau` : le compte vient d'être créé ici (à compter, `compter('compte_cree')`)
 */
export function monter(conteneur, { surConnecte }) {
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

  const formulaire = creer('form', { noValidate: true }, choix,
    creer('label', { className: 'champ' }, 'E-mail', email),
    creer('label', { className: 'champ' }, 'Mot de passe ', aide, mdp),
    creer('label', { className: 'accord' }, voir, creer('span', { textContent: 'Afficher le mot de passe' })),
    message, creer('p', { className: 'action' }, bouton));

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
    mdp.value = '';
    formulaire.remove();
  }

  async function envoyer() {
    const inscription = creation;
    dire('');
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
  creerCompte.addEventListener('change', () => mode(true));
  dejaCompte.addEventListener('change', () => mode(false));
  voir.addEventListener('change', () => { mdp.type = voir.checked ? 'text' : 'password'; });
  // Connexion faite dans un autre onglet, par exemple après avoir confirmé l'e-mail.
  const arreter = surChangement((u) => { if (u && !enCours) fini(u); });

  mode(true);
  conteneur.append(formulaire);
  return { demonter };
}
