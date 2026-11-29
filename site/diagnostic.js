import { contact, ecrire } from './contact.js';
import { pret, compter, deposer } from './db.js';
import { utilisateur, deconnecter, surChangement } from './session.js';
import { monter } from './compte-formulaire.js';

// Les vues demandées selon le doute. À relire par l'expert de l'équipe.
const VUES = {
  toujours:    [['ensemble', 'Vue d’ensemble', 'La pièce ou la façade en entier.']],
  fissures:    [['fissure-entiere', 'La fissure en entier', 'Du début à la fin, si possible.'],
                ['fissure-pres', 'La fissure de près', 'Pièce de 1 € à plat contre le mur, juste à côté. Photo de face.'],
                ['fissure-dos', 'L’autre côté du mur', 'Au même endroit, si c’est accessible.']],
  humidite:    [['humidite-entiere', 'La tache en entier', 'Avec le sol ou le plafond visible.'],
                ['humidite-bas', 'Le bas du mur', 'La plinthe et le sol.'],
                ['humidite-air', 'L’aération la plus proche', 'Fenêtre, grille ou bouche.']],
  electricite: [['elec-tableau', 'Le tableau électrique', 'Porte ouverte, sans rien démonter.'],
                ['elec-detail', 'Ce qui vous inquiète', 'Prise ou fil, sans y toucher.']],
  toiture:     [['toit-dehors', 'Le toit vu du sol', 'En reculant dans la rue ou le jardin.'],
                ['toit-dessous', 'Le plafond sous le toit', 'Ou les combles, depuis la trappe.']],
  autre:       [['autre-detail', 'Le détail qui vous inquiète', 'De près. Pièce de 1 € à plat, juste à côté.']],
};

const $ = (s) => document.querySelector(s);
const form = $('#formulaire');
const etapes = [...document.querySelectorAll('[data-etape]')];
const photos = new Map(); // nom de la vue -> { fichier, apercu, numero }
const cartes = new Map(); // nom de la vue -> sa carte, gardée d'une étape à l'autre
const id = crypto.randomUUID();
const SAISIE = 'murmur-saisie';
const ETAPE_PHOTOS = 2;
const DERNIERE = etapes.length - 1;
let courante = 0;
let preparations = 0;
let numero = 0;
let compte; // { id, email }, null si déconnecté, undefined tant qu'on ne sait pas
let formulaireCompte = null;
let enCours = false;
let envoye = false;
let commence = false;

$('#demo').hidden = pret;

const doutes = () => [...form.querySelectorAll('[name=concerns]:checked')].map((c) => c.value);
const vuesUtiles = () => ['toujours', ...doutes()].flatMap((d) => VUES[d]);
const photosUtiles = () => vuesUtiles().filter(([nom]) => photos.has(nom))
  .map(([nom]) => ({ nom, fichier: photos.get(nom).fichier, numero: photos.get(nom).numero }));

// Un téléphone peut décharger l'onglet pendant que l'appareil photo est ouvert : les réponses sont
// gardées jusqu'à la fermeture de l'onglet (pas l'accord, ni les photos).
function garderSaisie() {
  try {
    const entrees = [...new FormData(form)].filter(([nom]) => nom !== 'consent');
    sessionStorage.setItem(SAISIE, JSON.stringify(entrees));
  } catch { /* stockage refusé : tant pis */ }
}
function remettreSaisie() {
  try {
    for (const [nom, valeur] of JSON.parse(sessionStorage.getItem(SAISIE)) ?? []) {
      for (const champ of form.querySelectorAll(`[name="${CSS.escape(nom)}"]`)) {
        if (champ.type === 'radio' || champ.type === 'checkbox') champ.checked ||= champ.value === valeur;
        else champ.value = valeur;
      }
    }
  } catch { /* rien à remettre */ }
}

// Un seul message à la fois, placé sous le champ concerné et lu avec lui.
function signaler(texte = '', conteneur = null, sujet = '') {
  form.querySelectorAll('[aria-invalid]').forEach((c) => { c.removeAttribute('aria-invalid'); c.removeAttribute('aria-describedby'); });
  const zone = $('#erreur');
  if (conteneur) conteneur.after(zone); else form.querySelector('.pied').prepend(zone);
  ecrire(zone, texte, sujet);
  const champ = conteneur?.querySelector('input, select, textarea');
  if (!champ) return;
  champ.setAttribute('aria-invalid', 'true');
  champ.setAttribute('aria-describedby', 'erreur');
  champ.focus();
  champ.scrollIntoView({ block: 'center' });
}

function compterPhotos() {
  const n = photosUtiles().length;
  $('#compte').textContent = courante === ETAPE_PHOTOS ? `${n} photo${n > 1 ? 's' : ''} sur ${vuesUtiles().length} vues proposées` : '';
}

function afficher(n) {
  signaler();
  courante = n;
  etapes.forEach((e, i) => { e.hidden = i !== n; });
  form.classList.toggle('etape-photos', n === ETAPE_PHOTOS);
  $('#avancement').textContent = `Étape ${n + 1} sur ${etapes.length}`;
  $('#retour').hidden = n === 0;
  $('#suite').textContent = n === DERNIERE ? 'Envoyer' : 'Continuer';
  if (n === ETAPE_PHOTOS) dessinerVues();
  compterPhotos();
  afficherCompte();
  // Un échec réseau au chargement a pu faire croire qu'il n'y avait pas de session.
  if (n === DERNIERE && compte === null) utilisateur().then((u) => u && adopter(u), () => {});
}

// La dernière étape demande un compte : sans lui, son formulaire remplace l'étape, sans rechargement.
function afficherCompte(message = '') {
  const demander = courante === DERNIERE && !compte;
  form.hidden = demander;
  $('#etape-compte').hidden = !demander;
  $('#compte-message').textContent = message;
  $('#compte-attente').hidden = compte !== undefined;
  document.querySelectorAll('[data-compte-email]').forEach((e) => { e.textContent = compte?.email ?? ''; });
  if (demander && compte === null) formulaireCompte ??= monter($('#compte-formulaire'), { surConnecte });
  if (compte && formulaireCompte) { formulaireCompte.demonter(); formulaireCompte = null; }
}

const titreVisible = () => ($('#etape-compte').hidden ? etapes[courante] : $('#etape-compte')).querySelector('h1');

function surConnecte(u, infos) {
  if (infos?.nouveau) compter('compte_cree');
  adopter(u);
}

// Le compte a pu changer ici, dans un autre onglet, ou par expiration.
function adopter(nouveau, message) {
  nouveau ??= null;
  if (envoye || enCours || (compte?.id === nouveau?.id && compte !== undefined && !message)) return;
  if (compte && compte.id !== nouveau?.id) form.elements.consent.checked = false; // l'accord est personnel
  compte = nouveau;
  afficherCompte(message);
  if (courante !== DERNIERE) return;
  titreVisible().focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function montrerEtape(n) {
  afficher(n);
  titreVisible().focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

// Chaque étape est une entrée d'historique : le bouton Retour du navigateur revient à l'étape d'avant.
function aller(n) {
  history.pushState({ etape: n }, '');
  montrerEtape(n);
}

// Décodage de secours pour les navigateurs où createImageBitmap refuse le fichier.
async function decoder(fichier) {
  try { return await createImageBitmap(fichier, { imageOrientation: 'from-image' }); } catch { /* essai suivant */ }
  const adresse = URL.createObjectURL(fichier);
  try {
    const image = new Image();
    image.src = adresse;
    await image.decode();
    return image;
  } finally { URL.revokeObjectURL(adresse); }
}

// Redessine l'image en JPEG : plus légère, et sans ses métadonnées (dont le GPS).
async function preparer(fichier) {
  const image = await decoder(fichier);
  const [largeur, hauteur] = [image.naturalWidth ?? image.width, image.naturalHeight ?? image.height];
  const echelle = Math.min(1, 2000 / Math.max(largeur, hauteur));
  const toile = document.createElement('canvas');
  toile.width = Math.max(1, Math.round(largeur * echelle));
  toile.height = Math.max(1, Math.round(hauteur * echelle));
  const dessin = toile.getContext('2d');
  dessin.fillStyle = '#fff'; // sinon la transparence d'un PNG devient noire
  dessin.fillRect(0, 0, toile.width, toile.height);
  dessin.drawImage(image, 0, 0, toile.width, toile.height);
  image.close?.();
  const blob = await new Promise((r) => toile.toBlob(r, 'image/jpeg', 0.85));
  if (!blob) throw new Error('conversion impossible');
  return blob;
}

function creerCarte(nom, titre, aide) {
  const carte = $('#modele-vue').content.firstElementChild.cloneNode(true);
  const [img, souci, retirer] = ['img', '.erreur', 'button'].map((s) => carte.querySelector(s));
  const champs = [...carte.querySelectorAll('input')];
  const [prendre, choisir] = [...carte.querySelectorAll('.prise span')];
  carte.querySelector('strong').textContent = titre;
  carte.querySelector('.aide').textContent = aide;
  carte.setAttribute('aria-label', titre);
  img.alt = `Votre photo : ${titre}`;
  souci.id = `erreur-${nom}`;
  retirer.setAttribute('aria-label', `Retirer la photo : ${titre}`);
  let dernier = 0; // si deux fichiers sont choisis coup sur coup, seul le dernier compte

  const montrer = () => {
    const p = photos.get(nom);
    img.hidden = !p; retirer.hidden = !p;
    if (p) img.src = p.apercu; else img.removeAttribute('src');
    prendre.textContent = p ? 'Reprendre' : 'Prendre une photo';
    choisir.textContent = p ? 'Choisir une autre' : 'Choisir une photo';
    champs[0].setAttribute('aria-label', `${prendre.textContent} : ${titre}`);
    champs[1].setAttribute('aria-label', `${choisir.textContent} : ${titre}`);
    compterPhotos();
  };
  const oublier = () => {
    if (photos.has(nom)) URL.revokeObjectURL(photos.get(nom).apercu);
    photos.delete(nom);
  };
  const dire = (texte) => {
    souci.textContent = texte;
    champs.forEach((c) => (texte ? c.setAttribute('aria-describedby', souci.id) : c.removeAttribute('aria-describedby')));
  };

  champs.forEach((champ) => champ.addEventListener('change', async () => {
    const [fichier] = champ.files;
    if (!fichier) return;
    const moi = ++dernier;
    signaler();
    dire('');
    carte.setAttribute('aria-busy', 'true');
    preparations += 1;
    try {
      const blob = await preparer(fichier);
      if (moi === dernier) {
        oublier();
        photos.set(nom, { fichier: blob, apercu: URL.createObjectURL(blob), numero: ++numero });
      }
    } catch {
      if (moi === dernier) dire('Cette image ne peut pas être lue. Essayez en JPEG ou en PNG.');
    } finally {
      preparations -= 1;
      champ.value = '';
      if (moi === dernier) { carte.removeAttribute('aria-busy'); montrer(); }
    }
  }));
  retirer.addEventListener('click', () => { dernier += 1; carte.removeAttribute('aria-busy'); oublier(); montrer(); champs[1].focus(); });
  montrer();
  return carte;
}

function dessinerVues() {
  $('#vues').replaceChildren(...vuesUtiles().map(([nom, titre, aide]) => {
    if (!cartes.has(nom)) cartes.set(nom, creerCarte(nom, titre, aide));
    return cartes.get(nom);
  }));
  $('#piece').hidden = !doutes().some((d) => d === 'fissures' || d === 'autre');
}

// Le premier problème de l'étape, ou null.
function probleme(n) {
  const invalide = [...etapes[n].querySelectorAll('input, select, textarea')].find((c) => !c.checkValidity());
  const conteneur = invalide?.closest('[data-erreur]') ?? (n === 1 && !doutes().length ? etapes[1].querySelector('[data-erreur]') : null);
  if (conteneur) return { texte: conteneur.dataset.erreur, conteneur };
  if (n === ETAPE_PHOTOS && preparations) return { texte: 'Une photo est encore en préparation.' };
  if (n === ETAPE_PHOTOS && !photosUtiles().length) return { texte: 'Ajoutez au moins une photo.' };
  return null;
}

function montrerMerci(ref, email) {
  form.hidden = true;
  $('#etape-compte').hidden = true;
  $('#avancement').textContent = '';
  const lien = new URL(`avis.html#${ref}`, location.href).href;
  $('#merci-lien').value = lien;
  $('#ouvrir').href = lien;
  $('#merci-ref').textContent = ref.slice(0, 8);
  $('#merci-email').textContent = email;
  document.querySelectorAll('[data-reel]').forEach((p) => { p.hidden = !pret; });
  $('[data-demo]').hidden = pret;
  if (!pret) $('#merci h1').textContent = 'Démo terminée, rien n’a été envoyé';
  document.title = `${$('#merci h1').textContent} · Previo`;
  $('#merci').hidden = false;
  $('#merci h1').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

$('#copier').addEventListener('click', async () => {
  const champ = $('#merci-lien');
  try {
    await navigator.clipboard.writeText(champ.value);
    $('#copie').textContent = 'Lien copié. Collez-le dans un message ou une note pour le garder.';
  } catch {
    champ.focus();
    champ.select();
    $('#copie').textContent = 'Le lien est sélectionné : copiez-le à la main.';
  }
});

form.addEventListener('input', () => {
  garderSaisie();
  if (!commence) { commence = true; compter('debut_formulaire'); }
});
$('#retour').addEventListener('click', () => history.back());
$('#compte-retour').addEventListener('click', () => history.back());
$('#changer').addEventListener('click', async () => {
  signaler();
  try { await deconnecter(); adopter(null); } catch (err) { signaler(err.message); }
});

window.addEventListener('popstate', (e) => {
  if (envoye) { location.replace('./'); return; } // rien à reprendre : la suite mène à l'accueil
  if (enCours) { history.pushState({ etape: courante }, ''); return; } // on ne quitte pas l'étape pendant l'envoi
  montrerEtape(e.state?.etape ?? 0);
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (enCours || envoye) return;
  const souci = probleme(courante);
  signaler(souci?.texte, souci?.conteneur);
  if (souci) return;
  if (courante < DERNIERE) { aller(courante + 1); return; }

  // Les boutons du navigateur permettent de sauter une étape : on revérifie tout avant d'envoyer.
  const oubli = etapes.findIndex((_, i) => probleme(i));
  if (oubli >= 0) {
    aller(oubli);
    const { texte, conteneur } = probleme(oubli);
    signaler(texte, conteneur);
    return;
  }

  const f = new FormData(form);
  const texte = (n) => f.get(n).trim() || null;
  const envoyePar = compte;
  const demande = {
    id, property_type: f.get('property_type'), location: texte('location'), construction_period: f.get('construction_period'), purchase_stage: f.get('purchase_stage'),
    concerns: doutes(), description: texte('description'), consent: true,
  };
  enCours = true;
  const boutons = [$('#suite'), $('#retour')];
  boutons.forEach((b) => { b.disabled = true; });
  $('#suite').textContent = 'Envoi…';
  try {
    const ref = await deposer(demande, photosUtiles(), envoyePar, (i, total) => {
      $('#suite').textContent = `Photo ${i} sur ${total}…`;
      $('#compte').textContent = `Envoi de la photo ${i} sur ${total}`;
    });
    envoye = true;
    compter('envoi');
    try { sessionStorage.removeItem(SAISIE); } catch { /* sans effet */ }
    // La confirmation remplace cette étape : recharger la page la montre encore.
    history.replaceState({ merci: ref, email: envoyePar.email }, '');
    montrerMerci(ref, envoyePar.email);
  } catch (err) {
    enCours = false;
    if (err.cas === 'limite') {
      signaler('Ce compte a atteint son nombre maximal de demandes. Supprimez-en une dans « Mon compte », puis réessayez : vos photos sont toujours là.');
      return;
    }
    if (err.cas) {
      const suivant = err.cas === 'deconnecte' ? null : await utilisateur().catch(() => null);
      adopter(suivant, suivant ? '' : 'Votre session a expiré. Reconnectez-vous : vos photos sont toujours là.');
      if (suivant) signaler('Le compte a changé. Vérifiez l’adresse affichée, puis envoyez à nouveau.');
      return;
    }
    console.error(err);
    // Le serveur a répondu non (droits, contrainte, fichier refusé) : la connexion n'y est pour rien.
    const refus = /^(22|23|42|PGRST)/.test(err?.code) || /^4/.test(err?.status);
    signaler(refus
      ? `L’envoi a été refusé.${contact ? ` Écrivez-nous : ${contact}.` : ' Réessayez plus tard.'} Vos réponses et vos photos sont toujours là.`
      : `L’envoi a échoué. Vérifiez votre connexion et réessayez : vos photos sont toujours là.${contact ? ` Si l’échec se répète, écrivez-nous : ${contact}.` : ''}`, null, 'Previo : échec de l’envoi de photos');
  } finally {
    boutons.forEach((b) => { b.disabled = false; });
    if (!envoye) { $('#suite').textContent = 'Envoyer'; $('#compte').textContent = ''; }
  }
});

window.addEventListener('beforeunload', (e) => { if (photos.size && !envoye) e.preventDefault(); });

// Retour sur la page (rechargement, onglet déchargé, bouton Retour) : reprendre là où on en était.
history.scrollRestoration = 'manual';
if (history.state?.merci) {
  envoye = true;
  montrerMerci(history.state.merci, history.state.email);
} else {
  remettreSaisie();
  const voulue = history.state?.etape ?? 0;
  const manque = etapes.findIndex((_, i) => probleme(i));
  const etape = manque < 0 ? voulue : Math.min(voulue, manque);
  $('#reprise').hidden = etape < ETAPE_PHOTOS;
  if (history.state?.etape === undefined) history.replaceState({ etape }, '');
  afficher(etape);
  if (etape < voulue) history.go(etape - voulue);
  surChangement((u) => { if (!(u && formulaireCompte)) adopter(u); }); // monté, le formulaire s'en charge
  utilisateur().catch(() => null).then((u) => { if (compte === undefined) adopter(u); });
}
