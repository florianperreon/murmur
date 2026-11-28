# Fonctionnalités et droits d'accès

Ce fichier fait foi : le code et `schema.sql` s'y conforment. Tout ce qui n'est
pas écrit ici est interdit.

## Les types d'utilisateur

| Type | Qui | Comment on le devient |
|---|---|---|
| **Visiteur** | Toute personne sans compte | Rien à faire |
| **Résident** | Le particulier qui envoie des photos : acheteur ou propriétaire (« acheteur » dans le code) | Il crée son compte |
| **Expert** | Le professionnel du bâtiment qui rédige les avis | Ajouté par un admin, jamais par lui-même |
| **Admin** | L'équipe du projet, qui gère les comptes et les données | Ajouté à la main dans Supabase |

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
| Être compté anonymement (vues, clics) | Oui | Oui | Oui | Oui | Fait |

### Compte

| Fonctionnalité | Visiteur | Résident | Expert | Admin | État |
|---|---|---|---|---|---|
| Créer un compte (toujours résident) | Oui | – | – | – | En cours |
| Se connecter, se déconnecter | Oui | Oui | Oui | Oui | En cours (résident), Fait (expert) |
| Supprimer son propre compte | Non | Le sien | Le sien | Le sien | Prévu (à la main dans Supabase) |
| Voir la liste des comptes | Non | Non | Non | Oui | Prévu (tableau de bord Supabase) |
| Donner ou retirer le rôle expert | Non | Non | Non | Oui | Prévu (SQL à la main) |
| Donner ou retirer le rôle admin | Non | Non | Non | Non | Tableau de bord Supabase seulement |

### Demandes et photos

| Fonctionnalité | Visiteur | Résident | Expert | Admin | État |
|---|---|---|---|---|---|
| Remplir le parcours sans l'envoyer | Oui | Oui | Oui | Oui | Fait |
| Déposer une demande (10 par compte) | Non | Siennes | Siennes | Siennes | En cours |
| Déposer des photos (200 par compte) | Non | Siennes | Siennes | Siennes | En cours |
| Voir ses demandes et leur état | Non | Siennes | Siennes | Siennes | En cours |
| Lire les demandes des autres, e-mail compris | Non | Non | Toutes | Toutes | Écart |
| Voir les photos | Non | Siennes | Toutes | Toutes | Fait |
| Modifier une demande déposée | Non | Non | Non | Non | Fait |
| Supprimer une demande et ses photos | Non | Siennes | Siennes | Toutes | Écart |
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

## Écarts connus

La base ne connaît aujourd'hui qu'un groupe, `membres`, sans distinguer expert
et admin. Un membre peut donc :

- supprimer les demandes et les photos de tout le monde (réservé à l'admin) ;
- voir les compteurs (réservé à l'admin) ;
- rédiger et publier un avis même s'il n'est qu'admin (réservé à l'expert).

Tant que ces écarts existent, n'ajouter dans `membres` que des personnes de
confiance.
