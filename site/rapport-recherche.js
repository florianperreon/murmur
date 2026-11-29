import { suggerer } from './contexte.js';
import { estLien, lireLien } from './rapport-lien.js';

const simple = (t) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();

/** L'adresse écrite en entier, avec son numéro, si une seule lui ressemble ; sinon null, et la personne choisit. */
export function certaine(texte, choix) {
  const t = simple(texte);
  const egales = choix.filter((a) => a.echelle === 'adresse' && a.score >= 0.9
    && [a.libelle, a.libelle.replace(/ \d{5} /, ' ')].some((l) => simple(l) === t));
  if (egales.length !== 1) return null;
  const [a] = egales;
  // Sans code postal, une autre commune peut porter le même nom.
  const proche = !a.cp || !t.split(' ').includes(a.cp) ? choix.some((x) => x !== a && x.echelle === 'adresse' && x.score > a.score - 0.05) : false;
  return proche ? null : a;
}

/**
 * Branche le champ « adresse ou lien d'annonce » : #form-adresse, #adresse, #suggestions, #message-adresse
 * et les boutons [data-exemple]. `surAdresse(adresse)` et `surLien(lien)` reçoivent le choix ; `surExemple(texte)` part au
 * clic sur un exemple, et `surEchec()` si son adresse n'est pas trouvée.
 */
export function brancherRecherche({ surAdresse, surLien, surExemple, surEchec }) {
  const $ = (id) => document.getElementById(id);
  const [formulaire, champ, liste, message] = ['form-adresse', 'adresse', 'suggestions', 'message-adresse'].map($);
  let choix = [];      // suggestions affichées
  let cherche = null;  // texte dont elles viennent
  let actif = -1;      // option survolée au clavier
  let retenu = null;   // adresse choisie
  let recherche, minuteur;

  const dire = (texte, erreur = false) => {
    message.textContent = texte;
    message.classList.toggle('en-erreur', erreur);
    champ.setAttribute('aria-invalid', String(erreur && champ.value.trim().length < 3)); // une panne n'est pas une erreur de saisie
  };

  function fermer() {
    liste.hidden = true;
    actif = -1;
    champ.setAttribute('aria-expanded', 'false');
    champ.removeAttribute('aria-activedescendant');
  }

  function surligner(i) {
    actif = i;
    [...liste.children].forEach((li, n) => li.setAttribute('aria-selected', String(n === i)));
    champ.setAttribute('aria-activedescendant', `suggestion-${i}`);
    liste.children[i].scrollIntoView({ block: 'nearest' });
  }

  function ouvrir(trouves) {
    choix = trouves;
    liste.replaceChildren(...choix.map((c, i) => {
      const li = document.createElement('li');
      li.textContent = c.libelle;
      li.id = `suggestion-${i}`;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.addEventListener('mousedown', (e) => e.preventDefault()); // le champ garde le focus
      li.addEventListener('click', () => retenir(choix[i]));
      return li;
    }));
    fermer();
    if (!choix.length) return;
    liste.hidden = false;
    liste.scrollIntoView({ block: 'nearest' });
    champ.setAttribute('aria-expanded', 'true');
  }

  // Rend true si la recherche s'est terminée (et n'a pas été remplacée par une autre).
  async function chercher() {
    clearTimeout(minuteur);
    recherche?.abort();
    const moi = recherche = new AbortController();
    const texte = champ.value.trim();
    if (texte.length < 3) { ouvrir([]); dire(''); return false; }
    if (estLien(texte)) { ouvrir([]); dire('Lien d’annonce : lancez l’analyse pour lire ce qu’il contient.'); return false; }
    try {
      const trouves = await suggerer(texte, moi.signal);
      if (moi.signal.aborted) return false;
      ouvrir(trouves);
      cherche = texte;
      dire(trouves.length ? `${trouves.length} adresse${trouves.length > 1 ? 's' : ''} proposée${trouves.length > 1 ? 's' : ''}.` : 'Aucune adresse trouvée. Essayez avec la rue et la commune.');
      return true;
    } catch {
      if (moi.signal.aborted) return false;
      ouvrir([]);
      dire('Le service d’adresses ne répond pas. Réessayez dans un instant.', true);
      return false;
    }
  }

  function annuler() {
    clearTimeout(minuteur);
    recherche?.abort();
    fermer();
  }

  function retenir(adresse) {
    annuler();
    champ.value = adresse.libelle;
    retenu = adresse;
    choix = [];
    dire('');
    surAdresse(adresse);
  }

  champ.addEventListener('input', () => {
    retenu = null;
    clearTimeout(minuteur);
    recherche?.abort();
    minuteur = setTimeout(chercher, 250);
  });
  champ.addEventListener('blur', fermer);
  champ.addEventListener('focus', () => { if (!retenu && choix.length && champ.value.trim().length >= 3) ouvrir(choix); });
  champ.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Escape') { if (!liste.hidden) { e.preventDefault(); fermer(); } return; }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && choix.length) {
      e.preventDefault();
      if (liste.hidden) ouvrir(choix);
      const pas = e.key === 'ArrowDown' ? 1 : -1;
      surligner(actif < 0 ? (pas > 0 ? 0 : choix.length - 1) : (actif + pas + choix.length) % choix.length);
    }
  });
  formulaire.addEventListener('submit', async (e) => {
    e.preventDefault();
    const texte = champ.value.trim();
    if (estLien(texte)) {
      annuler();
      if (!lireLien(texte)) { dire('Ce lien n’est pas lisible. Entrez l’adresse du logement.', true); return; }
      dire('');
      surLien(texte);
      return;
    }
    if (actif >= 0) return retenir(choix[actif]);
    if (retenu) return retenir(retenu);
    if (texte.length < 3) { dire('Entrez au moins trois caractères.', true); champ.focus(); return; }
    champ.focus();
    if (!choix.length || cherche !== texte) {
      dire('Recherche de l’adresse…');
      if (!await chercher() || !choix.length) return;
    }
    const sure = certaine(texte, choix);
    if (sure) retenir(sure);
    else dire('Choisissez l’adresse dans la liste.');
  });
  for (const exemple of document.querySelectorAll('[data-exemple]')) {
    exemple.addEventListener('click', async () => {
      retenu = null;
      champ.value = exemple.dataset.exemple;
      dire('Recherche de l’adresse…');
      surExemple?.(champ.value);
      if (await chercher() && choix.length) retenir(choix[0]);
      else surEchec?.();
    });
  }

  return {
    dire,
    // L'adresse vient du lien de la page, pas du champ : on la montre sans rien lancer.
    afficher(texte) { annuler(); choix = []; retenu = null; champ.value = texte; dire(''); },
    chercher,
    focus: () => champ.focus(),
  };
}
