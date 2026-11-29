// Les quinze thèmes cherchés dans un compromis ou une promesse de vente. Aucun DOM, aucun réseau.
// Lecture factuelle : une phrase du document, son article, sa page. Ce qui n'est pas reconnu est « pas trouvé »,
// jamais « absent » ni « sans problème ». Jamais de conseil d'acheter ou non, de note, ni de somme devinée.

import { decouper, extrait, montants, taux, durees, dates } from './documents-contrat-lecture.js';
import { sansAccents } from './documents-types.js';

export const NIVEAUX_CONTRAT = { alerte: 'Alerte', vigilance: 'Point de vigilance', incertain: 'Lecture incertaine', absent: 'Pas trouvé', lu: 'Lu dans le document' };
const RANG = { alerte: 0, vigilance: 1, incertain: 2, absent: 3, lu: 4 };
export const PAS_TROUVE = 'Pas trouvé dans le document, à demander au notaire.';
export const THEMES = {
  retractation: 'Le délai pour changer d’avis', argent: 'L’argent versé à la signature', pret: 'Le prêt', vente: 'La vente de votre logement actuel',
  penale: 'La pénalité si la vente ne se fait pas', vices: 'Les défauts cachés', occupation: 'Le logement est-il libre ?', proprietaires: 'Qui vend ?',
  servitudes: 'Les droits des autres sur le terrain', travaux: 'Les travaux et leurs autorisations', ouvrage: 'L’assurance dommages-ouvrage',
  preemption: 'Le droit de préemption', copropriete: 'Copropriété ou lotissement', frais: 'Ce qui s’ajoute au prix', dates: 'Les dates',
};

export const euros = (v) => `${v.toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 })} €`;
const pourcent = (v) => `${String(v).replace('.', ',')} %`;
const jour = (d) => d.toLocaleDateString('fr-FR');
const distincts = (l) => [...new Set(l)];
/** L'endroit d'une phrase qui prouve un propos : la phrase, et la place du passage. */
const ref = (x, motif = null) => (x ? { x, i: motif ? Math.max(0, x.n.search(motif)) : null } : null);
/** Un propos tiré du document, avec ses preuves. Un propos sans preuve ne s'affiche pas. */
const dit = (d, ...refs) => ({ d, refs: refs.flat(3).filter(Boolean) });
// Valeurs distinctes, chacune avec sa première preuve : [{ v, x, i }].
const valeurs = (l) => l.filter((a, k) => l.findIndex((b) => b.v === a.v) === k);
const SI = /^(et |ou )?(si|dans le cas|au cas|en cas|lorsque|a defaut|toutefois,? si|dans l'hypothese)\b|le cas echeant|s'il y a lieu|eventuel/;

// Montants attachés à un mot : le premier qui suit, sans autre somme entre les deux.
function apres(x, motif, portee = 160) {
  const m = motif.exec(x.n);
  if (!m) return null;
  return montants(x.n).find((a) => a.i >= m.index && a.i - m.index - m[0].length <= portee) ?? null;
}

// « 25 000 € à titre de dépôt de garantie » : la somme juste avant le mot.
function avant(x, motif) {
  const i = x.n.search(motif);
  return i < 0 ? null : montants(x.n).filter((a) => a.i < i && i - a.i < 120).at(-1) ?? null;
}

function lirePrix(P) {
  const trouves = [];
  for (const x of P) {
    if (SI.test(x.c) || x.flou || /meubles|mobilier|au metre|par metre/.test(x.n.slice(0, 60))) continue;
    const a = apres(x, /\bprix (principal|de vente|net vendeur|total|de la vente|de cession)\b|moyennant le prix|\bprix[^.]{0,40}?(est fixe|est de|convenu|s'eleve|:)/);
    if (!a || a.v < 10000) continue;
    const i = x.n.search(/\bprix\b/), entre = x.n.slice(Math.max(0, i), a.i);
    if (/%|pour cent|depot|indemnite/.test(x.c.slice(0, Math.max(0, i - (x.n.length - x.c.length)))) || /indemnite|depot|honoraire|commission|%|sequestre|plus[- ]value|estim|valeur|pret\b/.test(entre)) continue;
    trouves.push({ v: a.v, x, i: a.i });
  }
  const refs = valeurs(trouves);
  return { v: refs.length === 1 ? refs[0].v : null, plusieurs: refs.length > 1, refs };
}

function lireType(d, P) {
  const t = (d.titre ?? []).map((l) => sansAccents(l.t)).join(' ');
  const mots = { beneficiaire: P.filter((x) => /\bbeneficiaire/.test(x.n)).length, option: P.find((x) => /(lev(ee|er)|exerc\w+) (de |d')?(l'|son |cette |la )?(presente )?option/.test(x.n)) };
  const unilaterale = { cle: 'promesse', dit: 'Promesse unilatérale de vente : en règle générale, le vendeur s’engage à vendre ; l’acquéreur a une option, il peut acheter ou renoncer dans le délai prévu.' };
  const deux = { cle: 'compromis', dit: 'Compromis de vente : en règle générale, le vendeur et l’acquéreur s’engagent tous les deux.' };
  let vu = null;
  if (/unilaterale/.test(t)) vu = unilaterale;
  else if (/compromis|synallagmatique|reciproque/.test(t)) vu = deux;
  else if (/promesse/.test(t) && mots.option && mots.beneficiaire > 1) vu = unilaterale;
  if (!vu) return { cle: null, dit: 'Type de contrat : pas trouvé dans le document, à demander au notaire.', lignes: d.titre ?? [] };
  // Le titre et le texte se contredisent : on ne tranche pas.
  if (vu.cle === 'compromis' && mots.option && mots.beneficiaire > 1) return { cle: null, dit: 'Type de contrat incertain : le titre parle d’un compromis, le texte d’une option. À demander au notaire.', lignes: [...d.titre, extrait(mots.option)] };
  return { ...vu, lignes: [...(d.titre ?? []), ...(/promesse/.test(t) && !/unilaterale|synallagmatique|reciproque/.test(t) ? [extrait(mots.option)] : [])] };
}

// ---------- Les règles ----------

/**
 * Lit un contrat. `reponses` : { pret, vendre, habiter : 'oui' | 'non' | null, montant, taux : nombre | null }.
 * Rend { lisible, type, prix, total, themes: [{ cle, niveau, lu, ext, sens, arrive, verif, notaire }], notes }.
 */
export function lireContrat(piece, reponses = {}, maintenant = new Date()) {
  const q = reponses, d = decouper(piece), P = d.phrases;
  const manquent = piece.pages.filter((p) => p.etat !== 'texte' && p.etat !== 'scan').map((p) => p.n);
  const scan = piece.lignes.some((l) => l.doute);
  const notes = [];
  if (scan) notes.push('Scan lu par reconnaissance de caractères : des mots et des chiffres peuvent être faux. Comparez chaque extrait avec le document.');
  if (manquent.length) notes.push(`Page${manquent.length > 1 ? 's' : ''} non lue${manquent.length > 1 ? 's' : ''} : ${manquent.slice(0, 20).join(', ')}${manquent.length > 20 ? '…' : ''}. Ce qui n’est pas trouvé y est peut-être écrit.`);
  if (d.deux) notes.push('Mise en page en colonnes : l’ordre des phrases est reconstitué, comparez avec le document.');
  if (piece.lignes.reduce((s, l) => s + l.t.length, 0) < 400) return { lisible: false, notes };

  const T = {};
  const cherche = (motif, sans = null) => P.filter((x) => motif.test(x.n) && !(sans && sans.test(x.n)));
  // Les extraits d'un thème : une preuve déjà visible dans un extrait n'en ajoute pas d'autre.
  const collecter = (motif) => {
    const ext = [];
    const ajouter = ({ x, i = null }) => {
      const k = ext.findIndex((e) => e.x.t === x.t && (i === null || (i >= e.d && (i + 24 <= e.f || e.f >= x.t.length))));
      if (k >= 0) return k;
      ext.push({ ...extrait(x, i ?? motif), x });
      return ext.length - 1;
    };
    return { ext, ajouter };
  };
  // Une phrase à cases non comprise, ou en mots flous, ne donne jamais de niveau : elle est montrée, sans interprétation.
  // Chaque propos (lu, sens, arrive) apporte ses preuves : elles sont toutes montrées, d'abord celles du résultat.
  const poser = (cle, niveau, xs, motif, o = {}) => {
    const { ext, ajouter } = collecter(motif), propos = (t) => (typeof t === 'string' ? { d: t, refs: [] } : t);
    const lu = propos(o.lu), sens = (o.sens ?? []).map(propos), arrive = o.arrive ? propos(o.arrive) : null;
    const preuves = { lu: lu.refs.map(ajouter) };
    const nLu = Math.max(1, ext.length);
    preuves.sens = sens.map((t) => t.refs.map(ajouter)); preuves.arrive = arrive?.refs.map(ajouter) ?? [];
    const flou = [...xs, ...[lu, ...sens, ...(arrive ? [arrive] : [])].flatMap((t) => t.refs.map((k) => k.x))].some((x) => x.flou);
    const nPreuves = ext.length;
    for (const x of distincts(xs)) if (ext.length < Math.max(3, nPreuves)) ajouter({ x });
    const fin = { ...o, lu: lu.d, sens: sens.map((t) => t.d), arrive: arrive?.d ?? null, preuves, nLu, nPreuves: Math.max(1, nPreuves) };
    T[cle] = { cle, ...fin, niveau: flou ? 'incertain' : niveau, ext: ext.map(({ x, ...e }) => e), ...(flou ? { sens: ['Des cases ou une mention à rayer ne se lisent pas de façon sûre : lisez ce passage.'], lu: 'Lecture incertaine.', arrive: null, nPreuves: ext.length, nLu: 1, preuves: null } : {}) };
  };
  const rien = (cle, o = {}) => { T[cle] = { cle, niveau: 'absent', lu: PAS_TROUVE, ext: [], sens: [], verif: [], notaire: [], nLu: 0, nPreuves: 0, preuves: null, ...o }; };
  const prix = lirePrix(P);
  // Pas de part calculée sur un scan : les deux montants peuvent être mal lus.
  const part = (v) => prix.v && v && !scan;
  const duPrix = (v) => (part(v) ? `, soit ${pourcent(Math.round((v / prix.v) * 1000) / 10)} du prix lu` : '');
  const refPrix = (v) => (part(v) ? prix.refs : []);

  // 1. Rétractation
  {
    const m = /retractation|se retracter|l\.? ?271-1\b/, xs = cherche(m, /\.{4,}/);
    const ecarte = /(renonc\w*[^.]{0,30}(droit|faculte|delai)[^.]{0,20}retract|(ne (dispose|beneficie)|n'(a|aura|est))[^.]{0,40}(pas|aucun|plus)[^.]{0,60}retract|retract[^.]{0,60}(ne s'applique pas|n'est pas applicable|pas applicable|exclu))/;
    const renonce = xs.filter((x) => ecarte.test(x.n) && !SI.test(x.c) && !/(passe|apres|a l'expiration|a defaut|sans avoir)[^.]{0,40}delai|n'a pas (exerce|use)/.test(x.n));
    const jours = valeurs(xs.flatMap((x) => durees(x.n).filter((k) => k.unite === 'jour' && /delai|retract/.test(x.n.slice(Math.max(0, k.i - 90), k.i + 90)) && !/restitu|rembours|rendu/.test(x.n.slice(Math.max(0, k.i - 80), k.i + 40))).map((k) => ({ v: k.v, x, i: k.i }))));
    const o = { verif: ['Le nombre de jours écrit, et son point de départ', 'La façon de se rétracter (lettre recommandée, autre moyen)'], notaire: ['La date de notification du contrat et la date de fin du délai'] };
    if (!xs.length) rien('retractation', { notaire: o.notaire });
    else if (renonce.length) poser('retractation', 'alerte', renonce, m, { ...o, lu: dit('Une phrase écarte ce droit.', ref(renonce[0], ecarte)), sens: [dit('Le document écrit que l’acquéreur n’a pas, ou n’a plus, ce droit.', ref(renonce[0], ecarte)), 'En règle générale, l’acquéreur non professionnel d’un logement a dix jours pour se rétracter.'], arrive: 'Le document pourrait vous être opposé si vous changez d’avis.', notaire: ['Pourquoi ce droit est écarté ici', ...o.notaire] });
    else if (jours.length === 1 && jours[0].v !== 10) poser('retractation', 'vigilance', xs, m, { ...o, lu: dit(`Délai lu : ${jours[0].v} jours.`, jours), sens: [dit(`Le document écrit ${jours[0].v} jours.`, jours), 'En règle générale, l’acquéreur non professionnel d’un logement a dix jours, à partir du lendemain de la première présentation de la lettre qui notifie l’acte.'], arrive: 'Un délai différent de la règle générale est à expliquer.' });
    else poser('retractation', 'lu', xs, m, { ...o, lu: jours.length === 1 ? dit('Délai lu : 10 jours.', jours) : jours.length ? dit(`Plusieurs délais lus : ${jours.map((k) => k.v).join(', ')} jours.`, jours) : dit('Durée du délai non lue.', ref(xs[0], m)), sens: [] });
  }

  // 2. Argent versé
  {
    const m = /depot de garantie|indemnite d'immobilisation|sequestre|\bacompte\b|somme versee (a|lors de) la (signature|presente)/, xs = cherche(m);
    const avec = xs.find((x) => montants(x.n).length || taux(x.n).length);
    const nie = xs.filter((x) => /(aucune?|pas de|sans|ni) (somme|depot de garantie|indemnite d'immobilisation|acompte|versement|sequestre)[^.]{0,80}|(depot de garantie|indemnite d'immobilisation|acompte)[^.]{0,30}(neant|sans objet|n'est (verse|prevu|du)|ne (sera|seront) (pas |point )?(verse|du))/.test(x.n) && !/(aucun|sans)[^.]{0,20}(interet|retenue|indemnite (de|ni))/.test(x.n));
    const o = { verif: ['Le montant, la date de versement et la personne qui garde la somme', 'Les cas où elle est rendue'], notaire: ['La liste des cas où cette somme est rendue, et sous quel délai'] };
    if (!xs.length) rien('argent', { notaire: ['S’il y a une somme à verser, à qui et quand'] });
    else if (nie.length && !avec) poser('argent', 'lu', nie, m, { ...o, lu: dit('Une phrase dit qu’aucune somme n’est versée.', ref(nie[0])), sens: [] });
    else if (nie.length) poser('argent', 'incertain', [...nie, avec], m, { ...o, lu: dit('Des phrases se contredisent.', ref(nie[0]), ref(avec)), sens: [dit('Une phrase écarte un versement, une autre donne une somme : lisez les deux.', ref(nie[0]), ref(avec))] });
    else {
      const dansArt = avec ? P.filter((y, k) => (avec.art ? y.art === avec.art : Math.abs(k - P.indexOf(avec)) < 2)) : xs, zone = distincts([...xs, ...dansArt]);
      const VENDEUR = /(entre les mains|remis\w*|remet\w*|verse\w*|paye\w*|encaisse\w*)[^.]{0,40}(du vendeur|au vendeur|par le vendeur|du promettant|au promettant)/;
      const direct = zone.filter((x) => VENDEUR.test(x.n) && /(verse|remis|encaisse|paye|mains)/.test(x.n) && !/\bprix\b|en cas|acquis|notaire|solde|si (la|l'|le)/.test(x.n));
      const AGENCE = /(entre les mains|sequestre|remis\w*|verse\w*)[^.]{0,60}(agen(ce|t)|mandataire|negociateur)/, agence = zone.filter((x) => AGENCE.test(x.n));
      const NOTAIRE = /(entre les mains|comptabilite|sequestre|remis\w*|verse\w*|compte)[^.]{0,80}(notaire|office notarial|etude)/, notaire = zone.filter((x) => NOTAIRE.test(x.n));
      const sommes = valeurs(xs.flatMap((x) => { const a = apres(x, m, 200) ?? avant(x, m); return a && !(prix.v && a.v >= prix.v) ? [{ ...a, x }] : []; }));
      const s = sommes.length === 1 ? sommes[0].v : null, p10 = taux(avec?.n ?? '');
      const lu = s ? dit(`Somme lue : ${euros(s)}${duPrix(s)}.`, sommes, refPrix(s)) : sommes.length ? dit(`Plusieurs sommes lues : ${sommes.map((k) => euros(k.v)).join(', ')}.`, sommes) : p10.length === 1 ? dit(`Part lue : ${pourcent(p10[0].v)}. Montant non lu.`, { x: avec, i: p10[0].i }) : dit('Montant non lu.', ref(avec ?? xs[0], m));
      const garde = direct.length ? dit('Une phrase fait verser une somme au vendeur.', ref(direct[0], VENDEUR)) : notaire.length ? dit('Une phrase parle du notaire pour garder la somme.', ref(notaire[0], NOTAIRE)) : agence.length ? dit('Une phrase parle de l’agence ou du mandataire pour garder la somme.', ref(agence[0], AGENCE)) : 'Qui garde la somme : pas trouvé dans le document, à demander au notaire.';
      poser('argent', direct.length ? 'alerte' : 'vigilance', distincts([...direct, ...(avec ? [avec] : [xs[0]]), ...notaire, ...agence]), m, { ...o, lu, somme: s, refsSomme: s ? sommes : [],
        sens: [lu, garde, direct.length ? 'En règle générale, aucune somme n’est reçue de l’acquéreur avant la fin du délai de rétractation, sauf exceptions, par exemple un professionnel qui a une garantie financière.' : 'En règle générale, la somme est rendue si une condition suspensive ne se réalise pas, et peut rester au vendeur si l’acquéreur renonce hors des cas prévus.'],
        arrive: dit(`Hors des cas prévus au contrat, ${s ? `ces ${euros(s)} peuvent` : 'la somme versée peut'} ne pas être rendu${s ? 's' : 'e'}.`, sommes.length === 1 ? sommes : []) });
    }
  }
  const somme = T.argent.somme ?? null, refsSomme = T.argent.refsSomme ?? [];

  // 3. Prêt
  {
    const m = /condition\w* suspensive[^.]{0,160}\bprets?\b|\bobtention[^.]{0,50}\bprets?\b|\boffres? de prets?\b|313-4[01]\b|\bprets? (bancaires?|immobiliers?|sollicites?)\b/;
    const refuse = /(ne (pas |point )?(recourir|avoir recours|solliciter|contracter)|sans (avoir )?(recours|recourir|l'aide|le concours)|n'(entend|envisage) (pas |point )?(de )?(recourir|solliciter)|ne (recourt|recourra|sollicitera?|contractera?) (pas|point|a aucun|aucun))[^.]{0,50}\bprets?\b|deniers personnels[^.]{0,40}sans[^.]{0,30}\bpret|(aucune|pas de|sans) condition suspensive[^.]{0,60}\bpret/;
    const sans = P.filter((x) => refuse.test(x.n) && !SI.test(x.c) && !/ne (declare|renonce) pas|n'a pas (declare|renonce)|et au moyen d'un/.test(x.n));
    const xs = cherche(m).filter((x) => !sans.includes(x));
    const arts = new Set(xs.filter((x) => x.art && /condition\w* suspensive|obtention/.test(x.n)).map((x) => x.art));
    const zone = distincts([...xs, ...P.filter((x) => arts.has(x.art) && /\bprets?\b|taux|duree|emprunt|banque|etablissement|montant|mensualite/.test(x.n))]);
    const lus = (motif, f) => valeurs(zone.flatMap((x) => [...x.n.matchAll(new RegExp(motif, 'g'))].flatMap((k) => { const d = k.index + k[0].length; return f(x.n.slice(d, d + 70)).map((y) => ({ v: y.v, x, i: d + y.i })); })));
    const sommes = valeurs(zone.flatMap((x) => { const a = apres(x, /montant[^.€]{0,60}?\bprets?\b|\bprets?\b[^.€]{0,60}?(montant|somme|d'un (maximum|total)|a hauteur)|montant (maximum|maximal|global|total|emprunte|a emprunter)/, 110); return a && a.v >= 1000 ? [{ ...a, x }] : []; }));
    const t = lus('\\btaux\\b(?! d.endettement)', (s) => taux(s).slice(0, 1));
    const ans = lus('duree', (s) => [...s.matchAll(/(\d{1,2})\s*(?:\(\d+\)\s*)?ans|(vingt(?:[ -]cinq)?|quinze|trente|dix)\s*(?:\((\d+)\)\s*)?ans/g)].slice(0, 1).map((k) => ({ v: Number(k[1] ?? k[3] ?? ({ dix: 10, quinze: 15, vingt: 20, 'vingt cinq': 25, trente: 30 })[k[2].replace('-', ' ')]), i: k.index })));
    const limite = valeurs(zone.flatMap((x) => { const k = /au plus tard|avant le|jusqu'au|expirant le|date limite|\ble delai/.exec(x.n); return k ? dates(x.n).filter((y) => y.i >= k.index && y.i - k.index < 60).slice(0, 1).map((y) => ({ v: y.d.getTime(), x, i: y.i })) : []; }));
    const courts = zone.flatMap((x) => durees(x.n).filter((k) => /delai|dans les|duree de (validite|la condition)/.test(x.n.slice(Math.max(0, k.i - 60), k.i)) && /pret|obtention|offre|condition/.test(x.n) && !/depot|dossier|demande|justif|notifi|mise en demeure|huit|restitu|rembours/.test(x.n.slice(Math.max(0, k.i - 90), k.i + 60))).map((k) => ({ ...k, x })));
    const bref = courts.find((k) => k.unite === 'jour' && k.v > 0 && k.v < 28);
    const BANQUES = /(au moins|aupres de|minimum de?)\s*(deux|trois|quatre|cinq|[2-9])\s*(\(\d\)\s*)?(banques|etablissements|organismes)|refus (ecrits? )?de chacun/, banques = zone.find((x) => BANQUES.test(x.n));
    const o = { verif: ['Le montant, le taux, la durée et la date limite du prêt', 'Les démarches demandées à l’acquéreur et leurs délais'], notaire: ['Quels justificatifs envoyer si le prêt est refusé, à qui et avant quelle date'] };
    const regle = 'En règle générale, si le prix est payé avec un prêt, la vente dépend de son obtention pendant un mois au moins ; si la condition ne se réalise pas, l’argent versé d’avance est remboursé.';
    const perte = somme ? `les ${euros(somme)} versés` : 'l’argent versé';
    const uns = [sommes, t, ans, limite].filter((l) => l.length === 1).flat();
    const ecrits = [sommes.length === 1 && `montant ${euros(sommes[0].v)}`, t.length === 1 && `taux ${pourcent(t[0].v)}`, ans.length === 1 && `durée ${ans[0].v} ans`, limite.length === 1 && `date limite ${jour(new Date(limite[0].v))}`].filter(Boolean);
    T.limitePret = limite.length === 1 ? { d: new Date(limite[0].v), ref: limite[0] } : null;
    const perdre = (d, ...refs) => dit(d, refs, refsSomme);
    if (!xs.length && !sans.length) rien('pret', q.pret === 'oui' ? { niveau: 'vigilance', sens: ['Vous dites emprunter. Aucune phrase sur le prêt n’a été reconnue.', regle], arrive: 'Sans condition liée au prêt, un refus de la banque peut ne pas suffire pour renoncer.', ...o, notaire: ['Où le contrat parle de votre prêt'] } : { notaire: ['Où le contrat parle du prêt, si vous empruntez'] });
    else if (xs.length && sans.length) poser('pret', q.pret === 'oui' ? 'alerte' : 'incertain', [...sans, ...xs], m, { ...o, lu: dit('Des phrases parlent d’un prêt, une autre d’un achat sans prêt.', ref(sans[0], refuse), ref(xs[0], m)), sens: [dit('Le document parle d’un prêt et d’un achat sans prêt : lisez les deux passages.', ref(sans[0], refuse), ref(xs[0], m)), ...(q.pret === 'oui' ? ['Vous dites emprunter.', regle] : [])], arrive: 'Selon la phrase qui s’applique, un refus de prêt permet ou non de renoncer.', notaire: ['Laquelle de ces phrases s’applique', ...o.notaire] });
    else if (sans.length) poser('pret', q.pret === 'oui' ? 'alerte' : q.pret === 'non' ? 'lu' : 'vigilance', sans, refuse, { ...o, lu: dit('Une phrase dit que l’achat se fait sans prêt.', ref(sans[0], refuse)), sens: [dit('Le document écrit que l’acquéreur n’emprunte pas.', ref(sans[0], refuse)), ...(q.pret === 'oui' ? ['Vous dites emprunter.'] : []), 'En règle générale, l’acquéreur qui l’écrit de sa main et emprunte quand même ne peut plus invoquer cette protection.'], arrive: perdre(`Si vous empruntez et que la banque refuse, vous pourriez perdre ${perte}.`), notaire: ['Ce que cette phrase change si vous empruntez'] });
    else {
      const al = [], vi = [];
      if (q.pret === 'oui' && q.montant && sommes.length === 1 && sommes[0].v < q.montant) al.push(dit(`Le document écrit un prêt de ${euros(sommes[0].v)} ; vous dites avoir besoin de ${euros(q.montant)}.`, sommes));
      if (q.pret === 'oui' && q.taux && t.length === 1 && Math.abs(t[0].v - q.taux) > 0.2) vi.push(dit(`Le document écrit un taux de ${pourcent(t[0].v)} ; vous annoncez ${pourcent(q.taux)}.`, t));
      if (bref) al.push(dit(`Un délai de ${bref.v} jours est écrit. En règle générale, la condition de prêt dure au moins un mois.`, bref));
      if (banques) vi.push(dit('Le document demande des démarches auprès de plusieurs banques.', ref(banques, BANQUES)));
      if (T.limitePret && T.limitePret.d < maintenant) vi.push(dit(`La date limite lue, ${jour(T.limitePret.d)}, est passée.`, limite));
      if (q.pret === 'non') vi.push(dit('Vous dites ne pas emprunter, le document parle d’un prêt.', ref(xs[0], m)));
      const lu = ecrits.length ? dit(`Lu : ${ecrits.join(', ')}.`, uns) : dit('Montant, taux et date non lus de façon sûre.', ref(xs[0], m));
      poser('pret', al.length ? 'alerte' : vi.length ? 'vigilance' : 'lu', xs, m,
        { ...o, lu, sens: [...al, ...vi, lu, regle], arrive: t.length === 1 ? perdre(`Si vous refusez un prêt conforme à ce qui est écrit (${pourcent(t[0].v)} ou moins), vous pourriez perdre ${perte}.`, t) : perdre(`Si les démarches écrites ne sont pas faites à temps, vous pourriez perdre ${perte}.`), notaire: [...(vi.some((x) => /taux/.test(x.d)) ? ['Ce qui se passe si une banque propose un taux différent de celui qui est écrit'] : []), ...o.notaire] });
    }
    T.pret.repondre = !q.pret;
  }

  // 4. Vente du logement actuel
  {
    const m = /vente prealable|condition\w* suspensive[^.]{0,80}(vente|cession)[^.]{0,60}(appartenant|acquereur|beneficiaire|son (bien|logement)|leur (bien|logement)|sa (maison|residence))|vente (du|de son|de leur|d'un) (bien|logement|appartement|immeuble|maison)[^.]{0,60}(appartenant (a l'acquereur|au beneficiaire|aux acquereurs)|de l'acquereur|du beneficiaire)/, xs = cherche(m);
    const nie = xs.filter((x) => /(n'est|ne sont|ne sera|n'entend|ne)[^.]{0,30}(pas|point|aucune?)[^.]{0,60}(condition|subordonne|soumis|soumettre)|(aucune|sans|pas de) condition suspensive/.test(x.n));
    const o = { verif: ['La date limite et le prix prévus pour la vente de votre logement'], notaire: ['Si une condition liée à la vente de votre logement figure au contrat, et ses délais'] };
    if (!xs.length) rien('vente', q.vendre === 'oui' ? { niveau: 'vigilance', sens: ['Vous dites avoir un logement à vendre. Aucune phrase qui en parle n’a été reconnue.'], arrive: 'Si votre logement ne se vend pas à temps, cet achat peut rester dû.', ...o } : { notaire: q.vendre === 'non' ? [] : o.notaire });
    else if (nie.length && nie.length === xs.length) poser('vente', q.vendre === 'oui' ? 'alerte' : 'lu', nie, m, { ...o, lu: dit('Une phrase écarte cette condition.', ref(nie[0], m)), sens: [dit('Le document écrit que l’achat ne dépend pas de la vente de votre logement.', ref(nie[0], m)), ...(q.vendre === 'oui' ? ['Vous dites avoir un logement à vendre.'] : [])], arrive: 'Si votre logement ne se vend pas à temps, cet achat peut rester dû.' });
    else if (nie.length) {
      const deux = [ref(nie[0], m), ref(xs.find((x) => !nie.includes(x)), m)];
      poser('vente', 'incertain', xs, m, { ...o, lu: dit('Des phrases se contredisent.', deux), sens: [dit('Une phrase pose cette condition, une autre l’écarte : lisez les deux.', deux)] });
    }
    else poser('vente', 'lu', xs, m, { ...o, lu: dit('Une phrase parle de la vente d’un logement.', ref(xs[0], m)), sens: [] });
    T.vente.repondre = !q.vendre;
  }

  // 5. Clause pénale
  {
    const m = /clause penale|stipulation de penalite|indemnite forfaitaire|a titre de (clause penale|penalite|dommages)|dommages[ -](et )?interets forfaitaires/, xs = cherche(m);
    const nie = xs.filter((x) => /(aucune|sans|pas de|ni) (clause penale|stipulation de penalite)/.test(x.n));
    const arts = new Set(xs.map((x) => x.art).filter(Boolean)), zone = distincts([...xs, ...P.filter((x) => arts.has(x.art))]);
    const sommes = valeurs(zone.flatMap((x) => montants(x.n).map((a) => ({ ...a, x }))).filter(({ v }) => v >= 500 && v !== prix.v)), parts = valeurs(zone.flatMap((x) => taux(x.n).map((a) => ({ ...a, x }))));
    const lu = sommes.length === 1 ? dit(`Somme lue : ${euros(sommes[0].v)}${duPrix(sommes[0].v)}.`, sommes, refPrix(sommes[0].v)) : !sommes.length && parts.length === 1 ? dit(`Part lue : ${pourcent(parts[0].v)}.`, parts) : sommes.length ? dit(`Plusieurs sommes lues : ${sommes.slice(0, 4).map((k) => euros(k.v)).join(', ')}.`, sommes.slice(0, 4)) : dit('Montant non lu.', ref(xs[0], m));
    const FORCE = /execution forcee|contraindre[^.]{0,40}(justice|execution)|voie judiciaire/, force = P.find((x) => FORCE.test(x.n));
    const o = { verif: ['Le montant, et s’il vise l’acheteur, le vendeur ou les deux'], notaire: ['Si cette somme s’ajoute à l’argent déjà versé'] };
    if (!xs.length) rien('penale', { notaire: ['Ce que doit celui qui ne va pas au bout de la vente'] });
    else if (nie.length === xs.length) poser('penale', 'lu', nie, m, { ...o, lu: dit('Une phrase écarte la clause pénale.', ref(nie[0], m)), sens: [] });
    else poser('penale', 'vigilance', xs, m, { ...o, lu, sens: [dit('Le document prévoit une somme si l’un de vous ne va pas au bout de la vente.', ref(xs.find((x) => !nie.includes(x)), m)), lu, ...(force ? [dit('Une phrase parle aussi d’obliger l’autre à signer en justice.', ref(force, FORCE))] : []), 'En règle générale, un juge peut réduire ou augmenter une pénalité manifestement excessive ou dérisoire.'], arrive: 'Une somme peut vous être demandée si vous renoncez hors des cas prévus.' });
  }

  // 6. Vices cachés
  {
    const m = /\bvices? (caches?|apparents? (ou|et) caches?)|dans (l'|son )etat (actuel|ou (il|elle|ils|le bien|l'immeuble))|sans (aucun )?recours|garantie des vices|\bvices?\b[^.]{0,40}(sol|construction)/, xs = cherche(m);
    const EXCLUT = /sans (aucun |pouvoir [^.]{0,30})?(recours|garantie)|(aucun|sans) recours|n(e|')\s?(sera|seront|est|aura|pourra)[^.]{0,40}(pas tenu|tenu[^.]{0,20}(a |d')aucune|aucune? (garantie|recours|reclamation|indemnite))|exoner|exclu(t|sion|e)\b|renonc[^.]{0,60}(recours|garantie|agir|action)/;
    const exclut = xs.filter((x) => EXCLUT.test(x.n) && !/(n'est|ne sera|sera) (pas|point) (exonere|exclu)|ne (renonce|s'exonere) pas|sans (aucune )?exclusion|ne (pourra|peut) (pas )?s'exonerer/.test(x.n));
    const LARGE = /pour quelque (cause|raison|motif)|quelle qu'en soit|de quelque nature|de toute nature|pour quelle que cause/, large = exclut.find((x) => LARGE.test(x.n));
    const PRO = /(vendeur|promettant)[^.]{0,60}(professionnel de l'immobilier|marchand de biens|promoteur|profession(nel)? de la construction)/, pro = P.find((x) => PRO.test(x.n) && !/n'(est|a)|ne |pas |aucun|non[ -]professionnel|sauf|si /.test(x.n));
    const o = { verif: ['Les mots exacts de la garantie et ses exceptions', 'Ce que le vendeur déclare sur les défauts, sinistres et travaux connus'], notaire: ['Ce que le vendeur déclare savoir des défauts, sinistres et travaux'] };
    if (!xs.length) rien('vices', { notaire: ['Ce que le contrat prévoit pour un défaut caché'] });
    else if (exclut.length) poser('vices', large ? 'alerte' : 'vigilance', distincts([...(large ? [large] : []), ...exclut, ...(pro ? [pro] : [])]), m, { ...o, lu: dit('Une phrase limite la garantie des défauts.', ref(large ?? exclut[0], EXCLUT)), sens: [dit('Le document limite ou écarte la garantie du vendeur pour des défauts.', ref(large ?? exclut[0], EXCLUT)), ...(large ? [dit('Les mots employés sont très larges.', ref(large, LARGE))] : []), ...(pro ? [dit('Une phrase parle d’un vendeur professionnel : la règle peut être différente.', ref(pro, PRO))] : []), 'En règle générale, le vendeur répond des défauts cachés, sauf si le contrat l’écarte et qu’il ne les connaissait pas.'], arrive: 'Un défaut découvert après l’achat peut rester à votre charge.' });
    else poser('vices', 'lu', xs, m, { ...o, lu: dit('Des phrases parlent de l’état du bien ou des défauts.', ref(xs[0], m)), sens: [] });
  }

  // 7. Occupation
  {
    const m = /libre de (toute )?(occupation|location)|\b(bail|baux)\b|locataires?\b|\bloue(e|s|es)?\b|\boccupe(e|s|es)? par\b|entree en jouissance|\bjouissance\b(?! (du|des|privati))|situation locative/;
    const xs = cherche(m, /\b(bail|baux) (rural|ruraux|commercia|a construction|emphyt)|preneur[^.]{0,20}preemption/);
    const LOUE = /(est|sont|actuellement|bien|sera|demeure\w*) (vendus? )?(loue|occupe)(e|s|es)?( actuellement)?( par| a | en vertu| suivant| selon| aux termes|\b[^.]{0,20}bail)|locataire (en place|actuel)|bail (en cours|consenti|d'habitation (consenti|en date|du|signe))|vendu(e|s)? (loue|occupe)/;
    const loue = xs.filter((x) => LOUE.test(x.n) && !/(n'est|ne sont|n'a|jamais|aucun|ni )[^.]{0,30}(loue|bail|locataire|occupe)|qu'il occupe|occupe(e|s)? par le (vendeur|promettant)|occupe(e|s)? par lui/.test(x.n) && !SI.test(x.c));
    const libre = xs.filter((x) => /(libre de (toute )?(occupation|location))/.test(x.n) && !/(n'est|ne sera|ne sont|pas|non)\s+(pas |actuellement )*libre/.test(x.n) && !SI.test(x.c));
    const PAS_LIBRE = /(n'est|ne sera|ne sont)[^.]{0,12}(pas|point) [^.]{0,12}libre/, pasLibre = xs.filter((x) => PAS_LIBRE.test(x.n)), LIBRE = /libre de (toute )?(occupation|location)/;
    const entree = xs.map((x) => ({ x, d: /jouissance|prise de possession|remise des cles/.test(x.n) ? dates(x.n).find((y) => y.i >= x.n.search(/jouissance|possession|cles/)) : null })).find((y) => y.d);
    T.entree = entree ? { d: entree.d.d, ref: { x: entree.x, i: entree.d.i } } : null;
    const o = { verif: ['La date d’entrée dans les lieux', 'La fin du bail ou de l’occupation, s’il y en a'], notaire: ['Le bail et sa date de fin, si le logement est loué', 'Ce qui est prévu si le logement n’est pas libéré à la date écrite'] };
    const habite = q.habiter === 'oui' ? ['Vous dites vouloir habiter ce logement.'] : [];
    const dits = distincts([...loue, ...pasLibre]), refDit = dits[0] && ref(dits[0], loue.includes(dits[0]) ? LOUE : PAS_LIBRE), refLibre = libre[0] && ref(libre[0], LIBRE);
    if (!xs.length) rien('occupation', { notaire: ['Si le logement est libre, et la date d’entrée dans les lieux'] });
    else if (dits.length && libre.length) poser('occupation', 'incertain', [...dits, ...libre], m, { ...o, lu: dit('Des phrases disent loué ou occupé, une autre libre.', refDit, refLibre), sens: [dit('Le document parle d’un logement loué ou occupé, et d’un logement libre : lisez les dates des deux phrases.', refDit, refLibre), ...habite], arrive: 'Le logement peut ne pas être libre à la date que vous attendez.' });
    else if (dits.length) poser('occupation', q.habiter === 'oui' ? 'alerte' : 'vigilance', dits, m, { ...o, lu: dit('Une phrase dit le logement loué ou occupé.', refDit), sens: [dit('Le document écrit que le logement est loué ou occupé.', refDit), ...habite, 'En règle générale, le bail d’habitation continue aux mêmes conditions avec le nouveau propriétaire.'], arrive: 'Vous pourriez ne pas pouvoir emménager à la date attendue.' });
    else poser('occupation', 'lu', distincts([...libre, ...(entree ? [entree.x] : []), ...xs]), m, { ...o, lu: libre.length ? dit('Une phrase dit le logement libre.', refLibre) : entree ? dit(`Date d’entrée lue : ${jour(entree.d.d)}.`, T.entree.ref) : dit('Des phrases parlent d’occupation ou de jouissance.', ref(xs[0], m)), sens: [] });
    T.occupation.repondre = !q.habiter;
  }

  // 8. Propriétaires
  {
    const m = /indivis(ion|aires?)\b|dependant de la succession|succession (de|non reglee|en cours)|heritiers?\b|usufruit|nue?s?[ -]propriet|porte[ -]fort|(interviendra|ratifiera)\b|instance de divorce|divorce en cours|\bmineure?s?\b|tutelle|curatelle|habilitation familiale|sauvegarde de justice|liquidation judiciaire|redressement judiciaire|procuration/;
    const bruit = /acquereur[^.]{0,60}(indivis|mineur|tutelle|curatelle)|acquereurs?[^.]{0,40}en indivision|tout clerc|(aucune?|n'est|ne sont|ne fait|ne font|n'a|n'ont|pas|ni|non)\b[^.]{0,80}(tutelle|curatelle|mineur|sauvegarde|liquidation|redressement|procuration|habilitation|indivis|usufruit|divorce)|heritiers? (et|ou) (ayants|representants)|deces (de|du|d'un)[^.]{0,60}heritiers|toute succession|declaration de succession/;
    const tous = cherche(m), xs = tous.filter((x) => !bruit.test(x.n) && !SI.test(x.c));
    const FORT = /porte[ -]fort|(interviendra|ratifiera)\b/, fort = xs.filter((x) => FORT.test(x.n) && !/notaire (interviendra|ratifiera)|l'acte (interviendra)|(vente|signature|reiteration|paiement|prise)[^.]{0,30}interviendra/.test(x.n));
    const autres = xs.filter((x) => !fort.includes(x) && !/(interviendra|ratifiera)\b/.test(x.n));
    const indivis = autres.find((x) => /indivis/.test(x.n));
    const o = { verif: ['Le nom de chaque vendeur et qui signe'], notaire: ['Si tous ceux qui doivent vendre ont signé ou donné leur accord écrit'] };
    if (fort.length) poser('proprietaires', 'alerte', fort, m, { ...o, lu: dit('Une personne doit encore donner son accord.', ref(fort[0], FORT)), sens: [dit('Le document écrit qu’une personne signera ou confirmera plus tard.', ref(fort[0], FORT))], arrive: 'Si elle refuse, la vente peut ne pas se faire.', notaire: ['Qui doit encore donner son accord, et avant quelle date'] });
    else if (autres.length) poser('proprietaires', 'vigilance', autres, m, { ...o, lu: dit('Une phrase décrit une situation particulière (indivision, succession, usufruit, protection…).', ref(autres[0], m)), sens: [dit('Le document parle d’une situation particulière : lisez si elle concerne les vendeurs d’aujourd’hui ou l’histoire du bien.', autres.map((x) => ref(x, m))), ...(indivis ? [dit('En règle générale, vendre un bien en indivision demande l’accord de tous, sauf exceptions.', ref(indivis, /indivis/))] : [])], arrive: 'L’accord d’une autre personne ou d’un juge peut être nécessaire.' });
    else if (tous.length) poser('proprietaires', 'lu', tous, m, { ...o, lu: dit('Des phrases en parlent, sans situation particulière reconnue.', ref(tous[0], m)), sens: [] });
    else rien('proprietaires', { notaire: ['Qui est propriétaire et qui doit signer'] });
  }

  // 9. Servitudes
  {
    const m = /\bservitudes?\b|droit de passage|droit de vue|tour d'echelle|fonds (servant|dominant)|cour commune|au profit (de la parcelle|du fonds)/, xs = cherche(m);
    const formule = /souffrir|supportera|profitera|qui peuvent ou pourront|apparentes (ou|et) occultes|actives (et|ou|comme) passives/;
    const nie = xs.filter((x) => /(n'a (ni )?(cree|laisse|consenti)|n'ont (ni )?(cree|laisse|consenti)|(aucune|pas de|sans|ni) (autres? )?servitude|n'existe (pas|aucune)|n'est (grevee?|connue?)|ne connai\w+ (pas|aucune))/.test(x.n));
    const sauf = nie.filter((x) => /a l'exception|sauf|hormis|autres? servitudes? que|autre que|excepte|a ce jour[^.]*que celle/.test(x.n));
    const REEL = /droit de (passage|vue)|servitudes? (de|d')|tour d'echelle|fonds servant|cour commune|au profit (de la parcelle|du fonds)|greve/;
    const reelles = xs.filter((x) => (!nie.includes(x) || sauf.includes(x)) && (REEL.test(x.n) || sauf.includes(x)) && !SI.test(x.c) && !(formule.test(x.n) && !/droit de passage|servitude (de|d')/.test(x.n)) && (/droit de (passage|vue)/.test(x.n) || !/servitudes? (d'urbanisme|d'utilite publique)/.test(x.n)));
    const o = { verif: ['Le terrain concerné et ce que l’autre a le droit d’y faire'], notaire: ['L’acte qui crée chaque servitude et un plan'] };
    if (!xs.length) rien('servitudes', { notaire: ['Si un voisin, un réseau ou la commune a un droit sur le terrain'] });
    else if (reelles.length) poser('servitudes', 'vigilance', reelles, m, { ...o, lu: dit('Une phrase décrit un droit sur le terrain.', ref(reelles[0], REEL)), sens: [dit('Le document parle d’un droit précis : lisez qui en profite, ce terrain ou celui d’un autre.', reelles.map((x) => ref(x, REEL))), 'En règle générale, une servitude est attachée au terrain, pas à son propriétaire.'], arrive: 'Un passage, un réseau ou une vue peut limiter ce que vous ferez du terrain.' });
    else poser('servitudes', 'lu', distincts([...nie, ...xs]), m, { ...o, lu: nie.length ? dit('Une phrase dit que le vendeur n’en a pas créé, ou n’en connaît pas.', ref(nie[0], m)) : dit('Des phrases générales en parlent.', ref(xs[0], m)), sens: [], notaire: ['Si l’acte d’achat du vendeur en cite une'] });
  }

  // 10. Travaux
  {
    const m = /permis de construire|declaration (prealable|de travaux)|achevement (et la conformite|des travaux)|certificat de (conformite|non[ -](contestation|opposition))|\bdaact\b|extension|veranda|sans autorisation|autorisation d'urbanisme|amenagement des combles|travaux (realises|effectues|executes)/;
    const xs = cherche(m, /condition\w* suspensive[^.]{0,80}(permis|autorisation)|permis de construire (a deposer|que l'acquereur)/);
    const SANS = /sans (autorisation|permis|declaration|l'autorisation|avoir (obtenu|depose))|(fait|fera) son affaire[^.]{0,40}regularis|n'(a|ont)[^.]{0,20}(pas )?(fait l'objet|ete precedee?s?)[^.]{0,20}(d'aucune|d'une|aucune)[^.]{0,20}(autorisation|declaration|permis)|non (declare|autorise)|(aucune|pas d'|pas de) (autorisation|permis|declaration)[^.]{0,60}(obtenu|depos|demand|delivr)/;
    const al = xs.filter((x) => SANS.test(x.n)
      && !/(aucun|pas de|n'a (pas |jamais )?(realise|effectue|execute|fait)|n'ont (pas |jamais )?(realise|effectue|fait))[^.]{0,50}(travaux|construction|ouvrage|modification)|ne necessit|acquereur (ne pourra|s'interdit)/.test(x.n) && !SI.test(x.c));
    const NON_ATTESTE = /((pas|aucun|non|absence|sans|ni)\b[^.]{0,50}(conformite|achevement|daact)|(conformite|achevement|daact)[^.]{0,50}(pas|non|n'a|aucun)\b[^.]{0,30}(ete|delivr|obtenu|depos|produit|retrouv)?)/;
    const vi = xs.filter((x) => !al.includes(x) && NON_ATTESTE.test(x.n) && !/non[ -](contestation|opposition)[^.]{0,40}(a ete|delivre|obtenu|annexe)|n'a (pas )?(conteste|ete contestee)/.test(x.n) && !SI.test(x.c));
    const o = { verif: ['Les travaux concernés et leur date'], notaire: ['Les autorisations, leur date, et l’attestation de non-contestation de la conformité'] };
    const regle = 'En règle générale, les délais pour agir se comptent en années après la fin des travaux, et la mairie peut plus tard refuser une autorisation sur un bâtiment irrégulier.';
    if (!xs.length) rien('travaux', { notaire: ['Quels travaux ont été faits, et avec quelles autorisations'] });
    else if (al.length) poser('travaux', 'alerte', al, m, { ...o, lu: dit('Une phrase parle de travaux sans autorisation ou à régulariser.', ref(al[0], SANS)), sens: [dit('Le document parle de travaux sans autorisation, ou d’une régularisation à faire.', al.map((x) => ref(x, SANS))), ...(al.some((x) => /son affaire/.test(x.n)) ? [dit('Une phrase en laisse la charge à l’une des parties : lisez laquelle.', ref(al.find((x) => /son affaire/.test(x.n)), /son affaire/))] : []), regle], arrive: 'Une régularisation ou une remise en état peut être demandée.' });
    else if (vi.length) poser('travaux', 'vigilance', vi, m, { ...o, lu: dit('Une phrase dit la conformité non attestée.', ref(vi[0], NON_ATTESTE)), sens: [dit('Le document écrit que la conformité ou l’achèvement de travaux n’est pas attesté.', vi.map((x) => ref(x, NON_ATTESTE))), 'En règle générale, la mairie a trois mois (cinq dans certains secteurs) après la déclaration d’achèvement pour contester les travaux.'], arrive: 'La situation des travaux peut être discutée plus tard.' });
    else poser('travaux', 'lu', xs, m, { ...o, lu: dit('Des phrases parlent de travaux ou d’autorisations.', ref(xs[0], m)), sens: [] });
  }

  // 11. Dommages-ouvrage
  {
    const m = /dommages?[ -]ouvrages?|garantie decennale|assurance decennale|responsabilite decennale|moins de dix ans|depuis moins de 10 ans/, xs = cherche(m);
    const SANS = /(dommages?[ -]ouvrages?|assurance|police)[^.]{0,60}(n'a (pas |jamais )?ete|n'ont|pas ete|non) (souscrit|contract|produit)|(n'a (pas |jamais )?|n'ont (pas )?|sans (avoir )?|aucune? |defaut d'|absence d')[^.]{0,30}(souscri|contract|assurance|police)/;
    const sans = xs.filter((x) => SANS.test(x.n) && /dommages?[ -]ouvrages?|assurance/.test(x.n) && !SI.test(x.c));
    const hors = xs.filter((x) => /(aucun|n'a (pas |jamais )?(realise|effectue|fait)|pas (realise|effectue))[^.]{0,60}(travaux|construction)[^.]{0,60}(dix|10) ans|(plus de|acheve\w*[^.]{0,20}depuis plus de) (dix|10) ans/.test(x.n));
    const o = { verif: ['La date de fin des travaux'], notaire: ['L’attestation d’assurance dommages-ouvrage et celles des entreprises, s’il y a eu des travaux depuis moins de dix ans'] };
    if (!xs.length) rien('ouvrage', { notaire: o.notaire });
    else if (sans.filter((x) => !hors.includes(x)).length) poser('ouvrage', 'alerte', sans.filter((x) => !hors.includes(x)), m, { ...o, lu: dit('Une phrase dit que l’assurance n’a pas été souscrite.', ref(sans.find((x) => !hors.includes(x)), SANS)), sens: [dit('Le document écrit qu’une assurance n’a pas été souscrite.', ref(sans.find((x) => !hors.includes(x)), SANS)), 'En règle générale, cette assurance couvre dix ans après la réception des travaux et passe au nouveau propriétaire.'], arrive: 'Pour un gros défaut de construction, cette assurance ne serait pas là pour avancer les réparations.' });
    else poser('ouvrage', 'lu', distincts([...hors, ...xs]), m, { ...o, lu: hors.length ? dit('Une phrase dit qu’aucuns travaux récents ne sont concernés, ou que dix ans sont passés.', ref(hors[0], m)) : dit('Des phrases parlent de cette assurance ou des dix ans.', ref(xs[0], m)), sens: [] });
  }

  // 12. Préemption
  {
    const m = /preemption|preempt(er|e)\b|declaration d'intention d'aliener|\bd\.?i\.?a\b/, xs = cherche(m);
    const non = xs.filter((x) => /(n'est|ne sont|n'entre|ne se trouve|n'a)[^.]{0,20}(pas|point|aucun)[^.]{0,60}(preemption|champ d'application)|hors[^.]{0,20}(zone|champ|perimetre)|(pas|aucun) (de )?droit de preemption|non soumis/.test(x.n));
    const oui = xs.filter((x) => !non.includes(x));
    const o = { verif: ['Qui peut acheter à votre place (commune, locataire, autre) et dans quel délai'], notaire: ['Si la déclaration a été envoyée, et la date de fin du délai de réponse'] };
    if (!xs.length) rien('preemption', { notaire: ['Si quelqu’un a un droit de préemption sur ce bien'] });
    else if (!oui.length) poser('preemption', 'lu', non, m, { ...o, lu: dit('Une phrase dit le bien hors d’un droit de préemption.', ref(non[0], m)), sens: [] });
    else if (non.length) poser('preemption', 'incertain', [...non, ...oui], m, { ...o, lu: dit('Des phrases vont dans les deux sens, ou visent des droits différents.', ref(non[0], m), ref(oui[0], m)), sens: [dit('Une phrase écarte un droit de préemption, une autre en parle : lisez quel droit chacune vise.', ref(non[0], m), ref(oui[0], m))] });
    else poser('preemption', 'vigilance', oui, m, { ...o, lu: dit('Une phrase parle d’un droit de préemption.', ref(oui[0], m)), sens: [dit('Le document parle d’un droit de préemption.', oui.map((x) => ref(x, m))), 'En règle générale, dans une zone de préemption, la mairie a deux mois pour répondre à la déclaration du vendeur ; son silence vaut renonciation.'], arrive: 'Le titulaire de ce droit peut acheter à votre place.' });
  }

  // 13. Copropriété, lotissement
  {
    const m = /copropriete|\bsyndic\b|travaux (votes|decides)|fonds (de )?travaux|association syndicale|\ba\.?s\.?l\b|cahier des charges|lotissement/;
    const xs = cherche(m, /domicile|office/), hors = xs.filter((x) => /(n'est|ne depend|n'appartient|ne fait|n'etant|ne sont)[^.]{0,20}(pas|point|d'aucun)[^.]{0,50}(copropriete|lotissement|statut)|pas (soumis|situe)[^.]{0,30}(copropriete|lotissement)|(sans objet|neant)/.test(x.n));
    const VOTES = /travaux (votes|decides|approuves)/, votes = xs.filter((x) => VOTES.test(x.n) && /(acquereur|beneficiaire)[^.]{0,80}(charge|support|paie|paier|regler|acquitt)|(a la )?charge (de l'acquereur|du beneficiaire)/.test(x.n) && !/(a la charge|supportes?|payes?) (par |exclusive )*(du|le) (vendeur|promettant)/.test(x.n) && !/(aucun|pas de|sans)\b[^.]{0,15}travaux (votes|decides)/.test(x.n));
    const COMMUN = /association syndicale|\ba\.?s\.?l\b|cahier des charges|lotissement|impayes|procedure/, commun = xs.filter((x) => COMMUN.test(x.n) && !hors.includes(x) && !/cahier des charges[^.]{0,20}(neant|aucun)/.test(x.n) && !SI.test(x.c));
    const s = valeurs(votes.flatMap((x) => montants(x.n).map((a) => ({ ...a, x }))));
    const o = { verif: ['Le montant des charges et des travaux votés, et qui les paie'], notaire: ['Les procès-verbaux des dernières assemblées et le montant des charges'] };
    if (!xs.length) rien('copropriete', { notaire: ['Si le bien est en copropriété ou en lotissement, et les règles qui s’appliquent'] });
    else if (votes.length) poser('copropriete', 'alerte', votes, m, { ...o, lu: dit(`Une phrase met des travaux votés à la charge de l’acquéreur${s.length === 1 ? ` (${euros(s[0].v)} lus)` : ''}.`, ref(votes[0], VOTES), s.length === 1 ? s : []), sens: [dit('Le document met des travaux déjà votés à la charge de l’acquéreur.', votes.map((x) => ref(x, VOTES))), 'En règle générale, la copropriété demande ces dépenses à celui qui est propriétaire quand elles deviennent exigibles ; l’acte peut prévoir un autre partage.'], arrive: 'Vous pourriez payer des travaux décidés avant votre arrivée.' });
    else if (hors.length && !commun.length) poser('copropriete', 'lu', hors, m, { ...o, lu: dit('Une phrase dit le bien hors copropriété ou lotissement.', ref(hors[0], m)), sens: [] });
    else if (commun.length) poser('copropriete', 'vigilance', commun, m, { ...o, lu: dit('Une phrase parle d’un lotissement, d’une association, d’un cahier des charges, d’impayés ou d’une procédure.', ref(commun[0], COMMUN)), sens: [dit('Le document parle de règles ou de dépenses communes, ou d’un litige : lisez ce passage.', commun.map((x) => ref(x, COMMUN)))], arrive: 'Des règles communes, des cotisations ou un litige peuvent vous concerner.', notaire: ['Le règlement ou le cahier des charges, et les sommes demandées chaque année'] });
    else poser('copropriete', 'lu', xs, m, { ...o, lu: dit('Des phrases parlent de la copropriété.', ref(xs[0], m)), sens: [] });
  }

  // 14. Frais, et total à payer
  const lignesTotal = [];
  let flouFrais = false;
  {
    const m = /honoraires|commission\b|frais (d'acte|de notaire|d'acquisition|de l'acte|de mutation)|emoluments|provision sur frais|\bmobilier\b|\bmeubles\b/;
    const xs = cherche(m, /meubles (et|ou) immeubles/);
    const agence = xs.filter((x) => /honoraires|commission\b/.test(x.n) && !/notaire|avocat|geometre|syndic/.test(x.n));
    const acq = agence.filter((x) => /(a la )?charge (exclusive )?(de l'acquereur|du beneficiaire|de l'acheteur)|(acquereur|beneficiaire|acheteur)[^.]{0,60}(paiera|supportera|reglera|versera|s'oblige a (payer|verser))/.test(x.n) && !/ne (paiera|supportera|reglera|versera)|aucune? (honoraire|commission)/.test(x.n));
    const vend = agence.filter((x) => /charge (exclusive )?(du vendeur|du promettant)|(vendeur|promettant)[^.]{0,40}(paiera|supportera|reglera)/.test(x.n));
    const COMPRIS = /(inclus|compris)(es)? dans (le|ce) prix|prix (honoraires|frais d'agence) (inclus|compris)/, compris = agence.find((x) => COMPRIS.test(x.n));
    const actes = xs.filter((x) => /frais (d'acte|de notaire|d'acquisition|de l'acte|de mutation)|provision sur frais/.test(x.n));
    const somme1 = (l, motif) => { const v = valeurs(l.flatMap((x) => { const a = apres(x, motif, 140); return a?.v ? [{ ...a, x }] : []; })); return { v: v.length === 1 ? v[0].v : null, plusieurs: v.length > 1, x: v[0]?.x, i: v[0]?.i }; };
    const h = somme1(acq, /honoraires|commission/), n = somme1(actes.filter((x) => !/(charge|paye|supporte)[^.]{0,20}(du|par le) (vendeur|promettant)/.test(x.n)), /frais|provision/);
    if (prix.v) lignesTotal.push({ nom: 'Prix', v: prix.v, x: extrait(prix.refs[0].x, prix.refs[0].i) });
    if (h.v && !compris && !vend.length) lignesTotal.push({ nom: 'Agence, à la charge de l’acquéreur', v: h.v, x: extrait(h.x, h.i) });
    if (n.v) lignesTotal.push({ nom: 'Frais d’acte, montant écrit', v: n.v, x: extrait(n.x, n.i) });
    flouFrais = h.plusieurs || n.plusieurs || (acq.length && vend.length) || (acq.length && compris) || (acq.length && !h.v) || [...acq, ...actes].some((x) => x.flou || (SI.test(x.c) && montants(x.n).length));
    const mob = xs.filter((x) => /\bmobilier\b|\bmeubles\b/.test(x.n) && montants(x.n).length);
    const o = { verif: ['Chaque somme, qui la paie, et si elle est déjà dans le prix'], notaire: ['Le total à payer le jour de la vente'] };
    const CHARGE = /honoraires|commission/, MEUBLES = /\bmobilier\b|\bmeubles\b/;
    const lus = [acq.length && (h.v ? dit(`Honoraires lus, à la charge de l’acquéreur : ${euros(h.v)}${duPrix(h.v)}.`, h, refPrix(h.v)) : dit('Honoraires à la charge de l’acquéreur, montant non lu de façon sûre.', acq.map((x) => ref(x, CHARGE)))), compris && dit('Une phrase dit les honoraires compris dans le prix.', ref(compris, COMPRIS)), !acq.length && vend.length && dit('Une phrase met les honoraires à la charge du vendeur.', ref(vend[0], CHARGE)), n.v && dit(`Frais d’acte lus : ${euros(n.v)}.`, n), n.plusieurs && dit('Plusieurs montants de frais d’acte lus.', actes.map((x) => ref(x))), mob.length && dit('Une phrase donne une valeur à des meubles.', ref(mob[0], MEUBLES)), acq.length && vend.length && dit('Des phrases mettent les honoraires à la charge de l’acquéreur et du vendeur : lisez-les.', ref(acq[0], CHARGE), ref(vend[0], CHARGE))].filter(Boolean);
    const resume = lus.length ? dit(lus.map((k) => k.d).join(' '), lus.flatMap((k) => k.refs)) : xs[0] && dit('Des phrases parlent de frais, sans somme lue.', ref(xs[0], m));
    if (!xs.length) rien('frais', { notaire: ['Les frais d’acte et d’agence, et qui les paie'] });
    else poser('frais', acq.length && vend.length ? 'incertain' : acq.length ? 'vigilance' : 'lu', distincts([...acq, ...vend, ...(n.x ? [n.x] : []), ...mob, ...xs]), m, { ...o, lu: resume, sens: acq.length ? [...lus, 'En règle générale, les frais d’acte comprennent la rémunération du notaire et des taxes.'] : [], arrive: acq.length ? 'Ces sommes peuvent s’ajouter au prix à payer.' : null });
  }

  // 15. Dates
  {
    const m = /reiter(e|ation|er)|acte authentique|realis(ation|ee?) (de la vente|par acte|de la promesse)|levee d'option|signature de l'acte|\bconsentie pour une duree|expir(e|era|ant|ation)/;
    const xs = cherche(m).filter((x) => dates(x.n).length && /au plus tard|avant le|jusqu'au|le delai|expir|est fixee?|aura lieu|interviendra|date limite|prevue/.test(x.n) && !/\bprets?\b|preemption|diagnostic|amiante|urbanisme|acte (recu|en date) (par|du)|aux termes d'un acte/.test(x.n));
    const lues = valeurs(xs.map((x) => { const k = x.n.search(/au plus tard|avant le|jusqu'au|le delai|expir|est fixee?|aura lieu|interviendra|date limite|prevue/); const y = dates(x.n).find((z) => z.i >= k) ?? dates(x.n).at(-1); return { v: y.d.getTime(), x, i: y.i }; }));
    const vente = lues.length === 1 ? new Date(lues[0].v) : null;
    const o = { verif: ['La date limite de la vente, celle du prêt et celle d’entrée dans les lieux'], notaire: ['Ce qui se passe si la date limite est dépassée'] };
    const pb = [];
    if (vente && vente < maintenant) pb.push(dit(`La date lue, ${jour(vente)}, est passée.`, lues));
    if (vente && T.limitePret && T.limitePret.d > vente) pb.push(dit(`La date limite lue pour le prêt (${jour(T.limitePret.d)}) est après celle de la vente (${jour(vente)}).`, T.limitePret.ref, lues));
    if (vente && T.entree && T.entree.d > vente) pb.push(dit(`La date d’entrée lue (${jour(T.entree.d)}) est après celle de la vente (${jour(vente)}).`, T.entree.ref, lues));
    const lu = vente ? dit(`Date limite lue : ${jour(vente)}.`, lues) : dit(`Plusieurs dates lues : ${lues.slice(0, 4).map(({ v }) => jour(new Date(v))).join(', ')}.`, lues.slice(0, 4));
    if (!xs.length) rien('dates', { notaire: ['La date limite de signature chez le notaire'] });
    else poser('dates', pb.length ? 'vigilance' : 'lu', xs, m, { ...o, lu, sens: pb.length ? [...pb, lu] : [], arrive: pb.length ? 'L’ordre des dates peut vous gêner : lisez-les ensemble.' : null });
  }

  // ---------- Total ----------
  const total = { lignes: lignesTotal, v: null, dit: '', prix: prix.refs.slice(0, 4).map(({ x, i }) => extrait(x, i)) };
  const ecrit = P.map((x) => ({ x, a: apres(x, /(montant|cout|soit un|prix) total|total (a payer|general|de l'operation|a financer|des (fonds|depenses))/, 90) })).filter((y) => y.a && y.a.v >= 10000);
  if (prix.plusieurs) total.dit = 'Total non calculé : plusieurs prix lus. À demander au notaire.';
  else if (!prix.v) total.dit = 'Prix : pas trouvé dans le document, à demander au notaire.';
  else if (scan) total.dit = 'Total non calculé : montants lus sur un scan. À demander au notaire.';
  else if (flouFrais) total.dit = 'Total non calculé : des frais ne se lisent pas de façon sûre. À demander au notaire.';
  else {
    total.v = lignesTotal.reduce((s, l) => s + l.v, 0);
    total.dit = lignesTotal.some((l) => /acte/.test(l.nom)) ? 'Seules les sommes ci-dessous sont comptées.' : 'Frais d’acte (« frais de notaire ») : montant pas trouvé dans le document, non compté, à demander au notaire.';
  }
  const autre = total.v ? ecrit.find((y) => Math.abs(y.a.v - total.v) > 1 && y.a.v !== prix.v) : ecrit[0];
  if (autre) total.ecrit = { v: autre.a.v, x: extrait(autre.x, /total/) };

  const themes = Object.keys(THEMES).map((cle, i) => ({ i, titre: THEMES[cle], verif: [], notaire: [], sens: [], ...T[cle] }))
    .map((t) => ({ ...t, detail: ['alerte', 'vigilance', 'incertain'].includes(t.niveau), scan: t.ext.some((x) => x.doute) }))
    .sort((a, b) => RANG[a.niveau] - RANG[b.niveau] || a.i - b.i);
  return { lisible: true, type: lireType(d, P), total, themes, notes };
}
