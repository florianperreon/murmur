# Concurrents directs en France : services numériques qui aident un acquéreur à évaluer les risques d'un bien avant l'achat (état au 28/11/2026)

Conventions de lecture :
- Chaque fait renvoie à un identifiant de source (C01…C47), détaillé dans `data/sources/concurrents-directs.csv`. Les pages sont sauvegardées localement sous le préfixe correspondant.
- Chaque affirmation porte un statut : **fait**, **estimation** ou **hypothèse**, avec une confiance **élevée**, **moyenne** ou **faible**. « Déclaratif » signale un chiffre annoncé par l'éditeur lui-même.
- La grille complète (60 lignes, une par acteur ; complétée et reclassée le 28/11 après l'atelier offre, colonnes `classe_vs_diagnostic` et `famille_vs_diagnostic`) est dans `data/grilles/grille_concurrents.csv`.
- Limite de méthode : les prix et les offres ont été relevés sur les sites des éditeurs le 28/11/2026, sans test des produits. Plusieurs portails (SeLoger, Leboncoin, PAP, Figaro Immobilier, Meilleurs Agents) et Callendar bloquent les téléchargements automatiques (HTTP 403 ou Cloudflare). Pour ces sites, la note s'appuie sur des extraits ou des sources secondaires.
- Une source pivot est le comparatif de 12 outils publié par Clairbien et relevé le 24/11/2026 ([C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier)). Clairbien est lui-même l'un des acteurs comparés, d'où un biais possible. Chaque prix tiré de ce comparatif a été recoupé, autant que possible, avec la page de l'éditeur.

## Cartographie : qui sont les acteurs, et lesquels approfondir ?

### Takeaway
Fin 2026, le marché n'est pas vide : il est **saturé de micro-outils B2C apparus en 2025-2026**. Une vingtaine de sites et d'extensions recombinent les mêmes données publiques (DVF, DPE ADEME, Géorisques, PLU) en un rapport gratuit ou vendu entre 1 et 29 €. À côté, on trouve trois familles anciennes : un acteur B2B réglementaire installé (Preventimmo/Septeo, pour les notaires et diagnostiqueurs), l'expertise humaine avant achat (IZYMO via MAIF, architectes, entre 590 et 890 € environ) et les portails, qui se contentent du minimum légal. Les cinq acteurs les plus proches de l'idée sont **Habiscope, Terva, Clairbien, ImmoLeaks et VerifMonAchat**.

### Cited Findings
**Familles d'acteurs (fait, élevée, sauf mention contraire)**

1. **Références publiques gratuites**
   - Géorisques et ERRIAL : générateur gratuit de l'état des risques ([C01](https://errial.georisques.gouv.fr/)).
   - Go-Rénove du CSTB : fiche bâtiment ([C43](https://gorenove.fr/)).
   - Registre national des copropriétés ([C44](https://www.registre-coproprietes.gouv.fr/)).
   - DVF et Observatoire DPE de l'ADEME ([C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier)).
2. **Générateur d'ERP et données réglementaires B2B** : Preventimmo, aujourd'hui sous Septeo. Il annonce « 5 000 clients » (déclaratif) et cible les notaires, diagnostiqueurs et agents. Il fournit ERP, ERPS, ENSA et documents d'urbanisme, avec une garantie de responsabilité « jusqu'à 5 M€ par dossier » ([C02](https://www.preventimmo.fr/), [C02](https://www.septeo.com/en/products-and-services/notary-urban-planning-risk-statements-preventimmo)).
3. **Rapports à l'adresse**
   - Clairbien, Score Adresse, ClaireAdresse et EnCasa sont gratuits.
   - Terralyse coûte 9,90 €, Fonciris 14,99 € et Hartemont 29 € ([C03](https://score-adresse.fr/), [C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier), [C05](https://terralyse.fr/), [C15](https://fonciris.fr/pricing), [C34](https://hartemont.fr/), [C35](https://encasa.site/), [C36](https://claireadresse.fr/)).
4. **Scores climatiques**
   - ClimaScore donne un score gratuit et vend un rapport 9,90 € ([C06](https://climascore.fr/rapport/tarifs)).
   - Callendar propose une application gratuite et des études ([C42](https://reporterre.net/33-000-logements-vendus-malgre-les-risques-d-erosion-et-de-submersion)).
   - Munich Re offre un « Location Risk Snapshot » gratuit pour les adresses françaises, qui sert à générer des contacts B2B ([C22](https://www.munichre.com/rmp/en/resources/free-report-france.html)).
5. **Analyse d'annonce, à partir du lien ou via une extension** : Habiscope, Terva (ex-Arpent), Score-Immo, ImmoLeaks, CotImmo, Immo AnalyZe, Vrai Bien, Revelio Immo, AddressImmo, L'Acquéreur ([C31](https://habiscope.com/), [C32](https://terva.fr/), [C33](https://score-immo.fr/), [C13](https://immoleaks.fr/), [C37](https://cotimmo.fr/), [C38](https://immoanalyze.fr/), [C39](https://vraibien.fr/), [C11](https://chromewebstore.google.com/detail/revelio-immo/ioikbbkgcdmdcgpbiciceljjmnlhifog), [C12](https://addressimmo.fr/), [C10](https://www.jaimelesstartups.fr/analyse-annonce-immobiliere-gratuite/)).
6. **Analyse IA des documents du vendeur** (PV d'AG, pré-état daté, diagnostics) : VerifMonAchat dès 4,90 € et Tomoia ([C07](https://verifmonachat.fr/tarifs/), [C08](https://tomoia.fr/)). Keyzia en est la version pro ([C09](https://keyzia.fr/)).
7. **Expertise humaine avant achat**
   - IZYMO, partenaire de la MAIF, avec une remise pour les sociétaires ([C20](https://www.maif.fr/habitation/expert-avant-achat-immo)).
   - Construires, architectes en Île-de-France, avec des tarifs de 590 à 890 € selon sa page ([C40](https://www.construires.fr/expertise-batiment/expertise-avant-achat-immobilier/)).
8. **Quartier et environnement**
   - Kel Quartier couvre 43 000 quartiers et communes ([C18](http://www.kelquartier.com/)).
   - Ville Idéale publie des avis d'habitants depuis 2012 ([C19](https://www.ville-ideale.fr/)).
   - ClaireAdresse, EnCasa et ImmoLeaks affichent des données de bruit et de nuisances ([C36](https://claireadresse.fr/), [C35](https://encasa.site/), [C13](https://immoleaks.fr/)).
9. **Données B2B pour banques et assureurs** : PriceHubble, qui cible banques, courtiers, assureurs et agents dans toute l'Europe, avec des données de risque inondation ([C23](https://www.pricehubble.com/fr/)).
10. **Portails** : SeLoger, Leboncoin, Bien'ici, PAP, Figaro Immobilier et Meilleurs Agents (voir la section dédiée).

**Choix des 5 acteurs approfondis**
- **Habiscope** : c'est l'offre la plus complète. Elle couvre la copropriété (registre et lecture des PV d'AG, même scannés), les travaux chiffrés à partir des photos, l'offre conseillée, la check-list de visite et la mise à jour après la visite ([C31](https://habiscope.com/)).
- **Terva** : coût réel, offre à viser et « contre-visite » à partir des documents du vendeur ([C32](https://terva.fr/), [C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier)).
- **Clairbien** : son slogan, « le bien au clair avant l'offre », correspond presque mot pour mot au positionnement visé. Il ajoute une déclinaison B2B2C pour les agents ([C04](https://clairbien.fr/), [C04](https://clairbien.fr/pro)).
- **ImmoLeaks** : risques, plus des nuisances que les autres ne couvrent pas (odeurs d'élevage, vent dominant, eau relevée par satellite), à 13,27 € le rapport ([C13](https://immoleaks.fr/)).
- **VerifMonAchat** : référence de l'analyse IA de la santé d'une copropriété ([C07](https://verifmonachat.fr/)).
- **Incumbent à surveiller** : Preventimmo, pour le canal notaires et diagnostiqueurs ([C02](https://www.preventimmo.fr/)).

### Inferences
- **Hypothèse, confiance moyenne** : l'idée « rapport de risques à l'adresse » n'est plus différenciante en soi. La barrière à l'entrée est quasi nulle, puisque les données sont publiques sous Licence Ouverte. Plusieurs sites semblent avoir été créés en 2025-2026 :
  - ClimaScore a un SIREN commençant par 109, signe d'une immatriculation récente ([C06](https://climascore.fr/professionnels)) ;
  - Hartemont a un RCS 932… ([C34](https://hartemont.fr/)) ;
  - Revelio Immo compte 11 utilisateurs ([C11](https://chromewebstore.google.com/detail/revelio-immo/ioikbbkgcdmdcgpbiciceljjmnlhifog)).
- **Hypothèse, confiance moyenne** : la différenciation possible porte sur trois points :
  - l'interprétation et la conséquence financière, c'est-à-dire ce que le risque coûte et ce qu'il faut négocier ;
  - l'intégration des documents du vendeur (copropriété, diagnostics) avant l'offre ;
  - un niveau de garantie ou d'engagement que les outils purement data n'offrent pas, puisqu'ils déclinent tous leur responsabilité ([C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier), [C13](https://immoleaks.fr/), [C07](https://verifmonachat.fr/)).

### Gaps
- Aucune donnée de traction fiable (utilisateurs, chiffre d'affaires, levées) n'a été trouvée pour les micro-outils B2C. Les seuls chiffres sont déclaratifs :
  - Score Adresse : « 840+ » abonnés à sa newsletter ([C03](https://score-adresse.fr/)) ;
  - VerifMonAchat : « des centaines d'acquéreurs » ([C07](https://verifmonachat.fr/)) ;
  - Revelio Immo : 11 utilisateurs ([C11](https://chromewebstore.google.com/detail/revelio-immo/ioikbbkgcdmdcgpbiciceljjmnlhifog)).
- Les éditeurs de Score Adresse, Habiscope, Terva, Score-Immo, EnCasa, ClaireAdresse et CotImmo n'ont pas été identifiés : pas de mentions légales lues.
- Pappers Immobilier ([C17](https://immobilier.pappers.fr/)) n'a pas pu être analysé, car sa page est rendue en JavaScript.

## Qui vend des rapports de risques à l'adresse (ERP, rapports, scores climatiques), et à quels clients ?

### Takeaway
L'état des risques réglementaire est **gratuit via ERRIAL**. Le marché payant de l'ERP est donc un marché **B2B de la conformité**, avec Preventimmo pour les notaires, diagnostiqueurs et agents. Côté acheteur, les rapports et les scores sont soit gratuits, soit vendus entre 9,90 et 29 €. Les scores climatiques avancés (Callendar, Munich Re, PriceHubble) se vendent aux **entreprises, assureurs et banques**, pas aux particuliers.

### Cited Findings
- **ERRIAL, outil public gratuit** : il génère l'état des risques à partir d'une adresse ou d'une parcelle (fait, élevée) ([C01](https://errial.georisques.gouv.fr/), [C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier)).
- **Mention Géorisques obligatoire dans les annonces** depuis le 1er janvier 2023, quel que soit le support : décret n° 2022-1289, article R125-25 (fait, élevée) ([C04](https://clairbien.fr/guide/annonce-immobiliere-mention-georisques)).
- **Changements réglementaires de 2025-2026 selon C04** (fait rapporté, confiance moyenne, non vérifié sur Légifrance) :
  - l'état des risques intègre le débroussaillement (OLD) depuis 2025 ;
  - la carte des argiles a changé le 1er juillet 2026 ([C04](https://clairbien.fr/guide/annonce-immobiliere-mention-georisques)).
  - Un site commercial non identifié, vu seulement dans un résumé de recherche, affirme que cette carte classe désormais 55 % de l'Hexagone en exposition moyenne ou forte (hypothèse, faible : chiffre à vérifier auprès du BRGM ou de Géorisques).
- **Preventimmo, l'incumbent B2B des notaires**
  - Clients : notaires, diagnostiqueurs et professionnels de l'immobilier, avec « 5 000 clients » (fait déclaratif, moyenne) ([C02](https://www.preventimmo.fr/)).
  - Produits : ERP, ERPS, ENSA, documents d'urbanisme et base réglementaire (OLD, DPU, PPR, radon) ([C02](https://www.preventimmo.septeo.com/notre-data)).
  - Fonctionnement : commande intégrée aux logiciels des notaires, « jusqu'à 30 minutes gagnées par dossier », garantie de responsabilité jusqu'à 5 M€ par dossier, outils IA pour notaires ([C02](https://www.septeo.com/en/products-and-services/notary-urban-planning-risk-statements-preventimmo)).
  - Historique : la marque évoque une activité « depuis 2010 » ([C02](https://www.preventimmo.septeo.com/notre-data)). La presse attribuait à Kinaxia plus de 300 000 états par an, sans date connue (fait ancien, faible) ([C49](https://www.lejournaldesentreprises.com/article/avec-kinaxia-linformation-du-risque-souvre-au-grand-public-10718)).
  - Prix : aucun tarif public, la page /tarifs redirige vers /notre-data (fait, élevée) ([C02](https://www.preventimmo.septeo.com/notre-data)).
- **Rapports à l'adresse pour particuliers** (fait, élevée, prix du 24-28/11/2026)

  | Outil | Prix | Contenu | Sources |
  |---|---|---|---|
  | Clairbien | Gratuit, PDF contre email | 17 sources | [C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier) |
  | Score Adresse | Gratuit | Score sur 100 et marge de négociation | [C03](https://score-adresse.fr/) |
  | ClaireAdresse | Gratuit | 11 dimensions | [C36](https://claireadresse.fr/) |
  | EnCasa | Gratuit, 3 analyses par jour | — | [C35](https://encasa.site/) |
  | Terralyse | Analyse foncière 9,90 € | — | [C05](https://terralyse.fr/) |
  | Fonciris | 14,99 € le rapport, 19,99 € les 3 ; Pass 14,99 €/mois ; Pro 39,99 €/mois ; Foncier 99 €/mois | — | [C15](https://fonciris.fr/pricing), [C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier) |
  | Hartemont | 29 € le rapport ; Pro 149 €/mois pour 15 rapports, 12 € au-delà, en marque blanche | 18 sources, 22 catégories | [C34](https://hartemont.fr/), [C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier) |

- **ClimaScore, score climatique**
  - Offre : deux étiquettes de A à G (risques aujourd'hui et climat 2050) et 5 dimensions. Le score est gratuit, le rapport complet coûte 9,90 € en paiement unique (fait, élevée) ([C06](https://climascore.fr/rapport/tarifs)).
  - Offre pro : rapports à son nom dès 4,50 €, API dès 29 €/mois (puis 99 et 299 €/mois), étude d'une liste d'adresses dès 490 €, connexion gratuite aux assistants IA (fait, élevée) ([C06](https://climascore.fr/professionnels)).
  - Il se déclare « indépendant des assureurs » et n'utilise que des données publiques sous Licence Ouverte Etalab ([C06](https://climascore.fr/)).
- **Callendar** : la start-up a publié avec l'association Conséquences une étude estimant à environ 33 000 le nombre de biens achetés entre 2020 et 2024 alors qu'ils sont exposés à l'érosion ou à la submersion avant 2050 (fait rapporté, élevée sur l'existence de l'étude) ([C42](https://reporterre.net/33-000-logements-vendus-malgre-les-risques-d-erosion-et-de-submersion)). Elle proposerait une application gratuite par adresse (fait rapporté par un résumé de recherche, confiance moyenne, site inaccessible) ([C14](https://www.callendar.tech/)).
- **Munich Re** : « Location Risk Snapshot » gratuit sur demande pour une adresse en France métropolitaine, portant sur le retrait-gonflement des argiles, la chaleur et la montée des eaux. C'est une porte d'entrée vers sa plateforme B2B (fait, élevée) ([C22](https://www.munichre.com/rmp/en/resources/free-report-france.html)).
- **PriceHubble** : cible les banques, courtiers, assureurs et agents en Europe, France comprise, avec des signaux de risque comme l'inondation (fait, moyenne) ([C23](https://www.pricehubble.com/fr/)).
- **Expertise humaine sur le bâtiment, canal assureur** : la MAIF propose l'expert avant achat d'IZYMO, avec une visite et un rapport écrit qui chiffre le coût de remise en état « avant de faire votre offre d'achat », et une remise pour les sociétaires (fait, élevée) ([C20](https://www.maif.fr/habitation/expert-avant-achat-immo)).

### Inferences
- **Hypothèse, élevée** : la conformité réglementaire (l'ERP) est un marché B2B déjà occupé, avec une intégration logicielle chez les notaires et une garantie de responsabilité. Ce n'est pas l'endroit où entrer.
- **Estimation, moyenne** : chez les particuliers, le prix de référence d'un rapport de données est fixé entre **0 et 29 €**. Aucun rapport de données à l'adresse vendu plus de 29 € à un particulier n'a été trouvé.
- **Hypothèse, moyenne** : les clients qui paient vraiment pour du risque sont les pros, via abonnement (Hartemont, Fonciris, ClimaScore) ou via les assureurs et les banques (Munich Re, PriceHubble, MAIF/IZYMO).

### Gaps
- Le prix unitaire et le volume actuel de Preventimmo ne sont pas connus.
- Les autres générateurs d'ERP payants pour particuliers n'ont pas été recensés : la recherche n'a pas fait remonter les sites « état des risques en ligne » à 10-40 €, alors qu'ils existent probablement (hypothèse).
- Aucun produit B2B2C bancaire du type « score risque remis à l'emprunteur » n'a été identifié en France.

## Quelles proptechs proposent audit pré-achat, checklist, dossier acquéreur, assistant de visite ou analyse IA d'annonce ou de diagnostics ? Lancements et fermetures 2023-2026 ?

### Takeaway
L'analyse d'annonce par IA est **le segment le plus encombré**, avec au moins 10 outils, presque tous lancés en 2025-2026 et vendus entre 1 et 7 € l'analyse. Habiscope et Terva vont déjà jusqu'à la check-list de visite, au chiffrage des travaux et à la lecture des documents de copropriété. Aucune fermeture d'outil acheteur n'a été trouvée sur 2023-2026. On observe en revanche un changement de marque (Arpent devenu Terva) et des difficultés chez les proptechs transactionnelles (Hosman en redressement).

### Cited Findings
- **Habiscope** (fait, élevée)
  - Fonctionnement : à partir d'un lien, d'un texte ou de captures d'écran, il retrouve « l'adresse exacte » avec un niveau de confiance et affiche les ventes réelles de l'immeuble et la copropriété (lots, syndic, mandat, aides publiques).
  - Documents : « Vos PV d'AG, diagnostics et règlement, même scannés, sont lus et comparés à l'annonce. »
  - Travaux et visite : travaux chiffrés à partir des photos, rentabilité, check-list de visite. « L'IA relit vos constats, vos notes et vos photos, et met à jour travaux et offre » après la visite ([C31](https://habiscope.com/)).
  - Prix : aperçu gratuit, 1 analyse offerte, puis 4,90 €, 19 € les 10, 39 € les 30. Le Pro est à 49 €/mois pour 50 analyses (0,98 €/analyse), avec des paliers dégressifs jusqu'à 0,60 €. L'extension fonctionne sur Chrome, Edge, Brave et Opera ([C31](https://habiscope.com/), [C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier)).
  - Prudence affichée : les montants de travaux sont « des ordres de grandeur à confirmer par des devis » ([C31](https://habiscope.com/)).
- **Terva** (fait, élevée)
  - Fonctionnement : « relit l'annonce ligne à ligne » à partir d'un lien Leboncoin, SeLoger, PAP ou Bien'ici. Il chiffre le coût réel (notaire, travaux à partir des photos, énergie), compare aux ventes DVF et propose une « offre à viser ».
  - Il fournit aussi une check-list de visite et une « contre-visite » à partir des documents du vendeur, en croisant 20 bases publiques.
  - Prix : première analyse offerte, puis 6,99 €, 27,99 € les 5, ou 79,99 €/mois pour 25 analyses. Une version à la marque des agences est en « phase pilote ».
  - Arpent a été renommé Terva : arpent.immo redirige vers terva.fr ([C32](https://terva.fr/), [C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier)).
- **Autres analyseurs d'annonce** (fait, élevée sauf mention)
  - Score-Immo : 2,99 € à 19,99 €, abonnement de 29 à 79 €/mois, application iOS ([C33](https://score-immo.fr/), [C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier)).
  - Vrai Bien : 10 analyses pour 4,99 €, pass 90 jours à 29,99 € ([C39](https://vraibien.fr/), [C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier)).
  - Immo AnalyZe : bêta gratuite, 50 annonces par mois ([C38](https://immoanalyze.fr/)).
  - CotImmo : gratuit ([C37](https://cotimmo.fr/)).
  - AddressImmo : jetons de 4,90 à 24,90 €, veille pour agences dès 49 €/mois ([C12](https://addressimmo.fr/)).
  - Revelio Immo : extension gratuite, 11 utilisateurs ([C11](https://chromewebstore.google.com/detail/revelio-immo/ioikbbkgcdmdcgpbiciceljjmnlhifog)).
  - La fiche Chrome Web Store de Revelio liste aussi ImmoClair et ConformImmo comme extensions similaires ([C11](https://chromewebstore.google.com/detail/revelio-immo/ioikbbkgcdmdcgpbiciceljjmnlhifog)).
  - L'Acquéreur : gratuit, cible prioritaire les primo-accédants, « levée de fonds prévue » (confiance faible) ([C10](https://www.jaimelesstartups.fr/analyse-annonce-immobiliere-gratuite/)).
- **Analyse IA des documents** (fait, élevée sauf mention)
  - VerifMonAchat analyse PV d'AG, pré-état daté, diagnostics et audits énergétiques en « moins de 2 minutes ». Les prix de lancement sont de 4,90 € l'analyse, 14,90 € les 3 et 24,90 € les 6, contre des prix barrés de 9,90, 24,90 et 39,90 €. Pas d'abonnement, « satisfait ou remboursé ». Un témoignage cite un mandataire comme utilisateur ([C07](https://verifmonachat.fr/)).
  - Tomoia : « conçu pour vous, pas pour les notaires ». Il lit diagnostics, PV, charges et offres de prêt, avec une offre pro. Ses prix ne sont pas lisibles (confiance moyenne) ([C08](https://tomoia.fr/)).
  - Keyzia : espace de travail IA pour agents, investisseurs, banques et assureurs, incubé au in'li LAB (confiance faible) ([C09](https://keyzia.fr/)).
- **Assistants de recherche IA liés aux agents** : Kazaki fait de la recherche en langage naturel, avec DVF, DPE et risques via l'API Géorisques. Il est gratuit et transmet les demandes de contact aux agences. L'agent peut voir l'activité de l'acheteur si celui-ci l'accepte (fait, moyenne) ([C30](https://www.kazaki.fr/)).
- **Expertise humaine, contre-visite** : Construires (architectes, Île-de-France) annonce une visite de 1 h 30 à 3 h, un rapport chiffré sous 7 jours et une intervention sous 72 h, avec des tarifs de 590 à 890 € (fait, moyenne) ([C40](https://www.construires.fr/expertise-batiment/expertise-avant-achat-immobilier/)).
- **Fermetures et difficultés**
  - Hosman, néo-agence, a été placée en redressement judiciaire en septembre 2024, puis en est sortie en 2025 avec environ 50 salariés (fait, moyenne). C'est un contexte, pas un concurrent ([C46](https://www.mysweetimmo.com/2025/08/29/immobilier-hosman-sort-du-redressement-judiciaire-et-vise-lequilibre-en-2025/)).
  - Aucune fermeture d'un outil d'analyse de risques pour acquéreurs n'a été trouvée ([C45](https://www.maddyness.com/secteur/proptech/)).
- **Levées de fonds** : aucune levée n'a été identifiée chez les outils acheteurs. Les levées proptech visibles concernent des acteurs adjacents :
  - Zefir lève 15 M€ (fait, moyenne) ([C45](https://www.maddyness.com/secteur/proptech/)) ;
  - Check & Visit lèverait 12,5 M€ selon Maddyness en juin 2026 (non vérifié dans la page téléchargée ; hypothèse, faible). C'est un réseau B2B de 450 experts ([C41](https://checkandvisit.com/fr/)).

### Inferences
- **Hypothèse, moyenne** : la vague de 2025-2026 s'explique par la baisse du coût de l'IA générative et par l'ouverture des données (DPE ADEME, DVF, API Géorisques). Ces outils sont probablement des projets de petites équipes autofinancées : aucune levée, prix plancher, extensions gratuites.
- **Hypothèse, moyenne** : la course au prix bas (0,60 à 7 € l'analyse) montre que la valeur perçue d'une analyse automatisée est faible, ou que ces acteurs n'ont pas encore trouvé de clients prêts à payer.
- **Estimation, faible** : il est probable que plusieurs de ces micro-outils disparaissent d'ici 2027. Aucune preuve à ce jour.

### Gaps
- Aucune donnée d'usage pour Habiscope, Terva, Score-Immo ou Vrai Bien (nombre d'avis sur l'App Store ou le Chrome Web Store non relevé, sauf pour Revelio).
- Les dates de lancement exactes ne sont pas connues.
- Aucune source n'a été trouvée sur des fermetures entre 2023 et 2025, par exemple d'anciens services d'inspection pré-achat.

## Les portails (SeLoger, Leboncoin, Bien'ici, Meilleurs Agents, PAP, Figaro Immobilier) affichent-ils risques, DPE ou bâtiment ?

### Takeaway
Les portails affichent **le minimum légal** : le DPE avec ses classes, la date et les dépenses d'énergie, et la mention textuelle renvoyant à Géorisques. Aucun ne propose de score de risque, d'information sur la copropriété ou d'estimation de travaux intégrés, d'après ce qui a pu être vérifié. Ce vide est exploité par les extensions de navigateur qui se greffent sur leurs pages.

### Cited Findings
- **Leboncoin**
  - Champs DPE structurés : classes énergie et GES, date du diagnostic, dépenses d'énergie estimées et année de référence, mention « Logement à consommation énergétique excessive » pour les classes F et G, consommation en énergie finale pour les DPE établis depuis le 1er janvier 2023.
  - Depuis le 1er janvier 2025, il refuse les annonces de location de logements classés G.
  - Sa page d'aide ne parle ni de Géorisques ni de copropriété (fait, élevée) ([C26](https://assistance.leboncoin.info/hc/fr/articles/4402989516818-Le-DPE-pour-les-annonces-de-location-ou-vente-immobili%C3%A8re)).
- **Mention Géorisques** : obligatoire dans toute annonce soumise à l'état des risques, quel que soit le support. Selon Clairbien, certains portails tronquent les textes (fait, élevée pour l'obligation ; moyenne pour la troncature) ([C04](https://clairbien.fr/guide/annonce-immobiliere-mention-georisques)).
- **SeLoger**
  - Un relevé relayé par la presse indique que 33 % des annonces de location sur des plateformes comme SeLoger ne mentionnaient pas le DPE, et 54 % à Paris. SeLoger renvoie la responsabilité aux annonceurs (fait rapporté, moyenne) ([C25](https://www.journaldeleconomie.fr/loubli-du-dpe-dans-les-annonces-immobilieres-une-pratique-a-risques/)).
  - SeLoger publie une page « data-dpe » (contenu non récupéré) et des guides éditoriaux gratuits sur les PV d'AG et la contre-visite ([C25](https://edito.seloger.com/conseils-d-experts/acheter/acheter-copropriete-qu-faut-scruter-pv-d-ag-article-22188.html)).
- **Bien'ici** : carte 3D. Il afficherait écoles, commerces, transports et espaces verts autour du bien (fait pour la carte 3D, élevée ; moyenne pour les points d'intérêt, source secondaire) ([C24](https://www.bienici.com/)).
- **Meilleurs Agents** : contenus éditoriaux sur l'impact des risques climatiques sur la valeur et le crédit. Aucune fonctionnalité produit « risques » n'a été trouvée (hypothèse, faible) ([C21](https://edito.meilleursagents.com/conseils-d-experts/investir/risques-climatiques-pesent-valeur-de-logement-article-19972.html)).
- **Extensions qui se greffent sur les portails** : Terva (Leboncoin, SeLoger), Habiscope, Immo AnalyZe (SeLoger, Logic-Immo, Bien'ici, Leboncoin, PAP), Revelio Immo et AddressImmo. Elles ajoutent l'adresse probable, le DPE réel, les risques et le prix comparé aux ventes DVF (fait, élevée) ([C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier), [C11](https://chromewebstore.google.com/detail/revelio-immo/ioikbbkgcdmdcgpbiciceljjmnlhifog), [C12](https://addressimmo.fr/)).

### Inferences
- **Hypothèse, moyenne** : les portails n'ont pas intérêt à afficher des signaux négatifs. Leurs clients payants sont les agences et les vendeurs, et un score de risque visible pourrait faire baisser le prix ou faire fuir des acheteurs. Ce conflit d'intérêts structurel ouvre une place à un acteur « côté acheteur ».
- **Hypothèse, faible** : le risque concurrentiel principal reste qu'un portail, par exemple du groupe Aviv (SeLoger, Meilleurs Agents), ajoute gratuitement un module « risques Géorisques » à ses annonces. Le coût de développement est faible, puisque les données sont publiques.

### Gaps
- L'affichage réel des annonces SeLoger, PAP, Figaro Immobilier et Meilleurs Agents n'a pas pu être vérifié (blocage 403 ou Cloudflare). Il faudrait un contrôle manuel dans un navigateur.

## Quels services notent le quartier et l'environnement (bruit, pollution, nuisances) ?

### Takeaway
Deux générations coexistent. Les anciens sites d'avis à l'échelle de la ville ou du quartier (Kel Quartier, Ville Idéale) sont gratuits et financés par l'audience. Les nouveaux rapports à l'adresse (ClaireAdresse, EnCasa, ImmoLeaks, ClimaScore) intègrent bruit, air et nuisances à partir des cartes publiques. ImmoLeaks est le seul repéré à traiter les **odeurs** et l'**eau relevée par satellite**.

### Cited Findings
- **Kel Quartier** : avis et statistiques sur plus de 43 000 quartiers et communes (fait, élevée) ([C18](http://www.kelquartier.com/)).
- **Ville Idéale** : avis d'internautes sur les villes depuis 2012 (fait, élevée) ([C19](https://www.ville-ideale.fr/)).
- **ClaireAdresse** : gratuit, onze dimensions, dont sécurité, écoles, transports, air et bruit (routier, ferroviaire, lignes haute tension) (fait, élevée) ([C36](https://claireadresse.fr/), [C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier)).
- **EnCasa** : écoles, transports et bruit dans un rapport gratuit (fait, élevée) ([C35](https://encasa.site/)).
- **ImmoLeaks** : bruit et odeurs, par exemple « Élevage porcin de grande taille à 730 m du bien. Le vent porte ses odeurs vers le bien 13 % du temps », et « Eau relevée par satellite sur 88 % du terrain » (fait, élevée, exemples de rapports) ([C13](https://immoleaks.fr/)).
- **ClimaScore** : dimension « environnement » et îlot de chaleur urbain (fait, élevée) ([C06](https://climascore.fr/)).
- **Données publiques sous-jacentes** : cartes de bruit (Bruitparif en Île-de-France) et Atmo. Aucun produit acheteur propre n'a été identifié chez eux (hypothèse, moyenne).

### Inferences
- **Hypothèse, moyenne** : les nuisances locales qu'on ne voit pas lors d'une visite en journée (élevages, installations classées, bruit nocturne, chantiers prévus au PLU) restent le facteur le moins bien couvert. C'est un angle de différenciation crédible, qu'ImmoLeaks a déjà commencé à occuper.

### Gaps
- La traction de Kel Quartier et de Ville Idéale n'est pas connue.
- Aucune offre de mesure du bruit sur place (capteur, application de mesure pendant la visite) n'a été recherchée ni trouvée.

## Modèles économiques observés : lesquels fonctionnent, lesquels échouent ?

### Takeaway
On observe cinq modèles :
1. le paiement à l'acte B2C à prix bas (1 à 29 €) ;
2. le freemium qui pousse vers un abonnement pro en marque blanche (agents, mandataires, chasseurs) ;
3. le B2B réglementaire intégré aux logiciels (notaires) ;
4. le B2B2C via les assureurs (expertise humaine) ;
5. la licence de données et l'API pour banques et assureurs.

Seuls les modèles B2B (Preventimmo, PriceHubble, Munich Re) montrent des signes de solidité. Côté B2C, rien ne prouve qu'un modèle fonctionne. **Le glissement de presque tous les acteurs B2C vers une offre pro en marque blanche** suggère que le B2C seul ne suffit pas.

### Cited Findings
- **Paiement à l'acte B2C** (fait, élevée)
  - Analyse d'annonce : Habiscope de 0,60 à 4,90 €, Score-Immo de 2,99 €, Terva de 6,99 € ([C31](https://habiscope.com/), [C33](https://score-immo.fr/), [C32](https://terva.fr/)).
  - Rapports de risques ou de documents : ClimaScore 9,90 €, Terralyse 9,90 €, ImmoLeaks 13,27 €, Fonciris 14,99 €, Hartemont 29 € ([C06](https://climascore.fr/rapport/tarifs), [C05](https://terralyse.fr/), [C13](https://immoleaks.fr/), [C15](https://fonciris.fr/pricing), [C34](https://hartemont.fr/)).
  - Analyse de documents : VerifMonAchat de 4,90 à 24,90 € ([C07](https://verifmonachat.fr/)).
- **Glissement vers le B2B2C en marque blanche** (fait, élevée)
  - Clairbien Pro : 29 € HT/mois, rapport gratuit pour le client de l'agent, en liste d'attente ([C04](https://clairbien.fr/pro)).
  - Habiscope Pro : 49 €/mois ([C31](https://habiscope.com/)).
  - Hartemont Pro : 149 €/mois ([C34](https://hartemont.fr/)).
  - Terva : marque blanche pour agences en pilote ([C32](https://terva.fr/)).
  - Fonciris Pro : 39,99 €/mois ([C15](https://fonciris.fr/pricing)).
  - ClimaScore : rapports à son nom dès 4,50 € ([C06](https://climascore.fr/professionnels)).
  - AddressImmo : veille pour agences dès 49 €/mois ([C12](https://addressimmo.fr/)).
  - Score-Immo Premium : 79 €/mois avec logo ([C33](https://score-immo.fr/)).
- **B2B réglementaire** : Preventimmo, avec 5 000 clients déclarés, une intégration logicielle et une garantie de responsabilité (fait déclaratif, moyenne) ([C02](https://www.preventimmo.fr/)).
- **B2B2C assureur** : la MAIF oriente ses sociétaires vers IZYMO avec une remise (fait, élevée) ([C20](https://www.maif.fr/habitation/expert-avant-achat-immo)).
- **Licence de données et API**
  - API ClimaScore à 29, 99 et 299 €/mois ([C06](https://climascore.fr/professionnels)).
  - Fonciris : 100 crédits d'API par mois inclus dans l'offre Pro et un serveur MCP ([C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier)).
  - PriceHubble pour banques et assureurs ([C23](https://www.pricehubble.com/fr/)).
  - Munich Re, avec un rapport gratuit comme appât commercial ([C22](https://www.munichre.com/rmp/en/resources/free-report-france.html)).
- **Gratuit financé par l'audience** : Score Adresse affiche des liens vers un réseau de sites sans rapport (fortune-celebrites.fr, significations-reves.fr), ce qui ressemble à un modèle SEO et publicitaire (fait sur les liens, élevée ; modèle = hypothèse, moyenne) ([C03](https://score-adresse.fr/)).
- **Mise en relation avec des artisans de rénovation** : aucun acteur acheteur n'a été vu en train de monétiser explicitement des leads vers des artisans (fait négatif, confiance moyenne). Kazaki transmet les leads aux agences ([C30](https://www.kazaki.fr/)).

### Inferences
- **Hypothèse, moyenne** : le B2C pur à l'acte fonctionne mal. Les signaux sont les prix de lancement barrés (VerifMonAchat), les analyses offertes à l'inscription (Terva, Habiscope) et la bascule générale vers des abonnements pros.
- **Hypothèse, moyenne** : le canal le plus prometteur pour monétiser un rapport acheteur est le **B2B2C**. Les candidats sont :
  - les **agents et mandataires**, qui offrent le rapport à leur acquéreur pour gagner en crédibilité. Le témoignage de mandataire de VerifMonAchat va dans ce sens ([C07](https://verifmonachat.fr/)) ;
  - les **courtiers et banques** au moment du financement ;
  - les **assureurs** pour la prévention, sur le modèle MAIF/IZYMO.
- **Hypothèse, faible** : la mise en relation avec des artisans à partir des travaux détectés est un modèle observé ailleurs (Effy, Hellio, côté rénovation) mais pas encore branché sur l'analyse pré-achat. C'est un espace à tester, avec un risque de conflit d'intérêts dans le chiffrage.

### Gaps
- Aucun chiffre d'affaires public n'a été trouvé pour les acteurs B2C.
- Aucun échec documenté d'un modèle précis n'a été trouvé.

## Lacunes : quels segments et quels moments sont mal servis ?

### Takeaway
Le moment **« entre la première visite et l'offre »**, avec une synthèse engageante des risques, des travaux et de la copropriété, reste mal servi. Les outils de données interviennent au stade de l'annonce, les outils de documents après réception du dossier (souvent à la promesse), et l'expertise humaine coûte cher et demande des délais. Les acheteurs **à distance** et les **acheteurs en maison individuelle hors des grandes villes** semblent les moins équipés.

### Cited Findings
- **Au stade de l'annonce, avant la visite** : la plupart des outils partent du lien de l'annonce ou de l'adresse (fait, élevée) ([C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier)). ImmoLeaks se présente comme « Vérifiez une annonce immobilière avant de visiter » ([C13](https://immoleaks.fr/)).
- **Après réception des documents** : les PV d'AG des 3 dernières années sont dus par le vendeur. VerifMonAchat et Tomoia analysent ces documents (fait, élevée) ([C48](https://www.pretto.fr/offre-achat/comment-faire-offre-achat/pv-ag/), [C07](https://verifmonachat.fr/), [C08](https://tomoia.fr/)). Seul Habiscope relie explicitement les documents et les constats de visite à une offre conseillée ([C31](https://habiscope.com/)).
- **Engagement et responsabilité**
  - Tous les outils de données déclinent leur responsabilité : « ne remplace ni une expertise… ni votre notaire » ([C13](https://immoleaks.fr/), [C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier), [C07](https://verifmonachat.fr/)).
  - Seule l'expertise humaine produit un rapport qui engage son auteur, à 590-890 € et avec un délai de 72 h plus 7 jours (fait, élevée) ([C40](https://www.construires.fr/expertise-batiment/expertise-avant-achat-immobilier/), [C20](https://www.maif.fr/habitation/expert-avant-achat-immo)).
- **Segments ciblés explicitement**
  - Primo-accédants : L'Acquéreur ([C10](https://www.jaimelesstartups.fr/analyse-annonce-immobiliere-gratuite/)).
  - Investisseurs locatifs, avec des modules de rentabilité : Habiscope, Immo AnalyZe, EnCasa ([C31](https://habiscope.com/), [C38](https://immoanalyze.fr/), [C35](https://encasa.site/)).
  - Pros et institutionnels : Hartemont ([C34](https://hartemont.fr/)).
  - Aucun outil ne cible explicitement l'**acheteur à distance** (expatrié, mutation, achat dans une autre région) (fait négatif, moyenne).
- **Couverture géographique** : Clairbien couvre la France métropolitaine seulement, ClaireAdresse inclut l'outre-mer, CotImmo exclut l'Alsace-Moselle (fait, élevée) ([C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier)).

### Inferences
- **Hypothèse, moyenne** : l'espace libre se situe entre le rapport de données à 0-29 €, non engageant, et l'expertise à 600-900 €, lente. Il pourrait être occupé par un service hybride, données plus relecture humaine ou visite à distance accompagnée, livré en moins de 48 heures avant l'offre.
- **Hypothèse, moyenne** : l'acheteur à distance est le segment le plus susceptible de payer, puisqu'il ne peut ni visiter plusieurs fois ni observer le quartier. Il n'est servi par personne de façon spécifique.
- **Hypothèse, faible** : les acheteurs de maisons individuelles en zone d'argiles ou d'incendie sont exposés aux risques les plus coûteux et les moins visibles (fissures, OLD), alors que les outils sont pensés pour la copropriété urbaine ou les données de prix.

### Gaps
- Aucune donnée quantitative n'a été trouvée sur le moment où l'acheteur obtient réellement les PV d'AG et les diagnostics (avant ou après l'offre).
- Aucune étude n'a été trouvée sur la satisfaction des acheteurs ou les « mauvaises surprises » après l'achat.

## Éléments pour ou contre H5 (sources publiques gratuites peu connues ou peu utilisées) et H6 (consentement à payer 50-200 € avant l'offre)

### Takeaway
**H5** est plausible mais **non démontrée** : aucun sondage sur la connaissance de Géorisques, de l'ERP, du PLU ou de DVF n'a été trouvé. Les indices sont indirects : de nombreux acteurs fondent leur offre sur le reconditionnement de ces sources, et 33 000 achats ont été réalisés en zone d'érosion ou de submersion. **H6** est **plutôt contredite pour un rapport de données** : aucun acteur ne vend plus de 29 €, et la tendance est à la gratuité. Elle reste **à tester pour un service à valeur ajoutée humaine**, positionné sous l'expertise à 590-890 €.

### Cited Findings
**H5**
- **Indice pour** (fait, élevée sur l'existence de l'étude ; moyenne sur l'interprétation) : environ 33 000 biens ont été achetés entre 2020 et 2024 malgré une exposition au recul du trait de côte ou à la submersion avant 2050 ([C42](https://reporterre.net/33-000-logements-vendus-malgre-les-risques-d-erosion-et-de-submersion)). Ce chiffre ne prouve pas l'ignorance : les acheteurs peuvent avoir accepté le risque.
- **Indice pour** (fait, élevée) : plus de 15 outils privés se présentent comme une façon de consulter en un seul rapport des données publiques gratuites ([C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier)). Clairbien publie un guide pour chaque source publique (ERRIAL, cadastre, observatoire DPE, Go-Rénove, RNIC, Remonter le temps) ([C04](https://clairbien.fr/)), ce qui laisse penser que ces sources sont méconnues ou difficiles à utiliser (hypothèse, moyenne).
- **Indice contre ou nuance** (fait, élevée) : la mention Géorisques est obligatoire dans les annonces depuis 2023 et l'état des risques doit être remis dès la première visite ([C04](https://clairbien.fr/guide/annonce-immobiliere-mention-georisques)). L'information est donc exposée à l'acheteur, mais rien ne mesure qu'il la lit.
- **Signal d'attention croissante aux risques** (fait rapporté, moyenne, échantillons parfois non précisés) :
  - un tiers des moins de 35 ans déclarent éviter les zones exposées aux incendies, contre 18 % des plus âgés (Capital, août 2026) ;
  - selon un baromètre du déménagement (2 003 personnes, avril-mai 2026), 54 % sont prêts à revoir un critère de leur logement face aux fortes chaleurs ;
  - 17 % de ceux qui ont déménagé depuis dix ans citent le changement climatique ([C29](https://www.leconseilpatrimoine.fr/actualites/immobilier/tendance-immobilier/jeunes-acheteurs-zones-risque/)).

**H6**
- **Contre, pour un rapport de données** (fait, élevée) :
  - le prix public le plus élevé pour un rapport à l'adresse est 29 € (Hartemont) ;
  - la médiane observée se situe autour de 5 à 15 € ;
  - plusieurs acteurs sérieux sont entièrement gratuits (Clairbien, Score Adresse, ClaireAdresse, EnCasa) ([C34](https://hartemont.fr/), [C04](https://clairbien.fr/guide/outils-verifier-bien-immobilier)).
- **Contre** (fait, élevée) : VerifMonAchat a ramené ses prix de 9,90-39,90 € à 4,90-24,90 € comme « prix de lancement ». Habiscope descend à 0,60 € l'analyse en volume ([C07](https://verifmonachat.fr/), [C31](https://habiscope.com/)).
- **Pour, pour un service humain** (fait, moyenne) : des acheteurs paient 590 à 890 € pour une contre-visite d'expert ([C40](https://www.construires.fr/expertise-batiment/expertise-avant-achat-immobilier/)). Un grand assureur juge ce service assez utile pour le proposer avec une remise ([C20](https://www.maif.fr/habitation/expert-avant-achat-immo)).
- **Argument de valeur affiché par les acteurs** (déclaratif, faible) : VerifMonAchat met en avant « Évitez une erreur à 20 000 € pour 4,90 € » et un témoignage de renégociation de 12 000 € grâce à un ravalement voté à 35 000 € ([C07](https://verifmonachat.fr/)). ClimaScore cite des coûts d'inondation de 16 300 € en moyenne ([C06](https://climascore.fr/rapport/tarifs)). L'enjeu financier est réel, mais les acteurs n'arrivent pas à le convertir en prix.

### Inferences
- **Hypothèse, moyenne** : H6 à 50-200 € n'est **crédible que si l'offre ne ressemble pas aux rapports automatisés**, avec par exemple une relecture par un expert, un appel, un chiffrage engageant ou une visite à distance. Sans ces éléments, la concurrence gratuite fixe le prix de référence entre 0 et 15 €.
- **Hypothèse, moyenne** : une variante B2B2C reste possible, avec 50 à 200 € payés par un agent, un courtier ou un assureur pour son client, ou inclus dans un service plus large. Cela se rapproche des 29-149 €/mois observés chez les pros.
- **Hypothèse, moyenne** : H5 est probablement vraie en termes d'usage, mais elle ne suffit pas comme proposition de valeur : plus de 15 acteurs l'exploitent déjà, gratuitement pour certains.

### Gaps
- Aucun sondage n'a été trouvé sur la connaissance ou l'usage de Géorisques, d'ERRIAL, du PLU ou de DVF par les acquéreurs. Il faudrait le mesurer par une enquête primaire, ou en demandant ses statistiques de fréquentation au ministère ou au BRGM.
- Aucune étude n'a été trouvée sur le consentement à payer pour une analyse avant l'offre. Il faudrait le tester, par exemple avec une page de pré-vente à 49, 99 et 149 €.
- Les taux de conversion du gratuit vers le payant chez les acteurs existants ne sont pas publics.
