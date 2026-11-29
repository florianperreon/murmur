// La maison du sol au toit : des fiches tirées des sources, regroupées en 11 chapitres. Aucun DOM, aucun appel.
// Seuils et textes repris de la maquette (16 fiches de l'équipe, 28/11/2026). Les fiches qui lisent les
// documents du vendeur restent « document à demander » ici.
// Une exposition n'est jamais un défaut ; une panne ou une absence de donnée ne permet pas de conclure.

export const NIVEAUX = { alerte: 'Alerte', vigilance: 'Point de vigilance', document: 'Document à demander', indispo: 'Donnée indisponible', sans: 'Sans vigilance' };
const RANG = { alerte: 0, vigilance: 1, document: 2, indispo: 3, sans: 4 };
const pire = (niveaux) => niveaux.reduce((a, b) => (RANG[b] < RANG[a] ? b : a), 'sans');
const uniques = (l) => [...new Set(l.filter(Boolean))];
const s = (n) => (n > 1 ? 's' : '');
const loin = (m) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);
const virgule = (n) => String(n).replace('.', ',');
const euros = (n) => `${new Intl.NumberFormat('fr-FR').format(Math.round(n))} €`;
// Initiale en minuscule, sauf pour un sigle (VMC, PAC).
const enPhrase = (t) => (/^.[A-Z]/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
export const enDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR');

// Dernière année possible des périodes de construction du DPE (observatoire de l'ADEME).
const PERIODES = { 'avant 1948': [1000, 1947], '1948-1974': [1948, 1974], '1975-1977': [1975, 1977], '1978-1982': [1978, 1982], '1983-1988': [1983, 1988], '1989-2000': [1989, 2000], '2001-2005': [2001, 2005], '2006-2012': [2006, 2012], '2013-2021': [2013, 2021], 'après 2021': [2022, 9999] };

/** Ce qu'on sait du bâtiment, une fois les sources rapprochées. */
export function identifier(ctx, resultats) {
  const v = (cle) => (resultats[cle]?.etat === 'ok' ? resultats[cle].valeur : null);
  const bat = v('batiment')?.connu ? v('batiment') : null;
  const publies = v('dpe');
  const dernier = publies?.dernier ?? null;
  const maison = bat?.logements === 1 || (dernier?.type === 'maison' && bat?.usage !== 'appartement');
  const anneeBase = bat?.annee ?? null, anneeDpe = dernier?.annee ?? null;
  const annee = anneeBase && anneeDpe ? Math.min(anneeBase, anneeDpe) : anneeBase ?? anneeDpe; // la plus prudente
  const periode = annee ? [annee, annee] : PERIODES[dernier?.periode] ?? null;
  return {
    bat, publies, dernier, annee, anneeBase, anneeDpe, periode,
    periodeTexte: annee ? null : dernier?.periode || null,
    type: ctx.type ?? (maison ? 'maison' : dernier?.type ?? bat?.usage ?? null),
    // Dans un immeuble, le DPE le plus récent de l'adresse est peut-être celui d'un autre logement.
    certain: Boolean(dernier ?? bat?.dpe) && maison,
  };
}

function fiches(ctx, resultats) {
  const ok = (cle) => resultats[cle]?.etat === 'ok';
  const v = (cle) => (ok(cle) ? resultats[cle].valeur : null);
  const horsPortee = (cle) => resultats[cle]?.etat === 'hors-portee';
  const bien = identifier(ctx, resultats);
  const { bat, dernier: dp, certain } = bien;
  const rep = bat?.dpe ?? null;
  // `impact` : l'effet, ou sa phrase, quand il colle à ce que les sources disent de ce bien ; sinon rien.
  const F = {};
  const muettes = (liste) => liste.filter(([cle]) => resultats[cle]?.etat === 'panne').map(([, nom]) => `${nom} : pas de réponse, on ne peut rien en conclure.`);
  const aLAdresse = ctx.echelle === 'commune' ? 'Cette donnée se lit à l’adresse : précisez la rue et le numéro.' : 'Cette donnée se lit à l’adresse : précisez le numéro.';
  const prudent = (niveau) => (niveau === 'alerte' && !certain ? 'vigilance' : niveau);
  const leDpe = !dp ? 'le DPE représentatif du bâtiment' : certain ? 'le DPE' : 'le dernier DPE de l’adresse, peut-être pas celui du logement';
  const sansBatiment = (quoi) => [
    ...(horsPortee('batiment') && horsPortee('dpe') ? [aLAdresse] : []),
    ...muettes([['batiment', 'Base nationale des bâtiments'], ['dpe', 'DPE de l’ADEME']]),
    ...((ok('batiment') || ok('dpe')) ? [`Les données publiques ne disent rien ${quoi} à cette adresse.`] : []),
  ];

  F.terrain = (() => {
    const f = { titre: 'Le terrain sous la maison', niveau: 'indispo', constat: [], effet: 'Une terre rapportée ou un sol mou peut se tasser lentement. Si la maison s’enfonce plus d’un côté que de l’autre, les murs se fendent.',
      regarder: ['Fissures en biais qui partent des coins des portes et des fenêtres', 'Fissures en escalier dans les joints des briques ou des parpaings', 'Carrelage fendu ou sol qui penche (posez une bille au sol)', 'Portes ou fenêtres qui frottent', 'Terrasse ou garage qui se décolle de la maison', 'Fissure rebouchée ou peinture neuve sur un seul pan de mur'],
      documents: ['Étude de sol, si elle existe'], demander: ['Une étude de sol, le type de fondations, les sinistres déclarés'] };
    if (horsPortee('forages')) { f.constat.push('La nature du sol se lit à l’adresse : précisez la rue.'); return f; }
    f.constat.push(...muettes([['forages', 'Forages du BRGM']]));
    if (!ok('forages')) return f;
    const b = v('forages').proche;
    if (!b) { f.constat.push('Aucun forage public à moins de 500 m : la nature du sol sous la maison est inconnue.'); return f; }
    const suite = b.distance > 300 ? 'trop loin pour être sûr du sol sous la maison' : b.coupe ? 'sa fiche décrit les couches du sol, ce rapport ne l’interprète pas' : 'il ne décrit pas les couches du sol';
    f.constat.push(`Le forage public le plus proche est à ${loin(b.distance)} (${b.nature}${b.profondeur ? `, ${virgule(b.profondeur)} m de profondeur` : ''}) : ${suite}.`);
    if (b.coupe && b.id) f.lien = { texte: `Fiche du forage ${b.id} (BRGM)`, adresse: `https://ficheinfoterre.brgm.fr/InfoterreFiche/ficheBss.action?id=${encodeURIComponent(b.id)}` };
    return f;
  })();

  F.eau = (() => {
    const f = { titre: 'L’eau sous la maison', constat: [], effet: 'L’eau du sol peut monter jusqu’à la surface : cave inondée, murs humides, moisissures.',
      regarder: ['Pompe dans la cave', 'Trace horizontale sur les murs de la cave', 'Dépôts blancs ou poudreux en bas des murs (salpêtre)', 'Plinthes gonflées', 'Peinture qui cloque en bas des murs', 'Odeur de moisi', 'Peinture neuve seulement en bas des murs'],
      documents: ['État des risques : inondation, remontée de nappe, sinistres indemnisés'], demander: ['Les dates des inondations et les indemnités reçues'] };
    const r = v('risques'), n = v('nappe'), c = v('catnat')?.inondation;
    const ici = ctx.echelle === 'commune' ? null : r;
    const debordement = n?.cas === 'debordement', cave = n?.cas === 'cave';
    const zone = v('inondable')?.zones > 0 || ici?.inondation.adresse === 'oui';
    const nappeRapport = !n?.cas && ici?.nappe.adresse === 'oui';
    if (zone) f.constat.push('Géorisques signale un risque d’inondation à cette adresse.');
    if (debordement) f.constat.push('La carte du BRGM place l’adresse en zone potentiellement sujette aux débordements de nappe : l’eau du sol peut sortir en surface.');
    else if (cave) f.constat.push('La carte du BRGM place l’adresse en zone potentiellement sujette aux inondations de cave.');
    else if (nappeRapport) f.constat.push('Géorisques signale un risque de remontée de nappe à cette adresse.');
    if (c?.nombre) f.constat.push(`${c.nombre} arrêté${s(c.nombre)} de catastrophe naturelle pour inondation dans la commune${c.dernier ? `, le dernier en ${c.dernier}` : ''}.`);
    const eau = v('forages')?.eau;
    if (eau) f.constat.push(`Dans un puits ou forage à ${loin(eau.distance)}, l’eau a été mesurée à ${virgule(eau.eau)} m sous le sol${eau.anneeEau ? ` (${eau.anneeEau})` : ''}.`);
    if (bat?.alea) f.constat.push(`La base des bâtiments signale un aléa de ${bat.alea.quoi} (${bat.alea.force}).`);
    if (!zone && r?.inondation.commune === 'oui') f.constat.push(ctx.echelle === 'commune' ? 'Le risque d’inondation existe dans la commune : il se lit à l’adresse.' : r.inondation.adresse === 'non' ? 'Le risque d’inondation existe dans la commune, mais n’est pas signalé à cette adresse.' : 'Le risque d’inondation existe dans la commune ; la source ne dit rien de cet endroit précis.');
    if (n?.cas === 'rien') f.constat.push(`La carte du BRGM ne signale pas de remontée de nappe à cette adresse${n.fiabilite ? ` (fiabilité ${n.fiabilite})` : ''}.`);
    else if (n && !n.cas && !nappeRapport) f.constat.push('La carte des nappes ne renseigne pas cet endroit.');
    f.constat.push(...muettes([['nappe', 'Carte des nappes'], ['inondable', 'Carte des zones inondables'], ['risques', 'Rapport de risques'], ['catnat', 'Catastrophes naturelles']]));
    const toutLu = n?.cas === 'rien' && r && r.inondation.adresse === 'non' && ok('inondable') && ok('catnat');
    f.niveau = (debordement || zone) && c?.nombre ? 'alerte' : debordement || cave || zone || nappeRapport || bat?.alea ? 'vigilance' : toutLu ? 'sans' : 'indispo';
    if (debordement || nappeRapport) f.impact = f.effet;
    if (!f.constat.length) f.constat.push('Les sources ne renseignent pas cet endroit.');
    return f;
  })();

  F.argile = (() => {
    const f = { titre: 'Fondations et fissures (argile)', constat: [], effet: 'Une argile gonfle quand il pleut et se rétracte quand il fait sec. La maison bouge, les murs se fendent, surtout l’été.',
      regarder: ['Fissures plus larges en haut qu’en bas', 'Fissures qui s’ouvrent l’été', 'Grand arbre à moins de 5 m de la maison', 'Gouttières qui se vident au pied des murs', 'Terrasse décollée'],
      documents: ['État des risques : retrait-gonflement des argiles'], demander: ['Les fissures réparées, les sinistres « sécheresse » déclarés à l’assurance'] };
    const code = v('argiles')?.code ?? null, sec = v('catnat')?.secheresse;
    if (code === null) f.constat.push(horsPortee('argiles') ? 'L’exposition aux argiles se lit à l’adresse : précisez la rue.' : ok('argiles') ? 'La carte des argiles ne renseigne pas cet endroit.' : 'Carte des argiles : pas de réponse, on ne peut rien en conclure.');
    else f.constat.push(code === 0 ? 'La carte des argiles ne signale rien à cet endroit.' : `Exposition ${['', 'faible', 'moyenne', 'forte'][code]} aux argiles à cette adresse.`);
    if (sec) f.constat.push(sec.nombre ? `${sec.nombre} arrêté${s(sec.nombre)} de catastrophe naturelle « sécheresse » dans la commune.` : 'Aucun arrêté « sécheresse » dans la commune.');
    f.constat.push(...muettes([['catnat', 'Catastrophes naturelles']]));
    if (code >= 2) f.impact = f.effet;
    f.niveau = code === null ? 'indispo' : code >= 3 && sec?.nombre ? 'alerte' : code >= 2 ? 'vigilance' : ok('catnat') ? 'sans' : 'indispo';
    return f;
  })();

  F.cavites = (() => {
    const f = { titre: 'Sous-sol creux et glissements', constat: [], effet: 'Une cavité (ancienne carrière, grotte) peut s’effondrer. Le terrain peut glisser sur une pente.',
      regarder: ['Affaissement du jardin en cuvette', 'Murs de clôture qui penchent', 'Fissures qui traversent le terrain', 'Terrain en pente forte'],
      documents: ['État des risques : mouvement de terrain, cavités, minier'], demander: ['Une étude de sol, les affaissements connus'] };
    const c = v('cavites'), m = v('mouvements'), r = ctx.echelle === 'commune' ? null : v('risques'), zone = v('sismique')?.classe;
    const total = (c?.nombre ?? 0) + (m?.nombre ?? 0);
    const distances = [c?.distance, m?.distance].filter((d) => d !== null && d !== undefined);
    const d = distances.length ? Math.min(...distances) : null;
    if (total) f.constat.push(`${total} cavité${s(total)} ou mouvement${s(total)} de terrain recensé${s(total)} dans un rayon de 500 m, le plus proche à ${loin(d)}.`);
    if (r?.mouvement.adresse === 'oui') f.constat.push('Géorisques signale un risque de mouvement de terrain à cette adresse.');
    if (zone >= 3) f.constat.push(`Zone sismique ${zone} sur 5 (commune).`);
    if (r?.minier.adresse === 'oui') f.constat.unshift('Un risque minier est signalé à cette adresse.');
    if (c && m && !total) f.constat.push('Aucune cavité ni mouvement de terrain recensé dans un rayon de 500 m.');
    if (zone < 3) f.constat.push(`Zone sismique ${zone} sur 5 (commune).`);
    if (horsPortee('cavites')) f.constat.push('Les cavités et mouvements de terrain se lisent à l’adresse : précisez la rue.');
    f.constat.push(...muettes([['cavites', 'Cavités'], ['mouvements', 'Mouvements de terrain'], ['risques', 'Rapport de risques'], ['sismique', 'Zones sismiques']]));
    if (r?.minier.adresse !== 'oui') f.impact = c?.nombre ? 'Une cavité (ancienne carrière, grotte) peut s’effondrer.' : m?.nombre || r?.mouvement.adresse === 'oui' ? 'Le terrain peut glisser sur une pente.' : '';
    f.niveau = (d !== null && d < 100) || r?.minier.adresse === 'oui' ? 'alerte' : total || zone >= 3 || r?.mouvement.adresse === 'oui' ? 'vigilance' : c && m && r && zone ? 'sans' : 'indispo';
    return f;
  })();

  F.gaz = (() => {
    const f = { titre: 'Gaz du sol : radon et pollution', constat: [], effet: 'Le radon est un gaz naturel sans odeur qui entre par le sol et reste dans les pièces basses. Un sol pollué rend le jardin dangereux (potager, enfants).',
      regarder: ['Cave en terre battue', 'Fissures dans la dalle', 'Pièces basses sans aération', 'Cuve enterrée, traces d’huile ou de fioul dans le jardin'],
      documents: ['État des risques : radon, secteur d’information sur les sols'], demander: ['Une mesure du radon, l’usage passé du terrain'] };
    const radon = v('radon')?.classe, sols = v('solsPollues'), seveso = v('industries')?.seveso ?? [];
    const plancher = dp?.bas ? (dp.bas === 'insuffisante' ? 'insuffisant' : 'isolé') : /^non/.test(rep?.isolationBas ?? '') ? 'insuffisant' : null;
    if (sols?.secteur !== null && sols) f.constat.push(`Un secteur de sol pollué connu (SIS) est à ${loin(sols.secteur)}.`);
    if (sols?.ancienSite !== null && sols) f.constat.push(`Un ancien site industriel ou de service est à ${loin(sols.ancienSite)}.`);
    if (seveso.length) f.constat.push(`Site industriel classé Seveso à moins de 1 km : ${seveso.slice(0, 2).join(', ')}.`);
    const radonDit = [];
    if (radon) radonDit.push(`Potentiel radon de la commune : ${['', 'faible', 'faible avec facteurs aggravants', 'significatif'][radon]} (catégorie ${radon} sur 3).`);
    else if (ok('radon')) radonDit.push('Le potentiel radon de la commune n’est pas publié.');
    if (radon === 3 && plancher) radonDit.push(`Le plancher bas est ${plancher === 'insuffisant' ? 'peu ou pas isolé' : 'isolé'} selon ${leDpe}.`);
    if (radon >= 2) f.constat.unshift(...radonDit); else f.constat.push(...radonDit);
    if (sols && sols.secteur === null && sols.ancienSite === null && ok('industries') && !seveso.length) f.constat.push('Aucun site pollué connu à moins de 500 m, aucun site Seveso à moins de 1 km.');
    if (horsPortee('solsPollues')) f.constat.push('Les sites pollués se lisent à l’adresse : précisez la rue.');
    f.constat.push(...muettes([['radon', 'Radon'], ['solsPollues', 'Sols pollués'], ['industries', 'Installations classées']]));
    const secteurProche = sols && sols.secteur !== null && sols.secteur < 50;
    f.impact = radon >= 2 ? 'Le radon est un gaz naturel sans odeur qui entre par le sol et reste dans les pièces basses.' : secteurProche ? 'Un sol pollué rend le jardin dangereux (potager, enfants).' : '';
    f.niveau = secteurProche || (radon === 3 && plancher === 'insuffisant' && certain) ? 'alerte'
      : radon >= 2 || (sols && sols.ancienSite !== null && sols.ancienSite < 100) || (sols && sols.secteur !== null) || seveso.length ? 'vigilance'
        : radon && sols && ok('industries') ? 'sans' : 'indispo';
    return f;
  })();

  F.eauxUsees = { titre: 'Eaux usées', niveau: 'document', constat: ['Aucune donnée publique fiable : le contrôle de l’assainissement (ou la preuve du raccordement au tout-à-l’égout) est à demander.'],
    effet: 'Une fosse non conforme doit être refaite à vos frais après l’achat.',
    regarder: ['Odeur près du jardin', 'Herbe plus verte et humide au-dessus de l’épandage', 'Couvercle de fosse cassé'],
    documents: ['Contrôle de l’assainissement'], demander: ['Le contrôle de l’assainissement s’il n’est pas fourni, et un devis de mise aux normes'] };

  F.murs = (() => {
    const f = { titre: 'Murs et isolation', constat: [], effet: 'Des murs mal isolés : froid l’hiver, chaud l’été, condensation et moisissures dans les angles.',
      regarder: ['Murs froids au toucher', 'Taches noires dans les angles', 'Papier peint décollé sur les murs de façade'],
      documents: ['DPE, qualité de l’isolation : murs'], demander: ['Les factures d’isolation'] };
    const q = dp?.murs, nonIsoles = /^non/.test(rep?.isolationMurs ?? '');
    if (q) f.constat.push(`Isolation des murs jugée ${q} par ${leDpe}.`);
    if (dp?.partMurs) f.constat.push(`Les murs représentent ${dp.partMurs} % des pertes de chaleur du logement${dp.plusGrossePerte ? ', la plus grosse part' : ''}.`);
    if (rep?.murs || bat?.murs) f.constat.push(`Murs : ${(rep?.murs || bat.murs).replace(/^murs en /, '')}${nonIsoles ? ', non isolés' : ''}${rep?.murs ? ' (DPE représentatif du bâtiment)' : ' (base des bâtiments)'}.`);
    else if (nonIsoles) f.constat.push('Murs non isolés selon le DPE représentatif du bâtiment.');
    f.niveau = prudent(q === 'insuffisante' && dp.plusGrossePerte ? 'alerte' : q === 'insuffisante' || (!q && nonIsoles) ? 'vigilance' : q ? 'sans' : 'indispo');
    if (q === 'insuffisante' || (!q && nonIsoles)) f.impact = f.effet;
    if (!q && !nonIsoles) f.constat.push(...sansBatiment('de l’isolation des murs'));
    return f;
  })();

  F.fenetres = (() => {
    const f = { titre: 'Fenêtres', constat: [], effet: 'Une fenêtre ancienne laisse passer le froid, le bruit et l’eau.',
      regarder: ['Simple vitrage', 'Buée entre deux vitres', 'Courant d’air fenêtre fermée', 'Bois qui s’effrite'], documents: ['DPE, qualité de l’isolation : menuiseries'], demander: ['L’année de pose des fenêtres'] };
    const q = dp?.fenetres, vitrage = rep?.vitrage;
    if (vitrage) f.constat.push(`Vitrage : ${vitrage}${rep.menuiseries ? `, menuiseries en ${rep.menuiseries}` : ''} (DPE représentatif du bâtiment).`);
    if (q) f.constat.push(`Isolation des fenêtres jugée ${q} par ${leDpe}.`);
    const contredit = /simple/.test(vitrage ?? '') && /bonne/.test(q ?? '');
    if (contredit) f.constat.push('Les deux sources se contredisent : à regarder sur place.');
    f.niveau = prudent(contredit ? 'vigilance' : /simple/.test(vitrage ?? '') ? 'alerte' : q === 'insuffisante' || q === 'moyenne' ? 'vigilance' : q || vitrage ? 'sans' : 'indispo');
    if (/simple/.test(vitrage ?? '') && !contredit) f.impact = f.effet;
    if (!q && !vitrage) f.constat.push(...sansBatiment('des fenêtres'));
    return f;
  })();

  F.amiantePlomb = (() => {
    const f = { titre: 'Matériaux dangereux : amiante et plomb', constat: [], effet: 'L’amiante abîmé ou percé libère des fibres dangereuses, et les travaux coûtent plus cher. Le plomb des vieilles peintures est dangereux pour les enfants.',
      regarder: ['Dalles de sol de 30 × 30 cm', 'Plaques ondulées grises (toit, garage, abri)', 'Peintures anciennes qui s’écaillent'], documents: ['Repérage amiante ; constat plomb'], demander: ['Le repérage amiante et le constat plomb complets, toutes les pages'] };
    const { anneeBase: b, anneeDpe: a, periode, periodeTexte } = bien;
    if (!periode) {
      f.niveau = 'indispo';
      f.constat.push('L’année de construction est inconnue.', ...(horsPortee('batiment') ? [aLAdresse] : muettes([['batiment', 'Base nationale des bâtiments'], ['dpe', 'DPE de l’ADEME']])));
      return f;
    }
    const contredit = a && b && Math.abs(a - b) > 5;
    f.constat.push(periodeTexte ? `Construit ${/^\d/.test(periodeTexte) ? `entre ${periodeTexte.replace('-', ' et ')}` : periodeTexte} selon le DPE.`
      : contredit ? `Construit en ${b} selon la base des bâtiments, en ${a} selon le DPE : l’âge réel est inconnu.`
        : `Construit en ${bien.annee} selon ${b ? 'la base des bâtiments' : 'le DPE'}.`);
    f.niveau = 'sans';
    if (periode[0] < 1997) {
      f.niveau = 'vigilance';
      f.constat.push(`${periode[1] < 1997 ? 'Permis d’avant juillet 1997 :' : 'Si le permis date d’avant juillet 1997,'} un repérage amiante doit être dans le dossier du vendeur.`);
    } else if (periode[0] <= 1999) {
      f.niveau = 'document';
      f.constat.push('Vérifiez la date du permis : d’avant juillet 1997, un repérage amiante est dû.');
    }
    if (periode[0] < 1949) f.constat.push(`${periode[1] < 1949 ? 'Avant 1949 :' : 'Si le logement date d’avant 1949,'} un constat plomb doit être dans le dossier du vendeur.`);
    if (f.niveau === 'vigilance') f.constat.push('L’âge ne prouve pas la présence d’amiante ou de plomb : ces documents le disent.');
    if (periode[1] < 1997) f.impact = periode[1] < 1949 ? f.effet : 'L’amiante abîmé ou percé libère des fibres dangereuses, et les travaux coûtent plus cher.';
    if (contredit && f.niveau === 'sans') f.niveau = 'vigilance';
    return f;
  })();

  F.electricite = { titre: 'Électricité', niveau: 'document', constat: ['Aucune donnée publique : le diagnostic électricité (obligatoire si l’installation a plus de 15 ans) est à demander.'],
    effet: 'Une installation en mauvais état peut provoquer une électrocution ou un incendie, et sa remise aux normes coûte cher.', impact: 'Une installation en mauvais état peut provoquer une électrocution ou un incendie, et sa remise aux normes coûte cher.',
    regarder: ['Fusibles en porcelaine', 'Prises sans trou de terre', 'Fils qui dépassent', 'Prises près de la douche'], documents: ['Diagnostic électricité : liste des anomalies'], demander: ['Le diagnostic électricité, et un devis de mise en sécurité s’il relève des anomalies'] };

  F.chauffage = (() => {
    const f = { titre: 'Gaz, chauffage et eau chaude', constat: [], effet: 'Une vieille chaudière tombe en panne et consomme plus. Une fuite de gaz ou de monoxyde de carbone est mortelle.',
      regarder: ['Plaque d’âge sur la chaudière', 'Traces noires autour', 'Carnet d’entretien', 'Grille d’aération bouchée'], documents: ['Diagnostic gaz'], demander: ['La date de la chaudière et ses entretiens'] };
    const g = (dp?.generateur || rep?.generateur || '').replace(/^generateurs a effet joule$/i, 'radiateurs électriques (effet Joule)'), e = dp?.energie || rep?.energie || '';
    if (!g && !e) { f.niveau = 'indispo'; f.constat.push(...sansBatiment('du chauffage')); return f; }
    f.constat.push(`${g ? `Chauffage : ${enPhrase(g)}` : `Énergie de chauffage : ${enPhrase(e)}`}, selon ${leDpe}.`);
    const annees = [...g.matchAll(/\b(?:19|20)\d\d\b/g)].map(Number);
    const ancien = /avant\s+19|classique/i.test(g) || (annees.length > 0 && !/après/i.test(g) && Math.max(...annees) <= 2000);
    const fioul = /fioul|fuel/i.test(`${g} ${e}`);
    if (ancien) f.constat.push('Générateur ancien.');
    if (ancien && /chaudi/i.test(g)) f.impact = 'Une vieille chaudière tombe en panne et consomme plus.';
    if (fioul) f.constat.push('Chauffage au fioul.');
    f.niveau = ancien || fioul ? 'vigilance' : 'sans';
    return f;
  })();

  F.toiture = (() => {
    const f = { titre: 'Toiture et combles', constat: [], effet: 'Par un toit non isolé part une grande partie de la chaleur. Une toiture abîmée laisse entrer l’eau.',
      regarder: ['Taches au plafond du dernier étage', 'Tuiles cassées, mousse épaisse', 'Isolant absent ou mouillé dans les combles', 'Lumière du jour à travers le toit'], documents: ['DPE : isolation du plancher haut ; repérage amiante : plaques de toiture'], demander: ['L’âge de la toiture et les factures de réparation'] };
    const q = dp?.haut, iso = rep?.isolationHaut, nonIsole = /^non/.test(iso ?? '');
    if (q) f.constat.push(`Isolation sous le toit jugée ${q} par ${leDpe}.`);
    else if (nonIsole) f.constat.push('Plancher haut non isolé selon le DPE représentatif du bâtiment.');
    else if (iso) f.constat.push('Plancher haut isolé selon le DPE représentatif du bâtiment.');
    if (bat?.toit) f.constat.push(`Couverture : ${bat.toit} (base des bâtiments).`);
    f.niveau = q === 'insuffisante' || (!q && nonIsole) ? 'vigilance' : q || iso ? 'sans' : 'indispo';
    if (!q && nonIsole) f.impact = 'Par un toit non isolé part une grande partie de la chaleur.';
    if (!q && !iso) f.constat.push(...sansBatiment('de l’isolation du toit'));
    return f;
  })();

  F.air = (() => {
    const f = { titre: 'Air et ventilation', constat: [], effet: 'Sans aération, l’humidité reste : buée, moisissures, mauvaise odeur, radon.',
      regarder: ['Bouches d’aération en cuisine et salle de bain', 'Buée le matin', 'Taches noires au plafond de la salle de bain'], documents: ['DPE : type de ventilation'], demander: ['L’entretien de la VMC'] };
    const t = dp?.ventilation && !/^non affect/i.test(dp.ventilation) ? dp.ventilation : rep?.ventilation ?? '';
    if (!t) { f.niveau = 'indispo'; f.constat.push(...sansBatiment('de la ventilation')); return f; }
    f.constat.push(`Ventilation : ${enPhrase(t)}, selon ${leDpe}.`);
    const aucune = /ouverture des fen/i.test(t), naturelle = /naturelle|entr[ée]es d.air/i.test(t) && !/m[ée]canique|vmc|hybride/i.test(t);
    const enCause = (n) => n === 'alerte' || n === 'vigilance';
    f.niveau = prudent(aucune && enCause(F.murs.niveau) && enCause(F.eau.niveau) ? 'alerte' : aucune || naturelle ? 'vigilance' : 'sans');
    if (aucune) { f.constat.push('Le logement ne s’aère qu’en ouvrant les fenêtres.'); f.impact = f.effet; }
    return f;
  })();

  F.energie = (() => {
    const f = { titre: 'La note énergie (DPE)', constat: [], effet: 'F et G : passoire thermique, location interdite ou bientôt interdite, gros travaux.', regarder: [], documents: ['DPE : étiquette, date de fin de validité, travaux conseillés'], demander: ['Un DPE à jour et le devis des travaux conseillés'] };
    if (!dp) {
      if (horsPortee('dpe')) { f.niveau = 'document'; f.constat.push(aLAdresse, 'Le DPE est à demander au vendeur.'); return f; }
      if (!ok('dpe')) { f.niveau = 'indispo'; f.constat.push(...muettes([['dpe', 'DPE de l’ADEME']])); } else { f.niveau = 'document'; f.constat.push('Aucun DPE publié pour cette adresse depuis juillet 2021 : il est à demander au vendeur.'); }
      if (rep?.etiquette) { f.constat.push(`Étiquette ${rep.etiquette} pour le DPE représentatif du bâtiment, peut-être pas celui du logement.`); if (/[E-G]/.test(rep.etiquette)) f.niveau = 'vigilance'; }
      return f;
    }
    const { nombre, etiquettes } = bien.publies, L = dp.etiquette, perime = Boolean(dp.fin && new Date(`${dp.fin}T23:59:59`) < new Date());
    if (!certain) f.constat.push(`${nombre} DPE publié${s(nombre)} à cette adresse${etiquettes.length > 1 ? `, étiquettes de ${etiquettes[0]} à ${etiquettes.at(-1)}` : ''} : demandez celui du logement.`);
    f.constat.push(`${certain ? 'Étiquette' : 'Le plus récent : étiquette'} énergie ${L}${dp.ges ? `, climat ${dp.ges}` : ''}${dp.conso ? `, ${Math.round(dp.conso)} kWh/m²/an` : ''}.`);
    if (certain && dp.cout) f.constat.push(`Coût annuel estimé de l’énergie par le DPE : ${euros(dp.cout)}.`);
    if (dp.etabli) f.constat.push(`Établi le ${enDate(dp.etabli)}${dp.fin ? `${perime ? ', périmé depuis le ' : ', valable jusqu’au '}${enDate(dp.fin)}` : ''}.`);
    if (/[EFG]/.test(L)) f.constat.push(/^97|^98/.test(ctx.code ?? '') ? 'Location interdite plus tard : le calendrier d’outre-mer est différent.' : { G: 'Étiquette G : location interdite depuis 2025.', F: 'Étiquette F : location interdite à partir de 2028.', E: 'Étiquette E : location interdite à partir de 2034.' }[L]);
    if (certain && /[FG]/.test(L) && !/^97|^98/.test(ctx.code ?? '')) f.impact = f.effet;
    if (dp.ete) f.constat.push(`Confort d’été : ${dp.ete}.`);
    const mauvaises = etiquettes.filter((x) => /[FG]/.test(x)).length;
    f.niveau = certain
      ? (/[FG]/.test(L) ? 'alerte' : L === 'E' || perime || dp.ete === 'insuffisant' ? 'vigilance' : 'sans')
      : mauvaises === etiquettes.length ? 'alerte' : etiquettes.some((x) => /[EFG]/.test(x)) ? 'vigilance' : 'document';
    return f;
  })();

  F.urbanisme = (() => {
    const f = { titre: 'Ce que la commune impose (urbanisme)', constat: [], effet: 'Extension, piscine ou changement de fenêtres peuvent être limités ou soumis à l’architecte des Bâtiments de France.', regarder: [], documents: ['Règlement du plan local d’urbanisme de la zone'], demander: ['Un certificat d’urbanisme'] };
    if (horsPortee('urbanisme')) { f.niveau = 'indispo'; f.constat.push('La zone d’urbanisme se lit à l’adresse : précisez la rue.'); return f; }
    const zone = v('urbanisme')?.zone, sup = v('servitudes');
    const naturelle = zone?.type === 'N', agricole = zone?.type === 'A';
    if (zone) {
      const detail = zone.long.startsWith(zone.nom) ? zone.long.slice(zone.nom.length).replace(/^\s*[:–-]?\s*/, '') : zone.long;
      f.constat.push(`Zone ${zone.nom} du document d’urbanisme${detail ? ` : ${detail}${/[.!?…]$/.test(detail) ? '' : '.'}` : '.'}`);
    }
    if (ok('urbanisme') && !zone) f.constat.push('Aucune zone d’urbanisme numérisée à cette adresse.');
    if (naturelle || agricole) f.constat.push(`Zone ${naturelle ? 'naturelle' : 'agricole'} : construire ou agrandir y est très encadré.`);
    if (sup?.monuments) f.constat.push(`Dans le périmètre de ${sup.monuments} monument${s(sup.monuments)} historique${s(sup.monuments)} : travaux extérieurs soumis à l’architecte des Bâtiments de France.`);
    if (sup?.patrimoine) f.constat.push('Dans un site patrimonial remarquable : travaux extérieurs soumis à autorisation.');
    if (sup?.autres) f.constat.push(`${sup.autres} autre${s(sup.autres)} servitude${s(sup.autres)} d’utilité publique à cet endroit.`);
    f.constat.push(...muettes([['urbanisme', 'Zones d’urbanisme'], ['servitudes', 'Servitudes']]));
    if (sup && sup.monuments + sup.patrimoine && !naturelle && !agricole) f.impact = f.effet;
    if (zone?.lien) f.lien = { texte: 'Règlement de la zone', adresse: zone.lien };
    f.niveau = naturelle || agricole ? 'alerte' : sup && sup.monuments + sup.patrimoine + sup.autres ? 'vigilance' : zone && sup ? 'sans' : 'indispo';
    return f;
  })();

  // L'argile, reprise au chapitre des murs : c'est là qu'elle se voit.
  if (F.argile.niveau === 'alerte' || F.argile.niveau === 'vigilance') {
    F.fissures = { titre: 'Fissures liées au sol', niveau: F.argile.niveau, constat: ['Le sol argileux peut bouger (voir « Le sol ») : les fissures en seraient le premier signe.'], effet: 'Quand le sol bouge, les murs se fendent.', regarder: F.terrain.regarder.slice(0, 4), documents: [], demander: ['Les fissures réparées et leurs factures'], impact: 'Quand le sol bouge, les murs se fendent.' };
  }
  return F;
}

const CHAPITRES = [
  ['sol', 'Le sol', ['terrain', 'eau', 'argile', 'cavites', 'gaz'], 'Géorisques (inondation, argiles, cavités, mouvements de terrain, radon, sols pollués, installations classées, catastrophes naturelles) ; BRGM (forages, nappes) ; BDNB.'],
  ['murs', 'Murs et structure', ['murs', 'fissures'], 'BDNB (matériaux) ; DPE de l’ADEME ; Géorisques (argiles).'],
  ['toiture', 'Toiture', ['toiture'], 'BDNB ; DPE de l’ADEME.'],
  ['fenetres', 'Fenêtres', ['fenetres'], 'BDNB ; DPE de l’ADEME.'],
  ['electricite', 'Électricité', ['electricite'], 'Diagnostic du vendeur.'],
  ['chauffage', 'Chauffage et eau chaude', ['chauffage'], 'DPE de l’ADEME ; BDNB.'],
  ['aeration', 'Aération', ['air'], 'DPE de l’ADEME ; BDNB.'],
  ['plomb-amiante', 'Plomb et amiante', ['amiantePlomb'], 'BDNB (année de construction) ; DPE de l’ADEME ; diagnostics du vendeur.'],
  ['eaux-usees', 'Eaux usées', ['eauxUsees'], 'Contrôle de l’assainissement du vendeur.'],
  ['energie', 'Énergie', ['energie'], 'DPE de l’ADEME ; BDNB.'],
  ['commune', 'Règles de la commune', ['urbanisme'], 'Géoportail de l’urbanisme (zone, servitudes, monuments historiques).'],
];

const entrelacer = (listes) => Array.from({ length: Math.max(0, ...listes.map((l) => l.length)) }, (_, i) => listes.map((l) => l[i])).flat();

/** Les 11 chapitres, du plus grave au moins grave ; à gravité égale, du sol au toit. */
export function chapitres(ctx, resultats) {
  const F = fiches(ctx, resultats);
  return CHAPITRES.map(([cle, titre, noms, sources]) => {
    const groupe = noms.map((n) => F[n]).filter(Boolean).sort((a, b) => RANG[a.niveau] - RANG[b.niveau]);
    const aSuivre = groupe.filter((f) => f.niveau !== 'sans');
    const niveau = pire(groupe.map((f) => f.niveau));
    return {
      cle, titre, niveau, sources,
      constat: uniques(entrelacer(groupe.map((f) => f.constat))), // une ligne par sujet d'abord, le plus grave en tête
      effet: niveau === 'sans' ? '' : groupe[0].effet,
      impact: niveau === 'sans' ? '' : groupe[0].impact ?? '', // va avec le premier constat
      regarder: uniques(entrelacer(aSuivre.map((f) => f.regarder))),
      demander: uniques(entrelacer(aSuivre.map((f) => f.demander))),
      documents: uniques(groupe.flatMap((f) => f.documents)),
      liens: groupe.map((f) => f.lien).filter(Boolean),
      // Le sol ou les murs en alerte : ce qui se voit se photographie.
      photos: (cle === 'sol' || cle === 'murs') && niveau === 'alerte',
    };
  }).map((c, ordre) => ({ ...c, ordre })).sort((a, b) => RANG[a.niveau] - RANG[b.niveau] || a.ordre - b.ordre)
    .map(({ ordre, ...c }, i) => ({ ...c, numero: i + 1 }));
}

/** Nombre de chapitres en alerte ou à surveiller. */
export const aRegarder = (liste) => liste.filter((c) => c.niveau === 'alerte' || c.niveau === 'vigilance').length;
