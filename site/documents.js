// Dépôt de PDF et analyse des diagnostics du vendeur, dans le navigateur.
// Aucun contenu de document ne sort, rien n'est gardé : tout vit dans cette page, jusqu'à sa fermeture.
// Le numéro de DPE part vers l'ADEME seulement si la personne appuie sur le bouton.
//
//   const docs = monter(conteneur, { dossier, surAnalyse, titre, contrat }); // titre : un h2, facultatif ; contrat() : faux, le contrat de vente n'est pas lu
//   docs.majDossier(dossier);   // quand le rapport change (rapport-dossier.js, surDossier)
//   docs.apercu(oui);           // aperçu du rapport : les diagnostics non déposés ne montrent que leur nom
//   docs.demonter();
//
// `dossier` (tous les champs facultatifs) : { pret, libelle, adresse, echelle, codeCommune, parcelle: { section, numero },
//   annee, type, dpe: { numero, etiquette, surface, certain }, chapitres }.
// `surAnalyse({ lus, cartes })` : après chaque lecture. lus : les fichiers dont du texte a été lu. carte : { type, titre, nom, niveau, raison, surprises:
//   [{ niveau, lignes: [{ p, t }], sens, effet, regarder, demander }] }. À ne pas conserver.
// La page hôte charge documents.css. Elle devrait porter la même Content-Security-Policy que documents.html.

import { lirePdf, LIMITES, MESSAGES } from './documents-lecture.js';
import { TYPES, TITRES, ATTENDUS, NON_ANALYSES, sansAccents } from './documents-types.js';
import { reconnaitre } from './documents-contrat-lecture.js';
import { monterContrats } from './documents-contrat.js';
import { chercherDpe, numeroDans, numeroValide } from './documents-ademe.js';
import { analyser, absent } from './documents-regles.js';
import { dateFr } from './documents-controles.js';
import { el, bilan, tableau, carte, trier } from './documents-affichage.js';

let compteur = 0;

export function monter(conteneur, { dossier = null, surAnalyse = null, titre = null, contrat = () => true } = {}) {
  const fin = new AbortController();
  let bien = dossier, documents = [], arret = null, enCours = false, enApercu = false;

  // ---------- Structure ----------
  const entree = el('input', { type: 'file', accept: 'application/pdf,.pdf', multiple: true, hidden: true });
  const bouton = el('button', { type: 'button', class: 'bouton', onclick: () => entree.click() }, 'Ajouter des PDF');
  const etat = el('p', { class: 'doc-etat', role: 'status' });
  const barre = el('progress', { class: 'doc-barre', 'aria-label': 'Lecture des documents', hidden: true });
  const stop = el('button', { type: 'button', class: 'bouton sec petit', hidden: true, onclick: () => arret?.abort() }, 'Arrêter la lecture');
  const fichiers = el('ul', { class: 'doc-fichiers', 'aria-label': 'Fichiers déposés' });
  const effacer = el('button', { type: 'button', class: 'lien', hidden: true, onclick: toutRetirer }, 'Tout retirer');
  const ademe = el('div', {});
  const contrats = monterContrats();
  const resultat = el('div', { class: 'doc-resultats' });
  const note = el('p', { class: 'note' });
  const zone = el('div', { class: 'doc-depot' },
    el('div', { class: 'doc-tete' },
      el('div', {}, el('h3', {}, 'Déposez vos documents'), note),
      bouton, entree),
    etat, barre, stop, fichiers, effacer);
  const racine = el('div', { class: 'documents' }, titre && el('h2', {}, titre), zone, ademe, contrats.racine, resultat);
  conteneur.append(racine);

  function presenter() { note.textContent = `En PDF, diagnostics du vendeur${contrat() ? ', compromis ou promesse de vente' : ''} : glissez-les ici ou choisissez-les. Chaque fichier est reconnu et lu dans votre navigateur. Rien n’est envoyé, rien n’est gardé : fermez la page, tout disparaît.`; }
  presenter();

  // ---------- Dépôt ----------
  const ecoute = (cible, nom, fn) => cible.addEventListener(nom, fn, { signal: fin.signal });
  const avecFichiers = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files');
  entree.addEventListener('change', () => { const f = [...entree.files]; entree.value = ''; deposer(f); });
  // Un PDF lâché à côté de la zone remplacerait la page : on l'empêche.
  for (const nom of ['dragover', 'drop']) ecoute(document, nom, (e) => { if (avecFichiers(e)) e.preventDefault(); });
  for (const nom of ['dragenter', 'dragover']) ecoute(zone, nom, (e) => { if (avecFichiers(e)) zone.classList.add('survol'); });
  ecoute(zone, 'dragleave', (e) => { if (!zone.contains(e.relatedTarget)) zone.classList.remove('survol'); });
  ecoute(zone, 'drop', (e) => { zone.classList.remove('survol'); if (avecFichiers(e)) deposer([...e.dataTransfer.files]); });

  const dire = (texte) => { if (etat.textContent !== texte) etat.textContent = texte; };

  function deposer(liste) {
    if (!liste.length || fin.signal.aborted) return;
    let doublons = 0, trop = 0;
    for (const f of liste) {
      if (documents.some((d) => d.nom === f.name && d.taille === f.size && d.date === f.lastModified && d.etat !== 'erreur')) { doublons++; continue; }
      if (documents.filter((d) => d.etat !== 'erreur').length >= LIMITES.fichiers) { trop++; continue; }
      documents.push({ id: ++compteur, nom: f.name, taille: f.size, date: f.lastModified, fichier: f, etat: 'attente', pieces: [], force: null, dpe: null });
    }
    const avis = [doublons && 'Fichier déjà déposé.', trop && `${LIMITES.fichiers} fichiers au plus : ${trop} laissé${trop > 1 ? 's' : ''} de côté.`].filter(Boolean).join(' ');
    if (avis) dire(avis);
    peindreFichiers();
    lireTout(avis);
  }

  async function lireTout(avis = '') {
    if (enCours) return;
    enCours = true;
    arret = new AbortController();
    racine.setAttribute('aria-busy', 'true');
    barre.hidden = stop.hidden = false;
    const { signal } = arret;
    for (let d; !fin.signal.aborted && (d = documents.find((x) => x.etat === 'attente'));) {
      if (signal.aborted) { d.etat = 'erreur'; d.erreur = 'annule'; d.fichier = null; continue; }
      d.etat = 'lecture';
      const faits = documents.filter((x) => x.etat === 'lu' || x.etat === 'erreur').length;
      const rang = `Document ${faits + 1} sur ${documents.length}`;
      barre.max = documents.length; barre.value = faits;
      dire(`${rang} : lecture de « ${d.nom} »…`);
      peindreFichiers();
      try {
        const lecture = await lirePdf(d.fichier, { signal, progres: ({ etape, page, total }) => {
          if (total) barre.value = faits + (page - 1) / total;
          // Une annonce par document, une par page scannée : la lecture du texte, elle, est rapide.
          if (etape === 'outils-scan') dire(`${rang} : « ${d.nom} » est un scan. Téléchargement du lecteur de scans (environ 5 Mo, une seule fois)…`);
          if (etape === 'scan') dire(`${rang} : scan, page ${page} sur ${total}. Comptez quelques secondes par page…`);
        } });
        if (!documents.includes(d)) continue; // retiré pendant la lecture
        Object.assign(d, { etat: 'lu', lecture, pieces: reconnaitre(lecture) });
        preparerDpe(d);
      } catch (e) {
        Object.assign(d, { etat: 'erreur', erreur: MESSAGES[e?.code] ? e.code : 'abime' });
      }
      d.fichier = null; // les octets ne sont plus utiles
      peindre();
    }
    enCours = false; arret = null;
    if (fin.signal.aborted) return;
    racine.removeAttribute('aria-busy');
    if (document.activeElement === stop) bouton.focus();
    barre.hidden = stop.hidden = true;
    peindre();
    const rates = documents.filter((d) => d.etat === 'erreur').length;
    dire([avis, documents.length ? 'Lecture terminée.' : '', rates ? `${rates} fichier${rates > 1 ? 's' : ''} non lu${rates > 1 ? 's' : ''} : voir la liste.` : ''].filter(Boolean).join(' '));
    // Le bilan est écrit plus bas ; le lecteur d'écran l'entend ici.
    if (lus().length) etat.append(el('span', { class: 'doc-sr' }, ` ${[contrats.bilan(), diags().length || bien?.pret ? bilan(cartes(), diags().length) : ''].filter(Boolean).join(' ')}`));
  }

  function retirer(d) {
    if (d.etat === 'lecture') arret?.abort();
    d.dpe?.arret?.abort();
    documents = documents.filter((x) => x !== d);
    peindre();
    dire(`« ${d.nom} » retiré.`);
    bouton.focus();
  }
  function toutRetirer() {
    arret?.abort();
    documents.forEach((d) => d.dpe?.arret?.abort());
    documents = [];
    peindre();
    dire('Tout est retiré.');
    bouton.focus();
  }

  // ---------- DPE : le numéro part vers l'ADEME, sur demande ----------
  function preparerDpe(d) {
    const p = d.pieces.find((x) => x.type === 'dpe');
    if (!p) { d.dpe = null; return; }
    const avecNumero = p.lignes.filter((l) => numeroDans(l.t) && !/remplace|precedent|annule/.test(sansAccents(l.t)));
    const ligne = avecNumero.find((l) => /ademe|n°|numero/.test(sansAccents(l.t))) ?? avecNumero[0] ?? null;
    d.dpe = { lu: ligne ? numeroDans(ligne.t) : null, ligne, etat: 'propose', trouve: null, arret: null };
  }

  async function verifierDpe(d, saisi) {
    const numero = numeroValide(saisi), suivi = d.dpe;
    if (!numero) { suivi.etat = 'forme'; suivi.saisi = saisi; peindreAdeme(d.id); return; }
    Object.assign(suivi, { etat: 'cherche', saisi: numero, trouve: null, arret: new AbortController() });
    peindreAdeme(d.id);
    try {
      const trouve = await chercherDpe(numero, suivi.arret.signal);
      Object.assign(suivi, { etat: trouve ? 'trouve' : 'inconnu', trouve });
    } catch { suivi.etat = suivi.arret.signal.aborted ? 'propose' : 'panne'; }
    if (!documents.includes(d) || fin.signal.aborted) return;
    peindre(d.id);
  }

  function peindreAdeme(focus = null) {
    ademe.replaceChildren(...lus().filter((d) => d.dpe).map((d) => {
      const s = d.dpe, id = `doc-ademe-${d.id}`;
      const champ = el('input', { id, type: 'text', maxlength: 20, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-describedby': `${id}-note`, inputmode: 'text' });
      champ.value = s.saisi ?? s.lu ?? '';
      const suite = {
        propose: s.ligne ? `Lu page ${s.ligne.p}${s.ligne.doute ? ', sur un scan : comparez avec le document' : ''}.` : 'Numéro non trouvé dans le document : recopiez-le, il est en haut de la première page.',
        forme: 'Un numéro de DPE a 13 caractères : 4 chiffres, 1 lettre, 7 chiffres, 1 lettre.',
        cherche: 'Recherche dans la base de l’ADEME…',
        inconnu: 'Numéro absent de la base des logements existants depuis juillet 2021. Vérifiez-le sur le document.',
        panne: 'La base de l’ADEME n’a pas répondu. Réessayez plus tard.',
        refuse: 'Vous avez refusé : rien n’est parti.',
      }[s.etat] ?? [s.trouve.lettre ? `Classe ${s.trouve.lettre}` : 'Classe inconnue', s.trouve.date && `établi le ${dateFr(s.trouve.date)}`, s.trouve.adresse].filter(Boolean).join(', ') + '.';
      const reponse = el('p', { class: 'doc-etat', role: 'status' }, suite);
      const envoyer = (e) => { e.preventDefault(); verifierDpe(d, champ.value); };
      const bloc = el('form', { class: 'doc-ademe', novalidate: true, onsubmit: envoyer },
        el('label', { for: id }, 'Numéro du DPE', lus().filter((x) => x.dpe).length > 1 && el('small', {}, d.nom)),
        el('div', { class: 'doc-saisie' }, champ, el('button', { type: 'submit', class: 'bouton petit', disabled: s.etat === 'cherche' }, 'Vérifier à l’ADEME'),
          s.etat === 'propose' || s.etat === 'forme' ? el('button', { type: 'button', class: 'bouton sec petit', onclick: () => { s.etat = 'refuse'; peindreAdeme(d.id); } }, 'Ne pas vérifier') : null),
        el('p', { class: 'note', id: `${id}-note` }, 'Si vous vérifiez, seul ce numéro part, vers la base publique data.ademe.fr. Sinon, rien ne part.'), reponse);
      if (focus === d.id) queueMicrotask(() => champ.isConnected && champ.focus());
      return bloc;
    }));
  }

  // ---------- Analyse et affichage ----------
  const lus = () => documents.filter((d) => d.etat === 'lu');

  // Ce qui n'est pas qu'un contrat : le contrat a sa propre partie, il n'est pas un diagnostic.
  const diags = () => lus().filter((d) => !d.pieces.length || d.pieces.some((p) => p.type !== 'contrat'));

  function cartes() {
    const dpe = lus().map((d) => d.dpe?.trouve).find(Boolean) ?? null;
    const deposees = lus().flatMap((d) => d.pieces.filter((p) => p.type !== 'contrat').map((p) => ({
      ...analyser(p, { dossier: bien, dpe: p.type === 'dpe' ? d.dpe?.trouve ?? null : dpe, numero: p.type === 'dpe' ? (d.dpe?.trouve?.numero ?? d.dpe?.lu ?? null) : null, total: d.lecture.total, nonAnalyse: NON_ANALYSES.has(p.type) }),
      type: p.type, titre: TITRES[p.type], nom: d.nom, id: `${d.id}-${p.type}`, deposee: true,
    })));
    const manquent = ATTENDUS.filter((t) => !deposees.some((c) => c.type === t))
      .map((t) => ({ ...absent(t, bien, dpe), type: t, titre: TITRES[t], nom: null, id: `absent-${t}`, deposee: false }));
    return trier([...deposees, ...manquent]);
  }

  function peindreFichiers() {
    fichiers.replaceChildren(...documents.map((d) => {
      const types = d.pieces.map((p) => (p.type === 'contrat' && !contrat() ? 'contrat de vente, non lu pour un propriétaire' : TITRES[p.type])).join(', ');
      const scan = d.lecture?.pages.some((p) => p.etat === 'scan');
      const vide = d.etat === 'lu' && d.lecture.pages.every((p) => !p.lignes.length);
      const dit = { attente: 'en attente', lecture: 'lecture en cours…', erreur: MESSAGES[d.erreur] }[d.etat]
        ?? (vide ? 'Illisible, même comme scan. Lisez-le vous-même.' : types ? `${types}${scan ? ' (scan)' : ''}` : 'type non reconnu');
      const choix = d.etat === 'lu' && !vide && (!d.pieces.length || d.force) ? el('label', { class: 'doc-choix' }, 'Ce document est : ',
        el('select', { onchange: (e) => { d.force = e.target.value || null; d.pieces = reconnaitre(d.lecture, d.force); preparerDpe(d); peindre(); dire(`« ${d.nom} » : ${d.force ? TITRES[d.force] : 'type non reconnu'}.`); fichiers.querySelector(`[data-id="${d.id}"] select`)?.focus(); } },
          el('option', { value: '' }, 'à choisir'), TYPES.filter((t) => t.cle !== 'contrat' || d.force === t.cle || contrat()).map((t) => el('option', { value: t.cle, selected: d.force === t.cle }, t.titre)))) : null;
      return el('li', { 'data-id': d.id, class: d.etat === 'erreur' ? 'doc-rate' : null }, el('span', {}, el('b', {}, d.nom), ` : ${dit}`, choix),
        el('button', { type: 'button', class: 'lien', onclick: () => retirer(d) }, 'Retirer', el('span', { class: 'doc-sr' }, ` ${d.nom}`)));
    }));
    effacer.hidden = documents.length < 2;
  }

  function peindre(focus = null) {
    peindreFichiers();
    peindreAdeme(focus);
    const l = diags(), liste = cartes();
    contrats.peindre(!contrat() ? [] : lus().flatMap((d) => d.pieces.filter((p) => p.type === 'contrat').map((piece) => ({ nom: d.nom, piece, total: d.lecture.total }))));
    if (!l.length && !bien?.pret) resultat.replaceChildren();
    else {
      const plusieurs = (c) => liste.filter((x) => x.deposee && x.type === c.type).length > 1 || l.length > 1;
      const details = liste.map((c) => carte(c, { plusieurs })).filter(Boolean);
      resultat.replaceChildren(
        el('h3', {}, 'Les diagnostics du vendeur'), el('p', { class: 'doc-bilan' }, bilan(liste, l.length)), tableau(liste, { plusieurs, apercu: enApercu }),
        ...(details.length ? [el('h3', { class: 'doc-sous' }, 'Le détail'), ...details] : []),
        el('p', { class: 'note' }, 'Lecture automatique d’une liste fermée de points. Elle ne remplace ni la lecture des documents, ni un professionnel, et ne dit pas s’il faut acheter.'));
    }
    try { surAnalyse?.({ lus: (contrat() ? lus() : diags()).filter((d) => d.lecture.pages.some((p) => p.lignes.length)).length, cartes: liste.map(({ type, titre, nom, niveau, raison, surprises, deposee, perime }) => ({ type, titre, nom, niveau, raison, deposee, perime: !!perime, surprises })) }); } catch { /* un abonné en panne ne gêne pas la lecture */ }
  }

  if (bien?.pret) peindre();

  return {
    majDossier(nouveau) { bien = nouveau; presenter(); if (documents.length || bien?.pret) peindre(); else resultat.replaceChildren(); },
    apercu(oui) { if (oui === enApercu) return; enApercu = oui; if (documents.length || bien?.pret) peindre(); },
    demonter() { fin.abort(); arret?.abort(); documents.forEach((d) => d.dpe?.arret?.abort()); documents = []; contrats.peindre([]); racine.remove(); },
  };
}
