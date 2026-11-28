# Problèmes les plus courants découverts après l'achat d'un logement ancien en France : fréquence, coût, détectabilité, payeur

*Notes de recherche, état au 28/11/2026. Fichiers bruts, `sources.csv` (identifiants Dxx) et `problemes.csv` (tableau de synthèse) : `data/raw/problemes-courants/`. Les identifiants P1-Txx renvoient aux sources de la phase 1 (dossier `taille-marche`), qui n'ont pas été retéléchargées. Chaque chiffre porte un statut : **fait** (publié par la source), **estimation** (calcul de notre part) ou **hypothèse** (choix à valider), avec une confiance élevée, moyenne ou faible. Les données antérieures à 2026 sont datées.*

*Mise en garde générale : aucune source ne mesure directement la fréquence de chaque défaut **découvert après achat**. Les fréquences ci-dessous mélangent trois choses : (a) la prévalence dans le parc (enquête Logement), (b) les anomalies relevées dans les diagnostics de vente, qui sont donc connues avant la signature, et (c) les surprises déclarées par des acquéreurs (Qualitel 2022). Le tableau indique laquelle des trois s'applique.*

---

## Q0. Classement des problèmes par fréquence et par coût

### Takeaway
**Les plus fréquents** sont l'électricité non conforme (~85 % des diagnostics de vente), l'humidité (~20 % des logements), l'inconfort thermique (17 % des acquéreurs récents ; 15 % des ventes sont des F-G) et le bruit (12-16 %). Les deux premiers sont en principe visibles dans le dossier de diagnostic technique (DDT) ou à la visite.

**Les plus coûteux** sont la décote d'une passoire (18-53 k€ sur une opération moyenne), la mérule (jusqu'à des dizaines de milliers d'euros, non assurée), les argiles et fissures (16,5-21 k€ par sinistre), la toiture (10-50 k€), les gros travaux de copropriété (5-25 k€ par lot) et l'assainissement non conforme (6-18 k€).

Croiser les deux critères fait ressortir **les risques coûteux et mal signalés par les documents obligatoires** : argiles, mérule, toiture, infiltrations, travaux de copropriété à venir, travaux réalisés sans autorisation.

### Cited Findings

**Classement par fréquence** (part des logements ou des acquéreurs concernés)

| Rang | Problème | Fréquence | Nature du chiffre | Statut / confiance | Source |
|---|---|---|---|---|---|
| 1 | Électricité : au moins une anomalie | 84,6 % des diagnostics de vente (maisons 87,5 %, appartements 79,1 %) | diagnostics (b) | fait, moyenne (source secondaire) | [D02 Selectra / ONSE 2025](https://selectra.info/energie/actualites/marche/vente-logement-diagnostic-electrique-anomalies) |
| 2 | Traces d'humidité sur certains murs | 19,5 % des ménages (2020), 20,7 % (2013) | parc (a) | fait, élevée | [D06 INSEE](https://www.insee.fr/fr/statistiques/5348666) |
| 3 | Froid l'hiver / chaleur l'été | 17 % / 13 % des acquéreurs récents | surprises (c) | fait, moyenne (2022) | [P1-T08 Ipsos/Qualitel 2022](https://www.ipsos.com/fr-fr/node/948296) |
| 4 | Bruit des voisins / bruit de la rue | 16 % / 12 % des acquéreurs récents ; 10,1 % des logements jugés bruyants | (c) et (a) | fait, moyenne | [P1-T08](https://www.ipsos.com/fr-fr/node/948296) ; [D06](https://www.insee.fr/fr/statistiques/5348666) |
| 5 | Passoire F-G parmi les ventes | 15 % des ventes (2024) | ventes | fait, élevée | [P1-T14 Notaires](https://www.notaires.fr/fr/article/tendances-et-evolutions-des-prix-de-limmobilier-octobre-2025) |
| 6 | Charges et dépenses plus élevées que prévu | 11 % des acquéreurs récents | (c) | fait, moyenne | [P1-T08](https://www.ipsos.com/fr-fr/node/948296) |
| 7 | Assainissement non collectif non conforme | 37 % des installations contrôlées (biens en ANC uniquement) | contrôles (b) | fait, moyenne | [D01 SISPEA 2024](https://www.eaufrance.fr/sites/default/files/documents/rapport_sispea_2024_vf.pdf) |
| 8 | Exposition aux argiles (maisons) | 54 % des maisons en aléa moyen ou fort | exposition (a) | fait, élevée | [P1-T09 SDES](https://www.statistiques.developpement-durable.gouv.fr/edition-numerique/chiffres-cles-risques-naturels/23-retrait-gonflement-des-argiles) |
| 9 | Zone inondable par débordement | ~28 % des logements | exposition (a) | fait, élevée | [P1-T24 SDES 2025](https://www.statistiques.developpement-durable.gouv.fr/les-risques-naturels-en-france-etat-des-connaissances-en-2025) |
| 10 | Logement en copropriété très fragile | ~14,5 % des logements en copropriété | parc (a) | estimation, faible (Filocom 2017) | [P1-T16 Sénat](https://www.senat.fr/rap/r23-736-1/r23-736-16.html) |
| 11 | Toit percé | 6,2 % des ménages (2020) | parc (a) | fait, élevée | [D06](https://www.insee.fr/fr/statistiques/5348666) |
| 12 | Piscine non déclarée au fisc (indicateur de travaux non déclarés) | 5,7 % des piscines dans 9 départements tests (2022) | fisc | fait, moyenne | [D13 DGFiP](https://www.impots.gouv.fr/sites/default/files/media/2_actu/home/2022/dp_foncier_innovant.pdf) |
| 13 | Dégât des eaux déclaré | 3,6 % des contrats habitation par an (35,6 ‰ en 2025) | sinistres | fait, moyenne | [D12 d'après France Assureurs](https://www.jechange.fr/assurance/habitation/news/degat-des-eaux-toutes-les-19-secondes-1-6-million-sinistres-2025) |
| 14 | Gaz : danger grave immédiat | 0,4 % (2025, périmètre flou), > 3 % dans d'anciennes études | contrôles | fait, faible | [D30](https://www.ffbatiment.fr/actualites-batiment/actualite-bam/bilan-qualite-installations-gaz-2025) |
| – | Plomb (logements d'avant 1949) | 50 % de ceux d'avant 1949, 22 % de ceux de 1949-1974 | parc, 2008-2014 | fait, moyenne | [D19 AN QE 36869](https://www.assemblee-nationale.fr/dyn/15/questions/QANR5L15QE36869.pdf) |
| – | Termites, mérule, amiante découverte en travaux, surface Carrez, servitudes, PLU, sols pollués | pas de taux national trouvé | – | – | voir Gaps |

**Classement par coût** (coût typique d'une occurrence pour le ménage)

| Rang | Problème | Coût typique | Statut / confiance | Source |
|---|---|---|---|---|
| 1 | Passoire F-G achetée au prix d'un D | décote de -8 à -23 % (F) et de -14 à -32 % (G), soit **~18-53 k€** sur 230 k€ | fait (décote) + estimation (€), moyenne | [P1-T12 Notaires](https://www.actu-environnement.com/media/pdf/news-47363-etude-ventes-passoires-thermiques-2024-notaires.pdf) |
| 2 | Mérule | « plusieurs dizaines de milliers d'euros », un cas à 45 000 € ; curatif 100-250 €/m² ; **non assurée** | fait (cas) / estimation, faible à moyenne | [D14 AN QE 2953](https://www.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE2953.pdf) ; [D29 Batiweb](https://www.batiweb.com/actualites/menuiserie/merule-reconnaitre-traiter-maison-47383) |
| 3 | Toiture et charpente à refaire | 100-500 €/m², soit **~10-50 k€** pour 100 m² de toiture | estimation sur des prix commerciaux, faible | [D27 Prix-Pose](https://www.prix-pose.com/refection-toiture) ; [D30](https://www.laprimeenergie.fr/les-travaux/lisolation-du-toit/refection-de-toiture) |
| 4 | Argiles / fissures | **16 500-21 000 €** par sinistre | fait, moyenne à élevée | [P1-T09](https://www.statistiques.developpement-durable.gouv.fr/edition-numerique/chiffres-cles-risques-naturels/23-retrait-gonflement-des-argiles) ; [P1-T29](https://www.economiematin.fr/?p=229988) |
| 5 | Gros travaux de copropriété | **5-25 k€ par lot** (exemples parisiens : ravalement 10-25 k€, toiture zinc 5-15 k€) | fait (exemples), faible | [D30 Homeselect](https://homeselect.paris/blog/acheter-copropriete-paris-guide/) |
| 6 | Assainissement non collectif à refaire | **6-18 k€** (10 000-18 000 € selon un député, 6 000-12 000 € selon PAP) | fait, moyenne | [D11 AN QE 2062](https://www.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE2062.pdf) ; [D30 PAP](https://www.pap.fr/actualites/assainissement-non-conforme-comment-contraindre-l-acheteur-a-faire-les-travaux/a21046) |
| 7 | Électricité à refaire | tableau seul 800-2 500 € ; rénovation complète 5-15 k€ pour 100 m² | fait (sites commerciaux), faible | [D26 Habitatpresto](https://www.habitatpresto.com/mag/electricite/prix-renovation-electrique-maison-100m2) ; [D30](https://www.ootravaux.fr/installation-entretien/electricite/installation-electrique/prix-renovation-electrique-m2.html) |
| 8 | Désamiantage avant travaux | 25-50 €/m², ~3 225 € TTC en moyenne | fait (site commercial), faible | [D28 Empruntis](https://www.empruntis.com/financement/guide-immobilier/diagnostics-immobiliers-obligatoires/diagnostic-amiante/prix-diagnostic-amiante/) |
| 9 | Traitement des termites | 1 500-3 000 €, hors réparation du bois | fait (site commercial), faible | [D30 Habitatpresto](https://www.habitatpresto.com/mag/renovation/renovation-charpente-toiture-couverture) |
| 10 | Dégât des eaux | 1 263 € en moyenne par sinistre (2025), en général pris en charge par l'assurance habitation | fait, moyenne | [D12](https://www.jechange.fr/assurance/habitation/news/degat-des-eaux-toutes-les-19-secondes-1-6-million-sinistres-2025) |
| 11 | Piscine non déclarée | ~375 € de redressement de taxe foncière en moyenne (hors régularisation d'urbanisme) | fait (presse), faible | [D24 Siècle Digital](https://siecledigital.fr/2022/08/30/20-000-piscines-non-declarees-ont-ete-detectees-grace-a-lia/) |

### Inferences
- **Indice d'intérêt pour un service avant l'offre** (inférence) : fréquence × coût × faible visibilité dans le DDT. Les meilleurs candidats sont **argiles/fissures** (fréquent dans les maisons, ~20 k€, mal indemnisé), **infiltrations/toiture** (~20 % des logements, 1-50 k€), **copropriété** (travaux à venir et impayés, 5-25 k€ par lot, information dispersée dans des documents de 100+ pages) et **DPE trompeur** (15 % des ventes, décote de plusieurs dizaines de k€).
- L'électricité est très fréquente mais **déjà signalée** dans le DDT. Le problème ressemble davantage à une **mauvaise lecture du diagnostic** qu'à un défaut caché. Le service à rendre est de traduire le diagnostic en coût (« 84 % d'anomalies, combien pour mon bien ? »).
- L'assainissement non collectif suit la même logique : il est signalé, mais l'acheteur sous-estime l'obligation de travaux dans l'année (10-18 k€). La question parlementaire D11 indique que des acquéreurs préfèrent investir ce montant ailleurs.

### Gaps
- Pas de mesure de la part des défauts **découverts après l'achat** par type de défaut. Seul Qualitel 2022 donne des fréquences de surprises, et uniquement pour cinq catégories liées au confort.
- Les prix de travaux viennent surtout de sites commerciaux de mise en relation (confiance faible). Aucun observatoire public des prix de rénovation n'a été trouvé.

---

## Q1. Pathologies du bâti dans l'ancien

### Takeaway
L'eau est la première cause de désordres. L'humidité touche ~20 % des logements, et l'étanchéité à l'eau représente 67 % des désordres déclarés à l'assurance construction. L'électricité est non conforme dans ~85 % des diagnostics, mais elle est déclarée. L'assainissement non collectif est non conforme dans ~37 % des contrôles. Les défauts structurels liés aux argiles sont les plus coûteux couramment, et la mérule est le plus coûteux sans aucune couverture d'assurance.

### Cited Findings
**Humidité et infiltrations**
- En 2020, **19,5 % des ménages** déclarent des signes d'humidité sur certains murs (20,7 % en 2013), **6,2 %** un toit percé, **13,4 %** un logement difficile ou trop coûteux à chauffer et **5,8 %** un logement trop froid faute d'isolation. Fait, confiance élevée (enquêtes Logement 2013 et 2020, déclaratif). — [D06 INSEE](https://www.insee.fr/fr/statistiques/5348666)
- Selon une série SRCV : « fuites dans la toiture, humidité des murs, des sols ou moisissures dans les cadres de fenêtre » 13,4 % en 2007, 12,0 % en 2013, 11,4 % en 2019. Fait, confiance moyenne : chiffres lus dans un résumé de recherche, car le PDF est mal encodé. — [D07 INSEE France portrait social 2021](https://www.insee.fr/fr/statistiques/fichier/5432477/FPORSOC21-F22.pdf)
- **Observatoire AQC 2026 (Sycodés, sinistres sous garantie décennale)** : le défaut d'étanchéité à l'eau représente **67 % des désordres** sur 2023-2025 (61 % sur 2022-2024) et le défaut de stabilité **11 %**. En maison individuelle, les éléments les plus sinistrés sont la couverture en petits éléments (9,6 %), les revêtements de sol intérieurs (8,3 %), les équipements sanitaires (7,7 %), les réseaux d'eau intérieurs (6,7 %) et les fenêtres (6,6 %). En **rénovation** de logements collectifs : toitures-terrasses 10,8 %, fenêtres 7,9 %, sanitaires 7,7 %. L'AQC relève que les diagnostics des ouvrages existants avant rénovation sont « malheureusement incomplets ou absents ». Fait, confiance élevée, mais **le périmètre est celui des travaux neufs ou de rénovation de moins de 10 ans**, pas de tout le parc ancien. — [D04 AQC 2026](https://qualiteconstruction.com/wp-content/uploads/2026/06/Rapport-Observatoire-Qualite-Construction-2026-AQC.pdf)
- **Dégâts des eaux** : ~1,65 million de sinistres en 2025, **35,6 pour 1 000 contrats** (42,1 en 2024), **coût moyen 1 263 €** (1 241 € en 2024), 25,9 % des 7,9 Md€ versés en assurance habitation. Fait, confiance moyenne (France Assureurs, *L'assurance habitation en 2025*, repris par la presse). — [D12](https://www.jechange.fr/assurance/habitation/news/degat-des-eaux-toutes-les-19-secondes-1-6-million-sinistres-2025) ; [D15 Meilleurtaux](https://www.meilleurtaux.com/comparateur-assurance/assurance-habitation/actualites/2026-septembre/assurance-habitation-primes-et-sinistres-bilan-2025.html)

**Fissures et argiles** (données de la phase 1)
- 10,4 à 10,7 M de maisons (54 %) en aléa moyen ou fort. Coût moyen d'un sinistre : 21 000 € (CCR, 1990-2015) et 16 500 € (presse, 2026). Environ 50 % de refus de reconnaissance CatNat. Faits. — [P1-T09](https://www.statistiques.developpement-durable.gouv.fr/edition-numerique/chiffres-cles-risques-naturels/23-retrait-gonflement-des-argiles) ; [P1-T29](https://www.economiematin.fr/?p=229988) ; [P1-T28](https://www.quechoisir.org/actualite-maisons-fissurees-une-explosion-des-sinistres-en-2022-n112534/)
- Selon l'AQC, le défaut de stabilité « ne devrait malheureusement pas baisser » avec le RGA. Opinion d'expert. — [D04](https://qualiteconstruction.com/wp-content/uploads/2026/06/Rapport-Observatoire-Qualite-Construction-2026-AQC.pdf)

**Électricité**
- **84,6 % des diagnostics électriques de vente** relèvent au moins une anomalie (baromètre ONSE 2025). Sur 400 000 diagnostics (vente et location) : 87,5 % des maisons et 79,1 % des appartements. Défaut de prise de terre dans 64 % des diagnostics, matériel vétuste ou inadapté 46 %, parties sous tension accessibles 41 %. Le taux va de 78 % à 87 % selon la région. Fait, confiance moyenne : source secondaire, rapport ONSE non consulté. — [D02 Selectra](https://selectra.info/energie/actualites/marche/vente-logement-diagnostic-electrique-anomalies)
- ONSE 2021 : ~85 % des installations de plus de 15 ans ont au moins une anomalie ; ~340 000 sinistres d'origine électrique déclarés. Fait, confiance moyenne. — [D03 IZI by EDF](https://izi-by-edf.fr/blog/chiffres-risques-electricite)
- **Aucun texte n'impose les travaux** au vendeur ni à l'acheteur. Une anomalie inscrite au rapport peut être traitée comme un vice apparent (art. 1642 C. civ.). Le montant du devis pèse plus que le nombre d'anomalies dans la négociation. Fait (analyse juridique de presse), confiance moyenne. — [D02](https://selectra.info/energie/actualites/marche/vente-logement-diagnostic-electrique-anomalies)
- Coût : tableau seul 800-2 500 €, rénovation complète 50-200 €/m² selon les sites, soit 5-15 k€ pour 100 m². Fait, confiance faible (sites commerciaux). — [D26](https://www.habitatpresto.com/mag/electricite/prix-renovation-electrique-maison-100m2) ; [D30](https://izi-by-edf.fr/blog/renovation-electrique-quel-budget)

**Gaz**
- Bilan 2025 (FFB) : danger grave immédiat (DGI) **0,4 %**, anomalie A2 **1,9 %**. Le périmètre n'est pas précisé, et il s'agit probablement de contrôles d'installations neuves ou modifiées. Des chiffres plus anciens et non datés donnent **3,43 %** de coupures pour DGI dans les diagnostics. Fait, confiance faible. — [D30 FFB](https://www.ffbatiment.fr/actualites-batiment/actualite-bam/bilan-qualite-installations-gaz-2025) ; [PAP](https://www.pap.fr/actualites/gaz-et-electricite-les-defauts-qui-empechent-de-louer/a19440)

**Assainissement non collectif (SPANC)**
- **Taux moyen de conformité des installations contrôlées : 63 % en 2024** (médiane 72 %), sur 1 290 des 2 148 SPANC (8,8 M d'habitants desservis). Il était de 54 % en 2013. La conformité va de 57 % (services de moins de 1 000 habitants) à 64 % (plus de 5 000). On en déduit **~37 % de non-conformité** (estimation directe). Fait, confiance moyenne : la couverture est partielle et l'indicateur est cumulatif depuis la création du service. — [D01 SISPEA 2024](https://www.eaufrance.fr/sites/default/files/documents/rapport_sispea_2024_vf.pdf)
- En cas de vente, le contrôle doit dater de moins de 3 ans. En cas de non-conformité, **l'acquéreur doit faire les travaux dans l'année qui suit l'acte**. Coût cité par le député : **10 000-18 000 €**. Un séquestre notarial préventif est impossible aujourd'hui (réponse ministérielle du 10/06/2025). Faits, confiance élevée. — [D11 AN QE 2062](https://www.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE2062.pdf). PAP donne 6 000-12 000 € — [D30](https://www.pap.fr/actualites/assainissement-non-conforme-comment-contraindre-l-acheteur-a-faire-les-travaux/a21046)

**Termites et mérule**
- Termites : obligations limitées aux zones délimitées par arrêté préfectoral (par exemple toute la Gironde depuis 2001, toute l'Occitanie sauf la Lozère en 2023). Le Cerema tient une carte nationale. Traitement 1 500-3 000 €. Fait (qualitatif) ; coût de confiance faible. — [D18 Banque des Territoires](https://www.banquedesterritoires.fr/zones-infectees-par-les-termites-et-les-merules-le-cerema-diffuse-les-cartographies-nationales) ; [D30](https://www.habitatpresto.com/mag/renovation/renovation-charpente-toiture-couverture)
- Mérule : « À date, seul le département du Finistère a pris un arrêté concernant 22 communes ». En Bretagne, « plus aucune commune n'est épargnée » (affirmation de la députée). Un cas à **45 000 €** de travaux. **Les assureurs ne couvrent pas ce risque.** L'information mérule dans le DDT n'est obligatoire qu'en zone arrêtée et n'exige pas de diagnostiqueur. Faits (question parlementaire et réponse ministérielle, 2024-2025). — [D14 AN QE 2953](https://www.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE2953.pdf)
- Coût de la mérule : diagnostic 200-400 €, traitement curatif 100-250 €/m². Confiance faible. — [D29](https://www.batiweb.com/actualites/menuiserie/merule-reconnaitre-traiter-maison-47383)

**Amiante et plomb**
- Plomb : présent dans **50 % des logements construits avant 1949**, 22 % de ceux de 1949-1974, 2 % de ceux de 1975-1993 (étude Saturn-Inf 2008-2014, logements avec jeunes enfants). Le CREP n'est obligatoire qu'avant 1949. Fait, confiance moyenne. — [D19 AN QE 36869](https://www.assemblee-nationale.fr/dyn/15/questions/QANR5L15QE36869.pdf)
- Amiante : le diagnostic de vente ne couvre que les matériaux accessibles. Le repérage avant travaux (RAT) est obligatoire pour les bâtiments d'avant 1997 et coûte environ 1 % du montant des travaux (~10 €/m², ARS). Désamiantage : 25-50 €/m², ~3 225 € TTC en moyenne (site commercial). Faits, confiance faible à moyenne. — [D30 ARS ARA](https://www.auvergne-rhone-alpes.ars.sante.fr/media/1906/download) ; [D28](https://www.empruntis.com/financement/guide-immobilier/diagnostics-immobiliers-obligatoires/diagnostic-amiante/prix-diagnostic-amiante/)

**Isolation et écart DPE**
- UFC-Que Choisir (09/2022, après la réforme du DPE) : 34 DPE sur 7 maisons. **6 maisons sur 7 ont reçu des classes différentes**, de B à E pour l'une d'elles. Les coûts d'énergie estimés varient de +226 % et les estimations de travaux de 1 à 10. Fait, confiance moyenne (petit échantillon). — [D08](https://www.quechoisir.org/action-ufc-que-choisir-diagnostics-de-performance-energetique-du-grand-n-importe-quoi-encore-et-toujours-n103144/)
- En 2011 (ancien DPE), 16 diagnostiqueurs sur 4 maisons : une seule maison a reçu la même étiquette de tous. Fait, ancien. — [D23](https://www.quechoisir.org/action-ufc-que-choisir-fiabilite-des-dpe-de-pietres-evaluations-ca-suffit-n12751/)
- 15 % des ventes sont des F-G (2024). La décote va jusqu'à -32 % pour un G. 45 % des acquéreurs surpris par leurs charges n'avaient pas regardé le DPE. Faits. — [P1-T14](https://www.notaires.fr/fr/article/tendances-et-evolutions-des-prix-de-limmobilier-octobre-2025) ; [P1-T12](https://www.actu-environnement.com/media/pdf/news-47363-etude-ventes-passoires-thermiques-2024-notaires.pdf) ; [P1-T08](https://www.ipsos.com/fr-fr/node/948296)

### Inferences
- **Les problèmes liés à l'eau sont dominants dans toutes les sources.** Les dégâts des eaux sont fréquents mais assurés (~1,3 k€). Les infiltrations lentes (toiture, murs enterrés, humidité) ne sont en général **pas assurées**, car elles sont graduelles et relèvent de l'entretien. C'est donc l'acheteur qui les paie, sauf vice caché prouvé (inférence, confiance moyenne).
- Ordre de grandeur des ventes concernées par un assainissement non conforme : si ~15-20 % des logements vendus sont en ANC (hypothèse non sourcée, à vérifier), alors 930 000 × 17 % × 37 % ≈ **~60 000 ventes par an avec une obligation de travaux de 6-18 k€** (estimation, confiance faible).
- Mérule : faible fréquence nationale, mais coût élevé et absence d'assurance. C'est un risque de « queue » qui justifie une alerte géographique (Bretagne, Normandie, Hauts-de-France) plus qu'un contrôle systématique (inférence).

### Gaps
- Pas de rapport primaire ONSE téléchargé. Pas de statistique nationale de diagnostics gaz (part des installations avec anomalie lors des ventes).
- Pas de part nationale des logements en ANC ni de nombre de ventes concernées.
- Pas de taux de diagnostics termites positifs ni de décompte des communes en arrêté mérule (jeu de données [data.gouv.fr](https://www.data.gouv.fr/datasets/communes-avec-zones-de-presence-dun-risque-de-merules-1) non exploité).
- Pas de fréquence de découverte d'amiante ou de plomb **pendant les travaux** après l'achat.
- Le Sycodés de l'AQC ne couvre pas les désordres du parc ancien hors travaux récents. Il n'existe pas d'équivalent pour l'existant.
- Pas d'étude quantitative récente (2024-2026) de l'écart entre le DPE et la consommation réelle n'a été téléchargée.

---

## Q2. Copropriété : votes de gros travaux, appels de fonds, impayés, procédures, immeubles dégradés

### Takeaway
Le risque copropriété est fréquent : ~14,5 % des logements en copropriété sont dans une copropriété très fragile, le taux moyen d'impayés est de ~11 % et 215 000 copropriétés dépassent 20 %. Il est coûteux : 5-25 k€ par lot pour un gros poste. Il est **presque entièrement détectable dans les documents** (PV d'AG, PPPT, pré-état daté, RNIC), mais ces documents arrivent souvent après l'offre et sont longs à lire.

### Cited Findings
- **Taux moyen d'impayés de charges : 11 %** (année non précisée). **215 000 copropriétés** ont des impayés d'au moins 20 % de leur budget annuel, **55 000** de plus de 31 %. Fait, confiance moyenne. — [D21 SeLoger](https://edito.seloger.com/conseils-d-experts/copropriete/assurance-charges-impayees-copropriete-vaut-cout-article-19959.html)
- Le chiffre de 215 000 est une estimation de la Banque des territoires reprise par la commission d'enquête du Sénat (juillet 2024). D'après le RNIC, ~90 000 structures n'ont pas approuvé leurs comptes depuis plus de 2 ans, et 23 000 depuis plus de 5 ans. Une estimation par registres plus prudente compte 150 000 copropriétés fragiles sur 750 000. Fait, confiance moyenne (le rapport juge lui-même les données imprécises). — [D30 synthèse Sénat](https://conferenceconsensuslogement.senat.fr/rap/r23-736-1/r23-736-1-syn.pdf)
- 114 253 copropriétés « particulièrement fragiles », soit 1,48 M de logements (Filocom 2017). Fait. — [P1-T16](https://www.senat.fr/rap/r23-736-1/r23-736-16.html)
- PPPT (plan pluriannuel de travaux) obligatoire pour toutes les copropriétés depuis le 1er janvier 2025. Le Sénat recommande d'informer l'acquéreur de l'état global des impayés, du fonds de travaux et du plan de travaux, et d'intégrer les travaux prévus dans le calcul du taux d'endettement. Faits. — [D09 Sénat](https://www.senat.fr/rap/r23-736-1/r23-736-110.html) ; [D30 PAP](https://www.pap.fr/patrimoine/copropriete/ravalement-vous-pourriez-etre-oblige-de-le-faire-rapidement-si/a27583)
- Coûts par lot (exemples parisiens, non représentatifs) : ravalement d'un immeuble haussmannien 150-500 k€, soit **10-25 k€ par lot** ; toiture zinc 100-250 k€, soit **5-15 k€ par lot** ; ravalement 80-200 €/m². Fait, confiance faible. — [D30](https://homeselect.paris/blog/acheter-copropriete-paris-guide/)
- 11 % des acquéreurs récents ont eu une mauvaise surprise sur les charges et les dépenses. Fait (2022). — [P1-T08](https://www.ipsos.com/fr-fr/node/948296)
- Au-delà de 15 % d'impayés, une administration judiciaire de la copropriété est possible. Fait (presse juridique), confiance moyenne. — [PAP](https://www.pap.fr/patrimoine/copropriete/les-impayes-de-charges-de-copropriete/a4838)

### Inferences
- **Qui paie** : le vendeur paie les appels de fonds exigibles avant la vente et l'acheteur ceux qui suivent, sauf clause contraire dans le compromis. Un vote de gros travaux intervenu peu avant la vente, avec des appels étalés, retombe donc en grande partie sur l'acheteur. Les impayés des autres copropriétaires reviennent aux copropriétaires solvables par la hausse des charges. Hypothèse juridique à vérifier dans l'art. 6-2 du décret du 17 mars 1967 ([D30](https://www.pap.fr/vendeur/compromis-vente/copropriete-travaux-votes-avant-la-vente-qui-doit-payer-le-vendeur-ou-lacheteur/a26197)), confiance moyenne.
- **Utilisateur ou client** : l'acheteur subit le problème. Le syndicat des copropriétaires paie le PPPT ou le DTG, qui contient déjà l'information. Un service qui lit ces documents pour l'acheteur avant l'offre pourrait être payé par l'acheteur, l'agent ou le courtier (le Sénat propose d'intégrer les travaux au taux d'endettement, ce qui intéresse les banques). Inférence, confiance faible.

### Gaps
- Pas de montant moyen national des appels de fonds exceptionnels, ni de part des acheteurs touchés par un vote de travaux dans les 2 ans qui suivent l'achat.
- Pas de statistique sur les procédures judiciaires en copropriété (contentieux syndicat contre copropriétaire ou contre constructeur).

---

## Q3. Environnement et voisinage : bruit, nuisances, construction future (PLU), inondation, pollution, servitudes

### Takeaway
Le **bruit** est la surprise de voisinage la plus fréquente (16 % pour les voisins, 12 % pour la rue), mais il n'est pas chiffré en euros. L'**inondation** concerne ~28 % des logements et elle est bien documentée en open data, mais 65 % des acheteurs n'ont reçu aucune information sur les aléas climatiques. Je n'ai trouvé **aucune donnée de fréquence** pour les constructions voisines imprévues, la pollution des sols ou les servitudes.

### Cited Findings
- Bruit des voisins 16 % et bruit de la rue 12 % des acquéreurs récents (2022). 10,1 % des ménages jugent leur logement bruyant (2020). Faits. — [P1-T08](https://www.ipsos.com/fr-fr/node/948296) ; [D06](https://www.insee.fr/fr/statistiques/5348666)
- ~11 M de logements (~28 %) en zone potentiellement inondable par débordement, 1,3 M exposés à la submersion. Faits. — [P1-T24](https://www.statistiques.developpement-durable.gouv.fr/les-risques-naturels-en-france-etat-des-connaissances-en-2025)
- 65 % des propriétaires n'ont eu aucune information sur les aléas climatiques avant l'achat. 20 % des sinistrés climatiques ont eu plus de 10 000 € de réparations. Faits (Qualitel 2025). — [P1-T21](https://www.qualitel.org/uploads/CP_Barometre_QUALITEL_2025.pdf)
- Sols pollués : les SIS (secteurs d'information sur les sols, art. L.125-6 C. env.) et la base CASIAS des anciens sites industriels sont consultables sur Géorisques. Les localisations CASIAS peuvent être imprécises ou erronées. Fait (qualitatif), sans décompte national trouvé. — [Géorisques, plaquette SIS](https://www.georisques.gouv.fr/sites/default/files/Plaquette%20SIS%202018%20V4.pdf) ; [webinaire InfoSols 2026](https://monaiot.developpement-durable.gouv.fr/sites/default/files/documents/2026%2003%2019%20Webinaire%20InfoSols%20v3.pdf)

### Inferences
- Le bruit et les constructions futures sont **subjectifs ou prospectifs** : seule une information de contexte peut aider (cartes de bruit stratégiques, PEB, PLU et zones constructibles voisines, permis affichés). Leur coût prend la forme d'une moins-value ou d'un départ du logement (44 % des acquéreurs récents veulent déménager, 61 % de ceux qui ont eu de nombreuses surprises [P1-T08](https://www.ipsos.com/fr-fr/node/948296)) plus que de travaux. Inférence.

### Gaps
- Pas de fréquence des « constructions imprévues à proximité » après achat, ni de nombre de recours de tiers contre des permis.
- Pas de décompte national des SIS ni du nombre de ventes en SIS.
- Pas de données sur les servitudes non révélées (passage, vue, réseaux) : ni enquête, ni statistique de contentieux.

---

## Q4. Juridique et urbanisme : travaux sans autorisation, non-conformité au permis, erreurs de surface, servitudes

### Takeaway
Le seul indicateur chiffré trouvé est **fiscal** : 5,7 % des piscines n'étaient pas déclarées dans les départements tests de 2022, et 140 000 piscines non déclarées ont été détectées en 2023. Cela laisse penser que les constructions non déclarées ne sont pas rares. Pour les erreurs de surface Carrez et les non-conformités au permis, je n'ai trouvé **aucune fréquence**, seulement les règles de recours.

### Cited Findings
- Expérimentation DGFiP « Foncier innovant » dans 9 départements : **20 356 piscines non déclarées** confirmées, contre 359 310 piscines taxées, soit **5,7 %**. Plus de 94 % des propriétaires interrogés ont confirmé que leur piscine était imposable. Fait, confiance élevée pour le périmètre testé. — [D13 DGFiP 2022](https://www.impots.gouv.fr/sites/default/files/media/2_actu/home/2022/dp_foncier_innovant.pdf)
- Généralisation en 2023 : **140 000 piscines détectées** et ~40 M€ de taxe foncière en plus pour les communes. La CGT Finances publiques évoque « au moins 30 % » d'erreurs. Extension prévue aux extensions, abris et vérandas. Fait, confiance moyenne. — [D25 Maire-info](https://www.maire-info.com/fiscalit%C3%A9-locale/taxe-fonciere-la-detection-des-piscines-non-declarees-a-rapporte-40-millions-d'euros-au-bloc-communal%EF%BF%BD-article-28723) ; [D24](https://siecledigital.fr/2022/08/30/20-000-piscines-non-declarees-ont-ete-detectees-grace-a-lia/)
- Loi Carrez : si la surface est inférieure de plus de 5 % à la surface déclarée, l'acheteur obtient une réduction de prix proportionnelle. Un recours contre le diagnostiqueur est possible. Aucune statistique d'erreur n'a été trouvée. Fait (juridique). — [D30](https://selectra.info/demenagement/guides/diagnostics/metrage-loi-carrez)

### Inferences
- Une **non-déclaration fiscale ne prouve pas l'absence d'autorisation d'urbanisme**, mais les deux vont souvent ensemble. On peut retenir l'**hypothèse** que **~5 % des biens avec annexes** (piscine, véranda, extension) comportent un élément non autorisé ou non déclaré (confiance faible).
- Coût pour l'acheteur : régularisation (déclaration a posteriori), rattrapage de taxe foncière (~375 € en moyenne pour une piscine [D24](https://siecledigital.fr/2022/08/30/20-000-piscines-non-declarees-ont-ete-detectees-grace-a-lia/)), et dans les cas graves, impossibilité de reconstruire à l'identique, refus d'assurance ou action en démolition. Ce dernier risque semble rare mais très coûteux (inférence, aucune statistique trouvée).
- Ce risque se détecte avant l'offre en comparant l'existant (visite, vue aérienne, cadastre) aux autorisations déposées en mairie. Ce croisement de données ouvertes se prête à l'automatisation (inférence).

### Gaps
- Pas de statistique sur les constructions sans permis, les non-conformités au permis, les erreurs Carrez ou les servitudes non révélées.
- Pas de statistique sur les actions en démolition intentées par des voisins ou des communes.

---

## Q5. Quels défauts mènent le plus souvent à un litige pour vices cachés, et avec quelle issue ?

### Takeaway
**Aucune statistique publique** ne permet de classer les litiges pour vices cachés (le constat de la phase 1 est confirmé). Les sources qualitatives (avocats, UFC) citent toujours le même ordre : **fissures et structure, puis infiltrations et humidité, puis mérule, termites et amiante, puis isolation**. L'issue dépend surtout de la **clause d'exclusion de garantie**, quasi systématique entre particuliers. L'acheteur doit alors prouver que le vendeur connaissait le vice. Avec un vendeur professionnel, la clause ne s'applique pas.

### Cited Findings
- Un avocat du cabinet Picovschi : « Les fissures sont les vices les plus souvent invoqués », et elles entraînent souvent « des infiltrations, des dégâts des eaux ». Viennent ensuite l'amiante, la mérule, les champignons, les défauts d'isolation thermique et phonique, les passoires et les parasites. Il juge ce contentieux « très important » et en hausse. Témoignage, confiance faible à moyenne. — [D17 Journal du Net](https://www.journaldunet.com/economie/immobilier/1542149-cd1-vice-cache-immobilier/)
- UFC-Que Choisir donne comme exemples courants les fissures des murs porteurs ou des fondations, les moisissures et les fuites liées à l'étanchéité. Le vendeur professionnel est présumé connaître les vices, et la clause d'exclusion ne peut pas lui être appliquée. Fait (juridique). — [D22](https://www.quechoisir.org/conseils-achat-immobilier-reagir-face-aux-vices-caches-n170888/)
- Les traces d'humidité visibles en sous-sol, les fissures de façade non masquées et les défauts d'entretien manifestes peuvent être qualifiés de **vices apparents**, ce qui ferme le recours. Une anomalie inscrite dans un diagnostic peut aussi être considérée comme connue de l'acheteur. Fait (doctrine), confiance moyenne. — [D02](https://selectra.info/energie/actualites/marche/vente-logement-diagnostic-electrique-anomalies) ; [Seloger](https://edito.seloger.com/conseils-d-experts/reglementations/vice-cache-infiltration-d-eau-une-maison-vos-recours-article)
- L'action doit être engagée dans les 2 ans qui suivent la découverte (art. 1648 C. civ.). Les recours possibles sont la résolution de la vente (action rédhibitoire) ou une réduction du prix (action estimatoire), et des dommages et intérêts si le vendeur était de mauvaise foi. Fait (juridique). — [Crédit Agricole e-immobilier](https://e-immobilier.credit-agricole.fr/conseils/assurances/vice-cache)
- Exemple d'issue : la CA de Poitiers aurait annulé une vente de 2017 pour 233 000 € pour dol. Le montant alloué baisse fortement si l'acheteur n'invoque que l'art. 1641. Confiance faible (site d'avocats partiellement généré par IA). — [D30 Kohen Avocats](https://kohenavocats.fr/?p=2003570)
- Une question parlementaire de 2025-2026 décrit les difficultés de l'acquéreur : coût de l'expertise, délais, frais d'avocat, solvabilité du vendeur. Qualitatif. — [P1-T13](https://questions.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE17145.pdf)
- Le diagnostiqueur engage sa responsabilité en cas de diagnostic erroné (termites, électricité, DPE opposable depuis 2021, Carrez). Le notaire et l'agent répondent d'un manquement à leur devoir d'information sur la mérule. Fait (réponse ministérielle). — [D14](https://www.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE2953.pdf) ; [D02](https://selectra.info/energie/actualites/marche/vente-logement-diagnostic-electrique-anomalies)

### Inferences
- L'acheteur doit franchir **trois obstacles** : (1) le vice doit être non apparent, (2) il doit être antérieur à la vente et grave, (3) la clause d'exclusion doit tomber, ce qui suppose de prouver que le vendeur le connaissait. Les procédures se règlent en années, et l'expertise judiciaire est souvent avancée par l'acheteur. Pour la plupart des surprises, **le coût final reste donc à la charge de l'acheteur** (inférence, confiance moyenne). Cela renforce l'intérêt d'une détection avant l'offre plutôt que d'un recours après coup.
- Les défauts qui mènent le plus souvent au litige (fissures, infiltrations, mérule) sont ceux que le DDT couvre mal ou pas du tout. Les défauts déclarés (électricité, ANC, termites en zone arrêtée) deviennent des vices apparents (inférence).

### Gaps
- Pas de nombre d'affaires ni de taux de succès des acquéreurs. Il faudrait une exploitation de Judilibre (arrêts de cours d'appel sur les art. 1641-1649) ou une demande au SDSE du ministère de la Justice.
- Pas de durée moyenne de procédure, de coût moyen d'expertise judiciaire ni de montant moyen alloué.
- Pas de statistiques ANIL/ADIL ventilées sur les vices cachés. L'ADIL de la Gironde classe « acquisition/vente » à 5,5 % de ses consultations en 2024 sans détail ([rapport ADIL 33 2024](https://www.bordeaux-metropole.fr/sites/MET-BXMETRO-DRUPAL/files/bm_actes/organismes/bordeaux-metropole/conseils/2025-09-26/110449_ADIL%2520-%2520RAPPORT2024.pdf)).

---

## Q6. Lesquels sont détectables avant l'offre, et par quel moyen ? Qui a le problème, qui paierait pour l'éviter ?

### Takeaway
Environ la moitié des problèmes du classement sont **signalés dans des documents existants** : DDT, PV d'AG, ERP, Géorisques. Ils sont pourtant découverts tard, car **89 % des acheteurs font leur offre en moins d'une semaine** et le DDT ou les documents de copropriété arrivent souvent au compromis. Les autres (infiltrations lentes, fissures masquées, mérule, toiture, travaux non autorisés) demandent une **expertise sur place** ou un **croisement de données ouvertes**.

### Cited Findings
- 84 % des acquéreurs ont visité 1 ou 2 fois. 89 % ont fait leur offre en moins d'une semaine. 47 % voudraient être accompagnés par un professionnel du bâtiment, et 55 % parmi ceux qui ont eu des travaux imprévus. 56 % avaient identifié des travaux indispensables avant l'achat, et 52 % en ont découvert d'autres après. Faits (2022). — [P1-T08](https://www.ipsos.com/fr-fr/node/948296)
- L'AQC juge les diagnostics des ouvrages existants avant rénovation « incomplets ou absents ». — [D04](https://qualiteconstruction.com/wp-content/uploads/2026/06/Rapport-Observatoire-Qualite-Construction-2026-AQC.pdf)

**Matrice de détectabilité** (inférence fondée sur les obligations légales citées plus haut ; confiance moyenne)

| Problème | Visite simple | Document (DDT, copropriété, acte) | Open data | Expertise sur place | Qui supporte le coût in fine |
|---|---|---|---|---|---|
| Électricité, gaz | partiel | **oui** (diagnostics de plus de 15 ans) | – | – | acheteur (vice apparent) |
| ANC non conforme | – | **oui** (SPANC, moins de 3 ans) | – | – | acheteur (travaux dans l'année) |
| Plomb, amiante visible | – | **oui** (CREP, amiante) | âge du bâti | RAT avant travaux | acheteur |
| Termites | partiel | **oui en zone arrêtée** | carte Cerema | oui | acheteur, diagnostiqueur en cas d'erreur |
| Mérule | odeur, bois | seulement en zone arrêtée (Finistère) | zonage partiel | **oui** | propriétaire, sans assurance |
| Humidité, infiltrations | partiel (masquables) | historique des sinistres (non obligatoire) | – | **oui** (humidimètre, thermographie) | acheteur, vendeur si vice caché prouvé |
| Toiture, charpente | combles | – | photo aérienne | **oui** | acheteur |
| Argiles, fissures | fissures visibles | ERP (exposition) | **Géorisques, arrêtés CatNat** | oui (structure) | assureur CatNat (~50 % de refus) ou propriétaire |
| Inondation | – | **ERP**, déclaration des sinistres indemnisés | **Géorisques, PPRI** | – | assureur CatNat avec franchise, acheteur (décote) |
| DPE trompeur, inconfort | visite en hiver | DPE | base DPE ADEME | audit thermique | acheteur ; diagnostiqueur (DPE opposable) |
| Copropriété : travaux, impayés | – | **PV d'AG, PPPT/DTG, pré-état daté, fiche synthétique** | RNIC | lecture experte | vendeur avant exigibilité, acheteur ensuite |
| Bruit | visites à plusieurs heures | PV d'AG (conflits) | cartes de bruit, PEB | – | acheteur |
| Construction voisine (PLU) | – | – | **Géoportail de l'urbanisme, permis en mairie** | – | acheteur |
| Travaux non autorisés | annexes visibles | autorisations en mairie, titre | cadastre, vue aérienne | – | acheteur ; vendeur si dol |
| Pollution des sols | – | ERP (SIS) | **Géorisques SIS/CASIAS** | étude de sol | acheteur ; ancien exploitant |
| Servitudes | – | **titre de propriété, état hypothécaire** | – | notaire | acheteur ; vendeur ou notaire si non révélée |
| Surface Carrez | – | mesurage | – | géomètre | vendeur (réduction du prix), diagnostiqueur |

### Inferences
- **Utilisateur ou client** (inférence, confiance faible à moyenne, aucune source ne traite directement la question) :
  - **L'utilisateur** qui subit la surprise est l'acheteur occupant. Les primo-accédants y sont plus exposés : budget serré, pas d'expérience.
  - **Les clients qui ont intérêt à prévenir** sont plusieurs :
    - l'acheteur lui-même, avant l'offre (47 % se disent intéressés par un professionnel) ;
    - le vendeur et l'agent, pour sécuriser la vente et se protéger des vices cachés ;
    - la banque ou le courtier, car des travaux imprévus pèsent sur la solvabilité (le Sénat propose d'intégrer les travaux de copropriété au taux d'endettement) ;
    - l'assureur habitation ou CatNat, mais le payeur des sinistres argiles et inondation est la collectivité via la CCR ;
    - le syndicat de copropriété, qui paie déjà le PPPT et le DTG.
- **Ce qui peut s'automatiser avant l'offre** : argiles, inondation, SIS, PLU et permis, bruit (cartes), zonage termites et mérule, classe DPE et cohérence avec la base ADEME, détection d'annexes non déclarées par croisement cadastre / vue aérienne, lecture des PV d'AG et du PPPT si le vendeur les transmet. **Ce qui demande une visite d'expert** : humidité, toiture, fissures, mérule.

### Gaps
- Pas de mesure de la part des surprises qui auraient été détectables avant l'offre par chaque moyen. Il faudrait la mesurer par enquête auprès des acheteurs.
- Pas de données sur le moment où le DDT et les documents de copropriété sont effectivement remis (avant l'offre, au compromis ou à l'acte).
