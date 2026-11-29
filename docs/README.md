# Documentation d'exploitation de Nova Services

Ces cinq documents permettent à une autre personne que le développeur de mettre en ligne, maintenir et dépanner Nova Services. Ils sont écrits en français simple, avec des pas à pas numérotés. Ce qui n'a pas encore été essayé en vrai est dit « non essayé ».

| Document | Pour qui | Ce qu'il contient |
|---|---|---|
| [Déploiement](deploiement.md) | La personne qui publie : en général le développeur (niveau 2), sinon son suppléant nommé par Nova | **Publier une nouvelle version**, pas à pas. Puis la mise en place, faite une seule fois : installation, mise en ligne sur Vercel, sauvegarde de nuit. |
| [Maintenance](maintenance.md) | Niveau 2 | Restaurer une sauvegarde, vérifier chaque mois la sauvegarde, revenir à la version précédente, consulter le journal technique, mettre à jour. |
| [Support](support.md) | Niveaux 1 et 2 | Ce que fait le niveau 1 (administratrice Nova) et le niveau 2 (développeur), quand et comment passer la main, et le plan en cas d'indisponibilité. |
| [Sécurité et accès](securite-acces.md) | Niveaux 1 et 2 | Qui a accès à quoi, gestion des comptes, gestion des secrets (où ils sont, comment les changer, que faire en cas de fuite). |
| [Protection des données personnelles](donnees-personnelles.md) | Niveau 1 et Nova | Données enregistrées, finalité, hébergement, durées de conservation, droits des personnes, suppression d'une demande, règle d'anonymisation. |

Deux notes complètent ces documents :

- [Preuves de qualité](preuves-qualite.md) : tests, recherche de secrets, contrôle du journal, essais chronométrés et essais des procédures, avec leur date et leur résultat ;
- [Démarche IA](demarche-ia.md) : les outils d'IA utilisés, ce qu'ils ont produit et comment c'est vérifié.

Le besoin de départ est dans le [cahier des charges](cahier-des-charges-nova-services.md).

Les personnes du support (Sophie Martin pour le niveau 1, « le développeur » pour le niveau 2, et son suppléant) et leurs adresses en `…@nova-services.example` sont **fictives**. Le dépôt est public : aucun de ces documents ne contient de secret, d'identifiant de projet ou de donnée réelle.
