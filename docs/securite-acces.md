# Sécurité et accès

Ce document dit qui a accès à quoi dans Nova Services, comment on gère les comptes, et comment on garde les secrets (clés, mots de passe techniques).

Les personnes sont désignées par leur rôle : **niveau 1** (l'administratrice Nova, Sophie Martin, fictive) et **niveau 2** (le développeur, fictif), comme dans [`support.md`](support.md#qui-fait-quoi).

## Qui a accès à quoi

| Où | Qui | Ce que l'accès permet |
|---|---|---|
| **Formulaire de dépôt** (page publique) | Tout le monde, sans compte | Déposer une demande. On ne voit aucune autre demande, pas même la sienne après l'écran de confirmation. |
| **Espace interne**, rôle *Collaborateur* | Les collaborateurs de Nova | Voir, chercher et filtrer les demandes, en saisir une reçue par téléphone ou par email, changer leur statut. |
| **Espace interne**, rôle *Administrateur* | Le niveau 1 et les administrateurs de Nova | Tout ce que fait un collaborateur, plus : supprimer une demande, gérer les comptes, les catégories et les informations générales. |
| **GitHub** (dépôt **public**) | Tout le monde, en lecture | Lire le code et son historique, les journaux d'exécution des tâches, télécharger les sauvegardes (chiffrées, donc illisibles sans le mot de passe). |
| **GitHub**, droit d'écriture | Le niveau 2 | Envoyer sur `main`, donc **publier en production** ; gérer les secrets des tâches ; lancer la sauvegarde et la restauration. |
| **Vercel** (offre *Hobby*) | Le titulaire du compte, seul : le niveau 2 | Voir les déploiements et les journaux (une heure), revenir à la version précédente, changer les variables d'environnement, dont les clés de prod. L'offre *Hobby* n'a pas de membres : le projet appartient à **un seul compte personnel**, jamais partagé. Le confier à quelqu'un d'autre demande de transférer le projet sur son compte Vercel, ou de passer à l'offre *Pro* (non essayé). |
| **Supabase** (projets dev et prod) | Le niveau 2 | Le tableau de bord donne **toutes les données** : demandes, comptes, journal technique ; plus les réglages de connexion et les clés. |
| **Bitwarden** | Le niveau 2 | Les mots de passe techniques : chiffrement des sauvegardes, bases prod et dev. |
| **Poste du niveau 2** | Le niveau 2 | `.env.local` (clés de **dev**) ; `.env.prod.local` (clés de **prod**) seulement le temps d'une installation, puis effacé. |

Le niveau 1 n'a **aucun** accès à GitHub, Vercel, Supabase ou Bitwarden : tout ce qu'il fait passe par l'application.

Règles pour les accès techniques :

- un compte **personnel** par personne, jamais partagé ;
- la **double authentification** activée sur GitHub, Vercel, Supabase et Bitwarden ;
- le moins de personnes possible : aujourd'hui, le niveau 2 seul ;
- Nova nomme un **suppléant** du niveau 2 ([`support.md`](support.md#qui-fait-quoi)) et décide comment il obtient ces accès, Vercel compris (transfert du projet ou offre *Pro*, ci-dessus). Tant que ce n'est pas fait, une absence du niveau 2 laisse la production sans personne pour la réparer.

### Ce que l'application protège elle-même

- Personne ne crée son propre compte : les inscriptions sont fermées ([`deploiement.md`, Installation, étape 2](deploiement.md#2-réglages-de-supabase-auth)), seul un administrateur crée les comptes.
- Les mots de passe font 12 caractères au moins et ne sont gardés que **hachés** : personne, pas même le niveau 2, ne peut les relire. Un mot de passe temporaire doit être changé à la première connexion.
- Après 5 échecs d'affilée en moins de 15 minutes, la connexion est bloquée un moment pour cet email.
- La session se ferme après 8 heures sans activité. Un compte désactivé ne peut plus se connecter, et sa session ne se renouvelle plus.
- Les droits sont vérifiés par le serveur et par la base, pas seulement par l'affichage : un collaborateur qui tape l'adresse d'une page d'administration voit « Accès refusé ».
- Le site n'est servi qu'en HTTPS.

## Gestion des comptes de l'application

Le niveau 1 gère les comptes dans *Administration › Comptes* ; les gestes sont décrits dans [`support.md`, « Comptes »](support.md#comptes--arrivée-départ-compte-désactivé).

| Moment | Ce qu'il faut faire |
|---|---|
| Arrivée | **Créer un compte**, avec le rôle le plus faible qui suffit (*Collaborateur* par défaut). Le mot de passe temporaire est transmis de vive voix. |
| Changement de poste | **Modifier** le rôle. |
| Départ | **Désactiver** le compte le jour même. Un compte n'est jamais supprimé : le nom reste dans l'historique des demandes. |
| Mot de passe oublié | **Réinitialiser le mot de passe** ; la personne en choisit un nouveau à sa connexion. |
| Dernier administrateur sans accès | Le niveau 2 suit [`support.md`, « Le dernier administrateur n'a plus accès »](support.md#le-dernier-administrateur-na-plus-accès). |

Règles :

- il reste toujours au moins **un** administrateur actif (l'application l'impose) ; gardez-en **deux**, pour qu'un mot de passe perdu ne bloque pas tout ;
- jamais de compte partagé, ni de compte d'essai sur la production ;
- le premier administrateur et l'administrateur de secours sont les seuls comptes créés hors de l'application, par la commande d'installation ([`deploiement.md`, Installation, étape 7](deploiement.md#7-production)).

### Revue des accès

Une fois par mois, avec la [vérification de la sauvegarde](support.md#vérification-mensuelle-de-la-sauvegarde-de-nuit) :

1. le niveau 1 relit la liste *Comptes* : chaque compte **actif** correspond à une personne présente, avec le bon rôle. Les autres sont désactivés ;
2. le niveau 2 relit les accès à GitHub, Vercel, Supabase et Bitwarden : seules les personnes qui en ont besoin les ont ;
3. dans le journal technique, des lignes `compte_cree`, `role_modifie` ou `mot_de_passe_reinitialise` inattendues sont signalées au niveau 1.

## Gestion des secrets

Un secret est une valeur qui donne un accès : clé, mot de passe technique. Le dépôt est **public** : un secret envoyé sur GitHub est lisible par tout le monde, et le reste même effacé ensuite.

### Où sont rangés les secrets

| Secret | Rangé dans | À quoi il sert |
|---|---|---|
| `SUPABASE_SECRET_KEY` | Vercel (*Production* : clé de prod ; *Preview* : clé de dev) ; `.env.local` (dev) | Donne **tous les droits** sur la base. Serveur uniquement. La clé de **dev** compte aussi : après un essai de restauration, dev contient une copie des données de prod. |
| `SECRET_COOKIES` | Vercel (une valeur par environnement) ; `.env.local` | Chiffre et signe les cookies de l'application (écran de confirmation, activité de la session). |
| `SECRET_EMPREINTE_IP` | Vercel ; `.env.local` | Prévu pour l'anti-spam, **non réalisé** : aucun code ne le lit aujourd'hui. |
| `SAUVEGARDE_URL_BASE_PROD` | Secrets GitHub | Adresse de la base prod, **avec son mot de passe**, pour la sauvegarde et la restauration. |
| `SAUVEGARDE_MOT_DE_PASSE` | Secrets GitHub **et** Bitwarden (« Nova – chiffrement des sauvegardes ») | Chiffre les sauvegardes. Sans lui, elles sont illisibles. |
| `RESTAURATION_URL_BASE_DEV` | Secrets GitHub | Adresse de la base dev, avec son mot de passe, pour l'essai de restauration. |
| Mot de passe de la base prod | Bitwarden (le nom de l'entrée n'est pas noté dans le dépôt) | Ligne de commande de Supabase, sauvegarde. L'application ne s'en sert pas. |
| Mot de passe de la base dev | Bitwarden (« Nova – mot de passe base d'essai ») | Essai de restauration. |
| `E2E_EMAIL`, `E2E_MOT_DE_PASSE` | `.env.local` seulement | Compte de test de **dev**. |
| Jeton de la ligne de commande de Supabase | Poste du niveau 2, créé par `npx supabase login` | Donne accès à **tous les projets** du compte Supabase, prod compris. |
| Jetons personnels GitHub et Vercel (s'il en existe) | Poste du niveau 2, ou outils qui les utilisent | Agissent au nom du compte : envoi sur `main`, déploiements. |

`NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` ne sont **pas** des secrets : le préfixe `NEXT_PUBLIC_` les rend visibles dans le navigateur. Aucun secret ne porte ce préfixe.

Règles :

- un secret se copie de l'outil qui le donne (Supabase, Bitwarden) **directement** dans celui qui l'utilise (Vercel, GitHub) : jamais dans un fichier du dépôt, un message, un ticket ou une conversation, avec un assistant d'IA compris ;
- tous les fichiers `.env…` sont ignorés par git, sauf `.env.example`, qui ne contient que des valeurs fictives ;
- `npm run secrets` (gitleaks) est lancé avant **chaque** mise en production ([`deploiement.md`](deploiement.md#pas-à-pas), étape 5) ;
- dans Vercel, les secrets sont marqués *Sensitive* (non réaffichés) ; GitHub ne réaffiche jamais un secret et le remplace par `***` dans ses journaux.

### Changer un secret

À faire au départ d'une personne qui connaissait le secret, et tout de suite en cas de fuite. **Aucun de ces changements n'a été essayé.**

| Secret | Comment le changer |
|---|---|
| `SUPABASE_SECRET_KEY` (prod) | Tableau de bord du projet prod, *Project Settings › API Keys* : créez une nouvelle clé secrète. Collez-la dans Vercel (*Production*), puis **publiez une nouvelle version** ([`deploiement.md`](deploiement.md#publier-une-nouvelle-version)) et vérifiez la production (connexion, liste des demandes). Seulement ensuite, **supprimez l'ancienne clé** dans Supabase : c'est ce qui l'empêche de servir. Attention : tous les déploiements d'avant le changement gardent l'ancienne clé et ne marchent plus. **Ne revenez jamais en arrière au-delà de cette version** ; si un retour arrière est nécessaire, corrigez plutôt en avant. |
| `SUPABASE_SECRET_KEY` (dev, *Preview*) | Même chose sur le projet dev : nouvelle clé dans Vercel (*Preview*) et dans `.env.local`, puis suppression de l'ancienne. |
| `SECRET_COOKIES` | Générez une nouvelle valeur (commande de `.env.example`), collez-la dans Vercel, puis *Redeploy*. Les personnes connectées devront sans doute se reconnecter. |
| Mot de passe de la base prod | *Project Settings › Database › Reset database password* (lettres et chiffres seulement), rangez-le dans Bitwarden, puis mettez à jour `SAUVEGARDE_URL_BASE_PROD` ([`deploiement.md`, « Sauvegarde de nuit », étapes 2 et 3](deploiement.md#2-adresse-de-la-base-prod)). Lancez ensuite la sauvegarde à la main : coche verte attendue. L'application n'est pas touchée. |
| Mot de passe de la base dev | Même chose sur le projet dev, avec `RESTAURATION_URL_BASE_DEV` ([`maintenance.md`](maintenance.md#2-ladresse-de-la-base-dev-une-seule-fois)). |
| `SAUVEGARDE_MOT_DE_PASSE` | Nouveau mot de passe de 40 caractères dans Bitwarden, puis dans le secret GitHub. **Gardez l'ancien 7 jours** dans Bitwarden : les sauvegardes déjà faites ne s'ouvrent qu'avec lui. La tâche de restauration lit seulement le secret GitHub : pour restaurer une sauvegarde faite **avant** le changement, remettez l'ancien mot de passe dans le secret le temps de la restauration, puis remettez le nouveau. |
| Jeton de la ligne de commande de Supabase | Page *Access Tokens* du compte Supabase : révoquez le jeton du poste, puis refaites `npx supabase login`. |
| Jetons personnels GitHub ou Vercel | Réglages du compte (GitHub : *Settings › Developer settings* ; Vercel : *Account Settings › Tokens*) : révoquez le jeton, créez-en un autre si un outil en a besoin. |

Pendant un retour arrière, la version remise en ligne garde les variables de sa construction : une clé changée depuis n'y est pas ([`maintenance.md`](maintenance.md#4-pendant-le-retour-arrière)).

### Un secret a fuité

Un secret a fuité dès qu'il a pu être vu par quelqu'un qui ne devait pas le voir : envoyé sur GitHub, collé dans un message, affiché dans un journal public.

**Poste du niveau 2 perdu ou volé** : traitez comme une fuite de tout ce qu'il contenait. Révoquez le jeton de la ligne de commande de Supabase et les jetons personnels GitHub et Vercel, changez la clé secrète de dev (`.env.local`), et celle de prod si `.env.prod.local` était présent. Changez aussi les mots de passe des comptes GitHub, Vercel, Supabase et Bitwarden si leurs sessions étaient ouvertes sur le poste.

1. **Changez-le tout de suite**, comme ci-dessus. Effacer le secret du dépôt ne suffit pas : le dépôt est public, il a pu être copié. Seul un secret changé ne sert plus.
2. **S'il n'a pas encore été envoyé** (gitleaks l'a trouvé à l'étape 5 de la publication) : retirez-le du fichier et du commit avant tout envoi, puis changez-le quand même s'il a pu être vu ailleurs.
3. **Regardez ce qui a pu être fait avec**, dans le journal technique de prod : comptes créés, rôles changés, demandes supprimées, connexions inhabituelles ([`maintenance.md`, « Les événements »](maintenance.md#les-événements)).
4. **Si des données personnelles ont pu être lues** (clé secrète de prod, mot de passe d'une base, mot de passe de chiffrement des sauvegardes) : c'est une violation de données. Prévenez tout de suite le responsable de Nova ([`donnees-personnelles.md`](donnees-personnelles.md#violation-de-données)).
5. **Notez** dans le registre RGPD et incidents de Nova ([`support.md`](support.md#qui-fait-quoi)) la date, le secret en cause (son nom, jamais sa valeur) et ce qui a été fait.
