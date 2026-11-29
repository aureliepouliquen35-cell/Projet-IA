# Démarche IA

Le cahier des charges demande une démarche assistée par l'intelligence artificielle, et que le code produit soit compris, vérifié et testé (NFR-14). Cette note dit quels outils ont été utilisés, ce que l'IA a produit et comment c'est vérifié. **Le développeur reste responsable de la solution finale.**

## Outils utilisés

| Outil | Rôle |
|---|---|
| **Claude Code** (Anthropic), dans VS Code | Assistant qui lit le dépôt, écrit le code, les tests et les documents, et lance les commandes (tests, migrations sur dev) avec l'accord du développeur. Les commits portent la mention `Co-Authored-By` du modèle utilisé : avant le commit de la story 5.4, Claude Opus 5.5 sur 38 commits et Claude Fable 5.2 sur 1, sur 40 en tout. |
| **Méthode BMAD** (version 6.12.4), installée dans le dépôt (`_bmad/`, avec ses compétences dans `.claude/skills/` pour Claude Code et `.agents/skills/` pour Codex) | Cadre de travail en étapes, joué par l'IA : PRD, conception UX, architecture, découpage en epics et stories, puis construction de chaque story avec une relecture. Le commit initial l'installe pour Claude Code et pour Codex ; seul Claude Code apparaît dans l'historique des commits. |
| **Outils de vérification**, sans IA | Vitest et Playwright (tests), ESLint et TypeScript (règles de code et types), gitleaks (secrets). |

## Ce que l'IA a produit

Tout le dépôt a été rédigé avec l'IA, à partir des consignes et des décisions du développeur, sauf le [cahier des charges](cahier-des-charges-nova-services.md), document du client conservé tel quel, et le squelette Next.js du commit initial :

- **Planification**, dans [`_bmad-output/planning-artifacts/`](../_bmad-output/planning-artifacts/) : le [PRD](../_bmad-output/planning-artifacts/prds/prd-projet-ia-2026-11-08/prd.md) et son addendum, la conception UX ([DESIGN.md](../_bmad-output/planning-artifacts/ux-designs/ux-projet-ia-2026-11-08/DESIGN.md), [EXPERIENCE.md](../_bmad-output/planning-artifacts/ux-designs/ux-projet-ia-2026-11-08/EXPERIENCE.md)), l'[architecture](../_bmad-output/planning-artifacts/architecture/architecture-projet-ia-2026-11-08/architecture.md), les [epics et stories](../_bmad-output/planning-artifacts/epics.md). Chaque document a été validé par le développeur, et ses hypothèses sont listées et confirmées une à une (PRD §12, architecture §11).
- **Une fiche par story** (30 stories, epics 1 à 5), dans [`_bmad-output/implementation-artifacts/`](../_bmad-output/implementation-artifacts/) : intention, limites, cas particuliers, fichiers touchés, critères d'acceptation, et le compte rendu de la relecture.
- **Le code** : application Next.js, migrations SQL (tables, règles d'accès, fonctions), scripts d'installation, de sauvegarde et de restauration.
- **Les tests** : tests Vitest (dont un fichier par règle métier dans `tests/regles/`) et parcours Playwright.
- **La documentation d'exploitation** (les cinq documents de [`docs/`](README.md)), les [preuves de qualité](preuves-qualite.md) et cette note.

## Comment c'est vérifié

1. **Avant d'écrire** : pour chaque story, l'IA rédige une fiche à partir du PRD, de l'UX et de l'architecture. Le développeur tranche les questions ouvertes, puis approuve la fiche. Ses décisions y sont écrites, avec leur date.
2. **Pendant** : l'IA lance les tests, les règles de code et les types. Une story n'avance pas tant qu'ils ne sont pas verts.
3. **Relecture** : chaque story est relue par plusieurs relecteurs IA indépendants, qui ne voient pas le raisonnement de celui qui a écrit le code. L'un lit le changement sans contexte, un autre cherche les cas limites, un autre vérifie les critères d'acceptation. Chaque remarque est classée (corrigée, reportée ou rejetée, avec sa raison) dans le tableau « Review Triage Log » de la fiche. Chaque fiche en a un, rempli. Ce qui est reporté est noté dans [`deferred-work.md`](../_bmad-output/implementation-artifacts/deferred-work.md).
4. **Vérification à l'écran par le développeur** : l'application est lancée sur dev, et le développeur vérifie lui-même les critères d'acceptation à l'écran **avant** tout commit. Le commit (message en français, `type: description`) garde la trace de la story intégrée.
5. **Essais réels** : la restauration d'une sauvegarde, le retour à la version précédente, la procédure du dernier administrateur et les essais chronométrés SM-5 et SM-6 ont été faits pour de vrai, puis notés avec leur date et leur durée ([`preuves-qualite.md`](preuves-qualite.md)).
6. **Garde-fous automatiques** : un test par règle métier, avec un test qui vérifie qu'aucune règle réalisée n'est oubliée ; gitleaks sur tout l'historique ; une règle ESLint qui limite l'usage de la clé secrète.

## Comprendre ce que l'IA a produit

Le cahier des charges demande aussi que le code soit **compris**. Pour cela :

- chaque fiche de story explique en français simple ce qui change, pourquoi, et quels fichiers sont touchés ; le développeur la lit et l'approuve avant toute écriture de code ;
- à la fin de chaque story, l'IA résume ce qu'elle a fait, sans jargon, puis donne la liste des critères à vérifier à l'écran ;
- les règles importantes sont rangées à un seul endroit et numérotées (RM-n dans le PRD, AD-n dans l'architecture), et le code les cite : on peut remonter d'une ligne de code à la règle qu'elle applique.

## Données personnelles et IA

Depuis le 27 novembre 2026, dev contient une copie des vraies données de prod. Les consignes suivies avec l'IA :

- les commandes et requêtes de contrôle lancées par l'IA ou pour elle n'affichent que des nombres, jamais le contenu des demandes (par exemple [`journal.sql`](../scripts/verification/journal.sql)) ;
- aucune capture d'écran des données de dev n'est rangée dans le dépôt ;
- l'IA n'agit jamais sur prod.

Ces consignes ne sont pas garanties par un outil. Pendant les essais, des captures de l'écran d'administration et la sortie du terminal de `next dev` (qui affichait alors les mots de passe tapés) ont été montrées à l'IA : des emails de comptes internes et des mots de passe de dev ont donc été transmis au fournisseur de l'IA. Les mots de passe concernés sont à changer ([`preuves-qualite.md`](preuves-qualite.md#essai--le-dernier-administrateur-na-plus-accès-)).

## Limites et vigilance

- L'IA se trompe parfois, et avec assurance : formulations ambiguës, cas oubliés, faits non vérifiés. C'est pourquoi chaque fait d'exploitation (région, durée, résultat d'un essai) est vérifié avant d'être écrit, et ce qui n'a pas été essayé est dit « non essayé ».
- Les relecteurs sont aussi des IA. Ils réduisent les erreurs sans les supprimer : la vérification à l'écran et les essais réels restent faits par le développeur.
- Les actions sur la production (migrations, envoi sur GitHub, retour arrière) sont lancées ou validées par le développeur lui-même, jamais par l'IA seule.
