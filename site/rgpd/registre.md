# Registre des activités de traitement

Registre de l'article 30 du RGPD pour le site Previo (`site/`). Il décrit ce que le code et
`schema.sql` font vraiment. **À jour au 29 novembre 2026, version 0.1.21.**

- **Pas relu par un juriste.** Les bases légales sont proposées, **à valider**.
- Ce qui est [entre crochets] reste à remplir. Le dépôt est public : aucune personne
  n'est nommée ici.
- Les textes entre « » sont ceux de la [politique de protection des
  données](../legal.html#confidentialite), mot à mot. L'un ne change pas sans l'autre.
- `just check` échoue si un service appelé par le site ou une table de `schema.sql`
  n'est pas cité ici entre accents graves.

Responsable du traitement : l'équipe Previo. Previo est un prototype
réalisé pendant le Startup Weekend Nantes 2026 ; aucune société n'est créée, rien n'est
vendu. Siège, SIREN, représentant et délégué à la protection des données : sans objet à
ce stade, à compléter à la création de la société. Contact, et exercice des droits :
previo.immo@gmail.com.

Sources, lues le 29 novembre 2026 : [article 30 du
RGPD](https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre4#Article30),
[registre selon la CNIL](https://www.cnil.fr/fr/RGPD-le-registre-des-activites-de-traitement).
Moins de 250 salariés ne dispense pas : ces traitements ne sont pas occasionnels.

## Qui accède à quoi

Les accès sont ceux de [DROITS.md](../DROITS.md), qui fait foi, appliqués par la base.

- **Résident** : toute personne qui a un compte. **Expert** : membre de la table
  `members`. **Admin** : `is_admin` dans `profiles`.
- **L'équipe** : « les personnes qui administrent le projet ». « Celles qui
  administrent la base chez Supabase peuvent techniquement accéder à tout ce qui y est
  gardé. »

## Destinataires et sous-traitants communs

| Qui | Rôle proposé | Pays | Ce qu'il traite | À confirmer |
|---|---|---|---|---|
| Supabase Pte. Ltd. | Sous-traitant : base, comptes, photos | Singapour ; serveurs : Union européenne | Tout ce qui est gardé en ligne, les connexions | accord de traitement : à signer ; [sauvegardes : durée], sous-traitants ultérieurs (leur [liste](https://supabase.com/legal/subprocessors) date du 12 octobre 2026) |
| GitHub, Inc. (GitHub Pages, GitHub Actions) | Sous-traitant ou responsable : à valider | États-Unis | Adresse IP, page demandée | Cadre UE–États-Unis déclaré par GitHub |
| Google | Responsable de sa connexion et de Google Maps | États-Unis, Irlande | La connexion, si la personne la choisit ; l'adresse du logement, si elle clique sur la carte du bien (Google Maps) | Vérification de l'application chez Google |
| Google (Gmail, société à confirmer) | Sous-traitant : boîte de contact ; à valider | États-Unis possibles | Les messages reçus et leurs réponses (fiche 11) | Adresse Gmail ordinaire : aucun accord de traitement signé ; qui lit la boîte, double authentification, lieux de traitement |
| jsDelivr | À qualifier | Plusieurs pays | Adresse IP, fichier demandé | Rôle, transferts |
| Bunny Fonts (BunnyWay d.o.o.) | À qualifier | Union européenne | Adresse IP, police demandée | Rôle |
| PostHog (société à confirmer dans l'accord) | Sous-traitant : mesure d'audience | Région UE, déclarée par l'utilisateur | Fiche 10 | Accord de traitement : à signer ; sous-traitants ultérieurs, transferts |
| Services publics (fiche 7) | Responsables de leur service | France | Adresse IP, ce que la fiche 7 liste | – |
| Anthropic (Claude) | Sous-traitant : outil de l'équipe, hors du site | États-Unis | Cartes et commentaires de la roadmap, lus par les agents (fiche 6) | Contrat, réglages, étendue de l'accès à la base |

**Transferts hors de l'Union européenne** : « GitHub, Supabase, Google et jsDelivr
peuvent traiter des données hors de l’Union européenne. » PostHog : à confirmer. Anthropic aussi, pour la
fiche 6. Boîte de contact (fiche 11) : « vos messages peuvent être traités aux États-Unis ». Garanties (clauses types, cadre UE–États-Unis) : à confirmer contrat par
contrat.

## Mesures de sécurité communes

- **La base décide** : droits retirés par défaut, RLS sur chaque table, colonnes
  ouvertes une par une, rôles jamais lus du client. Testé par `just sql` (droits et refus).
- **Photos** : espace privé `photos`, JPEG de 5 Mo au plus, un dossier par compte,
  quota de 200 ; l'expert les voit par des liens signés de 5 minutes.
- **Mots de passe** : gérés par Supabase, 8 caractères au moins ; l'équipe ne les lit pas.
- **Aucun secret publié** : seule la clé publique est dans `config.js` ; `just check`
  refuse une clé secrète ou un jeton.
- **Code tiers figé** : supabase-js, posthog-js (avec empreinte, après accord seulement) et les bibliothèques du rapport à version exacte ; `script-src` et `connect-src`
  limités (CSP) sur le rapport, les tarifs, la commande et la lecture de documents.
- **Pas de fuite par l'adresse** : le bien et la référence d'avis sont dans le
  fragment, que GitHub ne reçoit pas ; `no-referrer` ; rapport non indexé.
- **Session** : jetons Google, nom et photo retirés de ce que le navigateur garde ;
  session de l'expert limitée à l'onglet.
- HTTPS : Supabase, PostHog, et GitHub Pages, qui l'impose (http renvoie vers https). Journaux d'accès aux données : [à confirmer].

## Fiche 1. Comptes, par e-mail ou avec Google

| | |
|---|---|
| Finalité | « Vous connecter », « Vous connecter sans mot de passe », « Ouvrir votre session et la protéger », « Reconnaître votre compte et vos droits » |
| Base légale (à valider) | Exécution du service ; intérêt légitime (sécurité, gestion des droits) pour les connexions et le profil |
| Personnes | Résidents, experts, admins |
| Données | E-mail, mot de passe (forme illisible), dates ; « e-mail, nom, adresse de votre photo, identifiant Google » ; « date, adresse IP, type de navigateur » ; profil : numéro du compte, e-mail recopié, admin ou non ; numéro des comptes experts |
| Tables | `profiles`, `members` ; comptes et connexions gérés par Supabase Auth |
| Accès | Chacun son profil. Les admins voient la liste des admins, e-mail compris. Tous les comptes : tableau de bord Supabase seulement |
| Destinataires | Supabase ; Google si la personne clique sur « Continuer avec Google » |
| Hors UE | Voir les destinataires communs |
| Durée | « jusqu’à ce que vous le supprimiez dans Mon compte, après confirmation par votre mot de passe ou par Google. » Le profil et les connexions partent avec le compte. Expert ou admin : sur demande, à la main, après retrait du rôle |
| Effacement | Fonction `delete_account` : la personne elle-même, identité confirmée depuis 10 minutes au plus (session lue chez Supabase), et seulement une fois son dossier de photos vide. Restent : journaux d'authentification et sauvegardes de Supabase [durées à confirmer] ; jeton d'un autre appareil, une heure au plus, sans accès à aucune donnée |
| Sécurité | Connexion Google protégée (PKCE) ; `profiles` et `members` non modifiables depuis le site ; l'e-mail est recopié par la base seule, aussi quand il change |
| Écarts | Adresses e-mail non vérifiées ; choisir un autre compte Google à la confirmation est refusé, mais Supabase peut lui créer un compte vide ; Google transmet plus que l'e-mail utilisé |

## Fiche 2. Demandes d'avis et photos

| | |
|---|---|
| Finalité | « Préparer l’avis et vous le rendre » |
| Base légale (à valider) | Exécution du service, avec accord coché avant l'envoi : choisir l'une ou l'autre |
| Personnes | Résidents ; occupants ou vendeurs que les photos ou le texte libre pourraient montrer |
| Données | « type de logement, époque, étape de l’achat, ce qui vous inquiète, e-mail du compte ; adresse ou commune et description si vous les donnez » ; 1 à 12 photos ; date ; accord |
| Tables | `requests` ; espace de fichiers `photos` ; `erasures` (journal : heure et nombre de demandes effacées, sans donnée personnelle, lu par personne sur le site) |
| Accès | La personne : les siennes. « Lue par l’équipe et l’expert. » Aucune modification après le dépôt |
| Destinataires | Supabase |
| Hors UE | Voir les destinataires communs |
| Durée | Demandes et avis : « effacés automatiquement par la base trois mois après l’envoi, pendant la nuit. » Photos : « leurs fichiers ne s’effacent pas encore tout seuls. L’équipe les efface à la main, parfois après trois mois. » La personne peut supprimer le tout plus tôt dans Mon compte |
| Effacement | Fonction `erase_expired_requests`, chaque nuit par le planificateur de la base (pg_cron) ; aucun compte ne peut la lancer ; 500 demandes au plus par passage ; tout ou rien |
| Sécurité | Photo redessinée dans le navigateur avant l'envoi, sans position GPS ; compte et e-mail fixés par la base ; 10 demandes et 200 photos par compte |
| Écarts | Fichiers photo non effacés automatiquement à trois mois (un membre les efface dans l'espace expert, « Photos sans demande ») ; avec le compte, la page les efface tous avant lui, demande encore là ou non ; experts et admins non distingués par la base (DROITS.md) ; pas de protection contre les robots |

## Fiche 3. Avis d'expert

| | |
|---|---|
| Finalité | « Répondre et suivre la demande » |
| Base légale (à valider) | Exécution du service |
| Personnes | Résidents qui ont déposé une demande |
| Données | Niveau de l'avis, observations, limites, qui appeler, questions, date de publication, état de la demande, commentaire interne |
| Tables | `requests` |
| Accès | Avis publié : « toute personne qui a son lien ». Brouillon et commentaire interne : l'équipe et l'expert |
| Destinataires | Supabase |
| Hors UE | Voir les destinataires communs |
| Durée | Comme la demande (fiche 2) |
| Sécurité | Référence aléatoire, lecture d'un seul avis à la fois, rien avant publication, ni e-mail ni photo |
| Écarts | Le lien n'expire pas avant la suppression de la demande ; comme la fiche 2 |

Aucune décision automatique : l'avis est rédigé par un expert.

## Fiche 4. Analyses enregistrées

| | |
|---|---|
| Finalité | « La retrouver dans Mon compte » |
| Base légale (à valider) | Exécution du service, à la demande de la personne |
| Personnes | Résidents |
| Données | « adresse, position, commune, date, nombre de points à regarder » ; numéro du compte |
| Tables | `analyses` |
| Accès | « Sur le site, vous seul la voyez. » Ni l'expert, ni l'admin |
| Destinataires | Supabase |
| Hors UE | Voir les destinataires communs |
| Durée | « jusqu’à ce que vous les supprimiez dans Mon compte ou que votre compte soit supprimé. » |
| Sécurité | RLS au propriétaire seul ; 50 par compte ; ni rapport ni document gardé |
| Écarts | Aucune limite de durée tant que le compte existe |

## Fiche 5. Comptage anonyme

| | |
|---|---|
| Finalité | « Savoir combien de personnes passent chaque étape » |
| Base légale (à valider) | Intérêt légitime : améliorer le site |
| Personnes | Visiteurs et personnes connectées |
| Données | « nom de l’étape et heure » : cinq étapes fixes, sans compte, sans identifiant |
| Tables | `events` |
| Accès | Admins, selon DROITS.md. Écart : la base les ouvre aussi aux experts |
| Destinataires | Supabase, qui reçoit l'adresse IP de l'appel sans qu'elle entre dans le comptage |
| Hors UE | Voir les destinataires communs |
| Durée | « [durée à décider] » |
| Sécurité | Écriture du seul nom d'étape, dans une liste fermée ; aucune lecture publique |
| Écarts | Durée absente ; personne connectée : le jeton part avec l'appel, sans être gardé dans le comptage |

## Fiche 6. Roadmap et commentaires de l'équipe

| | |
|---|---|
| Finalité | « Organiser le travail » |
| Base légale (à valider) | Intérêt légitime |
| Personnes | Admins (l'équipe) |
| Données | Cartes : titre, description, colonne, ordre, responsable, auteur, modèle et effort de l'agent, agent, compte rendu, version, blocage, dates (création, modification, passage En cours, blocage, fin). Commentaires : texte, auteur, e-mail de l'auteur, date |
| Tables | `tasks`, `task_comments` |
| Accès | Admins. Agent, compte rendu, version, blocage : écrits par le coordinateur, hors du site. Passage En cours : daté par la base seule |
| Destinataires | Supabase ; Anthropic (les agents Claude lisent les cartes et commentaires pour faire le travail) |
| Hors UE | Supabase et Anthropic, voir les destinataires communs |
| Durée | « [durée à décider] » |
| Sécurité | RLS réservée aux admins ; auteur et heure fixés par la base ; commentaires non modifiables |
| Écarts | Durée absente ; l'e-mail de l'auteur reste dans ses commentaires après la suppression de son compte ; texte libre |

## Fiche 7. Adresse, rapport et services publics

| | |
|---|---|
| Finalité | « Produire le rapport demandé » |
| Base légale (à valider) | Exécution du service |
| Personnes | Visiteurs ; occupants du logement cherché, indirectement |
| Données | Adresse ou texte saisi, position, codes de la commune, de l'adresse, du bâtiment ; adresse IP reçue par chaque service |
| Tables | Aucune : « Nous ne la gardons pas, sauf si vous enregistrez l’analyse. » |
| Accès | La personne, dans son navigateur |
| Destinataires | Services de la liste des hôtes, plus bas. Vue 3D, à l'ouverture du rapport : l'IGN reçoit « le cadre de 300 m autour du logement » et les morceaux de carte. Google Maps : simple lien, rien avant le clic |
| Hors UE | Non pour les services publics ; jsDelivr pour la carte et la vue 3D ; Google Maps si la personne clique |
| Durée | Aucune chez nous ; historique et stockage du navigateur : la personne décide |
| Sécurité | Ni adresse de page, ni cookie envoyés ; ventes montrées en médianes d'au moins cinq ; rapport non indexé |
| Écarts | Les journaux de ces services suivent leurs propres règles |

Coches de la liste de visite : finalité « Retrouver où vous en êtes », dans le
navigateur seulement. Autres stockages du navigateur (connexion, saisie du formulaire,
cartes déjà lues) : liste dans
[legal.html](../legal.html#navigateur). Aucun cookie. Le service worker `sw.js` est strictement
technique (fichiers du site à jour, pas ceux des pages de l'équipe) : aucune donnée gardée ni envoyée, sauf les fichiers redemandés à GitHub.
Ces stockages sont propres à chaque adresse : ceux de florianperreon.github.io (avant le 29 novembre 2026)
n'ont pas suivi à previo.immo et restent dans le navigateur, service worker compris.

## Fiche 8. Lecture locale d'annonces et de PDF

| | |
|---|---|
| Finalité | « Retrouver l’adresse probable du logement », « Les lire pour vous » |
| Base légale (à valider) | Exécution du service |
| Personnes | Visiteurs ; vendeur, acquéreur, occupant, notaire, agent ou diagnostiqueur cités dans un document |
| Données | Texte d'annonce collé, texte des PDF (diagnostics, compromis ou promesse de vente), réponses aux trois questions sur l'achat (prêt avec montant et taux, logement à vendre, habiter) : lus dans le navigateur, ni envoyés, ni gardés. Prix et surface d'une annonce : dans le fragment du rapport ouvert depuis elle, jamais envoyés |
| Tables | Aucune |
| Accès | La personne seule |
| Destinataires | Si la personne lance la recherche : Géoplateforme (commune), ADEME (« le code de la commune, le type, la surface à 5 m² près et les classes DPE et GES » ; ou « le numéro du DPE »). jsDelivr : fichiers de pdf.js et Tesseract, rien du document |
| Hors UE | jsDelivr |
| Durée | Aucune : oublié à la fermeture de la page ; prix et surface : historique du navigateur |
| Sécurité | Lecture dans un espace isolé, réseau coupé ; envois listés avant la recherche |
| Écarts | Un texte non reconnu comme annonce est cherché comme une adresse |

## Fiche 9. Aperçu, tarifs et faux guichet

| | |
|---|---|
| Finalité | « Savoir si ce prix convient », sans rien vendre. Après le clic : « Le paiement n’est pas encore ouvert : rien n’est débité, aucune donnée de paiement n’est demandée. Votre rapport vous est offert. » |
| Base légale (à valider) | Intérêt légitime : améliorer le service |
| Personnes | Visiteurs et personnes connectées |
| Données | « offre, prix et moyen de paiement choisis, réponse à « À ce prix, l’auriez-vous pris ? », endroit du rapport d’où vient le clic » ; jamais l'adresse du bien ni un texte saisi. Dans l'onglet : « le rapport débloqué (numéro ou texte de l’adresse, ou lien d’annonce, offre choisie, s’il a été vu et si la question a reçu une réponse) » |
| Tables | Aucune |
| Accès | La personne, dans son onglet. Mesures : l'équipe, hors du site |
| Destinataires | PostHog : ces choix, comptés comme des étapes (fiche 10) |
| Hors UE | Voir la fiche 10 |
| Durée | « jusqu’à la fermeture de l’onglet ». Mesures : fiche 10 |
| Sécurité | Aucun champ de paiement ; formulaire sans envoi (CSP `form-action 'none'`) ; bien dans le fragment, que l'hébergeur ne reçoit pas ; `no-referrer` |
| Écarts | Le verrou n'est qu'un affichage, sans protection ; prix affichés sans vente ouverte : à valider par un juriste |

Navigateur qui refuse le stockage : le retour au rapport passe par le lien, pour le bien en cours.

## Fiche 10. Mesure d'audience (PostHog)

| | |
|---|---|
| Finalité | « Savoir où les visiteurs s’arrêtent et si un prix convient » ; avec accord, « Comprendre ce qui bloque sur le site » |
| Base légale (à valider) | Étapes : intérêt légitime, à confronter aux règles sur les traceurs. Le reste : consentement |
| Personnes | Visiteurs et personnes connectées, sans lien avec leur compte |
| Données | Étapes (liste `ETAPES` de `mesure.js`) : « nom de l’étape, page, offre, prix, moyen de paiement et réponse choisis, endroit du rapport d’où vient le clic », nom du site, type de navigateur. « Seulement avec votre accord : clics, cartes de chaleur, performances de la page, enregistrement de visite », avec un numéro de visite tiré au hasard, la taille d'écran, le navigateur et le système |
| Tables | Aucune |
| Accès | L'équipe, dans PostHog, hors du site. Personne sur le site |
| Destinataires | PostHog, région UE. jsDelivr : fichier du SDK, après accord |
| Hors UE | À confirmer avec l'accord de traitement |
| Durée | « un an pour les étapes et les clics, 30 jours au plus pour les enregistrements » [réglage à confirmer]. Réponse gardée dans le navigateur ; numéro de visite : fermeture de l'onglet ou refus |
| Sécurité | Sans accord : requête écrite par le site, sans SDK, cookie ni stockage. Avec accord : textes, attributs et champs masqués, images, carte, annonce, liste de visite et documents remplacés ; chaque envoi reconstruit par liste blanche (`filtrer`) ; aucun réglage distant ni script de plus. Pages enregistrées : liste fermée (`ENREGISTREES`). Arrêt sur la page dès qu'un PDF est ajouté ou que la fenêtre de connexion s'ouvre |
| Refus | Bannière (Refuser et Accepter pareils), puis lien « Mesure d’audience » : refuser, accepter, « Ne rien mesurer » |
| Réglages du projet | Déclarés par l'utilisateur le 29 novembre 2026, non vérifiés dans PostHog : région UE, « Cookieless server hash mode », « Discard client IP data » |
| Écarts | L'adresse IP arrive chez PostHog avec chaque envoi, même si elle n'est pas gardée ; longueur des mots et place des clics visibles dans un enregistrement ; preuve de l'accord gardée seulement dans le navigateur ; durées et accord de traitement à confirmer |

## Fiche 11. Messages reçus à l'adresse de contact

| | |
|---|---|
| Finalité | « Vous répondre, devis, mise en relation avec un expert et évaluation du bien compris », exercice des droits et mot de passe oublié compris |
| Base légale (à valider) | Intérêt légitime ; obligation légale pour une demande de droits (articles 12 à 22) |
| Personnes | Toute personne qui écrit à previo.immo@gmail.com ; celles qu'elle cite |
| Données | « votre adresse e-mail, votre nom s’il y figure, votre texte et vos pièces jointes ». Message préparé (`contact.js`) : devis, lignes à compléter (profession, société, volume, téléphone) ; mise en relation, ce que l’avis affiche (logement, inquiétude, niveau, 300 premiers signes de « Ce qui se voit ») et lignes à compléter (commune, disponibilités, téléphone), ou, depuis un rapport, son adresse et lignes à compléter (sujet, disponibilités, téléphone), ou, depuis l’accueil, ces lignes seules ; évaluation, l’adresse du rapport, le prix et la surface de l’annonce s’ils sont affichés, lignes à compléter (surface, téléphone). Ni référence, ni lien d’avis, ni donnée de compte |
| Tables | Aucune : « le site n’en voit rien ». Lien `mailto:`, avec un objet, parfois un texte, que la personne relit et envoie de sa messagerie |
| Accès | L'équipe, hors du site [personnes à confirmer] |
| Destinataires | Google (Gmail) |
| Hors UE | « vos messages peuvent être traités aux États-Unis » ; garanties à confirmer |
| Durée | Messages : « [durée à décider] » |
| Effacement | À la main, sur demande |
| Sécurité | Réglages de la boîte à confirmer (double authentification, accès nominatifs). La page demande de ne jamais envoyer de mot de passe |
| Écarts | Aucun accord de traitement signé ; durée absente ; identité : une adresse d'expéditeur se falsifie, façon de la vérifier avant d'agir sur un compte à décider ; mise en relation : expert destinataire, accord et information de la personne à décider avant de lui transmettre quoi que ce soit ; pas de suivi du délai d'un mois |

## Hôtes appelés par le site

Lus par `just check`, entre accents graves. Ce qu'ils reçoivent : table « Services
appelés par votre navigateur » de la politique. L'adresse IP part toujours.

| Hôte | Service | Fiches |
|---|---|---|
| `sizikpzfgymyysgbeqdr.supabase.co` | Supabase | 1 à 6 |
| `cdn.jsdelivr.net` | jsDelivr | toutes |
| `eu.i.posthog.com` | PostHog | 9, 10 |
| `fonts.bunny.net` | Bunny Fonts | toutes |
| `data.geopf.fr` | Géoplateforme (IGN) | 7, 8 |
| `www.georisques.gouv.fr` | Géorisques | 7 |
| `geoservices.brgm.fr` | BRGM | 7 |
| `apicarto.ign.fr` | API Carto (IGN) | 7 |
| `api.bdnb.io` | BDNB (CSTB) | 7 |
| `data.ademe.fr` | ADEME | 7, 8 |
| `dvf-api.data.gouv.fr` | API des DVF | 7 |

Hors du code : GitHub (Actions : publication ; Pages : hébergement) et Google (fenêtre de connexion ouverte par
Supabase).

Liens à cliquer, présents dans le JS, jamais appelés par le site : `www.google.com` (Google Maps, avec
l'adresse du logement), `aida.ineris.fr`,
`www.legifrance.gouv.fr`, `www.service-public.gouv.fr`, `ficheinfoterre.brgm.fr`,
`leafletjs.com`, `www.ign.fr`. Sources du bandeau « À savoir » : `metropole.nantes.fr`,
`www.saintsebastien.fr`, `www.statistiques.developpement-durable.gouv.fr`, `www.quechoisir.org`,
`www.senat.fr`. Les liens ordinaires des pages HTML ne sont pas listés.

Préparé, **non activé**, jamais appelé aujourd'hui : paiement par PayPal (`www.sandbox.paypal.com` ou `www.paypal.com`, et
`api-m.sandbox.paypal.com` côté serveur), e-mail par Brevo (`api.brevo.com`), tables `purchase_orders`, `purchases` et `purchase_reports`, absentes de la base.
Textes prêts : [paypal.md](paypal.md).

## Quand mettre à jour

Dans la même livraison que le code, avec `legal.html` (date et historique compris).

| Si on change… | Revoir |
|---|---|
| `schema.sql` : `profiles`, `members`, déclencheurs sur les comptes | Fiche 1 |
| `schema.sql` : `requests`, espace `photos` ; `db.js`, `diagnostic.*` | Fiche 2 |
| `avis.*`, `expert.*`, `expert-db.js` ; fonctions `read_opinion`, `orphan_photos` | Fiches 2 et 3 |
| `schema.sql` : `analyses` ; `analyses.js`, `rapport-enregistrer.js` | Fiche 4 |
| `schema.sql` : `events` ; `departs.js`, `compter` dans `db.js` | Fiche 5 |
| `schema.sql` : `tasks`, `task_comments` ; `roadmap.*` ; outils des agents | Fiche 6 |
| `contexte.js`, `rapport-*.js`, `rapport.html` (CSP) | Fiche 7, liste des hôtes |
| `annonce-*.js`, `documents*.js`, `documents.html` (CSP) | Fiche 8, liste des hôtes |
| `session.js`, `compte-formulaire.js`, `connexion*.js`, `menu-compte.js`, `compte-suppression.js`, `retour-google.*` ; fonctions `deletion_status`, `delete_account`, `my_photos` | Fiches 1 et 2, stockage du navigateur |
| `config.js` : projet Supabase, contact, prix ; `contact.js` ; hébergeur ou durée de la boîte de contact | Hôtes, responsable, fiche 11, CGV |
| `localStorage` ou `sessionStorage`, où que ce soit ; `auto-refresh.js`, `sw.js` | Politique, « Ce qui reste dans votre navigateur » |
| Nouveau service, nouvelle police, nouvelle bibliothèque | Hôtes, destinataires, politique |
| `DROITS.md` | Lignes « Accès » |
| Une durée, une suppression automatique (`erase_expired_requests`) | Lignes « Durée », « Effacement » et « Écarts », politique, `diagnostic.html` |
| `tarifs.*`, `commande.*`, `guichet.js`, `rapport-verrou.js` | Fiche 9, CGU (faux guichet), CGV |
| `mesure.js`, `posthogKey`, version de posthog-js, réglages du projet PostHog | Fiche 10, CSP, politique (mesure d'audience) |
| `paypal` dans `config.js`, `paiement.*`, `supabase/` ; un crédit, un paiement, une vente réelle | [paypal.md](paypal.md) à reprendre ici, CGV entières |

Le contrôle de `just check` ne voit que les hôtes écrits en toutes lettres et les
tables : une nouvelle colonne, une durée ou un hôte construit par morceaux restent à
relire à la main.

## Écarts connus, à traiter

1. Droits exercés par e-mail seulement, sans procédure écrite : qui répond, comment vérifier l'identité, suivi du délai d'un mois.
2. Fichiers photo effacés à la main : à trois mois, rien ne les efface seul.
3. Adresses e-mail non vérifiées ; comptes de l'équipe supprimés à la main.
4. E-mail gardé dans les commentaires de la roadmap après la suppression du compte.
5. Durées à décider : comptage, mesure d'audience, roadmap, comptes inactifs, sauvegardes, messages reçus.
6. Contrats à signer ou confirmer : Supabase, PostHog, GitHub, Google (Gmail compris), Anthropic.
7. Les trois écarts de droits de DROITS.md (experts et admins non distingués).
8. Hors du site, sans fiche : les entretiens menés par l'équipe (notes gardées hors du
   dépôt, comptes rendus publiés avec un prénom).

## À faire valider par un juriste

Responsable du traitement et rôles (article 26 ou 28) ; base légale de chaque fiche,
dont l'accord coché pour les photos ; intérêt légitime (comptage, connexions, roadmap) ;
durées ; transferts hors UE ; personnes visibles sur les photos ou citées dans un
document ; besoin d'une analyse d'impact ; mineurs ; procédure en cas de violation de
données et de demande de droits.

## Historique

| Date | Version du site | Changement |
|---|---|---|
| 29 novembre 2026 | suivant la 0.1.74 | Fiche 11 : mise en relation proposée aussi sur l'accueil (encart), sans logement ; aucune donnée ni stockage en plus |
| 29 novembre 2026 | suivant la 0.1.69 | Profil retiré : le choix n'est plus demandé ni gardé (fiches 7 et 10 comme avant la 0.1.68). L'ancienne valeur, clé `profil`, est effacée à la prochaine visite par `fraicheur.js` |
| 29 novembre 2026 | suivant la 0.1.64 | Profil acheteur ou propriétaire, demandé avant la recherche : une clé dans le navigateur (fiche 7), rien d'envoyé ; hors des clics, des cartes de chaleur et de l'enregistrement (fiche 10) |
| 29 novembre 2026 | suivant la 0.1.54 | Menu du compte : à son ouverture, bibliothèque Supabase et nombre de ses analyses (fiche 4) ; masqué dans les enregistrements de visite (fiche 10). Aucune donnée ni stockage en plus |
| 29 novembre 2026 | suivant la 0.1.57 | Fiche 11 : mise en relation proposée aussi dans le rapport (encart) ; aucune donnée ni stockage en plus |
| 29 novembre 2026 | suivant la 0.1.54 | Fiche 11 : e-mail préparé, évaluation du bien ; aucune donnée collectée en plus par le site |
| 29 novembre 2026 | suivant la 0.1.52 | Bandeau « À savoir » : liens vers cinq sources publiques, aucun appel avant le clic ; aucune donnée ni stockage en plus |
| 29 novembre 2026 | suivant la 0.1.51 | Prix à l'essai : 1, 3 ou 10 rapports à 1,99, 4,99 et 9,99 €, au lieu de 1, 2 ou 3 à 32,99, 43,98 et 59,97 €. Mesures des offres (fiches 9 et 10) sans comparaison possible d'un prix à l'autre. Aucune donnée en plus |
| 29 novembre 2026 | suivant la 0.1.43 | Paiement préparé refait avec PayPal, non activé : aucune donnée en plus |
| 29 novembre 2026 | suivant la 0.1.44 | HTTPS imposé sur previo.immo, écart levé ; publication par GitHub Actions ; aucune donnée en plus |
| 29 novembre 2026 | suivant la 0.1.43 | Fiche 7 : Google Maps reçoit l'adresse du logement, au clic sur la carte du bien, au lieu de sa position |
| 29 novembre 2026 | suivant la 0.1.43 | Fiche 11 : e-mails préparés (devis, mise en relation avec un expert, objets) ; aucune donnée collectée en plus par le site |
| 29 novembre 2026 | suivant la 0.1.41 | Fiche 11 : adresse de contact ouverte (boîte Gmail), messages reçus ; aucune donnée collectée en plus par le site |
| 29 novembre 2026 | suivant la 0.1.40 | Adresse previo.immo : http le temps du certificat, stockages de l'ancienne adresse ; pages de renvoi `/site/…` qui n'envoient rien ; publication par GitHub Actions (même hébergeur) ; aucune donnée en plus |
| 29 novembre 2026 | suivant la 0.1.37 | Fiche 7 : vue 3D du rapport (IGN, MapLibre par jsDelivr), lien Google Maps |
| 29 novembre 2026 | suivant la 0.1.31 | Fenêtre de connexion : arrêt de l'enregistrement de visite (fiche 10) ; analyse demandée enregistrée dès la connexion (fiche 4). Aucune donnée ni stockage en plus ; rechargement automatique retiré, sa place gardée dans la page aussi |
| 29 novembre 2026 | suivant la 0.1.31 | Paiement préparé, non activé : aucune donnée en plus |
| 29 novembre 2026 | suivant la 0.1.30 | Fiche 6 : heure du passage d'une carte En cours |
| 29 novembre 2026 | suivant la 0.1.28 | Nom Previo ; responsable, région des serveurs et accords à signer précisés, aucune donnée en plus |
| 29 novembre 2026 | suivant la 0.1.26 | Fiches 1 et 2 : suppression de son compte, photos comprises |
| 29 novembre 2026 | suivant la 0.1.24 | Fiches 2 et 3 : demandes et avis effacés automatiquement à trois mois, pas encore les fichiers photo |
| 29 novembre 2026 | suivant la 0.1.21 | Fiche 10 : mesure d'audience PostHog ; fiche 9 complétée |
| 29 novembre 2026 | suivant la 0.1.19 | Fiche 9 : aperçu, tarifs et faux guichet |
| 29 novembre 2026 | suivant la 0.1.17 | Création : huit fiches, hôtes, règle de mise à jour |
