# Support de Nova Services

Ce document dit qui aide les utilisateurs de Nova Services, et comment. Le support a deux niveaux :

- le **niveau 1** répond aux questions de tous les jours, depuis l'application, sans compétence technique ;
- le **niveau 2** traite ce qui demande un accès technique : bug, panne, restauration, retour arrière.

Il contient aussi le [plan en cas d'indisponibilité](#plan-en-cas-dindisponibilité), à suivre quand l'application ne marche plus.

Pour le challenge, les personnes et les contacts sont **fictifs** : remplacez-les par les vrais avant tout usage réel. Les adresses en `…@nova-services.example` n'existent pas.

## Qui fait quoi

| | Niveau 1 | Niveau 2 |
|---|---|---|
| **Qui** | Sophie Martin, administratrice Nova (fictive) | Le développeur de l'application (fictif) |
| **Contact** | `sophie.martin@nova-services.example` | `developpeur@nova-services.example` ; par téléphone en cas de panne (numéro à fixer par Nova) |
| **Traite** | Questions d'utilisation, mot de passe oublié, comptes, catégories, coordonnées de Nova, demandes d'effacement de données | Bug, panne, erreur inattendue, restauration d'une sauvegarde, retour à la version précédente, dernier administrateur sans accès, vérification mensuelle de la sauvegarde |
| **Accès** | Un compte **administrateur** de l'application, rien d'autre | GitHub, Vercel, Supabase, Bitwarden ([`securite-acces.md`](securite-acces.md#qui-a-accès-à-quoi)) |

Les collaborateurs s'adressent toujours d'abord au niveau 1. Le niveau 1 passe la main au niveau 2 quand c'est nécessaire ([Passer la main au niveau 2](#passer-la-main-au-niveau-2)).

**Suppléant du niveau 2** : Nova nomme une personne qui remplace le développeur quand il est absent (nom et contact à fixer par Nova). Elle a besoin des mêmes accès ([`securite-acces.md`](securite-acces.md#qui-a-accès-à-quoi)). Tant que personne n'est nommé, une panne pendant une absence du développeur se traite comme dans le [plan d'indisponibilité](#si-le-niveau-2-est-injoignable) : attendre et faire appeler les demandeurs.

**Registre** : les demandes d'exercice des droits, les suppressions faites pour elles, les pannes, les violations de données et les secrets qui ont fuité sont notés dans le **registre RGPD et incidents de Nova**. Nova le tient **hors de l'application et hors du dépôt** (le dépôt est public), avec le moins de données personnelles possible : une date, une référence de demande, ce qui a été fait.

## Niveau 1 : l'administratrice Nova

Tout se fait dans l'espace interne de l'application, connecté avec un compte **administrateur**. La partie *Administration* du menu (à gauche) n'apparaît que pour les administrateurs.

### Mot de passe oublié

La page de connexion dit : « Mot de passe oublié ? Contactez votre administrateur. » Aucun email n'est envoyé : c'est vous qui donnez un nouveau mot de passe.

1. Menu *Administration › Comptes*.
2. Sur la ligne de la personne, cliquez sur **Réinitialiser le mot de passe**.
3. Cliquez sur **Générer** (ou tapez un mot de passe de 12 caractères au moins), puis sur **Réinitialiser**.
4. Le mot de passe temporaire s'affiche **une seule fois** : cliquez sur **Copier**, ou notez-le.
5. Donnez-le vous-même à la personne, **de vive voix** de préférence. Jamais par un message que d'autres pourraient lire.
6. À sa connexion, la personne doit choisir son propre mot de passe (12 caractères au moins).

L'ancien mot de passe ne marche plus dès l'étape 3.

### Connexion bloquée

Le message « Trop de tentatives, réessayez plus tard » s'affiche après **5 échecs d'affilée en moins de 15 minutes** avec le même email. Il n'y a rien à débloquer : la personne attend **15 minutes**, puis réessaie avec le bon mot de passe. Si elle ne le connaît plus, réinitialisez-le (ci-dessus), puis elle attend la fin des 15 minutes pour se connecter.

### Comptes : arrivée, départ, compte désactivé

| Situation | Ce qu'il faut faire, dans *Administration › Comptes* |
|---|---|
| Un collègue arrive | **Créer un compte** : nom, email, rôle (*Collaborateur*, ou *Administrateur* s'il doit gérer les comptes et les catégories). Le mot de passe temporaire s'affiche une seule fois : transmettez-le comme pour un mot de passe oublié. |
| Un collègue part | **Désactiver** sur sa ligne, le jour même. Il ne peut plus se connecter. Son nom reste dans l'historique des demandes. Un compte ne se supprime pas. |
| Un collègue revient, ou un compte a été désactivé par erreur | **Réactiver** sur sa ligne. Son ancien mot de passe remarche. |
| La personne voit « Identifiants incorrects » alors que son mot de passe est bon | Regardez l'état de son compte : s'il est *Désactivé*, réactivez-le. Sinon, réinitialisez son mot de passe. |
| Un collaborateur doit devenir administrateur (ou l'inverse) | **Modifier** sur sa ligne, puis changez le *Rôle*. |
| « Impossible : il doit rester au moins un administrateur actif. » | Le dernier administrateur actif ne peut être ni désactivé, ni passé collaborateur. Donnez d'abord le rôle *Administrateur* à un autre compte. Conseil : gardez toujours **deux** administrateurs actifs. |
| « Un compte existe déjà avec cet email. » | Le compte existe : cherchez-le dans la liste (il est peut-être *Désactivé*). |

Ne créez jamais de compte d'essai ou de compte partagé à plusieurs personnes.

### Catégories

Menu *Administration › Catégories*. Une catégorie ajoutée ou retirée change aussitôt la liste proposée dans le formulaire de dépôt.

| Besoin | Ce qu'il faut faire |
|---|---|
| Ajouter une catégorie | Tapez son nom dans **Nouvelle catégorie**, puis **Ajouter**. |
| Corriger un nom | **Renommer** sur sa ligne. Les demandes déjà classées suivent le nouveau nom. |
| Ne plus proposer une catégorie | **Désactiver** sur sa ligne. Elle disparaît du formulaire, mais les demandes qui l'ont la gardent et restent filtrables. **Réactiver** la remet. |
| Supprimer une catégorie | **Supprimer** n'est possible que pour une catégorie **jamais utilisée**. Sinon, désactivez-la. |

La dernière catégorie active ne peut être ni désactivée ni supprimée : le formulaire deviendrait inutilisable.

### Coordonnées de Nova

Menu *Administration › Informations générales* : téléphone de contact, email de contact et contact pour les données personnelles. Ils s'affichent aux demandeurs (écran de confirmation, message d'erreur du formulaire, mention sur les données). Le changement est visible immédiatement.

Gardez aussi une copie du téléphone et de l'email de contact **hors de l'application** : c'est ce qu'on donne aux demandeurs quand elle est en panne ([plan d'indisponibilité, question 5](#5-que-dire-aux-demandeurs-)).

### Demande d'effacement des données

Une personne demande qu'on efface ses données : suivez [`donnees-personnelles.md`, « Droits des personnes »](donnees-personnelles.md#droits-des-personnes). Seul un administrateur peut supprimer une demande.

### Questions d'utilisation

| Question | Réponse |
|---|---|
| Comment retrouver une demande ? | Menu *Demandes*, champ de recherche : référence (`NOVA-2026-0042`), nom, email, entreprise ou objet. Les filtres (statut, catégorie…) affinent la liste. |
| Que veut dire le nombre à côté de *Demandes* dans le menu ? | Le nombre de demandes à traiter. Sur la page *Demandes*, un clic sur la carte « … à traiter » n'affiche que ces demandes. |
| Comment changer le statut d'une demande ? | Ouvrez la demande, partie *Changer le statut*. Une demande *Traitée* peut être rouverte (**Rouvrir la demande**) : elle repasse *En cours*. Chaque changement s'ajoute à l'historique. |
| Un client appelle ou écrit : comment enregistrer sa demande ? | Menu **Nouvelle demande**, canal *Téléphone* ou *Email*. Lisez-lui d'abord la mention sur ses données (**Texte à lui lire**), puis cochez la case : sans elle, la demande n'est pas enregistrée. |
| Je suis déconnecté sans avoir rien fait | La session se ferme après **8 heures** sans activité. Reconnectez-vous. |
| Peut-on modifier ou effacer une demande ? | Le contenu d'une demande déposée ne se modifie pas. Seul un administrateur peut la supprimer, et c'est définitif (demande et historique). |
| Quelle version est en ligne ? | En bas du menu, à gauche : « Version vX.Y.Z ». Donnez-la au niveau 2 si un problème apparaît. |

## Passer la main au niveau 2

### Quand

Passez la main dès que l'une de ces situations se présente. N'essayez pas de contourner le problème.

| Situation | Urgence |
|---|---|
| L'écran « Une erreur inattendue s'est produite. » s'affiche, même après **Réessayer**. | Normale ; **urgente** si plusieurs personnes ou plusieurs pages sont touchées. |
| Un message « … n'a pas pu être … Réessayez. » revient après deux essais. | Normale. |
| L'application ne s'ouvre plus, ou les erreurs apparaissent partout. | **Urgente** : suivez aussi le [plan d'indisponibilité](#plan-en-cas-dindisponibilité). |
| Des demandes semblent avoir disparu ou être fausses, sans suppression connue. | **Urgente** : ne touchez à rien. |
| Le dernier administrateur ne peut plus se connecter. | **Urgente** si personne ne peut plus gérer les comptes. |
| Un compte inconnu apparaît dans *Comptes*, ou un mot de passe a pu être vu par quelqu'un d'autre. | **Urgente** : désactivez d'abord le compte en cause, puis prévenez. |

### Quoi transmettre

Par email au niveau 2 (et par téléphone si c'est urgent), avec ces informations :

```
Heure : 29 nov. 2026, 9 h 14
Page : /demandes/NOVA-2026-0042
Code : 7F3A
Message affiché : Une erreur inattendue s'est produite.
Référence de la demande : NOVA-2026-0042
Ce que la personne faisait : clic sur « Marquer Traitée »
Qui est touché : une personne / plusieurs / tout le monde
Version (bas du menu) : v0.3.0
```

- **L'écran d'erreur donne les trois premières lignes.** En bas de l'écran « Une erreur inattendue s'est produite. », une petite ligne grise ressemble à « Code : 7F3A · 29 nov. 2026, 9 h 14 · /demandes/NOVA-2026-0042 ». Un clic sur cette ligne la sélectionne en entier : copiez-la (Ctrl+C) et collez-la telle quelle. Si elle commence directement par la date, **sans « Code : »**, l'erreur vient du navigateur : transmettez l'heure et la page, c'est normal.
- **Un message « … n'a pas pu être … Réessayez. »** n'a pas de code : notez l'heure exacte, la page et le message mot pour mot.
- **La référence de la demande** (`NOVA-…`) suffit pour désigner une demande. Ne recopiez jamais le nom, l'email, le téléphone ou la description d'un demandeur dans le message, et ne faites pas de capture d'écran d'une demande.
- Ne transmettez **jamais un mot de passe**.

## Niveau 2 : le développeur

Le niveau 2 a besoin des accès techniques ([`securite-acces.md`](securite-acces.md#qui-a-accès-à-quoi)) et du dépôt sur son poste.

### Retrouver une erreur signalée

Le journal technique est décrit dans [`maintenance.md`, « Consulter le journal technique »](maintenance.md#consulter-le-journal-technique).

1. Ouvrez `journal_technique` dans le tableau de bord Supabase du projet **prod**, trié par `date_creation` décroissante.
2. **Avec un code** (« Code : 7F3A ») : filtrez `code_erreur` = `7F3A`. La même erreur sur la même page garde **le même code** : plusieurs lignes peuvent sortir. Prenez celle dont `date_creation` est la plus proche de l'heure transmise, après conversion (le journal est en UTC : retirez 1 h en hiver, 2 h en été). C'est donc le code **et** l'heure qui désignent la bonne ligne.
3. **Sans code** (message « … n'a pas pu être … », ou erreur du navigateur) : filtrez `evenement` = `erreur_inattendue` et regardez les lignes proches de l'heure transmise. Pour une action, `details` donne son nom. Si aucune ligne ne correspond, l'erreur vient du navigateur : refaites le geste sur la même page.
4. Pour une erreur d'action récente, cherchez le code dans les journaux de Vercel (*Logs* du projet) : ils donnent le message complet, mais ne gardent qu'**une heure**.

Objectif : une erreur provoquée en production se retrouve dans le journal en moins de 5 minutes (NFR-6).

### Bug

1. Reproduisez-le sur **dev** (`npm run dev`, relié à dev par `.env.local`), jamais sur prod.
2. Si le défaut est apparu **juste après une mise en production**, revenez d'abord à la version précédente ([`maintenance.md`](maintenance.md#revenir-à-la-version-précédente)) : les utilisateurs retrouvent une version qui marche pendant la correction.
3. Corrigez, ajoutez un test, puis publiez une version corrigée ([`deploiement.md`, « Publier une nouvelle version »](deploiement.md#publier-une-nouvelle-version)).
4. Prévenez le niveau 1 que c'est réglé, avec le numéro de la version.

### Panne, restauration, retour arrière

| Situation | Procédure |
|---|---|
| L'application ne marche plus | [Plan en cas d'indisponibilité](#plan-en-cas-dindisponibilité), ci-dessous. |
| Une mise en production a cassé l'application | [`maintenance.md`, « Revenir à la version précédente »](maintenance.md#revenir-à-la-version-précédente) : en moins de 15 minutes. |
| Des données sont abîmées ou perdues | [`maintenance.md`, « Restaurer la production »](maintenance.md#7-restaurer-la-production-vrai-problème). |
| Une version a besoin d'une migration, ou une migration pose problème | [`maintenance.md`, « La version annulée a modifié la base »](maintenance.md#7-la-version-annulée-a-modifié-la-base). |

### Le dernier administrateur n'a plus accès

Ce cas se présente quand le seul administrateur actif a oublié son mot de passe, et que personne d'autre ne peut le réinitialiser. **Procédure essayée en partie sur dev le 29 novembre 2026** : création du secours, connexion, réinitialisation, reconnexion avec un mot de passe temporaire et désactivation ont marché, mais la réinitialisation a été faite par un autre administrateur, sur le compte de secours. Le cas complet (le secours rend l'accès à l'administrateur bloqué) reste à essayer. Compte rendu dans [`preuves-qualite.md`](preuves-qualite.md#essai--le-dernier-administrateur-na-plus-accès-). Jamais essayée sur prod.

1. **Vérifiez que c'est bien le cas.** « Trop de tentatives, réessayez plus tard » : il suffit d'attendre 15 minutes. Sinon, tableau de bord Supabase du projet **prod**, *Table Editor › profils* : s'il existe un autre compte avec `role` = `administrateur` et `actif` = `true`, c'est cette personne qui réinitialise le mot de passe ([niveau 1](#mot-de-passe-oublié)).
2. **Créez un administrateur de secours sur prod**, depuis votre poste. Créez `.env.prod.local` avec seulement `NEXT_PUBLIC_SUPABASE_URL` et `SUPABASE_SECRET_KEY` du projet **prod** ([`deploiement.md`, Installation, étape 1](deploiement.md#1-ce-quil-faut-avant-de-commencer)), puis :

   ```bash
   node scripts/lancer.mjs .env.prod.local scripts/installation/creer-compte.ts --nom "Secours niveau 2" --email secours-AAAAMMJJ@nova-services.example --role administrateur
   ```

   Remplacez `AAAAMMJJ` par la date du jour : chaque secours a ainsi son propre email. Vérifiez que l'adresse affichée est celle du projet **prod**, tapez `oui`, et notez le mot de passe temporaire (affiché une seule fois).
3. **Effacez `.env.prod.local`** tout de suite.
4. **Connectez-vous en production** avec le compte de secours et son mot de passe temporaire, puis choisissez le mot de passe demandé. Prenez un mot de passe que vous n'utilisez nulle part ailleurs : il est tapé sur un poste et transmis pendant un dépannage.
5. *Administration › Comptes*, sur la ligne de l'**administrateur bloqué**, pas sur celle du compte de secours : **Réinitialiser le mot de passe**, **Générer**, **Réinitialiser**. Le mot de passe temporaire affiché est celui de l'administrateur bloqué : transmettez-le-lui de vive voix.
6. L'administrateur se connecte avec ce mot de passe temporaire. L'écran « Choisir un nouveau mot de passe » s'affiche : il choisit le sien. Vérifiez avec lui qu'il voit bien *Administration* dans le menu.
7. **Désactivez le compte de secours** (*Comptes*, **Désactiver** sur sa ligne) : lui-même ou l'administrateur. Le compte reste dans la liste, désactivé.
8. Dans le journal de prod, vous devez voir `compte_cree`, `mot_de_passe_reinitialise` puis `compte_desactive`.

Pour un **essai sur dev**, remplacez partout le projet **prod** par le projet **dev** : *Table Editor* du projet dev à l'étape 1, `.env.local` à la place de `.env.prod.local` à l'étape 2 (l'étape 3 est alors sans objet), connexion sur `http://localhost:3000` (après `npm run dev`) aux étapes 4 et 6, journal du projet dev à l'étape 8. N'ouvrez jamais le projet prod pendant un essai.

Ensuite, faites créer un **deuxième administrateur** pour que la situation ne se reproduise pas.

### Vérification mensuelle de la sauvegarde de nuit

Le niveau 2 vérifie **une fois par mois** que la sauvegarde de nuit tourne toujours : GitHub met en pause, sans prévenir, les tâches planifiées d'un dépôt public resté 60 jours sans activité. Sans sauvegarde, il n'y a plus rien à restaurer.

1. **La tâche tourne** : GitHub, onglet *Actions*, tâche *Sauvegarde de nuit*. La dernière exécution de nuit (*schedule*) a une coche verte et a moins de 24 heures. En pause : *Enable workflow*, puis *Run workflow*.
2. **Le journal le confirme** : dans `journal_technique` de **prod**, la dernière ligne `sauvegarde_reussie` a moins de 24 heures.
3. **Le mot de passe de chiffrement est rangé** : dans Bitwarden (« Nova – chiffrement des sauvegardes ») et dans les secrets GitHub.

Le détail, et quoi faire en cas de croix rouge : [`maintenance.md`, « Vérification mensuelle de la sauvegarde de nuit »](maintenance.md#vérification-mensuelle-de-la-sauvegarde-de-nuit). Profitez-en pour regarder les [mises à jour](maintenance.md#mettre-à-jour) et relire la liste des comptes ([`securite-acces.md`](securite-acces.md#revue-des-accès)).

## Plan en cas d'indisponibilité

L'application est indisponible quand les demandeurs ne peuvent plus déposer de demande, ou que les collaborateurs ne peuvent plus travailler : pages qui ne s'ouvrent pas, « Une erreur inattendue s'est produite. » partout.

### 1. Comment s'aperçoit-on de la panne ?

Il n'y a **pas de surveillance automatique** : la panne est signalée par des personnes.

- Un collaborateur voit des erreurs sur plusieurs pages, ou plus rien ne s'affiche.
- Des demandeurs appellent ou écrivent parce que le formulaire ne marche pas (« Votre demande n'a pas pu être envoyée. »).
- Le niveau 2 voit des lignes `erreur_inattendue` en nombre dans le journal.

Le niveau 1 confirme avant de prévenir : il ouvre le formulaire de dépôt et l'espace interne depuis un autre appareil (un téléphone hors du réseau de Nova, par exemple). Si les deux échouent, c'est une panne.

### 2. Qui prévenir ?

1. **Le niveau 2, tout de suite**, par téléphone, puis par email avec les [informations à transmettre](#quoi-transmettre). Sans réponse, son suppléant ([ci-dessous](#si-le-niveau-2-est-injoignable)).
2. **Les collègues** : l'application est en panne. Les demandes reçues par téléphone sont notées sur papier (avec la mention sur les données lue à la personne), puis saisies dans *Nouvelle demande* au retour de l'application.
3. **Le responsable de Nova** si la panne dure plus d'une heure, ou si des données sont touchées.

#### Si le niveau 2 est injoignable

Ni le développeur ni son suppléant ne répondent : le niveau 1 ne peut rien réparer lui-même (il n'a pas les accès techniques).

1. Regardez les pages d'état [vercel-status.com](https://www.vercel-status.com) et [status.supabase.com](https://status.supabase.com) : si l'un des deux annonce une panne, l'application reviendra avec sa réparation.
2. Faites appeler ou écrire les demandeurs ([question 5](#5-que-dire-aux-demandeurs-)), et notez les demandes sur papier.
3. Rappelez le niveau 2 toutes les heures, et prévenez le responsable de Nova.

### 3. Que vérifier, dans l'ordre ?

Le niveau 2 vérifie, dans cet ordre :

1. **L'hébergeur (Vercel)** : la page d'état [vercel-status.com](https://www.vercel-status.com) ; puis le projet Nova Services, onglet *Deployments* : le déploiement de production en ligne (*Current*) est-il *Ready* ? Les *Logs* du projet (une heure) montrent les erreurs récentes.
2. **La base (Supabase)** : la page d'état [status.supabase.com](https://status.supabase.com) ; puis le tableau de bord du projet **prod**. S'il est en pause (offre gratuite), cliquez sur *Restore project*. Le *Table Editor* doit s'ouvrir, et `journal_technique` montre les erreurs depuis le début de la panne.
3. **La dernière mise en production** : dans *Deployments*, la date du dernier déploiement de production. Si la panne a commencé juste après, c'est sans doute lui. Sur le poste, `git log -5 --format="%h %ad %s" --date=iso` montre les derniers envois sur `main`.

### 4. Quand revenir en arrière ou restaurer ?

| Ce qu'on a trouvé | Ce qu'il faut faire |
|---|---|
| La panne a commencé juste après une mise en production, les données sont intactes | [Revenir à la version précédente](maintenance.md#revenir-à-la-version-précédente), en moins de 15 minutes. |
| Des données sont abîmées ou perdues (demandes effacées, base vidée) | [Restaurer la production](maintenance.md#7-restaurer-la-production-vrai-problème) à partir de la dernière sauvegarde de nuit d'avant le problème. |
| Vercel ou Supabase est en panne | Rien à faire chez Nova : ni retour arrière, ni restauration. Attendre leur réparation et informer. |
| Le projet Supabase prod était en pause | *Restore project* (étape 3) suffit. |
| Une variable d'environnement est fausse dans Vercel | La corriger, puis *Redeploy* ([`deploiement.md`, Mise en ligne, étape 4](deploiement.md#4-variables-denvironnement)). |
| Le défaut existait déjà avant la dernière mise en production | Corriger, puis publier une nouvelle version ([`deploiement.md`](deploiement.md#publier-une-nouvelle-version)). |

Le détail de ces choix est dans [`maintenance.md`, « Quand revenir en arrière, et quand restaurer »](maintenance.md#quand-revenir-en-arrière-et-quand-restaurer).

### 5. Que dire aux demandeurs ?

L'application ne permet pas d'afficher un message de panne : on répond aux demandeurs qui appellent ou écrivent. Le téléphone et l'email de contact sont ceux de *Informations générales*, gardés aussi hors de l'application.

> Notre service de demandes en ligne est momentanément indisponible. Contactez-nous par téléphone au [téléphone de contact de Nova] ou par email à [email de contact de Nova] : nous enregistrons votre demande et vous recontactons dès que possible.

Si la panne a fait perdre des demandes (restauration), le niveau 1 rappelle ou écrit aux personnes concernées pour qu'elles redéposent leur demande, si leurs coordonnées sont connues.

### Après la panne

1. Le niveau 2 confirme au niveau 1 que tout remarche, avec le numéro de version affiché dans le menu.
2. Le niveau 1 prévient les collègues, et fait saisir les demandes notées sur papier (*Nouvelle demande*).
3. Le niveau 2 note dans le [registre RGPD et incidents de Nova](#qui-fait-quoi) la date, la durée, la cause et ce qui a été fait. Un retour arrière ou une restauration se note aussi dans les tableaux « Essais » de [`maintenance.md`](maintenance.md#essais-de-retour-arrière).
