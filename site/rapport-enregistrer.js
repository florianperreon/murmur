// « Enregistrer dans mon compte », pour le rapport affiché. Rien ne part avant le clic, pas même la lecture
// du compte. Déconnecté : le formulaire de compte s'ouvre par-dessus le rapport, qui reste en place.
import { enregistrer } from './analyses.js';
import { monter as monterCompte } from './compte-formulaire.js';
import { compter } from './db.js';
import { surDossier } from './rapport-dossier.js';
import { aRegarder } from './rapport-chapitres.js';
import { pret } from './session.js';

const STYLE = `
.enregistrer { margin-top: 18px; }
.enregistrer .note, .enregistrer .etat-enr { margin: 8px 0 0; max-width: 72ch; }
.enregistrer .etat-enr { font-weight: 600; overflow-wrap: anywhere; }
.enregistrer .etat-enr:empty { display: none; }
.enregistrer .en-erreur { color: var(--urgent); }
.enregistrer dialog { width: min(520px, calc(100vw - 32px)); padding: 24px; border: 1.5px solid var(--encre); border-radius: 14px; background: var(--carte); color: inherit; }
.enregistrer dialog::backdrop { background: rgb(12 18 34 / .6); }
.enregistrer dialog h2 { font-size: 1.45rem; }
.enregistrer dialog h2:focus { outline: none; }
.enregistrer dialog > .discret { min-height: 44px; }
.enregistrer dialog .erreur:empty { display: none; }
@media print { .enregistrer { display: none !important; } }
`;

const creer = (balise, proprietes = {}, ...enfants) => {
  const e = Object.assign(document.createElement(balise), proprietes);
  e.append(...enfants);
  return e;
};

/** Se monte dans un conteneur vide. Masqué tant qu'aucun rapport n'est affiché en entier. */
export function monter(conteneur) {
  const note = creer('p', { id: 'enregistrer-note', className: 'note', textContent: 'Gardés : l’adresse, sa position, sa commune, la date et le nombre de points à regarder. Ni le rapport, ni vos documents. Vous seul les voyez sur ce site, et vous pouvez les supprimer dans Mon compte.' });
  const bouton = creer('button', { type: 'button', className: 'bouton sec petit', textContent: 'Enregistrer dans mon compte' });
  bouton.setAttribute('aria-describedby', note.id);
  const etat = creer('p', { className: 'etat-enr' });
  etat.setAttribute('role', 'status');

  const titre = creer('h2', { id: 'enregistrer-titre', tabIndex: -1, textContent: 'Un compte pour garder cette analyse' });
  titre.autofocus = true;
  const raison = creer('p', { className: 'erreur' });
  const place = creer('div');
  const fermer = creer('button', { type: 'button', className: 'discret', textContent: 'Revenir au rapport' });
  const boite = creer('dialog', {}, titre, creer('p', { textContent: 'Le rapport reste ouvert. Rien n’est enregistré tant que vous ne cliquez pas sur « Enregistrer dans mon compte ».' }), raison, place, fermer);
  boite.setAttribute('aria-labelledby', titre.id);

  conteneur.classList.add('enregistrer');
  conteneur.append(creer('style', { textContent: STYLE }), bouton, etat, note, boite);

  let analyse = null;    // ce qui serait gardé
  let enCours = false;
  let tour = 0;          // une réponse venue pour un autre rapport ne s'affiche pas
  let formulaire = null;

  function dire(texte, { erreur = false, lien = false } = {}) {
    etat.classList.toggle('en-erreur', erreur);
    etat.replaceChildren(texte);
    if (!lien) return;
    const a = creer('a', { href: 'compte.html', target: '_blank', rel: 'noopener', textContent: 'Voir mes analyses' });
    a.setAttribute('aria-label', 'Voir mes analyses (nouvel onglet)');
    etat.append(' ', a);
  }

  function demanderCompte(message) {
    raison.textContent = message;
    formulaire ??= monterCompte(place, {
      surConnecte({ email }, { nouveau }) {
        formulaire = null;
        if (nouveau) compter('compte_cree');
        boite.close();
        dire(`Connecté : ${email}. Cliquez sur « Enregistrer dans mon compte » pour garder cette analyse.`);
        bouton.focus();
      },
    });
    if (!boite.open) boite.showModal();
  }
  fermer.addEventListener('click', () => boite.close());
  boite.addEventListener('close', () => { formulaire?.demonter(); formulaire = null; });

  bouton.addEventListener('click', async () => {
    if (enCours || !analyse) return;
    const cet = ++tour;
    enCours = true;
    dire('Enregistrement…');
    try {
      const { deja, email } = await enregistrer(analyse);
      if (cet !== tour) return;
      const fait = deja ? `Déjà enregistrée aujourd’hui dans votre compte ${email}.` : `Enregistrée dans votre compte ${email}.`;
      if (pret) dire(fait, { lien: true }); else dire('Mode démo : rien n’est enregistré.');
    } catch (e) {
      if (cet !== tour) return;
      if (e.code === 'deconnecte' || e.code === 'session') {
        dire('');
        demanderCompte(e.code === 'session' ? e.message : '');
      } else dire(e.message, { erreur: true, lien: e.code === 'limite' });
    } finally {
      if (cet === tour) enCours = false;
    }
  });

  surDossier((d) => {
    if (!d.pret || d.libelle !== analyse?.label) {
      tour++;
      enCours = false;
      dire('');
      if (boite.open) boite.close();
    }
    analyse = d.pret ? { label: d.libelle, lat: d.lat, lon: d.lon, codeCommune: d.codeCommune, points: aRegarder(d.chapitres) } : null;
    conteneur.hidden = !d.pret;
  });
}
