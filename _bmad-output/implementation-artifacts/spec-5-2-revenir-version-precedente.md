---
title: 'Story 5.2 — Revenir à la version précédente en moins de 15 minutes'
type: 'feature'
created: '2026-11-27'
status: 'done'
baseline_commit: '0088a2201dd3a56dace7bad85d29a861a8acd0cd'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Aucune procédure écrite ni éprouvée ne permet de remettre en ligne la version précédente après une mise en production ratée (NFR-5, SM-4). `docs/deploiement.md` (l. 257) se contente d'annoncer Instant Rollback « pour l'epic 5 ».

**Approach:** Une partie « Revenir à la version précédente » dans `docs/maintenance.md` : quand revenir en arrière (et quand restaurer plutôt), Instant Rollback de Vercel pas à pas, vérification du numéro dans le menu, retour à la version récente après l'essai, règle des migrations, tableau « Essais de retour arrière » (date, durée, versions, résultat). Aurel fait l'essai réel en production et note la date et la durée.

**Décisions d'Aurel (27 nov. 2026) :**
1. Passage à la version **0.3.0** dans cette story (`package.json`, `package-lock.json`) : la production actuelle (epics 3, 4, story 5.1) affiche encore v0.2.0. Aurel publie v0.3.0 selon `deploiement.md`, puis fait l'essai : le menu passe de v0.3.0 à v0.2.0, puis revient à v0.3.0.
2. Plan gardé entier (≈ 2 300 jetons, un seul objectif).

## Boundaries & Constraints

**Always:** AD-17 (production = `main`, tag `vX.Y.Z` = `version` de `package.json` = « Version vX.Y.Z » du menu ; Instant Rollback, offre Hobby : seulement le déploiement de production **immédiatement précédent** ; plus loin = redéployer un ancien tag) ; AD-16 (migration compatible avec la version précédente : on ajoute d'abord, on retire dans une version suivante ; jamais de retouche à la main de la base de prod ; une correction de base se fait par une **nouvelle** migration, dev puis prod) ; un retour arrière ne touche jamais la base ni ses données ; AD-15 (aucun secret dans le dépôt ni la conversation) ; dire que les variables d'environnement d'un déploiement sont figées (Instant Rollback ne reconstruit rien) et qu'après un retour arrière, les envois sur `main` ne passent plus en production tant qu'on n'est pas revenu ; durée mesurée de l'ouverture de la procédure jusqu'au numéro vu dans le menu ; textes en français simple, même ton que la partie « Restaurer une sauvegarde ».

**Never:** reste de `maintenance.md` (mises à jour, journal) et autres documents (5.3) ; nouvelle migration, nouvel écran ou changement de l'application ; envoi sur GitHub, tag, action sur Vercel ou commit par l'agent ; nouvelle dépendance npm.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Retour normal | version récente en ligne, précédente déjà passée en production | précédente en ligne en quelques secondes, menu « Version v<précédente> » | N/A |
| Revenir plus loin | la version voulue n'est pas l'immédiatement précédente | la doc dit : redéployer l'ancien tag, et vérifier d'abord la compatibilité de la base | N/A |
| Version annulée avec migration compatible | migration additive | retour arrière seul, base laissée telle quelle ; la migration reste, la version corrigée la réutilise | N/A |
| Migration incompatible ou fautive | ancienne version cassée par la base, ou la migration elle-même abîme | nouvelle migration corrective (dev puis prod) ; restauration seulement si des données sont perdues ; jamais de retouche à la main | N/A |
| Après le retour | un envoi sur `main` | ne passe pas en production : revenir (bouton *Manage* / promotion) une fois la correction prête | N/A |

</frozen-after-approval>

## Code Map

- `docs/maintenance.md` -- l. 3 (« retour à la version précédente … viendra ») à mettre à jour ; ajouter la partie après « Restaurer une sauvegarde », en reprenant sa forme (pas à pas numéroté, tableau des essais).
- `docs/deploiement.md` -- l. 257 : remplacer l'annonce par un lien vers la nouvelle partie ; l. 255 (« Pour une version suivante ») : ajouter « migrations sur prod avant l'envoi » avec lien vers la règle des migrations. Ne rien réécrire d'autre (5.3).
- `src/components/interne/menu-lateral.tsx` l. 43, `src/shared/messages.ts` l. 212 -- numéro affiché = `package.json` ; ne pas modifier.
- `tests/liste/menu-lateral.test.tsx`, `tests/socle/mise-en-ligne.test.ts` -- suivent `package.json`, aucun numéro écrit en dur.
- `supabase/migrations/` -- après `v0.2.0` : seules des fonctions créées après v0.2.0 sont supprimées (`modifier_compte(uuid,uuid,boolean)`, `modifier_categorie(uuid,text)`) ; `lire_demande` et `modifier_parametres` remplacées à signature égale ; une contrainte ajoutée sur `categories` : l'application v0.2.0 reste compatible avec la base actuelle.
- Tags existants : `v0.1.0` (dd61ce7), `v0.2.0` (f3d21ac) ; `origin/main` = bf9db39.

## Tasks & Acceptance

**Execution:**
- [x] `docs/maintenance.md` -- partie « Revenir à la version précédente » : quand (défaut de l'application après une mise en production) et quand pas (données abîmées → restauration) ; avant de commencer (chronomètre, version affichée) ; Instant Rollback pas à pas ; vérifier le menu et un parcours rapide ; ce qui se passe ensuite (envois bloqués, variables figées) ; revenir à la version récente ; revenir plus loin (ancien tag) ; « La version annulée a modifié la base » ; messages ou situations possibles ; tableau « Essais de retour arrière » ; introduction (l. 3) mise à jour.
- [x] `docs/deploiement.md` -- lien à la place de l'annonce (l. 257) ; étape migrations dans « Pour une version suivante ».
- [x] `package.json`, `package-lock.json` -- `version` 0.2.0 → 0.3.0 (racine du verrou et `packages[""]`), rien d'autre.
- [x] `docs/maintenance.md` -- pas à pas de l'essai v0.3.0 → v0.2.0 → v0.3.0 (prérequis : v0.3.0 publiée et taguée selon `deploiement.md`).

**Acceptance Criteria:**
- Given deux versions taguées en production, when Aurel suit la procédure de `docs/maintenance.md`, then la version précédente est en ligne en moins de 15 minutes et le menu affiche son numéro.
- Given cet essai réel, when Aurel ouvre `docs/maintenance.md`, then la date et la durée mesurée y sont notées.
- Given une version qui a modifié la base, when Aurel lit la procédure, then elle dit quoi faire de la migration.

## Implementation Notes

- Fichiers touchés : `docs/maintenance.md` (nouvelle partie « Revenir à la version précédente », étapes 1 à 8, situations possibles, tableau des essais), `docs/deploiement.md` (l. 255 et 257), `package.json` et `package-lock.json` (0.3.0).
- Audit de la matrice : ses lignes décrivent le contenu de la procédure écrite, pas un comportement du code ; elles sont vérifiées à la relecture du texte (et par l'essai réel d'Aurel), aucun test automatique ne s'y applique. Les tests existants (`tests/liste/menu-lateral.test.tsx`, `tests/socle/mise-en-ligne.test.ts`) suivent `package.json` et couvrent le passage à 0.3.0.
- Tests sous Git Bash : « Vitest failed to find the runner » (casse de la lettre de lecteur `c:` / `C:`), y compris sans la modification ; lancés depuis PowerShell dans `C:\Projets\projet-ia`, ils tournent. Échecs ponctuels des tests de scripts shell sous charge parallèle (mémoire de bash), verts un par un : préexistant.

## Spec Change Log

## Review Triage Log

| # | Couche | Constat | Verdict | Preuve | Suite |
|---|--------|---------|---------|--------|-------|
| 1 | blind + edge | Étapes 1.4 et 7 : migrations comparées entre deux tags, alors que le déploiement précédent n'est pas forcément un tag (`v0.3.0 v0.3.0` → rien, à tort) | medium | Règle 2 de la partie elle-même ; commande l. 138 du diff | patch : comparer les commits notés |
| 2 | blind | Étape 8 « La base est compatible » : raisonne sur v0.2.0..HEAD au lieu du déploiement qui revient (bf9db39, mêmes migrations) ; argument « même signature » faible (`lire_demande` renvoie du jsonb) | low | Aucune migration dans ce changement ; `origin/main` = bf9db39 | patch : bonne plage, commande |
| 3 | blind + edge | Étape 6 : `git restore` sur `.` sans exclure `_bmad`, `_bmad-output`, `.claude`, `.agents`, `AGENTS.md` | high | Pathspec du diff l. 118 ; 14 fichiers de plans changés depuis v0.2.0 | patch : exclusions, `git fetch --tags` |
| 4 | blind | Étape 6 : rien pour repartir du code récent avant de corriger | medium | Texte de l'étape 6, point 5 | patch : `git revert` du commit |
| 5 | blind + edge | Étape 6 : pas de `npm ci` après retour du verrou | low | Point 3 enchaîne sur les vérifications | patch |
| 6 | blind | Objectif de 15 min présenté pour toute la procédure | low | Phrase « Le but » | patch : étapes 1 à 3 |
| 7 | blind + edge | « La deuxième ligne » : peut être un échec, un annulé ou un *Redeploy* du même commit ; `git show` sans `git fetch` | medium | Étape 1, point 3 | patch |
| 8 | blind | Après l'essai, rien ne fait corriger l'étape 5 avec le chemin qui a marché | low | Étape 8, points 3-5 | patch |
| 9 | blind | Étape 1 : accès Vercel (double authentification) et, en vrai incident, prévenir les collègues | low | Absents de l'étape 1 | patch |
| 10 | blind | « Avant l'essai » ne vérifie pas que prod a toutes les migrations (epics 3-4 envoyés avant la règle) | low | Prérequis renvoie seulement à `deploiement.md` | patch : `migration list --remote` |
| 11 | blind | `deploiement.md` l. 255 : nouvelle étape enfouie dans une phrase longue | low | Diff l. 10 | patch : liste numérotée |
| 12 | blind | Étape 7 cas 2 : compatibilité avec la version récente et retrait à replanifier non dits | low | Texte du cas 2 | patch |
| 13 | blind | Double départ du chronomètre (étape 8 point 1 et étape 1 point 1) | low | Les deux points | patch |
| 14 | edge | Commandes de l'étape 6 lancées hors de la racine du dépôt | low | Toutes les commandes de la doc supposent la racine | rejeté (`git fetch --tags` repris en 3) |
| 15 | edge | Tableau des essais encore « À faire » : critère 2 non rempli | false | Voulu : l'essai réel est fait par Aurel (comme 5.1, ligne 18) | rejeté (à faire par Aurel) |
| 16 | verif | Aucun manque de vérification | — | — | — |

## Design Notes

- Vercel (docs lues le 27 nov. 2026) : Instant Rollback depuis la tuile *Production Deployment* de la page du projet, ou *Deployments* › « … » › *Instant Rollback* ; *Continue* puis *Confirm Rollback* ; immédiat, sans reconstruction. Ensuite, « auto-assignment of production domains » désactivé ; retour par le bouton *Manage* de la tuile (ou `vercel promote`). Disponibilité de *Manage* sur Hobby non confirmée par la doc : la procédure le signale et Aurel le vérifie pendant l'essai.
- Le déploiement « précédent » est celui du dernier envoi sur `main` avant la version en cause, pas forcément le commit du tag : d'où l'intérêt de changer de version à chaque mise en production.

## Verification

**Commands:**
- `npm run test`, `npm run lint`, `npx tsc --noEmit`, `npm run secrets` -- expected: aucune erreur.

**Manual checks:**
- Liens internes de `maintenance.md` et `deploiement.md` valides ; Aurel fait l'essai réel et remplit le tableau.
