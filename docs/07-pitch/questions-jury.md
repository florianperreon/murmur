# Questions possibles du jury

Préparé le 29/11 à partir des onze slides de `slides/`, des cinq critères de
l'organisation et du dépôt. Cinq minutes de questions : compter huit à dix réponses de
vingt secondes. Les codes entre parenthèses renvoient à la
[bibliographie](../04-etude-marche/bibliographie.md).

**La règle.** Une réponse, une preuve, stop. Ce qui est une hypothèse se dit
« hypothèse ». Ce qu'on ne sait pas se dit, avec ce qu'on ferait pour le savoir.

## Les sept plus probables

| Question | En une phrase | Détail |
|---|---|---|
| Qu'avez-vous validé en 48 heures ? | Le problème, par 14 entretiens ; pas encore le prix | 1.1 |
| ChatGPT ou Habiscope ne le font-ils pas déjà ? | Ils rendent une analyse ; nous amenons à un expert | 2.4 |
| Qui a payé ? | Personne à ce stade ; nous mesurons les clics | 3.1 |
| D'où sortent 5 % et 1 sur 5 ? | Ce sont des hypothèses, à mesurer en premier | 3.4 |
| 500 000 € en année 1, comment ? | 125 000 adresses, soit 6 250 rapports payés | 3.5 |
| Et si vous ratez un défaut ? | Nous alertons, nous ne garantissons pas | 2.5 |
| Qui sont vos experts, combien ? | Un dans l'équipe, le réseau reste à signer | 3.8 |

## 1. Problème validé

**1.1 Combien de personnes avez-vous interrogées, et qu'en retenez-vous ?**
Quatorze entretiens : neuf acheteurs, quatre agents, un courtier en assurance. Plus deux
tests utilisateur. Quatre acheteurs sur neuf racontent une mauvaise surprise coûteuse.
Preuve : [comptes rendus](../03-interviews/comptes-rendus.md).

**1.2 N'avez-vous pas interrogé vos proches ?**
En partie, et nous l'avons écrit dans chaque compte rendu. Les entretiens donnent des
récits ; l'ampleur vient d'une enquête nationale : 68 % des acquéreurs de moins de
cinq ans (T08, A17).

**1.3 « 68 % », c'est grave ou c'est un volet qui coince ?**
Les deux : beaucoup de surprises touchent au confort. Le chiffre qui compte est plus
précis : 52 % ont découvert des travaux indispensables après l'achat (T08).

**1.4 Est-ce le premier souci d'un acheteur ?**
Non. Le financement et les délais passent avant. C'est le problème : on y pense trop
tard. 89 % des offres partent en moins d'une semaine (A17).

**1.5 Les diagnostics obligatoires et le notaire ne suffisent-ils pas ?**
Les documents existent, mais personne ne les traduit : c'est ce que disent cinq de nos
entretiens. Et le dossier complet arrive souvent à la promesse, après l'offre.

**1.6 Pour qui, exactement ?**
L'acheteur d'une maison qui n'y connaît rien et n'a pas de proche du métier. Ceux qui
s'y connaissent nous ont dit qu'ils ne paieraient pas.

**1.7 Qu'est-ce qui a contredit votre idée de départ ?**
Le proche qui s'y connaît revient chez quatre acheteurs sur neuf : notre concurrent
gratuit. Et l'état du bien fait rarement annuler une vente : il fait le prix.

**1.8 Qu'ont donné les tests utilisateur ?**
L'information paraît plus lisible qu'un dossier de vente. Trois défauts : l'accès à
l'expert pris pour un chat, des sources peu visibles, trop de points au même niveau.
Deux tests, sur la maquette : des signaux. Le parcours jusqu'au rendez-vous reste à
tester.

## 2. MVP

**2.1 Qu'est-ce qui marche vraiment, aujourd'hui ?**
En ligne sur previo.immo : l'adresse, l'analyse sur données publiques en direct, le
rapport, la lecture de PDF dans le navigateur, le compte, l'envoi de photos et l'avis
d'un expert.

**2.2 Et qu'est-ce qui ne marche pas encore ?**
Le paiement, qui est une démonstration sans débit, et la réservation d'un expert : le
bouton prépare un e-mail. L'attribution au premier expert disponible est la suite.

**2.3 Le film montre-t-il le vrai produit ?**
Répondre en ouvrant previo.immo sur une adresse du jury. Choisir une maison, pas un
appartement. Prévoir une adresse testée d'avance.

**2.4 Qu'avez-vous de plus que ChatGPT, Géorisques ou Habiscope ?**
Géorisques donne la donnée brute, gratuitement. Habiscope lit une annonce pour 4,90 €
(C31). Nous relions le sol, le bâtiment, l'énergie et les documents, nous disons quoi
regarder et quoi demander, puis nous amenons un expert. La part humaine ne se copie pas.

**2.5 Et si votre rapport rate un défaut ?**
Il alerte, il ne remplace pas une expertise, et le site l'écrit. Une photo ne montre ni
l'intérieur d'un mur ni les fondations. La responsabilité des avis d'expert est à cadrer
avec un assureur avant de vendre.

**2.6 « Vous saurez tout » : est-ce vrai ?**
Tout ce qui est accessible et lisible sur le bien, avec la source. Nous ne voyons pas ce
qui est caché. Dire aussi « ce que nous n'avons pas pu voir » fait partie du rapport.

**2.7 D'où viennent les données, et sont-elles fiables ?**
Base adresse nationale, Géorisques, BDNB, DPE de l'ADEME, ventes DVF. Elles ont des
trous et des retards : le rapport cite ses sources.

**2.8 Savez-vous lire un constat plomb, comme dans votre exemple ?**
Oui, en PDF, dans le navigateur. Une classe 3 devient : peinture dégradée, écailles et
poussière dangereuses surtout pour les enfants et les femmes enceintes, travaux à la
charge du propriétaire.

**2.9 Où part mon document ?**
Nulle part : le PDF est lu dans le navigateur, il n'est ni envoyé ni gardé. Les photos
envoyées à un expert sont gardées, sans leur position GPS.

**2.10 Quelle est la part d'IA ?**
La lecture des documents suit des règles écrites, donc vérifiables. L'avis sur photos est
rédigé par un expert. L'IA nous a servi à construire le produit vite.

## 3. Business model

**3.1 Qui a déjà payé ?**
Personne : le paiement n'est pas ouvert. Nous mesurons qui clique sur « Payer », sans
rien débiter. Prochaine étape : dix ventes réelles, à la main.

**3.2 Pourquoi 49,99 € ?**
C'est entre les rapports de données, jamais vus à plus de 29 € chez un particulier, et
l'expert sur place, de 400 à 1 500 € (A04). Le prix n'est pas validé : un acheteur nous
a cité environ 200 € pour une visite, un test 30 à 50 € pour un bien choisi.

**3.3 Quelle est la taille du marché ?**
958 000 ventes dans l'ancien sur douze mois à fin juin 2026 (T01). À un rapport à
49,99 € par achat, c'est un plafond d'environ 48 M€ par an ; à deux, 96 M€. Les
6 millions de visites sont des occasions, pas des ventes.

**3.4 D'où viennent les 5 % et le 1 sur 5 ?**
Ce sont des hypothèses, écrites comme telles. Si seulement 1 % paient, 1 000 analyses
donnent 10 rapports et 2 audits, soit 800 € encaissés au lieu de 4 000 €. C'est le
premier chiffre à mesurer.

**3.5 Comment faites-vous 500 000 € la première année ?**
125 000 adresses, 6 250 rapports et 1 250 audits. Cela représente environ 0,7 % des
ventes de l'ancien : atteignable, mais ambitieux pour une première année.

**3.6 500 000 €, est-ce votre chiffre d'affaires ?**
C'est ce qui est encaissé, TTC. Il nous reste 2 950 € sur 4 000 €, soit près de
370 000 € ; environ 307 000 € hors TVA à 20 %, avant frais de paiement et acquisition.

**3.7 Votre BFR ?**
Négatif, donc favorable : le client paie tout de suite, l'expert est réglé après.

**3.8 Qui sont les experts, et pourquoi viendraient-ils ?**
Le premier est dans l'équipe. Les suivants restent à recruter, par son réseau
professionnel. Ils reçoivent 70 % d'une mission préparée à distance, sans prospection.

**3.9 Un expert à 100–200 €, est-ce tenable ?**
À distance, oui : le rapport est déjà fait, l'expert le relit. Une visite complète sur
place est une autre mission, à un autre prix : le marché est à 400–1 500 € (A04).

**3.10 Combien coûte un client ?**
Pas encore mesuré. Avec environ 42 € hors TVA par rapport, la publicité payante
passe mal : nous partons des communautés de sinistrés, du référencement, des agents et
des notaires.

**3.11 Un acheteur achète une maison tous les dix ans : où est la récurrence ?**
Il compare plusieurs biens, donc plusieurs rapports. La récurrence vient des
professionnels : agents, notaires, courtiers, qui voient des biens toute l'année.

**3.12 Vous vendez la donnée : et le RGPD ?**
Rien n'est vendu aujourd'hui, et notre politique le dit. L'idée pour l'année 2 : des
statistiques sur les bâtiments, jamais des personnes, après avis juridique et accord.

**3.13 Pourquoi les agents ne vous bloqueraient-ils pas ?**
Un défaut expliqué tôt évite une négociation de dernière minute. Un agent nous a déjà
demandé un avis sur photos, et deux autres s'appuient sur l'écrit d'un expert.

**3.14 L'international en année 3, sérieusement ?**
La méthode se transporte, pas les données : chaque pays a ses bases. Un seul pays
d'abord, là où elles sont ouvertes. Cible à confirmer.

**3.15 Et si l'État ou SeLoger le fait ?**
Géorisques produit déjà 4,7 millions de rapports par an (P04). L'État donne la donnée, il
ne dira pas « n'achetez pas ». Un portail vit des vendeurs : son intérêt n'est pas celui
de l'acheteur.

## 4. Pitch

**4.1 Résumez Previo en une phrase.**
Une adresse, et vous savez ce que la maison ne dit pas, avec un expert si c'est grave.

**4.2 Pourquoi vous ?**
Quinze ans d'expertise de sinistres, une équipe qui a mis un produit en ligne en un
week-end, et un design et une acquisition tenus par des gens du métier.

**4.3 Et si l'expert de l'équipe part ?**
Son savoir devient un protocole par époque de construction et par défaut. C'est le
premier chantier : aujourd'hui, nous en dépendons.

**4.4 Qui continue lundi ?**
À décider avant de monter sur scène : une personne, un rôle, une disponibilité. Répondre
par des noms.

**4.5 De quoi avez-vous besoin ?**
Trois choses : dix premiers clients, trois experts qui signent, un juriste sur la
responsabilité et les données.

**4.6 Quelle est votre prochaine étape, en une semaine ?**
Cinq tests jusqu'à la prise de rendez-vous, dix ventes manuelles, un expert de plus.

**4.7 Pourquoi l'exemple du plomb, si votre chiffre porte sur la sécheresse ?**
Le plomb montre le langage illisible ; la sécheresse montre l'ampleur. Même problème :
l'information existe, l'acheteur ne la comprend pas.

## 5. Impact

**5.1 Quel est l'impact social ?**
Un achat se fait sur vingt-cinq ans de crédit. Un sinistre sécheresse coûte 21 000 € en
moyenne (T09), et environ une demande de reconnaissance sur deux est refusée (T28). Nous
prévenons avant, pour ceux qui n'ont ni réseau ni proche du métier.

**5.2 Et « 200 000 € de travaux » ?**
C'est le cas grave, fondations à reprendre, estimé par notre expert. La moyenne sécheresse
est de 21 000 € (T09). Ne jamais donner l'un pour l'autre.

**5.3 Quel est l'impact environnemental ?**
Réparer tôt plutôt que démolir, et rendre lisible l'énergie avant l'achat : 15 % des
ventes sont des logements F ou G (T14). Nous ne l'avons pas chiffré en carbone.

**5.4 N'allez-vous pas faire peur et dévaloriser des maisons ?**
Le risque existe, un test l'a montré. Le rapport doit aussi dire ce qui va bien, situer
le bien par rapport au secteur et dire ce qui se traite.

**5.5 50 €, n'est-ce pas réservé à ceux qui peuvent payer ?**
L'aperçu est gratuit, avec le point le plus grave. Celui qui ne paie pas repart quand
même avec l'alerte principale.

**5.6 Servez-vous les assureurs contre les assurés ?**
Non. Rien n'est transmis à un assureur aujourd'hui. L'expert travaille pour l'acheteur ;
règle à écrire : jamais de sinistre sur un bien qu'il a conseillé.

**5.7 Comment mesurerez-vous l'impact ?**
Trois chiffres : questions posées au vendeur grâce au rapport, offres revues ou
abandonnées, experts appelés avant la signature.

## Chiffres à savoir par cœur

| Chiffre | Ce qu'il dit exactement | Source |
|---|---|---|
| 68 % | Acquéreurs de moins de cinq ans, au moins une mauvaise surprise | T08, A17 |
| 52 % | Ont découvert des travaux indispensables après l'achat | T08 |
| 89 % / 84 % | Offre en moins d'une semaine / une ou deux visites du bien | A17 |
| 61,5 % | Maisons en zone exposée, carte du 1er juillet 2026. 54 % sur l'ancienne carte | T38, T24 |
| 958 000 | Ventes dans l'ancien, douze mois à fin juin 2026 | T01 |
| 21 000 € | Coût moyen d'un sinistre sécheresse, 1990 à 2015 | T09 |
| 400 à 1 500 € | Expertise écrite avant achat | A04 |
| 14 + 2 | Entretiens, tests utilisateur | Comptes rendus |
| 4 000 → 2 950 € | Encaissé, puis gardé, pour 1 000 analyses. Hypothèses | Slide 8 |

## À ne pas dire

- « Diagnostic » pour notre avis, ou « pas besoin d'expert ».
- « BFR positif », « garanti », « sans risque ».
- Un chiffre sans sa source, ou une projection comme un fait.
- « On a 5 % de conversion » : on en fait l'hypothèse.
