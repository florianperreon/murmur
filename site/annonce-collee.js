// Le panneau « texte d'annonce » de l'accueil et du rapport. Tout est écrit par textContent ; rien n'est gardé.
import { fragmentAdresse, fragmentLien } from './rapport-fragment.js';
import { EXEMPLE, lireLien } from './rapport-lien.js';
import { AUTOUR, chercher, classer, trouverCommune } from './annonce-recherche.js';
import { profilChoisi } from './profil.js';
import { estAnnonce, lireAnnonce } from './annonce-lecture.js';

const $ = (id) => document.getElementById(id);
function creer(balise, proprietes = {}, ...enfants) {
  const { aria, ...reste } = proprietes;
  const e = Object.assign(document.createElement(balise), reste);
  for (const [nom, valeur] of Object.entries(aria ?? {})) e.setAttribute(`aria-${nom}`, valeur);
  e.append(...enfants);
  return e;
}
const doux = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
const montrer = (titre) => { titre.focus({ preventScroll: true }); titre.scrollIntoView({ block: 'start', behavior: doux() }); };
const euros = (n) => `${Math.round(n).toLocaleString('fr-FR')} €`;
const mesure = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const jour = (d) => d.split('-').reverse().join('/');
const LETTRES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((l) => [l, l]);
const A_CONFIRMER = 'à confirmer avec l’agence';

// cle, libellé, choix d'une liste ou [minimum, maximum] d'un nombre
const CHAMPS = [
  ['commune', 'Commune et code postal'],
  ['type', 'Type', [['maison', 'Maison'], ['appartement', 'Appartement']]],
  ['surface', 'Surface (m²)', 9, 1000],
  ['dpe', 'Classe DPE', LETTRES],
  ['ges', 'Classe GES', LETTRES],
  ['annee', 'Construit en', 1600, new Date().getFullYear() + 2],
  ['etage', 'Étage', 0, 60],
];

/**
 * `recherche` : le champ d'adresse (rapport-recherche.js). Rend `replier()`, qui ferme le panneau sans effacer ce qu'il
 * contient, et `ouvrirLien(url)`, qui propose de coller le texte ou de ne voir que la commune. Le lien n'est pas appelé.
 */
export function brancherAnnonce(recherche) {
  // Sans bouton #ouvrir-annonce (accueil), le panneau s'ouvre par un lien ou un texte mis dans le champ.
  const bloc = $('annonce-collee'), ouvreur = $('ouvrir-annonce'), champ = $('adresse');
  let lecture;      // dernière lecture du texte
  let lien = null;  // { site, type, ville, cp, departement } lus dans un lien d'annonce
  let enCours = null;
  let minuteur;

  // --- Le panneau ---
  const titre = creer('h2', { id: 't-annonce', tabIndex: -1, textContent: 'Texte d’une annonce' });
  const duLien = creer('div', { className: 'an-lien', hidden: true });
  const fermer = creer('button', { type: 'button', className: 'lien', textContent: 'Fermer' });
  const texte = creer('textarea', { rows: 5, autocomplete: 'off', spellcheck: false, placeholder: 'Sur la page de l’annonce, sélectionnez tout, copiez, puis collez ici.' });
  texte.setAttribute('aria-describedby', 'an-vie-privee');
  const champs = {};
  const alertes = {};
  const grille = creer('div', { className: 'an-champs' });
  for (const [cle, libelle, a] of CHAMPS) {
    const c = Array.isArray(a) ? creer('select', {}, creer('option', { value: '', textContent: 'Non précisé' }), ...a.map(([value, t]) => creer('option', { value, textContent: t })))
      : creer('input', { type: 'text', inputMode: cle === 'commune' ? 'text' : 'decimal', maxLength: cle === 'commune' ? 80 : 8, autocomplete: 'off', spellcheck: false });
    const alerte = creer('small', { id: `an-alerte-${cle}`, hidden: true });
    c.setAttribute('aria-describedby', alerte.id);
    grille.append(creer('label', { className: cle === 'commune' ? 'large' : '' }, libelle, c, alerte));
    champs[cle] = c;
    alertes[cle] = alerte;
  }
  const reste = creer('p', { className: 'note' });
  const part = creer('p', { className: 'an-part' });
  const bouton = creer('button', { type: 'submit', className: 'bouton', textContent: 'Chercher l’adresse probable' });
  const effacer = creer('button', { type: 'button', className: 'lien', textContent: 'Tout effacer' });
  const formulaire = creer('form', { noValidate: true, hidden: true },
    creer('fieldset', {}, creer('legend', { textContent: 'Ce que nous avons lu. Corrigez si besoin.' }), grille),
    reste, part, creer('div', { className: 'an-actions' }, bouton, effacer));
  const message = creer('p', { className: 'message' });
  message.setAttribute('role', 'status');
  const resultat = creer('div', { className: 'an-resultat', hidden: true });
  bloc.replaceChildren(
    creer('div', { className: 'an-tete' }, titre, fermer),
    duLien,
    creer('p', { id: 'an-vie-privee', className: 'note', textContent: 'Le texte est lu dans votre navigateur. Il n’est ni envoyé, ni gardé. Le prix et la surface suivent dans le lien du rapport que vous ouvrez.' }),
    creer('label', { className: 'an-texte' }, 'Texte de l’annonce', texte),
    formulaire, message, resultat);
  if (ouvreur) ouvreur.hidden = false;
  const deplie = (oui) => ouvreur?.setAttribute('aria-expanded', String(oui));

  const dire = (t, erreur = false) => { message.textContent = t; message.classList.toggle('en-erreur', erreur); };
  function oublierResultat() {
    enCours?.abort();
    enCours = null;
    resultat.hidden = true;
    resultat.replaceChildren();
    dire('');
  }
  // --- Lien d'annonce ---
  const communeDuLien = () => (lien?.ville ? `${lien.ville.replace(/(^|\s)(\p{L})/gu, (_, a, b) => a + b.toUpperCase())} ${lien.cp ?? (lien.departement ? `(${lien.departement.toUpperCase()})` : '')}`.trim() : '');
  function oublierLien() {
    lien = null;
    duLien.hidden = true;
    duLien.replaceChildren();
    titre.textContent = 'Texte d’une annonce';
  }
  function ouvrirLien(url) {
    toutEffacer();
    lien = lireLien(url);
    titre.textContent = `Annonce ${lien.site}`;
    const quoi = { maison: 'Maison', appartement: 'Appartement' }[lien.type] ?? 'Bien';
    duLien.replaceChildren(
      creer('p', { textContent: communeDuLien() ? `${quoi}, commune lue dans le lien : ${communeDuLien()}.` : 'Le lien ne dit pas dans quelle commune est le bien.' }),
      creer('p', { textContent: lien.site === EXEMPLE ? 'Ce lien est un exemple : il ne mène à aucune annonce. Avec une vraie annonce, collez son texte pour retrouver l’adresse probable.' : 'La page de l’annonce n’est pas ouverte : seul le lien a été lu. Collez son texte pour retrouver l’adresse probable.' }));
    const suite = creer('div', { className: 'an-suite' });
    if (communeDuLien()) suite.append(creer('a', { className: 'bouton sec petit', href: `rapport.html#${fragmentLien(url)}`, textContent: 'Voir seulement la commune' }));
    suite.append(aLaMain());
    duLien.append(suite);
    duLien.hidden = false;
    bloc.hidden = false;
    deplie(true);
    montrer(titre);
  }
  function ouvrir(colle) {
    if (colle === undefined && bloc.hidden) oublierLien();
    bloc.hidden = false;
    deplie(true);
    if (colle === undefined) { texte.focus(); return; }
    recherche.afficher(''); // le champ d'adresse ne cherche plus rien
    texte.value = colle;
    lire();
    montrer(titre);
  }
  function toutEffacer() {
    texte.value = '';
    oublierLien();
    effacerTexte();
  }
  function effacerTexte() {
    clearTimeout(minuteur);
    lecture = undefined;
    for (const [cle] of CHAMPS) champs[cle].value = '';
    formulaire.hidden = true;
    oublierResultat();
  }
  function refermer() {
    toutEffacer();
    bloc.hidden = true;
    deplie(false);
    (ouvreur ?? champ).focus();
  }

  // --- Lecture ---
  function signaler(cle, t) {
    alertes[cle].textContent = t;
    alertes[cle].hidden = !t;
  }
  const ecrit = (cle, v) => (cle === 'type' ? { maison: 'Maison', appartement: 'Appartement' }[v] : typeof v === 'number' && cle === 'surface' ? mesure(v).replace(/\s/g, '') : String(v));
  function lire() {
    clearTimeout(minuteur);
    oublierResultat();
    if (!texte.value.trim()) { effacerTexte(); return; }
    lecture = lireAnnonce(texte.value);
    let lus = 0;
    for (const [cle] of CHAMPS) {
      const { valeur, plusieurs } = lecture[cle];
      champs[cle].value = valeur === null ? '' : cle === 'type' ? valeur : ecrit(cle, valeur);
      champs[cle].removeAttribute('aria-invalid');
      signaler(cle, plusieurs ? `L’annonce en cite plusieurs : ${plusieurs.map((v) => ecrit(cle, v)).join(', ')}.` : '');
      if (valeur !== null) lus++;
    }
    // Ce que le texte ne dit pas, le lien le dit parfois.
    for (const [cle, valeur] of [['commune', communeDuLien()], ['type', lien?.type]]) {
      if (!valeur || champs[cle].value || lecture[cle].plusieurs) continue;
      champs[cle].value = valeur;
      signaler(cle, 'Lu dans le lien.');
    }
    formulaire.hidden = false;
    changer();
    dire(lus ? `Annonce lue : ${lus} critère${lus > 1 ? 's' : ''} sur ${CHAMPS.length}. Le texte n’est pas envoyé.` : 'Rien de reconnu dans ce texte : remplissez les critères que vous connaissez.');
  }

  // Les critères tels que la personne les voit. `faux` : les champs dont la valeur n'est pas lisible.
  function criteres() {
    const c = {}, faux = [];
    for (const [cle, , a, max] of CHAMPS) {
      const v = champs[cle].value.trim();
      if (!v || typeof a !== 'number') { c[cle] = v || null; continue; }
      const n = /^\d{1,4}([.,]\d{1,2})?$/.test(v) ? Number(v.replace(',', '.')) : NaN;
      c[cle] = n >= a && n <= max && (cle === 'surface' || Number.isInteger(n)) ? n : null;
      if (c[cle] === null) faux.push(cle);
    }
    if (c.type === 'maison') c.etage = null;
    return { ...c, conso: lecture?.conso ?? null, kgco2: lecture?.kgco2 ?? null, faux };
  }

  function changer() {
    const c = criteres();
    const prix = lecture?.prix && `prix ${euros(lecture.prix)}${c.surface ? `, soit ${euros(lecture.prix / c.surface)}/m²` : ''}`;
    const gardes = [prix, c.conso !== null && `consommation ${c.conso} kWh/m²`, c.kgco2 !== null && `émissions ${c.kgco2} kg CO₂/m²`].filter(Boolean);
    reste.textContent = gardes.length ? `Lu aussi : ${gardes.join(' ; ')}.` : '';
    reste.hidden = !gardes.length;
    const ademe = ['le code de la commune', c.type && `type ${c.type}`, c.surface && `une surface de ${mesure(Math.max(0, c.surface - AUTOUR))} à ${mesure(c.surface + AUTOUR)} m²`, c.dpe && `DPE ${c.dpe}`, c.ges && `GES ${c.ges}`].filter(Boolean);
    part.textContent = `Quand vous lancez la recherche, partent seulement : ${c.commune ? `« ${c.commune} »` : 'la commune'} à la Géoplateforme (IGN) ; ${ademe.join(', ')} à l’ADEME. Le texte, le prix, l’année et l’étage restent dans votre navigateur.`;
  }

  // --- Recherche ---
  function verifier(c) {
    for (const [cle] of CHAMPS) champs[cle].removeAttribute('aria-invalid');
    const refuser = (cle, t) => { champs[cle].setAttribute('aria-invalid', 'true'); champs[cle].focus(); dire(t, true); return false; };
    if (c.faux.length) return refuser(c.faux[0], `« ${CHAMPS.find(([cle]) => cle === c.faux[0])[1]} » n’est pas lisible : corrigez ou videz ce champ.`);
    if (!c.commune || c.commune.replace(/[^\p{L}\d]/gu, '').length < 2) return refuser('commune', 'Indiquez la commune du logement.');
    if (!c.surface) return refuser('surface', 'Indiquez la surface du logement.');
    if (![c.dpe, c.ges, c.annee, c.conso, c.kgco2, c.etage].some(Boolean)) return refuser('dpe', 'La surface ne suffit pas : ajoutez la classe DPE, la classe GES ou l’année.');
    return true;
  }

  // Le prix et la surface suivent dans le fragment, qui n'est envoyé à personne.
  const lienRapport = (a, t, c = criteres()) => creer('a', { className: 'bouton sec', href: `rapport.html#${fragmentAdresse({ ...a, type: c.type, prix: lecture?.prix, surface: c.surface })}`, textContent: t });
  function aLaMain() {
    const b = creer('button', { type: 'button', className: 'lien', textContent: 'Saisir une adresse' });
    b.addEventListener('click', () => champ.focus());
    return b;
  }
  function afficher(nom, paragraphes, liste, commune) {
    const h = creer('h3', { tabIndex: -1, textContent: nom });
    resultat.replaceChildren(h, ...paragraphes.map((t) => creer('p', { textContent: t })));
    if (liste.length) {
      resultat.append(creer('ol', {}, ...liste.map((l) => {
        const li = creer('li', {}, creer('h4', { textContent: l.adresse }),
          creer('p', { className: 'note', textContent: [l.dpe && `DPE ${l.dpe}`, l.date && `établi le ${jour(l.date)}`].filter(Boolean).join(' ') }),
          creer('p', { textContent: `Correspond : ${l.correspond.join(', ')}.` }));
        if (l.differe.length) li.append(creer('p', { className: 'an-differe', textContent: `Diffère : ${l.differe.join(', ')}.` }));
        if (l.inconnu.length) li.append(creer('p', { className: 'note', textContent: `Absent du DPE : ${l.inconnu.join(', ')}.` }));
        const lien = lienRapport({ libelle: l.adresse, id: l.id, echelle: 'adresse' }, 'Voir le rapport');
        lien.setAttribute('aria-label', `Voir le rapport : ${l.adresse}`);
        li.append(lien);
        return li;
      })), creer('p', { className: 'note', textContent: 'D’autres logements peuvent correspondre : sans DPE publié, ou avec un DPE d’avant juillet 2021.' }));
    }
    const suite = creer('div', { className: 'an-suite' });
    if (commune) suite.append(lienRapport(commune, `Rapport de la commune : ${commune.libelle.replace(/ \(\d{5}\)$/, '')}`));
    suite.append(aLaMain());
    resultat.append(suite, creer('p', { className: 'note' }, 'Source : ',
      creer('a', { href: 'https://data.ademe.fr/datasets/dpe03existant', textContent: 'observatoire des DPE de l’ADEME' }),
      `, logements existants, Licence Ouverte 2.0, consulté le ${new Date().toLocaleDateString('fr-FR')}.`));
    resultat.hidden = false;
    montrer(h);
  }

  function conclure(c, commune, trouve) {
    const nom = commune.libelle.replace(/ \(\d{5}\)$/, '');
    if (!trouve.total) return afficher('Aucune adresse trouvée', [`Aucun DPE publié à ${nom} n’a ces critères. Vérifiez la commune, la surface et les classes.`], [], commune);
    if (trouve.total && !trouve.lignes.length) return afficher('Trop de logements possibles', [`${trouve.total.toLocaleString('fr-FR')} DPE publiés à ${nom} ont ces critères : rien ne les départage. Ajoutez le type, la classe DPE ou la classe GES si l’annonce les donne.`], [], commune);
    const { liste, compatibles } = classer(trouve.lignes, c, lecture?.mots);
    if (!compatibles) return afficher('Aucune adresse sûre', [`Les DPE publiés à ${nom} s’écartent trop de l’annonce.`], [], commune);
    if (!liste.length) return afficher('Aucune adresse sûre', [`À ${nom}, ${compatibles.toLocaleString('fr-FR')} adresses ont un DPE proche de l’annonce : rien ne les départage. La consommation en kWh/m² ou le nom de la rue, s’ils sont dans l’annonce, aideraient.`], [], commune);
    const unique = liste.length === 1;
    afficher(unique ? `Adresse probable, ${A_CONFIRMER}` : `${liste.length} adresses probables, ${A_CONFIRMER}`, [
      `${compatibles > liste.length ? `Les plus proches parmi ${compatibles} adresses possibles à ${nom}. ` : ''}Retrouvée${unique ? '' : 's'} par les DPE publics : rien ne prouve que ce soit le logement de l’annonce.`,
    ], liste, commune);
  }

  formulaire.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (enCours) return;
    const c = criteres();
    oublierResultat();
    if (!verifier(c) || !profilChoisi()) return;
    const moi = enCours = new AbortController();
    bouton.setAttribute('aria-busy', 'true');
    dire('Recherche en cours, jusqu’à une minute si l’ADEME est lente…');
    let etape = 'Le service d’adresses';
    try {
      const { commune, choix, raison } = await trouverCommune(c.commune, moi.signal);
      if (choix) {
        dire('Plusieurs communes portent ce nom : choisissez.', true);
        const boutons = choix.map((a) => {
          const b = creer('button', { type: 'button', className: 'bouton sec petit', textContent: `${a.commune} (${a.cp ?? a.insee})` });
          b.addEventListener('click', () => { champs.commune.value = [a.commune, a.cp].filter(Boolean).join(' '); changer(); formulaire.requestSubmit(); });
          return b;
        });
        const h = creer('h3', { tabIndex: -1, textContent: 'Quelle commune ?' });
        resultat.replaceChildren(h, creer('div', { className: 'an-suite' }, ...boutons));
        resultat.hidden = false;
        montrer(h);
        return;
      }
      if (raison) {
        champs.commune.setAttribute('aria-invalid', 'true');
        champs.commune.focus();
        dire({ incoherent: 'La commune et le code postal ne vont pas ensemble.', arrondissement: 'Ajoutez le code postal, pour l’arrondissement.', inconnue: 'Commune introuvable. Écrivez son nom et son code postal.' }[raison], true);
        return;
      }
      etape = 'La base des DPE (ADEME)';
      const trouve = await chercher(c, commune.insee, moi.signal);
      if (moi.signal.aborted) return;
      dire('');
      conclure(c, commune, trouve);
    } catch {
      if (!moi.signal.aborted) dire(`${etape} ne répond pas. Réessayez dans un instant, ou saisissez une adresse.`, true);
    } finally {
      if (enCours === moi || !enCours) { enCours = null; bouton.removeAttribute('aria-busy'); }
    }
  });
  formulaire.addEventListener('input', (e) => {
    const cle = CHAMPS.find(([k]) => champs[k] === e.target)?.[0];
    if (!cle) return;
    e.target.removeAttribute('aria-invalid');
    signaler(cle, '');
    oublierResultat();
    changer();
  });
  texte.addEventListener('input', () => { clearTimeout(minuteur); oublierResultat(); minuteur = setTimeout(lire, 250); });
  ouvreur?.addEventListener('click', () => ouvrir());
  fermer.addEventListener('click', refermer);
  effacer.addEventListener('click', () => { toutEffacer(); texte.focus(); });

  // --- Le champ d'adresse. En capture : un texte d'annonce ne doit jamais partir vers le service d'adresses. ---
  document.addEventListener('paste', (e) => {
    if (e.target !== champ) return;
    const colle = e.clipboardData?.getData('text/plain') ?? '';
    if (!estAnnonce(colle)) return;
    e.preventDefault();
    ouvrir(colle);
  }, true);
  let avant = 0;
  document.addEventListener('input', (e) => {
    if (e.target !== champ) return;
    const saut = champ.value.length - avant > 40 || /^insertFrom(?:Paste|Drop)/.test(e.inputType ?? '');
    avant = champ.value.length;
    if (!estAnnonce(champ.value)) return;
    e.stopPropagation();
    if (saut) { const colle = champ.value; avant = 0; ouvrir(colle); return; }
    recherche.afficher(champ.value); // annule la recherche d'adresse prévue
    recherche.dire('Texte d’annonce : lancez l’analyse pour le lire. Le texte n’est pas envoyé.');
  }, true);
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'form-adresse' || !estAnnonce(champ.value)) return;
    e.preventDefault();
    e.stopPropagation();
    avant = 0;
    ouvrir(champ.value);
  }, true);

  return {
    ouvrirLien,
    replier() {
      if (bloc.hidden) return;
      if (enCours) oublierResultat();
      bloc.hidden = true;
      deplie(false);
    },
  };
}
