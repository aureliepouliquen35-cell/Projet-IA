# Déploiement de Nova Services

Ce document dit d'abord comment [publier une nouvelle version](#publier-une-nouvelle-version) de Nova Services : c'est la partie à suivre à chaque mise en production. Il décrit ensuite la mise en place, faite une seule fois : l'[installation](#installation) sur un projet Supabase, la [mise en ligne](#mise-en-ligne) sur Vercel et la [sauvegarde de nuit](#sauvegarde-de-nuit) de la base prod.

Le reste de l'exploitation (restauration, retour arrière, mises à jour, journal technique) est dans [`maintenance.md`](maintenance.md). Le sommaire de la documentation est dans [`README.md`](README.md).

Deux projets Supabase existent : **dev** (poste local, essais) et **prod** (production Vercel). Faites toujours chaque étape sur **dev** d'abord, vérifiez-la, puis seulement sur **prod**.

## Publier une nouvelle version

Il n'y a pas de bouton « Publier » : **chaque envoi de la branche `main` sur GitHub met en ligne une nouvelle version**. Vercel la construit, puis la publie seul, en quelques minutes. Ce pas à pas dit quoi faire avant cet envoi, puis après.

**Les commits de la version restent sur votre poste jusqu'à l'étape 7.** Le code et les migrations de la version sont enregistrés (`git commit`) sur votre poste, sur `main`, mais **pas envoyés**. Un `git push` fait plus tôt, même d'un seul commit, met ce commit en production tout de suite, sans les vérifications ni les migrations des étapes 4 à 6.

Ce pas à pas est écrit pour **la personne qui publie** : en général, le développeur du projet (niveau 2). « **Demandez de l'aide** » veut dire : au développeur du projet (niveau 2) ; si c'est vous, au **suppléant** du niveau 2 nommé par Nova ([`support.md`](support.md#qui-fait-quoi)).

Il suppose que la mise en place est faite (installation, mise en ligne, sauvegarde de nuit : parties suivantes de ce document). Il n'a pas encore été suivi, tel quel, par une personne qui n'a pas développé le projet (non essayé).

### Ce qu'il faut avant la première fois

**Les accès** ([`securite-acces.md`](securite-acces.md#qui-a-accès-à-quoi)) :

- **GitHub** : un compte avec le droit d'écrire dans le dépôt ;
- **Vercel** : le projet Nova Services est sur l'offre *Hobby*, qui n'a **pas de membres** : il appartient à **un seul compte personnel**, jamais partagé. La personne qui publie est celle qui détient ce compte. Pour confier la publication à quelqu'un d'autre, il faut transférer le projet sur son propre compte Vercel, ou passer à l'offre *Pro*, qui accepte plusieurs membres (non essayé) ;
- **Supabase** : l'accès aux projets **dev** et **prod** ;
- **Bitwarden** : le mot de passe de la base prod, si la ligne de commande le demande (étape 6).

**Le poste**, une seule fois :

1. Installez **Git** et **Node.js 24** (la version utilisée par Vercel, écrite dans `package.json`).
2. Récupérez le dépôt et ses dépendances :

   ```bash
   git clone <adresse du dépôt GitHub>
   cd <dossier du dépôt>
   npm install
   ```

3. Installez **gitleaks**, l'outil qui cherche les secrets avant chaque envoi. Sous Windows : `winget install Gitleaks.Gitleaks`, puis ouvrez un nouveau terminal.
4. Installez le navigateur du test automatique : `npx playwright install chromium`.
5. Créez `.env.local` : copie de `.env.example`, remplie avec les valeurs du projet **dev**. Les commentaires de `.env.example` disent où trouver chaque valeur. Ajoutez-y `E2E_EMAIL` et `E2E_MOT_DE_PASSE`, les identifiants du collaborateur de test de dev ([Mise en ligne, étape 1](#1-tout-vérifier-sur-dev)). Ce fichier n'est jamais envoyé sur GitHub.
6. Reliez la ligne de commande de Supabase au projet **dev** :

   ```bash
   npx supabase login
   npx supabase link --project-ref <identifiant dev>
   ```

   L'identifiant est dans l'adresse du tableau de bord du projet : `https://supabase.com/dashboard/project/<identifiant>`.

### Pas à pas

Toutes les commandes se tapent dans un terminal ouvert dans le dossier du dépôt. Dans les exemples, la nouvelle version est `0.4.0` : remplacez-la par la vôtre.

1. **Partez de `main` à jour.**

   ```bash
   git switch main
   git pull
   git status
   git log --oneline origin/main..HEAD
   ```

   `git status` doit répondre `nothing to commit, working tree clean`. Sinon, des fichiers ont été changés sur ce poste et pas encore enregistrés : ne publiez pas avant de savoir s'ils doivent partir avec la version.

   La dernière commande liste les commits enregistrés sur ce poste et **pas encore envoyés** : ce sont eux que la version va publier. Vérifiez que ce sont bien ceux attendus. Si la liste est vide, il n'y a rien à publier.
2. **Choisissez le numéro.** Il doit être **plus grand que tous les numéros déjà mis en ligne** : ceux des tags, et aussi celui d'une version annulée par un retour arrière sans avoir été taguée. Les deux commandes suivantes les donnent :

   ```bash
   git tag --sort=-v:refname
   git log origin/main -p --format= -- package.json | grep '^+ *"version"'
   ```

   La première liste les tags, le plus grand en premier (par exemple `v0.3.0`). La seconde liste chaque numéro déjà envoyé sur `main`, donc déjà mis en ligne (par exemple `"version": "0.3.0"`). Prenez le plus grand des deux listes, puis :
   - correction seule : le dernier chiffre augmente (`0.3.0` → `0.3.1`) ;
   - nouvelle fonction : le chiffre du milieu augmente et le dernier revient à 0 (`0.3.1` → `0.4.0`).

   Un numéro ne se réutilise jamais, sauf celui d'une construction qui n'a jamais été en ligne (*Error* sur Vercel, voir [Si quelque chose ne va pas](#si-quelque-chose-ne-va-pas)).
3. **Écrivez le numéro dans le code.**

   ```bash
   npm version 0.4.0 --no-git-tag-version
   git diff
   ```

   La commande change seulement la ligne `"version"` de `package.json` et de `package-lock.json` (sans le `v`). C'est ce numéro que le menu de l'espace interne affichera. `git diff` ne doit montrer que ces changements de numéro.
4. **Cherchez les migrations nouvelles, et appliquez-les sur dev.** Ce qui est sur `origin/main` est déjà en ligne, avec ses migrations. Les migrations de la version sont donc :

   ```bash
   git diff --name-status origin/main HEAD -- supabase/migrations
   ```

   - Rien d'affiché : la version ne change pas la base, passez à l'étape 5.
   - Une ligne qui commence par `M`, `D` ou `R` (fichier de migration modifié, supprimé ou renommé) : **arrêtez-vous** et demandez de l'aide. Une migration déjà appliquée ne change jamais.
   - Des lignes `A` seulement : ce sont des migrations nouvelles. Sur **dev** (la ligne de commande est reliée à dev), lancez `npx supabase migration list --remote`. Elles doivent figurer dans les colonnes *Local* et *Remote*. Sinon : `npx supabase db push --remote`, puis relancez `migration list`.

   Une migration nouvelle reste toujours compatible avec la version en ligne ([règle des migrations](maintenance.md#7-la-version-annulée-a-modifié-la-base)). Une migration qui retire ou renomme une table, une colonne ou une fonction n'est pas à publier ainsi : demandez de l'aide.
5. **Vérifiez tout sur dev.** Lancez, dans l'ordre, les commandes de la [Mise en ligne, étape 1](#1-tout-vérifier-sur-dev) : `npm run lint`, `npx tsc --noEmit`, `npm run test`, `npm run build`, `npm run test:e2e`, `npm run secrets`. Chacune doit se terminer sans erreur. Si l'une échoue, arrêtez-vous : rien n'est encore publié (voir [Si quelque chose ne va pas](#si-quelque-chose-ne-va-pas)).
6. **Appliquez les migrations nouvelles sur prod, avant l'envoi.** Seulement s'il y a des lignes `A` à l'étape 4 :
   1. Appliquez-les :

      ```bash
      npx supabase link --project-ref <identifiant prod>
      npx supabase db push --remote
      npx supabase migration list --remote
      ```

      Avant de confirmer, vérifiez que l'identifiant affiché (`Target: project … (<identifiant>)`) est bien celui de **prod**. Si un mot de passe est demandé, c'est celui de la base prod (Bitwarden). La dernière commande doit montrer toutes les migrations dans *Local* et *Remote*.
   2. **Reliez de nouveau la ligne de commande à dev** : `npx supabase link --project-ref <identifiant dev>`.
   3. **Vérifiez que la version en ligne marche toujours** avec la base modifiée : sur l'adresse de production, la liste des demandes s'affiche, et une demande s'ouvre avec son historique. Sinon, n'envoyez rien et demandez de l'aide tout de suite ([`maintenance.md`, « La version annulée a modifié la base », cas 2](maintenance.md#7-la-version-annulée-a-modifié-la-base)).
7. **Enregistrez et envoyez.**

   ```bash
   git add package.json package-lock.json
   git commit -m "chore: passe en 0.4.0"
   git log --oneline origin/main..HEAD
   git push origin main
   git log -1 --format=%h
   ```

   `git log --oneline origin/main..HEAD` doit lister les commits de l'étape 1, plus celui du numéro : l'envoi les publie **tous ensemble**. La dernière commande affiche les 7 premiers caractères du commit envoyé : notez-les. **L'envoi lance la mise en production.**
8. **Suivez la construction sur Vercel.** Sur [vercel.com](https://vercel.com), projet Nova Services, onglet *Deployments* : une nouvelle ligne porte le commit noté à l'étape 7. Elle passe de *Building* à **Ready** en quelques minutes, et devient le déploiement de production en ligne (*Current*). Les intitulés de Vercel peuvent légèrement varier.
9. **Vérifiez en production.** Ouvrez l'adresse de production (*Settings › Domains* du projet Vercel) dans un **nouvel onglet** et connectez-vous à l'espace interne :
   1. en bas du menu, à gauche : « Version v0.4.0 » ;
   2. le formulaire de dépôt s'ouvre (sans déposer de demande : pas de demande d'essai en production) ;
   3. la liste des demandes s'affiche, et une demande récente s'ouvre avec son historique.

   Si l'un de ces points ne va pas, revenez à la version précédente ([`maintenance.md`, « Revenir à la version précédente »](maintenance.md#revenir-à-la-version-précédente)), et ne posez pas le tag.
10. **Posez le tag**, seulement si l'étape 9 est bonne :

    ```bash
    git tag -a v0.4.0 -m "v0.4.0 : <ce que la version change, en quelques mots>"
    git push origin v0.4.0
    ```

    Le tag, la `version` de `package.json` et la ligne du menu portent toujours le même numéro (`v0.4.0`, `0.4.0`, « Version v0.4.0 »). Le tag sert à retrouver le code exact d'une version, par exemple pour [revenir plus loin que la version précédente](maintenance.md#6-revenir-plus-loin-que-la-version-précédente).
11. **Surveillez l'heure qui suit, puis prévenez.**
    1. Pendant l'heure qui suit l'envoi, regardez deux ou trois fois le journal technique de prod ([`maintenance.md`, « Consulter le journal technique »](maintenance.md#consulter-le-journal-technique)) : filtre `evenement` = `erreur_inattendue`, lignes plus récentes que l'heure de l'envoi (le journal est en UTC : retirez 1 h en hiver, 2 h en été). De nouvelles lignes après l'envoi : voyez si la version en est la cause, et revenez si besoin à la version précédente. Les journaux de Vercel ne gardent qu'une heure : c'est le moment d'y regarder.
    2. Prévenez le niveau 1 ([`support.md`](support.md#qui-fait-quoi)) : le nouveau numéro (« Version v0.4.0 ») et ce que la version change, en quelques mots.

### Si quelque chose ne va pas

| Situation | Ce qu'il faut faire |
|---|---|
| `git pull` ou `git push` refuse, avec `rejected` ou `fetch first` | Quelqu'un a envoyé sur `main` entre-temps. Faites `git pull`, puis refaites les étapes 2 à 6 avant de renvoyer : les commits reçus sont déjà en ligne et peuvent avoir changé le numéro, ou apporter des migrations à vérifier. Si git signale un conflit sur `package.json` ou `package-lock.json`, arrêtez-vous et demandez de l'aide. |
| Une commande de l'étape 5 échoue | Rien n'est publié. Ne passez pas outre. Les messages de `npm run test:e2e` sont expliqués dans la [Mise en ligne, étape 1](#1-tout-vérifier-sur-dev). Sinon, demandez de l'aide, avec le message. |
| `npm run secrets` signale un secret | **N'envoyez rien.** Voir [`securite-acces.md`, « Un secret a fuité »](securite-acces.md#un-secret-a-fuité). |
| `npx supabase db push --remote` échoue sur prod | N'envoyez pas `main`. Reliez la ligne de commande à dev, faites la vérification de l'étape 6, point 3, puis demandez de l'aide avec le message. Ne corrigez jamais la base de prod à la main. |
| La construction passe à *Error* sur Vercel | La production garde la version précédente : Vercel ne met en ligne qu'une construction réussie. La fin du journal de construction (cliquez sur la ligne) dit pourquoi. Une variable manquante se corrige dans *Settings › Environment Variables* ([Mise en ligne, étape 4](#4-variables-denvironnement)), puis *Redeploy*. Sinon, corrigez, refaites l'étape 5 et renvoyez. Cette version n'a jamais été en ligne : c'est le seul cas où son numéro peut être gardé. |
| La construction est *Ready* mais n'est pas en ligne (pas *Current*) | Un retour arrière est en cours : Vercel ne publie plus les envois. Mettez la version en ligne par *Promote* ([`maintenance.md`, « Revenir à la version récente »](maintenance.md#5-revenir-à-la-version-récente)). |
| Le menu affiche toujours l'ancien numéro | Rechargez la page (F5). Si le numéro ne change pas, vérifiez dans *Deployments* que le nouveau déploiement est bien *Current* (ligne précédente). |
| La nouvelle version a un défaut | Revenez à la version précédente ([`maintenance.md`](maintenance.md#revenir-à-la-version-précédente)). Elle a été en ligne : la version corrigée prendra un numéro plus grand, même sans tag posé. |

## Installation

L'installation se fait une seule fois par projet Supabase. Elle crée la structure de la base, ferme les inscriptions, crée le **premier administrateur** et enregistre les **vraies coordonnées** de Nova. Ensuite, elle ne sert plus : les comptes suivants et les coordonnées se gèrent depuis l'application (écrans *Comptes* et *Informations générales*).

### 1. Ce qu'il faut avant de commencer

- Le dépôt sur votre poste, avec ses dépendances : `npm install`.
- Le projet Supabase lié à la ligne de commande : `npx supabase link --project-ref <identifiant du projet>` (l'identifiant est dans l'adresse du tableau de bord, `https://supabase.com/dashboard/project/<identifiant>`).
- Un fichier de clés, jamais envoyé sur GitHub (tous les fichiers `.env…` sont ignorés par git, sauf `.env.example`) :
  - **dev** : `.env.local`, copie de `.env.example` remplie avec les valeurs du projet dev ;
  - **prod** : `.env.prod.local`, avec seulement `NEXT_PUBLIC_SUPABASE_URL` et `SUPABASE_SECRET_KEY` du projet prod. Next.js ne lit jamais ce fichier. **Effacez-le dès la fin de l'installation** (étape 7).

Les commandes d'installation ne montrent jamais les clés. Avant d'agir, elles affichent l'adresse du projet visé et attendent que vous tapiez `oui` : vérifiez bien que c'est le bon projet.

### 2. Réglages de Supabase Auth

Dans le tableau de bord Supabase du projet (les intitulés peuvent légèrement varier) :

1. **Fermer les inscriptions** : *Authentication › Sign In / Providers*, section *User Signups* : désactivez **Allow new users to sign up**, puis *Save*. Personne ne peut plus créer de compte seul (RM-8) ; les comptes existants se connectent toujours.
2. **Garder la connexion par email** : sur la même page, le fournisseur **Email** reste activé (c'est lui qui permet de se connecter avec un email et un mot de passe).
3. **Longueur minimale du mot de passe** : dans les réglages du fournisseur **Email**, mettez **Minimum password length** à `12`, puis *Save*.

Les mêmes valeurs sont écrites dans `supabase/config.toml` (`enable_signup = false`, `minimum_password_length = 12`), pour en garder la trace. Ce fichier ne règle **pas** le projet en ligne : on ne lance pas `supabase config push`, le réglage se fait à la main ci-dessus.

### 3. Structure de la base

```bash
npx supabase db push --remote
npx supabase migration list --remote
```

`--remote` vise le projet lié (sans lui, la ligne de commande cherche une base locale). Elle le présente comme « production » : c'est le nom que Supabase donne à la branche principale de **tout** projet, pas le signe que vous visez le projet prod de Nova. Vérifiez l'identifiant affiché (`Target: project … (<identifiant>)`).

La seconde commande doit montrer toutes les migrations de `supabase/migrations` dans les deux colonnes *Local* et *Remote* (cinq au moment de la story 1.5, la dernière étant `20261120090000`, « comptes »).

### 4. Premier administrateur

Sur **dev** :

```bash
npm run compte:creer -- --nom "Prénom Nom" --email prenom.nom@exemple.fr --role administrateur
```

1. Vérifiez l'adresse du projet affichée et le résumé, puis tapez `oui`.
2. La commande affiche le **mot de passe temporaire une seule fois**. Notez-le et transmettez-le vous-même à la personne (de vive voix de préférence). Aucun email n'est envoyé.
3. À sa première connexion, la personne devra choisir son propre mot de passe.

Ce qu'il faut vérifier dans le tableau de bord :

- *Authentication › Users* : le compte existe, son email est confirmé.
- *Table Editor › profils* : une ligne avec le même identifiant, `role` = `administrateur`, `actif` = `true`, `doit_changer_mdp` = `true`.
- *Table Editor › mdp_temporaires* : une ligne pour ce compte, dont l'empreinte commence par `$2` (jamais le mot de passe en clair).
- *Table Editor › journal_technique* : un événement `compte_cree`, sans aucun mot de passe.

Messages possibles :

| Message | Ce qu'il faut faire |
|---|---|
| « Un compte existe déjà avec cet email. » | Rien n'a été créé. Le compte existe déjà : vérifiez-le dans *Authentication › Users*. S'il y est mais n'a **aucune ligne** dans *Table Editor › profils* (commande interrompue, par Ctrl+C ou une coupure réseau, entre les deux étapes), supprimez-le dans *Authentication › Users*, puis relancez la commande. |
| Une erreur sur `--nom`, `--email` ou `--role` | Rien n'a été créé. Corrigez l'option et relancez. |
| « …manquante ou invalide : complétez le fichier d'environnement… » | Complétez le fichier de clés sur le modèle de `.env.example`. |
| « …n'a pas pu être confirmée, et sa suppression dans Supabase Auth a échoué (identifiant : …) » | Ouvrez *Table Editor › profils* et cherchez cet identifiant. Si une ligne existe, le compte a bien été créé : il ne faut pas le supprimer, mais son mot de passe temporaire (jamais affiché) devra être réinitialisé. Sinon, le compte Auth est resté seul : supprimez-le dans *Authentication › Users*, puis relancez la commande. Donnez le code affiché au support s'il se reproduit. |

### 5. Coordonnées de Nova

Elles s'affichent aux demandeurs : téléphone et email de contact sur l'écran de confirmation et en cas de panne, contact pour les données personnelles dans la mention du formulaire. La migration a mis des valeurs d'exemple (`…@nova-services.example`) : remplacez-les.

```bash
npm run parametres:installer -- --telephone "01 23 45 67 89" --email-contact contact@exemple.fr --contact-donnees donnees@exemple.fr
```

- `--telephone` est facultatif : sans lui, aucun téléphone n'est affiché (c'est l'email de contact qui le remplace).
- Sur **dev**, utilisez des valeurs d'essai (différentes des valeurs d'exemple, pour voir le changement). Sur **prod**, les vraies coordonnées de Nova.
- Vérifiez l'adresse du projet et le résumé, puis tapez `oui`.

Ce qu'il faut vérifier :

- *Table Editor › parametres* : une seule ligne, avec les nouvelles valeurs.
- *Table Editor › journal_technique* : un événement `parametres_modifies`.
- Dans l'application : la mention du formulaire montre le nouveau contact ; après un dépôt, l'écran de confirmation montre le nouveau téléphone (ou email). Aucune mise en production n'est nécessaire.

### 6. Collaborateur de test (dev seulement)

Pour essayer l'espace interne avec un compte sans droits d'administration, sur **dev** uniquement :

```bash
npm run compte:creer -- --nom "Collaborateur Essai" --email collaborateur.essai@exemple.fr --role collaborateur
```

Ne créez **jamais** de compte de test sur **prod**.

### 7. Production

À faire lors de la mise en ligne (partie [Mise en ligne](#mise-en-ligne), étape 2), après avoir tout vérifié sur dev :

1. Réglages Auth du projet **prod** : étape 2.
2. Migrations : liez la ligne de commande au projet prod (`npx supabase link --project-ref <identifiant prod>`), lancez `npx supabase db push --remote`, vérifiez avec `npx supabase migration list --remote`, puis reliez-la à dev (`npx supabase link --project-ref <identifiant dev>`).
3. Créez `.env.prod.local` (étape 1), puis lancez les commandes en indiquant ce fichier :

   ```bash
   node scripts/lancer.mjs .env.prod.local scripts/installation/creer-compte.ts --nom "Prénom Nom" --email prenom.nom@exemple.fr --role administrateur
   node scripts/lancer.mjs .env.prod.local scripts/installation/installer-parametres.ts --telephone "…" --email-contact … --contact-donnees …
   ```

   Vérifiez que l'adresse affichée est bien celle du projet **prod**.
4. Faites les vérifications des étapes 4 et 5 sur le tableau de bord du projet prod.
5. **Effacez `.env.prod.local`.** La clé secrète de prod donne tous les droits sur la base : elle ne doit pas rester sur le poste.

### 8. Vérifications finales

- Ouvrez `/inscription` (ou toute autre adresse d'inscription) : la page « Cette page n'existe pas ou a été supprimée. » s'affiche. Il n'existe aucune page d'inscription.
- *Authentication › Sign In / Providers* : les inscriptions sont fermées, la longueur minimale est 12.
- Le premier administrateur est dans *Authentication › Users* et dans `profils`, avec le rôle *administrateur*.
- Après un dépôt, l'écran de confirmation montre les coordonnées saisies à l'étape 5, et non les valeurs d'exemple.

## Mise en ligne

La mise en ligne publie l'application sur Vercel, reliée au projet Supabase **prod**, à une adresse `https://<nom du projet>.vercel.app`. Elle se fait une fois ; ensuite, chaque envoi de `main` sur GitHub publie une nouvelle version. Les actions sur Vercel, Supabase et GitHub (envoi, tag) se font à la main, en suivant les étapes ci-dessous dans l'ordre.

Règles à garder en tête (AD-15, AD-17) :

- la **production** Vercel (branche `main`) utilise **uniquement** le projet Supabase **prod** ; le poste et les aperçus Vercel utilisent **dev** ;
- une clé se copie du tableau de bord Supabase directement dans le champ de Vercel : jamais dans un fichier du dépôt, un message, un ticket ou une conversation ;
- aucun compte de test sur **prod**, et le test automatique ne vise jamais la production.

### 1. Tout vérifier sur dev

Sur le poste, relié à **dev** (`.env.local`) :

```bash
npm run lint
npx tsc --noEmit
npm run test
npm run build
npm run test:e2e
npm run secrets
```

Chaque commande doit se terminer sans erreur.

`npm run test:e2e` rejoue le parcours principal (SM-1) dans un vrai navigateur : dépôt, référence, connexion, recherche de la référence, *En cours*, *Traitée*, puis les trois lignes de l'historique dans l'ordre. Il lance `npm run dev` si l'application ne tourne pas déjà. Il lui faut :

- une première fois sur le poste : `npx playwright install chromium` (le navigateur du test) ;
- dans `.env.local`, les identifiants d'un **collaborateur de test du projet dev**, qui a déjà choisi son mot de passe.

Pour préparer ce compte, une seule fois, sur **dev** :

1. Créez-le avec `npm run compte:creer` (partie Installation, [étape 6 « Collaborateur de test »](#6-collaborateur-de-test-dev-seulement)).
2. Notez le mot de passe temporaire, affiché une seule fois.
3. Connectez-vous une fois avec ce compte sur `/connexion` (application locale, reliée à dev), avec le mot de passe temporaire.
4. Choisissez le nouveau mot de passe demandé.
5. Ajoutez dans `.env.local` l'email du compte et ce **nouveau** mot de passe (pas le temporaire) :

   ```
   E2E_EMAIL=<email du compte de test>
   E2E_MOT_DE_PASSE=<son nouveau mot de passe>
   ```

Messages possibles :

| Message | Ce qu'il faut faire |
|---|---|
| « Identifiants du compte de test manquants… » | Ajoutez la ou les lignes indiquées dans `.env.local`. Rien n'a été lancé. |
| « E2E_ADRESSE vaut … : le test ne tourne que sur dev… » | Le test refuse toute adresse autre que `http://localhost:<port>` ou `http://127.0.0.1:<port>`. Retirez `E2E_ADRESSE` ou mettez une adresse locale de cette forme. |
| « Le compte de test a encore un mot de passe temporaire… » | Connectez-vous une fois à la main sur dev avec ce compte, choisissez son mot de passe, puis reportez-le dans `E2E_MOT_DE_PASSE`. |
| « Connexion refusée… » | Vérifiez `E2E_EMAIL` et `E2E_MOT_DE_PASSE`. Après 5 échecs, la connexion est bloquée un moment : attendez avant de relancer. |

Chaque passage laisse sur dev une demande dont l'objet commence par « Essai automatique SM-1 », passée *Traitée*. C'est voulu : elle sert à la vérification de l'étape 7 ci-dessous (« Données séparées »).

En cas d'échec, Playwright garde une trace dans `test-results/` et un rapport dans `playwright-report/` (à ouvrir avec `npx playwright show-report`). Ces dossiers sont ignorés par git, mais la trace contient ce qui a été tapé, **mot de passe du compte de test compris** : ne les partagez pas, et effacez-les quand vous avez trouvé la cause.

`npm run secrets` (gitleaks) vérifie qu'aucun secret n'est entré dans l'historique git. Il est obligatoire avant toute mise en production : le dépôt est public.

### 2. Projet Supabase prod

1. Sur [supabase.com](https://supabase.com/dashboard), *New project*, dans la même organisation que dev, offre *Free*.
2. Nom : par exemple `nova-prod`. Région : une région d'**Europe**, pour que les données restent en Europe. Le projet `nova-prod` a été créé en **Europe de l'Ouest (Irlande)** (`eu-west-1`) ; le projet dev est à **Paris** (`eu-west-3`).
3. Le mot de passe de la base est généré par Supabase : rangez-le dans votre gestionnaire de mots de passe, nulle part ailleurs. Il ne sert pas à l'application.
4. Suivez ensuite les étapes 1 à 5 de la partie [Production](#7-production) de l'installation : réglages Auth, migrations par la ligne de commande (jamais à la main), premier administrateur de prod, coordonnées de Nova, puis effacement de `.env.prod.local`. Faites les vérifications indiquées à chaque étape, sur le tableau de bord du projet **prod**.

### 3. Projet Vercel

1. Sur [vercel.com](https://vercel.com), offre *Hobby*, connectez votre compte GitHub.
2. *Add New… › Project*, puis importez le dépôt GitHub de Nova Services.
3. **Nom du projet** : il donne l'adresse publique, `https://<nom>.vercel.app`. Choisissez-le dès maintenant (par exemple `nova-services`) : le changer plus tard change l'adresse.
4. *Framework Preset* : Next.js (détecté seul). Ne changez ni le dossier racine (`./`), ni les commandes de construction.
5. **Ne cliquez pas encore sur *Deploy*** : saisissez d'abord les variables (étape 4). Si un premier déploiement est parti trop tôt, il échouera : ce n'est pas grave, relancez-le après l'étape 4 (*Redeploy*).
6. Une fois le projet créé : dans *Settings › Environments › Production* (les intitulés peuvent légèrement varier), vérifiez que la branche de production est **`main`**.

### 4. Variables d'environnement

Dans *Settings › Environment Variables* du projet Vercel, créez chaque variable **pour un seul environnement à la fois** (case *Production* seule, puis case *Preview* seule), avec la valeur indiquée :

| Variable | *Production* | *Preview* |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL du projet **prod** | Project URL du projet **dev** |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key du projet **prod** | Publishable key du projet **dev** |
| `SUPABASE_SECRET_KEY` | Secret key du projet **prod** | Secret key du projet **dev** |
| `SECRET_EMPREINTE_IP` | Nouvelle valeur, propre à prod | Valeur utilisée sur dev |
| `SECRET_COOKIES` | Nouvelle valeur, propre à prod (32 caractères au moins), différente de la précédente | Valeur utilisée sur dev |

- Où trouver chaque valeur : commentaires de `.env.example`. Les deux secrets de prod se génèrent avec la commande indiquée dans `.env.example`, une fois chacun ; copiez le résultat directement dans Vercel, sans le garder ailleurs.
- Cochez *Sensitive* pour `SUPABASE_SECRET_KEY`, `SECRET_EMPREINTE_IP` et `SECRET_COOKIES` : Vercel ne les réaffichera plus.
- Ne cochez pas *Development* : le poste lit `.env.local`.
- Ne déclarez **jamais** dans Vercel les réglages réservés au poste : `DUREE_INACTIVITE_MINUTES`, `ESSAI_LISTE_DEMANDES`, `E2E_EMAIL`, `E2E_MOT_DE_PASSE`, `E2E_ADRESSE`.
- Les aperçus (*Preview*, toute branche autre que `main`) visent dev. Ils ne servent pas pour l'instant (commits directement sur `main`), mais ainsi une branche ne touche jamais la production.

**Toute modification d'une variable dans Vercel demande un redéploiement.** Une variable n'est lue qu'au déploiement, et les variables `NEXT_PUBLIC_…` sont même écrites dans le code envoyé au navigateur au moment de la construction : elles restent figées dans le déploiement en ligne. Après un changement : *Deployments*, menu « … » du dernier déploiement de production, *Redeploy*.

### 5. Région et version de Node.js

Ces deux réglages sont dans le dépôt ; Vercel les lit à chaque déploiement :

- `vercel.json` : `"regions": ["cdg1"]`, les fonctions de l'application tournent à **Paris** (A-H2). À vérifier dans *Settings › Functions* : *Function Region* = Paris, France (`cdg1`). La base prod est en Irlande (`eu-west-1`, étape 2), pas à Paris : chaque lecture de la base fait donc l'aller-retour Paris–Irlande. Rapprocher les fonctions de la base (Dublin, `dub1`) est un travail reporté.
- `package.json` : `"engines": { "node": "24.x" }`, Vercel construit et exécute l'application avec **Node.js 24** (A-H3). À vérifier dans *Settings › Build and Deployment* : *Node.js Version* = 24.x.

### 6. Premier déploiement

1. Envoyez `main` sur GitHub (`git push origin main`), ou cliquez sur *Deploy* (*Redeploy* si un premier déploiement est déjà parti).
2. Suivez la construction dans *Deployments* : elle doit se terminer par *Ready*. En cas d'échec, le journal de construction dit pourquoi (souvent une variable manquante : corrigez-la à l'étape 4, puis *Redeploy*).
3. Ensuite, chaque envoi de `main` publie automatiquement une nouvelle version.

### 7. Vérifications en production

Sur l'adresse de production (*Settings › Domains* du projet Vercel), avec le premier administrateur de prod :

1. **Adresse en HTTPS** : `https://<nom>.vercel.app` s'ouvre sur le formulaire de dépôt, avec le cadenas du navigateur ; `http://<nom>.vercel.app` renvoie vers `https://`.
2. **Données séparées** : sur dev, la liste des demandes montre la demande « Essai automatique SM-1 … » laissée par le test (étape 1). En production, connectez-vous : elle n'apparaît pas dans la liste, et la recherche « Essai automatique » ne trouve rien. Faites ce point avant le dépôt « Vérification mise en ligne » ci-dessous.
3. **Parcours principal** : `npm run test:e2e` est vert sur dev (étape 1). On ne le lance jamais contre la production.
4. **Version** : en production, le menu de l'espace interne affiche « Version vX.Y.Z », où `X.Y.Z` est la `version` de `package.json` (« Version v0.1.0 » lors de la première mise en ligne).

Faites aussi les vérifications finales de l'installation (partie Installation, [étape 8 « Vérifications finales »](#8-vérifications-finales)) sur l'adresse de production. La dernière demande un vrai dépôt en production :

- déposez-le avec l'objet **« Vérification mise en ligne »** ;
- vérifiez les coordonnées sur l'écran de confirmation ;
- connectez-vous avec le premier administrateur de prod, ouvrez cette demande et passez-la *Traitée* (« Marquer Traitée »).

Ce n'est pas la demande « Essai automatique SM-1 … » du point 2 « Données séparées » : celle-ci n'existe que sur dev et ne doit jamais apparaître en production.

### 8. Tag de version

Seulement quand les tests sont verts sur dev (étape 1) et que les vérifications de l'étape 7 sont bonnes, posez le tag sur le commit de `main` publié :

```bash
git tag -a vX.Y.Z -m "vX.Y.Z : <ce que la version change, en quelques mots>"
git push origin vX.Y.Z
```

`X.Y.Z` est la `version` de `package.json`. Le tag, cette `version` et la version du menu sont toujours identiques (`vX.Y.Z`, `X.Y.Z`, « Version vX.Y.Z »). La première mise en ligne a été taguée `v0.1.0` (« parcours principal en ligne »).

Pour chaque version suivante, suivez [Publier une nouvelle version](#publier-une-nouvelle-version), en tête de ce document : numéro, vérifications sur dev, migrations sur prod **avant** l'envoi, envoi de `main`, vérifications en production, puis tag.

Une migration doit rester compatible avec la version en ligne : si elle ne l'est pas, ajoutez maintenant ce qui est nouveau, et ne retirez l'ancien que dans une version suivante ([règle des migrations](maintenance.md#7-la-version-annulée-a-modifié-la-base)).

Si une mise en production pose problème, voir [Revenir à la version précédente](maintenance.md#revenir-à-la-version-précédente) dans `docs/maintenance.md` (Instant Rollback de Vercel, et ce qu'il faut faire quand la version a modifié la base).

## Sauvegarde de nuit

L'offre gratuite de Supabase ne garantit aucune sauvegarde. Chaque nuit, une tâche GitHub Actions (`.github/workflows/sauvegarde-nuit.yml`) sauvegarde donc la base **prod** (NFR-7 : au plus 24 h de demandes perdues) :

1. elle exporte la base avec la Supabase CLI : rôles, structure et données (comptes de `auth.users` compris, avec leurs mots de passe hachés) ;
2. elle vérifie que la base est bien une base de Nova (table `public.demandes`) : ce contrôle ne distingue pas dev de prod, c'est la vérification du journal de **prod** (étape 5, point 2) qui confirme que c'est bien prod qui est sauvegardée ; elle chiffre l'export avec un mot de passe (AES256), puis vérifie que le fichier se déchiffre ;
3. elle publie **seulement le fichier chiffré**, `sauvegarde-prod-AAAA-MM-JJ-HHMM.tar.gz.gpg` (heure de Paris), comme artefact gardé **7 jours** ;
4. enfin, elle écrit `sauvegarde_reussie` dans `journal_technique`.

Elle part vers 2 h 17 à Paris en hiver, 3 h 17 en été (GitHub peut la lancer avec un peu de retard). Tout échec donne une croix rouge dans l'onglet *Actions*, et rien n'est publié tant que le fichier chiffré n'est pas vérifié.

Une nuit en échec porte la perte possible à près de 48 h, et chaque fichier disparaît au bout de 7 jours, même si aucune sauvegarde plus récente n'a réussi : **en cas de croix rouge, corrigez et relancez la tâche à la main le jour même** (étape 4, point 2). Après 7 nuits d'échec, il ne reste plus aucune sauvegarde.

Le dépôt est **public** : les journaux d'exécution et les artefacts le sont aussi, tout compte GitHub peut les télécharger. C'est pourquoi le fichier est chiffré, et pourquoi les deux secrets ci-dessous ne s'écrivent **nulle part ailleurs** que dans GitHub et votre gestionnaire de mots de passe : jamais dans un fichier du dépôt, un message, un ticket ou une conversation (avec un assistant d'IA compris).

Pour remettre en place les données à partir de ce fichier (essai sur dev ou vrai problème sur prod), voir [Restaurer une sauvegarde](maintenance.md#restaurer-une-sauvegarde) dans `docs/maintenance.md`.

### 1. Mot de passe de chiffrement

1. Dans votre gestionnaire de mots de passe, créez une entrée « Nova – chiffrement des sauvegardes ».
2. Faites-lui générer un mot de passe de **40 caractères** (32 au moins : la tâche refuse un mot de passe plus court).
3. Enregistrez l'entrée. **Sans ce mot de passe, les sauvegardes sont illisibles** : il doit rester dans le gestionnaire, même si le secret GitHub est un jour supprimé.

### 2. Adresse de la base prod

La tâche se connecte à la base par l'adresse *Session pooler* : la connexion directe (`db.<identifiant>.supabase.co`) de l'offre gratuite n'est joignable qu'en IPv6, que GitHub ne sait pas joindre, et le *Transaction pooler* (port `6543`) ne convient pas à l'export.

1. Dans le tableau de bord du projet **prod**, bouton *Connect* (en haut de la page), onglet *Connection String*, méthode **Session pooler** (les intitulés peuvent légèrement varier).
2. L'adresse a la forme `postgresql://postgres.<identifiant prod>:[YOUR-DATABASE-PASSWORD]@aws-….pooler.supabase.com:5432/postgres` (selon la version de Supabase, `[YOUR-PASSWORD]`) : vérifiez qu'elle contient bien l'identifiant du projet **prod** et le port `5432`.
3. Ne la recopiez pas encore : elle se colle directement dans GitHub à l'étape suivante, où vous remplacerez `[YOUR-DATABASE-PASSWORD]`, **crochets compris**, par le **mot de passe de la base prod**, rangé dans votre gestionnaire lors de la mise en ligne ([étape 2](#2-projet-supabase-prod)).

Ce mot de passe ne doit contenir que des lettres, des chiffres et `. _ ~ -` : la tâche refuse tout autre caractère (avec d'autres caractères, l'adresse devrait être encodée, et le mot de passe pourrait apparaître en partie dans les journaux publics). S'il en contient d'autres : *Project Settings › Database › Reset database password*, générez un mot de passe fait seulement de lettres et de chiffres, et remplacez l'ancien dans votre gestionnaire. L'application n'utilise pas ce mot de passe : elle n'est pas touchée.

### 3. Secrets GitHub

Sur GitHub, dans le dépôt : *Settings › Secrets and variables › Actions*, onglet *Secrets*, *New repository secret*. Créez les deux secrets, avec exactement ces noms :

| Nom | Valeur |
|---|---|
| `SAUVEGARDE_URL_BASE_PROD` | L'adresse *Session pooler* de l'étape 2, collée depuis Supabase, où vous remplacez `[YOUR-DATABASE-PASSWORD]`, **crochets compris**, par le mot de passe de la base prod, copié depuis le gestionnaire. Résultat attendu : `postgresql://postgres.<identifiant prod>:MotDePasseDeLaBase@aws-….pooler.supabase.com:5432/postgres`, sans `[`, sans `]` ni espace. |
| `SAUVEGARDE_MOT_DE_PASSE` | Le mot de passe de chiffrement de l'étape 1, copié depuis le gestionnaire. |

GitHub ne réaffiche jamais un secret : pour le corriger, *Update* et collez la nouvelle valeur. Dans les journaux d'exécution, GitHub remplace les secrets par `***` ; la tâche masque aussi le mot de passe de la base contenu dans l'adresse.

### 4. Premier lancement à la main

La tâche n'existe pour GitHub qu'une fois le fichier `.github/workflows/sauvegarde-nuit.yml` envoyé sur `main`.

1. Envoyez `main` sur GitHub (`git push origin main`).
2. Onglet *Actions* du dépôt, tâche **Sauvegarde de nuit** (colonne de gauche), bouton *Run workflow*, branche `main`, puis *Run workflow*.
3. Ouvrez l'exécution qui apparaît et attendez qu'elle se termine (quelques minutes) : elle doit avoir une coche verte. En cas de croix rouge, ouvrez l'étape en échec : le message dit quoi faire (tableau ci-dessous).

Messages possibles :

| Message | Ce qu'il faut faire |
|---|---|
| « Le secret … est vide ou absent… » | Créez ce secret (étape 3), avec exactement ce nom, puis relancez. Rien n'a été exporté. |
| « …n'a pas la forme attendue… » ou « …ne contient pas le mot de passe de la base… » | Recollez l'adresse *Session pooler* (étape 2) et remplacez bien `[YOUR-DATABASE-PASSWORD]`, crochets compris. |
| « …est encore entouré de crochets [ ]… » | Les crochets de `[YOUR-DATABASE-PASSWORD]` sont restés autour du mot de passe : mettez à jour `SAUVEGARDE_URL_BASE_PROD` en gardant seulement le mot de passe, entre `:` et `@` (étape 3). |
| « …n'est pas celle du « Session pooler »… » | Vous avez pris la connexion directe (`db.….supabase.co`) ou le port `6543` : reprenez l'adresse *Session pooler*, port `5432` (étape 2). |
| « …SAUVEGARDE_MOT_DE_PASSE est trop court… » | Générez un mot de passe de 40 caractères (étape 1), rangez-le dans le gestionnaire, puis mettez à jour le secret. |
| « L'export … a échoué. » | Le message au-dessus vient de la Supabase CLI. Souvent : mot de passe de la base faux dans l'adresse (*password authentication failed*), ou projet prod en pause dans Supabase. Corrigez, puis relancez. |
| « Le mot de passe de la base… contient des caractères spéciaux… » | Dans le projet prod, *Project Settings › Database › Reset database password* : générez un mot de passe fait seulement de lettres et de chiffres, rangez-le dans votre gestionnaire, puis mettez à jour `SAUVEGARDE_URL_BASE_PROD` (étapes 2 et 3). |
| « …ce n'est pas la base de Nova… » | L'adresse vise un autre projet (ou un projet sans les migrations) : reprenez l'adresse du projet **prod**. Attention, une adresse du projet **dev** passerait ce contrôle : seule la vérification du journal de prod (étape 5, point 2) le révèle. |
| « Le déchiffrement d'essai a échoué… » | Rien n'a été publié. Relancez ; si cela se reproduit, notez l'heure et le numéro de l'exécution pour le support. |
| « L'écriture de « sauvegarde_reussie » dans le journal technique a échoué… » | Le fichier chiffré est publié (il est dans les artefacts), mais le journal ne le dit pas. Relancez la tâche ; si cela se reproduit, notez l'heure et le numéro de l'exécution pour le support. |

### 5. Vérifications

Le lendemain matin du premier lancement, puis chaque fois que vous voulez vous assurer que tout va bien :

1. **La sauvegarde de la nuit a réussi** : onglet *Actions*, tâche *Sauvegarde de nuit* : la dernière exécution, déclenchée par *schedule* (la nuit) et non à la main, a une coche verte. En l'ouvrant, la partie *Artifacts* montre un seul artefact, `sauvegarde-prod-AAAA-MM-JJ-HHMM`, qui expire 7 jours plus tard ; les journaux de l'exécution ne montrent ni adresse complète, ni mot de passe (seulement `***`).
2. **Le journal a moins de 24 heures** : tableau de bord Supabase du projet **prod**, *Table Editor › journal_technique*, filtre `evenement` = `sauvegarde_reussie`, tri par `date_creation` décroissante : la première ligne a moins de 24 heures. Ses détails ne contiennent que le nom du fichier, le numéro de l'exécution (le même que dans *Actions*) et la taille, jamais une donnée de demandeur.
3. **Le mot de passe de chiffrement est bien rangé** : il est dans votre gestionnaire (étape 1) ; *Settings › Secrets and variables › Actions* liste `SAUVEGARDE_MOT_DE_PASSE` et `SAUVEGARDE_URL_BASE_PROD` (sans afficher leur valeur) ; il n'est dans aucun fichier du dépôt, et `npm run secrets` se termine sans erreur.

### 6. Vérification mensuelle

Une fois par mois, refaites le point 1 de l'étape 5. GitHub **met en pause les tâches planifiées d'un dépôt public après 60 jours sans activité** sur le dépôt : un bandeau l'indique alors dans l'onglet *Actions*, sur la tâche *Sauvegarde de nuit*. Cliquez sur *Enable workflow*, puis relancez-la à la main (étape 4, point 2) pour ne pas attendre la nuit suivante.

GitHub prévient en général par email d'un échec de tâche planifiée (la personne qui a modifié la planification en dernier) ; ne comptez pas seulement sur cet email.

Cette vérification est reprise, avec celle du journal et du mot de passe de chiffrement, dans [`maintenance.md`, « Vérification mensuelle de la sauvegarde de nuit »](maintenance.md#vérification-mensuelle-de-la-sauvegarde-de-nuit).
