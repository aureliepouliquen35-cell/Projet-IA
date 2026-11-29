# Preuves de qualité avant le rendu

Ce document rassemble les vérifications faites avant le rendu de Nova Services (story 5.4) : tests automatiques, recherche de secrets, contrôle du journal technique, essais chronométrés et essai de la procédure du dernier administrateur. Chaque résultat est daté. Ce qui n'a pas été fait est dit « non fait », et ce qui n'a été fait qu'en partie est dit « partiel ».

Le tableau de couverture du cahier des charges, ligne par ligne, avec le lien vers chaque preuve, est dans l'[addendum du PRD, §A](../_bmad-output/planning-artifacts/prds/prd-projet-ia-2026-11-08/addendum.md#a-couverture-du-cahier-des-charges).

Toutes les vérifications ont été faites sur **dev** (le projet d'essai), jamais sur prod. Depuis l'essai de restauration du 27 novembre 2026, dev contient une copie des données de prod ([`maintenance.md`](maintenance.md#6-après-lessai--dev-garde-la-copie-de-prod)) : ce document ne contient donc aucune capture d'écran, aucune donnée de demandeur et aucun email réel. Les demandes citées par leur référence (NOVA-2026-0003, -0020, -0022) ont été créées sur dev après la restauration, par les tests automatiques ou pendant l'essai SM-5, avec des coordonnées inventées.

## Résumé

| Vérification | Exigence | Résultat du 29 nov. 2026 |
|---|---|---|
| [Tests automatiques](#tests-automatiques) | SM-8, NFR-14 | ✓ 114 fichiers, 2 544 tests réussis ; 15 parcours de bout en bout réussis |
| [Règles métier testées](#règles-métier-testées) | SM-8 | ✓ RM-1 à RM-12 ont chacune leur test ; RM-13 et RM-14 : fonctions non réalisées |
| [Secrets dans l'historique Git](#secrets-dans-lhistorique-git) | SM-7, NFR-3 | ✓ 40 commits analysés, aucun secret trouvé ; fichiers de cette story analysés un par un, aucun secret |
| [Journal technique](#journal-technique) | NFR-6, AD-13 | ✓ les 12 événements des fonctions réalisées sont présents ; aucune donnée de demandeur trouvée (dans les [limites du contrôle](#limites-du-contrôle)) |
| [Dépôt rapide](#sm-5--dépôt-rapide) | SM-5 | ✓ 25 secondes (objectif : moins de 2 minutes) |
| [Retrouver vite](#sm-6--retrouver-vite) | SM-6 | ✓ 7 secondes par la référence (objectif : moins de 30 secondes) ; par le nom : partiel |
| [Dernier administrateur sans accès](#essai--le-dernier-administrateur-na-plus-accès-) | FR-25 | Partiel : tous les gestes essayés sur dev, mais pas le cas complet |
| Restauration d'une sauvegarde | SM-4, NFR-7 | ✓ essai du 27 nov. 2026 : [`maintenance.md`, « Essais de restauration »](maintenance.md#essais-de-restauration) |
| Retour à la version précédente | SM-4, NFR-5 | ✓ essai du 29 nov. 2026 : [`maintenance.md`, « Essais de retour arrière »](maintenance.md#essais-de-retour-arrière) |

## Tests automatiques

Lancés le 29 novembre 2026 sur le dépôt tel qu'il était avant le commit de cette story : commit `c455012` (version 0.3.0), plus les fichiers ajoutés par la story 5.4. L'application de développement était reliée à dev.

| Commande | Ce qu'elle vérifie | Résultat |
|---|---|---|
| `npm run lint` | Règles de code (dont : la clé secrète n'est importée que par les modules permis) | Aucune erreur (10 h 39) |
| `npx tsc --noEmit` | Types TypeScript | Aucune erreur (10 h 39) |
| `npm run test` | Vitest : règles métier, écrans, actions, migrations, scripts, et la requête de contrôle du journal | 114 fichiers, 2 544 tests réussis, 0 échec (10 h 39) |
| `npm run test:e2e` | Playwright, sur dev : parcours SM-1, refus d'accès d'un collaborateur, saisie Téléphone, filtres, compteur « à traiter », doublons | 15 tests réussis, 0 échec, en 4,3 min (9 h 25) |

Pour les relancer : `npm run dev` dans un terminal, puis les commandes ci-dessus dans un autre. Les tests de bout en bout ne visent jamais la production ([`deploiement.md`, Mise en ligne, étape 1](deploiement.md#1-tout-vérifier-sur-dev)).

## Règles métier testées

Chaque règle du PRD (§5) qui concerne une fonction réalisée a son propre fichier dans [`tests/regles/`](../tests/regles/). Le test [`couverture-regles.test.ts`](../tests/regles/couverture-regles.test.ts) vérifie qu'aucune n'est oubliée, que chaque fichier cite sa règle et contient un test, et qu'aucun fichier n'est mal nommé.

| Règle | Test |
|---|---|
| RM-1 Statut *Nouvelle* et priorité *Normale* à la création | [`rm-01-statut-priorite-creation.test.ts`](../tests/regles/rm-01-statut-priorite-creation.test.ts) |
| RM-2 Référence unique, jamais modifiée | [`rm-02-reference-unique.test.ts`](../tests/regles/rm-02-reference-unique.test.ts) |
| RM-3 Trois statuts exactement | [`rm-03-statuts-fixes.test.ts`](../tests/regles/rm-03-statuts-fixes.test.ts) |
| RM-4 Jamais de retour à *Nouvelle* | [`rm-04-jamais-retour-nouvelle.test.ts`](../tests/regles/rm-04-jamais-retour-nouvelle.test.ts) |
| RM-5 Historique non modifiable ; suppression RGPD | [`rm-05-suppression-historique.test.ts`](../tests/regles/rm-05-suppression-historique.test.ts) |
| RM-6 Tout utilisateur interne voit toutes les demandes | [`rm-06-toutes-les-demandes.test.ts`](../tests/regles/rm-06-toutes-les-demandes.test.ts) |
| RM-7 Administration réservée aux administrateurs | [`rm-07-administration-reservee.test.ts`](../tests/regles/rm-07-administration-reservee.test.ts) |
| RM-8 Pas d'inscription publique | [`rm-08-pas-d-inscription.test.ts`](../tests/regles/rm-08-pas-d-inscription.test.ts) |
| RM-9 Toujours un administrateur actif | [`rm-09-dernier-administrateur.test.ts`](../tests/regles/rm-09-dernier-administrateur.test.ts) |
| RM-10 Compte jamais supprimé ; désactivé = plus de connexion | [`rm-10-compte-desactive.test.ts`](../tests/regles/rm-10-compte-desactive.test.ts) |
| RM-11 Catégorie désactivée gardée sur les demandes | [`rm-11-categorie-desactivee.test.ts`](../tests/regles/rm-11-categorie-desactivee.test.ts) |
| RM-12 Personne informée avant toute création | [`rm-12-information-donnees.test.ts`](../tests/regles/rm-12-information-donnees.test.ts) |
| RM-13 Anonymisation après 3 ans | Non fait : fonction non réalisée (FR-29, Should, epic 6). La règle est écrite dans [`donnees-personnelles.md`](donnees-personnelles.md#anonymisation-des-demandes-anciennes--règle-non-réalisée). |
| RM-14 Une seule attribution, comptes actifs | Non fait : fonction non réalisée (FR-18, Should, epic 6). |

Limite connue : dans la plupart de ces tests, Supabase est simulé avec les règles des migrations, dont le texte SQL est relu. Les vraies fonctions SQL sont exécutées par les tests de bout en bout (refus d'un appel direct par un collaborateur, parcours SM-1). Le verrou du dernier administrateur face à deux appels simultanés n'est pas exécuté sur une vraie base (travail reporté).

## Secrets dans l'historique Git

| Date | Commande | Outil | Résultat |
|---|---|---|---|
| 29 nov. 2026, 9 h 22 | `npm run secrets` (`gitleaks git --redact --no-banner`) | gitleaks 8.30.1, règles par défaut | 40 commits analysés (tout l'historique jusqu'à `c455012`), 7,1 Mo : **no leaks found** |
| 29 nov. 2026, 10 h 25 | `gitleaks dir --redact --no-banner <chemin>`, lancé sur chaque fichier ou dossier ajouté ou modifié par cette story (pas encore commités) | gitleaks 8.30.1 | **no leaks found** pour chacun |

`gitleaks dir` n'accepte qu'un seul chemin : lancé sur plusieurs, il analyse tout le dossier courant, y compris les fichiers locaux jamais envoyés (`.env.local`, `node_modules`), et signale alors leurs clés. Ce n'est pas une fuite.

La seule exception de [`.gitleaks.toml`](../.gitleaks.toml) écarte les empreintes du manifeste BMAD, qui ne sont pas des secrets. **Relancez `npm run secrets` après le commit de cette story**, puis avant chaque mise en production ([`deploiement.md`, « Publier une nouvelle version »](deploiement.md#publier-une-nouvelle-version)).

## Journal technique

Le journal n'est lisible que depuis le tableau de bord Supabase. Le contrôle se fait avec la requête [`scripts/verification/journal.sql`](../scripts/verification/journal.sql) :

1. Tableau de bord Supabase, projet **dev** : *SQL Editor*, *New query*.
2. Collez tout le contenu du fichier, puis *Run*.
3. La requête ne fait que lire, et n'affiche que des nombres : son résultat peut être recopié sans donnée personnelle.

Le test [`journal-sql.test.ts`](../tests/verification/journal-sql.test.ts) vérifie que la requête contrôle exactement les événements de la liste fermée, et qu'elle connaît chaque clé que le code écrit dans `details`.

Résultat du 29 novembre 2026, vers 10 h 10 (première version de la requête, avant que la relecture lui ajoute les clés des erreurs d'administration et la ligne 19) :

| Événement | Lignes | Verdict |
|---|---|---|
| `connexion_reussie` | 46 | ok |
| `connexion_echouee` | 25 | ok |
| `connexion_bloquee` | 1 | ok |
| `compte_cree` | 4 | ok |
| `role_modifie` | 1 | ok |
| `compte_desactive` | 3 | ok |
| `compte_reactive` | 1 | ok |
| `mot_de_passe_reinitialise` | 2 | ok |
| `demande_supprimee` | 1 | ok |
| `parametres_modifies` | 1 | ok |
| `erreur_inattendue` | 1 | ok |
| `sauvegarde_reussie` | 5 | ok |
| `anonymisation` | 0 | fonction non réalisée (epic 6) |
| `envoi_refuse` | 0 | fonction non réalisée (epic 6) |
| Clés de `details` hors de la liste | 0 | ok |
| Valeurs identiques au nom, à l'email, au téléphone ou à l'entreprise d'une demande | 0 | ok |
| Lignes qui contiennent l'email d'une demande | 0 | ok |
| Lignes écartées parce que la valeur est celle d'un compte interne | 10 | information : permis par AD-13 (des demandes d'essai ont été déposées avec l'email d'un compte interne) |

### D'où viennent les lignes

La restauration du 27 novembre a remplacé tout le journal de dev par celui de prod. Les lignes antérieures au 27 novembre viennent donc de **prod** (dont les 5 `sauvegarde_reussie` et les créations des premiers comptes) ; le contrôle couvre aussi ces lignes. Les suivantes ont été écrites sur dev. Le 29 novembre, sur dev :

- `compte_cree`, `mot_de_passe_reinitialise` (deux fois, la même réinitialisation ayant été faite deux fois) et `compte_desactive` : l'essai du dernier administrateur, ci-dessous ;
- `compte_reactive`, `role_modifie`, puis `compte_desactive` : réactivation, passage en *Collaborateur*, puis désactivation du compte de secours ;
- `demande_supprimee` : suppression de la demande fictive NOVA-2026-0003, créée sur dev le 27 novembre par un test automatique, après la restauration ;
- `connexion_bloquee` : six connexions refusées avec un email fictif ;
- `erreur_inattendue` : page d'essai `/essais/erreur`, qui n'existe qu'en développement.

### Limites du contrôle

- Le nom, le téléphone et l'entreprise ne sont repérés que s'ils forment une valeur entière ; seul l'email est cherché dans tout le texte. Un téléphone écrit autrement n'est pas repéré.
- Seules les clés du premier niveau de `details` sont regardées.
- Une demande supprimée n'est plus en base : ses données ne peuvent plus être comparées au journal (qui n'en garde que la référence).
- Une valeur qui est aussi l'email ou le nom d'un compte interne est mise à part (ligne « information »). Un demandeur qui porterait le même nom qu'un collègue n'y serait pas distingué.

## SM-5 : dépôt rapide

| Date | Où | Qui | Durée | Résultat |
|---|---|---|---|---|
| 29 nov. 2026, vers 10 h 12 | Application de développement (dev) | Une personne qui n'avait jamais vu le formulaire, sans aide, avec des coordonnées inventées | **25 s**, de l'ouverture du formulaire à l'écran « Votre demande a bien été enregistrée » | ✓ moins de 2 minutes (demande NOVA-2026-0022) |

## SM-6 : retrouver vite

| Date | Où | Qui | Recherche | Durée | Résultat |
|---|---|---|---|---|---|
| 29 nov. 2026, vers 10 h 14 | Application de développement (dev) | Aurel, connectée | Par le nom inventé à l'essai SM-5 | 10 s | Partiel : la demande était en tête de liste (la plus récente) ; la recherche n'a pas servi |
| 29 nov. 2026, vers 10 h 15 | Application de développement (dev) | Aurel, connectée | Par la référence `NOVA-2026-0020` | 3 s annoncées | Non retenu : la recherche n'apparaît pas dans la sortie du serveur |
| 29 nov. 2026, vers 10 h 16 | Application de développement (dev) | Aurel, connectée | Par la référence `NOVA-2026-0020` (demande d'un test automatique), tapée dans la recherche, puis ouverture du détail | **7 s** | ✓ moins de 30 secondes, recherche confirmée par la sortie du serveur |

SM-6 demande de retrouver une demande « à partir de sa référence ou du nom » : la mesure par la référence suffit au critère. Une mesure par le nom sur une demande ancienne reste à faire si l'on veut les deux.

## Essai « le dernier administrateur n'a plus accès »

La procédure est dans [`support.md`](support.md#le-dernier-administrateur-na-plus-accès). FR-25 demande de l'essayer au moins une fois avant le rendu.

**Adaptation à dev :** projet dev partout à la place de prod, `.env.local` à la place de `.env.prod.local` (étape 2) ; l'étape 3, effacer `.env.prod.local`, ne s'applique donc pas.

| Date | Durée | Résultat |
|---|---|---|
| 29 nov. 2026, de 9 h 27 à 9 h 43, puis de 9 h 50 à 9 h 58 (dev) | Environ 25 minutes, guidage pas à pas et reprise compris | **Partiel** : chaque geste a marché, mais le cas complet n'a pas été joué |

Déroulé :

1. **Vérification** : au départ, un seul administrateur actif sur dev, celui d'Aurel. Mais ce compte n'a jamais perdu son accès pendant l'essai.
2. **Administrateur de secours** créé par `creer-compte.ts`, adresse du projet dev vérifiée : `compte_cree` au journal (8 h 37 UTC, soit 9 h 37 à Paris).
3. Sans objet sur dev.
4. **Connexion du secours** avec son mot de passe temporaire, choix d'un mot de passe, menu *Administration* visible.
5. **Réinitialisation** depuis *Comptes*, faite **par le compte d'Aurel, sur le compte de secours** : `mot_de_passe_reinitialise` au journal (9 h 56 à Paris).
6. **Reconnexion du compte de secours** avec le mot de passe temporaire : écran « Choisir un nouveau mot de passe », puis *Administration* visible.
7. **Désactivation du secours**, par le compte d'Aurel : `compte_desactive` au journal (9 h 58 à Paris).
8. Journal contrôlé : les trois événements sont présents, dans l'ordre.

**Ce qui est prouvé :** la commande crée bien un administrateur sur la base visée ; ce compte se connecte et a les droits d'administration ; une réinitialisation donne un mot de passe temporaire qui oblige à en choisir un nouveau ; la désactivation marche ; le journal garde la trace des trois actions.

**Ce qui n'est pas prouvé :** que le compte de secours réinitialise lui-même le mot de passe de l'administrateur bloqué, et que cet administrateur retrouve son accès. Aurel ne voulait pas que son propre compte joue « l'administrateur bloqué ». Pour l'essayer en entier, il faut un deuxième compte administrateur d'essai, dont on « perd » le mot de passe.

**Ce que l'essai a appris :**

- L'étape 5 de la procédure se lisait mal : la réinitialisation a d'abord été confondue avec le choix du mot de passe du secours. La procédure dit maintenant clairement que l'on clique sur la ligne de l'**administrateur bloqué**, pas sur celle du secours.
- En développement, `next dev` affichait dans son terminal tout ce qui est envoyé aux actions serveur, **mots de passe compris**. Pendant cet essai, cette sortie a été lue par l'assistant IA pour vérifier les étapes. Les mots de passe tapés ce jour-là (compte d'Aurel, compte de secours, compte de test `E2E_MOT_DE_PASSE`) doivent donc être considérés comme exposés : changez-les, et changez aussi tout mot de passe identique utilisé ailleurs, en production notamment. Le réglage qui coupe cet affichage (`logging.serverFunctions: false` dans `next.config.ts`) a été ajouté le 29 novembre 2026, à la fin de cette story. Le site de production n'était pas concerné.
