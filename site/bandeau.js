// Bandeau « À savoir » de la barre du haut : sept chiffres publics, chacun avec sa source, relue en ligne le 29/11/2026.
// Il remplit <div class="a-savoir"></div>, dont bandeau.css réserve la place. Rien n'est demandé au réseau ni gardé.
// [chiffre, texte, source affichée, précision au survol, adresse]
const FAITS = [
  ['Février 2026', 'à Nantes, la plus forte crue de la Loire depuis 1995', 'Nantes Métropole, 2026', 'Nantes Métropole, 6 mars 2026 : « La dernière fois que Nantes avait vécu une telle crue de la Loire, c’était en 1995. »', 'https://metropole.nantes.fr/actualites/apres-les-inondations-les-equipes-de-nantes-metropole-sur-le-terrain'],
  ['26 communes', 'de Loire-Atlantique reconnues en catastrophe naturelle après les crues de février 2026', 'Saint-Sébastien, 2026', 'Arrêté du 3 mars 2026, relayé par la ville de Saint-Sébastien-sur-Loire', 'https://www.saintsebastien.fr/actualites/letat-de-catastrophe-naturelle-reconnu-pour-saint-sebastien/'],
  ['62 %', 'des maisons individuelles sont sur un sol qui peut se fissurer à la sécheresse', 'Service-public.fr, 2026', 'Service-public.fr, 8 juillet 2026 : 12,1 millions de maisons individuelles, soit 61,5 %, zonage du retrait-gonflement des argiles en vigueur depuis le 1er juillet 2026', 'https://www.service-public.gouv.fr/particuliers/actualites/A18807'],
  ['21 000 €', 'en moyenne par maison touchée par la sécheresse, de 1990 à 2015', 'SDES, 2023', 'SDES, édition 2023, d’après la CCR : coût moyen estimé d’un sinistre sécheresse, France, 1990 à 2015', 'https://www.statistiques.developpement-durable.gouv.fr/edition-numerique/chiffres-cles-risques-naturels/23-retrait-gonflement-des-argiles'],
  ['Environ 1 demande sur 2', 'de catastrophe naturelle sécheresse refusée aux communes, en général', 'UFC-Que Choisir, 2023', 'UFC-Que Choisir, 22 octobre 2023 : environ 50 % de rejets en général, 26 % en 2022', 'https://www.quechoisir.org/actualite-maisons-fissurees-une-explosion-des-sinistres-en-2022-n112534/'],
  ['35 %', 'des copropriétés dont le DPE est recensé ont un DPE F ou G', 'Sénat, 2024', 'Sénat, rapport n° 736, juillet 2024, d’après l’Anah : parmi les copropriétés ayant un DPE « logement » recensé depuis juillet 2021', 'https://www.senat.fr/rap/r23-736-1/r23-736-16.html'],
  ['Depuis 2025', 'un logement classé G est « non décent » pour un nouveau bail en métropole (réforme en débat)', 'Service-public.fr, 2025', 'Service-public.fr, 3 janvier 2025 : baux signés, renouvelés ou reconduits depuis le 1er janvier 2025. Projet de loi en cours d’examen au Parlement au 29 novembre 2026.', 'https://www.service-public.gouv.fr/particuliers/actualites/A17975'],
];
const VITESSE = 38; // pixels par seconde
const insecables = (t) => t.replace(/ (?=[%€:»])|(?<=«|\d) (?=\d|»)/g, ' ');
const creer = (nom, classe, ...dedans) => { const e = document.createElement(nom); if (classe) e.className = classe; e.append(...dedans); return e; };
const bloc = document.querySelector('.a-savoir');
const bouton = creer('a', 'as-bouton');

/** Le bouton : « Débloquer le rapport », vers `lien`, quand le rapport affiché est en aperçu ; sinon (null), « Vérifier un bien ».
 *  En aperçu, il porte la classe « debloquer », comme les autres boutons de déblocage. */
export function bandeauApercu(lien = null) {
  const suite = lien ? ' le rapport' : ' un bien';
  bouton.replaceChildren(creer('span', '', lien ? 'Débloquer' : 'Vérifier'), creer('span', 'as-fin', suite));
  bouton.href = lien ?? './#adresse';
  bouton.classList.toggle('debloquer', Boolean(lien));
}
bandeauApercu();

// Une page qui a un champ de recherche : on y va, sans la quitter.
const calme = matchMedia('(prefers-reduced-motion: reduce)');
bouton.addEventListener('click', (e) => {
  const champ = document.getElementById('adresse');
  if (bouton.classList.contains('debloquer') || !champ?.offsetParent || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  champ.scrollIntoView({ block: 'center', behavior: calme.matches ? 'auto' : 'smooth' });
  champ.focus({ preventScroll: true });
});

if (bloc) {
  const ligne = (copie) => ([fort, texte, source, precision, adresse]) => {
    const a = Object.assign(creer('a', '', insecables(source)), { href: adresse, target: '_blank', rel: 'noopener' });
    a.title = `${insecables(precision)} (nouvel onglet)`;
    if (copie) a.tabIndex = -1;
    const li = creer('li', '', creer('b', '', insecables(fort)), ` ${insecables(texte)} `, a);
    if (copie) li.setAttribute('aria-hidden', 'true'); // la boucle ne se lit qu'une fois
    return li;
  };
  const piste = creer('ul', 'as-piste', ...FAITS.map(ligne(false)), ...FAITS.map(ligne(true)));
  const fenetre = creer('div', 'as-fenetre', piste);
  const pause = creer('button', 'as-pause'); pause.type = 'button';
  const passer = creer('button', 'as-passer', 'Passer les chiffres'); passer.type = 'button';
  passer.addEventListener('click', () => bouton.focus());
  const point = creer('i'); point.setAttribute('aria-hidden', 'true');
  bloc.setAttribute('role', 'region');
  bloc.setAttribute('aria-label', 'À savoir avant d’acheter');
  bloc.replaceChildren(creer('span', 'as-titre', point, 'À savoir'), passer, pause, fenetre, bouton);

  let arret = false, lecture = false; // arrêté par le bouton ; arrêté le temps d'une lecture au clavier
  const tour = () => piste.scrollWidth / 2;
  const fixe = () => calme.matches || arret || lecture;
  const TRACES = { pause: 'M4 3h3v12H4zM11 3h3v12h-3z', marche: 'M5 3l10 6-10 6z', suite: 'M6 3l6 6-6 6' };
  function peindre() {
    const mode = calme.matches ? 'suite' : arret ? 'marche' : 'pause';
    pause.className = `as-pause as-${mode}`;
    pause.setAttribute('aria-label', { pause: 'Arrêter le défilement', marche: 'Reprendre le défilement', suite: 'Suite des chiffres' }[mode]);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), trace = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.setAttribute('viewBox', '0 0 18 18'); svg.setAttribute('aria-hidden', 'true');
    trace.setAttribute('d', TRACES[mode]); svg.append(trace); pause.replaceChildren(svg);
    bloc.classList.toggle('calme', calme.matches);
    if (fixe() === bloc.classList.contains('fixe')) return;
    // La position est gardée : le défilement devient manuel sans saut, puis repart d'où il est.
    if (fixe()) {
      const x = calme.matches ? 0 : -new DOMMatrix(getComputedStyle(piste).transform).m41;
      bloc.classList.add('fixe');
      fenetre.scrollLeft = x;
    } else {
      const x = fenetre.scrollLeft % tour();
      fenetre.scrollLeft = 0;
      piste.style.animationDelay = `${-x / VITESSE}s`;
      bloc.classList.remove('fixe');
    }
  }
  const duree = () => { piste.style.animationDuration = `${tour() / VITESSE}s`; };
  pause.addEventListener('click', () => {
    if (!calme.matches) { arret = !arret; peindre(); return; }
    const fin = fenetre.scrollLeft + fenetre.clientWidth >= fenetre.scrollWidth - 2;
    fenetre.scrollLeft = fin ? 0 : fenetre.scrollLeft + Math.max(80, fenetre.clientWidth - 60);
  });
  piste.addEventListener('focusin', (e) => {
    if (!e.target.matches(':focus-visible') || e.target.tabIndex < 0) return;
    lecture = true; peindre();
    // Tout le chiffre s'il tient, sinon sa fin : le lien est à droite.
    const li = e.target.closest('li'), debut = li.offsetLeft - 24, fin = e.target.offsetLeft + e.target.offsetWidth + 24 - fenetre.clientWidth;
    fenetre.scrollLeft = Math.max(debut, fin);
  });
  piste.addEventListener('focusout', (e) => { if (!piste.contains(e.relatedTarget)) { lecture = false; peindre(); } });
  calme.addEventListener('change', peindre);
  peindre(); duree();
  document.fonts?.ready.then(duree);

  // La barre passe sur deux lignes sur un petit écran : les ancres et le sommaire collant suivent sa hauteur réelle.
  const barre = bloc.closest('.page'), racine = document.documentElement;
  const suivre = () => {
    const h = getComputedStyle(barre).position === 'sticky' ? barre.offsetHeight : 0;
    if (parseFloat(getComputedStyle(racine).getPropertyValue('--h-barre')) !== h) racine.style.setProperty('--h-barre', `${h}px`);
  };
  if (barre && 'ResizeObserver' in window) { new ResizeObserver(suivre).observe(barre); addEventListener('resize', suivre); }
}
