# Taille du marché de l'achat résidentiel en France et fréquence / coût des « mauvaises surprises » après achat

*Notes de recherche, état au 28/11/2026. Fichiers bruts et `sources.csv` : `data/raw/taille-marche/`. Chaque chiffre porte l'identifiant de sa source (Txx), un statut (**fait** = chiffre publié par la source ; **estimation** = calcul de notre part à partir de faits ; **hypothèse** = choix de modélisation à valider) et un niveau de confiance (élevée / moyenne / faible). Les données antérieures à 2026 sont datées explicitement.*

*Tables extraites (CSV) dans le même dossier : `T_extraction_volumes_transactions_anciens.csv`, `T_extraction_credit_habitat.csv`, `T_extraction_sondage_Qualitel_Ipsos_2022.csv`.*

---

## Q1. Combien de ventes de logements par an en France (ancien, et neuf pour le contexte), 2023-2026 ?

### Takeaway
Le marché de l'ancien tourne autour de **950 000 ventes par an** depuis fin 2025 (958 000 sur 12 mois à fin juin 2026). Les notaires anticipent un repli vers **~920 000 fin 2026**. Le neuf vendu aux particuliers est marginal : **~65 000 réservations par an** (2025). Pour le dimensionnement, on peut retenir **≈ 1 million d'acquisitions de logements par an**, dont ~93 % dans l'ancien.

### Cited Findings
- **2021 : 1 176 000 ; 2022 : 1 115 000 ; 2023 : 869 000** transactions de logements anciens sur 12 mois à fin décembre (premières estimations INSEE, baisse de 26 % en deux ans). Fait, confiance élevée pour l'ordre de grandeur. Ces chiffres ont ensuite été révisés à la hausse (voir plus bas). — [T25 INSEE IPLA 4T2023](https://www.insee.fr/fr/statistiques/fichier/version-html/7928596/IR54_Notaires-IPLA_4T2023.pdf)
- **2024 : 792 000** à fin décembre 2024 en première estimation. Fait, mais chiffre **périmé** depuis la révision de la série. — [T22 INSEE IPLA 4T2024](https://www.insee.fr/fr/statistiques/fichier/version-html/8379336/IR48_Notaires_IPLA_4T2024.pdf)
- **Révision de la série** : l'INSEE précise que « la méthode d'estimation du nombre de transactions de logements anciens a évolué pour tenir compte des obligations déclaratives en vigueur pour les offices notariaux depuis l'été 2021 », d'où une « légère rupture de série en septembre 2022 ». Fait. — [T03 INSEE IPLA 4T2025](https://www.insee.fr/fr/statistiques/fichier/version-html/8745266/IR47_Notaires-IPLA_4T2025.pdf)
- Dans la série révisée : **915 000 à fin janvier 2024**, **point bas de 832 000 à fin septembre 2024**, puis 921 000 à fin septembre 2025 (+11 % sur un an). Fait, confiance élevée. — [T30 Notaires, bilan 2025](https://adrianleeds.com/wp-content/uploads/12-25-25_dp-immobilier-8.12.2025.pdf) ; [T02 Note de conjoncture n°72](https://acte3.notaires.fr/wp-content/uploads/2026/09/Note-de-conjoncture-n°72-Juillet-2026.pdf)
- **2025 : 951 000** sur 12 mois à fin décembre 2025 (révisé à 952 000), après 926 000 fin septembre et 907 000 fin juin 2025. Fait, confiance élevée. — [T03](https://www.insee.fr/fr/statistiques/fichier/version-html/8745266/IR47_Notaires-IPLA_4T2025.pdf) ; [T01 INSEE IPLA 2T2026](https://www.insee.fr/fr/statistiques/fichier/version-html/9040119/IR216_IPLA_2T2026.pdf)
- **2026** : 958 000 à fin février 2026 [T11 Note n°71](https://adrianleeds.com/wp-content/uploads/4-30-26_note-de-conjoncture-71-04_2026-v8-web.pdf) ; 953 000 à fin mars ; **958 000 à fin juin 2026** (provisoire), un volume « quasi stable » depuis le début de l'année. Les ventes représentent **2,5 % du stock de logements**, contre 3,3 % au point haut de 2021. Fait, confiance élevée. — [T01](https://www.insee.fr/fr/statistiques/fichier/version-html/9040119/IR216_IPLA_2T2026.pdf)
- **951 000 ventes sur 12 mois à fin août 2026** (+3,6 % sur un an). Les notaires projettent un retour « autour de 920 000 à la fin de 2026 si le ralentissement se poursuit ». Fait (source secondaire, la note n°73 n'a pas été trouvée en PDF), confiance moyenne. La projection est une estimation des notaires. — [T27 MySweetImmo, 23/10/2026](https://www.mysweetimmo.com/2026/10/23/immobilier-les-prix-baissent-mais-la-reprise-sessouffle/)
- **Neuf, toutes ventes promoteurs (FPI)** : **92 352 logements neufs vendus en 2025**, contre 103 481 en 2024 et 166 980 en 2019. Fait, confiance moyenne (reprise presse de l'Observatoire FPI). — [T18 Batiweb / FPI](https://www.batiweb.com/actualites/conjoncture/apres-une-annee-2025-catastrophique-la-fpi-espere-un-vrai-rebond-en-2026-48237)
- **Neuf vendu aux particuliers (SDES/ECLN)** : 15 536 réservations par des particuliers au T4 2025 (CVS-CJO), soit 54,8 % des logements neufs commercialisés. Fait, confiance élevée. — [T19 SDES](https://www.statistiques.developpement-durable.gouv.fr/commercialisation-des-logements-neufs-vente-aux-particuliers-au-4e-trimestre-2025). La presse rapporte un total 2025 de 64 867 réservations par des particuliers (-6 %), cohérent avec 4 × 15 536 ≈ 62 000. Je n'ai pas téléchargé la source primaire de ce total, donc confiance moyenne.

### Inferences
- **Volume de référence 2026 pour le dimensionnement : 930 000 ventes dans l'ancien** (hypothèse, fourchette 920 000-958 000), plus **~65 000 dans le neuf aux particuliers** (estimation), soit **≈ 1,0 million d'acquisitions par an**. Confiance moyenne à élevée.
- **2024 dans la série révisée : ~830 000-850 000** (estimation, à partir du point bas de 832 000 en septembre 2024 et de la remontée « entamée en octobre 2024 » [T03]). **2023 révisé : ~870 000-915 000** (estimation : 869 000 en première estimation, 915 000 à fin janvier 2024 en série révisée). Confiance moyenne.
- Une transaction correspond à un bien vendu. Un ménage acheteur peut être un couple, mais il y a en pratique **un seul décideur-payeur par transaction**. On assimile donc 1 vente à 1 client potentiel (hypothèse).

### Gaps
- Je n'ai pas pu télécharger la série IGEDD (ex-CGEDD, J. Friggit) ni la note n°73 des Notaires en PDF. Valeurs révisées exactes de fin 2023 et fin 2024 : à relever dans la série longue INSEE/IGEDD.
- Je n'ai pas de répartition maisons / appartements du volume de ventes dans l'ancien avec une source téléchargée. Ce chiffre compte pour pondérer l'exposition au retrait-gonflement des argiles, qui ne concerne que les maisons.
- Je n'ai pas le volume du neuf aux particuliers pour 2023.

---

## Q2. Prix, montant des prêts et segments d'acheteurs (primo-accédants, investisseurs, achat à distance, locaux professionnels)

### Takeaway
Le **prêt moyen est de ~191-194 k€** (178 k€ pour un primo-accédant) et l'apport moyen est inférieur à 40 k€. Une opération financée à crédit pèse donc **~230 k€** en ordre de grandeur. Les **primo-accédants représentent ~44 % de la production de crédit** et l'**investissement locatif ~12 %**. Les acheteurs d'origine étrangère font ~3 % des ventes. Je n'ai pas trouvé de données fiables sur les mutations professionnelles ni sur l'achat de murs commerciaux par les TPE.

### Cited Findings
- **Prix** : -0,8 % sur un an au T2 2026 en France (maisons -1,3 %, appartements -0,1 %), après +1,0/+1,1 % au T4 2025. Fait, confiance élevée. — [T01](https://www.insee.fr/fr/statistiques/fichier/version-html/9040119/IR216_IPLA_2T2026.pdf) ; [T03](https://www.insee.fr/fr/statistiques/fichier/version-html/8745266/IR47_Notaires-IPLA_4T2025.pdf)
- **Prix médians au m² (données 2020-2022)** en métropole hors Alsace-Moselle : **2 040 €/m² pour une maison ancienne, 3 170 €/m² pour un appartement ancien**. Fait, confiance élevée, données anciennes. — [T31 INSEE](https://insee.fr/fr/statistiques/fichier/8286380/IP2025.pdf)
- **Prix de vente médians des maisons anciennes** dans les grandes agglomérations étudiées : **de 202 900 € à 585 800 €** (9 premiers mois de 2025). Fait. — [T30](https://adrianleeds.com/wp-content/uploads/12-25-25_dp-immobilier-8.12.2025.pdf)
- Île-de-France 2025 : prix médian d'acquisition de **285 000 €** pour les Français résidents, 380 000 € pour les Français résidant à l'étranger. Fait. — [T17 Notaires du Grand Paris](https://www.labase-lextenso.fr/documents/standard/ngp-communique-25-06-2026-6a3d39e0c38e0776349253.pdf)
- **Montant moyen des nouveaux crédits à l'habitat** (hors renégociations) : **194 k€ en 2025, 191 k€ sur janvier-avril 2026**. Apport personnel moyen « inférieur à 40 k€ ». Durée moyenne 22 ans 8 mois. **Primo-accédants : prêt moyen 178 k€**, durée 23 ans 10 mois. Fait, confiance élevée. — [T04 Banque de France](https://www.banque-france.fr/system/files/2026-06/Panorama_prets_immobiliers_menages_avril_2026.pdf). L'ACPR donne 193 948 € pour 2025 selon un extrait de recherche, cohérent.
- **Part des primo-accédants** dans la production de crédits hors renégociations : **44,9 % en avril 2026**, après 44,2 % en moyenne l'année précédente [T04](https://www.banque-france.fr/system/files/2026-06/Panorama_prets_immobiliers_menages_avril_2026.pdf) ; **43,7 % en 2025**, +3,1 points sur un an [T06 ACPR](https://acpr.banque-france.fr/system/files/2026-07/202607_AS183_Financement_habitat_2025.pdf). Fait, confiance élevée. **Attention** : c'est une part de la production de crédit, pas des transactions.
- **Investissement locatif** : **12,0 % de la production de crédit habitat en 2025** (14,9 % en 2024). Production totale 2025 de **171,3 Md€** (+29,3 %), dont 77,6 % pour l'acquisition dans l'ancien. Fait, confiance élevée. — [T06](https://acpr.banque-france.fr/system/files/2026-07/202607_AS183_Financement_habitat_2025.pdf)
- Dans le neuf, les ventes aux investisseurs particuliers se sont effondrées après la fin du Pinel, de 19 384 à 9 469 (-51 %) en 2025. Les ventes aux propriétaires occupants atteignent 40 244. Fait, confiance moyenne (chiffres FPI repris par la presse dans les résultats de recherche, non vérifiés dans le fichier T18).
- **Acheteurs d'origine étrangère** : **3 %** des acquéreurs de logements anciens en France en 2025 (-0,2 point). Fait. — [T30](https://adrianleeds.com/wp-content/uploads/12-25-25_dp-immobilier-8.12.2025.pdf)
- **Acquéreurs résidant hors de France** (Île-de-France) : **2 660 achats en 2025, soit 2,2 % des ventes**, à parts presque égales entre étrangers non-résidents (1 340) et Français de l'étranger. Fait. — [T17](https://www.labase-lextenso.fr/documents/standard/ngp-communique-25-06-2026-6a3d39e0c38e0776349253.pdf)
- **Locaux commerciaux / TPE** : aucune série sur les ventes de murs. Pour donner un ordre de grandeur, **< 30 000 fonds de commerce cédés en 2025** (prix moyen 241 781 €, médian 112 700 €). Ce sont des fonds, pas des murs. Fait. — [T32 Altares](https://www.altares.com/wp-content/uploads/ALTARES_Etude-ventes-et-cessions-de-fonds-de-commerce_Bilan-2025-et-T1-2026.pdf)

### Inferences
- **Valeur d'une opération financée à crédit** : ~194 k€ de prêt + < 40 k€ d'apport, soit **~230 k€** (estimation, confiance moyenne ; l'apport peut couvrir les frais de notaire). Un rapport à 100 € représente **~0,04-0,05 %** du montant de l'opération (estimation).
- **Primo-accédants en nombre de transactions : ~35-40 % des ventes de l'ancien, soit ~330 000-370 000 par an** (hypothèse, confiance faible à moyenne). On part de 44 % de la production de crédit, puis on décote parce que les achats au comptant et les achats sans crédit sont surtout le fait de ménages déjà propriétaires.
- **Investisseurs locatifs : ~10-13 % des ventes de l'ancien, soit ~95 000-120 000 par an** (hypothèse, confiance faible). Une partie des investisseurs achète sans crédit.
- **Achat à distance** (étrangers, Français de l'étranger) : ~3 % des ventes, soit **~28 000 par an** (estimation). Je n'ai pas trouvé de mesure des mutations professionnelles.

### Gaps
- Pas de part des primo-accédants **en nombre de transactions**, ni de part des achats au comptant. L'Observatoire Crédit Logement/CSA renvoyait une erreur 404 (T05).
- Pas de part nationale des résidences secondaires dans les achats.
- Pas de données sur les acheteurs en mutation professionnelle ni sur les achats à distance hors étrangers.
- Pas de volume annuel de ventes de murs commerciaux ou de locaux professionnels achetés par des TPE/PME. Piste : DVF agrégé par type de local (Cerema DV3F) ; je n'ai pas téléchargé les fichiers bruts DVF, conformément à la consigne.
- Pas de prix moyen national par transaction issu de DVF.

---

## Q3. À quelle fréquence les acheteurs ont-ils de mauvaises surprises, et quelle est l'exposition du parc aux risques ?

### Takeaway
La seule enquête directe trouvée (Qualitel/Ipsos, 2022) indique que **68 % des acquéreurs récents ont eu au moins une mauvaise surprise** et que **52 % ont découvert des travaux indispensables après l'achat**. L'exposition du parc est massive : **54 % des maisons sont en zone d'argiles moyenne ou forte**, **28 % des logements sont en zone inondable par débordement**, **15 % des ventes concernent des passoires F-G** et **~14 % des logements en copropriété sont dans des copropriétés très fragiles**. Je n'ai trouvé aucune statistique publique du nombre de procès pour vices cachés.

### Cited Findings
**Enquêtes auprès des acquéreurs**
- Baromètre Qualitel/Ipsos **2022**, auprès d'acquéreurs ayant acheté depuis moins de 5 ans. Faits, confiance moyenne (sondage, déclaratif, 2022) :
  - **68 % ont eu au moins une mauvaise surprise une fois installés**. Les cinq plus citées : froid l'hiver 17 %, bruit des voisins 16 %, chaleur l'été 13 %, bruit de la rue 12 %, charges et dépenses 11 %.
  - **56 % avaient identifié des travaux indispensables avant l'achat ; 52 % en ont aussi découvert après**.
  - **84 % ont visité le bien 1 ou 2 fois avant de faire une offre** ; **89 % ont fait leur offre en moins d'une semaine** ; 25 % auraient voulu revisiter.
  - **47 % aimeraient être accompagnés par un professionnel du bâtiment lors des visites** pour un futur achat, et **55 %** parmi ceux qui ont dû faire des travaux imprévus.
  - **44 % souhaitent changer de logement**, et 61 % parmi ceux qui ont eu de nombreuses mauvaises surprises.
  - **45 %** de ceux qui ont eu une mauvaise surprise sur les charges n'avaient pas prêté attention à la classe DPE.
  - Sources : [T08 Ipsos](https://www.ipsos.com/fr-fr/node/948296) ; [T15 communiqué Qualitel](https://www.qualitel.org/uploads/CP_Barometre_QUALITEL_2022_13102022.pdf) ; reprise par [T07 Meilleurtaux](https://www.meilleurtaux.com/credit-immobilier/actualites/2022-octobre/47-francais-auraient-aime-avoir-avis-professionnel-batiment-avant-achat-maison.html)
  - **Mise en garde** : un site (monimmeuble.com) attribue le chiffre de 52 % au baromètre **2025**. Je ne l'ai pas retrouvé dans le baromètre 2025, qui porte sur les aléas climatiques. Il faut le citer comme un chiffre **2022**.
- Baromètre Qualitel/Ipsos **2025** (3 680 Français interrogés). Faits, confiance moyenne :
  - **65 % des propriétaires n'ont obtenu aucune information sur les aléas climatiques avant d'acheter**, et 15 % en ont eu, mais pas assez pour se sentir bien informés.
  - **Seuls 30 % des propriétaires** se sont demandé, au moment du choix, si le logement pouvait être touché par des aléas climatiques.
  - **28 %** des Français ont subi des dégâts matériels dans leur logement actuel au cours des 10 dernières années.
  - Sources : [T21](https://www.qualitel.org/uploads/CP_Barometre_QUALITEL_2025.pdf) ; [T20](https://www.qualitel.org/uploads/Barometre-Qualitel-2025_resultats.pdf)

**Contentieux**
- Une question écrite à l'Assemblée nationale (n°17145, 17ᵉ législature) décrit les difficultés des acquéreurs qui découvrent après la vente « des vices cachés, de non-conformités, de désordres dissimulés ou de diagnostics inexacts » : coût des travaux, expertise, délais, frais d'avocat, solvabilité du vendeur. Fait (qualitatif), sans aucun chiffre. — [T13](https://questions.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE17145.pdf)

**Exposition aux risques**
- **Retrait-gonflement des argiles (RGA)** : **10,4 millions de maisons individuelles (54 % de l'habitat individuel)** sont exposées fortement ou moyennement (édition 2023), et **un peu moins de 10,7 millions** dans l'édition 2025. 48 % du territoire métropolitain est exposé. Fait, confiance élevée. — [T09 SDES](https://www.statistiques.developpement-durable.gouv.fr/edition-numerique/chiffres-cles-risques-naturels/23-retrait-gonflement-des-argiles) ; [T24 SDES 2025](https://www.statistiques.developpement-durable.gouv.fr/les-risques-naturels-en-france-etat-des-connaissances-en-2025)
- **Inondation** : **~11 millions de logements** dans l'enveloppe approchée des inondations potentielles par débordement, soit ~28 % du parc (10,5 M dans l'édition 2023) et ~18 millions d'habitants. **~1,3 million de logements** sont exposés à la submersion marine. Fait, confiance élevée. — [T24](https://www.statistiques.developpement-durable.gouv.fr/les-risques-naturels-en-france-etat-des-connaissances-en-2025) ; [T23](https://www.statistiques.developpement-durable.gouv.fr/edition-numerique/chiffres-cles-risques-naturels/14-exposition-aux-inondations-par-debordement)
- **Passoires thermiques parmi les ventes** : la part des ventes F-G est passée de **11 % (2021) à 17 % (2023), puis 15 % (2024 et T2 2025)**. En 2024, 40 % des ventes portaient sur des logements E-F-G. Fait, confiance élevée. — [T14 Notaires](https://www.notaires.fr/fr/article/tendances-et-evolutions-des-prix-de-limmobilier-octobre-2025) ; [T26](https://www.notaires.fr/fr/actualites/la-valeur-verte-des-logements-en-france-sur-les-transactions-2024) (le chiffre de 40 % E-F-G vient d'un résumé de recherche du même dossier)
- **Copropriétés dégradées** : **114 253 copropriétés « particulièrement fragiles »**, soit 1 483 433 logements (19,3 % du parc étudié par l'Anah, données Filocom 2017), sur 778 790 copropriétés qui comptent 10,2 M de logements. Par ailleurs, 213 000 copropriétés sur 577 000 n'ont pas de syndic. Fait, confiance moyenne (données 2017-2019). — [T16 Sénat 2024](https://www.senat.fr/rap/r23-736-1/r23-736-16.html)
- **Sinistralité CatNat** : la sécheresse représente **53,1 % de la sinistralité** du régime CatNat sur les 10 dernières années, contre 41,2 % depuis 1983. Fait. — [T10 Banque des Territoires / CCR](https://www.banquedesterritoires.fr/catastrophes-naturelles-la-secheresse-lorigine-de-la-moitie-des-degats-assures-en-2025)
- Les demandes de reconnaissance CatNat sécheresse sont **refusées dans environ 50 % des cas en général** (26 % des communes en 2022). Fait (UFC-Que Choisir), confiance moyenne. — [T28](https://www.quechoisir.org/actualite-maisons-fissurees-une-explosion-des-sinistres-en-2022-n112534/)

### Inferences
- Si les taux Qualitel 2022 restent valables en 2026, **~630 000 acheteurs par an auraient au moins une mauvaise surprise** et **~480 000 découvriraient des travaux indispensables après l'achat** (estimation : 930 000 × 68 % et × 52 %, confiance faible à moyenne : sondage déclaratif de 2022, surprises surtout liées au confort).
- **Exposition des ventes**, en supposant que les biens vendus ont le même profil que le parc (hypothèse) :
  - inondation par débordement : ~28 % des ventes, soit **~260 000 par an** ;
  - argiles : 54 % des ventes de maisons ; si les maisons font ~50 % des ventes de l'ancien (hypothèse non sourcée), on obtient **~250 000 ventes de maisons par an en zone d'argiles moyenne ou forte** ;
  - passoires F-G : 15 % des ventes, soit **~140 000 par an** (estimation, confiance moyenne à élevée) ;
  - copropriétés très fragiles : ~14,5 % des logements en copropriété (1,48 M / 10,2 M ; estimation à partir de données 2017-2019, confiance faible).
- Les deux enquêtes Qualitel montrent que l'information arrive tard : décision en moins d'une semaine pour 89 % des acheteurs, aucune information sur les risques climatiques pour 65 % des propriétaires. Cela va dans le sens d'un service *avant l'offre*.

### Gaps
- **Je n'ai trouvé aucune statistique publique du nombre d'affaires pour vices cachés immobiliers** : les Références statistiques Justice ne ventilent pas ce contentieux. Il faudrait une demande au SDSE (ministère de la Justice) ou une exploitation de la jurisprudence (Judilibre).
- Je n'ai pas trouvé d'enquête récente (2024-2026) d'Ifop, OpinionWay, BVA, de l'UFC ou de la CLCV sur les regrets ou les travaux imprévus après achat. La seule source solide est Qualitel/Ipsos 2022. Je n'ai pas retrouvé la taille de l'échantillon d'acquéreurs de 2022.
- Je n'ai pas relevé de chiffres sur les sols pollués (SIS, CASIAS) ni sur les risques technologiques (PPRT) faute de temps.
- Je n'ai pas le stock ONRE de passoires thermiques ; seule leur part dans les ventes est disponible.

---

## Q4. Combien coûtent ces surprises ?

### Takeaway
Je n'ai trouvé **aucune mesure directe du coût moyen des « travaux imprévus après achat »**. Les indicateurs indirects sont élevés pour les risques structurels : **16 500 à 21 000 € par sinistre sécheresse**, et 20 % des sinistrés climatiques au-delà de 10 000 €. La **décote d'un logement F ou G** va de **8 à 32 %** du prix. Les travaux ordinaires des acquéreurs récents restent modestes (médiane 4 000 €, données 2013).

### Cited Findings
- **Coût moyen d'un sinistre sécheresse : 21 000 € par maison** sur 1990-2015 (CCR). Fait, confiance élevée, données anciennes. — [T09 SDES](https://www.statistiques.developpement-durable.gouv.fr/edition-numerique/chiffres-cles-risques-naturels/23-retrait-gonflement-des-argiles)
- **Coût moyen d'un sinistre RGA : 16 500 €**, chiffre attribué au ministère par la presse (août 2026). Fait (source secondaire), confiance moyenne. — [T29 Economie Matin](https://www.economiematin.fr/?p=229988)
- La sécheresse a coûté **entre 770 M€ et 1 Md€ de dommages assurés en 2025**. En 2022, le régime CatNat a atteint près de **3,9 Md€, dont plus de 95 % dus à la sécheresse**. Le niveau habituel est désormais d'environ 2 Md€ par an. Fait, confiance élevée. — [T10](https://www.banquedesterritoires.fr/catastrophes-naturelles-la-secheresse-lorigine-de-la-moitie-des-degats-assures-en-2025). L'UFC-Que Choisir cite **3,5 Md€** indemnisés pour les maisons fissurées en 2022 [T28](https://www.quechoisir.org/actualite-maisons-fissurees-une-explosion-des-sinistres-en-2022-n112534/). Les deux chiffres diffèrent selon le périmètre.
- **Sinistralité sécheresse cumulée de 1995 à 2019 : un peu plus de 12 Md€**, soit ~480 M€ par an en moyenne. Fait. — [T09](https://www.statistiques.developpement-durable.gouv.fr/edition-numerique/chiffres-cles-risques-naturels/23-retrait-gonflement-des-argiles)
- Pour **20 % des Français touchés par un aléa climatique, la réparation a dépassé 10 000 €**. 67 % des sinistrés ont été indemnisés, dont 28 % seulement en totalité (Qualitel 2025). Fait, confiance moyenne. — [T21](https://www.qualitel.org/uploads/CP_Barometre_QUALITEL_2025.pdf)
- **Décote des passoires** par rapport à un logement D (transactions 2024) : **de -8 % à -23 % pour un logement F et de -14 % à -32 % pour un logement G**, selon les régions. Fait, confiance élevée. — [T12 Notaires, Valeur verte](https://www.actu-environnement.com/media/pdf/news-47363-etude-ventes-passoires-thermiques-2024-notaires.pdf)
- **Travaux des acquéreurs récents (enquête Logement 2013)** sur les 12 derniers mois : **1er quartile 1 200 €, médiane 4 000 €, 3e quartile 10 000 €**. Pour les primo-acquéreurs récents : 420 €, 2 000 € et 6 000 €. Ces montants couvrent tous les travaux, pas seulement les imprévus. Fait, confiance élevée, **données anciennes (2013)**. — [T35 INSEE](https://www.insee.fr/fr/statistiques/fichier/2586026/LOGFRA17l7_F7.7.pdf)
- Dans l'enquête Qualitel 2022, **18 %** des acquéreurs ont dû revoir leur budget à la hausse, de **12 % en moyenne**. Il s'agit du prix d'achat, pas de travaux imprévus. Fait. — [T08](https://www.ipsos.com/fr-fr/node/948296)

### Inferences
- Sur une opération moyenne de ~230 k€, la décote F (8-23 %) représente **~18 000-53 000 €** (estimation). Un acheteur qui ignore ou sous-estime l'étiquette DPE et paie un prix proche du marché « D » s'expose à une perte de cet ordre à la revente.
- Un sinistre argiles (16 500-21 000 €) dépasse nettement le seuil de 5 000 €, et l'indemnisation reste incertaine : environ 50 % de refus CatNat [T28] et un remboursement total pour seulement 28 % des sinistrés climatiques [T21].
- Les surprises les plus fréquentes (froid, bruit, chaleur, charges) ont un coût que les sources ne chiffrent pas. Il est probablement souvent inférieur à 5 000 €, sauf pour l'isolation ou le chauffage (hypothèse).

### Gaps
- Pas de coût moyen des travaux imprévus découverts après achat (ni Qualitel, ni assureurs, ni courtiers).
- Pas de montant moyen d'un litige pour vices cachés (expertise, dommages et intérêts, réduction de prix).
- Pas de coût moyen récent (2023-2025) d'un sinistre sécheresse publié par France Assureurs ou la CCR et téléchargé.
- Pas de coût moyen des appels de fonds pour travaux en copropriété dégradée.

---

## Q5. Calcul bottom-up : TAM / SAM / SOM, hypothèses explicites

### Takeaway
Avec ~1 million d'acquisitions par an et un rapport à 100 €, le **TAM est d'environ 100-200 M€ par an**, selon le nombre de biens analysés par acheteur. Le **SAM (primo-accédants et investisseurs dans l'ancien) est d'environ 100 M€**. Le **SOM réaliste à 3 ans est d'environ 1 M€ par an**, dans une fourchette de 0,1 à 7 M€. Le paramètre le plus incertain est le **taux d'adoption**, suivi du **nombre de rapports par acheteur**.

### Cited Findings (entrées)
- Ancien : ~950 000 ventes en 2025 [T03], 958 000 sur 12 mois à fin juin 2026 [T01], projection ~920 000 fin 2026 [T27]. Faits.
- Neuf aux particuliers : ~15 500 réservations par trimestre (T4 2025) [T19]. Fait.
- Primo-accédants : 44-45 % de la production de crédit [T04] [T06] ; investissement locatif : 12 % [T06] ; acquéreurs d'origine étrangère : 3 % [T30]. Faits.
- Prêt moyen 191-194 k€ [T04]. Fait.
- 47 % des acquéreurs récents voudraient être accompagnés par un professionnel du bâtiment lors des visites [T08]. Fait, déclaratif.
- Prix de référence fournis par l'équipe : rapport 50-200 € ; visite d'expert avant achat ~300-600 €. **Hypothèse de l'équipe, non vérifiée dans cette recherche** (le benchmark des concurrents relève d'un autre volet).

### Inferences — calcul (toutes les lignes sont des **estimations** reposant sur des **hypothèses** listées)

**Hypothèses de modélisation**

| # | Hypothèse | Valeur centrale | Fourchette | Base | Confiance |
|---|---|---|---|---|---|
| A1 | Ventes dans l'ancien en 2026 | 930 000 | 920 000-958 000 | T01, T03, T27 | élevée |
| A2 | Ventes du neuf aux particuliers | 65 000 | 60 000-70 000 | T19 | moyenne |
| A3 | Biens analysés (rapports) par acheteur avant l'offre | 2 | 1-3 | aucune source, à tester en interview | faible |
| A4 | Prix d'un rapport | 100 € | 50-200 € | benchmark équipe | moyenne |
| A5 | Part des primo-accédants dans les ventes de l'ancien | 40 % | 35-45 % | T04, T06, décotés | faible à moyenne |
| A6 | Part des investisseurs locatifs dans les ventes de l'ancien | 12 % | 10-13 % | T06 | faible |
| A7 | Adoption à 3 ans dans le SAM | 1 % | 0,3-3 % | aucune source | faible |
| A8 | Part des clients prenant une visite d'expert (upsell) | 5 % | 2-10 % | aucune source | faible |
| A9 | Prix d'une visite d'expert | 450 € | 300-600 € | benchmark équipe | moyenne |

**TAM** : toutes les acquisitions de logements par des particuliers, un ou plusieurs rapports par acheteur.
- Acheteurs : 930 000 + 65 000 ≈ **995 000, arrondi à 1,0 M**.
- Rapport seul, 1 rapport × 100 € : **≈ 100 M€ par an**.
- Avec A3 = 2 rapports : **≈ 200 M€ par an** (valeur centrale).
- Fourchette : de 1,0 M × 1 × 50 € = **50 M€** à 1,0 M × 3 × 200 € = **600 M€**.
- Plafond théorique de la visite d'expert : 930 000 × 450 € ≈ **420 M€ par an** si chaque acheteur de l'ancien en prenait une. Ce plafond n'est pas atteignable. Il sert seulement à borner le segment premium.

**SAM** : ancien uniquement, sur les segments où la douleur est la plus forte et l'accompagnement technique le plus faible.
- Le neuf est exclu parce que l'acheteur y dispose de garanties de construction et que le bien n'a pas d'historique (hypothèse).
- Primo-accédants : 930 000 × 40 % ≈ 372 000.
- Investisseurs : 930 000 × 12 % ≈ 112 000.
- Les acheteurs à distance (~28 000) sont déjà en partie inclus et ne sont pas ajoutés, pour éviter le double compte.
- **SAM acheteurs ≈ 480 000 par an**.
- SAM en valeur : 480 000 × 2 × 100 € = **≈ 96 M€ par an, arrondi à ~100 M€**. Fourchette : 480 000 × 1 × 50 € = 24 M€ à 480 000 × 3 × 200 € = 290 M€.
- Contrôle croisé par l'exposition aux risques : ~260 000 ventes par an en zone inondable, ~250 000 maisons par an en zone d'argiles (avec l'hypothèse de 50 % de maisons) et ~140 000 passoires F-G par an (Q3). Ces sous-segments se recoupent, mais chacun pèse 15-30 % des ventes. Le service est donc pertinent pour une large part du marché, pas seulement pour une niche.

**SOM** : part captable à 3 ans.
- Clients : 480 000 × 1 % = **4 800 acheteurs par an**.
- Revenu des rapports : 4 800 × 2 × 100 € = **960 k€**.
- Upsell : 4 800 × 5 % × 450 € = **108 k€**.
- **SOM ≈ 1,07 M€ par an**.
- Bas de fourchette : 480 000 × 0,3 % × 1 × 50 € ≈ **72 k€**, plus un upsell de 1 440 × 2 % × 300 € ≈ 9 k€, soit **≈ 0,08 M€**.
- Haut de fourchette : 480 000 × 3 % × 3 × 200 € ≈ **8,6 M€**, plus un upsell de 14 400 × 10 % × 600 € ≈ 0,86 M€, soit **≈ 9,5 M€**.
- Ce qui fait le plus varier le SOM : l'adoption (×10 entre les bornes), puis le nombre de rapports par acheteur et le prix (×3 et ×4).

**Lecture** : 47 % d'intérêt déclaré pour un accompagnement par un professionnel du bâtiment [T08] donne une borne haute d'*intérêt*, pas un taux d'achat. Un taux d'adoption de 1 % suppose de convertir environ 1 acheteur intéressé sur 47 parmi les primo-accédants et les investisseurs (estimation).

### Gaps
- A3 (nombre de biens analysés avant l'offre) et A7 (adoption) n'ont aucune source. Ce sont les deux paramètres à valider en priorité, par interviews ou par un test de landing page avec prix affiché.
- Le canal B2B2C (courtiers, agents, notaires, banques qui offriraient le rapport) n'est pas modélisé. Il pourrait changer fortement l'adoption.
- Le segment des locaux professionnels pour TPE n'est pas chiffrable avec les sources trouvées.

---

## Q6. Que disent les sources des hypothèses de l'équipe H1 et H2 ?

### Takeaway
**H1 est soutenue** (confiance moyenne) : 68 % des acquéreurs récents ont eu une mauvaise surprise, 52 % ont découvert des travaux indispensables après l'achat et 47 % voudraient l'avis d'un professionnel du bâtiment. Le chiffre date de 2022 et les surprises citées touchent surtout le confort. **H2 n'est que partiellement soutenue** (confiance faible à moyenne) : aucune source ne chiffre directement les surprises. Le seuil de 5 000 € est clairement dépassé pour les risques structurels (argiles, passoires), mais probablement pas pour les surprises les plus fréquentes.

### Cited Findings
**Pour H1** (« beaucoup d'acheteurs découvrent après l'achat un problème qu'ils auraient voulu connaître avant »)
- 68 % ont eu au moins une mauvaise surprise ; 52 % ont découvert des travaux indispensables après l'achat ; 25 % auraient voulu revisiter avant de décider ; 47 % voudraient un professionnel du bâtiment lors des visites, et 55 % parmi ceux qui ont eu des travaux imprévus. Faits (2022). — [T08](https://www.ipsos.com/fr-fr/node/948296) ; [T15](https://www.qualitel.org/uploads/CP_Barometre_QUALITEL_2022_13102022.pdf)
- 65 % des propriétaires n'ont obtenu aucune information sur les aléas climatiques avant l'achat ; seuls 30 % y ont réfléchi. Faits (2025). — [T21](https://www.qualitel.org/uploads/CP_Barometre_QUALITEL_2025.pdf)
- Les difficultés des acquéreurs qui découvrent des vices ou des diagnostics inexacts sont reconnues au niveau parlementaire. Fait, qualitatif. — [T13](https://questions.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE17145.pdf)

**Contre H1, ou pour la nuancer**
- Les cinq surprises les plus citées touchent le confort (froid 17 %, bruit des voisins 16 %, chaleur 13 %, bruit de la rue 12 %, charges 11 %), pas la structure. Fait. — [T08](https://www.ipsos.com/fr-fr/node/948296)
- 56 % des acquéreurs avaient **déjà** identifié des travaux avant l'achat. Une partie du besoin est donc déjà couverte par les visites et les diagnostics obligatoires. Fait. — [T08](https://www.ipsos.com/fr-fr/node/948296)
- Une partie de l'information existe déjà sans être lue : 45 % de ceux qui ont eu une surprise sur les charges n'avaient pas regardé l'étiquette DPE. Le problème tient en partie à la lisibilité de l'information, pas seulement à sa disponibilité. Fait. — [T08](https://www.ipsos.com/fr-fr/node/948296)

**Pour H2** (« ces surprises coûtent plus de 5 000 € ou bouleversent le projet »)
- Sinistre sécheresse ou argiles : 21 000 € en moyenne (CCR, 1990-2015) [T09] et 16 500 € (presse, 2026) [T29]. Faits.
- 20 % des sinistrés climatiques ont plus de 10 000 € de réparations [T21]. Fait.
- Décote F de -8 à -23 % et G de -14 à -32 % [T12]. Fait.
- « Bouleverse le projet » : **44 % des acquéreurs récents souhaitent changer de logement, et 61 % de ceux qui ont eu de nombreuses mauvaises surprises** [T08]. Fait, mais il ne s'agit que d'une intention.

**Contre H2, ou pour la nuancer**
- Travaux des acquéreurs récents (tous travaux, 2013) : médiane 4 000 €, 3e quartile 10 000 €. Le seuil de 5 000 € se situe près de la médiane de *tous* les travaux, qui ne sont pas tous imprévus. Fait. — [T35](https://www.insee.fr/fr/statistiques/fichier/2586026/LOGFRA17l7_F7.7.pdf)

### Inferences
- Reformulation suggérée pour H2, testable : « **pour les risques structurels et réglementaires (argiles, inondation, passoire F-G, copropriété en difficulté), une surprise coûte en général plus de 5 000 €** ». Les sources ne soutiennent pas ce seuil pour « toutes les surprises ».
- Positionnement suggéré : mettre en avant les risques coûteux et peu visibles à la visite (sol, inondation, copropriété, DPE mal lu) plutôt que le confort. Le confort est le plus fréquent, mais il coûte moins cher et relève en partie de l'appréciation subjective (inférence).

### Gaps
- Pas d'enquête récente (2024-2026) qui mesure à la fois la fréquence et le coût des surprises après achat. Il faudrait la produire nous-mêmes avec une question fermée par tranches de coût (< 1 k€, 1-5 k€, 5-20 k€, > 20 k€).
- Pas de données sur la part des surprises qui auraient pu être détectées avant l'offre, ni par quel moyen (documents publics, visite d'expert, documents de copropriété).
