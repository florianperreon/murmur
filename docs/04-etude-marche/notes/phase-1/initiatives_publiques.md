# Initiatives publiques, réglementation et données ouvertes qui informent l'acheteur sur les risques d'un bâtiment (France, état au 28/11/2026)

> Convention : chaque fait renvoie à son identifiant de source (P01…P58, voir `data/sources/initiatives-publiques.csv`). Chaque ligne porte une étiquette **[fait]**, **[estimation]** ou **[hypothèse]** et une confiance **(haute / moyenne / faible)**. « En vigueur » et « annoncé » sont distingués explicitement. Les fichiers bruts sont dans `data/raw/initiatives-publiques/`, et les jeux de données sont listés dans `jeux_de_donnees.csv`.

### Vue d'ensemble : ce que l'acheteur reçoit, et quand

| Moment | Ce que l'acheteur reçoit (en vigueur) | Source |
|---|---|---|
| Annonce | Mention obligatoire « Les informations sur les risques auxquels ce bien est exposé sont disponibles sur le site Géorisques » | P02 |
| 1re visite | État des risques (ERP), s'il existe une visite | P02 |
| Offre d'achat | **Aucun document obligatoire** n'est rattaché à l'offre. L'offre est souvent faite dès la 1re visite | P41 |
| Promesse / compromis | DDT complet annexé (DPE, audit si E/F/G, amiante, plomb, élec, gaz, termites, assainissement, ERP, bruit, CIL) ; étude géotechnique (terrain à bâtir en zone argile) ; mention mérule | P01, P10, P23 |
| Acte authentique | Le DDT y est annexé à défaut de promesse. Le CIL est « transmis à l'acquéreur lors de toute mutation » | P01, P28 |

---

## 1. Dossier de diagnostic technique (DDT) : contenu, date de remise, limites

### Takeaway
Le DDT regroupe jusqu'à 11 documents. Il n'est exigible qu'**à la promesse** (ou à l'acte), donc **après l'offre d'achat**, qui n'est encadrée par aucune obligation d'information. Seuls l'ERP (à la 1re visite) et le renvoi vers Géorisques dans l'annonce arrivent avant l'offre. La fiabilité du DPE reste contestée.

### Cited Findings
- **[fait] (haute)** Liste du DDT pour une vente (maison ou appartement), selon service-public (vérifié le 07/03/2025) — [P01](https://www.service-public.fr/particuliers/vosdroits/F10798) :
  - DPE ;
  - audit énergétique si l'étiquette est E, F ou G (maison, monopropriété) ;
  - CREP plomb si le bien est antérieur au 01/01/1949 ;
  - amiante si le permis est antérieur au 01/07/1997 ;
  - électricité et gaz si l'installation a plus de 15 ans ;
  - assainissement non collectif, ou collectif sur certains territoires ;
  - termites en zone sous arrêté préfectoral ;
  - état des risques en zone à risques ;
  - diagnostic bruit en zone d'exposition au bruit d'un aéroport ;
  - carnet d'information du logement (CIL) si le permis ou la déclaration préalable a été déposé à partir du 01/01/2023.
- **[fait] (haute)** « Le propriétaire vendeur doit joindre le DDT à la promesse de vente ou à l'acte de vente. » La promesse ou l'acte doit aussi indiquer le risque de **mérule** dans les zones sous arrêté, et la surface privative (loi Carrez) pour un lot de copropriété — [P01](https://www.service-public.fr/particuliers/vosdroits/F10798).
- **[fait] (haute)** L'audit énergétique « doit figurer dans le dossier de vente en complément du DPE ». Il comprend des scénarios de travaux pour atteindre la classe B, leurs coûts et les aides mobilisables. Il est valable 5 ans — [P10](https://www.ecologie.gouv.fr/sites/default/files/documents/Vente%20immobili%C3%A8re%202025.pdf).
- **[fait] (moyenne)** Enquête UFC-Que Choisir de 2022 : 34 DPE réalisés sur 7 maisons. Les étiquettes d'un même bien varient selon le diagnostiqueur, parfois de 3 classes, et certaines recommandations de travaux sont absurdes. Une enquête de *60 millions de consommateurs* (mai 2022) allait dans le même sens — [P42](https://www.batiweb.com/actualites/immobilier/diagnostic-de-performance-energetique-dpe-sa-fiabilite-remise-en-question-40981).
- **[fait] (haute)** Le DPE change de base de calcul sans travaux : coefficient électricité de 2,3 à 1,9 au 01/01/2026, puis à 1,7 au 01/01/2027. Les DPE réalisés jusqu'au 31/12/2026 restent valables et pourront être mis à jour gratuitement sur l'Observatoire DPE-Audit de l'ADEME — [P39](https://www.ecologie.gouv.fr/presse/dpe-audits-energetiques-publication-larrete-abaissant-facteur-conversion-lelectricite-17-1er).
- **[fait] (moyenne)** Selon une avocate citée par Que Choisir, les acquéreurs sont « fréquemment obligés de faire une offre d'achat immédiatement après leur première visite » — [P41](https://www.quechoisir.org/enquete-immobilier-l-etape-cruciale-de-l-avant-contrat-n104591/).

### Inferences
- **[hypothèse] (haute)** Le DDT est conçu pour protéger juridiquement la transaction (garantie des vices, nullité, baisse de prix), pas pour éclairer la décision d'achat. Il arrive après l'engagement moral (l'offre) et au moment où le délai de rétractation commence (voir P02 sur le report de ce délai si l'ERP manque). C'est une fenêtre courte pour faire analyser des documents techniques.
- **[hypothèse] (haute)** Plusieurs angles morts relèvent du périmètre réglementaire et non d'une erreur des diagnostiqueurs. Le DDT ne couvre pas la structure (fissures, charpente, toiture), l'humidité hors mérule, les réseaux enterrés, la conformité des travaux, ni l'état réel des parties communes. Ce sont des opportunités produit (pré-diagnostic avant offre, lecture vulgarisée du DDT, check-list visite).
- **[hypothèse] (moyenne)** Les reclassements du DPE (2026, 2027) rendent les étiquettes difficiles à comparer d'une annonce à l'autre. Un service qui « normalise » l'étiquette à la règle en vigueur répond à un besoin.

### Gaps
- Je n'ai trouvé aucune statistique officielle sur le délai réel entre réception du DDT et signature. Aucune non plus sur la part des acquéreurs qui le lisent.
- Je n'ai pas retrouvé de contrôle officiel récent (DGALN, COFRAC) sur la fiabilité des DPE post-2021. Je n'ai pas non plus vérifié une enquête UFC postérieure à 2022.
- Je n'ai pas sourcé dans cette session l'obligation d'afficher l'étiquette DPE et l'estimation des coûts d'énergie dans l'annonce. Elle est connue mais à vérifier.

---

## 2. État des risques (ERP), Géorisques et ERRIAL

### Takeaway
L'ERP est le seul document remis **avant l'offre** (1re visite), il est gratuit et pré-rempli par ERRIAL. Mais il ne couvre que les **zonages réglementaires** : PPR, sismicité, radon, trait de côte, débroussaillement, et l'historique CatNat indemnisé du bien. Il ne couvre pas l'aléa argile hors PPR, ni la remontée de nappe ou l'inondation hors PPRI. Géorisques est très fréquenté : 8 M de visiteurs et 4,7 M de rapports en 2024.

### Cited Findings
- **[fait] (haute)** L'ERP est obligatoire si le bien est situé dans l'un de ces secteurs — [P02](https://www.service-public.fr/particuliers/vosdroits/F12239), vérifié le 28/09/2026 :
  - périmètre d'un PPRT, d'un PPRN ou d'un PPRM approuvé ou prescrit ;
  - zone de sismicité 2 à 5 ;
  - zone à potentiel radon de niveau 3 ;
  - zone exposée au recul du trait de côte (PLU ou carte de préfiguration) ;
  - zone soumise aux obligations légales de débroussaillement.
- **[fait] (haute)** Contenu de l'ERP — [P02](https://www.service-public.fr/particuliers/vosdroits/F12239) :
  - extrait graphique et règlement du PPR, et si des travaux prescrits ont été réalisés ;
  - fiches sismique et radon ;
  - horizon d'exposition au recul du trait de côte ;
  - liste des arrêtés CatNat **ayant donné lieu à indemnisation** pour le bien ;
  - depuis la réforme, en cas de sinistre sécheresse indemnisé, la liste des travaux non réalisés figurant dans le rapport d'expertise de l'assureur.
- **[fait] (haute)** Calendrier — [P02](https://www.service-public.fr/particuliers/vosdroits/F12239) :
  - remise « lors de la 1re visite du bien, lorsque cette visite a lieu », puis annexion à la promesse ou à l'acte ;
  - validité de 6 mois ;
  - si l'ERP n'est pas remis au plus tard à la promesse, le délai de rétractation ne court qu'à partir du lendemain de sa communication ;
  - l'annonce doit renvoyer vers Géorisques.
- **[fait] (haute)** L'ERP est rempli par le **vendeur** via le service en ligne (ERRIAL) ou par un autre moyen conforme à l'art. R125-24 du code de l'environnement — [P02](https://www.service-public.fr/particuliers/vosdroits/F12239).
- **[fait] (haute)** Audience de Géorisques en 2024 : 8 millions de visiteurs, 35 millions de pages vues, 37 % sur smartphone, 4,7 millions de rapports de risques, 1,4 million de rapports Errial, 210 millions d'appels API. Série des visiteurs (graphique) : de 2,26 M en 2018 à 8,2 M en 2024 — [P04](https://www.datagrandest.fr/public/cms/jt-risques-20260604/02_1_20260604_panorama_outils_donnes_georisques.pdf).
- **[fait] (moyenne)** Pour 2023, l'aperçu de recherche indique 3,8 M de rapports de risques et 1,5 M de rapports Errial. Le nombre de rapports Errial baisserait donc légèrement en 2024 — [P04](https://www.datagrandest.fr/public/cms/jt-risques-20260604/02_1_20260604_panorama_outils_donnes_georisques.pdf), lecture graphique à confirmer.
- **[fait] (faible)** Une page data.gouv non datée attribue à ERRIAL « 320 000 visites/an » et « 1 000 000 appels à l'API/an ». Le chiffre est incohérent avec les 1,4 M de rapports de P04 et probablement ancien (ERRIAL a été créé en février 2021) — [P05](https://www.data.gouv.fr/fr/pages/onboarding/errial/).
- **[fait] (haute)** data.gouv dit lui-même qu'ERRIAL permet aux acquéreurs de connaître les risques « en amont de la transmission des documents réglementaires » — [P05](https://www.data.gouv.fr/fr/pages/onboarding/errial/).
- **[fait] (haute)** Géorisques cible trois « univers » : particuliers, collectivités, experts dont les professionnels de l'immobilier. Le « modèle de service 2025-2028 » prévoit une couche « Open Data Premium » et un accès connecté via ProConnect — [P04](https://www.datagrandest.fr/public/cms/jt-risques-20260604/02_1_20260604_panorama_outils_donnes_georisques.pdf). Le contenu exact et la tarification ne sont pas précisés **[annoncé]**.
- **[fait] (haute)** Exemple d'appel API (5 rue Lafayette, Toulouse) : le rapport retourne pour l'adresse « Retrait gonflement des argiles : risque existant – modéré », « Remontée de nappe : risque existant », « Inondation : risque non connu » à l'adresse, alors que le risque existe à l'échelle de la commune. L'API CatNat retourne 50 arrêtés pour Toulouse — [P07](https://www.georisques.gouv.fr/api/v1/resultats_rapport_risque?latlon=1.4442,43.6047).
- **[fait] (haute)** Le rapport Géorisques couvre donc des risques (argile, nappe) qui n'entrent pas dans la liste réglementaire de l'ERP — [P02](https://www.service-public.fr/particuliers/vosdroits/F12239), [P07](https://www.georisques.gouv.fr/api/v1/resultats_rapport_risque?latlon=1.4442,43.6047).
- **[fait] (moyenne)** Étude INSEE (Mauroux, 2018) sur l'introduction de l'IAL en 2006 : pas d'effet sur les prix moyens en zone PPRI. L'effet est négatif et significatif pour les appartements en rez-de-chaussée et les zones peu tendues, « signe que l'ensemble des acheteurs n'étaient pas initialement en information parfaite et complète » — [P32](https://www.insee.fr/fr/statistiques/fichier/3622043/500-501-502_Mauroux_FR.pdf).

### Inferences
- **[hypothèse] (haute)** Il y a un écart entre « information réglementaire » (ERP) et « information utile » (rapport Géorisques). L'acheteur reçoit l'ERP, plus étroit, alors que le rapport Géorisques, plus large, exige une démarche active. Un produit qui fusionne les deux, et les traduit en conséquences (assurance, travaux, revente), comble ce vide.
- **[hypothèse] (moyenne)** L'ERP est rempli par le vendeur, partie intéressée. Rien n'impose qu'il soit lu ni expliqué. Le « daté et signé par l'acquéreur » prouve la remise, pas la compréhension.
- **[estimation] (moyenne)** Ordre de grandeur : environ 4,7 M de rapports de risques par an, pour environ 0,8 à 0,9 M de ventes de logements anciens par an (chiffre à prendre dans les notes « taille de marché »). Une partie notable des acheteurs consulte donc probablement déjà Géorisques. Il faut nuancer H5 (voir section 9).
- **[hypothèse] (moyenne)** L'offre « premium » de Géorisques (2025-2028) pourrait concurrencer ou alimenter une startup. À surveiller.

### Gaps
- Je n'ai trouvé aucune donnée publiée sur le profil des utilisateurs de Géorisques (acheteurs, agents, notaires ou diagnostiqueurs), ni de bilan 2025.
- Je n'ai pas pu vérifier sur la page originale le chiffre « 64 % des habitants en zone inondable n'ont pas conscience de leur exposition », attribué à Géorisques. Je l'écarte.

---

## 3. Loi Climat et Résilience et textes associés : DPE, audit, interdiction de louer, trait de côte, argile

### Takeaway
Plusieurs obligations sont **en vigueur** : audit à la vente pour F/G depuis le 01/04/2023 et pour E depuis le 01/01/2025, G non décent à la location depuis 2025, information sur le trait de côte, étude géotechnique pour les terrains à bâtir en zone argile. Mais le cadre est **instable** : coefficient DPE modifié deux fois (2026, 2027), carte argile élargie en 2026, et un projet de loi logement en CMP le 02/12/2026 dont la version de l'Assemblée **supprime le calendrier d'interdiction de louer**.

### Cited Findings
**Audit énergétique à la vente (en vigueur)**
- **[fait] (haute)** Calendrier de l'audit à la vente : F ou G depuis le 1er avril 2023, E depuis le 1er janvier 2025, D à partir du 1er janvier 2034. L'audit est réalisé par un auditeur qualifié, valable 5 ans, et inclus dans le DDT — [P10](https://www.ecologie.gouv.fr/sites/default/files/documents/Vente%20immobili%C3%A8re%202025.pdf), confirmé par [P01](https://www.service-public.fr/particuliers/vosdroits/F10798) (audit « si l'étiquette énergétique de la maison est E, F ou G »).
- **[fait] (moyenne)** DROM : extension aux logements E à partir du 1er janvier 2028 — [P08](https://www.economie.gouv.fr/particuliers/audit-energetique-obligation-proprietaires-vente-logements-energivores), extrait seulement.
- **[fait] (faible)** Un site commercial (Optimhome) affirme que l'extension à E a été « repoussée ». C'est **contredit** par les sources officielles P10 et P01, qui sont retenues.

**DPE**
- **[fait] (haute)** Le coefficient électricité est de 1,9 depuis le 01/01/2026 (« première révision »). L'arrêté publié le 31/08/2026 le fixe à 1,7 au 01/01/2027, dans le cadre du plan « Électrification des usages » du 23/04/2026. « Aucun logement ne verra son étiquette se dégrader » — [P39](https://www.ecologie.gouv.fr/presse/dpe-audits-energetiques-publication-larrete-abaissant-facteur-conversion-lelectricite-17-1er).
- **[fait] (moyenne)** Selon la presse relayant le ministère, le passage à 1,7 ferait sortir environ 300 000 résidences principales des classes F et G (aperçu de recherche, Moneyvox). Je ne l'ai pas retrouvé dans P39.

**Interdiction de louer (en vigueur, réforme en cours)**
- **[fait] (haute)** En droit en vigueur, le mécanisme passe par la décence (art. 6 de la loi de 1989). Un logement G est non décent depuis le 01/01/2025, F le sera en 2028 et E en 2034. Les loyers des logements F et G sont gelés à la relocation et en cours de bail (art. 17 et 17-1) — [P26](https://kohenavocats.com/projet-de-loi-logement-relouer-logement-classe-g-dpe-ce-qui-reste-interdit/), analyse d'avocat que le cabinet déclare générée par IA, à recouper avec Légifrance.
- **[fait] (haute)** Projet de loi « visant la relance et la décentralisation du logement » (ministre Vincent Jeanbrun) : adopté au Sénat le 08/07/2026, puis à l'Assemblée en 1re lecture le 24/11/2026 (362 voix). Un amendement RN adopté le 17/11 supprime les interdictions de louer les passoires. Le gouvernement « veut revoir la copie », et la CMP est envisagée le 02/12/2026 — [P25](https://www.journaldelagence.com/1414915-projet-de-loi-logement-adopte-par-les-deputes-le-texte-joue-desormais-son-avenir-en-cmp), [P24](https://www.assemblee-nationale.fr/dyn/actualites-accueil-hub/adoption-du-projet-de-loi-visant-la-relance-et-la-decentralisation-du-logement-en-premiere-lecture).
- **[fait] (moyenne)** La version de commission (texte n° 3188) prévoyait plutôt des dérogations à la décence pour des logements G : contrat de travaux avec acompte de 30 %, refus de la copropriété, impossibilité technique. Le gouvernement avançait 700 000 logements remis sur le marché d'ici 2028 — [P26](https://kohenavocats.com/projet-de-loi-logement-relouer-logement-classe-g-dpe-ce-qui-reste-interdit/).

**Recul du trait de côte (en vigueur)**
- **[fait] (haute)** L'ERP doit indiquer, pour un bien en zone exposée, l'horizon d'exposition, les prescriptions, le caractère provisoire du zonage préfiguré et l'éventuelle application des règles de démolition et de remise en état — [P02](https://www.service-public.fr/particuliers/vosdroits/F12239).
- **[fait] (haute)** Limite reconnue par l'État : le dispositif ne concerne « que les communes incluses dans le régime spécifique au recul du trait de côte créé par la loi Climat-Résilience » — [P21](https://www.hauts-de-france.developpement-durable.gouv.fr/IMG/pdf/ial.pdf).
- **[fait] (moyenne)** Un décret du 13/02/2026 ajoute une cinquantaine de communes, volontaires, à la liste. La liste n'est révisée de droit que tous les 9 ans (prochaine en 2031) — [P47](https://www.maire-info.com/risques/recul-du-trait-cote-une-cinquantaine-communes-supplementaires-sajoutent-la-liste-communes-particulierement-menacees-article-30489). Le total de 371 communes ne vient que d'un aperçu de recherche (Weka, Banque des territoires) : confiance moyenne.
- **[fait] (moyenne)** La Cour des comptes (rapport sur le littoral méditerranéen) parle d'un « marché immobilier encore aveugle aux risques », avec plus de 2 000 logements qui pourraient devenir inhabitables d'ici 25 ans — [P46](https://www.quechoisir.org/actualite-erosion-et-inondations-en-mediterranee-la-cour-des-comptes-appelle-a-une-operation-verite-n149052/).

**Argile et étude géotechnique (loi ELAN, en vigueur)**
- **[fait] (haute)** Depuis le 01/10/2020, la vente d'un **terrain non bâti constructible** en zone d'exposition moyenne ou forte au retrait-gonflement des argiles impose une étude géotechnique préalable. Elle est annexée à la promesse ou à l'acte — [P23](https://www.inc-conso.fr/content/la-realisation-detudes-geotechniques-sur-des-sols-argileux), [P22](https://questions.assemblee-nationale.fr/q17/17-11077QE.htm).
- **[fait] (haute)** Le ministère maintient l'obligation (réponse du 02/06/2026). Son champ dépend du caractère constructible du terrain, pas du projet de l'acquéreur — [P22](https://questions.assemblee-nationale.fr/q17/17-11077QE.htm).
- **[fait] (haute)** Nouvelle carte RGA (arrêté du 9/01/2026) : 55 % du territoire hexagonal en exposition moyenne ou forte, contre 48 % en 2020. 10,4 millions de maisons individuelles sont en zone moyenne ou forte (carte 2020). Les secteurs nouvellement classés sont soumis à ELAN à compter du 1er juillet 2026 — [P44](https://www.consultations-publiques.developpement-durable.gouv.fr/IMG/pdf/20251127_note_presentation_projet_arrete_maj_carte_rga_v2.pdf), [P43](https://www.data.gouv.fr/datasets/carte-des-risques-retrait-gonflement-des-argiles-2026).
- **[fait] (haute)** Le risque argile ne figure pas dans la liste des zonages déclenchant l'ERP. Il n'apparaît dans l'ERP que via les CatNat indemnisés ou un éventuel PPR mouvement de terrain — [P02](https://www.service-public.fr/particuliers/vosdroits/F12239).

### Inferences
- **[hypothèse] (haute)** Il y a un trou béant pour la **maison existante** en zone argile. L'étude géotechnique ne vise que les terrains nus. L'acheteur d'une maison des années 1980-2000 en aléa fort ne reçoit aucune information structurée sur la vulnérabilité du bâti (fondations, fissures, sinistres non déclarés). C'est l'opportunité produit la plus nette de ce volet, sur environ 10 M de maisons concernées.
- **[hypothèse] (haute)** L'instabilité réglementaire (coefficients DPE, CMP du 02/12/2026, révisions de cartes) crée un besoin d'interprétation : « ce bien sera-t-il louable en 2028 ? », « quelle étiquette en 2027 ? ». Les investisseurs locatifs sont la cible la plus exposée.
- **[hypothèse] (moyenne)** L'audit énergétique est la seule pièce du DDT qui chiffre des travaux. Une lecture comparative audit / prix demandé est un levier de négociation.

### Gaps
- Le résultat de la CMP du 02/12/2026 et le texte final du projet de loi logement sont **inconnus à la date de la note**.
- Je n'ai trouvé aucun chiffre sur le nombre d'audits réalisés pour des ventes. L'Observatoire DPE-Audit de l'ADEME existe, mais je n'ai pas extrait ce chiffre.
- Je n'ai trouvé aucune évaluation publique (Cour des comptes, CGEDD) de l'efficacité de l'étude géotechnique ELAN.

---

## 4. Copropriété : DTG, PPT, fonds de travaux, pré-état daté, RNIC

### Takeaway
Depuis 2025, toutes les copropriétés de plus de 15 ans doivent avoir un projet de plan pluriannuel de travaux (PPPT) et un fonds de travaux alimenté à au moins 2,5 % du PPT. Ces documents montrent les travaux à venir. Le RNIC est en open data quotidien, mais il contient surtout des données d'identification et de procédures, peu exploitables pour juger l'état d'un immeuble.

### Cited Findings
- **[fait] (haute)** Le PPPT est obligatoire à l'issue d'une période de 15 ans après la réception de l'immeuble — [P18](https://www.justice.fr/fiche/plan-pluriannuel-travaux-ppt-mis-place-coproprietes), mis à jour le 01/01/2025. Calendrier :
  - depuis le 01/01/2023 pour les copropriétés de plus de 200 lots ;
  - depuis le 01/01/2024 pour 51 à 200 lots ;
  - depuis le 01/01/2025 pour 50 lots ou moins.
- **[fait] (haute)** Le PPT porte sur 10 ans. Il s'appuie sur une analyse du bâti, sur le DPE collectif et éventuellement sur le DTG, et doit être actualisé tous les 10 ans. Le syndicat en est dispensé si un DTG ne fait apparaître aucun besoin de travaux sur 10 ans. Le PPPT n'est contraignant qu'après vote en AG — [P18](https://www.justice.fr/fiche/plan-pluriannuel-travaux-ppt-mis-place-coproprietes).
- **[fait] (haute)** Fonds de travaux : cotisation annuelle d'au moins 2,5 % du montant des travaux du PPT adopté. Les sommes restent attachées au lot, mais l'acquéreur peut convenir de les rembourser au vendeur en supplément du prix — [P19](https://www.justice.fr/fiche/fonds-travaux-mis-place-coproprietes).
- **[fait] (haute)** RNIC (Anah) — [P17](https://www.data.gouv.fr/fr/datasets/registre-national-dimmatriculation-des-coproprietes/) :
  - données publiées au titre de l'art. L711-2 CCH : nom, adresse, date de création, nombre et nature des lots, syndic, procédures (art. 29-1 A et 29-1 de la loi de 1965, L615-6 CCH), arrêtés d'insalubrité ou de péril ;
  - Licence Ouverte 2.0, CSV d'environ 450 Mo ;
  - **mise à jour quotidienne depuis avril 2026**.

### Inferences
- **[hypothèse] (haute)** Les documents de copropriété (PPT, PV d'AG, carnet d'entretien, fonds de travaux) sont riches mais volumineux et techniques. L'acheteur d'appartement les reçoit à la promesse. Un « résumé du risque financier copropriété » (travaux votés et à venir, appels de fonds probables, impayés, procédures) est une opportunité claire, et le RNIC peut servir de premier filtre avant visite (procédures, péril).
- **[hypothèse] (moyenne)** Le PPT n'étant contraignant qu'après vote, un acheteur peut recevoir un PPPT non adopté. Le statut du document compte autant que son contenu.

### Gaps
- Je n'ai pas obtenu de source dans cette session pour le **pré-état daté** et la liste des documents de l'art. L721-2 CCH à annexer à la promesse. Les pages ANIL et justice.fr testées renvoient une erreur 404. Il faut vérifier sur Légifrance.
- Je n'ai trouvé aucune donnée sur le taux réel d'adoption des PPT, ni sur le taux d'immatriculation au RNIC.
- Le DTG (loi ALUR) n'a pas été documenté au-delà de son rôle dans P18.

---

## 5. Carnet d'information du logement (CIL) et passeport numérique du bâtiment

### Takeaway
Le CIL est obligatoire depuis 2023 pour le neuf et la rénovation énergétique, et il est transmis à l'acquéreur. Mais il ne décolle pas dans l'existant : 210 745 carnets en 3 ans, dont 95 % dans le neuf. La transposition du « passeport de rénovation » européen (EPBD) n'est pas documentée à ce jour.

### Cited Findings
- **[fait] (haute)** Le CIL a été créé par la loi Climat et Résilience (art. 167). Il est obligatoire pour les constructions et pour les rénovations ayant une incidence significative sur la performance énergétique, dont le permis ou la déclaration préalable a été déposé depuis le 01/01/2023. Il est établi par le propriétaire à partir des informations fournies par les professionnels au plus tard à la réception des travaux. Il contient les matériaux, les équipements et la performance énergétique — [P27](https://www.anil.org/aj-carnet-dinformation-du-logement/), [P28](https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000046812227).
- **[fait] (haute)** « Le carnet d'information est transmis à l'acquéreur lors de toute mutation du logement. » Service-public l'inclut dans la liste du DDT — [P28](https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000046812227) (extrait), [P01](https://www.service-public.fr/particuliers/vosdroits/F10798).
- **[fait] (moyenne)** Observatoire de l'Association des opérateurs de CIL (2e édition, mai 2026) : 210 745 CIL numériques créés depuis 2023, 95 % pour des logements neufs, 73,6 % pour des appartements. Le titre parle d'un « échec dans l'existant » — [P38](https://monimmeuble.com/actualite/carnet-dinformation-du-logement-percee-dans-le-neuf-echec-dans-lexistant), [P37](https://www.batiweb.com/actualites/immobilier/le-bilan-contraste-du-carnet-d-information-du-logement-apres-3-ans-d-obligation-48717).
- **[fait] (moyenne)** La directive EPBD révisée impose un passeport de rénovation (échéance 2026). En France, l'audit énergétique réglementaire en tient lieu de fait, et le CIL en est une déclinaison — [P29](https://build-up.ec.europa.eu/fr/resources-and-tools/articles/anticipation-du-passeport-de-renovation-en-france-avant-lecheance).

### Inferences
- **[hypothèse] (haute)** Il n'existe pas de « carnet de santé » du logement ancien, alors que l'ancien représente l'essentiel des transactions. Reconstituer l'historique d'un bien (travaux, sinistres CatNat, DPE successifs via l'ADEME, permis via le GPU) est une opportunité, d'autant que l'obligation légale n'y parvient pas.
- **[hypothèse] (moyenne)** Les opérateurs de CIL (Qualitel Solutions, Mon Suivi Logement, etc.) sont des concurrents ou partenaires potentiels à étudier côté « concurrents directs ».

### Gaps
- Je n'ai trouvé aucune source sur l'état de la **transposition française de l'EPBD** (passeport de rénovation, échéance mai 2026) au 28/11/2026.
- Je n'ai trouvé aucun chiffre sur la proportion de ventes où un CIL est effectivement transmis.

---

## 6. Données ouvertes : réutilisabilité par une startup

### Takeaway
Le socle est **très favorable à une startup** : presque tout est en Licence Ouverte 2.0 (réutilisation commerciale libre avec mention de la source), avec des API sans clé testées avec succès le 28/11/2026 (Géorisques, ADEME, BDNB, API Carto GPU et cadastre). Les limites sont la couverture (DVF hors Alsace-Moselle, GPU incomplet), la volumétrie (BDNB France 40-52 Go) et les règles de non-réidentification sur DVF.

### Cited Findings
- **[fait] (haute)** **DVF (DGFiP)** — [P13](https://www.data.gouv.fr/fr/datasets/demandes-de-valeurs-foncieres/) :
  - Licence Ouverte 2.0, semestriel (dernière livraison le 12/10/2026), de 2021-S2 à 2026-S1 ;
  - territoire métropolitain et DOM « à l'exception de l'Alsace, de la Moselle et de Mayotte » ;
  - contient des données personnelles : l'art. R112 A-3 du LPF interdit la réidentification.
  - **DVF géolocalisées (Etalab)** : CSV UTF-8, de 2020-S2 à 2026-S1, mises à jour en avril et en octobre.
- **[fait] (haute)** **DVF+ (Cerema)** : Licence Ouverte v2, formats gpkg et csv, accessible aussi via le portail « API données foncières » — [P14](https://datafoncier.cerema.fr/donnees/autres-donnees-foncieres/dvfplus-open-data).
- **[fait] (haute)** **DPE ADEME (dpe03existant)** — [P11](https://data.ademe.fr/datasets/dpe03existant) :
  - 16 091 409 DPE au 25/11/2026, Licence Ouverte 2.0, mise à jour hebdomadaire ;
  - API data-fair ;
  - champs adresse BAN, étiquettes, déperditions par poste, coûts, qualité d'isolation et `id_rnb` (lien avec le Référentiel national des bâtiments).
- **[fait] (haute)** **BDNB (CSTB)** — [P12](https://bdnb.io/), [P52](https://www.data.gouv.fr/fr/datasets/base-de-donnees-nationale-des-batiments/) :
  - plus de 32 millions de bâtiments et plus de 400 indicateurs, issus du croisement d'une vingtaine de bases publiques (BD Topo, fichiers fonciers, BAN…) ;
  - Licence Ouverte 2.0, semestrielle ; le millésime 2026-02.b (23/09/2026) ajoute risques d'inondation, audits énergétiques, îlots de chaleur et vulnérabilité RGA des maisons ;
  - export France de 40 à 52 Go, extractions départementales et API open ;
  - l'échantillon API de Toulouse renvoie aléa argile « Fort », aléa sismique, parcelle et propriétaire personne morale.
- **[fait] (haute)** **Géorisques** : API v1 interrogeable sans clé (rapport de risques par coordonnées, CatNat). 210 M d'appels API en 2024 — [P07](https://www.georisques.gouv.fr/api/v1/resultats_rapport_risque?latlon=1.4442,43.6047), [P04](https://www.datagrandest.fr/public/cms/jt-risques-20260604/02_1_20260604_panorama_outils_donnes_georisques.pdf). **[annoncé]** Une offre « Open Data Premium » et ProConnect est prévue en 2025-2028 (P04).
- **[fait] (haute)** **Carte RGA 2026** : Licence Ouverte 2.0, PMTiles (122 Mo) sur data.gouv, shapefile par département sur Géorisques, France hexagonale — [P43](https://www.data.gouv.fr/datasets/carte-des-risques-retrait-gonflement-des-argiles-2026).
- **[fait] (haute)** **Géoportail de l'urbanisme** : 12 810 documents d'urbanisme et 88 937 actes de servitudes d'utilité publique publiés. L'API Carto GPU (`zone-urba`) renvoie en GeoJSON la zone PLU d'un point — [P15](https://www.geoportail-urbanisme.gouv.fr/).
- **[fait] (haute)** **Cadastre (PCI / Etalab)** : Licence Ouverte 2.0, trimestriel, France entière sauf Strasbourg et quelques communes voisines. Formats EDIGEO et DXF (PCI), GeoJSON et Shapefile (Etalab). API Carto cadastre — [P51](https://www.data.gouv.fr/fr/datasets/plan-cadastral-informatise/), [P16](https://cadastre.data.gouv.fr/datasets/cadastre-etalab).
- **[fait] (haute)** **RNIC** : voir section 4 — [P17](https://www.data.gouv.fr/fr/datasets/registre-national-dimmatriculation-des-coproprietes/).

### Inferences
- **[hypothèse] (haute)** La barrière n'est pas l'accès à la donnée mais son **assemblage à l'adresse et sa traduction** pour un non-expert. La BDNB fait déjà une partie du croisement : un MVP peut s'appuyer sur BDNB + Géorisques + DPE ADEME + GPU + DVF sans coût de licence.
- **[hypothèse] (moyenne)** Ce socle ouvert profite aussi aux concurrents. L'avantage concurrentiel devra venir de l'interprétation, de la confiance (neutralité) et du moment d'intervention (avant l'offre), pas de la donnée.
- **[hypothèse] (moyenne)** Pour DVF, l'affichage de ventes individuelles est permis, mais tout croisement qui réidentifie des personnes est interdit. Il faut cadrer juridiquement cet usage.

### Gaps
- Je n'ai pas vérifié les quotas ni les conditions d'usage (CGU, limite de débit) des API Géorisques, BDNB et ADEME.
- La couverture effective du GPU, c'est-à-dire la part des communes dont le PLU est publié, n'est pas chiffrée ici.

---

## 7. Conseil gratuit (ANIL/ADIL, France Rénov') et dispositifs locaux (permis de louer)

### Takeaway
Le conseil public gratuit existe et il est apprécié, mais il est marginal sur l'achat : 44 765 consultations « accession » en 2024, contre environ 430 000 sur les rapports locatifs. France Rénov' est orienté travaux. Le permis de louer s'étend (726 communes en mars 2026), sans base nationale ouverte.

### Cited Findings
- **[fait] (haute)** Réseau ANIL/ADIL en 2025 : 840 000 consultations, 92 départements couverts, plus de 1 300 lieux d'accueil. 99 % des 22 976 répondants à l'enquête de satisfaction saluent la compétence des conseillers — [P30](https://www.anil.org/actualites-evenements/details/decouvrez-les-chiffres-cles-2025-du-reseau-anil-adil/).
- **[fait] (haute)** Répartition 2024 des consultations ANIL/ADIL — [P48](https://www.anil.org/actualites-evenements/50-ans-du-reseau-anil-adil/) :

  | Thème | Consultations |
  |---|---|
  | Rapports locatifs | 430 507 |
  | Rénovation | 141 838 |
  | Mal-logement | 86 190 |
  | Accession à la propriété | **44 765** |
  | Copropriété | 41 817 |
  | Urbanisme et voisinage | 26 826 |

- **[fait] (haute)** En 2025, les ADIL ont réalisé plus de 26 000 consultations sur l'urbanisme, le droit notarial et le voisinage — [P31](https://www.anil.org/actualites-evenements/details/urbanisme-voisinage-construction-quelles-questions-ont-preoccupe-les-menages-en-2025/).
- **[fait] (haute)** France Rénov' en 2024 : 662 390 ménages conseillés et 10 millions de visites sur le site. Le réseau compte 589 Espaces Conseil selon l'aperçu de recherche — [P58](https://www.corse.developpement-durable.gouv.fr/IMG/pdf/chiffres_cles_de_l_anah_2024.pdf).
- **[fait] (moyenne)** Permis de louer (loi ALUR, art. L635-1 CCH) : 726 communes en mars 2026, soit +25 % par rapport à 2023, d'après une étude Maslow.immo. 58 % sont en zones B2/C — [P53](https://monimmeuble.com/?p=106031). Amendes de 5 000 ou 15 000 € — [P40](https://www.sites-cites.fr/app/uploads/2025/12/note-permis-de-louer-2025.pdf).
- **[fait] (haute)** Le seul jeu de données ouvert trouvé sur le permis de louer est départemental (DDTM Pas-de-Calais) — [P50](https://www.data.gouv.fr/datasets/mise-en-place-du-permis-de-louer).

### Inferences
- **[estimation] (moyenne)** Environ 45 000 consultations « accession » par an, pour environ 0,8 M de ventes dans l'ancien : moins de 6 % des acheteurs passeraient par une ADIL. Ce majorant suppose une consultation par achat. Le conseil neutre existe mais touche peu d'acheteurs, et porte surtout sur le financement et le juridique, pas sur l'état du bâtiment.
- **[hypothèse] (haute)** L'investisseur locatif doit savoir si la commune impose un permis de louer, et si le bien sera décent selon le DPE. Aucune source nationale unifiée ne le lui dit : c'est une opportunité.

### Gaps
- Je n'ai trouvé aucune ventilation nationale 2025 des consultations ADIL par thème, ni de données sur les questions d'état du bâti.
- Je n'ai trouvé aucun recensement national officiel des communes à permis de louer : le chiffre de 726 vient d'un acteur privé.

---

## 8. Réformes et projets annoncés pour 2026–2027

### Takeaway
Trois chantiers vont modifier l'information de l'acheteur à court terme : le projet de loi logement (CMP le 02/12/2026), le DPE à 1,7 (01/01/2027) et la carte argile 2026 (ELAN étendu depuis le 01/07/2026). Il faut y ajouter une offre premium de Géorisques et la transposition de l'EPBD, encore floue.

### Cited Findings
- **[fait] (haute)** **En vigueur depuis le 01/07/2026** : les secteurs passés en exposition argile moyenne sont soumis à ELAN — [P44](https://www.consultations-publiques.developpement-durable.gouv.fr/IMG/pdf/20251127_note_presentation_projet_arrete_maj_carte_rga_v2.pdf).
- **[fait] (haute)** **Programmé au 01/01/2027** : coefficient électricité DPE à 1,7, avec attestation gratuite pour les DPE antérieurs — [P39](https://www.ecologie.gouv.fr/presse/dpe-audits-energetiques-publication-larrete-abaissant-facteur-conversion-lelectricite-17-1er).
- **[fait] (haute)** **En discussion** : projet de loi relance et décentralisation du logement, en CMP le 02/12/2026 — [P25](https://www.journaldelagence.com/1414915-projet-de-loi-logement-adopte-par-les-deputes-le-texte-joue-desormais-son-avenir-en-cmp). Mesures en jeu :
  - suppression ou assouplissement de l'interdiction de louer les passoires ;
  - assouplissements de l'aide fiscale Jeanbrun (investissement locatif) ;
  - majorités de copropriété assouplies pour le confort d'été.
- **[fait] (moyenne)** **Annoncé** : modèle de service Géorisques 2025-2028 avec une couche « Premium » — [P04](https://www.datagrandest.fr/public/cms/jt-risques-20260604/02_1_20260604_panorama_outils_donnes_georisques.pdf).
- **[fait] (moyenne)** **Annoncé** : révision de la liste des communes du trait de côte « fin 2026 » selon l'aperçu de recherche. Cela s'ajoute au décret de février 2026 — [P47](https://www.maire-info.com/risques/recul-du-trait-cote-une-cinquantaine-communes-supplementaires-sajoutent-la-liste-communes-particulierement-menacees-article-30489).
- **[fait] (moyenne)** La Cour des comptes (rapport Cat-Nat du 27/04/2026) alerte sur la soutenabilité du régime : coût des catastrophes en hausse de 47 % à 85 % d'ici 2050 — [P45](https://www.banquedesterritoires.fr/changement-climatique-le-regime-cat-nat-en-surchauffe-alerte-la-cour-des-comptes). Selon l'aperçu de recherche, elle recommande de publier la cartographie sur Géorisques et de la joindre aux documents de chaque transaction. Je n'ai pas retrouvé cette recommandation dans la page téléchargée : confiance faible.

### Inferences
- **[hypothèse] (moyenne)** Si la recommandation de la Cour des comptes est suivie, l'information obligatoire s'élargira (cartographie Cat-Nat ou argile dans la transaction). Un produit positionné sur la vulgarisation de ces données serait conforté plutôt que remplacé.
- **[hypothèse] (moyenne)** Risque pour une startup : si l'État améliore fortement Géorisques (rapport par adresse plus pédagogique, offre premium), la valeur d'une simple agrégation baisse.

### Gaps
- Je n'ai pas consulté le texte intégral du projet de loi après l'Assemblée (articles sur les diagnostics, l'ERP ou la copropriété).
- Je n'ai trouvé aucune annonce sur une réforme de l'ERP (ajout de l'argile, de la remontée de nappe), ni sur un passeport bâtiment numérique français.

---

## 9. Hypothèses H4 et H5 : éléments pour et contre

### Takeaway
**H4** (« diagnostics, agent et notaire ne répondent pas aux questions de l'acheteur : trop tard, peu compréhensibles ou pas neutres ») est **plutôt confirmée sur le calendrier et le périmètre** par les textes eux-mêmes. Les preuves directes d'incompréhension sont qualitatives. **H5** (« les acheteurs ne connaissent pas ou n'utilisent pas les sources publiques ») est **nuancée** : l'audience de Géorisques est massive (8 M de visiteurs, 4,7 M de rapports par an), mais on ignore la part des acheteurs, et le conseil ADIL sur l'achat reste marginal.

### Cited Findings
**Pour H4**
- **[fait] (haute)** Le DDT n'est exigible qu'à la promesse ou à l'acte — [P01](https://www.service-public.fr/particuliers/vosdroits/F10798). L'offre est souvent faite dès la 1re visite — [P41](https://www.quechoisir.org/enquete-immobilier-l-etape-cruciale-de-l-avant-contrat-n104591/).
- **[fait] (haute)** L'ERP est rempli par le vendeur. Il ne couvre que les zonages réglementaires et exclut l'argile ou la nappe hors PPR — [P02](https://www.service-public.fr/particuliers/vosdroits/F12239).
- **[fait] (moyenne)** Le DPE est peu reproductible (écarts jusqu'à 3 classes, enquête de 2022) — [P42](https://www.batiweb.com/actualites/immobilier/diagnostic-de-performance-energetique-dpe-sa-fiabilite-remise-en-question-40981). Ses règles changent deux fois en 12 mois — [P39](https://www.ecologie.gouv.fr/presse/dpe-audits-energetiques-publication-larrete-abaissant-facteur-conversion-lelectricite-17-1er).
- **[fait] (moyenne)** La Cour des comptes parle d'un marché littoral « encore aveugle aux risques » — [P46](https://www.quechoisir.org/actualite-erosion-et-inondations-en-mediterranee-la-cour-des-comptes-appelle-a-une-operation-verite-n149052/).
- **[fait] (moyenne)** L'étude INSEE montre que l'obligation d'information de 2006 a révélé une information imparfaite d'une partie des acheteurs (effet prix négatif sur certains segments) — [P32](https://www.insee.fr/fr/statistiques/fichier/3622043/500-501-502_Mauroux_FR.pdf).
- **[fait] (moyenne)** Le CIL, censé donner l'historique du bien, est quasi absent dans l'existant (95 % des carnets dans le neuf) — [P38](https://monimmeuble.com/actualite/carnet-dinformation-du-logement-percee-dans-le-neuf-echec-dans-lexistant).

**Contre H4, ou nuances**
- **[fait] (haute)** Le législateur a avancé l'information : ERP à la 1re visite, renvoi vers Géorisques dans l'annonce, et délai de rétractation repoussé si l'ERP manque — [P02](https://www.service-public.fr/particuliers/vosdroits/F12239).
- **[fait] (haute)** L'audit énergétique fournit des scénarios chiffrés et les aides mobilisables, donc une information actionnable — [P10](https://www.ecologie.gouv.fr/sites/default/files/documents/Vente%20immobili%C3%A8re%202025.pdf).
- **[fait] (haute)** Le conseil public neutre existe et il est très bien noté (ADIL : 99 % de satisfaction) — [P30](https://www.anil.org/actualites-evenements/details/decouvrez-les-chiffres-cles-2025-du-reseau-anil-adil/).

**Pour H5**
- **[fait] (haute)** Seulement 44 765 consultations ADIL « accession » en 2024 — [P48](https://www.anil.org/actualites-evenements/50-ans-du-reseau-anil-adil/).
- **[fait] (moyenne)** Selon data.gouv, sans ERRIAL « le futur acquéreur ou locataire est souvent inf[ormé tardivement] ». Le service est pensé d'abord pour le propriétaire ou le notaire qui remplit l'ERP — [P05](https://www.data.gouv.fr/fr/pages/onboarding/errial/).
- **[fait] (moyenne)** L'INSEE indique que tous les acheteurs n'étaient pas informés des zonages PPRI avant l'IAL — [P32](https://www.insee.fr/fr/statistiques/fichier/3622043/500-501-502_Mauroux_FR.pdf).

**Contre H5**
- **[fait] (haute)** Géorisques a reçu 8 M de visiteurs et produit 4,7 M de rapports de risques en 2024, soit une multiplication par 3,6 des visiteurs depuis 2018. 37 % des accès se font sur smartphone, ce qui suggère des usages grand public, par exemple pendant une visite — [P04](https://www.datagrandest.fr/public/cms/jt-risques-20260604/02_1_20260604_panorama_outils_donnes_georisques.pdf).
- **[fait] (haute)** France Rénov' : 10 M de visites et 662 390 ménages conseillés en 2024 — [P58](https://www.corse.developpement-durable.gouv.fr/IMG/pdf/chiffres_cles_de_l_anah_2024.pdf).

### Inferences
- **[hypothèse] (haute)** Il faut reformuler H5. Le problème n'est probablement pas l'ignorance de Géorisques mais l'**interprétation** : un rapport qui dit « risque existant – modéré » sans conséquence chiffrée (coût de travaux, assurance, revente). Il faut aussi tenir compte de l'**éparpillement** : Géorisques, GPU, DVF, ADEME et RNIC sont cinq sites différents.
- **[hypothèse] (haute)** H4 tient surtout pour le **calendrier** : rien d'obligatoire et d'exhaustif n'existe avant l'offre. Elle tient aussi pour le **périmètre** : la structure, l'argile sur une maison existante et la copropriété sont peu ou mal couvertes. La neutralité perçue de l'agent et du notaire n'est pas documentée par une source téléchargée dans cette note : preuve absente ici, à chercher dans l'axe « alternatives indirectes ».
- **[hypothèse] (moyenne)** Test terrain suggéré : interroger 10 à 20 acheteurs récents sur trois points. Quand ont-ils reçu l'ERP et le DDT ? Ont-ils consulté Géorisques, le PLU ou DVF avant l'offre ? Qu'en ont-ils compris ?

### Gaps
- Je n'ai trouvé **aucun sondage représentatif** sur la connaissance et l'usage de Géorisques, du GPU ou de DVF par les acheteurs, ni sur la compréhension des diagnostics. C'est le principal manque de preuve pour H4 et H5.
- Je n'ai trouvé aucune donnée sur la part des 4,7 M de rapports Géorisques produits par des professionnels (agents, diagnostiqueurs, notaires) plutôt que par des particuliers.
- Aucun rapport de la Cour des comptes ou du Parlement évaluant spécifiquement l'IAL ou le DDT n'a été trouvé pour 2023-2026.
