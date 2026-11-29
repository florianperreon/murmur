# Fonctionnalités et droits d'accès

Ce fichier fait foi : le code et `schema.sql` s'y conforment. Tout ce qui n'est
pas écrit ici est interdit.

## Les types d'utilisateur

| Type | Qui | Comment on le devient |
|---|---|---|
| **Visiteur** | Toute personne sans compte | Rien à faire |
| **Résident** | Le particulier qui envoie des photos : acheteur ou propriétaire (« acheteur » dans le code) | Il crée son compte |
| **Expert** | Le professionnel du bâtiment qui rédige les avis | Ajouté par un admin, jamais par lui-même |
| **Admin** | L'équipe du projet | L'utilisateur met `is_admin` à vrai dans Supabase, table `profiles` |

Expert et admin ont aussi les droits d'un résident sur leurs propres demandes.
Une même personne peut être expert et admin : elle cumule les deux.

## Droits par fonctionnalité

« Siennes » : seulement ce que la personne a déposé elle-même. « Toutes » : celles
de tout le monde. « Non » : refusé par la base, pas seulement masqué à l'écran.

État : **Fait** (dans `main`), **En cours** (chez un agent), **Prévu** (pas
commencé), **Écart** (la base permet plus que ce tableau, voir plus bas).

### Pages publiques

| Fonctionnalité | Visiteur | Résident | Expert | Admin | État |
|---|---|---|---|---|---|
| Voir l'accueil | Oui | Oui | Oui | Oui | Fait |
| Voir les risques publics à une adresse | Oui | Oui | Oui | Oui | Fait |
| Lire un avis publié avec son lien complet | Oui | Oui | Oui | Oui | Fait |
| Lire un avis non publié avec son lien | Non | Non | Non | Non | Fait |
| Préparer un e-mail à l'équipe : devis, mise en relation, évaluation du bien (le site n'envoie et ne garde rien) | Oui | Oui | Oui | Oui | Fait |
| Être compté anonymement (vues, clics) | Oui | Oui | Oui | Oui | Fait |

### Rapport

| Fonctionnalité | Visiteur | Résident | Expert | Admin | État |
|---|---|---|---|---|---|
| Voir le rapport d'une adresse (données publiques) | Oui | Oui | Oui | Oui | Fait |
| Aperçu du rapport, puis rapport complet après le faux guichet (rien n'est vendu ni débité) | Oui | Oui | Oui | Oui | Fait |
| Être mesuré sans cookie (étapes du parcours) ; clics automatiques, cartes de chaleur, performances et enregistrement de visite seulement après accord, masqués | Oui | Oui | Oui | Oui | Fait |
| Voir les mesures et enregistrements | Non | Non | Non | Non | Fait (tableau de bord PostHog de l'équipe, hors du site) |
| Acheter un rapport par PayPal, en bac à sable (éteint pour l'instant ; remboursé aussitôt) | Non | Non | Non | Sien | En cours |
| Voir ses achats | Non | Siens | Siens | Siens | En cours |
| Voir les achats de tous | Non | Non | Non | Oui | En cours |
| Écrire un achat (serveur de paiement seul, jamais un compte) | Non | Non | Non | Non | En cours |
| Voir ses crédits restants | Non | Siens | Siens | Siens | En cours |
| Ouvrir un rapport avec un crédit, une fois par bien | Non | Sien | Sien | Sien | En cours |
| Voir les crédits ou les rapports ouverts des autres (un admin voit l'offre achetée) | Non | Non | Non | Non | En cours |
| Donner, modifier ou retirer un crédit | Non | Non | Non | Non | En cours |
| Enregistrer une analyse (adresse, position, commune, date, nombre de points ; 50 par compte) | Non | Siennes | Siennes | Siennes | Fait |
| Voir, rouvrir, supprimer une analyse enregistrée | Non | Siennes | Siennes | Siennes | Fait |
| Voir les analyses des autres | Non | Non | Non | Non | Fait |
| Faire lire ses documents PDF dans le navigateur (rien n'est envoyé ni gardé) | Oui | Oui | Oui | Oui | Fait |

### Compte

| Fonctionnalité | Visiteur | Résident | Expert | Admin | État |
|---|---|---|---|---|---|
| Créer un compte (toujours résident) | Oui | – | – | – | Fait |
| Créer un compte ou se connecter avec Google (toujours résident) | Oui | Oui | Oui | Oui | Fait |
| Se connecter, se déconnecter | Oui | Oui | Oui | Oui | Fait |
| Supprimer son propre compte, avec ses demandes, photos et analyses (confirmation par mot de passe ou Google) | Non | Le sien | Non (retirer le rôle d'abord) | Non (retirer le rôle d'abord) | Fait |
| Voir la liste des comptes | Non | Non | Non | Oui | Prévu (tableau de bord Supabase) |
| Donner ou retirer le rôle expert | Non | Non | Non | Oui | Prévu (SQL à la main) |
| Donner ou retirer le rôle admin | Non | Non | Non | Non | Tableau de bord Supabase seulement |

### Demandes et photos

| Fonctionnalité | Visiteur | Résident | Expert | Admin | État |
|---|---|---|---|---|---|
| Remplir le parcours sans l'envoyer | Oui | Oui | Oui | Oui | Fait |
| Déposer une demande (10 par compte) | Non | Siennes | Siennes | Siennes | Fait |
| Déposer des photos (200 par compte) | Non | Siennes | Siennes | Siennes | Fait |
| Voir ses demandes et leur état | Non | Siennes | Siennes | Siennes | Fait |
| Lire les demandes des autres, e-mail compris | Non | Non | Toutes | Toutes | Écart |
| Voir les photos | Non | Siennes | Toutes | Toutes | Fait |
| Modifier une demande déposée | Non | Non | Non | Non | Fait |
| Supprimer une demande et ses photos | Non | Siennes | Siennes | Toutes | Écart |
| Effacement automatique des demandes et avis, trois mois après l'envoi (par la base, personne ne le déclenche) | – | – | – | – | Fait |
| Effacement automatique des fichiers photo | – | – | – | – | Prévu (à la main : espace expert, « Photos sans demande ») |
| Supprimer les photos sans demande | Non | Siennes | Siennes | Toutes | Écart |

### Avis

| Fonctionnalité | Visiteur | Résident | Expert | Admin | État |
|---|---|---|---|---|---|
| Rédiger un brouillon d'avis | Non | Non | Toutes | Non | Écart |
| Publier ou corriger un avis | Non | Non | Toutes | Non | Écart |
| Voir un brouillon | Non | Non | Toutes | Toutes | Fait |
| Changer le statut d'une demande | Non | Non | Toutes | Toutes | Fait |
| Voir le commentaire interne | Non | Non | Toutes | Toutes | Fait |
| Voir les compteurs d'usage | Non | Non | Non | Oui | Écart |

### Roadmap

| Fonctionnalité | Visiteur | Résident | Expert | Admin | État |
|---|---|---|---|---|---|
| Savoir si son propre compte est admin | Non | Oui | Oui | Oui | Fait |
| Voir la roadmap et ses cartes | Non | Non | Non | Toutes | Fait |
| Créer une carte, dans Backlog seulement | Non | Non | Non | Toutes | Fait |
| Choisir le modèle et l'effort de l'agent d'une carte | Non | Non | Non | Toutes | Fait |
| Voir un e-mail dans `profiles` | Non | Le sien | Le sien | Le sien | Fait (tous : tableau de bord Supabase) |
| Modifier le titre, la description, le responsable ; supprimer une carte | Non | Non | Non | Toutes | Fait |
| Déplacer une carte (colonne ou ordre), dans et entre Backlog et Prêt | Non | Non | Non | Toutes | Fait |
| Déplacer une carte vers, dans ou depuis En cours et Terminé | Non | Non | Non | Non | Fait (coordinateur seul, hors du site) |
| Désigner un admin responsable d'une carte | Non | Non | Non | Toutes | Fait |
| Voir la liste des admins (e-mail compris) | Non | Non | Non | Oui | Fait |
| Écrire l'agent, le compte rendu et la version d'une carte | Non | Non | Non | Non | Fait (coordinateur seul, hors du site) |
| Écrire l'heure de départ d'une carte (posée par la base seule) | Non | Non | Non | Non | Fait (base seule) |
| Lire les commentaires d'une carte (auteur et heure) | Non | Non | Non | Toutes | Fait |
| Écrire un commentaire, en son nom seulement | Non | Non | Non | Toutes | Fait |
| Modifier ou supprimer un commentaire | Non | Non | Non | Non | Fait |
| Écrire au nom d'un agent ou du coordinateur, marquer ou lever un blocage | Non | Non | Non | Non | Fait (coordinateur seul, hors du site) |
| Changer `is_admin` | Non | Non | Non | Non | Fait (tableau de bord Supabase seulement) |

### Design system

| Fonctionnalité | Visiteur | Résident | Expert | Admin | État |
|---|---|---|---|---|---|
| Voir la page design system | Non | Non | Non | Oui | Fait |

Page statique d'un dépôt public : l'affichage est réservé, le code reste lisible. Elle
ne contient rien de sensible.

`is_admin` n'ouvre pour l'instant que la roadmap et le design system : les droits sur les demandes
restent ceux de `members`.

## Écarts connus

La base ne connaît aujourd'hui qu'un groupe, `members`, sans distinguer expert
et admin. Un membre peut donc :

- supprimer les demandes et les photos de tout le monde (réservé à l'admin) ;
- voir les compteurs (réservé à l'admin) ;
- rédiger et publier un avis même s'il n'est qu'admin (réservé à l'expert).

Tant que ces écarts existent, n'ajouter dans `members` que des personnes de
confiance.
