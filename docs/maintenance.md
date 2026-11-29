# Maintenance de Nova Services

Ce document décrit l'exploitation de Nova Services une fois en ligne. Il explique comment :

- [restaurer une sauvegarde](#restaurer-une-sauvegarde) de nuit, et la [vérifier chaque mois](#vérification-mensuelle-de-la-sauvegarde-de-nuit) ;
- [revenir à la version précédente](#revenir-à-la-version-précédente) après une mise en production ratée ;
- [consulter le journal technique](#consulter-le-journal-technique), pour retrouver une erreur signalée ;
- [mettre à jour](#mettre-à-jour) les bibliothèques et les outils de l'application.

Publier une nouvelle version et la mise en place (installation, mise en ligne, sauvegarde de nuit) sont décrits dans [`deploiement.md`](deploiement.md). Qui fait quoi quand un problème est signalé : [`support.md`](support.md).

## Restaurer une sauvegarde

Chaque nuit, la tâche *Sauvegarde de nuit* enregistre la base **prod** dans un fichier chiffré, gardé 7 jours comme artefact GitHub ([`deploiement.md`, partie « Sauvegarde de nuit »](deploiement.md#sauvegarde-de-nuit)). La restauration remet le contenu d'un de ces fichiers dans une base Supabase. Elle se lance depuis GitHub, par la tâche **Restaurer une sauvegarde** (`.github/workflows/restauration.yml`) :

- il n'y a rien à installer sur votre poste ;
- le mot de passe de chiffrement reste dans les secrets GitHub ;
- le fichier est déchiffré sur la machine de GitHub, puis effacé : les données en clair ne passent **jamais** par votre poste. Ne téléchargez donc pas l'artefact vous-même : la tâche le fait.

La tâche peut viser deux bases :

- **dev**, par défaut : c'est l'essai, pour vérifier que les sauvegardes se relisent vraiment. On ne fait jamais d'essai sur prod.
- **prod** : seulement en cas de vrai problème. Il faut alors recopier une phrase de confirmation.

### Ce que fait la restauration

1. Elle contrôle les secrets, et pour **dev** que l'adresse vise bien un **autre projet** que prod.
2. Elle vérifie que la base visée répond et qu'elle a les migrations de Nova (tables `demandes` et `evenements`).
3. Elle télécharge la sauvegarde choisie, ou, sur dev seulement, la plus récente qui n'a pas expiré. Seuls comptent les artefacts de la tâche lancée sur `main` dans ce dépôt. Elle la déchiffre, vérifie qu'elle était vraiment chiffrée et que c'est bien une sauvegarde de Nova.
4. Elle **remplace les données** de la base visée en **une seule transaction**. Elle vide les tables de Nova présentes dans la sauvegarde, comptes de connexion (`auth.users`) compris, puis recharge leurs lignes. Elle compte ensuite les demandes et les lignes d'historique : il doit y en avoir autant que dans la sauvegarde.

C'est **tout ou rien** : si une erreur survient ou si les comptes diffèrent, tout est annulé et la base visée reste exactement comme avant. Tant qu'un contrôle des étapes 1 à 3 échoue, rien n'est touché.

Seules les **données** sont restaurées. La structure de la base (tables, droits, fonctions) vient toujours des migrations de `supabase/migrations`, que la base visée doit **déjà** avoir. L'historique des migrations de la base visée n'est pas touché non plus.

Seules les données **de Nova** sont restaurées : celles du schéma `public` (demandes, historique, catégories, coordonnées, journal technique…) et les comptes de connexion (schéma `auth`). La sauvegarde contient aussi les tables internes de Supabase (stockage de fichiers, tâches planifiées…) : Nova ne s'en sert pas, Supabase les protège (la restauration n'a pas le droit de les vider), et la restauration les laisse donc telles quelles dans la base visée.

La tâche ne publie rien et n'écrit aucune ligne dans le journal technique. Ses journaux d'exécution sont **publics**, comme le dépôt : ils ne montrent que les étapes, le nom de la sauvegarde, les nombres de demandes et de lignes d'historique, et la durée. Ils ne montrent ni secret, ni identifiant de projet, ni aucune donnée de demandeur.

### 1. Le mot de passe de chiffrement

Sans lui, les sauvegardes sont illisibles. Il est rangé à deux endroits :

- dans les **secrets GitHub** du dépôt, sous le nom `SAUVEGARDE_MOT_DE_PASSE` (*Settings › Secrets and variables › Actions*). GitHub ne le réaffiche jamais ;
- dans votre **gestionnaire de mots de passe**, entrée « Nova – chiffrement des sauvegardes », créée lors de la mise en place ([`deploiement.md`, « Sauvegarde de nuit », étape 1](deploiement.md#1-mot-de-passe-de-chiffrement)).

Si le secret GitHub a disparu ou a été changé par erreur, recréez-le en copiant le mot de passe depuis le gestionnaire. Ne le copiez nulle part ailleurs : jamais dans un fichier du dépôt, un message, un ticket ou une conversation (avec un assistant d'IA compris).

Un mot de passe de chiffrement changé ne vaut que pour les sauvegardes **suivantes**. Les fichiers déjà enregistrés ne s'ouvrent qu'avec l'ancien mot de passe.

### 2. L'adresse de la base dev (une seule fois)

La tâche a besoin de trois secrets :

- `SAUVEGARDE_MOT_DE_PASSE` et `SAUVEGARDE_URL_BASE_PROD` existent déjà (sauvegarde de nuit) ;
- un seul est à créer : `RESTAURATION_URL_BASE_DEV`, l'adresse *Session pooler* de la base **dev**.

1. Dans le tableau de bord Supabase du projet **dev**, bouton *Connect*, onglet *Connection String*, méthode **Session pooler** (les intitulés peuvent légèrement varier). L'adresse a la forme `postgresql://postgres.<identifiant dev>:[YOUR-DATABASE-PASSWORD]@aws-….pooler.supabase.com:5432/postgres`. Vérifiez qu'elle contient l'identifiant du projet **dev** (pas celui de prod) et le port `5432`.
2. Le mot de passe de la base dev ne doit contenir que des lettres, des chiffres et `. _ ~ -`. S'il contient d'autres caractères, ou si vous ne l'avez plus : *Project Settings › Database › Reset database password* du projet dev, générez un mot de passe fait seulement de lettres et de chiffres, puis rangez-le dans Bitwarden (entrée « Nova – mot de passe base d'essai »). L'application n'utilise pas ce mot de passe : elle n'est pas touchée.
3. Sur GitHub, dans le dépôt : *Settings › Secrets and variables › Actions*, *New repository secret*. Nom : `RESTAURATION_URL_BASE_DEV`. Valeur : l'adresse de l'étape 1, en remplaçant `[YOUR-DATABASE-PASSWORD]`, **crochets compris**, par le mot de passe de la base dev. Résultat attendu : `postgresql://postgres.<identifiant dev>:MotDePasseDeLaBase@aws-….pooler.supabase.com:5432/postgres`, sans `[`, sans `]` ni espace.

La connexion directe (`db.<identifiant>.supabase.co`) ne convient pas : GitHub ne sait pas la joindre. Le port `6543` ne convient pas non plus. La tâche refuse ces deux adresses, et refuse aussi une adresse dev qui viserait le même projet que prod.

### 3. Avant un essai : dev a toutes les migrations

La sauvegarde ne contient que des données : dev doit avoir au moins les migrations de prod. Poste relié à **dev** (`npx supabase link --project-ref <identifiant dev>`) :

```bash
npx supabase migration list --remote
```

Toutes les migrations de `supabase/migrations` doivent figurer dans les colonnes *Local* et *Remote*. Sinon, appliquez-les d'abord avec `npx supabase db push --remote` ([`deploiement.md`, Installation, étape 3](deploiement.md#3-structure-de-la-base)).

### 4. Essai sur dev, pas à pas

La tâche n'existe pour GitHub qu'une fois le fichier `.github/workflows/restauration.yml` envoyé sur `main` (`git push origin main`).

1. Onglet *Actions* du dépôt, tâche **Restaurer une sauvegarde** (colonne de gauche), bouton *Run workflow*.
2. Remplissez le formulaire :
   - *Use workflow from* : `main` ;
   - *Base à remplacer* : `dev` ;
   - *Nom de l'artefact* : laissez **vide** pour la sauvegarde la plus récente, ou recopiez un nom `sauvegarde-prod-AAAA-MM-JJ-HHMM`. Les noms se trouvent dans la partie *Artifacts* d'une exécution de *Sauvegarde de nuit* ;
   - *Pour prod seulement* : laissez **vide**.
3. Cliquez sur *Run workflow*, notez l'heure, ouvrez l'exécution qui apparaît et attendez qu'elle se termine (quelques minutes). Elle doit avoir une **coche verte**. En cas de croix rouge, ouvrez l'étape *Télécharger, déchiffrer et restaurer* : le message dit quoi faire (voir « Messages possibles » ci-dessous). Dans ce cas, dev n'a pas été modifié.
4. En cas de réussite, l'étape *Télécharger, déchiffrer et restaurer* se termine par deux lignes :

   ```
   Restauration réussie sur la base dev : N demandes et M lignes d'historique restaurées, depuis sauvegarde-prod-AAAA-MM-JJ-HHMM.
   Durée : X min YY s.
   ```

5. Notez la date, la durée et le nom de la sauvegarde dans le tableau [« Essais de restauration »](#essais-de-restauration) ci-dessous. Vous y noterez le résultat après les vérifications de l'étape 5.

### 5. Ce qu'on vérifie sur dev

Lancez l'application sur le poste, reliée à dev (`npm run dev`, avec `.env.local`).

1. **On se connecte avec un compte de prod.** Les comptes de dev ont été remplacés par ceux de prod, avec leurs mots de passe : connectez-vous avec **votre compte administrateur de prod** et son mot de passe de prod. Les sessions ouvertes avant la restauration ne valent plus : il faut se reconnecter.
2. **Le bon nombre de demandes.** Sans recherche ni filtre, la liste des demandes de dev annonce « N demandes », comme la ligne « Restauration réussie ». En production, connectez-vous : la liste compte ces N demandes, plus celles déposées depuis l'heure de la sauvegarde, moins celles supprimées depuis.
3. **Les mêmes demandes, avec leur historique.** Ouvrez trois demandes de la sauvegarde, côte à côte en dev et en production : une ancienne, une récente, et une qui a changé de statut. Elles doivent montrer la même référence, le même contenu et le même historique (création et changements de statut, dans le même ordre).
4. **Plus de données de dev.** La demande « Essai automatique SM-1 … » laissée par le test automatique n'apparaît plus sur dev : la recherche « Essai automatique » ne trouve rien. C'est la preuve que les données de dev ont bien été remplacées. Les coordonnées de Nova affichées sur dev sont celles de prod.

Si tout est conforme, notez « Réussie » dans le tableau. Sinon, notez ce qui diffère, et gardez l'heure et le numéro de l'exécution pour le support.

### 6. Après l'essai : dev garde la copie de prod

Après l'essai, dev **reste** une copie de prod, comptes compris. Il contient donc de **vraies données personnelles** de demandeurs : traitez-le comme prod. Ne faites ni captures d'écran, ni partage de ses données, et ne donnez l'accès à personne d'autre.

**Redémarrez d'abord l'application locale** si elle tournait pendant la restauration : arrêtez `npm run dev` (Ctrl+C) et relancez-le. Sinon, elle peut ne plus joindre la base (connexion refusée par « Une erreur inattendue s'est produite », vu lors de l'essai du 27 novembre 2026).

Les comptes propres à dev ont disparu, en particulier le **collaborateur de test** utilisé par `npm run test:e2e`. Pour le recréer, sur **dev** (`.env.local`), comme lors de l'installation ([`deploiement.md`, Installation, étape 6](deploiement.md#6-collaborateur-de-test-dev-seulement)) :

```bash
npm run compte:creer -- --nom "Collaborateur Essai" --email collaborateur.essai@exemple.fr --role collaborateur
```

1. Vérifiez que l'adresse affichée est celle du projet **dev**, puis tapez `oui`.
2. Notez le mot de passe temporaire (affiché une seule fois).
3. Connectez-vous une fois avec ce compte sur `/connexion` (application locale) et choisissez son nouveau mot de passe.
4. Reportez ce nouveau mot de passe dans `E2E_MOT_DE_PASSE` de `.env.local`. `E2E_EMAIL` ne change pas.
5. Relancez `npm run test:e2e` : il doit être vert, et il laisse de nouveau sur dev une demande « Essai automatique SM-1 … » (vérification « Données séparées » de la mise en ligne).

Les autres commandes d'installation restent utilisables sur dev si besoin. Par exemple, `npm run parametres:installer` remet des coordonnées d'essai ([étape 5](deploiement.md#5-coordonnées-de-nova)).

### 7. Restaurer la production (vrai problème)

À faire seulement si les données de prod sont abîmées ou perdues : suppressions par erreur, base vidée, projet perdu. Un défaut de l'application ne se répare **pas** par une restauration. La restauration remplace **toutes** les données de prod par celles de la sauvegarde. Tout ce qui a été fait **depuis l'heure de la sauvegarde** est perdu : demandes déposées, changements de statut, comptes créés ou mots de passe changés. La perte est d'au plus 24 heures si l'on restaure la **dernière sauvegarde de nuit réussie** ; elle est plus grande si l'on choisit une sauvegarde plus ancienne (par exemple parce que le problème date de plusieurs jours).

1. **Gardez l'état actuel.** Lancez d'abord à la main la tâche *Sauvegarde de nuit* (*Actions › Sauvegarde de nuit › Run workflow*), et **attendez sa coche verte** avant de continuer. Elle conserve 7 jours une copie de la base telle qu'elle est maintenant, au cas où il faudrait y revenir. Cette copie devient la sauvegarde la plus récente : c'est pourquoi, pour prod, la tâche de restauration exige le nom exact de la sauvegarde voulue.
2. **Prévenez vos collègues** de ne pas utiliser l'application pendant la restauration (quelques minutes) : une modification faite pendant le chargement le fait échouer, et la restauration est alors annulée.
3. **Choisissez la sauvegarde.** *Actions › Sauvegarde de nuit*, ouvrez la dernière exécution réussie **avant** le problème. Sa partie *Artifacts* donne le nom `sauvegarde-prod-AAAA-MM-JJ-HHMM` (heure de Paris). Relevez ensuite, dans le journal technique de prod, les références des lignes `demande_supprimee` plus récentes que cette heure : ces demandes ont été effacées, souvent à la demande de la personne, et la restauration va les faire revenir. Le nom de la sauvegarde est en heure de Paris, `date_creation` en UTC : retirez 1 h en hiver, 2 h en été avant de filtrer. Relevez aussi les suppressions notées depuis cette date dans le registre RGPD et incidents de Nova ([`support.md`](support.md#qui-fait-quoi)) : une suppression peut manquer au journal. Il faudra supprimer de nouveau toutes ces demandes après l'étape 5 ([`donnees-personnelles.md`](donnees-personnelles.md#sauvegardes-et-copies)). Le journal sera lui aussi remis à l'heure de la sauvegarde : relevez-les **avant** l'étape 4.
4. **Lancez la restauration.** *Actions › Restaurer une sauvegarde › Run workflow* : branche `main`, *Base à remplacer* `prod`, *Nom de l'artefact* = le nom de l'étape 3 (obligatoire pour prod). Dans *Pour prod seulement*, recopiez exactement `RESTAURER LA PRODUCTION`, en majuscules. Sans cette phrase exacte ou sans nom, la tâche s'arrête avant de télécharger quoi que ce soit.
5. **Vérifiez en production** comme à l'étape 5, points 2 et 3, sur l'adresse de production.
6. **Prévenez** les personnes qui ont travaillé depuis l'heure de la sauvegarde : leurs dernières actions (changements de statut, comptes) sont à refaire. Les demandeurs qui ont déposé une demande depuis cette heure-là devront la redéposer.

**Projet prod perdu** (supprimé, inaccessible) : créez un nouveau projet prod et refaites, sur ce projet, les étapes 2 et 3 de l'Installation ([réglages Auth, migrations](deploiement.md#installation)). Mettez à jour le secret `SAUVEGARDE_URL_BASE_PROD` avec l'adresse *Session pooler* du nouveau projet, puis restaurez comme ci-dessus. Les comptes reviennent avec la sauvegarde : ne recréez pas l'administrateur. Le journal de l'ancien projet n'est plus lisible : après la restauration, supprimez de nouveau les demandes effacées depuis la sauvegarde d'après le registre RGPD et incidents de Nova ([`donnees-personnelles.md`](donnees-personnelles.md#sauvegardes-et-copies)). Mettez enfin à jour les variables de Vercel ([Mise en ligne, étape 4](deploiement.md#4-variables-denvironnement)) et redéployez. Ce cas n'a pas été essayé.

### Messages possibles

| Message | Ce qu'il faut faire |
|---|---|
| « Restaurer la production remplace toutes ses données… recopiant exactement « RESTAURER LA PRODUCTION »… » | Relancez avec la phrase exacte, en majuscules, dans *Pour prod seulement*, seulement si vous voulez vraiment remplacer prod. Rien n'a été modifié. |
| « Pour restaurer la production, indiquez le nom de la sauvegarde voulue… » | Pour prod, le champ *Nom de l'artefact* est obligatoire : la plus récente peut être la copie de l'état abîmé ([étape 7](#7-restaurer-la-production-vrai-problème), points 1 et 3). Relancez avec le nom de la sauvegarde voulue. Rien n'a été modifié. |
| « Le secret … est vide ou absent… » | Créez ce secret, avec exactement ce nom ([étape 2](#2-ladresse-de-la-base-dev-une-seule-fois), ou [`deploiement.md`](deploiement.md#3-secrets-github) pour les deux secrets de la sauvegarde), puis relancez. |
| « …SAUVEGARDE_MOT_DE_PASSE est trop court… » | Ce n'est pas le mot de passe de chiffrement : recopiez-le depuis le gestionnaire ([étape 1](#1-le-mot-de-passe-de-chiffrement)). |
| « …n'a pas la forme attendue… », « …ne contient pas le mot de passe de la base… », « …entouré de crochets [ ]… », « …contient des caractères spéciaux… » | Recollez l'adresse *Session pooler* nommée dans le message, en remplaçant bien `[YOUR-DATABASE-PASSWORD]`, crochets compris ([étape 2](#2-ladresse-de-la-base-dev-une-seule-fois)). |
| « …n'est pas celle du « Session pooler »… » | Vous avez pris la connexion directe (`db.….supabase.co`) ou le port `6543` : reprenez l'adresse *Session pooler*, port `5432`. |
| « RESTAURATION_URL_BASE_DEV vise le même projet que SAUVEGARDE_URL_BASE_PROD… » | Le secret dev contient l'adresse de prod : remplacez-la par celle du projet **dev** ([étape 2](#2-ladresse-de-la-base-dev-une-seule-fois)). Rien n'a été modifié. |
| « La base … refuse le mot de passe… » ou « Le projet de l'adresse … est inconnu de Supabase… » | Mot de passe de la base ou identifiant du projet faux dans l'adresse : recopiez-les, puis mettez à jour le secret. |
| « La base … est injoignable… » | Le projet est peut-être en pause dans Supabase (offre gratuite) : ouvrez-le dans le tableau de bord et cliquez sur *Restore project*, puis relancez. |
| « La base … n'a pas les tables de Nova… » | La base visée n'a pas les migrations : appliquez-les ([étape 3](#3-avant-un-essai--dev-a-toutes-les-migrations)), puis relancez. |
| « La sauvegarde … est introuvable… » | Le nom est mal recopié, ou l'artefact ne vient pas de la tâche *Sauvegarde de nuit* lancée sur `main` dans ce dépôt (seuls ceux-là sont acceptés) : reprenez le nom dans la partie *Artifacts* d'une exécution de *Sauvegarde de nuit*, ou, sur dev, laissez le champ vide. |
| « La sauvegarde … a expiré… » | Elle a plus de 7 jours : choisissez-en une plus récente. |
| « Aucune sauvegarde disponible… » | Aucune sauvegarde de nuit n'a réussi depuis 7 jours : voyez la [vérification mensuelle](#vérification-mensuelle-de-la-sauvegarde-de-nuit), corrigez la tâche *Sauvegarde de nuit* et relancez-la. |
| « Le nom de sauvegarde n'a pas la forme attendue… » | Recopiez le nom exact, de la forme `sauvegarde-prod-AAAA-MM-JJ-HHMM`, sans `.tar.gz.gpg`. |
| « La liste des sauvegardes n'a pas pu être lue… » ou « Le téléchargement de la sauvegarde … a échoué… » | Problème passager de GitHub, le plus souvent : relancez. |
| « Le déchiffrement … a échoué : mot de passe de chiffrement faux ou fichier abîmé… » | Vérifiez que le secret `SAUVEGARDE_MOT_DE_PASSE` est identique à l'entrée du gestionnaire ([étape 1](#1-le-mot-de-passe-de-chiffrement)). Si le mot de passe a changé depuis cette sauvegarde, il faut l'ancien. Sinon, essayez une autre sauvegarde. |
| « …ce n'est pas une sauvegarde de Nova… » ou « …est incomplet… » | Le fichier n'est pas une sauvegarde complète : choisissez une autre sauvegarde. |
| « Une table ou une colonne de la sauvegarde manque dans la base… » | La base est inchangée. Le plus souvent, la base visée a moins de migrations que prod : appliquez-les ([étape 3](#3-avant-un-essai--dev-a-toutes-les-migrations)), puis relancez. Si l'erreur revient alors que les migrations sont à jour, la table en cause est sans doute dans le schéma `auth`, géré par Supabase et non par nos migrations : c'est une différence de version de Supabase entre les deux projets. Ne forcez rien : notez l'heure et le numéro de l'exécution pour le support. |
| « …ne compte pas N demandes et M lignes d'historique comme la sauvegarde… » | Restauration annulée, base inchangée. Ne recommencez pas tout de suite : notez l'heure et le numéro de l'exécution pour le support. |
| « Droits insuffisants sur la base … (code 42501, à l'étape « … ») » | Restauration annulée, base inchangée. Ce n'est pas l'adresse (la connexion a réussi) : Supabase refuse une opération à l'étape citée (par exemple le vidage d'une table). Ne relancez pas : notez l'étape, l'heure et le numéro de l'exécution pour le support. |
| « La restauration a échoué (code d'erreur PostgreSQL …, à l'étape « … ») » ou « …s'est interrompue… » | Restauration annulée, base inchangée. Relancez une fois ; si cela se reproduit, notez le code, l'étape, l'heure et le numéro de l'exécution pour le support. |

### Essais de restauration

Le premier essai réel sur dev prouve que la sauvegarde se relit (NFR-7, SM-4). Après chaque essai, ajoutez une ligne :

- **Date** : le jour et l'heure du lancement ;
- **Durée** : la ligne « Durée : … » affichée par la tâche ;
- **Sauvegarde** : le nom de l'artefact restauré ;
- **Résultat** : « Réussie » si les vérifications de l'[étape 5](#5-ce-quon-vérifie-sur-dev) sont bonnes, sinon ce qui diffère.

| Date | Durée | Sauvegarde | Résultat |
|---|---|---|---|
| 27 nov. 2026, vers 9 h 55 (dev, exécutions n° 3 et 4) | 28 s | La plus récente au moment de l'essai (nom non relevé) | Réussie : coche verte et ligne « Restauration réussie ». Vérifications détaillées de l'étape 5 non faites. |

### Vérification mensuelle de la sauvegarde de nuit

Une restauration n'est possible que si la sauvegarde de nuit tourne toujours. GitHub **met en pause, sans prévenir, les tâches planifiées d'un dépôt public resté 60 jours sans activité**. Il ne reste alors plus rien à restaurer au bout de 7 nuits. Une fois par mois :

1. **La tâche tourne** : onglet *Actions*, tâche *Sauvegarde de nuit*. La dernière exécution, déclenchée par *schedule* (la nuit), a une coche verte et date de moins de 24 heures. Sa partie *Artifacts* montre un artefact `sauvegarde-prod-AAAA-MM-JJ-HHMM`. Si un bandeau indique que la tâche est en pause, cliquez sur *Enable workflow*, puis relancez-la à la main (*Run workflow*) sans attendre la nuit.
2. **Le journal le confirme** : tableau de bord Supabase du projet **prod**, *Table Editor › journal_technique*, filtre `evenement` = `sauvegarde_reussie`, tri par `date_creation` décroissante. La première ligne a moins de 24 heures.
3. **Le mot de passe de chiffrement est toujours rangé** : l'entrée « Nova – chiffrement des sauvegardes » est dans votre gestionnaire, et *Settings › Secrets and variables › Actions* liste toujours `SAUVEGARDE_MOT_DE_PASSE`, `SAUVEGARDE_URL_BASE_PROD` et `RESTAURATION_URL_BASE_DEV`.

En cas de croix rouge, corrigez et relancez la tâche le jour même ([`deploiement.md`, « Sauvegarde de nuit », étapes 4 et 5](deploiement.md#4-premier-lancement-à-la-main)). Une nuit en échec porte la perte possible à près de 48 heures.

## Revenir à la version précédente

Chaque envoi de `main` sur GitHub publie une nouvelle version en production (Vercel). Si une mise en production casse l'application, Vercel peut remettre en ligne, en quelques secondes, le **déploiement de production précédent** : c'est l'**Instant Rollback**. Il ne reconstruit rien : il remet en service le déploiement précédent, tel qu'il était.

Trois règles à garder en tête :

- avec l'offre gratuite de Vercel (*Hobby*), on ne peut revenir **qu'au déploiement de production immédiatement précédent**. Pour revenir plus loin, on redéploie un ancien tag ([étape 6](#6-revenir-plus-loin-que-la-version-précédente)) ;
- le « précédent » est le déploiement du **dernier envoi sur `main` avant la version en cause**, pas forcément le commit d'un tag. C'est pourquoi chaque mise en production change la `version` de `package.json` : le numéro affiché dans le menu dit alors sans doute possible quelle version est en ligne ;
- un retour arrière **ne touche jamais la base** ni ses données : les demandes déposées entre-temps restent là. Si la version annulée a modifié la base (migration), voyez l'[étape 7](#7-la-version-annulée-a-modifié-la-base).

Le but : la version précédente en ligne **en moins de 15 minutes** (NFR-5), du moment où vous ouvrez cette procédure jusqu'au numéro vu dans le menu. Ce délai vaut pour le retour par Instant Rollback ([étapes 1 à 3](#1-avant-de-commencer)) ; revenir plus loin ([étape 6](#6-revenir-plus-loin-que-la-version-précédente)) ou corriger la base ([étape 7](#7-la-version-annulée-a-modifié-la-base)) prend plus longtemps.

### Quand revenir en arrière, et quand restaurer

**Revenez en arrière** quand l'application a un défaut apparu **juste après une mise en production** : une page qui ne s'ouvre plus, « Une erreur inattendue s'est produite » partout, un bouton qui ne marche plus, alors que les données sont intactes.

**Ne revenez pas en arrière** dans les autres cas :

- **des données sont abîmées ou perdues** (demandes effacées, base vidée) : un retour arrière ne les ramène pas. Il faut [restaurer une sauvegarde](#7-restaurer-la-production-vrai-problème) ;
- **le défaut existait déjà avant** la dernière mise en production : la version précédente l'a aussi. Il faut corriger et publier une nouvelle version ;
- **Vercel ou Supabase est en panne** (pages d'état [vercel-status.com](https://www.vercel-status.com) et [status.supabase.com](https://status.supabase.com)), ou le projet Supabase prod est en pause : la version précédente ne marcherait pas mieux ;
- **une variable d'environnement est fausse** dans Vercel : corrigez-la, puis *Redeploy* ([`deploiement.md`, Mise en ligne, étape 4](deploiement.md#4-variables-denvironnement)).

### 1. Avant de commencer

1. **Lancez un chronomètre** et notez l'heure : c'est le début de la durée à noter. Pour un vrai incident, notez aussi le symptôme (page, message, code et heure affichés) et prévenez vos collègues qu'un retour à la version précédente est en cours.
2. **Ayez l'accès à Vercel prêt** : connectez-vous à [vercel.com](https://vercel.com) avec le compte du projet (double authentification comprise).
3. **Notez la version en ligne** : connectez-vous à l'espace interne en production. En bas du menu, à gauche, la ligne « Version vX.Y.Z » donne le numéro (celui de la `version` de `package.json`).
4. **Repérez le déploiement précédent** : sur Vercel, projet Nova Services, onglet *Deployments*, filtre *Production*. Le déploiement en ligne est marqué *Current* : notez son commit (7 caractères). Le déploiement précédent est le premier en dessous qui est à l'état *Ready* **et** a un commit différent (sautez les déploiements en échec, annulés, ou les *Redeploy* du même commit) : notez son commit aussi (par exemple `bf9db39`). Sur le poste, la ligne `"version"` de ces commandes donne le numéro qu'il affichera :

   ```bash
   git fetch origin
   git show bf9db39:package.json
   ```

   Si c'est le même numéro que la version en ligne, le menu ne changera pas : voyez les [situations possibles](#messages-ou-situations-possibles).
5. **Regardez si la version en cause a modifié la base** ([étape 7](#7-la-version-annulée-a-modifié-la-base), première commande, avec les deux commits du point 4). Le plus souvent, les migrations sont compatibles et rien n'empêche le retour.

### 2. Revenir en arrière, pas à pas

Les intitulés de Vercel peuvent légèrement varier.

1. Sur [vercel.com](https://vercel.com), ouvrez le projet Nova Services (page *Overview*). La tuile **Production Deployment** montre le déploiement en ligne : cliquez sur **Instant Rollback**. Autre chemin : onglet *Deployments*, menu « … » du déploiement de production **précédent**, *Instant Rollback*.
2. La fenêtre montre le déploiement qui sera remis en ligne. Sur l'offre *Hobby*, c'est forcément le précédent. Vérifiez que son commit est celui noté à l'étape 1, point 4, puis cliquez sur **Continue**.
3. Lisez le récapitulatif, puis cliquez sur **Confirm Rollback**.
4. Le retour est immédiat (quelques secondes, sans construction). La tuile *Production Deployment* montre maintenant le déploiement précédent, avec un avertissement : l'attribution automatique des domaines de production est coupée (« auto-assignment of production domains »). C'est normal ([étape 4](#4-pendant-le-retour-arrière)).

### 3. Vérifier la version en ligne

1. Ouvrez l'adresse de production dans un **nouvel onglet** (ou rechargez la page avec F5), et connectez-vous si besoin. En bas du menu, la ligne doit afficher « Version v<précédente> », le numéro trouvé à l'étape 1. **Arrêtez le chronomètre** : c'est la durée à noter.
2. **Parcours rapide** (deux minutes) : le formulaire de dépôt s'ouvre (sans déposer de demande), la liste des demandes s'affiche, une demande récente s'ouvre avec son historique. Ne déposez pas de demande d'essai en production.
3. En cas d'erreur sur l'une de ces pages, notez le code et l'heure affichés, puis voyez l'[étape 7](#7-la-version-annulée-a-modifié-la-base) et les [situations possibles](#messages-ou-situations-possibles).

### 4. Pendant le retour arrière

Tant que vous n'êtes pas revenu à une version récente ([étape 5](#5-revenir-à-la-version-récente)) :

- **les envois sur `main` ne passent plus en production.** Vercel construit toujours chaque envoi (il apparaît dans *Deployments*), mais ne le met pas en ligne. C'est voulu : la version corrigée ne part en production que quand vous le décidez ;
- **les variables d'environnement sont figées.** Le déploiement remis en ligne garde les variables qu'il avait à sa construction : une variable changée depuis dans Vercel n'y est pas. Si une clé a été changée ou révoquée depuis (par exemple la clé secrète Supabase), cette version utilise l'ancienne, qui peut ne plus marcher : revenez alors à la version récente ;
- **la base et ses données ne changent pas** : tout ce qui est fait pendant ce temps (dépôts, changements de statut) est gardé. La sauvegarde de nuit continue normalement (elle tourne sur GitHub).

### 5. Revenir à la version récente

Une fois la correction prête, ou à la fin d'un essai :

1. **Pour remettre le déploiement récent** (fin d'essai, fausse alerte) : onglet *Deployments*, menu « … » tout à droite de la ligne du déploiement récent (son badge *Production* est rouge depuis le retour arrière), **Promote**, puis confirmez dans la fenêtre qui s'ouvre. C'est le chemin qui a marché avec l'offre *Hobby* lors de l'essai du 29 novembre 2026 : la page du déploiement indique ensuite *Production — Current*. Ne choisissez pas *Redeploy* (il reconstruit la version au lieu de remettre celle qui existe).
2. **Pour publier une version corrigée** : suivez [`deploiement.md`, « Publier une nouvelle version »](deploiement.md#publier-une-nouvelle-version), avec un **nouveau** numéro, plus grand que celui de la version annulée (par exemple `0.3.1` après `0.3.0`). Après l'envoi sur `main`, le nouveau déploiement apparaît dans *Deployments* sans être en ligne : mettez-le en ligne par **Promote**, comme au point 1, vérifiez-le en production, puis posez le tag.
3. La documentation de Vercel décrit aussi un bouton **Manage** sur la tuile *Production Deployment* pendant un retour arrière ; il n'a pas été regardé lors de l'essai. En dernier recours, la ligne de commande de Vercel (`vercel promote <adresse du déploiement>`, outil à installer à part) fait la même chose que *Promote* ; elle n'a pas été essayée.
4. Vérifiez le menu (« Version v<récente> »), et que la tuile *Production Deployment* n'affiche plus l'avertissement : l'envoi suivant sur `main` partira de nouveau en production.

### 6. Revenir plus loin que la version précédente

Si la version voulue n'est pas celle du déploiement immédiatement précédent, Instant Rollback ne peut pas y aller (offre *Hobby*). On remet alors le code de son tag sur `main`. **Ce cas n'a pas été essayé.**

1. **Vérifiez d'abord la base** : la version visée doit marcher avec la base d'aujourd'hui, qui a toutes les migrations ajoutées depuis. Listez-les :

   ```bash
   git diff --name-status vX.Y.Z HEAD -- supabase/migrations
   ```

   Lisez chacune : si l'une retire ou renomme une table, une colonne ou une fonction **qui existait au tag `vX.Y.Z`**, la version visée ne marchera pas. N'allez pas plus loin : corrigez plutôt en avant (nouvelle version), ou voyez l'[étape 7](#7-la-version-annulée-a-modifié-la-base), cas 2.
2. **Remettez le code de l'application de ce tag**, sur le poste. On garde les migrations (la base les a déjà), la documentation et les tâches de sauvegarde et de restauration d'aujourd'hui :

   ```bash
   git switch main
   git pull
   git fetch --tags
   git restore --source=vX.Y.Z --staged --worktree -- . ":(exclude)supabase/migrations" ":(exclude)docs" ":(exclude).github" ":(exclude)scripts/sauvegarde" ":(exclude)_bmad" ":(exclude)_bmad-output" ":(exclude).claude" ":(exclude).agents" ":(exclude)AGENTS.md"
   git commit -m "revert: remet en ligne l'application de vX.Y.Z"
   ```

   Les plans et réglages du projet (`_bmad`, `_bmad-output`, `.claude`, `.agents`, `AGENTS.md`) restent aussi ceux d'aujourd'hui. La `version` de `package.json` redevient `X.Y.Z` : le menu affichera « Version vX.Y.Z ». Ne posez pas de nouveau tag, `vX.Y.Z` existe déjà.
3. Réinstallez les dépendances de cette version (`npm ci`), refaites les vérifications sur dev ([`deploiement.md`, Mise en ligne, étape 1](deploiement.md#1-tout-vérifier-sur-dev)), puis envoyez : `git push origin main`.
4. Si un retour arrière est en cours, cet envoi ne part pas en production : mettez-le en ligne comme à l'[étape 5](#5-revenir-à-la-version-récente), point 1 ou 3.
5. Vérifiez comme à l'[étape 3](#3-vérifier-la-version-en-ligne).
6. **Pour corriger ensuite**, repartez du code récent : `git revert <commit « revert: … » du point 2>` (puis `npm ci`), corrigez, et publiez avec un numéro plus grand que tous ceux déjà publiés.

### 7. La version annulée a modifié la base

Un retour arrière ne touche pas la base : la version précédente retrouve la base telle que la version annulée l'a laissée, migrations comprises. Cela marche parce que chaque migration reste **compatible avec la version précédente** (AD-16) :

- on **ajoute** d'abord (une table, une colonne facultative, une nouvelle fonction) ;
- on ne **retire** ou ne **renomme** ce que la version précédente utilise que dans une version **suivante**, quand plus aucune version en ligne n'en a besoin ;
- les migrations s'appliquent sur dev, puis sur prod avec la ligne de commande, **avant** l'envoi de la version qui en a besoin ([`deploiement.md`, Installation, étape 7, point 2](deploiement.md#7-production)) : la version encore en ligne fonctionne donc déjà avec elles.

**Savoir si la version annulée a modifié la base** :

```bash
git diff --name-status <commit du déploiement précédent> <commit en ligne> -- supabase/migrations
```

Les deux commits sont ceux notés à l'[étape 1](#1-avant-de-commencer), point 4, dans *Deployments* de Vercel : le déploiement précédent, et le déploiement en ligne (*Current*) ; si vous ne l'avez pas noté, `HEAD` convient pour le second quand `main` n'a pas bougé depuis. Rien d'affiché : la base n'a pas changé. Sinon, trois cas :

1. **Migration compatible** (le cas normal, une migration qui ajoute) : le retour arrière suffit. **Laissez la base telle quelle** : ne retirez pas la migration et ne supprimez pas son fichier. La version corrigée la réutilise ; si elle doit changer, c'est par une nouvelle migration.
2. **La version précédente ne marche plus avec la base** (une migration a retiré ou renommé ce qu'elle utilise : erreurs sur les pages concernées après le retour) : écrivez une **nouvelle** migration qui remet ce qui manque (par exemple, elle recrée la fonction retirée). Elle doit rester compatible aussi avec la version récente, et le retrait est à replanifier dans une version suivante. Appliquez-la d'abord sur dev et vérifiez-y la version précédente, puis appliquez-la sur prod (`npx supabase db push --remote`, poste relié à prod, puis de nouveau à dev). L'application n'a pas à changer.
3. **La migration elle-même a abîmé des données** (lignes effacées ou modifiées à tort) : si la structure a aussi changé, corrigez-la d'abord par une nouvelle migration (cas 2), puis [restaurez la production](#7-restaurer-la-production-vrai-problème) à partir de la dernière sauvegarde de nuit d'**avant** la migration. On ne restaure que si des données sont perdues : tout ce qui a été fait depuis cette sauvegarde est perdu aussi.

Jamais : de modification à la main de la base de prod (*SQL Editor*, ou changement de structure dans le *Table Editor*), de fichier de migration déjà appliqué modifié ou supprimé, de `supabase migration repair`, ni de restauration pour « annuler » une migration. Une correction de base se fait toujours par une **nouvelle** migration, dev puis prod.

### 8. Essai en production, pas à pas

L'essai réel prouve que le retour arrière marche en moins de 15 minutes (NFR-5, SM-4). Il fait passer le menu de v0.3.0 à v0.2.0, puis revient à v0.3.0.

**Avant l'essai :**

- **v0.3.0 est publiée et taguée** selon [`deploiement.md`, « Publier une nouvelle version »](deploiement.md#publier-une-nouvelle-version) : vérifications sur dev, migrations nouvelles sur prod, envoi de `main`, vérifications en production, tag `v0.3.0`. Le menu de production affiche « Version v0.3.0 ».
- **Rien d'autre n'a été envoyé sur `main` depuis.** Sinon, le déploiement précédent serait lui aussi en v0.3.0 et le menu ne changerait pas.
- **Le déploiement précédent affiche v0.2.0** : c'est celui du dernier envoi avant v0.3.0 ([étape 1](#1-avant-de-commencer), point 4). Il contient les epics 3 et 4 et la story 5.1, envoyés sur `main` après le tag `v0.2.0` sans changer le numéro : il affiche « Version v0.2.0 » sans être exactement le code du tag `v0.2.0`. C'est sans importance pour l'essai.
- **Le déploiement précédent a les mêmes migrations que v0.3.0** : la commande suivante n'affiche rien.

  ```bash
  git diff --name-status <commit du déploiement précédent> v0.3.0 -- supabase/migrations
  ```

- **Prod a toutes les migrations** : ligne de commande reliée à prod (`npx supabase link --project-ref <identifiant prod>`), `npx supabase migration list --remote` montre toutes les migrations de `supabase/migrations` dans les colonnes *Local* et *Remote* ; reliez-la ensuite de nouveau à dev (`npx supabase link --project-ref <identifiant dev>`).
- Choisissez un moment calme : pendant l'essai, les collègues voient la version précédente.

**Essai :**

1. Ouvrez cette partie, lancez le chronomètre et notez l'heure (c'est l'[étape 1](#1-avant-de-commencer), point 1).
2. Suivez l'[étape 1](#1-avant-de-commencer) à partir du point 2, puis les étapes 2 et 3. Quand le menu affiche « Version v0.2.0 », arrêtez le chronomètre.
3. Revenez à v0.3.0 par l'[étape 5](#5-revenir-à-la-version-récente), point 1 (*Promote*).
4. Vérifiez que le menu affiche « Version v0.3.0 » et que la tuile *Production Deployment* n'a plus l'avertissement. Au prochain envoi sur `main`, vérifiez qu'il part bien en production.
5. Notez la date, la durée, les versions et le résultat dans le [tableau ci-dessous](#essais-de-retour-arrière). Si le chemin pour revenir a changé chez Vercel, corrigez aussi l'[étape 5](#5-revenir-à-la-version-récente).

### Messages ou situations possibles

| Message ou situation | Ce qu'il faut faire |
|---|---|
| Le bouton *Instant Rollback* n'apparaît pas, ou il est grisé | Il faut un déploiement de production précédent à l'état *Ready* (*Deployments*, filtre *Production*). S'il n'y en a pas (déploiement précédent en échec, par exemple), voyez l'[étape 6](#6-revenir-plus-loin-que-la-version-précédente). |
| La fenêtre propose un déploiement qui n'est pas celui attendu | Sur l'offre *Hobby*, seul le déploiement précédent est possible. S'il n'a pas la version voulue, annulez (*Cancel*) et voyez l'[étape 6](#6-revenir-plus-loin-que-la-version-précédente). |
| Après le retour, le menu affiche toujours la version récente | Rechargez la page (F5) ou ouvrez un nouvel onglet. Si le numéro ne change toujours pas alors que la tuile montre bien le commit précédent, le déploiement précédent portait le même numéro (envoi sur `main` après le changement de version) : le retour a bien eu lieu. Si le défaut est toujours là, voyez l'[étape 6](#6-revenir-plus-loin-que-la-version-précédente). |
| « Une erreur inattendue s'est produite » sur la version précédente | Notez le code et l'heure affichés. Soit la base ne lui convient plus ([étape 7](#7-la-version-annulée-a-modifié-la-base), cas 2), soit une variable d'environnement a changé depuis sa construction ([étape 4](#4-pendant-le-retour-arrière)). Revenez à la version récente si elle gênait moins. |
| Vous êtes déconnecté après le retour | Reconnectez-vous. Si la connexion est refusée alors que le mot de passe est bon, une variable (par exemple `SECRET_COOKIES`) a sans doute changé depuis la construction de cette version : revenez à la version récente. |
| Un envoi sur `main` n'arrive pas en production | C'est normal après un retour arrière : mettez-le en ligne par l'[étape 5](#5-revenir-à-la-version-récente). |
| Les intitulés de Vercel sont en français | Selon la langue du navigateur, Vercel affiche par exemple « Instant Retour en arrière », « Continuer », « Déploiements », « Prêt » (*Ready*). Les étapes restent les mêmes. |

### Essais de retour arrière

Le premier essai réel en production prouve que la version précédente revient en moins de 15 minutes (NFR-5, SM-4). Après chaque essai (ou vrai retour arrière), ajoutez une ligne :

- **Date** : le jour et l'heure du début ;
- **Durée** : du moment où la procédure est ouverte jusqu'au numéro vu dans le menu ([étape 3](#3-vérifier-la-version-en-ligne), point 1) ;
- **Versions** : la version annulée, la version remise en ligne, puis celle du retour (par exemple « v0.3.0 → v0.2.0 → v0.3.0 ») ;
- **Résultat** : « Réussi » si le menu et le parcours rapide sont bons, sinon ce qui diffère. Notez aussi le chemin pris pour revenir (*Manage* ou *Promote*).

| Date | Durée | Versions | Résultat |
|---|---|---|---|
| 29 nov. 2026, 7 h 20 | Environ 5 min (de 7 h 20 à 7 h 25, heures relevées sur les captures d'écran) | v0.3.0 → v0.2.0 → v0.3.0 (`8d1aa5c` → `bf9db39` → `8d1aa5c`) | Réussi : « Version v0.2.0 » dans le menu, liste et demandes intactes ; une demande déposée pendant le retour arrière (NOVA-2026-0003, 7 h 27) est toujours là après le retour à v0.3.0. Retour à v0.3.0 par *Deployments* › « … » › *Promote* (bouton *Manage* non regardé). Vérifié le 29 nov. 2026 : l'envoi suivant sur `main` (`9385ea5`) est bien parti seul en production. |

## Consulter le journal technique

Le journal technique garde les **erreurs** et les **événements importants** de la production : connexions, comptes, suppressions de demandes, sauvegardes. C'est là que le support de niveau 2 retrouve une erreur signalée ([`support.md`](support.md#retrouver-une-erreur-signalée)). Les journaux de Vercel, eux, ne sont gardés qu'**une heure**.

Il n'existe aucun écran du journal dans l'application : on le lit dans le tableau de bord de Supabase. Il faut donc l'accès au projet **prod** ([`securite-acces.md`](securite-acces.md#qui-a-accès-à-quoi)).

### Ouvrir le journal

1. Tableau de bord Supabase du projet **prod**, *Table Editor*, table `journal_technique`.
2. Triez par `date_creation`, ordre décroissant : les lignes les plus récentes en premier.
3. Filtrez avec le bouton *Filter* : par exemple `code_erreur` = `7F3A`, ou `evenement` = `erreur_inattendue`.

Ne modifiez ni ne supprimez jamais une ligne : on ne fait que lire.

| Colonne | Contenu |
|---|---|
| `date_creation` | Date et heure de l'événement, en **temps universel** (UTC, `+00`). L'heure de Paris a 1 h de plus en hiver, 2 h de plus en été : « 9 h 14 » à Paris le 29 novembre correspond à `08:14` dans le journal. |
| `niveau` | `info`, `avertissement` ou `erreur`. |
| `evenement` | Ce qui s'est passé (liste ci-dessous). |
| `details` | Quelques précisions : la page en erreur, l'action, la référence de la demande supprimée… Jamais de mot de passe, ni de nom, coordonnées ou texte d'un demandeur. |
| `code_erreur` | Le code court affiché à l'écran d'erreur (« Code : 7F3A »), pour les erreurs seulement. |

### Les événements

La liste est fermée : la base refuse tout autre événement.

| Événement | Quand | Détails |
|---|---|---|
| `connexion_reussie` | Une personne se connecte. | Email, identifiant du compte. |
| `connexion_echouee` | Connexion refusée (mot de passe faux, email inconnu, compte désactivé). | Email **tapé**, qui n'est pas forcément celui d'un compte ; motif. |
| `connexion_bloquee` | 5 échecs d'affilée en moins de 15 minutes pour un même email : la connexion est bloquée un moment. | Email tapé. |
| `compte_cree` | Un compte est créé (écran *Comptes* ou commande d'installation). | Identifiant, email, rôle, auteur. |
| `role_modifie` | Le rôle d'un compte change. | Identifiant, email, ancien et nouveau rôle, auteur. |
| `compte_desactive`, `compte_reactive` | Un compte est désactivé ou réactivé. | Identifiant, email, auteur. |
| `mot_de_passe_reinitialise` | Un administrateur réinitialise un mot de passe. | Identifiant, email, auteur. Jamais le mot de passe. |
| `demande_supprimee` | Un administrateur supprime une demande. | Référence de la demande, identifiant de l'administrateur. Rien d'autre sur la demande. |
| `parametres_modifies` | Les coordonnées de Nova changent (écran *Informations générales* ou commande d'installation). | Auteur. |
| `erreur_inattendue` | Une erreur imprévue sur le serveur : écran « Une erreur inattendue s'est produite. », ou message « … n'a pas pu être … Réessayez. ». | Pour une page : `page`, `route`, `type`. Pour une action (bouton, formulaire) : `type` = `action` et le nom de l'`action`. |
| `sauvegarde_reussie` | La sauvegarde de nuit a réussi. | Nom du fichier, numéro de l'exécution GitHub, taille. |
| `anonymisation`, `envoi_refuse` | Prévus pour l'anonymisation et l'anti-spam, qui ne sont **pas réalisés** : jamais écrits aujourd'hui. | — |

### Ce que le journal ne dit pas

- Les erreurs survenues **dans le navigateur** (l'écran d'erreur s'affiche **sans** « Code : … ») ne sont pas écrites dans le journal. On n'a que l'heure et la page données par la personne : il faut refaire le geste pour voir l'erreur.
- Le journal donne le code, la page ou l'action, pas le message complet de l'erreur. Pour une erreur d'action, le message complet est dans les journaux de Vercel (*Logs* du projet), avec le même code, mais **pendant une heure seulement** : regardez-les tout de suite.

### Durée de conservation

Les lignes du journal sont gardées **12 mois** ([`donnees-personnelles.md`](donnees-personnelles.md#durées-de-conservation)). Rien ne les efface encore automatiquement : la purge est un travail reporté. Les premières lignes datent de novembre 2026 : la purge doit exister **avant novembre 2027**. Elle se fera par une migration ou par la tâche de nuit, jamais à la main dans le tableau de bord.

## Mettre à jour

Mettre à jour, c'est passer à une version plus récente d'une bibliothèque ou d'un outil utilisé par Nova : Next.js, les bibliothèques de Supabase, Node.js, la ligne de commande de Supabase, les tâches GitHub. Une mise à jour peut corriger une faille, mais aussi changer un comportement : elle se vérifie toujours sur dev, puis se publie comme une nouvelle version.

Cette procédure n'a pas encore été suivie depuis la mise en ligne (non essayé) : aucune bibliothèque n'a été mise à jour depuis v0.1.0.

### Quand

- **Une fois par mois**, avec la [vérification de la sauvegarde](#vérification-mensuelle-de-la-sauvegarde-de-nuit) : regarder s'il y a des mises à jour, surtout de sécurité.
- **Tout de suite** quand une faille est annoncée pour une bibliothèque utilisée (résultat de `npm audit`, alerte de GitHub ou de Vercel).
- Une mise à jour **majeure** (le premier chiffre change, par exemple Next.js 16 → 17) se prépare à part, jamais en même temps qu'une autre.

### Où sont fixées les versions

| Quoi | Où | À savoir |
|---|---|---|
| Bibliothèques (Next.js, React, Supabase, tests…) | `package.json` et `package-lock.json` | `next` et `eslint-config-next` portent toujours le même numéro. |
| Node.js | `package.json`, `"engines": { "node": "24.x" }` | Vercel le lit à chaque déploiement ([`deploiement.md`, Mise en ligne, étape 5](deploiement.md#5-région-et-version-de-nodejs)). |
| Ligne de commande de Supabase | `package.json` (`"supabase": "^3.0.0"`, une plage de versions), `package-lock.json` (la version **exacte** installée) **et** `.github/workflows/sauvegarde-nuit.yml` (`version: 3.0.0`) | La version exacte de `package-lock.json` et celle de la tâche doivent rester identiques : la sauvegarde utilise la même version que le poste. |
| Tâches GitHub (`actions/checkout`, `supabase/setup-cli`…) | `.github/workflows/*.yml`, lignes `uses:` | Chaque tâche est fixée par son empreinte, suivie de son numéro en commentaire (`# v7.0.1`). |
| Supabase et Vercel eux-mêmes | Chez eux | Ils se mettent à jour seuls. Lisez leurs emails : une mise à jour de la base (Postgres) peut être annoncée à l'avance. |

### Pas à pas

1. **Sur dev**, partez de `main` à jour (`git switch main`, puis `git pull`).
2. **Regardez ce qui est à mettre à jour** :

   ```bash
   npm outdated
   npm audit
   ```

   `npm outdated` liste les bibliothèques qui ont une version plus récente ; `npm audit` liste celles qui ont une faille connue.
3. **Mettez à jour une famille à la fois**, par exemple Next.js :

   ```bash
   npm install next@<version> eslint-config-next@<version>
   ```

   Pour Next.js, lisez d'abord les guides fournis avec la bibliothèque, dans `node_modules/next/dist/docs/`, et tenez compte de ses avis d'abandon (fonctions appelées à disparaître). Pour les autres, lisez les notes de version de la bibliothèque.
4. **Vérifiez tout sur dev** : les commandes de [`deploiement.md`, Mise en ligne, étape 1](deploiement.md#1-tout-vérifier-sur-dev), puis un parcours rapide à l'écran (`npm run dev`).
5. **Publiez** comme une nouvelle version, avec un numéro de correction (`0.3.0` → `0.3.1`) : [`deploiement.md`, « Publier une nouvelle version »](deploiement.md#publier-une-nouvelle-version).

Cas particuliers :

- **Ligne de commande de Supabase** : installez la version voulue (`npm install supabase@<version>`, qui met à jour `package.json` et `package-lock.json`), écrivez **la même** dans `sauvegarde-nuit.yml`, publiez, puis lancez à la main la *Sauvegarde de nuit* (*Actions › Sauvegarde de nuit › Run workflow*) et un [essai de restauration sur dev](#4-essai-sur-dev-pas-à-pas). Les deux doivent avoir une coche verte.
- **Tâches GitHub** : remplacez l'empreinte et le numéro en commentaire par ceux de la nouvelle version (page *Releases* de la tâche sur GitHub), puis faites les mêmes deux lancements à la main.
- **Node.js** : changez `engines` dans `package.json`, installez la même version sur le poste, vérifiez sur dev, publiez, puis contrôlez dans Vercel (*Settings › Build and Deployment*) la version utilisée.

Si une mise à jour casse la production, revenez à la version précédente ([Revenir à la version précédente](#revenir-à-la-version-précédente)) : la base n'est pas touchée.
