import { config } from './config.js';
import { pret, compter, deposer } from './db.js';

// Les vues demandées selon le doute. À relire par l'expert de l'équipe.
const VUES = {
  toujours:    [['ensemble', 'Vue d’ensemble', 'La pièce ou la façade en entier.']],
  fissures:    [['fissure-entiere', 'La fissure en entier', 'Du début à la fin, si possible.'],
                ['fissure-pres', 'La fissure de près', 'Avec une pièce de 1 € posée à côté.'],
                ['fissure-dos', 'L’autre côté du mur', 'Au même endroit, si c’est accessible.']],
  humidite:    [['humidite-entiere', 'La tache en entier', 'Avec le sol ou le plafond visible.'],
                ['humidite-bas', 'Le bas du mur', 'La plinthe et le sol.'],
                ['humidite-air', 'L’aération la plus proche', 'Fenêtre, grille ou bouche.']],
  electricite: [['elec-tableau', 'Le tableau électrique', 'Porte ouverte, sans rien démonter.'],
                ['elec-detail', 'Ce qui vous inquiète', 'Prise ou fil, sans y toucher.']],
  toiture:     [['toit-dehors', 'Le toit vu du sol', 'En reculant dans la rue ou le jardin.'],
                ['toit-dessous', 'Le plafond sous le toit', 'Ou les combles, depuis la trappe.']],
  autre:       [['autre-detail', 'Le détail qui vous inquiète', 'De près, avec une pièce de 1 € à côté.']],
};

const $ = (s) => document.querySelector(s);
const form = $('#formulaire');
const etapes = [...document.querySelectorAll('[data-etape]')];
const photos = new Map(); // nom de la vue -> { fichier, apercu }
const id = crypto.randomUUID();
let courante = 0;
let preparations = 0;
let envoye = false;
let commence = false;

$('#demo').hidden = pret;
if (config.contact) document.querySelector('[data-contact]').textContent = config.contact;

const doutes = () => [...form.querySelectorAll('[name=doutes]:checked')].map((c) => c.value);
const vuesUtiles = () => ['toujours', ...doutes()].flatMap((d) => VUES[d]);
const photosUtiles = () => vuesUtiles().filter(([nom]) => photos.has(nom)).map(([nom]) => ({ nom, fichier: photos.get(nom).fichier }));

function afficher(n) {
  courante = n;
  etapes.forEach((e, i) => { e.hidden = i !== n; });
  $('#avancement').textContent = `Étape ${n + 1} sur ${etapes.length}`;
  $('#retour').hidden = n === 0;
  $('#suite').textContent = n === etapes.length - 1 ? 'Envoyer' : 'Continuer';
  $('#erreur').textContent = '';
  if (n === 2) dessinerVues();
}

function aller(n) {
  afficher(n);
  etapes[n].querySelector('h1').focus();
  window.scrollTo(0, 0);
}

// Redessine l'image en JPEG : plus légère, et sans ses métadonnées (dont le GPS).
async function preparer(fichier) {
  const image = await createImageBitmap(fichier, { imageOrientation: 'from-image' });
  const echelle = Math.min(1, 2000 / Math.max(image.width, image.height));
  const toile = document.createElement('canvas');
  toile.width = Math.round(image.width * echelle);
  toile.height = Math.round(image.height * echelle);
  toile.getContext('2d').drawImage(image, 0, 0, toile.width, toile.height);
  image.close();
  const blob = await new Promise((r) => toile.toBlob(r, 'image/jpeg', 0.85));
  if (!blob) throw new Error('conversion impossible');
  return blob;
}

function dessinerVues() {
  $('#vues').replaceChildren(...vuesUtiles().map(([nom, titre, aide]) => {
    const carte = document.createElement('div');
    carte.className = 'vue';
    carte.innerHTML = `<label><span class="cadre"><img alt="" hidden><span>Ajouter</span></span>
      <strong>${titre}</strong><small>${aide}</small><input type="file" accept="image/*"></label>
      <button type="button" class="discret" aria-label="Retirer la photo : ${titre}">Retirer</button>`;
    const [img, texte, champ, retirer] = ['img', '.cadre span', 'input', 'button'].map((s) => carte.querySelector(s));
    const montrer = () => {
      const p = photos.get(nom);
      img.hidden = !p; texte.hidden = Boolean(p); retirer.hidden = !p;
      if (p) img.src = p.apercu; else img.removeAttribute('src');
    };
    const oublier = () => {
      if (photos.has(nom)) URL.revokeObjectURL(photos.get(nom).apercu);
      photos.delete(nom);
    };
    champ.addEventListener('change', async () => {
      const [fichier] = champ.files;
      if (!fichier) return;
      $('#erreur').textContent = '';
      texte.textContent = 'Préparation…';
      preparations += 1;
      try {
        const blob = await preparer(fichier);
        oublier();
        photos.set(nom, { fichier: blob, apercu: URL.createObjectURL(blob) });
      } catch {
        $('#erreur').textContent = `« ${titre} » : cette image ne peut pas être lue. Essayez en JPEG ou en PNG.`;
      } finally {
        preparations -= 1;
        texte.textContent = 'Ajouter';
        champ.value = '';
        montrer();
      }
    });
    retirer.addEventListener('click', () => { oublier(); montrer(); champ.focus(); });
    montrer();
    return carte;
  }));
}

function probleme() {
  const invalide = [...etapes[courante].querySelectorAll('input, select, textarea')].find((c) => !c.checkValidity());
  if (invalide) { invalide.reportValidity(); return 'Il manque une réponse.'; }
  if (courante === 1 && !doutes().length) return 'Cochez au moins une case.';
  if (courante === 2 && preparations) return 'Une photo est encore en préparation.';
  if (courante === 2 && !photosUtiles().length) return 'Ajoutez au moins une photo.';
  return '';
}

form.addEventListener('input', () => {
  if (!commence) { commence = true; compter('debut_formulaire'); }
});
$('#retour').addEventListener('click', () => aller(courante - 1));

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const souci = probleme();
  $('#erreur').textContent = souci;
  if (souci) return;
  if (courante < etapes.length - 1) { aller(courante + 1); return; }

  const f = new FormData(form);
  const texte = (n) => f.get(n).trim() || null;
  const demande = {
    id, type_bien: f.get('type_bien'), lieu: texte('lieu'), epoque: f.get('epoque'), moment: f.get('moment'),
    doutes: doutes(), description: texte('description'), email: texte('email'), consentement: true,
  };
  const boutons = [$('#suite'), $('#retour')];
  boutons.forEach((b) => { b.disabled = true; });
  $('#suite').textContent = 'Envoi…';
  try {
    await deposer(demande, photosUtiles(), (i, total) => { $('#suite').textContent = `Photo ${i} sur ${total}…`; });
    envoye = true;
    compter('envoi');
    form.hidden = true;
    $('#avancement').textContent = '';
    $('#merci-email').textContent = demande.email;
    $('#merci-ref').textContent = id.slice(0, 8);
    if (!pret) $('#merci h1').textContent = 'Démo terminée, rien n’a été envoyé';
    $('#merci').hidden = false;
    $('#merci h1').focus();
  } catch (err) {
    console.error(err);
    $('#erreur').textContent = 'L’envoi a échoué. Vérifiez votre connexion et réessayez : vos photos sont toujours là.';
  } finally {
    boutons.forEach((b) => { b.disabled = false; });
    $('#suite').textContent = 'Envoyer';
  }
});

window.addEventListener('beforeunload', (e) => { if (photos.size && !envoye) e.preventDefault(); });
afficher(0);
