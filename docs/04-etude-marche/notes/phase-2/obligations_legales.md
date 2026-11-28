# Obligations légales d'information sur le bâtiment dans une vente de logement en France : qui doit quoi, quand, avec quelle sanction, et où placer une vérification indépendante du bâti (état au 28/11/2026)

> **Ce document n'est pas un avis juridique.** Les points marqués « ⚖️ à confirmer » demandent la validation d'un avocat ou d'un notaire.
> **Légende.** Chaque fait est marqué **[fait]**, **[estimation]** ou **[hypothèse]**, avec un niveau de confiance (haute, moyenne ou faible).
> **Sources.** Les identifiants L.. renvoient à `data/sources/obligations-legales.csv`, et les identifiants A.. et P.. aux notes de phase 1. Légifrance renvoie une erreur 403 aux clients automatisés : les articles sont cités d'après l'édition consolidée de codes.droit.org (Code civil, édition du 20/11/2026 ; CCH, dernière modification au 26/11/2026). C'est un miroir des données ouvertes de la DILA ; il faut revérifier sur Légifrance avant toute citation externe.
> **Payeur et bénéficiaire.** Pour chaque obligation, on distingue **qui paie** (le client du prestataire) et **qui bénéficie** (l'utilisateur de l'information). Le tableau complet est dans `obligations.csv`.

## 0. Carte d'ensemble, étape par étape

### Takeaway
Avant l'offre, la loi n'impose presque rien sur le bâti : l'ERP, le DPE dans l'annonce, l'audit énergétique à la première visite, et le devoir général d'information. Tout le reste (DDT, documents de copropriété) arrive à la promesse, c'est-à-dire après l'engagement sur le prix. **Aucun texte n'impose d'examiner la structure du bâtiment.** Tous les mécanismes protègent l'acheteur *après coup*, par la garantie et la responsabilité, et pas *avant*.

### Cited Findings

| Étape | Vendeur | Agent | Notaire | Diagnostiqueur | Acheteur | Fenêtre pour une vérification indépendante |
|---|---|---|---|---|---|---|
| Annonce | ERP (renvoi vers Géorisques), DPE, informations de copropriété (L721-1) | Rédige l'annonce et en répond | — | DPE déjà réalisé | — | Analyse à distance (documents, données ouvertes) |
| Visite | ERP et **audit énergétique remis dès la 1re visite** (L271-4 I) ; art. 1112-1 | Signale les désordres apparents et les indices suspects (jurisprudence) | — | — | Doit être « normalement diligent » (art. 1642) | **Visite accompagnée d'un expert**, avec l'accord du vendeur pour l'accès |
| Offre | — | Transmet l'offre | — | — | Offre ferme et acceptée = vente parfaite possible (art. 1583) | Courte : 89 % des offres sont faites en moins d'une semaine (A17) |
| Promesse ou compromis | **DDT annexé** ; documents de copropriété L721-2 au plus tard à la signature | Rédige souvent la promesse | Rédige la promesse si elle est notariée | Remet le DDT | Reçoit le DDT | Lecture critique du DDT |
| 10 jours de rétractation | Le délai est reporté si les documents de copropriété (L721-3) ou l'ERP manquent | — | Notifie la promesse | — | **Rétractation discrétionnaire, sans motif** (L271-1) | **Fenêtre légale la plus sûre** : on peut se retirer sans motif ni coût |
| Conditions suspensives (environ 2 à 3 mois, durée d'usage non sourcée) | Accepte ou refuse une condition d'expertise | Accepte la clause dans sa rédaction | La rédige | — | Condition de prêt (légale) ; expertise ou devis seulement si négociés | Expertise sous condition suspensive, si le vendeur l'accepte |
| Acte authentique | Le DDT doit être complet, sinon les sanctions de L271-4 II s'appliquent | — | Devoir de conseil sur l'efficacité juridique de l'acte (urbanisme, servitudes, hypothèques) | — | — | Dernière visite avant signature |
| Après la vente | Vices cachés (2 ans à compter de la découverte), dol, art. 1112-1, décennale si le vendeur a fait les travaux | Responsabilité délictuelle | Responsabilité délictuelle | Responsabilité délictuelle (coût des travaux) | Doit **prouver** le vice | Expertise amiable ou judiciaire préalable au contentieux |

Sources : [L23 CCH](https://codes.droit.org/PDF/Code%20de%20la%20construction%20et%20de%20l'habitation.pdf), [L22 Code civil](https://codes.droit.org/PDF/Code%20civil.pdf), [L04 Service-public](https://www.service-public.fr/particuliers/vosdroits/F10798), [P02 ERP](https://www.service-public.fr/particuliers/vosdroits/F12239), [A17 Qualitel](https://www.qualitel.org/uploads/CP_Barometre_QUALITEL_2022_13102022.pdf).

### Inferences
- **[hypothèse] (haute)** Les règles protègent la transaction, pas la décision d'achat. Le seul moment où l'acheteur peut se retirer sans motif après une expertise est le délai de 10 jours. Le seul outil conventionnel est la condition suspensive négociée.

### Gaps
- Je n'ai trouvé aucune source sur la durée moyenne entre la promesse et l'acte : le chiffre d'environ 3 mois est un usage, non vérifié ici.

## 1. Vendeur : information précontractuelle, vices cachés, clause de non-garantie, décennale, documents obligatoires, sanctions

### Takeaway
Le vendeur particulier doit révéler ce qu'il **sait** (art. 1112-1, dol) et répond des vices cachés. Mais une clause de non-garantie le protège s'il est de bonne foi. Cette clause tombe dans quatre cas : s'il connaissait le vice, s'il est professionnel, s'il a **réalisé lui-même les travaux** à l'origine du vice (jurisprudence confirmée le 13/11/2025), ou si le diagnostic obligatoire qui couvrait ce vice manque. Rien ne l'oblige à faire examiner la structure.

### Cited Findings
**Devoir précontractuel d'information (en vigueur depuis le 01/10/2016)**
- **[fait] (haute)** Art. 1112-1 C. civ. : « Celle des parties qui connaît une information dont l'importance est déterminante pour le consentement de l'autre doit l'en informer dès lors que, légitimement, cette dernière ignore cette information ou fait confiance à son cocontractant. Néanmoins, ce devoir d'information ne porte pas sur l'estimation de la valeur de la prestation. […] Il incombe à celui qui prétend qu'une information lui était due de prouver que l'autre partie la lui devait […]. Les parties ne peuvent ni limiter, ni exclure ce devoir. Outre la responsabilité de celui qui en était tenu, le manquement […] peut entraîner l'annulation du contrat » — [L22](https://codes.droit.org/PDF/Code%20civil.pdf).
- **[fait] (haute)** Art. 1137 C. civ. : « Constitue également un dol la dissimulation intentionnelle par l'un des contractants d'une information dont il sait le caractère déterminant pour l'autre partie. » Art. 1139 : l'erreur provoquée par un dol « est toujours excusable » — [L22](https://codes.droit.org/PDF/Code%20civil.pdf).
- **[fait] (moyenne)** Selon CMS, ce devoir d'ordre public pèse sur les deux parties, professionnelles ou non — [L24](https://cms.law/fr/fra/a-la-une/l-obligation-d-information-dans-le-cadre-de-transactions-immobilieres).

**Garantie des vices cachés**
- **[fait] (haute)** Art. 1641 C. civ. : le vendeur garantit les « défauts cachés de la chose vendue qui la rendent impropre à l'usage auquel on la destine, ou qui diminuent tellement cet usage que l'acheteur ne l'aurait pas acquise, ou n'en aurait donné qu'un moindre prix ». Art. 1642 : il « n'est pas tenu des vices apparents et dont l'acheteur a pu se convaincre lui-même » — [L22](https://codes.droit.org/PDF/Code%20civil.pdf).
- **[fait] (haute)** Les sanctions dépendent de la bonne foi du vendeur :
  - art. 1644 : l'acheteur choisit entre rendre le bien contre restitution du prix (action rédhibitoire) et le garder contre une partie du prix (action estimatoire) ;
  - art. 1645 : le vendeur qui connaissait les vices doit en plus « tous les dommages et intérêts » ;
  - art. 1646 : s'il les ignorait, il ne doit que la restitution du prix et les frais de la vente.

  — [L22](https://codes.droit.org/PDF/Code%20civil.pdf).
- **[fait] (haute)** Art. 1648 : l'action doit être intentée « dans un délai de deux ans à compter de la découverte du vice » — [L22](https://codes.droit.org/PDF/Code%20civil.pdf). Art. 2232 : le report du point de départ ne peut pas porter la prescription au-delà de 20 ans à compter de la naissance du droit — [L22](https://codes.droit.org/PDF/Code%20civil.pdf). Groupama donne la même règle des 2 ans, avec un maximum de 20 ans après la vente — [A13](https://www.groupama.fr/assurance-habitation/conseils/vice-cache-maison/). ⚖️ À confirmer : l'articulation exacte du délai butoir avec l'action en garantie.
- **[fait] (haute)** Dans l'action estimatoire, l'acheteur ne peut pas cumuler la restitution partielle du prix et le paiement des travaux de reprise. La restitution du prix « ne constitue pas un préjudice indemnisable » et pèse sur le seul vendeur (Cass. 3e civ., 14/12/2017, n° 16-24170) — [L05 ANIL](https://www.anil.org/jurisprudences-devoir-information-notaire-agent-immobilier-vices-caches-sinistre/).
- **[fait] (haute)** Trois exemples de la cour d'appel de Montpellier sur la frontière entre vice caché et vice apparent :
  - la vétusté d'une toiture visible seulement depuis le toit n'est pas un vice apparent, car « aucune disposition n'oblig[e] un acquéreur à monter sur le toit » (2012) ;
  - l'excavation d'un vide sanitaire est un vice apparent pour un acquéreur qui a visité « longuement et à plusieurs reprises » (2013) ;
  - un terrain qui s'effrite avec un risque d'effondrement est un vice, et sa dissimulation caractérise la mauvaise foi qui écarte la clause (2005).

  — [L13](https://www.cours-appel.justice.fr/sites/default/files/2021-11/Vente%2C%20garanties%20et%20obligations%20du%20vendeur.pdf).

**Clause de non-garantie entre particuliers et ses limites**
- **[fait] (haute)** Art. 1643 : le vendeur « est tenu des vices cachés, quand même il ne les aurait pas connus, à moins que, dans ce cas, il n'ait stipulé qu'il ne sera obligé à aucune garantie » — [L22](https://codes.droit.org/PDF/Code%20civil.pdf). La clause ne vaut donc que pour le vendeur de bonne foi.
- **[fait] (haute)** Cass. 3e civ., 13/11/2025, n° 24-11.221 : « est assimilé à un vendeur professionnel le particulier qui, sans exercer une activité dans le secteur du bâtiment, a lui-même réalisé les travaux à l'origine des vices cachés ». « Peu importe qu'il ne dispose d'aucune qualification » : il est réputé connaître les vices et ne peut pas invoquer la clause — [L07](https://www.lemag-juridique.com/fiches-pratiques/categories/articles-15504/articles/vices-caches-vendeur-bricoleur-echappe-pas-sa-responsabilite-11822.htm). Des notes de doctrine de 2026 (Defrénois, Gazette du Palais) confirment cette ligne et évoquent le cumul avec la décennale. Seuls les titres et les aperçus ont été lus, car les pages renvoient une erreur 403 — [L33](https://www.labase-lextenso.fr/defrenois/2026-n14/garantie-decennale-et-garantie-des-vices-caches-la-double-garantie-du-vendeur-particulier-assimile-a-un-professionnel-DEF231d5).
- **[fait] (haute)** La cour d'appel de Montpellier va dans le même sens dans deux arrêts :
  - en 2007, le vendeur qui a construit lui-même le bien est assimilé à un professionnel, « peu importe qu'en fait, il n'ait pas eu connaissance de ces vices » ;
  - en 2017, le vendeur qui avait posé lui-même des plaques amiantées en 1991 ne peut pas invoquer la clause. Il devait corriger l'erreur de date du diagnostiqueur.

  À l'inverse, en 2020, la clause s'applique au vendeur non professionnel qui n'avait « aucune raison de douter » de la portance d'un plancher — [L13](https://www.cours-appel.justice.fr/sites/default/files/2021-11/Vente%2C%20garanties%20et%20obligations%20du%20vendeur.pdf).
- **[fait] (haute)** L271-4 II CCH : si un diagnostic manque à l'acte (plomb, amiante, termites, gaz, électricité, assainissement), « le vendeur ne peut pas s'exonérer de la garantie des vices cachés correspondante » — [L23](https://codes.droit.org/PDF/Code%20de%20la%20construction%20et%20de%20l'habitation.pdf). Inversement, fournir le diagnostic permet au vendeur de s'exonérer de la garantie correspondante — [A43 ADIL 06](https://www.nicecotedazur.org/wp-content/uploads/2025/06/ADIL06-4volets_achat_logement_existant_imp.pdf).
- **[fait] (moyenne)** Le vendeur qui transmet un DDT erroné n'engage pas sa responsabilité s'il ne s'est pas engagé expressément à livrer un bien sans amiante (Cass. 3e civ., 29/9/2009) : c'est le diagnostiqueur qui en répond — [L09 ANIL](https://www.anil.org/jurisprudences-lien-entre-erreur-diagnostic-et-prejudice-surcout-travaux/).

**Garantie décennale du vendeur qui a fait les travaux**
- **[fait] (haute)** Art. 1792-1 2° C. civ. : est réputé constructeur « toute personne qui vend, après achèvement, un ouvrage qu'elle a construit ou fait construire ». Art. 1792-4-1 : cette responsabilité dure 10 ans à compter de la réception des travaux — [L22](https://codes.droit.org/PDF/Code%20civil.pdf).

**Documents obligatoires**
- **[fait] (haute)** DDT (L271-4 CCH, version issue de la loi 2024-322 du 9/4/2024), « annexé à la promesse de vente ou, à défaut de promesse, à l'acte authentique ». Il comprend 12 éléments :
  - plomb, amiante, termites, gaz, électricité ;
  - ERP, DPE et audit énergétique, assainissement non collectif ;
  - mérule, bruit des aérodromes, chauffage au bois en zone PPA ;
  - arrêtés de police de sécurité et de salubrité.

  Le CIL s'y ajoute — [L23](https://codes.droit.org/PDF/Code%20de%20la%20construction%20et%20de%20l'habitation.pdf), [L04](https://www.service-public.fr/particuliers/vosdroits/F10798).
- **[fait] (haute)** Sanctions de L271-4 II :
  - ERP ou arrêtés de police absents à l'acte : l'acquéreur « peut poursuivre la résolution du contrat ou demander au juge une diminution du prix » ;
  - assainissement non conforme : l'acquéreur fait les travaux dans l'année ;
  - seules les **recommandations** du DPE restent « indicatives », ce qui rend le DPE opposable (depuis le 01/07/2021 selon A43).

  — [L23](https://codes.droit.org/PDF/Code%20de%20la%20construction%20et%20de%20l'habitation.pdf).
- **[fait] (haute)** Audit énergétique (L126-28-1) pour une maison ou une monopropriété « D, E, F ou G » selon le texte (calendrier progressif ; E, F et G aujourd'hui selon Service-public). Il propose des travaux par étapes jusqu'à la classe B, avec des « ordres de grandeur des coûts » et les aides possibles. Il est « remis […] lors de la première visite » (L271-4 I) — [L23](https://codes.droit.org/PDF/Code%20de%20la%20construction%20et%20de%20l'habitation.pdf), [L04](https://www.service-public.fr/particuliers/vosdroits/F10798).
- **[fait] (haute)** Copropriété (L721-2 CCH). Documents remis « au plus tard à la date de signature de la promesse » :
  - fiche synthétique, règlement, procès-verbaux d'AG des 3 dernières années ;
  - charges des 2 derniers exercices, sommes dues, impayés du syndicat, part du fonds de travaux ;
  - carnet d'entretien, notice, conclusions du DTG, PPT adopté ou à défaut projet de PPT.

  Sanction (L721-3) : le délai de rétractation « ne court qu'à compter du lendemain de la communication » des documents — [L23](https://codes.droit.org/PDF/Code%20de%20la%20construction%20et%20de%20l'habitation.pdf).
- **Payeur et bénéficiaire.** **[fait] (haute)** Le vendeur commande et paie le DDT, environ 250 à 600 € — [A06/A30 phase 1](https://infodiag.fr/wp-content/uploads/2025/07/Diagnostiqueur-Immobilier-Rapport-Causse.pdf). Il est le **client**. L'acquéreur **utilise** l'information, et le vendeur en tire une **exonération** de garantie sur chaque point diagnostiqué.

### Inferences
- **[hypothèse] (haute)** Pour l'acheteur, le régime des vices cachés est fragile. La clause de non-garantie est standard entre particuliers, et c'est à lui de prouver que le vendeur connaissait le vice ou qu'il a fait les travaux. La preuve passe par une expertise qu'il paie lui-même.
- **[hypothèse] (moyenne)** La jurisprudence sur le vendeur « bricoleur » (2025) rend utile, *au moment de l'achat*, une trace des travaux faits par le vendeur lui-même : factures, photos, questionnaire écrit. Elle renforce la position de l'acheteur en cas de litige. Un questionnaire vendeur écrit et signé est aussi un levier de preuve pour l'art. 1112-1. ⚖️ À confirmer par un juriste.
- **[hypothèse] (haute)** **Effet pervers d'une inspection avant achat** : un défaut signalé par le rapport devient « connu » ou « apparent » (art. 1642). L'acheteur perd alors la garantie sur ce point, mais gagne un argument pour négocier le prix. Le rapport doit être conçu comme un outil de négociation et de décision, pas comme une assurance. ⚖️ À confirmer.

### Gaps
- Je n'ai pas lu le texte intégral de Cass. 3e civ., 13/11/2025, n° 24-11.221, ni les notes Defrénois et Gazette du Palais de 2026 (pages en erreur 403).
- Je n'ai pas vérifié dans une source téléchargée la date d'entrée en vigueur des points 11° (chauffage au bois) et 12° (arrêtés de police) de L271-4.
- Le régime de sanction propre à un **audit énergétique manquant** n'apparaît pas dans L271-4 II. ⚖️ À confirmer.

## 2. Agent immobilier (loi Hoguet) : devoir de conseil, défauts du bâtiment, assurance

### Takeaway
L'agent n'est pas un technicien du bâtiment. La jurisprudence lui impose pourtant d'**alerter l'acquéreur** sur les désordres apparents et les indices suspects (traces d'infiltration, fissures, procédé constructif connu pour contenir de l'amiante), et de **vérifier les déclarations déterminantes** du vendeur au lieu de les recopier. Sa responsabilité reste partielle (souvent une fraction du préjudice) et pondérée selon les circonstances. Il est payé au succès, en général par le vendeur.

### Cited Findings
- **[fait] (haute)** Cass. 3e civ., 21/12/2023, n° 22-20.045 : l'agent « qui pouvait, en raison de la présence d'importantes traces d'infiltrations, soupçonner un défaut d'étanchéité de la toiture, avait manqué à son obligation d'information et de conseil » — [L15 INC](https://www.inc-conso.fr/node/20749), [L16 Batiweb](https://www.batiweb.com/actualites/legislation/l-agent-immobilier-doit-signaler-les-defauts-meme-visibles-43822).
- **[fait] (haute)** Le même jour (n° 22-21.518), aucune responsabilité n'est retenue : les fissures et lézardes pouvaient être décelées et n'avaient pas « pu échapper à un acquéreur normalement diligent » — [L15](https://www.inc-conso.fr/node/20749), [L16](https://www.batiweb.com/actualites/legislation/l-agent-immobilier-doit-signaler-les-defauts-meme-visibles-43822).
- **[fait] (haute)** Cass. 3e civ., 16/03/2023, n° 21-25.082 : l'agent, mandataire du vendeur, « ne pouvait ignorer » qu'une maison « Mondial Pratic » était construite en plaques de fibrociment amianté. Il lui « incombait […] de mentionner la date et le type de construction de la maison dans la promesse », car ce sont des caractéristiques essentielles. Il est condamné avec le diagnostiqueur, qui avait conclu à l'absence d'amiante — [L15](https://www.inc-conso.fr/node/20749).
- **[fait] (haute)** Cass. 3e civ., 14/12/2017 : l'agent est responsable pour avoir seulement noté un « sinistre résolu » sur des fissures, « sans solliciter du vendeur plus d'information et de justificatif ». Sa part est fixée à **10 %**, comme celle du notaire — [L05](https://www.anil.org/jurisprudences-devoir-information-notaire-agent-immobilier-vices-caches-sinistre/).
- **[fait] (moyenne)** Limite : Cass. 1re civ., 29/03/2017, n° 15-50.102. L'agent n'est pas responsable d'un usage professionnel du bien que l'acheteur ne lui avait pas indiqué. L'agent « peut en principe s'appuyer sur les déclarations » du vendeur si rien ne permet d'en douter — [L17](https://www.mysweetimmo.com/2026/08/29/defaut-de-conseil-quand-lagent-immobilier-est-il-responsable/).
- **[fait] (moyenne)** Loi Hoguet. Pour exercer, l'agent doit avoir :
  - une carte professionnelle délivrée par la CCI pour 3 ans ;
  - une assurance de responsabilité civile professionnelle, obligatoire pour obtenir la carte ;
  - une garantie financière s'il détient des fonds, d'au moins 30 000 € les deux premières années.

  Exercer sans carte est puni de 6 mois d'emprisonnement et 7 500 € d'amende — [L32 (extraits)](https://www.haut-rhin.gouv.fr/contenu/telechargement/3055/17094/file/Agent%20immobilier%20-%20Reglementation.pdf). Je n'ai pas vérifié le texte de la loi 70-9.
- **[fait] (haute)** L271-1 et L271-2 CCH : si la promesse est conclue par un professionnel mandaté, elle peut être remise en main propre, et le délai court à partir de cette remise. Un versement peut être reçu s'il passe par un professionnel qui dispose d'une garantie financière, et il est restitué sous 21 jours en cas de rétractation — [L23](https://codes.droit.org/PDF/Code%20de%20la%20construction%20et%20de%20l'habitation.pdf).
- **Payeur et bénéficiaire.** **[fait] (moyenne)** L'agent et le chasseur sont payés au succès (synthèse de la phase 1, `alternatives_indirectes.md` §3, sources A23 à A25). Le vendeur (client du mandat) paie en général la commission. L'acquéreur, qui n'est pas le client, est pourtant le créancier du devoir de conseil, sur le terrain délictuel.

### Inferences
- **[hypothèse] (haute)** L'agent est juridiquement exposé dès qu'un indice visible existe. Un outil qui documente les indices visibles et les questions posées au vendeur pourrait l'intéresser comme preuve de diligence, ce qui en fait un payeur possible. Mais il a aussi intérêt à ce que la vente se fasse, et un rapport alarmiste peut la faire échouer : c'est un conflit d'intérêts.
- **[hypothèse] (moyenne)** La règle d'indépendance de L271-6 (« aucun lien […] ni avec le propriétaire ou son mandataire ») vise les seuls diagnostics réglementés. Une inspection volontaire payée par l'agent n'y serait pas soumise, mais sa neutralité perçue serait faible. ⚖️ À confirmer.

### Gaps
- Je n'ai pas vérifié le texte ni le numéro de pourvoi d'un arrêt du 13/11/2025 (n° 23-18.899), cité par un aperçu de recherche, qui imposerait à l'agent d'exiger les factures d'entretien. Il faut le confirmer sur Judilibre.
- Je n'ai trouvé aucune donnée sur la fréquence des mises en cause d'agents, ni sur les plafonds habituels de leur RCP.

## 3. Notaire : devoir de conseil, ce qu'il vérifie et ne vérifie pas, responsabilité

### Takeaway
Le notaire garantit l'**efficacité juridique** de l'acte : titres, servitudes, urbanisme, hypothèques, et annexion des pièces. Il ne visite pas le bien et n'en vérifie pas l'état matériel. Il peut se fier aux renseignements officiels sans raison de douter. Sa responsabilité est engagée pour une omission juridique (servitude non mentionnée, jugement sur des désordres non annexé), et elle reste partielle.

### Cited Findings
- **[fait] (haute)** Cass. 3e civ., 08/01/2026, n° 24-11.599 : « le notaire qui méconnaît son devoir d'assurer l'efficacité juridique de l'acte qu'il reçoit doit réparer le dommage directement causé par sa faute ». Il s'agissait d'une servitude de canalisation d'eau potable non mentionnée. La simple mention de la canalisation dans une annexe sur les travaux ne suffit pas à prouver que l'acquéreur était informé — [L28 Kohen](https://kohenavocats.fr/?p=2045052). Cette source d'avocat est à recouper, car la phase 1 signale des contenus générés par IA chez ce cabinet.
- **[fait] (haute)** Cass. 3e civ., 14/12/2017 : le notaire est responsable pour ne pas avoir annexé un jugement antérieur sur les mêmes fissures. La clause selon laquelle l'acquéreur en avait connaissance « n'est pas suffisante pour [l']exonérer ». Sa part est de 10 %, et la restitution du prix n'est pas un préjudice qu'il doit indemniser — [L05](https://www.anil.org/jurisprudences-devoir-information-notaire-agent-immobilier-vices-caches-sinistre/).
- **[fait] (haute)** Cour d'appel de Montpellier, 2005 : le notaire qui s'est fait délivrer les renseignements d'urbanisme de la commune « n'avait […] aucune raison de remettre en cause les informations qui émanaient de l'autorité compétente » — [L13](https://www.cours-appel.justice.fr/sites/default/files/2021-11/Vente%2C%20garanties%20et%20obligations%20du%20vendeur.pdf).
- **[fait] (moyenne)** Aucune jurisprudence trouvée n'oblige le notaire à visiter le bien. Son devoir est plus étendu face à un profane et à une opération complexe, et limité quand rien ne permet de suspecter une irrégularité — [L28](https://kohenavocats.fr/?p=2045052).
- **Payeur et bénéficiaire.** **[hypothèse] (haute)** Selon l'usage, les émoluments du notaire font partie des « frais de notaire » payés par l'acquéreur (l'ANIL propose un simulateur de ces frais d'acquisition). Ce point n'a pas été sourcé dans cette session : voir les Gaps. Le notaire conseille les deux parties.

### Inferences
- **[hypothèse] (haute)** Le notaire est un prescripteur possible, neutre et présent à chaque vente. Sa responsabilité ne porte pas sur le bâti, mais il pourrait recommander une vérification, ou rédiger une condition suspensive d'expertise si les parties la demandent. Il n'a pas d'intérêt financier direct à payer une inspection.

### Gaps
- Je n'ai pas trouvé de source téléchargée sur l'assurance RCP collective des notaires ni sur la caisse de garantie. Je n'ai pas non plus vérifié le barème des émoluments.

## 4. Diagnostiqueur : certification, assurance, responsabilité envers l'acheteur, jurisprudence

### Takeaway
Le diagnostiqueur est certifié, assuré (au moins 300 000 € par sinistre et 500 000 € par an) et doit être indépendant. Depuis 2015, s'il commet une faute, il doit à l'acheteur le **coût des travaux** de reprise, et non une simple « perte de chance ». Mais son périmètre se limite aux diagnostics réglementés : il ne répond pas de la structure.

### Cited Findings
- **[fait] (haute)** Art. L271-6 CCH, dernière modification par la loi 2025-594 du 30/06/2025 : le diagnostiqueur doit présenter « des garanties de compétence » et souscrire une assurance. Il ne doit avoir « aucun lien de nature à porter atteinte à son impartialité et à son indépendance ni avec le propriétaire ou son mandataire […], ni avec une entreprise pouvant réaliser des travaux ». Un « annuaire rendu public recense les personnes en activité » — [L23](https://codes.droit.org/PDF/Code%20de%20la%20construction%20et%20de%20l'habitation.pdf).
- **[fait] (haute)** Art. R271-2 : l'assurance ne peut être « inférieur[e] à 300 000 euros par sinistre et 500 000 euros par année d'assurance » — [L23](https://codes.droit.org/PDF/Code%20de%20la%20construction%20et%20de%20l'habitation.pdf). La certification est délivrée par un organisme accrédité par le COFRAC — [A09](https://www.ecologie.gouv.fr/politiques-publiques/diagnostiqueur-immobilier-profession-reglementee). L'organisme certificateur contrôle aussi des interventions sur place — [L25](https://www.justice.fr/fiche/diagnostiqueur-immobilier-conditions-acces-exercice).
- **[fait] (haute)** Cass. ch. mixte, 08/07/2015, n° 13-26.686 (termites). Le diagnostiqueur n'avait pas mené des investigations suffisantes. Les préjudices matériels et de jouissance des acquéreurs, contraints de faire des travaux, « ont un caractère certain ». L'assureur paie l'intégralité des travaux de reprise — [L10 Dalloz](https://www.dalloz-actualite.fr/flash/responsabilite-du-diagnostiqueur-nature-du-prejudice-de-l-acquereur).
- **[fait] (haute)** La solution est étendue à l'amiante par Cass. 3e civ., 07/04/2016, n° 15-14996, puis reprise par Cass. 3e civ., 19/05/2016 — [L09 ANIL](https://www.anil.org/jurisprudences-lien-entre-erreur-diagnostic-et-prejudice-surcout-travaux/).
- **[fait] (haute)** Cour d'appel de Montpellier, 16/03/2017 : faute du diagnostiqueur qui n'a pas signalé des capricornes actifs visibles. Le contrôle avait été mené « de façon superficielle et incomplète », sans sondage. Sa faute est en lien direct avec le coût des travaux — [L13](https://www.cours-appel.justice.fr/sites/default/files/2021-11/Vente%2C%20garanties%20et%20obligations%20du%20vendeur.pdf).
- **[fait] (moyenne)** Une note de la Gazette du Palais de 2025 qualifie d'« inquiétante » une position de la 3e chambre civile sur l'amiante et les travaux de reprise. Son contenu n'a pas été lu — [Lextenso](https://www.labase-lextenso.fr/gazette-du-palais/2025-n18/amiante-et-travaux-de-reprise-une-inquietante-position-prise-par-la-troisieme-chambre-civile-de-la-cour-de-cassation-GPL478b9). Confiance faible sur la portée de cette note.
- **Payeur et bénéficiaire.** **[fait] (haute)** Le **vendeur** commande et paie le diagnostic : il est le client. L'**acquéreur** l'utilise, et le diagnostiqueur lui répond sur le terrain délictuel, puisqu'il n'a pas de contrat avec lui — [L09](https://www.anil.org/jurisprudences-lien-entre-erreur-diagnostic-et-prejudice-surcout-travaux/), [L10](https://www.dalloz-actualite.fr/flash/responsabilite-du-diagnostiqueur-nature-du-prejudice-de-l-acquereur).

### Inferences
- **[hypothèse] (moyenne)** Ce régime est un modèle pour une inspection volontaire du bâti. Un inspecteur payé par l'acheteur lui répondrait cette fois sur le terrain **contractuel**, et une erreur pourrait lui coûter le prix des travaux. L'assurance RCP serait donc un poste de coût central. ⚖️ À confirmer.

### Gaps
- Je n'ai pas identifié l'objet exact de la modification de L271-6 par la loi 2025-594, sans doute l'annuaire public ou la lutte contre la fraude au DPE.
- Je n'ai trouvé aucune statistique sur les sinistres en RCP des diagnostiqueurs.

## 5. Acheteur : offre, rétractation de 10 jours, conditions suspensives, délai jusqu'à l'acte, et fenêtres pour une vérification indépendante

### Takeaway
L'offre acceptée peut déjà lier les parties. Le **délai de 10 jours** après la notification de la promesse est la seule sortie sans motif : il permet en droit une inspection, à condition que le vendeur donne accès au bien. La **condition suspensive d'expertise** est possible en droit, mais elle doit être acceptée par le vendeur, rédigée sur un critère objectif (sinon elle est potestative et nulle) et limitée dans le temps. Je n'ai trouvé aucune donnée sur son usage réel.

### Cited Findings
**Offre d'achat**
- **[fait] (haute)** Les articles du Code civil sur l'offre :
  - art. 1114 : l'offre comprend les éléments essentiels et exprime la volonté d'être lié ;
  - art. 1115 et 1116 : elle peut être rétractée tant qu'elle n'est pas parvenue à son destinataire, puis plus avant le délai fixé ou un délai raisonnable ; la violation de cette règle engage la responsabilité « sans l'obliger à compenser la perte des avantages attendus » ;
  - art. 1583 : la vente est parfaite dès l'accord sur la chose et le prix ;
  - art. 1589 : « La promesse de vente vaut vente ».

  — [L22](https://codes.droit.org/PDF/Code%20civil.pdf).
- **[fait] (moyenne)** Une offre ferme acceptée sans réserve peut former une vente parfaite. Selon des avocats, le délai de 10 jours « ne s'applique qu'au compromis, jamais à l'offre elle-même ». Les arrêts cités n'ont pas été vérifiés — [L34](https://kohenavocats.fr/?p=2044049). ⚖️ À confirmer : la portée du délai L271-1 sur une offre acceptée qui vaudrait vente.

**Délai de rétractation**
- **[fait] (haute)** Art. L271-1 CCH : « l'acquéreur non professionnel peut se rétracter dans un délai de dix jours à compter du lendemain de la première présentation de la lettre lui notifiant l'acte ». La rétractation se fait par lettre recommandée ou par un moyen équivalent. Elle est discrétionnaire : le texte ne demande aucun motif. Sans promesse, l'acquéreur dispose d'un délai de réflexion de 10 jours avant l'acte. Le défaut d'information sur ce délai est puni d'une amende administrative de 3 000 € (personne physique) ou 15 000 € (personne morale) — [L23](https://codes.droit.org/PDF/Code%20de%20la%20construction%20et%20de%20l'habitation.pdf).
- **[fait] (haute)** Art. L271-2 : aucun versement de l'acquéreur avant la fin du délai, sauf entre les mains d'un professionnel qui dispose d'une garantie financière. Exiger un versement interdit est puni de 30 000 € d'amende — [L23](https://codes.droit.org/PDF/Code%20de%20la%20construction%20et%20de%20l'habitation.pdf).
- **[fait] (haute)** Le délai est reporté si les documents de copropriété (L721-3) ou l'ERP manquent — [L23](https://codes.droit.org/PDF/Code%20de%20la%20construction%20et%20de%20l'habitation.pdf), [P02](https://www.service-public.fr/particuliers/vosdroits/F12239).
- **[fait] (faible)** Un prestataire décrit cette fenêtre de 10 jours comme celle « que presque personne n'utilise ». Délais d'une expertise : devis en 48 h, visite sous 72 h, rapport sous 7 jours — [A16](https://www.construires.fr/expertise-batiment/expertise-avant-achat-immobilier/).

**Conditions suspensives**
- **[fait] (haute)** Art. 1304-2 : « Est nulle l'obligation contractée sous une condition dont la réalisation dépend de la seule volonté du débiteur. » Art. 1304-3 : la condition est réputée accomplie si la partie qui y avait intérêt en a empêché l'accomplissement — [L22](https://codes.droit.org/PDF/Code%20civil.pdf).
- **[fait] (moyenne)** Hors condition de prêt, les conditions suspensives sont négociées et doivent être acceptées par les deux parties. La condition d'expertise « n'est pas prévue par la loi » et le vendeur peut la refuser — [L34](https://www.pap.fr/vendeur/compromis-vente/quelles-sont-les-conditions-suspensives-dans-le-compromis-de-vente/a23444), [A16](https://www.construires.fr/expertise-batiment/expertise-avant-achat-immobilier/). Selon Empruntis, l'obtention de devis peut être posée comme condition — [A47](https://www.empruntis.com/financement/etapes-achat-immobilier/conseils-achat-appartement/aides-achat-immobilier/estimation-travaux-avant-achat/).

### Inferences
**Fenêtres légales pour une vérification indépendante, et qui peut la payer**

| Fenêtre | Statut juridique | Risque pour l'acheteur | Payeurs possibles (client) | Bénéficiaire (utilisateur) |
|---|---|---|---|---|
| A. Avant l'offre (visite) | Libre, mais l'accès dépend du vendeur | Aucun engagement ; course contre les autres acheteurs | Acheteur ; **vendeur** (pré-inspection jointe à l'annonce) ; agent (argument commercial) | Acheteur ; vendeur, qui rend les défauts « apparents » et limite son risque de garantie |
| B. Entre l'offre acceptée et la promesse | Zone grise : l'offre acceptée peut valoir vente ⚖️ | Faible si la promesse suit avec ses 10 jours | Acheteur | Acheteur |
| C. 10 jours de rétractation | **Sortie sans motif garantie par la loi** (L271-1) ; aucun texte n'impose au vendeur de rouvrir le bien | Nul juridiquement ; délai serré | Acheteur ; **banque ou courtier** (hypothèse) ; **assureur** (protection juridique, produit vices cachés) | Acheteur |
| D. Condition suspensive (promesse → acte) | Valide si acceptée, objective et datée | Le vendeur peut refuser, ce qui affaiblit l'offre face à un concurrent | Acheteur | Acheteur ; vendeur, si la vente est sécurisée |
| E. Après la vente | Expertise amiable ou judiciaire pour un litige (vices cachés dans les 2 ans) | La preuve est à la charge de l'acheteur | Acheteur ; assureur protection juridique | Acheteur |

- **[hypothèse] (haute)** La fenêtre C est la plus solide en droit : on peut se retirer sans motif, et l'inspection n'est pas un « versement » au vendeur au sens de L271-2. ⚖️ À confirmer. Elle demande d'organiser une visite technique sous environ 7 jours, ce que les délais observés permettent tout juste (A16).
- **[hypothèse] (moyenne)** Pour la fenêtre D, une clause du type « absence de désordre affectant la structure ou le clos et couvert constaté par un professionnel désigné, ou travaux chiffrés inférieurs à X € » paraît plus solide qu'une clause « expertise jugée satisfaisante par l'acquéreur ». Cette dernière risque d'être potestative au sens de l'art. 1304-2. ⚖️ À confirmer par un notaire.
- **[hypothèse] (moyenne)** Une inspection payée par le vendeur avant la mise en vente est juridiquement neutre, car elle sort du périmètre de L271-6. Elle a un effet ambivalent : elle protège le vendeur au titre de l'art. 1642 et réduit le recours de l'acheteur sur les défauts signalés.

### Gaps
- Je n'ai trouvé aucune donnée sur la fréquence des conditions suspensives d'expertise, ni sur leur acceptation par les agents (FNAIM) et les notaires (CSN). C'est une question à poser en entretien.
- Je n'ai pas sourcé la durée d'usage entre la promesse et l'acte (environ 3 mois), ni la durée minimale de la condition de prêt (Code de la consommation).

## 6. Réformes récentes ou en cours (2024-2026)

### Takeaway
Les obligations d'information à la vente bougent peu en droit. Les changements récents viennent surtout de la jurisprudence (vendeur bricoleur en 2025, notaire en 2026) et de textes techniques sur le DPE et l'argile. Le projet de loi logement en CMP ne touche, dans sa version du Sénat, ni au DDT, ni aux vices cachés, ni à la rétractation.

### Cited Findings
- **En vigueur.**
  - **[fait] (haute)** La loi 2024-322 du 9/4/2024 (art. 34) a modifié L271-4 : le DDT inclut désormais les arrêtés de police de sécurité et de salubrité (12°), dont l'absence ouvre droit à la résolution ou à la diminution du prix — [L23](https://codes.droit.org/PDF/Code%20de%20la%20construction%20et%20de%20l'habitation.pdf).
  - **[fait] (haute)** L'audit énergétique est obligatoire pour la classe E depuis le 01/01/2025 ; ELAN s'applique aux zones argile moyenne depuis le 01/07/2026 — [phase 1, P10/P44](https://www.ecologie.gouv.fr/sites/default/files/documents/Vente%20immobili%C3%A8re%202025.pdf).
  - **[fait] (haute)** Jurisprudence : Cass. 3e civ., 13/11/2025 (vendeur bricoleur) — [L07](https://www.lemag-juridique.com/fiches-pratiques/categories/articles-15504/articles/vices-caches-vendeur-bricoleur-echappe-pas-sa-responsabilite-11822.htm) ; Cass. 3e civ., 08/01/2026 (notaire, servitude) — [L28](https://kohenavocats.fr/?p=2045052) ; la loi 2025-594 a modifié L271-6 — [L23](https://codes.droit.org/PDF/Code%20de%20la%20construction%20et%20de%20l'habitation.pdf).
- **Adopté, pas encore en vigueur.**
  - **[fait] (haute)** Le coefficient électricité du DPE passera à 1,7 au 01/01/2027 (arrêté publié le 31/08/2026) — [P39](https://www.ecologie.gouv.fr/presse/dpe-audits-energetiques-publication-larrete-abaissant-facteur-conversion-lelectricite-17-1er).
- **Proposé.**
  - **[fait] (haute)** Projet de loi visant la relance et la décentralisation du logement. Déposé au Sénat le 25/06/2026 et adopté par lui le 08/07/2026 (TA n° 157) — [L12](https://www.senat.fr/leg/tas25-157.pdf), [L30](https://www.assemblee-nationale.fr/dyn/17/dossiers/PJL_relance_decentralisation_logement_2). Adopté à l'Assemblée le 24/11/2026, avec une CMP envisagée le 02/12/2026 — [P25](https://www.journaldelagence.com/1414915-projet-de-loi-logement-adopte-par-les-deputes-le-texte-joue-desormais-son-avenir-en-cmp).
  - **[fait] (moyenne)** Une recherche par mots-clés dans le texte du Sénat ne trouve aucune occurrence de « L. 271- », « vices », « rétractation », « acquéreur » ni « état des risques ». Le texte porte sur la décence énergétique (dérogations pour les logements classés G avec contrat de travaux, DPE collectif) et sur la copropriété (confort d'été dans les PPT, clause passerelle) — [L12](https://www.senat.fr/leg/tas25-157.pdf), [L31](https://www.senat.fr/travaux-parlementaires/textes-legislatifs/la-loi-en-clair/projet-de-loi-visant-la-relance-et-la-decentralisation-du-logement.html).

### Inferences
- **[hypothèse] (moyenne)** Le projet de loi a des effets **indirects** sur l'information de l'acheteur. Si la décence par contrat de travaux est assouplie, un investisseur doit savoir si un logement classé G « réputé conforme » le reste après la vente. C'est un besoin d'analyse, pas une obligation nouvelle.

### Gaps
- Le texte adopté par l'Assemblée et le résultat de la CMP du 02/12/2026 n'ont pas été lus. Des amendements de l'Assemblée sur les diagnostics ou l'ERP ne peuvent pas être exclus.
- Je n'ai trouvé aucune proposition de loi en cours sur une inspection obligatoire du bâti à la vente.

## 7. Volume et issues du contentieux des vices cachés

### Takeaway
Il n'existe **aucune statistique publique isolant les vices cachés immobiliers**. Les seuls chiffres sont des agrégats de la Justice (2017) et des estimations d'assureur (2019), de faible fiabilité. Les procédures de construction durent environ 2 ans.

### Cited Findings
- **[fait] (haute)** En 2017, 333 000 contentieux liés à l'habitat ont été traités. Ils incluent 33 000 affaires de contrats de construction, dont 58 % en référé. Les demandes liées à la construction durent 21 mois en moyenne, et 23 mois quand la décision est favorable au demandeur. La nomenclature (codes NAC) n'isole pas les ventes ni les vices cachés dans cette publication — [L29 Infostat 167](https://www.justice.gouv.fr/sites/default/files/2023-05/stat_Infostat_167.pdf), [L27](https://www.justice.gouv.fr/documentation/etudes-et-statistiques/contentieux-lies-au-logement).
- **[estimation] (faible)** Chiffres d'origine assureur, non audités (Horizon et SeLoger, 2019) :
  - vices cachés dans 1 % des ventes ;
  - réparation d'environ 15 000 € en moyenne ;
  - procédure d'environ 10 000 €, jusqu'à 3 ans ;
  - 6 500 à 8 000 transactions par an « sources de tensions », dont un quart finit en contentieux ;
  - « quasi-totalité » des demandes rejetées à cause de la clause d'exonération.

  — [A11](https://edito.seloger.com/conseils-d-experts/acheter/achat-immobilier-pensez-a-nouvelle-garantie-vices-caches-article-31066.html), [A38](https://galivel.com/media/files/190107___la_fnaim_soutient_la_premiere_garantie_contre_les_vices_caches.pdf).
- **[fait] (haute)** Les condamnations des professionnels restent partielles. Dans l'arrêt de 2017, le notaire et l'agent sont tenus à 10 % chacun, et la restitution du prix reste à la charge du vendeur — [L05](https://www.anil.org/jurisprudences-devoir-information-notaire-agent-immobilier-vices-caches-sinistre/).

### Inferences
- **[hypothèse] (moyenne)** Pour un acheteur, une action en vices cachés coûte souvent autant que les réparations, dure 2 à 3 ans et bute sur la clause de non-garantie. C'est un argument pour la prévention *avant* l'acte, à valider avec des avocats.

### Gaps
- Il faudrait demander à la SDSE (ministère de la Justice) une extraction du répertoire général civil pour les codes NAC de la vente immobilière, non identifiés ici.
- Une exploitation de Judilibre (nombre de décisions de cour d'appel citant l'art. 1641 pour des immeubles) serait possible, mais elle n'a pas été faite faute de temps.
