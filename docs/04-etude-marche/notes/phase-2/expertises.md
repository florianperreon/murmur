# Catalogue des diagnostics, inspections et expertises possibles avant ou autour de l'achat d'un logement existant (France, novembre 2026)

Conventions :
- Chaque constat porte l'identifiant de sa source (E01 à E32). Les sources sont décrites dans `data/sources/expertises.csv`, et les fichiers bruts sont dans le même dossier. Quand une page était bloquée (403), j'ai gardé un extrait `.md` avec l'URL ; ces extraits viennent du moteur de recherche et n'ont pas été relus sur la page complète.
- Les identifiants A.. et P.. renvoient aux notes de la phase 1 (`alternatives_indirectes.md`, `initiatives_publiques.md`). Je les ai lus comme données, sans retélécharger leurs sources.
- Statut : **[fait]** pour une affirmation publiée par la source ; **[estimation]** pour une fourchette de prix ou de délai publiée par un site commercial ; **[hypothèse]** pour mon interprétation. La confiance est notée haute, moyenne ou faible.
- Catalogue complet (41 lignes, 15 colonnes) : `data/grilles/catalogue_expertises.csv`.

---

## 1. Diagnostics obligatoires du DDT et audit énergétique : périmètre, limites, prix, validité

### Takeaway
Le DDT est payé par le vendeur. Il est exigible au plus tard **à la promesse**, donc après l'offre. Seuls l'ERP (remis à la 1re visite) et l'étiquette DPE (dans l'annonce) arrivent avant l'offre. Selon les sites de prix, un pack coûte de 250 à 800 €, et de 900 à 1 800 € pour une maison E/F/G avec audit. Son périmètre est sanitaire, sécuritaire et énergétique, et il est essentiellement visuel. Il ne dit rien de la structure, de la toiture, de l'humidité ni du coût des travaux, sauf l'audit, qui ne chiffre que la rénovation énergétique.

### Cited Findings
**Liste et conditions (maison et appartement)**
- **[fait, haute]** Le DDT comprend : le DPE (pour une maison, si la surface de plancher atteint au moins 50 m²) ; l'audit énergétique si la maison est classée E, F ou G ; le CREP si la construction date d'avant le 01/01/1949 ; l'état amiante si le permis date d'avant le 01/07/1997 ; les états électricité et gaz si l'installation a plus de 15 ans ; l'assainissement si l'installation est autonome, ou en collectif « uniquement sur certains territoires ou s'il existe un arrêté municipal » ; l'état termites en zone fixée par arrêté préfectoral ; l'état des risques ; le diagnostic bruit en zone d'exposition au bruit des aéroports. Le DDT est joint « à la promesse de vente ou à l'acte de vente ». L'acte doit mentionner le risque de mérule si une zone est délimitée par arrêté. En copropriété, la promesse indique la surface Carrez. Page vérifiée le 07/03/2025. — [E01 Service-Public](https://www.service-public.fr/particuliers/vosdroits/F10798)
- **[fait, haute]** L'état des risques est remis « lors de la 1re visite » si le bien est situé dans une zone à risque. L'annonce doit renvoyer vers Géorisques. — [E24 Service-Public F2604](https://www.service-public.gouv.fr/particuliers/vosdroits/F2604)

**Validité (vente)**
- **[fait, moyenne]** ERP et termites : 6 mois. Électricité, gaz et assainissement non collectif : 3 ans (6 ans en location pour le gaz et l'électricité). Audit énergétique : 5 ans. DPE : 10 ans, mais les DPE réalisés avant le 01/07/2021 ne sont plus valables. CREP : 1 an s'il est positif, illimité s'il est négatif. Amiante négatif (réalisé après 2013) : illimité. Carrez : illimitée sauf travaux. Boutin : location seulement. La validité s'apprécie à la date de l'acte authentique. — [E02 Qoridor](https://blog.qoridor.fr/article/validite-diagnostics-immobiliers) (source privée, cohérente avec E07 et E15)
- **[fait, moyenne]** Depuis le 01/01/2026, le coefficient de conversion de l'électricité est passé de 2,3 à 1,9, ce qui a reclassé environ 850 000 logements chauffés à l'électricité. Le numéro ADEME d'un DPE se vérifie en ligne sur l'Observatoire DPE-Audit. — [E02](https://blog.qoridor.fr/article/validite-diagnostics-immobiliers)
- **[fait, haute]** Assainissement non collectif : le rapport du SPANC doit dater de moins de 3 ans à l'acte, et l'acquéreur doit faire les travaux au plus tard 1 an après l'acte. Raccordement au collectif : le rapport doit dater de moins de 10 ans, et les travaux sont à faire sous 2 ans. — [E07 Justice.fr](https://www.justice.fr/fiche/diagnostic-immobilier-assainissement-eaux-usees-assainissement-collectif-non-collectif)

**Prix (tarifs libres)**
- **[estimation, moyenne]** Prix unitaires 2026 : DPE 100-250 € ; audit énergétique 500-1 000 € ; amiante 80-150 € ; CREP 100-200 € ; électricité 80-150 € ; gaz 100-150 € ; termites 100-200 € (100-300 € pour un état parasitaire complet) ; assainissement non collectif 100-200 € (redevance du SPANC) ; Carrez 70-150 €. Packs : studio ou T2 250-450 €, T3/T4 300-600 €, maison 400-800 €, maison E/F/G avec audit 900-1 800 €. L'ERP est gratuit sur Géorisques, alors que certains cabinets le facturent 20 à 40 €. — [E03 Qoridor](https://blog.qoridor.fr/article/prix-diagnostic-immobilier)
- **[estimation, faible]** Les comparateurs donnent des fourchettes un peu différentes : plomb 90-300 €, électricité 70-190 €, pack maison moyen d'environ 605 € (résumés de recherche SeLoger, MySweetImmo, non téléchargés). Les ordres de grandeur sont les mêmes.

**Audit énergétique**
- **[fait, haute]** Il est obligatoire pour la vente d'une maison individuelle ou d'un immeuble en monopropriété classé F ou G (promesses signées depuis le 01/04/2023), E depuis le 01/01/2025, et D à partir du 01/01/2034. Outre-mer : F et G depuis le 01/07/2024, E à partir de 2028. Il peut être réalisé par des architectes inscrits à l'Ordre et formés, des professionnels RGE et des diagnostiqueurs habilités, sans sous-traitance possible. Il exige au moins une visite. Le rapport est remis dans le mois qui suit la visite. Il contient des scénarios de travaux pour atteindre la classe B (ou un parcours aménagé vers C, D ou E), le coût estimé des travaux et les aides possibles. — [E16 Justice.fr](https://www.justice.fr/fiche/audit-energetique-cas-vente-bien-immobilier-dit-passoire-thermique) ; [E15 economie.gouv.fr](https://www.economie.gouv.fr/particuliers/audit-energetique-obligation-proprietaires-vente-logements-energivores)
- **[hypothèse, haute]** Les appartements en copropriété ne sont pas concernés : le texte vise les maisons et les monopropriétés (E16).

**Limites de périmètre**
- **[fait, haute]** Les repérages amiante du code de la santé publique sont « majoritairement visuels ». Ils ne permettent pas de détecter l'amiante dans les composants non directement accessibles (cloisons, dalles…) et ne remplacent pas un repérage avant travaux. — [E22 Santé.fr](https://www.sante.fr/node/135493)
- **[fait, haute]** Le diagnostic mérule n'est pas obligatoire. L'obligation se limite à informer l'acheteur quand le bien est dans une zone délimitée par arrêté. Un diagnostic volontaire coûte 200 à 400 € et est réalisé par un diagnostiqueur. — [E01](https://www.service-public.fr/particuliers/vosdroits/F10798) ; [E11 MesDépanneurs](https://www.mesdepanneurs.fr/blog/diagnostic-merule) (prix : estimation, moyenne)
- **[fait, haute]** Le raccordement au tout-à-l'égout n'est contrôlé à la vente que si un arrêté municipal l'impose ou dans les territoires listés en Île-de-France. Le contrôle est fait par le service public d'assainissement (SPAC), pas par un diagnostiqueur. En copropriété, c'est le syndic qui le fait réaliser. — [E07](https://www.justice.fr/fiche/diagnostic-immobilier-assainissement-eaux-usees-assainissement-collectif-non-collectif) ; [E08 Banque des Territoires, 2022](https://www.banquedesterritoires.fr/vente-dun-immeuble-raccorde-au-reseau-public-dassainissement-collectif-faut-il-realiser-un)
- **[fait, moyenne]** Un diagnostic périmé ou manquant prive le vendeur de l'exonération de la garantie des vices cachés sur le point concerné. — [E02](https://blog.qoridor.fr/article/validite-diagnostics-immobiliers)

### Inferences
- **[hypothèse, haute]** Les diagnostics sont faits pour le vendeur, qui s'exonère ainsi de la garantie des vices cachés, et payés par lui. Leur moment, à la promesse, et leur périmètre limité laissent sans réponse ce que l'acheteur veut savoir : l'état du bâti et le coût des travaux. Les informations disponibles avant l'offre se limitent à l'étiquette DPE, aux dépenses prévisibles d'énergie de l'annonce et à l'ERP.
- **[hypothèse, moyenne]** L'audit énergétique est le seul document obligatoire qui chiffre des travaux. Il ne concerne que les maisons E à G, et seulement les travaux énergétiques.
- **[hypothèse, moyenne]** Un acheteur peut demander les diagnostics dès la visite, car le vendeur les a souvent commandés à la mise en vente (E02). Rien ne l'oblige toutefois à les donner avant la promesse.

### Gaps
- Je n'ai trouvé aucun prix pour le diagnostic bruit aéroport ni pour le contrôle de raccordement collectif : le tarif de ce dernier est voté localement (E08).
- Les limites techniques des diagnostics électricité et gaz (sécurité, pas conformité complète à la norme) viennent de ma connaissance générale. Je ne les ai pas sourcées dans cette session.
- Je n'ai pas consulté les grilles tarifaires des réseaux de diagnostiqueurs (Kiwidiag et autres).

---

## 2. Contrôles techniques optionnels : contenu, qualification, prix, délai, caractère invasif

### Takeaway
Tous ces contrôles sont payés par l'acheteur et demandent l'accès au bien, donc l'accord du vendeur. La plupart sont visuels ou non destructifs et coûtent de **90 à 1 500 €**. Les seuls vraiment invasifs sont l'étude G5 (sondages du sol), le repérage amiante avant travaux et les sondages d'humidité ou de mérule. Une prise de vue thermique, une inspection caméra ou un avis oral peuvent se faire en une visite. Une expertise écrite avec rapport demande en général **5 à 15 jours**.

### Cited Findings
**Expertise bâtiment, visite-conseil, architecte**
- **[estimation, moyenne]** Prix et délais 2026 selon ABC Travaux : visite-conseil simple 300-500 € (rapport en 3 à 7 jours) ; expertise avant achat 400-900 € (5 à 10 jours) ; expertise fissures 500-1 200 € (1 à 2 semaines) ; expertise humidité ou infiltration 450-1 000 € (1 à 2 semaines) ; taux horaire de 90 à 150 €. Une grille de cabinet affiche : audit avant achat 360 €, analyse de la structure, de la toiture et de la charpente 490 €, humidité 350 €, fissures 300 €. — [E18 ABC Travaux](https://abctravaux.org/prix-expert-en-batiment/)
- **[fait, moyenne]** Le marché va de 400 à 1 500 €. Un cabinet d'architectes francilien propose un avis à distance sur photos à 290 € et une expertise avant achat chiffrée à 690 € TTC, avec intervention sous 72 h et rapport sous 7 jours. Matmut indique une visite de 1 h 30 à 3 h et un rapport rendu en « quelques jours à une semaine » (pré-rapport sous 48 h chez certains experts). Le titre d'expert n'est pas protégé. L'expertise reste « visuelle et non invasive » et se limite aux zones accessibles. — phase 1 A01, A04, A16, A32 (voir `alternatives_indirectes.md`)
- **[fait, moyenne]** Les CAUE donnent des rendez-vous gratuits avec un architecte-conseil, y compris lors de l'achat d'un bâtiment existant. L'architecte ne conçoit pas le projet, et aucune visite sur place n'est documentée. — [E32 CAUE Rhône Métropole / CAUE 93](https://www.lacourneuve.fr/sites/default/files/2023-06/CAUE%20Plaquette%20V7%2015cm.pdf)

**Structure et sol**
- **[fait, haute]** Le diagnostic RGA d'une maison exposée doit être confié à un professionnel qualifié : expert d'assurance, bureau d'études structure ou géotechnique. Il suit 4 étapes, tirées du guide CSTB de 2021 : analyse des documents (dont Géorisques), visite avec relevé des désordres, investigations (perméabilité du sol, étanchéité des regards et canalisations, racines, puis si nécessaire sondages et essais en laboratoire) et diagnostic final (classement des dommages, causes, recommandations). — [E28 Ministère de la Transition écologique, guide RGA](https://www.ecologie.gouv.fr/sites/default/files/documents/prevention_adaptation_remediation_RGA_guide_web.pdf)
- **[estimation, faible]** Une étude G5 (diagnostic d'un ouvrage existant, norme NF P 94-500) coûte 2 000 à 4 000 € selon Habitatpresto, contre 800 à 2 000 € TTC selon ABC Travaux. Les deux sources se contredisent. Une G1 coûte 600 à 1 500 €, mais elle sert à la vente d'un terrain, pas d'un logement. Une reprise de fondations coûte 9 000 à 50 000 €, et jusqu'à 100 000 € en micropieux. — [E06 Habitatpresto](https://www.habitatpresto.com/mag/maconnerie/etude-sol) ; [E30 ABC Travaux](https://abctravaux.org/prix-etude-de-sol-g2/)

**Humidité, thermique, réseaux**
- **[estimation, faible]** Une thermographie infrarouge pour rechercher une fuite coûte 250 à 375 €, environ 300 € en moyenne. Un bilan thermique complet coûte 300 à 1 000 € selon les sources, qui divergent. — [E10 Ootravaux (extrait)](https://www.ootravaux.fr/installation-entretien/plomberie/prix-recherche-fuite-eau.html) ; [E26 MesDépanneurs](https://www.mesdepanneurs.fr/blog/diagnostic-thermique)
- **[estimation, moyenne]** Une inspection des canalisations par caméra coûte 90 à 190 € TTC de l'heure sans rapport (environ 120 € en moyenne). Un rapport détaillé ajoute 90 à 100 €, soit jusqu'à environ 290 €. — [E20 MesDépanneurs](https://www.mesdepanneurs.fr/blog/inspection-camera-canalisation-prix) ; [E09 Ootravaux (extrait)](https://www.ootravaux.fr/installation-entretien/assainissement/tarif-inspection-canalisation-camera.html) (250 € + 90 € de rapport)
- **[estimation, moyenne]** Un test d'infiltrométrie simple coûte 400 à 600 € (100 à 150 m²), et 1 000 à 1 700 € avec un audit énergétique de départ. — [E19](https://www.prix-travaux-m2.com/prix-test-infiltrometrie.php)
- **[fait, haute]** Pour le radon, l'occupant pose un dosimètre intégrateur pendant environ **2 mois entre septembre et avril**, dans le logement occupé (1 ou 2 dosimètres dans les pièces de vie du rez-de-chaussée). Le kit coûte environ 25 €, analyse comprise. On peut aussi passer par un bureau d'études. — [E17 ARS Bretagne](https://www.bretagne.ars.sante.fr/media/1325/download)

**Toiture et drone**
- **[estimation, faible]** Je n'ai trouvé aucune grille tarifaire française pour l'inspection de toiture par drone. À titre de comparaison, aux États-Unis : 150-400 $ pour une inspection visuelle, 400-600 $ en thermique. — [E31 HomeGuide](https://homeguide.com/costs/drone-roof-inspection-cost)

**Amiante avant travaux**
- **[fait, haute]** Le repérage amiante avant travaux (RAT) est obligatoire avant tout travail confié à un professionnel dans un bâtiment d'avant le 01/01/1997. Le donneur d'ordre qui ne le transmet pas s'expose à une amende de plus de 9 000 €. Le repérage couvre le **périmètre des travaux**, par des sondages, et les parties inaccessibles sont signalées dans le rapport. Il relève de la norme NF X 46-020 pour les immeubles bâtis. — [E22 Santé.fr](https://www.sante.fr/node/135493) ; [E21 INRS, mis à jour le 27/10/2026](https://www.inrs.fr/publications/juridique/focus-juridiques/focus-juridique-reperage-amiante-avant-travaux.html)

**Estimation de travaux**
- **[fait, moyenne]** Le Texa (MAIF) chiffre à partir de prix départementaux, sans devis d'entreprise. Le cabinet Construires inclut le chiffrage dans son forfait de 690 €. — phase 1 A03, A16

### Inferences
- **[hypothèse, haute]** Aucun de ces contrôles ne se fait sans accès au bien. Faute d'un droit de l'acheteur à inspecter, tous dépendent de l'accord du vendeur ou de l'agent : il faut une 2e visite ou une visite plus longue.
- **[hypothèse, moyenne]** Le radon (2 mois de pose) et la G5 (sondages et laboratoire) ne sont pas compatibles avec le calendrier de l'achat. Ils relèvent de l'après-achat ou d'une condition suspensive.
- **[hypothèse, moyenne]** Les « diagnostics gratuits » des entreprises de traitement de l'humidité ou des fissures sont un faux concurrent : ils ne sont pas indépendants (A01).

### Gaps
- Je n'ai trouvé aucun prix public pour le repérage amiante avant travaux d'un logement, pour l'économiste de la construction (honoraires sur devis) ni pour une inspection de toiture par un couvreur.
- Je n'ai pas obtenu de source primaire de l'USG, de l'AQC ou de la CDI-FNAIM sur les prix. Les fourchettes viennent de sites commerciaux qui génèrent des devis.
- Je n'ai pas vérifié la réglementation du survol par drone de propriétés privées en ville (catégories DGAC).

---

## 3. Copropriété : DTG, PPT, carnet d'entretien, PV d'AG, pré-état daté

### Takeaway
En copropriété, les meilleures informations techniques existent déjà, sans frais pour l'acheteur : PPT ou projet de PPT, DTG s'il existe, carnet d'entretien, PV d'AG des 3 dernières années. Elles sont **payées par le syndicat** et doivent être remises **au plus tard à la promesse**. Avant l'offre, l'acheteur ne les obtient que si le vendeur accepte de les transmettre, et elles sont longues à lire. L'annonce donne déjà le nombre de lots, les charges et les procédures en cours.

### Cited Findings
- **[fait, haute]** Le vendeur remet au plus tard à la promesse : la fiche synthétique, le règlement de copropriété et l'état descriptif de division, les PV d'AG des 3 dernières années, le carnet d'entretien, les conclusions du DTG s'il existe, le **PPT ou le projet de PPT**, la notice d'information, et les informations financières (charges des 2 derniers exercices, part du fonds de travaux, sommes dues par l'acquéreur, impayés globaux et dette fournisseurs). Page vérifiée le 21/08/2025. — [E24 Service-Public F2604](https://www.service-public.gouv.fr/particuliers/vosdroits/F2604)
- **[fait, haute]** Si ces documents manquent à la promesse, le délai de rétractation de 10 jours ne court qu'à partir du lendemain de leur remise (art. L721-3 CCH). — [E13 INC](https://www.inc-conso.fr/content/logement/copropriete-linformation-du-futur-acquereur)
- **[fait, haute]** L'annonce doit mentionner : copropriété, nombre de lots, charges annuelles du budget prévisionnel, dépenses prévisibles du DPE et procédures liées aux difficultés financières de la copropriété. — [E24](https://www.service-public.gouv.fr/particuliers/vosdroits/F2604)
- **[fait, haute]** Le DTG n'est obligatoire qu'à la mise en copropriété d'un immeuble de plus de 10 ans, ou à la demande du maire ou du préfet en cas de désordres. Sinon, il est facultatif et voté en AG à la majorité de l'article 24. Il couvre l'état apparent des parties et équipements communs, la situation réglementaire, la gestion, le DPE collectif, et donne une liste et un coût sommaire des travaux sur 10 ans. Il est réalisé par un bureau d'études, un architecte ou un thermicien, indépendant et assuré. Son coût est réparti selon les tantièmes. Il est versé au carnet d'entretien et transmis à l'acquéreur. — [E04 Justice.fr](https://www.justice.fr/fiche/diagnostic-technique-global-dtg-copropriete)
- **[estimation, moyenne]** Une étude de l'Agence parisienne du Climat (APC) et de France Rénov', portant sur 2 500 DTG votés dans le Grand Paris, donne un prix moyen de 9 102 € TTC en 2024, soit environ 442 € par logement. La fourchette observée va de 900 à 11 500 €. Chiffre cité de seconde main. — [E05 Opéra Énergie](https://opera-energie.com/prix-dtg-copropriete/)
- **[fait, haute]** Le carnet d'entretien recense les travaux importants réalisés (ravalement, toiture, ascenseur, chaudière, canalisations) et les entreprises qui les ont faits, les contrats d'assurance (dont dommages-ouvrage) et d'entretien, et le PPT avec son échéancier. Le syndic doit en proposer l'accès en ligne aux copropriétaires. Une copie est payante, à un prix fixé librement par le contrat du syndic. Il est annexé à la promesse. — [E14 Justice.fr](https://www.justice.fr/fiche/carnet-entretien-copropriete)
- **[fait, haute]** Le PPPT est obligatoire au-delà de 15 ans après la réception de l'immeuble, pour toutes les copropriétés depuis 2025. Il porte sur 10 ans et n'engage la copropriété qu'après un vote en AG. — phase 1 P18
- **[estimation, moyenne]** Aucun texte n'impose un document intitulé « pré-état daté » ni n'en plafonne le prix : il coûte 200 à 600 € s'il est établi par le syndic. L'état daté, exigé pour l'acte, est plafonné à 380 € TTC depuis le 01/06/2020. — [E12 PAP (extrait)](https://www.pap.fr/vendeur/compromis-vente/qu-est-ce-que-le-pre-etat-date-et-qui-doit-l-etablir/a16970)
- **[fait, haute]** Le RNIC (Anah) est en open data, mais il contient surtout des données d'identification et de procédures. — phase 1 P17

### Inferences
- **[hypothèse, haute]** En copropriété, la matière première d'un « contrôle technique » avant l'offre est documentaire : PPT, DTG, carnet d'entretien, PV d'AG. Elle n'exige aucun déplacement d'expert, mais il faut que le vendeur la transmette tôt. Un service qui lit ces documents et en tire les travaux votés ou probables, avec leur quote-part, est réalisable en moins de 48 h.
- **[hypothèse, moyenne]** Le vendeur a un intérêt à transmettre tôt : sans ces documents à la promesse, la rétractation de l'acheteur est prolongée (E13). Un argument « dossier complet dès la visite » peut donc le convaincre.
- **[hypothèse, moyenne]** Un projet de PPT non voté peut sous-estimer ou surestimer les appels de fonds. Le statut du document compte (phase 1).

### Gaps
- Je n'ai trouvé aucune donnée sur les délais réels des syndics pour fournir le pré-état daté, ni sur la part des copropriétés dotées d'un DTG.
- Je n'ai pas vérifié le texte en vigueur de l'article L721-2 sur Légifrance. La liste vient de Service-Public (vérifiée le 21/08/2025). La page INC (E13) ne mentionne pas le PPT et paraît antérieure à 2023.
- Je n'ai pas trouvé de prix du marché pour une « analyse des documents de copropriété » proposée à l'acheteur.

---

## 4. Contrôles à distance ou sur données seules et leurs limites

### Takeaway
Beaucoup de choses se vérifient gratuitement et en quelques minutes à partir de l'adresse : risques (Géorisques, carte argile 2026), DPE existant (base ADEME), caractéristiques du bâtiment (BDNB), prix des ventes (DVF), urbanisme (GPU), procédures de copropriété (RNIC). Aucune de ces sources ne décrit l'état réel du bien : fissures, humidité, toiture, travaux non déclarés.

### Cited Findings
- **[fait, haute]** L'API Géorisques (sans clé) renvoie un rapport de risques par coordonnées, y compris des risques hors ERP comme l'argile et les remontées de nappe. La carte RGA 2026 est en licence ouverte. La BDNB, DVF, l'API Carto GPU et le cadastre sont accessibles sans coût de licence. — phase 1 P07, P43, P12, P13 (voir `initiatives_publiques.md`)
- **[fait, moyenne]** Un DPE se vérifie par son numéro ADEME sur l'Observatoire DPE-Audit, qui donne la classe, la date et l'échéance. « Un DPE introuvable dans la base est un signal d'alerte sérieux. » — [E02](https://blog.qoridor.fr/article/validite-diagnostics-immobiliers)
- **[fait, haute]** Le diagnostic RGA du ministère commence lui-même par une phase documentaire à distance (Géorisques, documents de construction) avant la visite. — [E28](https://www.ecologie.gouv.fr/sites/default/files/documents/prevention_adaptation_remediation_RGA_guide_web.pdf)
- **[fait, haute]** Le CIL, censé tracer l'historique du logement, est quasi absent dans l'existant : 95 % des carnets portent sur du neuf. — phase 1 P38

### Inferences
- **[hypothèse, moyenne]** Street View et les photos aériennes historiques (par exemple IGN « Remonter le temps », non vérifié dans cette session) permettent de dater une toiture ou une extension et de repérer une extension non déclarée, en la comparant au GPU et au cadastre. Leur résolution et leur date ne permettent pas de juger de l'état d'une couverture.
- **[hypothèse, haute]** Les données permettent de **qualifier l'exposition** (le bien est dans une zone où ce risque existe). Elles ne permettent pas de **constater un désordre**. Le contrôle sur données est un filtre avant visite, pas un substitut à l'inspection.

### Gaps
- Je n'ai pas vérifié les conditions d'usage de Google Street View ou de l'imagerie satellite pour un service commercial, ni l'existence ou la couverture d'IGN « Remonter le temps » en 2026.
- Je n'ai trouvé aucune source sur la fiabilité des modèles qui détectent l'état d'une toiture à partir d'images aériennes en France.

---

## 5. Ce qui tient en moins de 48 h, sans travaux invasifs, et ce qui exige l'accord du vendeur ; proposition de périmètre « contrôle technique du bâtiment »

### Takeaway
Un « contrôle technique du bâtiment » rapide (moins de 48 h, avant l'offre) et abordable peut combiner trois briques : **(1) contrôle sur données** à l'adresse, gratuit et sans le vendeur ; **(2) lecture des documents** déjà produits (DDT, audit, documents de copropriété), avec l'accord du vendeur pour les transmettre ; **(3) une visite d'inspection visuelle instrumentée** d'1 à 2 h (humidimètre, caméra thermique, fissuromètre, photos), avec l'accord du vendeur pour l'accès. Tout ce qui exige des sondages, un laboratoire, une mesure longue ou un calcul relève de l'expertise complète, après l'offre.

### Cited Findings
- **[fait, moyenne]** Délais publiés : devis de l'expert sous 48 h ouvrées (Izymo), pré-rapport sous 48 h chez certains experts (Matmut), intervention sous 72 h et rapport sous 7 jours (Construires), rapport en 5 à 10 jours pour une expertise avant achat. — phase 1 A02, A04, A16 ; [E18](https://abctravaux.org/prix-expert-en-batiment/)
- **[fait, moyenne]** 89 % des acheteurs font leur offre en moins d'une semaine. — phase 1 A17
- **[fait, haute]** Mesures incompatibles avec 48 h : le radon (2 mois, E17), le rapport d'audit énergétique (1 mois après la visite, E16), la G5 (sondages et laboratoire, E28), le RAT amiante (sondages sur le périmètre des travaux, E21).
- **[fait, haute]** Accès sans le vendeur : ERP et Géorisques, annonce (DPE, charges, lots, procédures), arrêtés mérule et termites, RNIC. — [E24](https://www.service-public.gouv.fr/particuliers/vosdroits/F2604) ; [E01](https://www.service-public.fr/particuliers/vosdroits/F10798)

### Inferences
**Contenu proposé du format rapide (moins de 48 h, avant l'offre)** — [hypothèse, confiance moyenne sur le périmètre, faible sur le prix]
| Brique | Contenu | Accord du vendeur | Base de coût indicative |
|---|---|---|---|
| Données à l'adresse | Géorisques (argile, nappes, inondation, CatNat), cohérence du DPE (ADEME), BDNB (année, matériaux), DVF, GPU, RNIC, imagerie | Non | ≈ 0 € de données (P07, P12, P13) |
| Lecture des documents | DDT existant (anomalies électricité et gaz, amiante, plomb, termites), audit énergétique (budget travaux), assainissement (SPANC), en copropriété PPT, DTG, carnet d'entretien et PV d'AG (travaux votés ou à venir, quote-part) | Oui (transmission avant la promesse) | Temps d'analyse ; pas de frais pour l'acheteur (documents payés par le vendeur ou le syndicat) |
| Visite visuelle instrumentée | Fissures (classement, fissuromètre), humidité (humidimètre), thermographie si saison de chauffe, combles et charpente visibles, toiture vue du sol ou par drone, regards d'assainissement, tableau électrique, chaudière, photos datées | Oui (2e visite d'1 à 2 h) | Repères : visite-conseil 300-500 € (E18), thermographie ≈ 250-375 € (E10), caméra 90-290 € (E20) |
| Restitution | Feu tricolore par lot, liste des points à faire expertiser, fourchette de travaux à partir de ratios (pas de devis) | — | — |

**Ce qui reste du ressort de l'expertise complète (après l'offre, sous condition ou pendant la rétractation)** — [hypothèse, confiance haute]
- Expertise écrite engageant la responsabilité, avec chiffrage (400-1 500 €, 5 à 10 jours).
- Expertise fissures ou structure avec suivi, diagnostic RGA ou G5 avec sondages (800-4 000 €, plusieurs semaines).
- Recherche d'humidité avec sondages, diagnostic mérule avec sondages, analyse de charpente avec poinçonnage.
- Inspection caméra complète des réseaux avec rapport, test d'infiltrométrie (400-600 €), mesure radon (2 mois).
- RAT amiante avant travaux, chiffrage par devis d'entreprises ou par un économiste.

**Autres inférences**
- **[hypothèse, haute]** Le vrai verrou du format rapide est l'accès au bien et aux documents (accord du vendeur ou de l'agent), plus que la technique. Un produit qui fonctionne dans les deux cas, en mode données seules sans accord et en mode visite avec accord, couvre tout le parcours.
- **[hypothèse, moyenne]** L'offre existante la plus proche du format rapide est l'avis oral ou la visite-conseil (300-500 €). Le format 48 h se distinguerait par une restitution écrite standardisée et la fusion avec les données et les documents, ce qu'aucun acteur ne publie aujourd'hui (phase 1).
- **[hypothèse, moyenne]** La thermographie n'est fiable qu'en saison de chauffe (écart de température intérieur/extérieur), ce qui limite cette brique d'avril à octobre.

### Gaps
- Je n'ai trouvé aucune donnée sur le taux d'acceptation par les vendeurs ou les agents d'une 2e visite technique avant l'offre.
- Je n'ai pas vérifié la responsabilité professionnelle et l'assurance nécessaires pour un avis rapide écrit qui ne vaut pas expertise.
- Je n'ai pas trouvé de source sur le temps réel nécessaire pour lire un jeu complet de documents de copropriété (PV, PPT, carnet).
