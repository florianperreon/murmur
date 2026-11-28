# Analogues : un tiers indépendant qui informe ou certifie l'état d'un bien avant l'achat

Notes rédigées le 28/11/2026. Elles couvrent 14 analogues : 8 français et 6 étrangers. Les modèles immobiliers étrangers sont signalés « (étranger) » et servent de référence.

Quatre analogues sont approfondis, parce qu'ils sont les plus instructifs : le **contrôle technique automobile** (FR), la **home inspection** (US), le **Home Information Pack** (UK, un échec), avec son contre-modèle de l'ACT australien, et l'**expertise maritime** (FR).

Légende : **[fait]**, **[estimation]** (calcul ou ordre de grandeur dérivé de faits sourcés) ou **[hypothèse]**, chaque fois avec une confiance haute, moyenne ou basse. Le client (celui qui paie) et l'utilisateur (celui qui a le problème) sont toujours indiqués séparément.

Données brutes : `data/raw/analogues/` (fichiers N01 à N56, `sources.csv`, `grille_analogues.csv`).

---

## 1. Voiture d'occasion en France : contrôle technique, HistoVec, rapports d'historique, inspection pré-achat, marketplaces

### Takeaway
Le marché du VO montre trois étages qui coexistent.
1. **Un contrôle obligatoire, peu cher et payé par le vendeur** : le CT, environ 80 € et près de 23 M de contrôles périodiques par an.
2. **Une couche documentaire bon marché ou gratuite**, poussée par l'État et les plateformes : HistoVec, carVertical, Autoviza.
3. **Une inspection approfondie volontaire, payée par l'acheteur** (200 à 400 €), qui reste une niche.

Seule l'obligation légale a produit un usage de masse. Le CT est d'ailleurs né d'un objectif de sécurité routière, pas de protection de l'acheteur.

### Cited Findings

**Contrôle technique automobile (analogue approfondi n°1)**

*Offre*
- Le vendeur d'un VP de plus de 4 ans doit remettre à l'acheteur, avant la vente, un PV de contrôle technique de moins de 6 mois [fait, confiance haute] — [Journal de l'Automobile, 2020](https://journalauto.com/distribution/dekra-lance-un-forfait-dedie-a-la-vente-de-vo/) ; [Service-Public.fr F1923](https://www.service-public.gouv.fr/particuliers/vosdroits/F1923).
- **Client : le vendeur. Utilisateur : l'acheteur**, qui lit le PV. Le vendeur en est aussi un utilisateur contraint, puisque le PV conditionne la vente [fait].

*Histoire de l'obligation*
- La décision de principe date de 1985. Le contrôle devient obligatoire le 1er janvier 1992, avec une validité de 3 ans, 116 points de contrôle dont 8 entraînaient une contre-visite [fait, confiance moyenne] — [Caradisiac, 2022](https://www.caradisiac.com/controle-technique-quelles-sont-les-regles-aujourd-hui-194312.htm).
- La profession a été instituée par l'arrêté du 18 juin 1991, avec une obligation au 1/1/1992 [fait, confiance haute] — [L'argus, 30 ans du CT](https://www.largus.fr/actualite-automobile/30-ans-du-controle-technique-les-evolutions-passees-et-celles-a-venir-10649403.html).
- **Contradiction sur l'âge initial des véhicules concernés** :
  - « plus de 4 ans » selon [L'argus](https://www.largus.fr/actualite-automobile/30-ans-du-controle-technique-les-evolutions-passees-et-celles-a-venir-10649403.html) ;
  - « plus de 5 ans » selon [Caradisiac](https://www.caradisiac.com/controle-technique-quelles-sont-les-regles-aujourd-hui-194312.htm) ;
  - une réponse parlementaire citée en recherche évoque 10 ans en 1992 et un passage à la 4e année par un décret du 5 mai 1994 — [AN, question 11e législature](https://questions.assemblee-nationale.fr/dyn/11/questions/QANR5L11QE73232.pdf) (non téléchargée).
- Avant 1992, le CT n'était obligatoire qu'à la revente des VO, pour les véhicules de plus de 5 ans vendus entre particuliers, à partir de la décision de 1985 [fait, confiance moyenne] — résumé de recherche citant [L'argus / Caradisiac](https://www.caradisiac.com/controle-technique-quelles-sont-les-regles-aujourd-hui-194312.htm).
- Le CT a été perçu « comme une contrainte plutôt qu'un outil ». Il arrive en 1992 en même temps que le permis à points, dans un train de mesures de sécurité routière [fait, confiance moyenne] — [L'argus, interview Laurent Palmier](https://www.largus.fr/actualite-automobile/30-ans-du-controle-technique-les-evolutions-passees-et-celles-a-venir-10649403.html).
- La réforme de mai 2018 (défaillances critiques) est la plus importante en 30 ans [fait] — [L'argus](https://www.largus.fr/actualite-automobile/30-ans-du-controle-technique-les-evolutions-passees-et-celles-a-venir-10649403.html).

*Prix*
- Les prix sont libres, l'affichage des tarifs est obligatoire et un comparateur public existe (prix.conso.gouv.fr) [fait, confiance haute] — [DGCCRF](https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/controle-technique-comment-proceder).
- Prix moyen d'environ 78 € pour une voiture. Les médianes citées à partir du comparateur DGCCRF en 2026 sont de 83 € (essence et diesel) et 90 € (hybride et électrique). La fourchette va de 45 à 150 €, et les moyennes départementales de 67 € (Loiret) à 99 € (Haute-Savoie) [fait, confiance moyenne : comparateurs privés] — [LeLynx](https://www.lelynx.fr/assurance-auto/conduite/legislation/controle-technique/prix-controle-technique/) ; [Groupama](https://www.groupama.fr/assurance-auto/conseils/prix-controle-technique/).

*Échelle*
- En 2024 : 22,23 M de visites périodiques VL réalisées par 6 790 centres agréés, avec un taux de contre-visite de 19,44 % [fait, confiance moyenne-haute : presse citant le bilan UTAC-OTC] — [J2R Auto, 06/02/2025](https://j2rauto.com/reseaux/controle-technique-ce-quil-faut-retenir-du-bilan-2024).
- En 2025 : 27 611 997 contrôles au total, dont 23 127 004 périodiques, et 19,30 % de contre-visites [fait, confiance moyenne : presse et blog citant l'UTAC-OTC ; bilan original non consulté] — [Auto Infos](https://www.auto-infos.fr/article/la-contre-visite-dessine-une-france-a-plusieurs-vitesses.293750) ; [Geotab](https://www.geotab.com/fr/blog/contre-visite-vul-defaillances-majeures-a-eviter/).
- Le CT a été étendu aux deux-roues motorisés : 3 783 centres agréés et 5 526 contrôleurs fin 2025 [fait] — [Le Repaire des Motards](https://www.lerepairedesmotards.com/actualites/2026/bilan-controle-technique-vehicules-categorie-l-utac-otc.php).
- Environ 4 millions de VO sont vendus chaque année entre particuliers [fait, confiance moyenne, 2020] — [Journal de l'Automobile](https://journalauto.com/distribution/dekra-lance-un-forfait-dedie-a-la-vente-de-vo/).
- Le réseau Dekra a lancé en 2020 un forfait « transparence » dédié à ces ventes, en s'appuyant sur l'obligation du CT de moins de 6 mois [fait] — même source.

**HistoVec (service public gratuit)**
- Rapport gratuit tiré du fichier SIV : première mise en circulation, changements de propriétaire, sinistres ayant donné lieu à une procédure VE/VGA, gage, opposition, vol, résultats des CT et historique du kilométrage [fait, confiance haute] — [Service-Public.fr R52957](https://www.service-public.gouv.fr/particuliers/vosdroits/R52957).
- **Client : personne, c'est gratuit et financé par l'État. Utilisateur : l'acheteur.** Seul le propriétaire, donc le vendeur, peut générer le rapport et le partager [fait] — même source.
- Le projet est issu d'un hackathon du ministère de l'Intérieur en 2017 et a été lancé fin 2018. Plus de 615 000 rapports avaient été téléchargés en septembre 2019, surtout pour des ventes entre particuliers. Le ministère voulait le rendre « incontournable » aussi en B2C [fait, 2019] — [Journal de l'Automobile, 19/09/2019](https://journalauto.com/distribution/histovec-bientot-obligatoire-pour-les-professionnels/).
- Les données CT et le kilométrage ont été intégrés, notamment contre les compteurs trafiqués [fait] — [L'argus](https://www.largus.fr/actualite-automobile/histovec-integre-desormais-les-donnees-du-controle-technique-10512410.html).

**Rapports d'historique payants (carVertical, Autoviza, NGC-Data, CarVerif)**
- carVertical (société lituanienne) : CA de 75,8 M€ en 2025 (+40 %), contre 53,9 M€ en 2024. Le B2B a progressé de 47 % en 2023, 101 % en 2024 et 83 % en 2025. 6 nouveaux marchés en 2025 [fait, autodéclaré, confiance moyenne-haute] — [carVertical, 21/05/2026](https://www.carvertical.com/en/blog/carvertical-revenue-growth).
- En France, carVertical adopte « davantage une approche BtoB » (+68 % sur ce canal en 2025), avec des partenariats SpiderVO, OpenHive et Transakauto [fait] — [Journal de l'Automobile, 05/2026](https://journalauto.com/services/rapports-dhistorique-carvertical-poursuit-son-ascension/).
- **Contradiction :** le dirigeant indique qu'« environ 95 % de notre chiffre d'affaires provient du segment BtoC » [fait, confiance moyenne] — [Auto Infos](https://www.auto-infos.fr/article/vehicules-d-occasion-les-rapports-d-historique-deviennent-un-nouvel-outil-de-securisation-des-achats.292960). Les deux affirmations sont compatibles si le B2B part d'une base très faible [inférence].
- **Client du rapport carVertical : surtout l'acheteur particulier (B2C). Utilisateur : l'acheteur.** Le marketing met en avant des dommages détectés sur plus de 4 véhicules sur 10 et environ 4 400 € de réparations en moyenne [fait, chiffres marketing, confiance basse] — [carVertical FR](https://www.carvertical.com/fr/prix).
- Prix relevés en novembre 2026 : Autoviza 30 € TTC (gratuit sur l'annonce Leboncoin si le vendeur l'active), CarVerif 14,90 € [fait, relevé par un concurrent, confiance moyenne] — [CarVerif](https://carverif.fr/pages/autoviza-vs-car-verif). Le prix unitaire de carVertical n'a pas pu être lu (page en JavaScript).

**Intégration aux marketplaces**
- Leboncoin a intégré en octobre 2021 l'historique Autoviza : le vendeur saisit la plaque à la création de l'annonce, et un certificat est consultable par les internautes. Il a aussi intégré une garantie panne mécanique Icare (BNP Paribas Cardif). La Centrale utilise la solution NGC-Data depuis 2011 [fait, confiance haute] — [Journal de l'Automobile, 06/10/2021](https://journalauto.com/services/leboncoin-ajoute-lhistorique-des-vehicules-et-la-garantie-panne-mecanique/).
- **Dans ce schéma, le client est le vendeur ou la plateforme (gratuit pour l'acheteur), et l'utilisateur est l'acheteur** [fait].
- La Centrale a été rachetée par OLX pour environ 1,1 Md€ (fin 2025) [fait, non téléchargé] — [Journal de l'Automobile](https://journalauto.com/services/la-centrale-passe-officiellement-sous-pavillon-neerlandais/).
- Aramisauto (VO reconditionnés) affiche 200 points de contrôle pour les véhicules thermiques, 170 pour les électriques, avec des garanties. **Client : le vendeur professionnel, qui intègre le coût dans le prix. Utilisateur : l'acheteur** [fait] — [Aramisauto](https://www.aramisauto.com/mobilite-responsable/voiture-occasion-reconditionnee/).

**Inspection pré-achat par un expert indépendant**
- Un expert se déplace pour vérifier si le véhicule a été accidenté et si les réparations et l'entretien sont conformes : « comptez 200, 300 ou 400 euros », contre environ 70 € pour un CT volontaire [fait, confiance moyenne] — [Journal du Net, 07/06/2026](https://www.journaldunet.com/story/1550963-cd1-voiture-occasion-controle/).
- Autres fourchettes de guides : 70-250 € (bymycar), 200-350 € pour 100 à 140 points (autocopilot) [fait, confiance basse : sites commerciaux] — [bymycar](https://www.bymycar.fr/webzine/combien-coute-une-expertise-automobile/) ; [autocopilot](https://autocopilot.fr/guides/expertise-voiture-avant-achat).
- **Client : l'acheteur. Utilisateur : l'acheteur** [fait].
- Dekra a créé Dekra Expert dès 2007 pour gérer les VO des constructeurs et des loueurs, en B2B [fait] — [Journal de l'Automobile, 2007](https://journalauto.com/services/dekra-la-diversification-par-le-vo/).

### Inferences
- Le CT a créé un marché d'environ 1,8 à 2 Md€ par an [estimation : 23 M de contrôles périodiques × environ 80 € ; confiance moyenne], grâce à quatre ingrédients :
  - une obligation légale ;
  - un référentiel unique, avec des points de contrôle définis par arrêté ;
  - des centres agréés et surveillés ;
  - un prix très bas par rapport à la valeur du bien, d'environ 0,5 % pour un VO à 15 000 € [estimation ; prix du VO = hypothèse].
- L'immobilier français a déjà cette architecture sous la forme du DDT (diagnostics obligatoires payés par le vendeur), mais sans évaluation de l'état structurel global.
- Le CT est passé d'une obligation « à la vente » (1985) à une obligation périodique (1992). Une trajectoire comparable en immobilier serait un « diagnostic d'état » d'abord exigé à la vente, puis éventuellement intégré au carnet d'information du logement [hypothèse].
- La couche « rapport documentaire » (carVertical, environ 76 M€ de CA) montre qu'un produit numérique à 15-30 € peut se vendre en masse en B2C quand la fraude est saillante (compteurs).
- Un équivalent immobilier serait un rapport pré-visite. Il agrégerait DPE, Géorisques, sinistres CatNat, permis, copropriété et DVF, et servirait de produit d'appel avant une inspection physique [hypothèse].
- La gratuité d'HistoVec fixe un plancher : tout rapport payant doit apporter plus que la donnée publique.
- L'inspection volontaire (200-400 €, soit environ 1,3 à 2,7 % d'un VO à 15 000 €) reste une niche faute de prescripteur. En proportion de la valeur, c'est pourtant plus cher que ce qu'on peut viser en immobilier (moins de 0,3 %) [estimation].

### Gaps
- Le bilan UTAC-OTC 2025 original n'a pas été téléchargé ; les chiffres 2025 viennent de la presse. Le nombre de centres VL en 2025 n'a pas été trouvé.
- L'âge des véhicules visés par l'obligation de 1992 est contradictoire (4, 5 ou 10 ans), et Légifrance n'a pas été consulté.
- Aucun chiffre récent sur le volume de rapports HistoVec (le dernier date de 2019), ni sur le nombre d'inspections pré-achat volontaires en France.
- Autobutler et Autorigin n'apparaissent dans aucune source trouvée. Le prix unitaire de carVertical en France n'a pas pu être lu.

---

## 2. Inspection immobilière à l'étranger (références étrangères)

### Takeaway
L'inspection est devenue un standard de masse là où **un prescripteur et une clause contractuelle** l'ont rendue naturelle : aux États-Unis, l'agent immobilier et l'inspection contingency (environ 80 % des acheteurs).

Elle reste minoritaire au Royaume-Uni, où l'acheteur se fie à la valuation de la banque : moins de 10 % des acheteurs commandent un survey.

L'obligation payée par le vendeur a échoué en Angleterre (HIP) parce qu'elle avait été vidée de son rapport d'état et que les acheteurs ne faisaient pas confiance à un rapport commandé par le vendeur.

L'ACT australien montre le schéma qui corrige ces défauts : le vendeur commande un rapport normé, réalisé par un inspecteur qualifié, et l'acheteur le rembourse à la signature.

### Cited Findings

**États-Unis : home inspection (étranger ; analogue approfondi n°2)**

*Offre et prix*
- Coût moyen d'environ 400 $ en 2025 selon la NAR [fait, confiance moyenne-haute] — [NAR](https://www.nar.realtor/newsroom/in-the-news/how-much-does-a-home-inspection-cost-in-2025-house-beautiful).
- 343 $ en moyenne (de 296 à 424 $) selon HomeAdvisor [fait] — [HomeAdvisor](https://www.homeadvisor.com/cost/inspectors-and-appraisers/hire-a-home-inspector/).
- **Client : l'acheteur**, qui paie directement l'inspecteur, hors frais de clôture. Le vendeur peut l'offrir en concession sur un marché acheteur. **Utilisateur : l'acheteur** [fait] — même source ; [Clever](https://listwithclever.com/real-estate-blog/who-pays-for-a-home-inspection-the-seller-or-the-buyer/).
- *Moment* : après l'offre acceptée, pendant la clause suspensive d'inspection (inspection contingency) [fait].

*Comment c'est devenu standard (étude NAR/ASHI, février 2001)*
- 77 % des acheteurs récents ont fait une inspection, et 81 % d'entre eux avaient une clause suspensive d'inspection dans le contrat [fait, confiance haute] — [NAR/ASHI Home Inspector Study, 2001](https://cdn-e1.nachi.org/documents/energy/NAR-Home-Inspector-Study.pdf).
- 69 % ont choisi leur inspecteur sur recommandation de l'agent immobilier, 43 % ont suivi la recommandation de l'agent d'inclure une inspection, et 97 % estiment que l'inspection valait son prix [fait] — même source.
- Selon un résumé de recherche (non vérifié dans le PDF), 99 % des agents recommandent l'inspection.
- 82 % des acheteurs en 2003 [fait, confiance moyenne] — [ASHI, citant NAR 2003](https://www.homeinspector.org/?p=10378).
- Marché tendu : 19 % des acheteurs ont renoncé à la clause d'inspection en décembre 2021, avec un pic de 27 % en juillet 2021 et de 30 % en juin 2022 selon un autre article NAR. Le prix médian était de 358 000 $ en décembre 2021 [fait] — [NAR, 2022](https://www.nar.realtor/magazine/real-estate-news/fewer-buyers-waiving-contingencies) ; [NAR, RCI](https://www.nar.realtor/press-releases/in-the-news/homebuyers-are-waiving-inspections-will-the-fed-rate-cut-change-that-marketplace).

**Royaume-Uni : RICS Home Surveys niveaux 1 à 3 (étranger)**

*Offre et prix*
- Niveau 1 : 300-900 £ ; niveau 2 : 400-1 000 £, avec une moyenne de 520 £ en août 2026 (de 463 £ dans le Nord-Est à 590 £ à Londres) [fait, confiance moyenne-haute] — [HomeOwners Alliance](https://hoa.org.uk/advice/guides-for-homeowners/i-am-buying/what-sort-of-survey-should-i-have).
- Niveau 3 : environ 600-1 500 £ ; certains services sur mesure dépassent 1 000 £ [fait] — [RICS](https://www.rics.org/consumer-guides/house-surveys-uk-the-costs-types-and-benefits-of-an-rics-home-survey).
- Au T1 2024, pour un bien moyen de 283 000 £, le niveau 2 coûtait en moyenne 403 £ (439 £ avec valuation). Le niveau 3 coûtait 854 £ pour un bien moyen de 407 000 £ [fait] — [Property Reporter / Countrywide Surveying Services](https://www.propertyreporter.co.uk/worrying-data-reveals-fewer-than-10-of-buyers-are-instructing-home-surveys.html).
- **Client : l'acheteur. Utilisateur : l'acheteur** ; la banque commande sa propre mortgage valuation, distincte du survey [fait].

*Adoption*
- Seuls 9,7 % des acheteurs ont commandé un survey au T1 2024 (Angleterre, Galles, Irlande du Nord), un chiffre que CSS juge « highly alarming » [fait, confiance moyenne : source intéressée] — même source.
- 45 % des propriétaires ont déjà mandaté un surveyor au moins une fois. Un tiers de ceux qui l'ont fait ont renégocié le prix, en moyenne de 6 400 £ [fait, confiance moyenne] — [The Negotiator / Compare My Move, 22/05/2025](https://thenegotiator.co.uk/news/products-services-news/just-45-of-homeowners-have-ever-paid-for-a-survey/).

**Angleterre et Pays de Galles : Home Information Pack (étranger ; échec ; analogue approfondi n°3)**

*Offre*
- Pack obligatoire, payé par le vendeur avant la mise en marché : EPC (DPE), recherches auprès des collectivités, titres de propriété, garanties [fait] — [Wikipedia](https://en.wikipedia.org/wiki/Home_Information_Pack).
- **Client : le vendeur. Utilisateur visé : l'acheteur** [fait].

*Calendrier*
- Le Home Condition Report (le rapport d'état) devait en être le cœur. Le gouvernement l'a rendu facultatif en juillet 2006. Which? a parlé d'un « backtrack », et les agents (NAEA) d'un « U-turn » [fait, confiance moyenne : source secondaire] — [Wikipedia](https://en.wikipedia.org/wiki/Home_Information_Pack).
- Mise en place par étapes : 4 chambres et plus au 1/8/2007, 3 chambres au 10/9/2007, tous les biens au 14/12/2007 [fait] — même source.
- Suspension le 21/05/2010 par la nouvelle coalition [fait, confiance haute] — [legislation.gov.uk, SI 2010/1456](https://legislation.gov.uk/uksi/2010/1456/pdfs/uksiem_20101456_en.pdf), puis abrogation par le Localism Act 2011 [fait] — [legislation.gov.uk](https://legislation.gov.uk/ukpga/2011/20/section/183/enacted/data.pdf).

*Raisons de l'échec*
- Le gouvernement jugeait les HIP « an expensive and unnecessary burden », dissuasifs pour les vendeurs [fait, source officielle mais partie prenante] — [SI 2010/1456 EM](https://legislation.gov.uk/uksi/2010/1456/pdfs/uksiem_20101456_en.pdf).
- « HIPs failed because no one trusted them » : plus de 75 % des sondés ne feraient confiance qu'à un surveyor indépendant qu'ils ont eux-mêmes mandaté. Le gouvernement estimait l'économie à 870 M£ sur 10 ans [fait, communiqué politique, confiance moyenne] — [GOV.UK, 10/09/2010](https://www.gov.uk/government/news/hips-failed-because-no-one-trusted-them).
- L'étude d'impact donne une économie moyenne de 78 £ par transaction en commandant séparément les composants du pack. Certains agents touchaient 50 à 100 £ de commission d'apport par HIP [fait] — [SI 2010/1456 EM](https://legislation.gov.uk/uksi/2010/1456/pdfs/uksiem_20101456_en.pdf).
- Les HIP sont aussi accusés d'avoir contribué à la crise de 2007-2009, en dissuadant les vendeurs [fait : allégation rapportée] — [Wikipedia](https://en.wikipedia.org/wiki/Home_Information_Pack).

**Australie : building & pest inspection (étranger)**

*Offre et prix*
- Inspection normée (AS 4349.1) [fait] — [NSW Government](https://www.nsw.gov.au/housing-and-construction/buying-and-selling-property/buying-property-nsw/inspecting-a-property/inspection-reports).
- Prix combiné bâtiment et nuisibles d'environ 450 à 900 AUD pour une maison standard (2025-2026) [fait, confiance moyenne : agrégateurs] — [RACV](https://www.racv.com.au/royalauto/property/buying/building-and-pest-inspection-cost.html) ; [Yellow Pages AU](https://www.yellowpages.com.au/articles/building-inspection-services/building-inspection-costs).
- **Client : l'acheteur, dans la plupart des États. Utilisateur : l'acheteur** [fait].

*Moment*
- En NSW, un délai de rétractation (cooling-off) de 5 jours ouvrés après l'échange des contrats. Se retirer coûte 0,25 % du prix. Ce délai n'existe pas pour les ventes aux enchères, ce qui oblige à inspecter avant l'enchère [fait, confiance haute] — [NSW Government](https://www.nsw.gov.au/housing-and-construction/buying-and-selling-property/buying-property-nsw/inspecting-a-property/inspection-reports).

*Le modèle de l'ACT*
- Le vendeur doit fournir, avant la mise en vente, un rapport « building and compliance inspection » et un rapport « pest » datant de moins de 3 mois (section 9) [fait, confiance haute] — [Civil Law (Sale of Residential Property) Act 2003, republication R33 du 10/11/2026](https://legislation.act.gov.au/DownloadFile/a/2003-40/current/PDF/2003-40.PDF).
- À la signature finale, le vendeur a droit au remboursement du coût de ces rapports par l'acheteur (section 18). **Le vendeur avance les frais, mais le payeur final est l'acheteur** [fait] — même source.
- Les rapports doivent respecter la norme AS 4349.1 et être réalisés par une personne qualifiée. Les rapports sont recensés dans un registre tenu par l'administration [fait] — [ACT Regulation SL2004-25](https://www.legislation.act.gov.au/DownloadFile/sl/2004-25/current/PDF/2004-25.PDF) (résumé de recherche, non téléchargé).

### Inferences
- Rapporté à la valeur du bien, le prix accepté en immobilier est très bas :
  - US : environ 0,1 % (400 $ pour 358 000 $) [estimation] ;
  - UK : 0,14 % pour un niveau 2 et 0,21 % pour un niveau 3 [estimation, calculée sur des faits] ;
  - Australie : moins de 0,1 % [hypothèse sur la valeur des biens].
- Pour un bien français à 250 000 €, cela situe un prix acceptable entre 250 et 600 € [estimation].
- Le facteur décisif aux États-Unis n'est pas la loi mais la chaîne contractuelle : l'offre est conditionnée par une clause suspensive d'inspection, l'agent recommande l'inspecteur, et l'agent s'en sert pour réduire sa propre responsabilité.
- En France, l'équivalent serait une condition suspensive d'inspection dans le compromis, promue par les notaires et les réseaux d'agences [hypothèse].
- Le cas britannique montre deux pièges : un rapport payé par le vendeur ne suscite pas la confiance de l'acheteur, et une couche obligatoire sans rapport d'état est vécue comme une taxe.
- Le DDT français ressemble déjà à un HIP : il est payé par le vendeur, documentaire et de faible confiance. Une offre qui se présenterait comme « un diagnostic de plus payé par le vendeur » risque le même rejet [inférence].
- L'ACT combine la commande par le vendeur (le rapport est disponible tôt, ce qui évite les inspections multiples) avec un paiement final par l'acheteur. L'indépendance repose sur la norme, la qualification de l'inspecteur et un registre public. C'est le montage le plus transposable si l'on vise une évolution réglementaire [hypothèse].
- Le cas britannique montre aussi que l'acheteur confond l'expertise de la banque avec un contrôle de l'état. En France, l'estimation bancaire et la visite de l'agent jouent probablement ce rôle de faux réconfort [hypothèse].

### Gaps
- Le prix moyen d'un HIP n'a pas été trouvé dans les documents téléchargés, ni le taux d'usage du Home Condition Report facultatif.
- L'histoire de l'adoption américaine n'a pas été documentée dans le détail : fondation de l'ASHI en 1976, rôle des lenders (FHA) et des lois de divulgation du vendeur (seller disclosure). Aucune source primaire n'a été lue ; l'article du [CSM 2001](https://csmonitor.com/2001/0618/p14s5.html) a été téléchargé mais pas exploité.
- Aucune statistique nationale du taux d'inspection en Australie, ni de mesure de l'effet du modèle ACT.
- Le nombre d'inspecteurs américains et la taille du marché (en $) n'ont pas été cherchés.

---

## 3. Autres domaines français avec un contrôle avant achat

### Takeaway
Hors automobile, aucun contrôle avant achat n'est légalement obligatoire en France. Ceux qui sont devenus habituels s'appuient sur trois mécanismes :
- **l'exigence d'un assureur ou d'une banque** : expertise maritime, art ;
- **une valeur juridique de preuve** : visite d'achat équine ;
- **une plateforme qui impose un standard à ses vendeurs** : Back Market.

Le prix accepté se situe entre 1 et 3 % de la valeur du bien, sur des biens bien moins chers qu'un logement.

### Cited Findings

**Expertise maritime avant achat d'un bateau d'occasion (analogue approfondi n°4)**

*Offre et prix*
- L'expertise avant achat est complète : le bateau doit être mis à sec. L'expertise d'assurance (valeur vénale) est moins poussée et moins chère [fait, confiance moyenne] — [Actunautique, 03/08/2026](https://www.actunautique.com/2026/07/4/7-combien-coute-une-expertise-maritime-et-qui-doit-la-payer.html).
- Modes de facturation : environ 30 à 60 € par mètre linéaire (avant achat), forfait de 400 à 900 €, ou 100 à 180 €/h [fait, ordres de grandeur, confiance moyenne] — même source.
- Un expert facture environ 100 €/h d'expertise et 80 €/h de rédaction. Une expertise fouillée sur un bateau moyen revient à environ 1 000 € [fait, témoignage, confiance moyenne] — [Bateaux.com](https://www.bateaux.com/article/36383/combien-coute-une-expertise-de-bateau).
- Exemple : 800 € pour un voilier à 50 000 €, soit « moins de 2 % du budget global » [fait] — [Figaro Nautisme, 12/02/2025](https://figaronautisme.meteoconsult.fr/actus-nautisme-bateaux/2025-02-12/75446-pourquoi-un-expert-maritime-est-indispensable-pour-acheter-un-bateau-doccasion).

*Client et utilisateurs*
- **Client : l'acheteur.** Même quand l'assureur l'impose, le coût reste à sa charge. **Utilisateurs : l'acheteur**, pour décider et négocier, **puis l'assureur et la banque**, pour couvrir et financer [fait] — même source.

*Ce qui la rend habituelle*
- Les assureurs et les banques exigent souvent l'expertise avant d'accorder une couverture ou un prêt [fait, confiance moyenne] — même source.
- Sans expertise, la prime est 10 à 20 % plus chère, et les exclusions sont fréquentes pour les coques de plus de 15 ou 20 ans [fait, confiance moyenne] — [Meilleurtaux](https://www.meilleurtaux.com/comparateur-assurance/autres-assurances/assurance-bateau/assurance-bateau-sans-expertise.html).
- Les constats de l'expert permettent de renégocier le prix à la baisse « d'un montant bien supérieur au coût de l'expertise » [fait : opinion d'expert] — [Figaro Nautisme, 27/07/2026](https://figaronautisme.meteoconsult.fr/actus-nautisme-bateaux/2026-07-27/89594-l-expertise-indispensable-avant-l-achat-lexpert-apporte-un-regard-objectif-sans-affectif-sur-letat-reel-dun-bateau).
- La profession d'expert maritime n'est pas réglementée en France [fait, 2018, à revérifier] — [Figaro Nautisme, 2018](https://figaronautisme.meteoconsult.fr/actus-nautisme-bateaux/2018-05-24/47399-pourquoi-faire-expertiser-un-bateau).

**Visite vétérinaire d'achat d'un cheval**
- Elle n'est « pas obligatoire mais fortement recommandée ». Le cabinet AGN Avocats écrit qu'elle « est à la vente de cheval ce que le contrôle technique est à la vente de véhicule » [fait] — [AGN Avocats](https://www.agn-avocats.fr/?p=14824).
- Elle mesure un risque médical et ne garantit pas la santé future du cheval. Son contenu varie selon l'âge, la discipline, le prix et le budget consacré aux examens complémentaires (radiographies) [fait] — [Le Bouard Avocats](https://www.lebouard-avocats.fr/post/visite-vétérinaire-d-achat-d-un-cheval-déroulement-valeur-juridique-et-recours-en-cas-de-problème).
- Valeur juridique : le délai pour agir en vice rédhibitoire passerait de 10 jours après la livraison à 30 jours si une visite vétérinaire a eu lieu. Le compte rendu devient souvent la « pièce maîtresse » d'un procès [fait, confiance moyenne : cabinet d'avocats ; à vérifier dans le Code rural] — même source ; [Le Bouard, avocat.fr](https://consultation.avocat.fr/blog/noemie-le-bouard/article-2983108-achat-d-un-cheval-pourquoi-la-visite-veterinaire-devient-souvent-la-piece-maitresse-du-proces.html).
- **Client : l'acheteur. Utilisateur : l'acheteur**, et le juge en cas de litige [fait, confiance moyenne].

**Électronique reconditionnée : Back Market (grading imposé par la plateforme)**
- Contrôle qualité « jusqu'à 100 points », garantie de 12 mois et retour gratuit sous 30 jours (2026). Sélection d'environ 1 reconditionneur candidat sur 3, et charte qualité avec au moins 85 % de capacité de batterie [fait, confiance moyenne : résumé de recherche des communiqués Back Market] — [Back Market, communiqué qualité](https://www.backmarket.fr/fr-fr/c/press-release/back-market-stakes-mothers-life-quality-guarantee-campaign).
- **Client : le vendeur reconditionneur**, qui applique le standard, et la plateforme, qui se rémunère par commission. **Utilisateur : l'acheteur**, qui choisit un grade [fait, confiance moyenne].
- Échelle : GMV de 3 Md€ en 2025 (+32 %), CA de 440 M€, rentable au niveau mondial pour la première fois, valorisation de 5 Md€ [fait] — [Maddyness, 04/02/2026](https://www.maddyness.com/2026/02/04/back-market-devient-a-son-tour-rentable-pour-la-premiere-fois/).
- 17 M de clients, la France reste le premier marché [fait] — [Back Market, CP 2025](https://www.backmarket.fr/fr-fr/c/press-release/2025-business-growth).

**Audit d'acquisition d'un fonds de commerce**
- Aucune obligation légale. **L'acheteur le commande et le paie** auprès d'un expert-comptable, d'un commissaire aux comptes ou d'un avocat [fait] — [l-expert-comptable.com](https://www.l-expert-comptable.com/a/37284-l-audit-d-acquisition-pour-la-reprise-d-entreprise.html) ; [Le Coin des Entrepreneurs](https://www.lecoindesentrepreneurs.fr/audit-d-acquisition/).
- Moment : après la lettre d'intention ou le protocole, avant l'acte de cession. Pour un fonds, le périmètre est réduit (pas de reprise des dettes) [fait] — [Legalstart](https://www.legalstart.fr/fiches-pratiques/demarches-creation/due-diligence/).
- Prix : pas de tarif standard. Une due diligence express coûte « à partir de 4 000 € » chez un cabinet parisien [fait, prix d'appel, confiance basse] — [Hayot Expertise](https://hayot-expertise.fr/services/audit-acquisition-due-diligence-paris) ; [Keobiz](https://www.keobiz.fr/fiches-pratiques/creation-dentreprise/audit-d-acquisition/).
- **Utilisateurs : l'acquéreur et son banquier** [hypothèse, confiance moyenne].

**Expertise d'art**
- L'expert détermine l'authenticité, la date et la valeur d'une œuvre. La profession n'est pas réglementée. En vente publique, l'expert est rémunéré par un pourcentage des ventes (3,5 à 8 %) [fait, confiance moyenne] — [CIDJ](https://www.cidj.com/metiers/expert-d-art-experte-d-art).
- Honoraires indicatifs : 200 à 400 €/h pour un expert CNES, 200 à 600 € pour une expertise ponctuelle d'un objet. Une expertise est recommandée dans les 6 mois après l'achat d'une œuvre de plus de 20 000 €, pour l'assurance [fait, confiance basse : site commercial] — [France Épargne](https://www.france-epargne.fr/academy/assurance-patrimoine/comment-faire-expertiser-sa-collection-d-art-pour-l-assurance-guide-complet-2025).
- **Client : l'acheteur en achat de gré à gré ; en vente aux enchères, le vendeur et la maison de vente. Utilisateurs : l'acheteur et l'assureur** [fait, confiance moyenne].

### Inferences
- L'expertise maritime est l'analogue le plus proche de la cible. Elle concerne un bien cher et complexe, acheté rarement par un particulier, sans obligation légale. Elle est devenue habituelle grâce à **l'assureur et la banque**, et elle se rentabilise par la renégociation.
- En immobilier français, un partenariat avec un assureur MRH ou emprunteur, ou une banque, qui accorde un avantage tarifaire en échange du rapport, pourrait reproduire ce levier [hypothèse].
- La visite d'achat équine montre qu'un rapport devient habituel quand il protège juridiquement l'acheteur. Positionner le rapport comme pièce opposable dans les litiges pour vice caché (avec horodatage et constat contradictoire) renforcerait sa valeur [hypothèse].
- Back Market et Aramis montrent que le client peut être **le vendeur professionnel ou la plateforme** quand le standard d'état accélère la vente. En immobilier : agences, marchands de biens, promoteurs en VEFA et portails d'annonces [hypothèse].
- Le seuil d'environ 1 à 3 % de la valeur, accepté pour un bateau, une œuvre d'art ou un fonds, ne se transpose pas : un logement vaut 10 à 20 fois plus. Le prix toléré se raisonne en montant absolu, quelques centaines d'euros, comme aux États-Unis et au Royaume-Uni [inférence].

### Gaps
- Aucun tarif fiable n'a été trouvé pour la visite vétérinaire d'achat (examen clinique et radiographies), ni de statistique de recours.
- Les définitions officielles des grades Back Market (Correct, Très bon, Parfait, Premium) n'ont pas été lues.
- Aucune statistique de volume pour l'expertise maritime ou l'audit de fonds de commerce.
- Le délai de 10 ou 30 jours pour le vice rédhibitoire équin n'a pas été vérifié dans le Code rural (articles L213-1 et suivants).

---

## 4. Synthèse transversale : ce qui rend le contrôle obligatoire ou habituel, qui paie, quel prix relatif est accepté

### Takeaway
Quatre leviers ont créé l'usage :
1. **la loi** : CT automobile, HIP, ACT ;
2. **un tiers prescripteur dans la chaîne de transaction** : agent américain, assureur ou banque pour les bateaux et l'art ;
3. **une plateforme qui contrôle l'annonce** : Leboncoin et La Centrale, Back Market ;
4. **la valeur juridique de preuve** : cheval.

Le marketing seul (inspection VO volontaire, RICS au Royaume-Uni) laisse l'usage minoritaire. Payée par le vendeur, l'inspection n'est crédible que si elle est normée, réalisée par des personnes qualifiées et contrôlée (CT, ACT). Sinon, l'acheteur ne lui fait pas confiance (HIP). En immobilier, le prix accepté se situe autour de 0,1 à 0,2 % de la valeur, soit quelques centaines d'euros.

### Cited Findings

| Analogue | Client (payeur) | Utilisateur | Levier d'adoption | Prix | % valeur | Sources |
|---|---|---|---|---|---|---|
| CT auto (FR) | Vendeur | Acheteur | Loi (1992) | ~78-83 € | ~0,5 % [estim.] | [J2R](https://j2rauto.com/reseaux/controle-technique-ce-quil-faut-retenir-du-bilan-2024), [LeLynx](https://www.lelynx.fr/assurance-auto/conduite/legislation/controle-technique/prix-controle-technique/) |
| HistoVec (FR) | État (gratuit) | Acheteur | Service public, plateformes | 0 € | 0 | [Service-Public](https://www.service-public.gouv.fr/particuliers/vosdroits/R52957) |
| Rapports d'historique (FR/UE) | Acheteur (B2C), vendeur ou plateforme | Acheteur | Marketing anti-fraude, intégration aux annonces | 15-30 € | ~0,1-0,2 % [estim.] | [CarVerif](https://carverif.fr/pages/autoviza-vs-car-verif), [JA 2021](https://journalauto.com/services/leboncoin-ajoute-lhistorique-des-vehicules-et-la-garantie-panne-mecanique/) |
| Inspection VO (FR) | Acheteur | Acheteur | Aucun (niche) | 200-400 € | ~1,3-2,7 % [estim.] | [JDN](https://www.journaldunet.com/story/1550963-cd1-voiture-occasion-controle/) |
| Aramis / Back Market (FR) | Vendeur pro ou plateforme | Acheteur | Standard imposé par la plateforme | inclus | n.d. | [Aramis](https://www.aramisauto.com/mobilite-responsable/voiture-occasion-reconditionnee/), [Maddyness](https://www.maddyness.com/2026/02/04/back-market-devient-a-son-tour-rentable-pour-la-premiere-fois/) |
| Expertise maritime (FR) | Acheteur | Acheteur, assureur, banque | Exigence assureur et banque | 400-1 000 € | < 2 % | [Figaro Nautisme](https://figaronautisme.meteoconsult.fr/actus-nautisme-bateaux/2025-02-12/75446-pourquoi-un-expert-maritime-est-indispensable-pour-acheter-un-bateau-doccasion) |
| Visite d'achat cheval (FR) | Acheteur | Acheteur (preuve) | Usage et valeur juridique | n.d. | n.d. | [AGN](https://www.agn-avocats.fr/?p=14824) |
| Audit de fonds (FR) | Acquéreur | Acquéreur, banque | Usage professionnel | ≥ 4 000 € | ~2 % [hyp.] | [Hayot](https://hayot-expertise.fr/services/audit-acquisition-due-diligence-paris) |
| Expertise d'art (FR) | Acheteur, ou vendeur en vente publique | Acheteur, assureur | Assureur, maison de vente | 200-600 €/objet | ~1-3 % [estim.] | [France Épargne](https://www.france-epargne.fr/academy/assurance-patrimoine/comment-faire-expertiser-sa-collection-d-art-pour-l-assurance-guide-complet-2025) |
| Home inspection (US, étranger) | Acheteur | Acheteur | Agent et clause suspensive | ~343-400 $ | ~0,1 % [estim.] | [NAR/ASHI 2001](https://cdn-e1.nachi.org/documents/energy/NAR-Home-Inspector-Study.pdf) |
| RICS survey (UK, étranger) | Acheteur | Acheteur | Volontaire (9,7 %) | 400-850 £ | 0,14-0,21 % | [Property Reporter](https://www.propertyreporter.co.uk/worrying-data-reveals-fewer-than-10-of-buyers-are-instructing-home-surveys.html) |
| HIP (UK, étranger, échec) | Vendeur | Acheteur (peu de confiance) | Loi 2007, suspendue en 2010 | n.d. | n.d. | [GOV.UK](https://www.gov.uk/government/news/hips-failed-because-no-one-trusted-them) |
| Building & pest (AU, étranger) | Acheteur ; dans l'ACT, le vendeur avance et l'acheteur rembourse | Acheteur | Enchères sans condition ; loi dans l'ACT | 450-900 AUD | < 0,1 % [hyp.] | [ACT Act s.9 et s.18](https://legislation.act.gov.au/DownloadFile/a/2003-40/current/PDF/2003-40.PDF) |

### Inferences

**Payé par le vendeur, par l'acheteur ou par une plateforme**
- *Payé par le vendeur* (CT, HIP, ACT, DDT français) : ce modèle n'existe que sous contrainte légale. Il fonctionne si le référentiel est public, si les contrôleurs sont agréés et si le prix est bas (CT). Il échoue s'il est vécu comme une taxe sans valeur de confiance (HIP).
- *Payé par l'acheteur* (US, UK, bateau, cheval, art, fonds) : c'est le modèle dominant pour l'inspection approfondie. Il devient massif seulement si un prescripteur l'insère dans le processus : agent et clause aux États-Unis, assureur et banque pour les bateaux.
- *Payé par une plateforme ou un vendeur professionnel* (Leboncoin, La Centrale, Aramis, Back Market) : le coût du contrôle est intégré au prix de vente ou à la commission, et l'argument de vente est la confiance.

**Recommandation de séquençage pour la startup [hypothèse]**
1. Un produit acheteur à quelques centaines d'euros (inspection physique et rapport normé), vendu au moment du compromis, avec une clause suspensive type.
2. Des prescripteurs : courtiers en crédit, banques, assureurs MRH ou emprunteurs, notaires. C'est le levier de l'expertise maritime et des États-Unis.
3. Une version « annonce certifiée » payée par le vendeur ou l'agence, sur le modèle Autoviza-Leboncoin, avec une indépendance garantie par une norme et une assurance RC.
4. À long terme, un plaidoyer pour un rapport d'état annexé au compromis selon le modèle de l'ACT (le vendeur avance, l'acheteur rembourse), en évitant l'écueil du HIP.

**Prix relatif accepté** : les données suggèrent un ordre de grandeur de 0,1 à 0,3 % de la valeur du bien en immobilier (US, UK, AU), contre 0,5 à 3 % pour des biens moins chers (VO, bateau, art). Pour un logement français moyen, cela vise environ 300 à 700 € [estimation, confiance moyenne].

**Ce qui a fait basculer l'usage** : chaque fois, un acteur dont le risque est réduit par le rapport l'a imposé ou recommandé.
- L'État : la sécurité routière pour le CT.
- L'agent : sa responsabilité aux États-Unis.
- L'assureur et la banque : leur risque de sinistre ou de crédit pour les bateaux et l'art.
- La plateforme : ses litiges et sa réputation pour Back Market et Leboncoin.

La question clé pour la startup est donc : quel acteur du marché immobilier français voit son risque réduit par le rapport ? Les candidats sont le notaire, l'agent (devoir de conseil), la banque (garantie du prêt), l'assureur MRH et l'assureur emprunteur [hypothèse].

### Gaps
- Pas de prix moyen de VO entre particuliers ni de prix médian immobilier dans les sources téléchargées : les pourcentages VO et Australie reposent sur des hypothèses de valeur.
- Aucune donnée sur la disposition à payer des acheteurs immobiliers français (hors périmètre ; voir les notes d'autres chercheurs).
- Le rôle exact des lenders américains (FHA, VA) dans la généralisation de l'inspection n'a pas été documenté.
