// « Autour du bien » : la carte du quartier, puis les données détaillées, lues seulement quand on les ouvre.
import { surDossier } from './rapport-dossier.js';
import { creer, lienExterne, evaluation } from './rapport-affichage.js';
import { MINIMUM, RAYON_DPE, anciensSites, batiment, catastrophes, energieAutour, environnement, prixVentes, sansDvf, solEtRisques } from './rapport-autour-sources.js';
import { dessinerCarte } from './rapport-carte.js';

const $ = (id) => document.getElementById(id);
const nf = new Intl.NumberFormat('fr-FR');
const s = (n) => (n > 1 ? 's' : '');
const loin = (m) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1).replace(/\.0$/, '').replace('.', ',')} km`);
const rond = (v) => nf.format(Math.round(v / 10) * 10);
const note = (t) => creer('p', 'note', t);

let bien = null, vie = null; // le bien affiché, et ce qui s'arrête quand on en change

// --- Petits blocs ---
/** Chiffres clés : [libellé, valeur, précision]. */
const chiffres = (l) => creer('dl', 'chiffres', ...l.filter(Boolean).map(([nom, valeur, plus]) => creer('div', '', creer('dt', '', nom), creer('dd', '', creer('strong', '', String(valeur)), ...(plus ? [creer('span', 'note', plus)] : [])))));
function tableau(titre, tetes, lignes) {
  const th = (t, scope) => { const e = creer('th', '', t); e.scope = scope; return e; };
  return creer('div', 'defile', creer('table', '', creer('caption', '', titre),
    creer('thead', '', creer('tr', '', ...tetes.map((t) => th(t, 'col')))),
    creer('tbody', '', ...lignes.map(([premier, ...reste]) => creer('tr', '', th(premier, 'row'), ...reste.map((c) => creer('td', '', c)))))));
}
/** Barre proportionnelle à côté de son nombre, qui reste écrit. */
function barre(valeur, max, texte) {
  const b = creer('span', 'barre-valeur');
  b.style.width = `${max ? Math.max(valeur ? 1 : 0, valeur / max * 100) : 0}%`;
  return creer('span', 'avec-barre', creer('span', 'piste', b), creer('span', '', texte));
}
const muette = (nom) => creer('p', 'indispo', `${nom} : donnée indisponible, la source ne répond pas. On ne peut rien en conclure.`);

// --- Les parties ---
const ADRESSE = 'Cette donnée se lit à l’adresse : précisez la rue et le numéro.';
const aLAdresse = (ctx) => (ctx.echelle === 'adresse' && ctx.id ? null : ADRESSE);
const pasCommune = (ctx) => (ctx.echelle === 'commune' ? ADRESSE : null);

function epoque(a) { return a < 1915 ? 'bâti ancien' : a < 1940 ? 'entre-deux-guerres' : a < 1975 ? 'avant les normes thermiques' : a < 2000 ? 'premières normes thermiques' : a < 2013 ? 'années 2000' : 'normes récentes'; }

function montrerBatiment({ valeurs: v, pannes }) {
  if (!v.connu) return [creer('p', '', 'Ce numéro n’est rattaché à aucun bâtiment dans la base nationale.')];
  const inconnu = (cle) => (pannes.includes(cle) ? 'Donnée indisponible' : 'Non renseigné');
  const c = v.copro;
  return [
    chiffres([
      ['Construit en', v.annee ?? inconnu('foncier'), v.annee ? epoque(v.annee) : ''],
      ['Murs', v.murs ?? inconnu('foncier')], ['Toiture', v.toit ?? inconnu('foncier')],
      ['Niveaux', v.niveaux ?? inconnu('foncier')], ['Hauteur', v.hauteur ? `${Math.round(v.hauteur)} m` : inconnu('topo')],
      ['Logements', v.logements ?? inconnu('foncier'), v.usage ?? ''],
    ]),
    pannes.includes('copro') ? muette('Copropriété')
      : c ? creer('p', '', `Copropriété immatriculée${c.lots ? ` : ${nf.format(c.lots)} lot${s(c.lots)}${c.logements ? `, dont ${nf.format(c.logements)} logement${s(c.logements)}` : ''}` : ''}. Demandez les procès-verbaux d’assemblée générale, le carnet d’entretien et le plan pluriannuel de travaux.`)
        : note('Aucune copropriété immatriculée n’est rattachée à ce bâtiment.'),
    note('Le bâtiment est celui que la base rattache à ce numéro. Plusieurs constructions peuvent partager une adresse.'),
  ];
}

function montrerSol({ valeurs: v, pannes }) {
  const blocs = [];
  if (pannes.includes('argiles')) blocs.push(muette('Argiles'));
  else if (v.argiles) {
    const code = v.argiles.code;
    blocs.push(creer('h4', '', 'Argiles'));
    if (code === null) blocs.push(creer('p', '', 'La carte des argiles ne renseigne pas cet endroit.'));
    else {
      const noms = ['Non signalée', 'Faible', 'Moyenne', 'Forte'];
      blocs.push(creer('ul', 'echelle', ...noms.map((n, i) => {
        const li = creer('li', i === code ? 'ici' : '', n);
        if (i === code) li.append(creer('span', 'hors-ecran', ' : ici'));
        return li;
      })));
      blocs.push(creer('p', '', ['La carte ne signale pas d’exposition à cet endroit.', 'Exposition faible : le risque de fissures liées au sol est limité.', 'Exposition moyenne : des fissures sont possibles après des étés secs, surtout sur des fondations peu profondes.', 'Exposition forte : le sol peut bouger entre sécheresse et pluie. Regardez les façades, autour des portes et des fenêtres.'][code]));
    }
  }
  blocs.push(creer('h4', '', bien.echelle === 'commune' ? 'État des risques dans la commune' : 'État des risques'));
  if (pannes.includes('risques')) blocs.push(muette('Rapport de risques'));
  else {
    const { lignes, lien } = v.risques, de = (f) => lignes.filter((l) => f(l.statut)).map((l) => l.nom);
    const signales = lignes.filter((l) => l.statut.startsWith('signalé')), non = de((x) => x === 'non'), inconnus = de((x) => x === 'inconnu');
    blocs.push(signales.length ? creer('ul', 'risques', ...signales.map((l) => creer('li', '', creer('b', '', l.nom), ` ${l.statut}`))) : creer('p', '', 'Aucun risque signalé par cette source.'));
    if (inconnus.length) blocs.push(note(`Non connu, on ne peut rien en conclure : ${inconnus.join(', ')}.`));
    if (non.length) blocs.push(note(`Non concerné : ${non.join(', ')}.`));
    if (lien) blocs.push(creer('p', '', lienExterne('Rapport officiel Géorisques', lien)));
  }
  return blocs;
}

function montrerCatastrophes({ valeurs: { arretes: { liste, familles } } }) {
  if (!liste.length) return [creer('p', '', 'Aucun arrêté de catastrophe naturelle publié pour cette commune.')];
  const max = Math.max(...familles.map((f) => f.nombre));
  return [
    creer('p', '', `${liste.length} arrêté${s(liste.length)} dans la commune depuis 1982.`),
    tableau('Arrêtés par type', ['Type', 'Arrêtés', 'Dernier'], familles.map((f) => [f.nom, barre(f.nombre, max, nf.format(f.nombre)), f.derniere ? String(f.derniere) : 'Non daté'])),
    creer('details', 'tout', creer('summary', '', 'Voir chaque arrêté'), creer('ul', '', ...liste.map((a) => creer('li', '', `${a.debut ? `${a.debut}${a.fin && a.fin !== a.debut ? ` au ${a.fin}` : ''}` : 'Non daté'} : ${a.risque}`)))),
    note('Un arrêté concerne la commune : il ne dit pas si ce logement a été touché. Le vendeur doit déclarer les sinistres indemnisés.'),
  ];
}

function montrerEnergie({ valeurs: { etiquettes: { compte, total } } }) {
  if (!total) return [creer('p', '', `Aucun DPE publié à moins de ${RAYON_DPE} m depuis juillet 2021.`)];
  const max = Math.max(...Object.values(compte)), ici = bien.dpe?.etiquette;
  const part = (n) => (n && n / total < 0.005 ? '< 1 %' : `${Math.round(n / total * 100)} %`);
  const t = tableau(`${nf.format(total)} DPE publié${s(total)} à moins de ${RAYON_DPE} m`, ['Étiquette', 'Part', 'Nombre'], Object.entries(compte).map(([e, n]) => [e, barre(n, max, part(n)), nf.format(n)]));
  if (ici) for (const tr of t.querySelectorAll('tbody tr')) if (tr.firstChild.textContent === ici) { tr.className = 'ici'; tr.firstChild.append(creer('span', 'note', ' ici')); }
  return [t,
    ...(ici ? [note(bien.dpe.certain ? '« Ici » : l’étiquette du dernier DPE de l’adresse.' : '« Ici » : le dernier DPE de l’adresse, peut-être pas celui du logement.')] : []),
    note('Un logement peut avoir plusieurs DPE : ce sont des diagnostics publiés, pas des logements. Les logements sans DPE depuis juillet 2021 n’y sont pas.')];
}

const mois = (am) => new Date(`${am}-15T12:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
function montrerPrix({ valeurs: v, pannes }) {
  const blocs = [], a = v.autour, c = v.commune;
  const pluriel = { maison: 'maisons', appartement: 'appartements' };
  if (pannes.includes('autour')) blocs.push(muette('Ventes proches'));
  else if (a && !a.assez) blocs.push(creer('p', '', `Moins de ${MINIMUM} ventes ${bien.type ? { maison: 'de maisons', appartement: 'd’appartements' }[a.type] : 'de maisons, et moins de ' + MINIMUM + ' d’appartements,'} à moins de ${loin(a.rayon)} en cinq ans : trop peu pour un prix médian.`));
  else if (a) {
    const max = Math.max(...a.annees.map((x) => x.mediane ?? 0));
    blocs.push(
      chiffres([
        [`Prix médian, ${pluriel[a.type]}`, `${rond(a.mediane)} €/m²`, `${nf.format(a.nombre)} ventes à moins de ${loin(a.rayon)}`],
        ['La moitié des ventes', `${rond(a.bas)} à ${rond(a.haut)} €/m²`, 'ni le quart le moins cher, ni le quart le plus cher'],
        ['Prix médian d’un bien', `${nf.format(Math.round(a.bien / 1000) * 1000)} €`, `${pluriel[a.type]}, toutes surfaces`],
      ]),
      tableau(`Par année, ${pluriel[a.type]} à moins de ${loin(a.rayon)}`, ['Année', 'Prix médian au m²', 'Ventes'], a.annees.map((x) => [String(x.an), x.mediane ? barre(x.mediane, max, `${rond(x.mediane)} €`) : creer('span', 'note', `moins de ${MINIMUM} ventes`), x.mediane ? nf.format(x.nombre) : '–'])),
    );
  }
  if (pannes.includes('commune')) blocs.push(muette('Prix de la commune'));
  else {
    const un = (t) => [`Commune, ${pluriel[t]}`, c[t].mediane ? `${rond(c[t].mediane)} €/m²` : 'Trop peu de ventes', c[t].mediane ? `${nf.format(c[t].nombre)} ventes` : ''];
    blocs.push(chiffres([un('maison'), un('appartement')]), note(`Ventes signées de ${mois(c.debut)} à ${mois(c.fin)}.`));
  }
  blocs.push(note('Ventes d’un seul logement, déclarées aux impôts. Ce sont des prix passés, pas une estimation de ce logement : l’état, l’étage et le terrain n’y sont pas. Aucune vente n’est montrée séparément.'), evaluation());
  return blocs;
}

function montrerEnvironnement({ valeurs: v, pannes }) {
  const blocs = [], lignes = [];
  const un = (cle, nom, f) => { if (pannes.includes(cle)) blocs.push(muette(nom)); else if (v[cle] !== undefined) lignes.push([nom, ...f(v[cle])]); };
  const proche = (d) => (d === null || d === undefined ? '' : `, le plus proche à ${loin(d)}`);
  un('anciens', 'Anciens sites industriels ou de service', (x) => [nf.format(x.nombre), `à moins de 500 m${x.nombre > x.liste.length ? '' : proche(x.liste[0]?.distance)}`]);
  un('pollues', 'Sols pollués connus (SIS)', (x) => [nf.format(x.nombre), `à moins de 1 km${x.nombre ? proche(x.proche) : ''}`]);
  un('classees', 'Installations classées', (x) => [nf.format(x.nombre), `à moins de 1 km${x.seveso.length ? `, dont Seveso : ${x.seveso.slice(0, 3).join(', ')}` : ', aucune Seveso'}`]);
  un('cavites', 'Cavités souterraines', (x) => [nf.format(x.nombre), `recensées à moins de 1 km${x.nombre ? proche(x.proche).replace('le plus', 'la plus') : ''}`]);
  un('mouvements', 'Mouvements de terrain', (x) => [nf.format(x.nombre), `recensés à moins de 1 km${x.nombre ? proche(x.proche) : ''}`]);
  un('radon', 'Radon', (x) => [x ? ['', 'Faible', 'Faible, avec facteurs aggravants', 'Significatif'][x] : 'Non publié', 'potentiel de la commune']);
  un('seisme', 'Séisme', (x) => [x ? `Zone ${x} sur 5` : 'Non publié', 'commune']);
  if (bien.echelle === 'commune') blocs.push(note('Les sites, cavités et mouvements de terrain se lisent à l’adresse : précisez la rue.'));
  return [chiffres(lignes), ...blocs, note('Aucun site recensé ne veut pas dire aucune pollution : seuls les sites connus de l’État sont comptés.')];
}

const PARTIES = [
  { cle: 'batiment', titre: 'Le bâtiment', source: 'Base de données nationale des bâtiments (CSTB).', bloque: aLAdresse, lire: batiment, montrer: montrerBatiment },
  { cle: 'sol', titre: 'Sol et risques', source: 'Géorisques.', lire: solEtRisques, montrer: montrerSol },
  { cle: 'catastrophes', titre: 'Catastrophes naturelles reconnues', source: 'Géorisques (Gaspar).', lire: catastrophes, montrer: montrerCatastrophes },
  { cle: 'energie', titre: 'Énergie autour', source: 'Observatoire des DPE de l’ADEME.', bloque: pasCommune, lire: energieAutour, montrer: montrerEnergie },
  { cle: 'prix', titre: 'Prix de vente autour', source: 'Demandes de valeurs foncières (DGFiP), par data.gouv.fr ; sections cadastrales de l’IGN.', bloque: (ctx) => (sansDvf(ctx.codeCommune) ? 'Donnée indisponible : les ventes d’Alsace, de Moselle et de Mayotte ne sont pas publiées dans cette base.' : null), lire: prixVentes, montrer: montrerPrix },
  { cle: 'environnement', titre: 'Environnement proche', source: 'Géorisques.', lire: environnement, montrer: montrerEnvironnement },
];

/** Les titres des parties qui se lisent pour ce bien. */
export const rubriques = (ctx) => PARTIES.filter((p) => !p.bloque?.(ctx)).map((p) => p.titre);

// --- Ouverture d'une partie ---
// data-etat : 'a-lire', 'lecture', 'panne', 'ok' (seules les parties « ok » s'impriment).
async function ouvrir(p) {
  const { signal } = vie, ctx = bien;
  const refus = p.bloque?.(ctx);
  if (refus) { p.boite.replaceChildren(creer('p', 'indispo', refus)); p.bloc.dataset.etat = 'ok'; return; }
  p.bloc.dataset.etat = 'lecture';
  p.boite.setAttribute('aria-busy', 'true');
  if (!p.boite.querySelector('.autour-reessayer')) p.boite.replaceChildren(creer('p', 'note', 'Lecture de la source…'));
  let contenu, complet = false;
  try {
    const lu = await p.lire(ctx, signal);
    if (signal.aborted) return;
    contenu = p.montrer(lu);
    complet = !lu.pannes.length;
    p.bloc.dataset.etat = 'ok';
  } catch (e) {
    if (signal.aborted) return;
    if (e instanceof TypeError || e instanceof RangeError) console.error(e);
    contenu = [muette(p.titre)];
    p.bloc.dataset.etat = 'panne';
  }
  p.boite.removeAttribute('aria-busy');
  const avait = p.boite.contains(document.activeElement);
  p.boite.replaceChildren(...contenu, creer('p', 'src', `Source : ${p.source}`));
  if (!complet) {
    const b = creer('button', 'bouton sec petit autour-reessayer', 'Réessayer');
    b.type = 'button';
    b.addEventListener('click', () => { b.disabled = true; $('autour-etat').textContent = `${p.titre} : nouvelle lecture…`; ouvrir(p); });
    p.boite.append(creer('p', '', b));
    if (avait) b.focus();
  } else if (avait) p.bloc.querySelector('summary').focus();
  $('autour-etat').textContent = `${p.titre} : ${p.bloc.dataset.etat === 'panne' ? 'donnée indisponible' : complet ? 'affiché' : 'affiché en partie'}.`;
}

for (const p of PARTIES) {
  p.boite = creer('div', 'donnee-contenu');
  p.bloc = creer('details', 'donnee', creer('summary', '', creer('h3', '', p.titre)), p.boite);
  p.bloc.dataset.etat = 'a-lire';
  p.bloc.addEventListener('toggle', () => { if (p.bloc.open && bien && p.bloc.dataset.etat === 'a-lire') ouvrir(p); });
}
$('donnees-autour').append(...PARTIES.map((p) => p.bloc));

// --- Carte ---
let carteVue = false;
async function ouvrirCarte() {
  const { signal } = vie, ctx = bien;
  carteVue = true;
  $('carte-boite').hidden = false;
  $('carte-reessayer').hidden = true;
  $('carte-message').textContent = 'Chargement de la carte…';
  const sites = ctx.echelle === 'commune' ? null : anciensSites(ctx, signal);
  sites?.catch(() => {});
  let poser = null;
  try {
    poser = await dessinerCarte($('carte'), ctx, { signal, surFond: (marche) => { $('carte-message').textContent = marche ? '' : 'Le fond de carte de l’IGN ne répond pas entièrement.'; } });
    if (signal.aborted) return;
    $('carte-message').textContent = '';
  } catch {
    if (signal.aborted) return;
    $('carte-boite').hidden = true;
    $('carte-reessayer').hidden = false;
    $('carte-message').textContent = 'Carte indisponible. Le reste du rapport fonctionne sans elle.';
  }
  // Ce que la carte montre, en texte : pour un lecteur d'écran, et quand elle manque.
  if (!sites) { $('carte-texte').replaceChildren(creer('p', 'note', 'La carte est centrée sur la commune. Précisez l’adresse pour voir le quartier.')); return; }
  let contenu;
  try {
    const { nombre, liste } = await sites;
    if (signal.aborted) return;
    poser?.(liste);
    const ligne = (x) => `${x.nom}, à ${loin(x.distance)}${x.commune ? ` (fiche classée à ${x.commune})` : ''}`;
    contenu = nombre ? [creer('details', 'tout', creer('summary', '', `${nombre} ancien${s(nombre)} site${s(nombre)} industriel${s(nombre)} ou de service à moins de 500 m`),
      creer('ul', '', ...liste.map((x) => creer('li', '', ligne(x)))), ...(nombre > liste.length ? [note('Liste incomplète : la source n’en rend qu’une partie.')] : []))]
      : [note('Aucun ancien site industriel ou de service connu à moins de 500 m.')];
  } catch {
    if (signal.aborted) return;
    contenu = [muette('Anciens sites industriels')];
  }
  $('carte-texte').replaceChildren(...contenu);
}
$('carte-reessayer').addEventListener('click', () => { if (bien) ouvrirCarte(); });

const guet = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting) && bien && !carteVue) ouvrirCarte(); }, { rootMargin: '150px' });

surDossier((d) => {
  if (!d.pret) { vie?.abort(); bien = null; return; }
  // Une relecture des sources en panne republie le même bien : ce qui est ouvert le reste.
  const cle = `${d.id ?? ''} ${d.codeCommune} ${d.libelle} ${d.lat} ${d.lon}`;
  if (bien?.cle === cle) { bien = { ...d, cle }; return; }
  vie = new AbortController();
  bien = { ...d, cle };
  for (const p of PARTIES) { p.bloc.open = false; p.bloc.dataset.etat = 'a-lire'; p.boite.removeAttribute('aria-busy'); p.boite.replaceChildren(); }
  carteVue = false;
  $('carte-message').textContent = ''; $('carte-texte').replaceChildren(); $('carte-reessayer').hidden = true; $('autour-etat').textContent = '';
  $('carte-legende').hidden = d.echelle === 'commune';
  $('carte-legende').firstElementChild.lastChild.textContent = d.echelle === 'rue' ? 'La rue' : 'Le bien';
  guet.disconnect(); guet.observe($('carte-bloc'));
});
