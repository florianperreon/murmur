// Lit le texte d'une annonce, dans le navigateur. Ni DOM, ni réseau.
// Le texte vient de n'importe où : motifs bornés, rien n'y est cru sans que la personne le relise.
// Ne sont lus que des faits sur le logement : jamais un nom de personne, ni un téléphone, ni un e-mail.

const MAX = 60000;

const ENTITES = { nbsp: ' ', euro: '€', sup2: '²', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", rsquo: '’', deg: '°', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', ucirc: 'û', icirc: 'î', Eacute: 'É', Egrave: 'È' };
const sansEntites = (t) => t.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]{2,8}\d?));/gi, (tout, dec, hex, nom) => {
  if (nom) return ENTITES[nom] ?? ' ';
  const code = dec ? Number(dec) : parseInt(hex, 16);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ' ';
});

// Sous l'annonce, une page copiée en entier montre d'autres annonces : on n'y lit rien.
const AUTRES_ANNONCES = /(?:annonces?|biens?) (?:similaires?|qui (?:pourraient|peuvent)|du même|à proximité)|ces annonces peuvent|vous aimerez aussi|autres annonces|similar (?:ads|listings|properties)/i;

/** Texte brut : sans balises ni emojis, espaces simples, « m² » écrit « m2 ». */
export function nettoyer(texte) {
  let t = String(texte ?? '').slice(0, MAX);
  if (/<[a-z!/]/i.test(t)) t = t.replace(/<[^<>]{0,500}>/g, '\n');
  t = sansEntites(t).replace(/²/g, '2 ').normalize('NFKC').slice(0, MAX)
    .replace(/[️⃣\p{Cf}]/gu, '').replace(/\p{Extended_Pictographic}/gu, ' ')
    .replace(/\r\n?/g, '\n').replace(/[^\S\n]+/g, ' ').replace(/ ?\n[ \n]*/g, '\n').trim();
  const coupe = t.search(AUTRES_ANNONCES);
  return coupe > 150 ? t.slice(0, coupe) : t;
}

export const simple = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Une annonce plutôt qu'une adresse ou un lien ? */
export function estAnnonce(texte) {
  const t = String(texte ?? '').slice(0, 2000).trim();
  if (!/\s/.test(t)) return false;
  return t.length > 160 || /<[a-z][^<>]{0,200}>/i.test(t)
    || /\d\s?(?:m²|m2\b|€|kwh)|\bDPE\b|\d\s?pi[eè]ces?\b/i.test(t.normalize('NFKC').replace(/m2/g, 'm2 '));
}

const tous = (t, regle) => [...t.matchAll(regle)];
const differents = (liste, ecart = 0) => liste.reduce((l, v) => (l.some((x) => (ecart ? Math.abs(x - v) <= ecart : x === v)) ? l : [...l, v]), []);
// Une valeur, ou plusieurs qui se contredisent : dans ce cas aucune n'est retenue.
const choisir = (valeurs) => (valeurs.length === 1 ? { valeur: valeurs[0], plusieurs: null } : { valeur: null, plusieurs: valeurs.length ? valeurs.slice(0, 4) : null });
const decimal = (s) => { const t = s.replace(/ /g, ''); return Number(/^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t.replace(',', '.')); };
const entre = (v, min, max) => (Number.isFinite(v) && v >= min && v <= max ? v : null);

// --- Surface habitable ---
const SURFACE = /(?<![\p{L}\d.,])(\d{1,3}(?:[ .]\d{3}){1,2}|\d{1,4}(?:[.,]\d{1,2})?) ?(?:m2\b|m ?carrés?|mètres? carrés?|sqm\b|sq\.? ?m\b|qm\b)/giu;
const DEHORS = 'terrain|parcelle|jardin|garden|land|plot|grundstück|parcela';
const PIECE = 'terrasse|balcon|garage|cave|sous-sol|séjour|salon|chambre|cuisine|pièce de vie|loggia|véranda|dépendance|grange|atelier|combles?|cour|piscine|bureau|salle(?: [àa] manger| de bains?| d.eau)?|suite|dressing|entrée|buanderie|mezzanine|extension|hangar|living|bedroom|kitchen|terrace';
const AVANT_DEHORS = new RegExp(`(?:${DEHORS})[^\\d.\\n;,]{0,25}\\n?[^\\d.\\n;,]{0,3}$`, 'i');
const AVANT_PIECE = new RegExp(`(?:${PIECE})(?:s? ?(?:\\d ?)?(?:de|d['’]environ|d['’]|:|\\(|-|of)| \\d{0,2})(?: ?(?:environ|env\\.?|plus de|près de))? ?$`, 'i');
const APRES_AUTRE = new RegExp(`^ ?(?:${DEHORS})|^ ?(?:de|d['’]|of|for) ?(?:${DEHORS}|${PIECE})`, 'i');
const AVANT_HABITABLE = /(?:surface|superficie|habitables?|carrez|living area|wohnfläche)[^\d\n]{0,20}\n?[^\d\n]{0,3}$/i;

function surface(t) {
  const nommees = [], autres = [];
  for (const m of tous(t, SURFACE)) {
    const v = entre(decimal(m[1]), 9, 1000);
    const avant = t.slice(Math.max(0, m.index - 45), m.index), apres = t.slice(m.index + m[0].length, m.index + m[0].length + 30);
    if (v === null || AVANT_DEHORS.test(avant) || AVANT_PIECE.test(avant) || APRES_AUTRE.test(apres)) continue;
    (AVANT_HABITABLE.test(avant) || /^ ?\(?(?:habitables?|hab\b|(?:loi )?carrez)/i.test(apres) ? nommees : autres).push(v);
  }
  if (nommees.length) return choisir(differents(nommees, 1));
  // Sans étiquette : une surface bien plus grande que les autres est celle du logement, les autres des pièces.
  const v = differents(autres, 1).sort((a, b) => b - a);
  return choisir(v.length > 1 && v[1] <= v[0] * 0.6 ? [v[0]] : v);
}

// --- Classes DPE et GES ---
// « A » est aussi un mot : après un libellé, une classe A doit être seule.
const LETTRE = "(?:(?:classe|class|lettre) ?:? ?)?(?:([B-G])(?![\\p{L}\\d'’])|(A)(?=\\s*(?:$|[\\n,;.)/|(-]|GES\\b|DPE\\b|\\d)))";
const lettres = (t, libelle) => {
  // Les libellés s'écrivent en toutes casses, la lettre en capitale.
  const regle = new RegExp(`(?<!\\p{L})(?:${libelle})(?!\\p{L})(?: ?\\([^()\\n]{0,40}\\))?[^\\p{L}\\d\\n]{0,8}\\n?[^\\p{L}\\d\\n]{0,4}${LETTRE}`, 'gu');
  return tous(t, regle).map((m) => m[1] ?? m[2]);
};
const casses = (mots) => mots.flatMap((m) => [m, m[0].toUpperCase() + m.slice(1), m.toUpperCase()]).join('|');
const NOMS_DPE = casses(['classe énergie', 'classe energie', 'classe énergétique', 'étiquette énergie', 'diagnostic de performance énergétique', 'performance énergétique', 'consommation énergétique', 'consommation énergie', 'bilan énergétique', 'dpe', 'epc', 'energy rating', 'energy class', 'énergie']);
const NOMS_GES = casses(['classe climat', 'étiquette climat', 'gaz à effet de serre', 'émissions de gaz à effet de serre', 'émission de ges', 'émissions de ges', 'ges', 'climat']);

function classes(brut) {
  // L'échelle affichée en entier (A, B, C… G) ne dit pas la classe du logement.
  const t = brut.replace(/A[\s/|,-]{0,4}B[\s/|,-]{0,4}C[\s/|,-]{0,4}D[\s/|,-]{0,4}E[\s/|,-]{0,4}F[\s/|,-]{0,4}G(?!\p{L})/gu, ' % ');
  const paires = tous(t, /(?:DPE|[ée]nergie) ?(?:\/|et|-) ?(?:GES|climat) ?:? ?([A-G]) ?[/|,-] ?([A-G])(?!\p{L})/giu);
  const seuls = paires.reduce((x, m) => x.replace(m[0], ' '), t);
  const dpe = [...paires.map((m) => m[1].toUpperCase()), ...lettres(seuls, NOMS_DPE)];
  const ges = [...paires.map((m) => m[2].toUpperCase()), ...lettres(seuls, NOMS_GES)];
  if (!ges.length) ges.push(...tous(seuls, /(?:DPE|[ée]nergie) ?:? ?[A-G] ?\/ ?([A-G])(?!\p{L})/giu).map((m) => m[1].toUpperCase()));
  return { dpe: choisir(differents(dpe)), ges: choisir(differents(ges)) };
}

// --- Commune ---
const CP = '(?:0[1-9]|[1-8]\\d|9[0-578])\\d{3}';
const MOT = "\\p{Lu}[\\p{L}'’]{0,30}"; // sans tiret : il sépare les mots, un texte piégé bloquerait le motif
const NOM = `${MOT}(?:[ -](?:(?:sur|sous|en|de|du|des|la|le|les|lès|et|d['’]|l['’])[ -]?){0,2}${MOT}){0,4}`;
const PAS_UNE_COMMUNE = /^(?:maison|appartement|villa|studio|duplex|loft|pavillon|immeuble|vente|achat|vend|vends|à|a|secteur|quartier|centre(?:-ville)?|proche|superbe|belle?|beau|grande?|joli[e]?|ville|commune|localisation|france|prix|pièces?|chambres?|ref|réf|référence|dpe|ges|t\d|f\d|exclusivité|nouveauté|nouveau|annonce|les?|la|située?|idéal\w*|house|flat|apartment|for|sale|in)$/iu;
const PERSONNE = /(?:\bM\.|\bMr|\bMme|\bMlle|monsieur|madame|contact\p{L}*|agen(?:t|ce)|mandataire|conseill\p{L}+|si[èe]ge|RSAC|SIRET|R\.?C\.?S|t[ée]l\p{L}*)[^\n]{0,60}$/iu;

function nomDeCommune(brut) {
  const mots = brut.split(' ');
  while (mots.length && PAS_UNE_COMMUNE.test(mots[0])) mots.shift();
  const nom = mots.join(' ').replace(/[^\p{L}\p{N} '’-]/gu, '').trim().slice(0, 60);
  return nom.length > 1 && !PAS_UNE_COMMUNE.test(nom) ? nom : null;
}

function commune(t) {
  const vus = []; // { nom, cp }
  const ajouter = (index, nom, cp) => {
    if (index > 0 && PERSONNE.test(t.slice(Math.max(0, index - 80), index))) return;
    const propre = nom && nomDeCommune(nom);
    if (propre || cp) vus.push({ nom: propre, cp: cp ?? null });
  };
  const nombreEntier = '(?![\\d]| ?(?:€|m2|euros))';
  for (const m of tous(t, new RegExp(`(?<!\\p{L})(${NOM}),? ?\\(?(${CP})\\)?${nombreEntier}`, 'gu'))) ajouter(m.index, m[1], m[2]);
  for (const m of tous(t, new RegExp(`(?<!\\d)(${CP}) ?[-,]? ?(${NOM})`, 'gu'))) if (nomDeCommune(m[2])) ajouter(m.index, m[2], m[1]);
  if (!vus.some((v) => v.cp && v.nom)) {
    const cpSeul = t.match(new RegExp(`"postalCode" ?: ?"(${CP})"`)) ?? t.match(new RegExp(`\\((${CP})\\)`)) ?? t.match(new RegExp(`(?:code postal|CP) ?:? ?(${CP})\\b`, 'i'));
    const noms = [
      ...tous(t, new RegExp(`(?:[Vv]ille|[Cc]ommune|VILLE|COMMUNE|"addressLocality") ?"?:? ?"?(${NOM})`, 'gu')),
      ...tous(t, new RegExp(`(?<!\\p{L})(${NOM}) ?\\((?:\\d{2}|2[AB])\\)`, 'gu')),
      ...tous(t, new RegExp(`(?:[Mm]aison|MAISON|[Vv]illa|[Aa]ppartement|APPARTEMENT|[Pp]avillon|[Ss]tudio|[Vv]endre|[Vv]ente|[Ss]ituée?)[^.\\n]{0,60}? (?:à|À|in|sur) (${NOM})`, 'gu')),
    ];
    for (const m of noms.slice(0, 20)) ajouter(m.index, m[1], cpSeul?.[1]);
    if (!vus.length && cpSeul) ajouter(0, null, cpSeul[1]);
  }
  const compte = new Map();
  for (const v of vus) {
    const cle = v.cp ?? simple(v.nom);
    const deja = compte.get(cle);
    compte.set(cle, { nom: deja?.nom ?? v.nom, cp: v.cp, n: (deja?.n ?? 0) + 1 });
  }
  const l = [...compte.values()].sort((a, b) => b.n - a.n);
  const ecrit = (v) => [v.nom, v.cp].filter(Boolean).join(' ');
  return choisir((l.length > 1 && l[0].n > l[1].n ? l.slice(0, 1) : l).map(ecrit));
}

// --- Le reste ---
function type(t) {
  const debut = t.slice(0, 3000);
  const maison = debut.search(/(?<!\p{L})(?:maison|villa|pavillon|longère|corps de ferme|fermette|house|haus|casa)(?!\p{L})/iu);
  const appart = debut.search(/(?<!\p{L})(?:appartement|appart|studio|duplex|triplex|loft|flat|apartment|wohnung|piso|apartamento|[TF][1-9](?: ?bis)?)(?!\p{L})/iu);
  if (maison < 0 && appart < 0) return null;
  // « Maison T4 » est une maison ; sinon le premier cité.
  if (maison >= 0 && (appart < 0 || maison < appart)) return 'maison';
  return maison >= 0 && /^[TF]\d/i.test(debut.slice(appart)) ? 'maison' : 'appartement';
}

function annee(t) {
  const l = tous(t, /(?:année de construction|construi\p{L}*|construction|bâtie?|édifiée?|maison de|maison des années|immeuble de|built|baujahr)([^\d\n]{0,25})\n?[^\d\n]{0,4}((?:1[6-9]|20)\d{2})(?!\d| ?(?:€|m2|kwh))/giu)
    .filter((m) => !/rénov|travaux|raval|toiture|chaudi|extension/i.test(m[1]))
    .map((m) => entre(Number(m[2]), 1600, new Date().getFullYear() + 2)).filter(Boolean);
  return choisir(differents(l));
}

function etage(t) {
  const l = [
    ...tous(t, /(?<!\d)(\d{1,2}) ?(?:e|è|ème|eme|er|ier|nd|nde|°|st|rd|th)\.? ?(?:et dernier )?(?:étage|etage|floor)(?!s)/giu),
    ...tous(t, /(?<!['’]|\p{L})(?:étage|etage|floor) ?:? ?\n?(\d{1,2})(?= ?(?:\/|sur\b|[.,;)\n]|$))/giu),
  ].map((m) => Number(m[1]));
  if (/(?<!\p{L})(?:rez[- ]de[- ]chaussée|RDC)(?!\p{L})/iu.test(t) && !l.length) l.push(0);
  return choisir(differents(l));
}

const seul = (valeurs) => (differents(valeurs).length === 1 ? valeurs[0] : null);

/** { commune, type, surface, annee, dpe, ges, etage } : chacun { valeur, plusieurs } ; puis ce qui reste ici : prix, conso, kgco2, mots. */
export function lireAnnonce(texte) {
  const t = nettoyer(texte);
  const leType = type(t);
  const prix = tous(t, /(?<![\d.,])(\d{1,3}(?:[ .]\d{3}){1,3}|\d{5,8})(?:,\d{2})? ?(?:€|euros?\b|EUR\b)(?! ?(?:\/|par |le m|de charges|mensuel))/giu)
    .map((m) => Number(m[1].replace(/[ .]/g, ''))).find((v) => v >= 10000 && v < 50e6) ?? null;
  const appartementSeul = etage(t);
  return {
    commune: commune(t),
    type: choisir(leType ? [leType] : []),
    surface: surface(t),
    annee: annee(t),
    ...classes(t),
    etage: leType === 'maison' ? choisir([]) : appartementSeul,
    prix,
    conso: seul(tous(t, /(?<![\d.,])(\d{2,3})(?:[.,]\d)? ?kwh ?(?:ep|e\.p\.)? ?\/ ?m2/giu).map((m) => Number(m[1])).filter((v) => v >= 10)),
    kgco2: seul(tous(t, /(?<![\d.,])(\d{1,3})(?:[.,]\d)? ?kg ?(?:éq|eq)?\.? ?(?:de )?CO ?2 ?\/ ?m2/giu).map((m) => Number(m[1]))),
    mots: ` ${simple(t)} `,
  };
}
