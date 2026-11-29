# Protection des données personnelles

Ce document dit quelles données personnelles Nova Services enregistre, pourquoi, qui les voit, combien de temps elles sont gardées, et comment répondre à une personne qui veut les consulter ou les faire effacer.

Nova Services décide de l'usage de ces données : c'est elle qui en répond (le « responsable du traitement », au sens du RGPD). Les demandes des personnes arrivent au **contact pour les données personnelles**, réglé dans *Administration › Informations générales* et affiché dans la mention du formulaire.

## Données enregistrées

| Données | De qui | Pourquoi |
|---|---|---|
| **Demande** : nom et prénom, email, téléphone (facultatif), entreprise (facultative), catégorie, objet, description, canal (formulaire, téléphone, email), statut, dates de dépôt, de dernière activité et de clôture, case « personne informée » | Les demandeurs | Traiter la demande : la comprendre, répondre, rappeler, suivre son avancement. |
| **Historique** d'une demande : création, changements de statut, avec leur date et le nom du collègue | Les collaborateurs | Savoir qui a fait quoi sur la demande. |
| **Comptes internes** : nom, email, rôle, état (actif ou désactivé) ; mot de passe **haché** (jamais en clair) et empreinte du mot de passe temporaire | Les collaborateurs et administrateurs | Contrôler qui entre dans l'espace interne et ce qu'il peut faire. |
| **Données propres à Supabase Auth** (le service de connexion) : sessions ouvertes, avec l'adresse IP et le navigateur, journal des connexions de Supabase, date de dernière connexion | Les utilisateurs internes seulement | Faire marcher la connexion. Ces données sont gérées par Supabase, pas par l'application. |
| **Tentatives de connexion** : email tapé, date, réussite ou échec | Toute personne qui essaie de se connecter | Bloquer les essais répétés de mots de passe. |
| **Journal technique** : email et identifiant des comptes internes, email tapé sur la page de connexion, référence d'une demande supprimée, page en erreur | Surtout les collaborateurs | Sécurité et dépannage ([`maintenance.md`](maintenance.md#consulter-le-journal-technique)). Il ne contient jamais le nom, les coordonnées ou le texte d'un demandeur. L'email tapé à la connexion n'est pas forcément celui d'un compte. |
| **Cookies** : session de connexion, activité de la session, rôle (`nova_role` : le rôle seul, lisible par la page, qui sert à recharger l'affichage quand le rôle change), écran de confirmation (référence, objet et email de la demande, chiffrés, 30 minutes) | Les utilisateurs internes ; le demandeur pour la confirmation | Faire marcher la connexion et afficher la confirmation sans mettre la demande dans l'adresse de la page. |

Ce qui n'est **pas** enregistré : l'adresse IP des **demandeurs** (l'anti-spam, qui en garderait une empreinte, n'est pas réalisé ; celle des utilisateurs internes est gardée par Supabase Auth, ligne ci-dessus) ; aucune mesure d'audience, aucun traceur publicitaire. Aucun email n'est envoyé par l'application.

## Finalité

Les données des demandes servent **uniquement à traiter la demande**, comme le dit la mention du formulaire. Elles ne servent ni à la prospection, ni à la revente, ni à aucun autre usage.

Les données des comptes, des tentatives de connexion et du journal servent à la **sécurité** de l'application et à son **dépannage**.

## Base légale

Elle n'est pas fixée par le cahier des charges. Proposition, **à valider par Nova** (non vérifiée par un juriste) :

- demandes : l'**intérêt légitime** de Nova à répondre aux personnes qui la sollicitent, ou les **mesures précontractuelles** prises à la demande de la personne quand sa demande porte sur un service ;
- comptes, tentatives de connexion, journal : l'**intérêt légitime** de Nova à sécuriser son outil.

## Mention affichée aux demandeurs

Le formulaire de dépôt affiche, au-dessus de la case à cocher, ce texte (FR-5) :

> Vos données (nom, coordonnées et contenu de votre demande) sont utilisées par Nova Services uniquement pour traiter votre demande. Elles sont conservées 3 ans après sa clôture. Pour les consulter ou les faire supprimer : *[contact pour les données personnelles]*.

**Limite connue** : cette mention ne dit pas la base légale, ni les hébergeurs, ni les transferts possibles hors de l'Union européenne, ni le droit de se plaindre à la CNIL, que le RGPD demande d'indiquer (article 13). Le texte est à compléter par Nova.

Le contact est celui de *Informations générales*. Sans la case cochée, la demande n'est pas enregistrée. Pour une demande reçue par téléphone ou par email, le collaborateur lit ce même texte à la personne (*Nouvelle demande*, **Texte à lui lire**) et coche « La personne a été informée de l'usage de ses données. ».

## Qui voit les données

- **Les collaborateurs et administrateurs de Nova**, avec un compte actif : toutes les demandes. Seuls les administrateurs voient la liste des comptes.
- **Le développeur (niveau 2)**, pour le dépannage, la sauvegarde et la restauration : le tableau de bord de Supabase donne accès à toute la base ([`securite-acces.md`](securite-acces.md#qui-a-accès-à-quoi)).
- **Les hébergeurs**, qui stockent ou font tourner l'application pour Nova :

| Hébergeur | Ce qu'il garde | Où |
|---|---|---|
| Supabase | La base : demandes, comptes, journal | Projet prod : **Irlande** (`eu-west-1`). Projet dev : **Paris** (`eu-west-3`). |
| Vercel | L'application ; ses journaux techniques, une heure | Fonctions de l'application à **Paris** (`cdg1`). |
| GitHub | Le code ; les sauvegardes de nuit, **chiffrées**, 7 jours | Non choisi par Nova. Les sauvegardes sont illisibles sans le mot de passe de chiffrement. |

Les bases sont donc dans l'Union européenne. Supabase, Vercel et GitHub sont des sociétés établies aux États-Unis : leurs contrats de sous-traitance et leurs conditions de transfert hors de l'Union **n'ont pas été vérifiés**. C'est à faire par Nova avant un usage réel.

Les données ne sont transmises à personne d'autre.

## Durées de conservation

| Données | Durée | Comment elles sont effacées |
|---|---|---|
| Demande et son historique | **3 ans après la clôture** (dernier passage à *Traitée*). Une demande pas encore *Traitée* est gardée tant qu'elle est ouverte. | Par l'anonymisation ([FR-29](#anonymisation-des-demandes-anciennes--règle-non-réalisée)), **non réalisée**. Aucune demande n'atteint 3 ans avant novembre 2029. |
| Demande dont la personne demande l'effacement | Effacée sur demande | [Suppression](#supprimer-une-demande-fr-28) par un administrateur. |
| Comptes internes | Tant que la personne travaille chez Nova ; désactivé à son départ | Un compte n'est jamais supprimé (son nom reste dans l'historique des demandes). Aucune durée n'est fixée pour un compte désactivé : à décider par Nova. |
| Données propres à Supabase Auth (sessions, journal des connexions) | Fixée par Supabase (non vérifiée) | Par Supabase. |
| Tentatives de connexion | **24 heures** visées, sans garantie | Chaque nouvelle tentative de connexion efface celles de plus de 24 heures. Quand personne ne se connecte, elles restent plus longtemps ; une restauration les fait aussi revenir. |
| Journal technique | **12 mois** (décision d'Aurel du 29 nov. 2026) | La purge automatique **n'existe pas encore** (travail reporté) : elle doit exister avant novembre 2027, 12 mois après les premières lignes. |
| Sauvegardes de nuit | **7 jours** | GitHub les efface à leur expiration. |
| Journaux de Vercel | 1 heure | Vercel. |
| Cookie de l'écran de confirmation | 30 minutes | Le navigateur. |

## Droits des personnes

Toute personne dont Nova garde des données peut demander à les **consulter**, à les faire **corriger** ou **effacer**, à en **limiter** l'usage, à les **recevoir** dans un format réutilisable (portabilité), et s'opposer à leur usage. Elle écrit au contact pour les données personnelles. L'administrateur Nova (niveau 1) traite la demande d'un demandeur ; celle d'un **utilisateur interne** (son compte, ses lignes du journal technique, ses tentatives de connexion, ses données dans Supabase Auth) est confiée au niveau 2, seul à voir ces données.

1. **Vérifiez que c'est bien la personne.** Répondez seulement à l'email enregistré dans ses demandes, ou rappelez-la au téléphone enregistré. Ne donnez rien à une autre adresse. Si les coordonnées enregistrées sont fausses ou ne marchent plus, demandez-lui des détails que seule elle connaît (référence, date et objet de sa demande) avant de répondre.
2. **Retrouvez ses demandes** : *Demandes*, recherche par **chaque** email qu'elle a pu utiliser, puis par son nom.
3. **Selon ce qu'elle demande** :
   - **Consulter** : envoyez-lui, depuis la messagerie de Nova, ce qui est enregistré pour chacune de ses demandes (référence, date, catégorie, objet, description, coordonnées, statut). L'application n'a pas d'export : recopiez à la main.
   - **Recevoir ses données** (portabilité) : même chose, recopié dans un tableau simple (une ligne par demande, une colonne par donnée) envoyé en pièce jointe. Non essayé.
   - **Corriger** : le contenu d'une demande déposée ne se modifie pas dans l'application. Notez la correction dans votre réponse ; si la personne y tient, saisissez une nouvelle demande corrigée (*Nouvelle demande*), puis supprimez l'ancienne. Ce contournement n'a pas été essayé : l'historique de l'ancienne demande est perdu.
   - **Limiter** l'usage (par exemple le temps de vérifier une correction) : l'application n'a pas de fonction pour cela. Notez-le dans le registre, prévenez les collègues de ne pas traiter ses demandes, et voyez avec le responsable de Nova.
   - **Effacer**, ou **s'opposer** à l'usage de ses données : supprimez ses demandes (ci-dessous).
4. **Si rien n'est trouvé**, répondez-lui que Nova ne garde aucune donnée à son nom ni à ses adresses.
5. **Répondez dans un délai d'un mois** (RGPD, article 12).
6. **Notez** dans le **registre RGPD et incidents de Nova** ([`support.md`](support.md#qui-fait-quoi)) : la date de la demande, le droit exercé, les références des demandes supprimées s'il y en a, la date de la réponse. Rien d'autre : ni nom, ni coordonnées, ni contenu.

## Supprimer une demande (FR-28)

Réservé aux **administrateurs**. La suppression est **définitive** : la demande et tout son historique sont effacés.

1. *Demandes*, ouvrez la demande.
2. En bas du panneau d'actions, cliquez sur **Supprimer la demande…**.
3. La fenêtre demande « Supprimer définitivement la demande NOVA-… ? » et prévient : « La demande et tout son historique seront effacés. Cette action est irréversible. » Vérifiez la référence, puis cliquez sur **Supprimer définitivement**.
4. Recommencez pour chaque demande de la personne.
5. Vérifiez : la recherche par **chaque** email qu'elle a utilisé, puis par son nom, répond « Aucune demande trouvée ».
6. Notez les références supprimées dans le registre RGPD et incidents de Nova.

**La trace** : le journal technique garde une ligne `demande_supprimee`, avec la référence, l'administrateur et l'heure, **sans** aucune donnée de la demande effacée. Si le journal est injoignable au moment de la suppression, la demande est effacée sans cette trace : c'est rare, et c'est un travail reporté. Le registre (point 6) garde alors la seule trace.

### Sauvegardes et copies

- **Sauvegardes de nuit** : une demande supprimée reste dans les sauvegardes faites avant la suppression, jusqu'à leur expiration, **7 jours** au plus. Ces fichiers sont chiffrés.
- **Restauration de la production** : elle ferait revenir les demandes supprimées après l'heure de la sauvegarde. Avant de restaurer, le niveau 2 relève les lignes `demande_supprimee` plus récentes que la sauvegarde, et les suppressions notées dans le registre depuis cette date (une suppression peut manquer au journal), puis supprime de nouveau ces demandes après la restauration ([`maintenance.md`, « Restaurer la production »](maintenance.md#7-restaurer-la-production-vrai-problème), point 3).
- **Copie de prod sur dev** : après un essai de restauration, dev contient une copie des données de prod ([`maintenance.md`](maintenance.md#6-après-lessai--dev-garde-la-copie-de-prod)). Une demande supprimée en production reste dans cette copie : le niveau 2 la supprime aussi sur dev.

## Anonymisation des demandes anciennes : règle non réalisée

La règle (FR-29, RM-13) : les demandes dont la **date de clôture** remonte à plus de **3 ans** sont anonymisées.

- Sont effacés : le nom, l'email, le téléphone et l'entreprise.
- Sont remplacés par « [anonymisé] » : l'objet et la description (ils peuvent contenir des données personnelles).
- Sont gardés, pour les statistiques : la référence, la catégorie, le canal, les dates, les statuts et la liste des événements de l'historique.
- Une demande qui n'est pas *Traitée* n'est pas concernée tant qu'elle n'est pas clôturée. Une demande rouverte perd sa date de clôture : le délai repart à sa clôture suivante.
- Chaque demande anonymisée recevrait l'événement d'historique « Données personnelles anonymisées », et chaque passage une ligne `anonymisation` dans le journal.

**Cette fonction n'est pas réalisée** (fonction *Should*, story 6.6) : aucun écran ne lance l'anonymisation, et rien ne la fait automatiquement. Les premières demandes datent de novembre 2026 : aucune n'aura 3 ans de clôture avant **novembre 2029**. Si la fonction n'existe toujours pas à cette date, un administrateur devra supprimer une à une les demandes concernées (ci-dessus), ce qui efface aussi leurs statistiques.

## Violation de données

Une violation de données, c'est quand des données personnelles ont pu être lues, modifiées ou perdues sans le vouloir : clé ou mot de passe qui a fuité ([`securite-acces.md`](securite-acces.md#un-secret-a-fuité)), compte utilisé par quelqu'un d'autre, base effacée.

1. Le niveau 2 arrête la fuite (secret changé, compte désactivé) et regarde dans le journal technique ce qui a pu être fait.
2. Il prévient tout de suite le responsable de Nova, avec ce qu'il sait : quand, quelles données, combien de personnes.
3. Nova décide de prévenir la **CNIL**, dans les **72 heures** après en avoir eu connaissance quand la violation présente un risque pour les personnes (RGPD, article 33), et de prévenir les **personnes concernées** si le risque est élevé (article 34).
4. Tout est noté dans le registre RGPD et incidents de Nova : date, données touchées, ce qui a été fait.

Cette procédure n'a pas été essayée.
