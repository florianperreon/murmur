// « Enregistrer dans mon compte », pour le rapport affiché. Rien ne part avant le clic, pas même la lecture
// du compte. Déconnecté : la fenêtre de connexion s'ouvre par-dessus le rapport, qui reste en place ; une fois
// connecté, l'enregistrement demandé se fait, une seule fois.
import { enregistrer } from './analyses.js';
import { surDossier } from './rapport-dossier.js';
import { aRegarder } from './rapport-chapitres.js';
import { pret } from './session.js';

const STYLE = `
.enregistrer { margin-top: 18px; }
.enregistrer .note, .enregistrer .etat-enr { margin: 8px 0 0; max-width: 72ch; }
.enregistrer .etat-enr { font-weight: 600; overflow-wrap: anywhere; }
.enregistrer .etat-enr:empty { display: none; }
.enregistrer .en-erreur { color: var(--urgent); }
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

  conteneur.classList.add('enregistrer');
  conteneur.append(creer('style', { textContent: STYLE }), bouton, etat, note);

  let analyse = null;    // ce qui serait gardé
  let enCours = false;
  let tour = 0;          // une réponse venue pour un autre rapport ne s'affiche pas
  let fenetre = null;    // connexion demandée pour ce rapport

  function dire(texte, { erreur = false, lien = false, nom = 'Voir mes analyses' } = {}) {
    etat.classList.toggle('en-erreur', erreur);
    etat.replaceChildren(texte);
    if (!lien) return;
    const a = creer('a', { href: 'compte.html', target: '_blank', rel: 'noopener', textContent: nom });
    a.setAttribute('aria-label', `${nom} (nouvel onglet)`);
    etat.append(' ', a);
  }

  async function demanderCompte(message) {
    const cet = tour;
    let ouvrirConnexion;
    try { ({ ouvrirConnexion } = await import('./connexion.js')); } catch (e) {
      console.error(e);
      // Le rapport et les documents déposés restent : le compte s'ouvre à côté.
      if (cet === tour) dire('La fenêtre de connexion ne se charge pas. Connectez-vous à côté, puis recommencez.', { erreur: true, lien: true, nom: 'Ouvrir mon compte' });
      return;
    }
    if (cet !== tour) return; // un autre bien est affiché
    fenetre = ouvrirConnexion({
      titre: 'Un compte pour garder cette analyse',
      raison: 'Le rapport reste ouvert. Dès que vous êtes connecté, cette analyse est enregistrée dans votre compte.',
      alerte: message, dejaCompte: Boolean(message), origine: bouton, surConnecte: garder,
    });
  }

  async function garder() {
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
  }
  bouton.addEventListener('click', garder);
  addEventListener('deconnexion-faite', () => { if (!enCours) dire(''); }); // l'e-mail affiché ici part aussi

  surDossier((d) => {
    if (!d.pret || d.libelle !== analyse?.label) {
      tour++;
      enCours = false;
      dire('');
      fenetre?.fermer();
    }
    analyse = d.pret ? { label: d.libelle, lat: d.lat, lon: d.lon, codeCommune: d.codeCommune, points: aRegarder(d.chapitres) } : null;
    conteneur.hidden = !d.pret;
  });
}
