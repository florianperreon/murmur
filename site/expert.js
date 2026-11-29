import { pret, base, cheminsSurs } from './expert-db.js';

const DOUTES = { fissures: 'Fissures', humidite: 'Humidité', electricite: 'Électricité', toiture: 'Toiture', autre: 'Autre chose' };
// Mêmes noms et mêmes titres que VUES dans diagnostic.js : à tenir à jour ensemble.
const LEGENDES = {
  ensemble: 'Vue d’ensemble',
  'fissure-entiere': 'La fissure en entier', 'fissure-pres': 'La fissure de près, avec une pièce de 1 €', 'fissure-dos': 'L’autre côté du mur',
  'humidite-entiere': 'La tache en entier', 'humidite-bas': 'Le bas du mur', 'humidite-air': 'L’aération la plus proche',
  'elec-tableau': 'Le tableau électrique', 'elec-detail': 'Électricité : ce qui inquiète',
  'toit-dehors': 'Le toit vu du sol', 'toit-dessous': 'Le plafond sous le toit',
  'autre-detail': 'Le détail qui inquiète, avec une pièce de 1 €',
};
const ETAPES = ['Vues de l’accueil', 'Clics pour commencer', 'Formulaires commencés', 'Comptes créés', 'Demandes envoyées'];
const CHAMPS = ['verdict', 'observed', 'unknown', 'who_to_call', 'questions'];
const ORDRE = ['nouvelle', 'en cours', 'envoyée'];

const $ = (s) => document.querySelector(s);
const vues = { connexion: $('#connexion'), liste: $('#liste'), detail: $('#detail') };
const saisies = new Map(); // avis en cours de rédaction, par demande : changer de page n'efface rien
let demandes = [];
let connecte = false;

const el = (nom, texte, classe) => {
  const e = document.createElement(nom);
  if (texte) e.textContent = texte;
  if (classe) e.className = classe;
  return e;
};
const date = (iso) => new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const titre = (d) => `${majuscule(d.property_type)} · ${d.concerns.map((x) => DOUTES[x] ?? x).join(', ')}`;
const etat = (d) => (d.published_at && d.status !== 'envoyée' ? 'Publiée, acheteur à prévenir' : majuscule(d.status));
const classeEtat = (d) => `etat ${{ nouvelle: 'nouvelle', 'en cours': 'cours' }[d.status] ?? ''}`;

function confirmer(question, suite, oui, danger = true) {
  const boite = $('#confirmer');
  $('#t-confirmer').textContent = question;
  $('#d-confirmer').textContent = suite;
  $('[data-non]').textContent = danger ? 'Garder' : 'Revenir';
  $('[data-oui]').textContent = oui;
  $('[data-oui]').classList.toggle('danger', danger);
  boite.returnValue = '';
  boite.showModal();
  return new Promise((r) => boite.addEventListener('close', () => r(boite.returnValue === 'oui'), { once: true }));
}
// Changement de page ou session expirée : la question ne tient plus, la réponse est non.
const fermerBoites = () => { if ($('#zoom').open) $('#zoom').close(); if ($('#confirmer').open) $('#confirmer').close(''); };

function montrer(nom) {
  for (const [n, v] of Object.entries(vues)) v.hidden = n !== nom;
  $('#sortir').hidden = nom === 'connexion';
  window.scrollTo(0, 0);
  vues[nom].querySelector('h1').focus();
}

// ---------- Liste ----------

// À traiter : la plus ancienne d'abord. Terminées : la plus récente d'abord.
const trier = (a, b) => ORDRE.indexOf(a.status) - ORDRE.indexOf(b.status)
  || a.created_at.localeCompare(b.created_at) * (a.status === 'envoyée' ? -1 : 1);

function dessinerListe() {
  $('#demandes').replaceChildren(...[...demandes].sort(trier).map((d) => {
    const li = el('li');
    const lien = el('a');
    lien.href = `#${d.id}`;
    const photos = d.photos.length;
    const details = [pret ? null : 'Exemple fictif', d.purchase_stage, `${photos} photo${photos > 1 ? 's' : ''}`, date(d.created_at)];
    lien.append(el('strong', titre(d)), el('span', etat(d), classeEtat(d)), el('small', details.filter(Boolean).join(' · ')));
    li.append(lien);
    return li;
  }));
  $('#vide').hidden = demandes.length > 0;
}

async function dessinerCompteurs() {
  if (!pret) $('#compteurs-note').textContent = 'Exemple fictif.';
  try {
    const nombres = await base.compteurs();
    $('#compteurs').replaceChildren(...ETAPES.map((nom, i) => {
      const bloc = el('div');
      bloc.append(el('dt', nom), el('dd', nombres[i].toLocaleString('fr-FR')));
      return bloc;
    }));
  } catch (e) {
    console.error(e);
    $('#compteurs').replaceChildren(el('p', 'Compteurs indisponibles.', 'note'));
  }
}

// Chemins bruts, sans aperçu : on n'ouvre pas les photos d'un envoi abandonné.
let abandonnees = [];
async function dessinerAbandonnees(suite = '') {
  const erreur = $('#abandonnees .erreur');
  try {
    abandonnees = await base.photosSansDemande();
    const n = abandonnees.length;
    $('#abandonnees').hidden = !n && !suite;
    $('#abandonnees details').hidden = $('#vider').hidden = !n;
    $('#abandonnees-nombre').textContent = suite || `${n} photo${n > 1 ? 's' : ''} de plus d’un jour, rattachée${n > 1 ? 's' : ''} à aucune demande${pret ? '' : ' (exemple fictif)'}. Envoi abandonné, photo remplacée ou compte supprimé.`;
    $('#abandonnees ul').replaceChildren(...abandonnees.map((c) => el('li', c)));
    $('#vider').textContent = n > 1 ? `Supprimer ces ${n} photos` : 'Supprimer cette photo';
    erreur.textContent = '';
  } catch (e) {
    console.error(e);
    $('#abandonnees').hidden = false;
    erreur.textContent = 'Les photos sans demande n’ont pas pu être vérifiées.';
  }
}
$('#vider').addEventListener('click', async () => {
  if (!await confirmer('Supprimer ces photos ?', 'Elles seront effacées définitivement.', 'Supprimer')) return;
  $('#vider').disabled = true;
  try {
    await base.supprimerPhotos(abandonnees);
    await dessinerAbandonnees();
    if (!abandonnees.length) await dessinerAbandonnees('Photos supprimées.');
  } catch (e) {
    console.error(e);
    $('#abandonnees .erreur').textContent = 'La suppression n’est pas complète. « Actualiser », puis réessayez.';
  } finally {
    $('#vider').disabled = false;
  }
});

async function charger() {
  const erreur = vues.liste.querySelector('.erreur');
  erreur.textContent = '';
  dessinerCompteurs();
  dessinerAbandonnees();
  try {
    demandes = await base.demandes();
    dessinerListe();
  } catch (e) {
    console.error(e);
    erreur.textContent = 'Les demandes n’ont pas pu être chargées. Vérifiez votre connexion, puis « Actualiser ».';
  }
}

// ---------- Détail ----------

function dessinerDetail(demande) {
  let d = demande;
  const vue = $('#t-detail').content.cloneNode(true);
  const q = (s) => vue.querySelector(s);
  const parties = Object.fromEntries(['titre', 'etat', 'recue', 'erreur', 'infos', 'photos', 'photos-etat', 'recharger', 'erreur-avis', 'message',
    'brouillon', 'publier', 'publie', 'publie-le', 'lien', 'copier', 'mail', 'envoyee', 'supprimer'].map((n) => [n, q(`[data-${n}]`)]));
  const form = q('form');
  const champs = form.elements;

  parties.titre.textContent = titre(d);
  parties.recue.textContent = `${pret ? '' : 'Exemple fictif. '}Reçue le ${date(d.created_at)}. Référence ${d.id.slice(0, 8)}.`;
  for (const [nom, valeur] of [['Construction', d.construction_period], ['Lieu', d.location], ['Étape', d.purchase_stage], ['Description', d.description], ['E-mail', d.email]]) {
    parties.infos.append(el('dt', nom), el('dd', valeur || 'Non précisé'));
  }

  // Photos, par adresses signées de courte durée.
  async function photos() {
    parties.recharger.hidden = true;
    parties['photos-etat'].textContent = 'Chargement des photos…';
    try {
      const recues = await base.photos(d);
      const absente = () => { parties.recharger.hidden = false; return el('p', 'Photo indisponible.', 'absente'); };
      parties.photos.replaceChildren(...recues.map(({ chemin, url }) => {
        const nom = chemin.slice(chemin.lastIndexOf('/') + 1, -4).replace(/-\d+$/, ''); // « -2 » : photo remplacée
        const legende = LEGENDES[nom] ?? nom;
        const figure = el('figure');
        if (url) {
          const bouton = el('button');
          bouton.type = 'button';
          bouton.setAttribute('aria-label', `Agrandir : ${legende}`);
          const img = el('img');
          img.alt = legende;
          img.addEventListener('error', () => bouton.replaceWith(absente()));
          img.src = url;
          bouton.append(img);
          bouton.addEventListener('click', () => agrandir(url, legende));
          figure.append(bouton);
        } else figure.append(absente());
        figure.append(el('figcaption', legende));
        return figure;
      }));
      const ecartees = d.photos.length - cheminsSurs(d).length;
      parties['photos-etat'].textContent = ecartees ? `${ecartees} photo(s) ignorée(s) : adresse incorrecte.` : '';
    } catch (e) {
      console.error(e);
      parties['photos-etat'].textContent = 'Les photos n’ont pas pu être chargées.';
      parties.recharger.hidden = false;
    }
  }
  parties.recharger.addEventListener('click', photos);

  // Avis.
  const lire = () => Object.fromEntries(CHAMPS.map((c) => [c, champs[c].value.trim() || null]));
  const modifie = () => { const v = lire(); return CHAMPS.some((c) => v[c] !== (d[c] ?? null)); };
  for (const [c, v] of Object.entries(saisies.get(d.id) ?? d)) if (CHAMPS.includes(c)) champs[c].value = v ?? '';

  function rafraichir() {
    parties.etat.textContent = etat(d);
    parties.etat.className = classeEtat(d);
    parties.brouillon.hidden = Boolean(d.published_at); // après publication, tout enregistrement est visible de l'acheteur
    parties.publier.textContent = d.published_at ? 'Publier la correction' : 'Publier';
    parties.publie.hidden = !d.published_at;
    parties.envoyee.disabled = d.status === 'envoyée';
    parties.envoyee.textContent = d.status === 'envoyée' ? 'Envoyée' : 'Marquer comme envoyée';
    if (!d.published_at) return;
    const url = `${new URL('avis.html', location.href).href}#${d.id}`;
    parties['publie-le'].textContent = `Avis publié le ${date(d.published_at)}.`;
    parties.lien.value = url;
    const corps = `Bonjour,\n\nNotre expert a regardé vos photos. Votre premier avis est ici :\n${url}\n\n`
      + 'Il porte sur les seules photos reçues. Il est indicatif et ne remplace pas une expertise sur place.\n\nL’équipe Baraque O Pourquoi ?';
    parties.mail.href = `mailto:${encodeURIComponent(d.email).replace('%40', '@')}?subject=${encodeURIComponent('Votre premier avis est prêt')}&body=${encodeURIComponent(corps.replaceAll('\n', '\r\n'))}`;
  }

  async function enregistrer(valeurs, message) {
    const boutons = [parties.brouillon, parties.publier, parties.envoyee, parties.supprimer];
    boutons.forEach((b) => { b.disabled = true; });
    parties['erreur-avis'].textContent = '';
    parties.message.textContent = 'Enregistrement…';
    try {
      d = await base.enregistrer(d.id, valeurs);
      demandes = demandes.map((x) => (x.id === d.id ? d : x));
      if (!modifie()) saisies.delete(d.id);
      parties.message.textContent = message;
    } catch (e) {
      console.error(e);
      parties.message.textContent = '';
      parties['erreur-avis'].textContent = 'L’enregistrement a échoué. Votre texte est toujours là, réessayez.';
    } finally {
      boutons.forEach((b) => { b.disabled = false; });
      rafraichir();
    }
  }

  const prendreEnMain = () => (d.status === 'nouvelle' ? { status: 'en cours' } : {});

  function manque(v) {
    if (!v.verdict) return ['verdict', 'Choisissez un niveau.'];
    if (!v.observed) return ['observed', 'Remplissez « Ce qui se voit ».'];
    if (!v.unknown) return ['unknown', 'Remplissez « Ce qu’on ne sait pas ».'];
    if (!v.who_to_call && v.verdict !== "rien d'urgent") return ['who_to_call', 'Remplissez « Qui appeler ».'];
    return null;
  }

  form.addEventListener('input', () => {
    parties.message.textContent = d.published_at && modifie() ? 'Modifications pas encore publiées.' : '';
    if (modifie()) saisies.set(d.id, lire()); else saisies.delete(d.id);
  });
  parties.brouillon.addEventListener('click', () => enregistrer({ ...lire(), ...prendreEnMain() }, 'Brouillon enregistré. L’acheteur ne le voit pas.'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (parties.publier.disabled) return;
    const valeurs = lire();
    const souci = manque(valeurs);
    parties['erreur-avis'].textContent = souci ? souci[1] : '';
    if (souci) { (champs[souci[0]][0] ?? champs[souci[0]]).focus(); return; }
    if (!await confirmer('Publier cet avis ?', 'L’acheteur pourra le lire avec son lien.', 'Publier', false)) return;
    // 'now' est lu par la base : c'est son heure qui compte, pas celle de ce poste.
    enregistrer({ ...valeurs, ...prendreEnMain(), published_at: 'now' }, 'Avis publié.');
  });
  parties.envoyee.addEventListener('click', () => enregistrer({ status: 'envoyée' }, 'Demande marquée comme envoyée.'));
  parties.copier.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(parties.lien.value);
      parties.copier.textContent = 'Lien copié';
      setTimeout(() => { parties.copier.textContent = 'Copier le lien'; }, 2000);
    } catch { parties.lien.focus(); parties.lien.select(); }
  });

  parties.supprimer.addEventListener('click', async () => {
    if (!await confirmer('Supprimer cette demande ?', 'La demande, ses photos et son avis seront effacés définitivement.', 'Supprimer')) return;
    parties.supprimer.disabled = true;
    try {
      await base.supprimer(d);
      demandes = demandes.filter((x) => x.id !== d.id);
      saisies.delete(d.id);
      location.hash = '';
    } catch (e) {
      console.error(e);
      parties.supprimer.disabled = false;
      parties.erreur.textContent = 'La suppression n’est pas complète. Réessayez.';
      parties.erreur.scrollIntoView({ block: 'center' });
    }
  });

  rafraichir();
  if (saisies.has(d.id)) parties.message.textContent = 'Modifications pas encore enregistrées.';
  vues.detail.replaceChildren(vue);
  photos();
}

function agrandir(url, legende) {
  const zoom = $('#zoom');
  zoom.querySelector('img').src = url;
  zoom.querySelector('img').alt = legende;
  zoom.querySelector('[data-legende]').textContent = legende;
  zoom.showModal();
}
$('#zoom').addEventListener('close', () => $('#zoom img').removeAttribute('src'));

// ---------- Navigation ----------

function naviguer() {
  if (!connecte) return;
  fermerBoites();
  const d = demandes.find((x) => x.id === location.hash.slice(1));
  if (d) { dessinerDetail(d); montrer('detail'); } else { vues.detail.replaceChildren(); dessinerListe(); montrer('liste'); }
}

async function ouvrir() {
  connecte = true;
  await charger();
  naviguer();
}

// Une session expirée garde les saisies en mémoire : elles reviennent après reconnexion.
function fermer(oublier = false) {
  connecte = false;
  demandes = [];
  if (oublier) saisies.clear();
  vues.detail.replaceChildren();
  $('#demandes').replaceChildren();
  abandonnees = [];
  $('#abandonnees ul').replaceChildren();
  fermerBoites();
  montrer('connexion');
}

$('#form-connexion').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const [erreur, bouton] = [form.querySelector('.erreur'), form.querySelector('button')];
  erreur.textContent = '';
  bouton.disabled = true;
  try {
    await base.connecter(form.elements.email.value.trim(), form.elements.mdp.value);
    form.reset();
    await ouvrir();
  } catch (err) {
    console.error(err);
    erreur.textContent = err.affichable ? err.message : 'La connexion a échoué. Réessayez.';
  } finally {
    bouton.disabled = false;
  }
});
$('#sortir').addEventListener('click', async () => {
  if (saisies.size && !await confirmer('Se déconnecter ?', 'Un avis n’est pas enregistré. Il sera perdu.', 'Se déconnecter')) return;
  await base.deconnecter().catch(console.error);
  fermer(true);
});
$('#actualiser').addEventListener('click', charger);
window.addEventListener('hashchange', naviguer);
window.addEventListener('beforeunload', (e) => { if (saisies.size) e.preventDefault(); });

$('#demo').hidden = pret;
try {
  if (await base.session()) await ouvrir(); else fermer();
} catch (e) {
  console.error(e);
  fermer();
  $('#connexion .erreur').textContent = e.affichable ? e.message : 'La session n’a pas pu être vérifiée. Réessayez.';
}
base.surFin(() => { if (connecte) fermer(); }).catch(console.error);
