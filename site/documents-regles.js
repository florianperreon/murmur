// Ce qu'on cherche dans chaque document : une liste fermée de mauvaises surprises. Aucun DOM, aucun réseau.
// Une surprise cite toujours la ligne exacte et sa page. « Rien à signaler » aussi : sans une phrase du
// document qui le dit, le résultat est « à vérifier sur le document ».
// Jamais de conseil d'acheter ou non, jamais de montant de travaux.

import { LIMITES } from './documents-lecture.js';
import { sansAccents } from './documents-types.js';
import { fait, obligation, validite, localisation, dateFr } from './documents-controles.js';

const n = (l) => sansAccents(l.t);
/** Sommaire, légende, définition de sigles : décrit le document, pas le bien. */
export function horsSujet(l) {
  const t = n(l);
  return /\.{4,}|…{2,}|sommaire|legende|signifie|definitions?\b|glossaire|rappel des|exemple/.test(t)
    || (l.t.match(/\b(EP|AC1|AC2|A1|A2|DGI|32c)\b/g) ?? []).length >= 2
    || /\b(EP|AC1|AC2|A1|A2|DGI|32c)\s*[:=]/.test(l.t);
}
const uniques = (ls) => [...new Map(ls.map((l) => [l.t.replace(/\d+\s*\/\s*\d+/g, ''), l])).values()];
const court = (s, max = 90) => { const t = s.replace(/[|;:,.\-\s]+$/, '').trim(); return t.length > max ? `${t.slice(0, max - 1)}…` : t; };

// Cases cochées. « oui ☒ non ☐ », « ☐ oui ☒ non » ou un seul mot. Sinon null : à vérifier.
const PLEINE = '☒|☑|✓|✔|✗|✘|■|\\[x\\]|\\(x\\)', VIDE = '☐|□|▢|\\[ ?\\]|\\( ?\\)';
// Un modèle officiel imprime toutes les conclusions possibles : celle dont la case est vide ne compte pas.
const decochee = (l) => new RegExp(`^(${VIDE})`).test(n(l)) && !/\b(oui|non)\b/.test(n(l));
const cochee = (l) => new RegExp(`^(${PLEINE})`).test(n(l));
export function ouiNon(texte) {
  const t = sansAccents(texte), o = /\boui\b/.test(t), non = /\bnon\b(?!\s*(realises|encore|conforme|visite|bati|concern))/.test(t);
  if (o && !non) return new RegExp(`(${VIDE})\\s*oui|oui\\s*(${VIDE})`).test(t) ? null : true;
  if (non && !o) return new RegExp(`(${VIDE})\\s*non|non\\s*(${VIDE})`).test(t) ? null : false;
  if (!o) return null;
  const suite = [...t.matchAll(new RegExp(`(${PLEINE})|(${VIDE})|\\b(oui|non)\\b`, 'g'))];
  const coches = suite.filter((m) => m[1]).length, vides = suite.filter((m) => m[2]).length, textes = suite.filter((m) => m[3]);
  if (coches !== 1 || vides !== 1 || textes.length !== 2 || suite.length !== 4) return null;
  const avant = !suite[0][3]; // la case vient avant le mot
  const coche = suite.findIndex((m) => m[1]);
  const mot = suite[avant ? coche + 1 : coche - 1];
  return mot?.[3] ? mot[3] === 'oui' : null;
}
const REPONSE = new RegExp(`^(${PLEINE}|${VIDE}|oui\\b|non\\b)`);
// Une question et sa réponse, sur la ligne ou les deux suivantes.
function question(lignes, motif) {
  for (let i = 0; i < lignes.length; i++) {
    if (!motif.test(n(lignes[i]))) continue;
    for (let k = 0; k <= 2 && lignes[i + k]?.p === lignes[i].p; k++) {
      if (!/\b(oui|non)\b/.test(n(lignes[i + k]))) continue;
      // La réponse peut être coupée : « … oui » en fin de ligne, « ☐ non ☒ » au début de la suivante.
      const reponse = [lignes[i + k]], suite = lignes[i + k + 1];
      if (suite?.p === lignes[i].p && REPONSE.test(n(suite))) reponse.push(suite);
      return { reponse: ouiNon(reponse.map((l) => l.t).join(' ')), lignes: lignes.slice(i, i + k + reponse.length) };
    }
  }
  return null;
}

// Phrases par défaut, si la surprise ne dit pas autrement.
const S = (niveau, lignes, sens, plus = {}) => ({ niveau, lignes: lignes.slice(0, 4), sens, ...plus });
const NON_VISITE = /(parties?|locaux|pieces?|zones?|batiments?|ouvrages?|elements?)[^.]{0,40}(non|pas (pu )?(etre )?|n'ayant pu etre )\s*(visite|accessible|inspecte|examine|verifie)/;
const nonVisite = (L) => uniques(L.filter((l) => NON_VISITE.test(n(l)) && !/neant|aucun|sans objet|sont les suivants|justification/.test(n(l))))
  .slice(0, 2).map((l) => S('vigilance', [l], `« ${court(l.t)} » : cette partie n’a pas été vue, on ne sait pas ce qu’elle contient.`, { regarder: ['Demander à voir les parties non visitées'], demander: ['L’accès aux parties non visitées et leur contrôle'] }));

const REGLES = {
  erp(L, lu, d) {
    const s = [], bons = [];
    const poser = (motif, niveau, sens, plus) => {
      const q = question(L, motif);
      if (!q) return;
      if (q.reponse === true) s.push(S(niveau, q.lignes, sens, plus));
      else if (q.reponse === null) s.push(S('verifier', q.lignes, 'La case cochée ne se lit pas de façon sûre.'));
      else bons.push(...q.lignes);
      return q;
    };
    const sinistre = poser(/indemni[^.]{0,80}(catastrophe|sinistre)|(catastrophe|sinistre)[^.]{0,80}indemni/, 'alerte',
      'Le bien a déjà été touché par une catastrophe, et l’assurance a versé une indemnité.',
      { effet: 'Un bien déjà touché peut l’être à nouveau.', regarder: ['Fissures rebouchées, enduits ou plinthes refaits', 'Traces horizontales d’eau sur les murs'], demander: ['Le rapport de l’assureur et la liste des travaux faits après le sinistre'] });
    poser(/plan de prevention|\bppr[nmt]?\b/, 'vigilance', 'Le bien est dans le périmètre d’un plan de prévention des risques.',
      { effet: 'Des travaux, une extension ou une clôture peuvent y être interdits ou encadrés.', demander: ['Le règlement du plan pour cette parcelle'] });
    poser(/prescription[^.]{0,40}travaux|travaux prescrits/, 'vigilance', 'Le règlement du plan de prévention prescrit des travaux.', { demander: ['Quels travaux sont prescrits, et lesquels sont faits'] });
    poser(/secteur d'information sur les sols|\bsis\b/, 'vigilance', 'Le terrain est dans un secteur d’information sur les sols : une pollution y est connue ou possible.', { demander: ['Les études de sol et les travaux de dépollution'] });
    poser(/trait de cote/, 'vigilance', 'Le bien est dans une zone exposée au recul du trait de côte.', { effet: 'La mer peut gagner du terrain.', demander: ['L’échéance indiquée par le document d’urbanisme'] });
    poser(/debroussaill/, 'vigilance', 'Le terrain est soumis à une obligation de débroussailler.', { effet: 'C’est un secteur exposé aux feux de forêt ; le terrain est à entretenir.', demander: ['Le débroussaillement déjà fait'] });
    poser(/radon/, 'vigilance', 'La commune est en zone radon 3 : ce gaz du sol peut s’accumuler dans la maison.', { regarder: ['Sous-sol ou vide sanitaire sans aération'], demander: ['Une mesure de radon, si elle existe'] });
    for (const [nom, de, dansDoc, public_] of [
      ['l’inondation', 'de l’inondation', /inondation|crue|submersion/, /inond/], ['la remontée de nappe', 'de la remontée de nappe', /nappe/, /nappe/],
      ['les mouvements de terrain', 'des mouvements de terrain', /mouvements? de terrain|glissement|cavite/, /mouvements? de terrain|glissement/],
      ['l’argile du sol', 'de l’argile du sol', /argile|secheresse/, /argile|retrait-gonflement/], ['le radon', 'du radon', /radon/, /radon/]]) {
      const vu = fait(d, public_);
      if (vu && !L.some((l) => dansDoc.test(n(l)))) s.push(S('vigilance', [], `Les mots qui désignent ${nom} n’ont pas été trouvés dans le document.`,
        { absent: `Données publiques : « ${vu} »`, demander: [`Pourquoi le document ne parle pas ${de}`] }));
    }
    return { s, favorable: sinistre?.reponse === false && !s.length ? bons : null };
  },

  plomb(L, lu) {
    const s = [];
    for (const l of L) {
      const t = n(l);
      if (!/degrad|etat d'usage|non visible|classe/.test(t)) continue;
      const mesures = [...t.matchAll(/(?:^|[^\d.,])(\d{1,2}[.,]\d{1,2})(?!\s*(?:m\b|m2|m²|cm\b|%))(?![\d])/g)].map((m) => parseFloat(m[1].replace(',', '.'))).filter((v) => v < 50);
      const forte = mesures.some((v) => v >= 1);
      if (!forte) continue;
      const etat = /non degrade|non visible/.test(t) ? 1 : /etat d'usage/.test(t) ? 2 : /degrad/.test(t) ? 3 : 0;
      const classe = Number(/\bclasse(?:ment)?\s*:?\s*([0-3])\b/.exec(t)?.[1] ?? etat);
      const quoi = court(l.t.split(/\s\d{1,2}[.,]\d/)[0], 60) || 'Un élément';
      if (!classe || (etat && classe !== etat)) { s.push(S('verifier', [l], `${quoi} : mesure au-dessus du seuil, état de la peinture à lire.`)); continue; }
      lu.plombAuSeuil = true;
      if (classe === 3) s.push(S('alerte', [l], `${quoi} : peinture au plomb dégradée (classe 3). Le propriétaire doit informer les occupants et faire les travaux appropriés.`, {
        effet: 'Les écailles et la poussière de plomb sont dangereuses, surtout pour les enfants et les femmes enceintes.', regarder: ['Écailles et poussière au pied des murs, portes et fenêtres'], demander: [`Les travaux faits ou prévus : ${quoi.toLowerCase()}`] }));
      else s.push(S('vigilance', [l], `${quoi} : peinture au plomb ${classe === 2 ? 'en état d’usage (classe 2)' : 'non dégradée ou non visible (classe 1)'}.`, {
        effet: 'Poncer ou gratter cette peinture libère du plomb.', regarder: ['Peinture qui s’écaille depuis la visite du diagnostiqueur'] }));
    }
    for (const [motif, sens] of [[/plancher ou (un )?plafond menac/, 'Un plancher ou un plafond menace de s’effondrer.'], [/traces? importantes? de (coulures|ruissellement)/, 'Le diagnostiqueur relève d’importantes traces d’eau.'], [/moisissures|taches d'humidite/, 'Le diagnostiqueur relève des moisissures ou de l’humidité dans une pièce.']]) {
      const q = question(L, motif);
      if (q?.reponse === true) s.push(S('alerte', q.lignes, sens));
    }
    const bon = L.filter((l) => /absence de (revetement[^.]{0,40})?plomb|(aucun|pas)[^.]{0,60}(revetement|mesure|unite|plomb)[^.]{0,60}(plomb|seuil|superieur)|n'a pas (revele|mis en evidence)[^.]{0,60}plomb|ne contien(t|nent) pas[^.]{0,20}plomb/.test(n(l)));
    lu.favorable = bon.length > 0 && !lu.plombAuSeuil;
    return { s, favorable: bon.length ? bon : null };
  },

  elec(L) {
    const s = [], pris = new Set();
    const sain = /aucune anomalie|pas d'anomalie|ne comporte (aucune|pas)|sans anomalie|absence d'anomalie|\bconforme/;
    const titre = /^(liste|detail|designation|libelle|intitule|numero|n°|domaines?|les? anomalies?|anomalies? (identifiees?|relevees?|compensatoires?)|informations? complementaires?|constatations?)/;
    const defaut = /absen[ct]|pas de|aucun|anomalie|non conforme|inexistan|manqu|inadapt|insuffisan|n'est pas|ne sont pas|ne (permet|protege|fonctionne)|defectueu|non relie|non protege|accessible|vetuste/;
    const poser = (motif, niveau, sens, plus) => {
      const ls = uniques(L.filter((l) => !pris.has(l) && !titre.test(n(l)) && motif.test(n(l)) && defaut.test(n(l)) && !/aucune anomalie|pas d'anomalie|ne comporte (aucune|pas)/.test(n(l))));
      if (!ls.length) return;
      ls.forEach((l) => pris.add(l));
      s.push(S(niveau, ls, sens, plus));
    };
    const danger = { effet: 'Électrocution ou incendie.' };
    poser(/differentiel|30 ?ma\b/, 'alerte', 'Défaut sur la protection différentielle, qui coupe le courant quand il fuit, par exemple à travers une personne.', { ...danger, regarder: ['Interrupteur marqué « 30 mA » au tableau'] });
    poser(/prises? de terre|mise a la terre|conducteurs? de protection|relie[es]* a la terre/, 'alerte', 'Défaut de mise à la terre : un appareil en défaut peut rester sous tension.', { ...danger, regarder: ['Broche de terre sur les prises'] });
    poser(/parties? actives?|conducteurs? (nus|non proteges?|isoles? non)|fils? (nus|apparents)|sous tension/, 'alerte', 'Des fils ou des pièces sous tension sont accessibles ou mal protégés.', { ...danger, regarder: ['Fils qui dépassent, prises cassées'] });
    poser(/equipotentielle|salle d'eau|salle de bains?|baignoire|douche/, 'vigilance', 'Défaut de protection dans la salle d’eau.', danger);
    poser(/surintensite|fusibles?|disjoncteurs? (de branchement|divisionnaire)|appareil general de commande/, 'vigilance', 'Défaut sur la coupure ou la protection contre les surcharges.', { ...danger, regarder: ['Vieux fusibles au tableau'] });
    poser(/vetuste|inadapte/, 'vigilance', 'Du matériel électrique est vétuste ou inadapté.', danger);
    const autres = uniques(L.filter((l) => !pris.has(l) && /anomalie|non conforme/.test(n(l)) && !sain.test(n(l).replace('non conforme', '')) && !titre.test(n(l)) && l.t.length > 30 && !/(une ou (plusieurs|des)|des) anomalies|comporte[^.]{0,20}anomalies/.test(n(l))));
    if (autres.length) s.push(S('vigilance', autres, `Le diagnostic relève ${autres.length > 1 ? `${autres.length} autres défauts` : 'un autre défaut'}.`, danger));
    const general = L.filter((l) => /comporte (une|des|plusieurs)[^.]{0,30}anomalies?/.test(n(l)));
    const bon = L.filter((l) => /(ne comporte|ne presente) (aucune|pas d') ?anomalie|aucune anomalie (n'a ete )?(constatee|relevee|decelee)/.test(n(l)));
    if (general.length && !s.length && (!bon.length || general.some(cochee))) s.push(S('vigilance', general, 'Le diagnostic annonce des anomalies ; leur détail n’a pas été reconnu.', danger));
    uniques(L.filter((l) => /non (examine|couvert|visite|verifie)/.test(n(l)) && !/neant|aucun/.test(n(l)) && !titre.test(n(l)))).slice(0, 2)
      .forEach((l) => s.push(S('vigilance', [l], `« ${court(l.t)} » : cette partie n’a pas été vérifiée.`)));
    if (s.some((x) => x.niveau === 'alerte')) s[0].demander = ['Un devis de mise en sécurité par un électricien'];
    if (bon.length && general.length && !general.some(cochee)) { s.unshift(S('verifier', [bon[0], general[0]], 'Le document porte deux conclusions, dont une seule est cochée.')); return { s }; }
    return { s, favorable: bon.length ? bon : null };
  },

  amiante(L) {
    const s = [];
    const materiau = (l) => court(l.t.split(/\b(AC1|AC2|EP)\b|actions? correctives?|[ée]valuation p[ée]riodique|score/i)[0], 60) || 'Un matériau';
    const negation = /\b(aucun|aucune|pas|neant|sans objet)\b/;
    const ac = uniques(L.filter((l) => (/\bAC[12]\b/.test(l.t) || /actions? correctives? de (premier|second)/.test(n(l))) && !negation.test(n(l))));
    ac.slice(0, 4).forEach((l) => s.push(S('alerte', [l], `${materiau(l)} : amiante, et le diagnostiqueur recommande une action corrective (${/AC2|second/i.test(l.t) ? 'second niveau, sur toute la zone' : 'premier niveau, sur les éléments dégradés'}).`,
      { effet: 'Un matériau amianté abîmé peut libérer des fibres dangereuses à respirer.', regarder: [`${materiau(l)} : cassé, fendu, effrité ?`], demander: ['Les mesures prises depuis le rapport, et leur facture'] })));
    const score = uniques(L.filter((l) => !ac.includes(l) && /score\s*:?\s*[23]\b/.test(n(l))));
    score.slice(0, 2).forEach((l) => s.push(S('vigilance', [l], `${materiau(l)} : amiante noté ${/score\s*:?\s*([23])/.exec(n(l))[1]} sur 3 pour son état. La suite obligatoire est écrite dans le rapport.`, { demander: ['Le résultat des mesures d’air, si le rapport en demande'] })));
    const ep = uniques(L.filter((l) => !ac.includes(l) && !score.includes(l) && (/\bEP\b/.test(l.t) || /evaluation periodique/.test(n(l))) && !negation.test(n(l))));
    ep.slice(0, 3).forEach((l) => s.push(S('vigilance', [l], `${materiau(l)} : amiante, à contrôler régulièrement (évaluation périodique).`,
      { effet: 'Percer, poncer ou déposer ce matériau demande des précautions et une entreprise qualifiée.', regarder: [`${materiau(l)} : cassé, fendu, effrité ?`], demander: ['Le dernier contrôle de ces matériaux'] })));
    const vu = L.filter((l) => /il a ete repere|ont ete reperes|presence (de|d')[^.]{0,40}amiante (averee|confirmee)/.test(n(l)) && /amiante/.test(n(l)) && !/pas|aucun|ni /.test(n(l)));
    const bon = L.filter((l) => /(il )?n'a pas ete repere[^.]{0,80}amiante|aucun (materiau|produit)[^.]{0,80}amiante|absence de (materiaux?|produits?)[^.]{0,60}amiante|ne contien(t|nent) pas d'amiante/.test(n(l)));
    if (vu.length && bon.length && !s.length && !vu.some(cochee)) s.push(S('verifier', [vu[0], bon[0]], 'Deux conclusions sont imprimées : voyez laquelle est cochée, ou si elles visent des matériaux différents.'));
    else if (vu.length && !s.length) s.push(S('vigilance', vu.slice(0, 2), 'Le rapport dit qu’un matériau contenant de l’amiante a été repéré.', { effet: 'Percer, poncer ou déposer ce matériau demande des précautions et une entreprise qualifiée.', demander: ['La liste et la place des matériaux repérés'] }));
    s.push(...nonVisite(L));
    return { s, favorable: bon.length ? bon : null };
  },

  dpe(L, lu, d, dpe) {
    const s = [];
    const numero = lu.numero, ligneNumero = numero ? L.find((l) => l.t.replace(/\s/g, '').toUpperCase().includes(numero)) : null;
    if (!numero) s.push(S('verifier', [], 'Le numéro à 13 caractères n’a pas été trouvé. Sans numéro de l’ADEME, un DPE n’est pas valable.', { absent: 'Numéro de DPE non lu dans le document.' }));
    const ecrite = L.map((l) => ({ l, m: /(?:classe|etiquette|note)\s*(?:de performance\s*)?(?:energetique|energie|dpe)?\s*(?:du logement|du bien)?\s*[:=]?\s*([a-g])\b(?!\s*[a-z'])/.exec(n(l)) })).find((x) => x.m && !/climat|ges|gaz a effet/.test(n(x.l)));
    const lettre = dpe?.lettre ?? ecrite?.m[1].toUpperCase() ?? null;
    const preuve = [...(ecrite ? [ecrite.l] : []), ...(dpe && ligneNumero ? [ligneNumero] : [])];
    if (dpe && ecrite && dpe.lettre && dpe.lettre !== ecrite.m[1].toUpperCase()) s.push(S('vigilance', [ecrite.l], `Le document écrit ${ecrite.m[1].toUpperCase()}, la base de l’ADEME donne ${dpe.lettre} pour ce numéro.`,
      { absent: `ADEME, DPE ${dpe.numero} : classe ${dpe.lettre}`, demander: ['Pourquoi la note diffère de celle de l’ADEME, et la version à jour du DPE'] }));
    const loyer = { G: 'Un logement classé G ne peut plus être loué depuis le 1er janvier 2025.', F: 'Un logement classé F ne pourra plus être loué à partir de 2028.', E: 'Un logement classé E ne pourra plus être loué à partir de 2034.' }[lettre];
    if (loyer) {
      const outreMer = /^97/.test(d?.codeCommune ?? dpe?.commune ?? '');
      const elec = /electri/.test(sansAccents(dpe?.energie)) && dpe.date && dpe.date < new Date(2026, 0, 1);
      s.push(S(lettre === 'E' ? 'vigilance' : 'alerte', preuve, `Le logement est classé ${lettre}.${outreMer ? ' Les dates d’interdiction de louer sont différentes outre-mer.' : ` ${loyer}`}${elec ? ' Chauffé à l’électricité et fait avant 2026 : ce DPE peut être mis à jour sans nouvelle visite si sa note s’améliore.' : ''}`,
        { absent: dpe ? `ADEME, DPE ${dpe.numero} : classe ${dpe.lettre}` : null, effet: 'Un logement qui consomme beaucoup coûte cher à chauffer.', regarder: ['Fenêtres, combles et murs isolés ou non', 'Courants d’air'], demander: ['Les factures d’énergie des douze derniers mois', ...(elec ? ['L’attestation de mise à jour du DPE'] : [])] }));
    }
    if (dpe?.remplacePar) s.push(S('vigilance', ligneNumero ? [ligneNumero] : [], 'La base de l’ADEME contient un DPE plus récent, qui remplace celui-ci.', { absent: `ADEME : remplacé par ${dpe.remplacePar}`, demander: [`Le DPE ${dpe.remplacePar}`] }));
    const autre = d?.dpe?.numero;
    if (numero && autre && autre !== numero && d.dpe.certain !== false && dpe?.remplacePar !== autre) s.push(S('vigilance', ligneNumero ? [ligneNumero] : [], 'Le rapport a trouvé un autre DPE pour cette adresse.', { absent: `Données publiques : DPE ${autre}${d.dpe.etiquette ? `, classe ${d.dpe.etiquette}` : ''}`, demander: ['Lequel des deux DPE est le bon, et pourquoi il y en a deux'] }));
    if (dpe?.annee && Number.isInteger(d?.annee) && Math.abs(dpe.annee - d.annee) > 5) s.push(S('vigilance', ligneNumero ? [ligneNumero] : [], `Le DPE dit construit en ${dpe.annee}, les données publiques ${d.annee}. L’une des deux sources se trompe.`, { absent: `ADEME, DPE ${dpe.numero} : construit en ${dpe.annee}`, demander: ['L’année de construction exacte'] }));
    if (dpe?.commune && d?.codeCommune && dpe.commune !== d.codeCommune) s.push(S('verifier', ligneNumero ? [ligneNumero] : [], 'L’ADEME place ce DPE dans une autre commune.', { absent: dpe.adresse ? `ADEME : ${dpe.adresse}` : `ADEME : commune ${dpe.commune}` }));
    const favorable = /^[A-D]$/.test(lettre ?? '') && preuve.length ? preuve : null;
    return { s, favorable, bien: favorable ? `Classé ${lettre}${dpe ? ', confirmé par l’ADEME' : ', tel qu’écrit dans le document'}.` : null };
  },

  audit(L, lu, d) {
    const s = [];
    const etapes = uniques(L.filter((l) => /(etape|parcours|scenario)[^.]{0,60}(\d|travaux|renovation)/.test(n(l)) && /\d|classe|travaux/.test(n(l)) && !/€|euros?\b/.test(n(l)))); // une ligne qui porte un prix n'est pas reprise
    if (etapes.length) s.push(S('vigilance', etapes, 'L’audit décrit les travaux à faire pour améliorer la note. Leur détail et leur prix sont dans le document : nous ne reprenons aucun prix.',
      { effet: 'Ces travaux restent à faire après l’achat pour améliorer la note.', demander: ['Les travaux déjà faits depuis l’audit', 'Les devis existants'] }));
    const monument = fait(d, /monument historique|architecte des batiments de france|\bac1\b/);
    const facade = L.filter((l) => /fenetre|menuiserie|facade|isolation[^.]{0,20}exterieur|pompe a chaleur/.test(n(l)));
    if (monument && facade.length) s.push(S('vigilance', facade.filter((l) => !/€|euros?\b/.test(n(l))).slice(0, 2), 'Ces travaux touchent à l’aspect extérieur, près d’un monument protégé : une autorisation peut être demandée.', { absent: `Données publiques : « ${monument} »`, demander: ['Les autorisations déjà obtenues'] }));
    return { s };
  },

  gaz(toutes) {
    const s = [];
    // Phrases du modèle (« comporte des anomalies de type A1… ») : un choix possible, pas un constat.
    const modele = toutes.filter((l) => /comporte[^.]{0,20}anomalies? de type|anomalies? de type (a1|a2|dgi)/.test(n(l)) && !cochee(l));
    const L = toutes.filter((l) => !modele.includes(l));
    const dgi = uniques(L.filter((l) => /\bDGI\b/.test(l.t) || /danger grave et immediat|alimentation[^.]{0,30}interrompue/.test(n(l)))).filter((l) => !/aucun danger|aucune? anomalie|absence (de danger|d'anomalie)|pas (de danger|d'anomalie)|neant/.test(n(l)));
    if (dgi.length) s.push(S('alerte', dgi, 'Danger grave et immédiat : le diagnostiqueur coupe le gaz jusqu’à la réparation.', { effet: 'Une fuite de gaz ou de monoxyde de carbone peut tuer.', regarder: ['Gaz coupé, appareil condamné'], demander: ['La preuve de la réparation et de la remise en service'] }));
    const c32 = uniques(L.filter((l) => /\b32\s?c\b/i.test(l.t) && !/aucune? anomalie|neant/.test(n(l))));
    if (c32.length) s.push(S('alerte', c32, 'Chaudière raccordée à une VMC gaz : défaut du dispositif de sécurité collective. Le syndic ou le bailleur doit intervenir.', { effet: 'La chaudière peut ne pas s’arrêter si l’extraction d’air tombe en panne.', demander: ['L’intervention du syndic'] }));
    for (const [code, niveau, sens] of [['A2', 'vigilance', 'Anomalie A2 : à réparer dans les meilleurs délais.'], ['A1', 'vigilance', 'Anomalie A1 : à corriger lors d’une prochaine intervention.']]) {
      const ls = uniques(L.filter((l) => new RegExp(`\\b${code}\\b`).test(l.t) && !dgi.includes(l) && !c32.includes(l) && !/aucune? anomalie|neant|absence d'anomalie|pas d'anomalie/.test(n(l))));
      if (ls.length) s.push(S(niveau, ls, sens, { effet: code === 'A2' ? 'Risque de fuite ou de mauvaise combustion.' : null, regarder: ['Traces noires autour de la chaudière', 'Grille d’aération bouchée'], demander: ['Les réparations faites depuis le diagnostic'] }));
    }
    const bon = L.filter((l) => /(ne comporte|ne presente) (aucune|pas d') ?anomalie|aucune anomalie/.test(n(l)));
    if (modele.length && !s.length && !bon.some(cochee)) s.push(S('verifier', [...bon.slice(0, 1), ...modele.slice(0, 2)], 'Plusieurs conclusions sont imprimées ; la case cochée ne se lit pas.'));
    return { s, favorable: bon.length ? bon : null };
  },

  termites(L) {
    const s = [], negation = /absence|pas (d|ete)|aucun|neant|non infeste|n'a (pas|ete)|n'ont pas/;
    const traces = uniques(L.filter((l) => /(presence|traces?|indices?)[^.]{0,30}(d'infestation|de termites)|termites (vivants|actifs)|infeste[es]* par (les|des) termites/.test(n(l)) && !negation.test(n(l))
      && !/etat (du batiment )?relatif|relatif a la presence|presence ou|norme|article|arrete|identification des|elements infestes ou/.test(n(l))));
    const sures = traces.filter((l) => /presence d'indices|termites (vivants|actifs)|traces?|infeste/.test(n(l)));
    if (sures.length) s.push(S('alerte', sures, 'Des traces de termites sont notées dans ce document.', { effet: 'Les termites mangent le bois : poutres, planchers, escaliers.', regarder: ['Bois qui sonne creux ou s’enfonce sous le doigt', 'Petits tunnels de terre sur les murs'], demander: ['Le traitement fait, sa date et sa facture'] }));
    s.push(...nonVisite(L));
    const bon = L.filter((l) => /absence d'indices?|pas d'indices?|aucun(e)? (indice|trace)[^.]{0,60}|n'a pas (ete )?(repere|constate|observe)[^.]{0,60}(indice|infest|termite)/.test(n(l)));
    return { s, favorable: bon.length ? bon : null };
  },

  assain(L, lu) {
    const tout = L.map(n).join(' ');
    const autonome = /non collectif|\bspanc\b|fosse|epandage|micro.?station/.test(tout), egout = /tout.a.l.egout|reseau (public|collectif)|assainissement collectif|raccordement/.test(tout);
    lu.collectif = autonome ? false : egout ? true : null;
    const s = [];
    const mauvais = uniques(L.filter((l) => /non[ -]conform|n'est pas conforme|non raccorde/.test(n(l)) && !/absence de non|pas de non|aucune non|cas de non|conformite ou/.test(n(l))));
    if (mauvais.length) {
      const danger = L.filter((l) => /danger pour la sante/.test(n(l)) && !/absence|pas de|aucun/.test(n(l)));
      s.push(S('alerte', [...mauvais.slice(0, 3), ...danger.slice(0, 1)], autonome
        ? 'L’installation autonome n’est pas conforme. La mise en conformité doit être faite dans l’année qui suit l’acte de vente (art. L271-4).'
        : 'Le raccordement n’est pas conforme. Le délai pour corriger dépend du secteur : à demander à la commune.',
      { effet: danger.length ? 'Le document note un danger pour la santé.' : 'Des eaux usées peuvent polluer le terrain ou un voisin.', regarder: ['Odeur au jardin', 'Herbe plus verte au-dessus de l’épandage', 'Couvercle cassé'], demander: ['Le rapport complet et les travaux demandés', 'Qui fait ces travaux, et quand'] }));
    }
    s.push(...nonVisite(L));
    const bon = L.filter((l) => /(est|:|installation|raccordement)\s*(juge[e]?\s*|declare[e]?\s*)?conforme\b|absence de non.conformite|pas de non.conformite/.test(n(l)) && !/non[ -]conform|pas conforme/.test(n(l).replace(/absence de non.conformite|pas de non.conformite/, '')));
    return { s, favorable: bon.length ? bon : null };
  },

  bruit(L) {
    const s = [], hors = /hors (de )?(la |toute )?zone|n'est pas (situe|dans)|non situe/;
    const zone = L.filter((l) => /zone (de bruit )?[a-d]\b/.test(n(l)) && !hors.test(n(l)) && (n(l).match(/zone [a-d]\b/g) ?? []).length < 2);
    const q = question(L, /zone[^.]{0,40}plan d'exposition au bruit|plan d'exposition au bruit[^.]{0,60}zone/);
    if (zone.length && q?.reponse !== false) s.push(S('vigilance', zone.slice(0, 2), 'Le document place le bien dans une zone de bruit d’aéroport (A est la plus bruyante, D la moins).', { effet: 'Le bruit des avions s’entend dans la maison et au jardin.', regarder: ['Visitez à l’heure des vols'] }));
    else if (q?.reponse === true) s.push(S('vigilance', q.lignes, 'Le document place le bien dans une zone de bruit d’aéroport.', { effet: 'Le bruit des avions s’entend dans la maison et au jardin.', regarder: ['Visitez à l’heure des vols'] }));
    else if (q && q.reponse === null) s.push(S('verifier', q.lignes, 'La case cochée ne se lit pas de façon sûre.'));
    const bon = q?.reponse === false ? q.lignes : L.filter((l) => hors.test(n(l)));
    return { s, favorable: bon.length ? bon : null };
  },

  merule(L) {
    const s = [], non = /absence|hors (de )?zone|pas (de|situe|dans)|aucun|n'est pas|n'a pas/;
    const vu = L.filter((l) => /merule/.test(n(l)) && /presence|zone|arrete/.test(n(l)) && !non.test(n(l)) && !/relatif|information sur la|presence ou/.test(n(l)));
    if (vu.length) s.push(S('vigilance', vu.slice(0, 2), 'Le document signale un risque ou une présence de mérule, un champignon qui mange le bois humide.', { effet: 'La mérule détruit planchers et poutres.', regarder: ['Poussière rousse, filaments blancs', 'Bois qui s’effrite, odeur de champignon'], demander: ['Les traitements faits contre la mérule'] }));
    const bon = L.filter((l) => /merule/.test(n(l)) && non.test(n(l)));
    return { s, favorable: bon.length ? bon : null };
  },
};

// Une cellule de tableau est souvent coupée en deux lignes. On relit les lignes deux par deux : ce qui
// n'apparaît qu'ainsi n'est jamais un verdict, seulement un endroit à relire soi-même.
function coupees(type, L, lu, dossier, dpe, dejaCitees) {
  if (type === 'erp' || type === 'dpe' || type === 'audit') return [];
  const paires = L.slice(0, -1).flatMap((a, i) => {
    const b = L[i + 1];
    return a.p === b.p && !dejaCitees.has(a) && !dejaCitees.has(b) ? [{ p: a.p, t: `${a.t} ${b.t}`, doute: a.doute || b.doute, de: [a, b] }] : [];
  });
  const regle = (l) => REGLES[type](l, { ...lu }, dossier, dpe).s;
  const seule = (l) => regle([l]).length > 0; // déjà jugée sur sa ligne : rien de neuf à deux
  const s = regle(paires);
  const vues = new Set();
  return s.flatMap((x) => x.lignes.slice(0, 1)).filter((l) => l.de && !l.de.some((o) => vues.has(o) || seule(o)) && l.de.forEach((o) => vues.add(o)) === undefined)
    .slice(0, 2).map((l) => S('verifier', l.de, 'Ces deux lignes forment peut-être une seule phrase : lisez-la sur le document.'));
}

const RANG = { alerte: 0, vigilance: 1, verifier: 2 };
export const ORDRE = { alerte: 0, vigilance: 1, adresse: 2, perime: 3, manquant: 4, verifier: 5, illisible: 6, nondepose: 7, rien: 8, reconnu: 9, pasoblig: 10 };
export const NIVEAUX = { alerte: 'Alerte', vigilance: 'Point de vigilance', adresse: 'Adresse différente', perime: 'Périmé', manquant: 'Manquant', verifier: 'À vérifier sur le document', illisible: 'Illisible', nondepose: 'Non déposé', rien: 'Rien à signaler', reconnu: 'Reconnu, non analysé', pasoblig: 'Pas obligatoire ici' };

/**
 * Analyse une pièce : { type, lignes: [{ p, t, doute }], pages }. `lecture` : { pages, total }.
 * Rend { niveau, raison, lignes, surprises, obligatoire, validite, adresse, parcelle, notes, perime }.
 */
export function analyser(piece, { dossier = null, dpe = null, numero = null, total = 0, nonAnalyse = false, maintenant = new Date() } = {}) {
  const { type } = piece;
  const oblig = obligation(type, dossier, dpe, maintenant);
  if (nonAnalyse) return { niveau: 'reconnu', raison: 'Son contenu n’est pas analysé ici. Lisez-le vous-même.', lignes: [], surprises: [], notes: [], obligatoire: oblig };
  const scan = piece.lignes.some((l) => l.doute);
  const manquent = piece.pages.filter((p) => p.etat !== 'texte' && p.etat !== 'scan').map((p) => p.n);
  const lues = piece.lignes.reduce((s, l) => s + l.t.length, 0);
  if (lues < 60) return { niveau: 'illisible', raison: 'Son texte n’a pas pu être lu. Lisez-le vous-même.', lignes: [], surprises: [], notes: [], obligatoire: oblig };
  const L = piece.lignes.filter((l) => !horsSujet(l) && !decochee(l)), lu = { numero };
  const { s, favorable = null, bien = null } = REGLES[type](L, lu, dossier, dpe);
  s.push(...coupees(type, L, lu, dossier, dpe, new Set([...s.flatMap((x) => x.lignes), ...(favorable ?? [])])));
  const { adresse, parcelle } = localisation(piece.lignes, dossier);
  const val = validite(type, piece.lignes, lu, dpe, maintenant);
  const notes = [];
  if (scan) notes.push('Scan lu par reconnaissance de caractères : comparez chaque ligne avec le document.');
  if (manquent.length) notes.push(`Page${manquent.length > 1 ? 's' : ''} non lue${manquent.length > 1 ? 's' : ''} : ${manquent.slice(0, 12).join(', ')}${manquent.length > 12 ? '…' : ''}.`);
  const tronque = total > piece.pages.at(-1).n && piece.pages.at(-1).n >= LIMITES.pages;
  if (tronque) notes.push(`Seules les ${LIMITES.pages} premières pages sur ${total} sont lues.`);
  const base = { obligatoire: oblig, validite: val, adresse, parcelle, notes, scan, dpe };
  // Une pièce qui annonce une autre adresse n'est pas analysée : elle décrit peut-être un autre logement.
  if (adresse.etat === 'differente') return { ...base, niveau: 'adresse', raison: `${adresse.dit} Document non analysé : vérifiez avec le vendeur qu’il concerne ce logement.`, lignes: adresse.lignes, surprises: [] };
  if (parcelle.etat === 'differente') notes.push(parcelle.dit);
  // Pas de verdict sans ligne à citer : sans elle, la surprise devient « à vérifier ».
  const surprises = s.map((x) => (x.lignes.length ? x : { ...x, niveau: 'verifier' })).sort((a, b) => RANG[a.niveau] - RANG[b.niveau]);
  if (adresse.etat === 'nonverifie' && adresse.lignes.length) notes.push(`Adresse : ${adresse.dit}`);
  const perime = val.etat === 'perime';
  if (surprises.length) return { ...base, surprises, perime, niveau: adresse.autre ? 'verifier' : perime && surprises[0].niveau === 'verifier' ? 'perime' : surprises[0].niveau, raison: '', lignes: [] };
  if (perime) return { ...base, surprises, perime, niveau: 'perime', raison: 'Demandez-en un nouveau au vendeur.', lignes: val.lignes };
  if (!favorable) return { ...base, surprises, niveau: 'verifier', raison: 'Aucune des lignes recherchées n’a été reconnue. Cela ne prouve pas l’absence de problème : lisez la conclusion.', lignes: [] };
  if (val.futur) return { ...base, surprises, niveau: 'verifier', raison: val.dit, lignes: val.lignes };
  if (scan || manquent.length || tronque || parcelle.etat === 'differente') return { ...base, surprises, niveau: 'verifier', raison: `Une conclusion favorable est lue, ${scan ? 'sur un scan' : manquent.length || tronque ? 'mais des pages n’ont pas été lues' : 'mais la parcelle diffère'} : à vérifier sur le document.`, lignes: favorable.slice(0, 2) };
  return { ...base, surprises, niveau: 'rien', raison: bien ?? 'Le document conclut sans anomalie.', lignes: favorable.slice(0, 2) };
}

/** Un document attendu et pas déposé. */
export function absent(type, dossier, dpe, maintenant = new Date()) {
  const oblig = obligation(type, dossier, dpe, maintenant);
  if (oblig.oui === true) return { niveau: 'manquant', raison: `${oblig.pourquoi} Demandez-le au vendeur.`, obligatoire: oblig, lignes: [], surprises: [], notes: [] };
  if (oblig.oui === false) return { niveau: 'pasoblig', raison: oblig.pourquoi, obligatoire: oblig, lignes: [], surprises: [], notes: [] };
  return { niveau: 'nondepose', raison: `${oblig.pourquoi}`, obligatoire: oblig, lignes: [], surprises: [], notes: [] };
}
export { dateFr };
