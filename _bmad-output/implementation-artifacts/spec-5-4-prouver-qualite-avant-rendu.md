---
title: 'Story 5.4 — Prouver la qualité avant le rendu'
type: 'chore'
created: '2026-11-29'
status: 'done'
baseline_commit: 'c45501206562c9f53504117a5775fe754b0c8497'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Avant le rendu, rien ne rassemble les preuves exigées : tests des règles RM-1 à RM-14 réalisées (SM-8), absence de secret dans tout l'historique Git (SM-7), événements du journal sans donnée de demandeur (AD-13), une preuve par ligne du tableau de couverture (SM-2, avec SM-5 et SM-6), note « Démarche IA » (NFR-14). La procédure « le dernier administrateur n'a plus accès » (FR-25) n'a jamais été essayée.

**Approach:** Lancer et noter les vérifications (Vitest, Playwright sur dev, gitleaks), contrôler le journal de dev par une requête en lecture seule, essayer avec Aurel, une étape à la fois, la procédure du dernier administrateur sur **dev** ; consigner le tout dans un document de preuves, cocher l'addendum §A avec les liens, écrire la note « Démarche IA ».

**Décisions d'Aurel (29 nov. 2026) :**
1. SM-5 et SM-6 essayés maintenant, sur l'application locale (dev) : une personne qui n'a jamais vu le formulaire dépose une demande pendant qu'Aurel chronomètre ; Aurel retrouve une demande par sa référence puis par un nom, chronométré.
2. Le compte administrateur d'Aurel sur dev joue « le dernier administrateur » : son mot de passe de dev change, prod n'est pas touchée.
3. Aucune capture d'écran : preuves = tests, documents, démo en soutenance.
4. Plan gardé entier (≈ 2 400 jetons, un seul objectif).

## Boundaries & Constraints

**Always:** français simple, même forme que `docs/maintenance.md` ; seuls les faits vérifiés (commande lancée, résultat lu, essai fait) ; ce qui n'est pas fait est dit « non fait » et la ligne reste sans ✓ ; RM-13 et RM-14 (epic 6, Should) et les événements `anonymisation`, `envoi_refuse` déclarés « fonction non réalisée » ; dev contient une copie des données de prod depuis le 27 nov. 2026 : aucune donnée de demandeur, aucun email réel, aucun identifiant de projet ni secret dans un fichier du dépôt (dépôt public) ; toute action sur une base vise **dev** ; l'essai du dernier administrateur suit `docs/support.md` en remplaçant `.env.prod.local` par `.env.local`, avec date, heure de début et de fin et durée notées.

**Never:** aucune lecture ni écriture sur nova-prod ; aucun envoi sur GitHub, aucun commit ; aucune migration, aucun changement de code applicatif ; pas de tâche GitHub Actions (report existant) ; aucune fonction de l'epic 6 ; aucun mot de passe affiché dans un fichier ou dans le résumé.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Contrôle du journal | requête collée par Aurel dans l'éditeur SQL de dev | une ligne par événement : nombre, réalisé ou non ; clés de `details` hors liste : 0 ; valeurs égales à un email, nom, téléphone ou entreprise d'une demande : 0 | événement réalisé à 0 → le produire sur dev, relancer ; correspondance trouvée → examiner, ne rien cocher avant d'avoir compris |
| Dernier administrateur | administrateur de dev « sans accès » | secours créé par `creer-compte.ts`, mot de passe réinitialisé, administrateur reconnecté avec *Administration*, secours désactivé ; `compte_cree`, `mot_de_passe_reinitialise`, `compte_desactive` au journal | étape en échec → arrêt, cause notée, procédure corrigée |
| Test rouge ou fuite gitleaks | `npm run test`, `test:e2e`, `secrets` | rien n'est coché ; le défaut est signalé à Aurel | correction hors story si elle touche du code |

</frozen-after-approval>

## Code Map

- `_bmad-output/planning-artifacts/prds/prd-projet-ia-2026-11-08/addendum.md` §A -- tableaux A.0 à A.3 à cocher (« ✓ » + lien dans « Preuve attendue ») ; A.4 renvoie à A.2/A.3. Liens relatifs depuis ce dossier : `../../../../docs/…`, `../../../../tests/…`.
- `tests/regles/rm-01…rm-12-*.test.ts` -- une règle par fichier ; pas de fichier RM-13/14 (Should). `fr-12/13/14-*.test.ts` aussi présents.
- `tests/e2e/*.spec.ts` -- SM-1 (`parcours-sm1`), refus collaborateur et appels SQL directs (`administration`), saisie Téléphone, filtres, à traiter, doublons. Lus dans `.env.local` (`E2E_EMAIL`, `E2E_MOT_DE_PASSE`) ; application lancée par `npm run dev`.
- `package.json` -- `test`, `test:e2e`, `secrets` (`gitleaks git --redact --no-banner`, gitleaks 8.30.1 installé), `compte:creer`. `.gitleaks.toml` -- seule exception : empreintes du manifeste BMAD.
- `supabase/migrations/20261119090000_journal_technique.sql` -- 14 événements ; table illisible même par `service_role` : contrôle seulement par l'éditeur SQL du tableau de bord (la CLI `db dump` exige Docker, absent). Clés de `details` écrites par le code : `email`, `compte_id`, `motif`, `role`, `ancien_role`, `nouveau_role`, `auteur`, `reference`, `type`, `action`, `lecture`, `page`, `route`, `fichier`, `execution`, `taille_octets`.
- `docs/support.md` l. 163-184 -- procédure du dernier administrateur, « n'a pas été essayée » à remplacer par l'essai noté. `docs/maintenance.md` l. 105-123 -- dev copie de prod, pas de captures.
- `docs/README.md` -- sommaire, à compléter par les deux nouveaux documents.
- Git : 40 commits, `Co-Authored-By` Claude Opus 5.5 (38) et Claude Fable 5.2 (1) ; commit initial « BMAD (Claude Code + Codex) » ; BMAD 6.12.4 (`_bmad/_config/manifest.yaml`) ; tags v0.1.0 à v0.3.0 ; specs avec « Review Triage Log » dans `_bmad-output/implementation-artifacts/`.

## Tasks & Acceptance

**Execution:**
- [x] `tests/regles/couverture-regles.test.ts` -- vérifie qu'un fichier existe pour chaque RM réalisée (1 à 12) et qu'aucune n'est oubliée -- garde de SM-8.
- [x] `scripts/verification/journal.sql` -- requête en lecture seule (I/O, ligne 1), commentée, sans aucune donnée.
- [x] Vérifications -- `npm run lint`, `npm run test`, `npm run test:e2e`, `npm run secrets` ; noter date, version, nombres.
- [x] Essai du dernier administrateur sur dev, avec Aurel, une étape à la fois (matrice, ligne 2), puis contrôle du journal.
- [x] `docs/preuves-qualite.md` -- résultats : tests, gitleaks, journal (tableau des 14 événements), essais SM-5 et SM-6, essai du dernier administrateur, rappel des essais SM-4 (liens).
- [x] `docs/demarche-ia.md` -- outils, ce que l'IA a produit (PRD, UX, architecture, stories, code, tests, documents), vérifications (critères relus à l'écran par Aurel, revues, tests, essais réels), responsabilité du développeur.
- [x] `docs/support.md` -- essai noté dans la procédure (dev, date, durée, écarts) ; adaptation à dev expliquée.
- [x] `addendum.md` §A -- ✓ et lien sur chaque ligne prouvée.
- [x] `docs/README.md` -- lien vers les deux nouveaux documents.

**Acceptance Criteria:**
- Given `npm run test` et `npm run test:e2e`, when Aurel les lance, then tout est vert et chaque RM réalisée a son fichier dans `tests/regles/`.
- Given `npm run secrets`, when il analyse tout l'historique, then « no leaks found ».
- Given l'addendum §A, when Aurel le relit, then chaque ligne porte ✓ et un lien qui s'ouvre, ou dit pourquoi elle n'est pas cochée.
- Given `docs/demarche-ia.md`, when Aurel la lit, then elle trouve les outils, ce que l'IA a produit et comment c'est vérifié.

## Implementation Notes

- Construite dans la session principale (pas de sous-agent) : les essais demandaient de guider Aurel pas à pas.
- Fichiers : `tests/regles/couverture-regles.test.ts`, `scripts/verification/journal.sql`, `docs/preuves-qualite.md`, `docs/demarche-ia.md` (nouveaux) ; `docs/support.md`, `docs/README.md`, `addendum.md` §A, `deferred-work.md`.
- Résultats (29 nov. 2026, commit `c455012`) : lint et types sans erreur ; Vitest 113 fichiers / 2 540 tests ; Playwright 15/15 sur dev ; gitleaks 8.30.1, 40 commits, no leaks found.
- Journal (dev) : les 12 événements réalisés présents, après production sur dev de `connexion_bloquee` (6 essais, email fictif, script jetable hors dépôt), `erreur_inattendue` (`/essais/erreur`), et par Aurel de `role_modifie`, `compte_reactive`, `demande_supprimee` (NOVA-2026-0003, fictive). La requête met à part les valeurs qui sont aussi celles d'un compte interne (10 lignes : demandes d'essai déposées avec l'email d'un compte interne) ; sans cela, les contrôles 16 et 17 sortaient « à examiner » à tort.
- Essai du dernier administrateur : 9 h 27–9 h 43, puis 9 h 50–9 h 58. Écart : Aurel ne voulait pas toucher son compte (contrairement à la décision 2) ; la réinitialisation et la reconnexion ont visé le compte de secours, depuis le compte d'Aurel. Étape 5 mal comprise au premier passage → procédure précisée dans `support.md`.
- SM-5 : 25 s (dépôt NOVA-2026-0022 confirmé par la sortie du serveur). SM-6 : 7 s par la référence (deuxième mesure, confirmée par la sortie du serveur ; la première, 3 s, n'y apparaissait pas) ; 10 s par le nom, demande en tête de liste.
- Découverte : `next dev` affiche en clair les arguments des actions serveur, mots de passe compris (`logging.serverFunctions`, actif par défaut). Reporté (deferred-work), signalé à Aurel.
- `gitleaks dir` n'accepte qu'un chemin : lancé chemin par chemin sur les fichiers modifiés, aucun secret.
- Aucune capture (décision 3), aucune action sur nova-prod, aucun envoi.
- Validation d'Aurel (29 nov. 2026) : essai du dernier administrateur gardé « partiel » ; phrase non vérifiée sur la soutenance retirée de `demarche-ia.md` ; adresse de production ajoutée à la ligne « Accessible en ligne » de l'addendum ; `logging.serverFunctions: false` appliqué dans `next.config.ts` à sa demande (l'entrée ajoutée à `deferred-work.md` est retirée, les documents disent le réglage en place) ; commit local sur `main`, sans envoi.
- Tests après le réglage : lint, types, Vitest 114 fichiers / 2 544 tests verts. Playwright : aucun lancement complet vert (10/15, 14/15, 10/15), avec des échecs différents à chaque fois, tous par dépassement des 20 s d'attente ; 232 Mo de mémoire libre sur 4 Go pendant les essais ; chacun des 15 parcours a réussi au moins une fois avec le réglage (filtres : 2 sur 2 en le relançant seul). Le réglage ne change que l'affichage du terminal ; le lancement de 9 h 25, sur le même code d'application, était à 15/15. À relancer sur une machine moins chargée.

## Spec Change Log

## Review Triage Log

| # | Couche | Constat | Verdict | Preuve | Suite |
|---|--------|---------|---------|--------|-------|
| 1 | verif + edge | `cles_permises` sans `etape`, `code_base`, `compte_auth_supprime`, `profil_retabli` ; listes recopiées sans test | medium | `src/server/admin/index.ts` : `erreurImprevue` étale ces clés (15 et 14 usages) ; aucun test ne lit `journal.sql` | patch : clés ajoutées, `tests/verification/journal-sql.test.ts` (événements = `EVENEMENTS_JOURNAL`, clés lues dans les appels ; retirer `etape` le fait échouer) |
| 2 | edge | Pas de ligne pour un événement absent de la liste du contrôle | low | Jointure partant de la liste écrite | patch : ligne 19 |
| 3 | edge | `to_char` dans le fuseau de la session, colonne dite UTC | low | Le résultat du 29 nov. correspond à l'UTC (08:37 = 9 h 37 Paris), mais rien ne le garantit | patch : `at time zone 'UTC'` |
| 4 | edge | Email réduit à des espaces → `strpos(…, '')` compte tout | low | Contrainte SQL de longueur seule | patch : `btrim(d.email) <> ''` |
| 5 | edge | Email de demandeur contenu dans un email interne plus long | low | Cas improbable, correction ajoute des branches | rejeté |
| 6 | edge + blind | Contrôles 16/17 : valeurs entières, premier niveau, demandes supprimées, homonymes internes non signalés dans la preuve | medium | Résumé « aucune donnée de demandeur » sans réserve | patch : « Limites du contrôle » dans `preuves-qualite.md`, résumé nuancé, commentaire SQL |
| 7 | blind + edge | Essai FR-25 présenté comme réussi alors que le secours n'a jamais rendu l'accès à un administrateur bloqué | high | Réinitialisation faite par le compte d'Aurel, sur le secours ; son compte n'a jamais perdu l'accès | patch : « partiel » (résumé, `support.md`, addendum), ce qui est prouvé et ce qui ne l'est pas ; Aurel décide d'un essai complet |
| 8 | blind + edge | Adaptation dev de `support.md` limitée aux étapes 2-3 ; raison de l'étape 4 fausse | medium | Étapes 1, 4, 8 disent prod | patch |
| 9 | blind | Mots de passe lus par l'IA, aucune action demandée | medium | Sortie de `next dev` lue pour vérifier les étapes | patch : changer les mots de passe exposés (doc + message à Aurel) |
| 10 | blind | Démarche IA : données personnelles et « compris » absents | medium | NFR-14 dit « compris » ; dev contient des données réelles | patch : deux parties ajoutées, transmissions reconnues |
| 11 | blind | Démarche IA : « tout le dépôt », compte de commits périmé, `.agents/skills` oublié | low | Cahier des charges du client ; story 5.4 sera le 41ᵉ commit | patch |
| 12 | blind + edge | « Les 30 fiches en ont un » alors que celle de la 5.4 est vide | low | Vrai après ce tri | patch : « Chaque fiche en a un, rempli » |
| 13 | blind + edge | Tests dits « sur le commit `c455012` » ; gitleaks ne couvre pas les fichiers de la story | low | Fichiers non commités inclus dans le compte | patch : formulation exacte, analyse fichier par fichier notée, relancer après commit |
| 14 | blind | Comptes du journal (2, 4, 3) et origine prod/dev non expliqués | low | Double réinitialisation dans la sortie du serveur ; journal remplacé par celui de prod le 27 nov. | patch : partie « D'où viennent les lignes » |
| 15 | blind | NOVA-2026-0003 venue de prod ? NOVA-2026-0020 réelle ? | false | 0003 déposée le 27 nov. à 10 h 14 par le test 2.2, après la restauration de 9 h 55 ; 0020 créée par le parcours SM-1 du 29 nov. (sortie du serveur) | rejeté ; origine précisée dans le document |
| 16 | blind | SM-6 : mesure de 3 s écartée absente, ordre, recherche par le nom non prouvée | low | Spec seule mentionnait les 3 s | patch : trois lignes dans l'ordre, nom « partiel » |
| 17 | blind | `[AJOUT]` : priorité *Normale* (RM-1) réalisée en partie | low | `rm-01` la teste | patch |
| 18 | blind | ✓ sur des lignes partielles (adresse HTTPS absente, tags sans lien) | low | Adresse non écrite dans le dépôt | patch : « Accessible en ligne » à compléter, `git tag` |
| 19 | edge + blind | `couverture-regles` : `process.cwd()`, fichiers mal nommés, `.tsx`, fichier sans test | low | Corrections directes | patch : chemin du fichier, contrôle des noms, extension, présence d'un `it(` |
| 20 | blind | Spec Change Log vide malgré l'écart à la décision 2 | — | La correction consiste à modifier la fiche de cette story | rejeté (écart noté dans Implementation Notes et dans les documents) |

## Verification

**Commands:**
- `npm run lint`, `npm run test`, `npm run test:e2e`, `npm run secrets` -- expected: aucune erreur, « no leaks found ».

**Manual checks (if no CLI):**
- Chaque lien relatif ajouté (addendum, `docs/`) pointe vers un fichier ou un titre existant (contrôle par script).
- Aucun email réel, identifiant de projet ou mot de passe dans les fichiers modifiés (`git diff` relu).
