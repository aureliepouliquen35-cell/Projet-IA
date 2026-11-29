-- Contrôle du journal technique avant le rendu (story 5.4, AD-13, NFR-6).
--
-- À coller dans l'éditeur SQL du tableau de bord Supabase (SQL Editor) du
-- projet **dev**, puis Run. Mode d'emploi : docs/preuves-qualite.md.
--
-- La requête ne fait que lire : aucun insert, update ni delete. Elle
-- n'affiche que des nombres et des noms de clés, jamais une valeur : on peut
-- recopier son résultat sans recopier de donnée personnelle.
--
-- Une ligne par contrôle :
--   1. chaque événement de la liste fermée (AD-13) : nombre de lignes et
--      date de la plus récente (UTC). « manque » : aucune ligne alors que la
--      fonction est réalisée. « non réalisé » : la fonction relève de
--      l'epic 6 (Should) ;
--   2. clés de `details` hors de la liste écrite par le code : doit valoir 0 ;
--   3. valeurs de `details` identiques au nom, à l'email, au téléphone ou à
--      l'entreprise d'une demande : doit valoir 0 ;
--   4. lignes dont `details` contient l'email d'une demande : doit valoir 0 ;
--   5. pour information : lignes écartées des contrôles 3 et 4 parce que la
--      valeur est aussi l'email ou le nom d'un compte interne (permis par
--      AD-13 ; arrive quand un collègue dépose une demande d'essai avec son
--      propre email).
--   6. événements présents dans le journal mais absents de la liste
--      ci-dessous : doit valoir 0 (sinon, ajoutez-les à cette requête).
-- Les listes d'événements et de clés doivent suivre le code :
-- tests/verification/journal-sql.test.ts le vérifie.
-- Limites : les contrôles 3 et 4 comparent des valeurs entières (nom,
-- téléphone, entreprise) et cherchent l'email dans le texte ; ils ne voient
-- que les clés du premier niveau de `details`.
-- Les contrôles 3 et 4 ne voient que les demandes encore en base : une
-- demande supprimée n'y est plus (le journal ne garde que sa référence).

with evenements(ordre, evenement, realise) as (
  values
    (1, 'connexion_reussie', true),
    (2, 'connexion_echouee', true),
    (3, 'connexion_bloquee', true),
    (4, 'compte_cree', true),
    (5, 'role_modifie', true),
    (6, 'compte_desactive', true),
    (7, 'compte_reactive', true),
    (8, 'mot_de_passe_reinitialise', true),
    (9, 'demande_supprimee', true),
    (10, 'anonymisation', false),
    (11, 'parametres_modifies', true),
    (12, 'envoi_refuse', false),
    (13, 'erreur_inattendue', true),
    (14, 'sauvegarde_reussie', true)
),
comptes as (
  select evenement, count(*) as lignes, max(date_creation) as derniere
  from public.journal_technique
  group by evenement
),
cles_permises(cle) as (
  values
    ('email'), ('compte_id'), ('motif'), ('role'), ('ancien_role'),
    ('nouveau_role'), ('auteur'), ('reference'), ('type'), ('action'),
    ('lecture'), ('page'), ('route'), ('fichier'), ('execution'),
    ('taille_octets'), ('etape'), ('code_base'), ('compte_auth_supprime'),
    ('profil_retabli')
),
evenements_hors_liste as (
  select distinct j.evenement
  from public.journal_technique j
  where j.evenement not in (select evenement from evenements)
),
cles_hors_liste as (
  select distinct k.cle
  from public.journal_technique j
  cross join lateral jsonb_object_keys(j.details) as k(cle)
  where k.cle not in (select cle from cles_permises)
),
comptes_internes as (
  select lower(btrim(p.email)) as valeur from public.profils p
  union
  select lower(btrim(p.nom)) from public.profils p
),
toutes_donnees_demandeurs as (
  select distinct lower(btrim(x.valeur)) as valeur
  from public.demandes d
  cross join lateral (values (d.nom), (d.email), (d.telephone), (d.entreprise)) as x(valeur)
  where x.valeur is not null and btrim(x.valeur) <> ''
),
donnees_demandeurs as (
  select valeur from toutes_donnees_demandeurs
  where valeur not in (select valeur from comptes_internes)
),
emails_demandeurs as (
  select distinct lower(btrim(d.email)) as valeur
  from public.demandes d
  where btrim(d.email) <> ''
    and lower(btrim(d.email)) not in (select valeur from comptes_internes)
),
valeurs_identiques as (
  select count(*) as lignes
  from public.journal_technique j
  where exists (
    select 1
    from jsonb_each_text(j.details) as e(cle, valeur)
    join donnees_demandeurs dd on dd.valeur = lower(btrim(e.valeur))
  )
),
emails_contenus as (
  select count(*) as lignes
  from public.journal_technique j
  where exists (
    select 1
    from emails_demandeurs ed
    where strpos(lower(j.details::text), ed.valeur) > 0
  )
),
ecartees_comptes_internes as (
  select count(*) as lignes
  from public.journal_technique j
  where exists (
    select 1
    from jsonb_each_text(j.details) as e(cle, valeur)
    join toutes_donnees_demandeurs t on t.valeur = lower(btrim(e.valeur))
    where t.valeur in (select valeur from comptes_internes)
  )
)
select
  e.ordre as n,
  'Événement ' || e.evenement as controle,
  coalesce(c.lignes, 0)::text as resultat,
  to_char(c.derniere at time zone 'UTC', 'YYYY-MM-DD HH24:MI') as plus_recente_utc,
  case
    when not e.realise then 'non réalisé (epic 6)'
    when coalesce(c.lignes, 0) > 0 then 'ok'
    else 'manque'
  end as verdict
from evenements e
left join comptes c using (evenement)
union all
select
  15,
  'Clés de details hors liste',
  (select count(*) from cles_hors_liste)::text
    || coalesce(' : ' || (select string_agg(cle, ', ' order by cle) from cles_hors_liste), ''),
  null,
  case when (select count(*) from cles_hors_liste) = 0 then 'ok' else 'à examiner' end
union all
select
  16,
  'Valeurs identiques à une donnée de demandeur',
  (select lignes from valeurs_identiques)::text,
  null,
  case when (select lignes from valeurs_identiques) = 0 then 'ok' else 'à examiner' end
union all
select
  17,
  'Lignes contenant l''email d''une demande',
  (select lignes from emails_contenus)::text,
  null,
  case when (select lignes from emails_contenus) = 0 then 'ok' else 'à examiner' end
union all
select
  18,
  'Lignes écartées : valeur d''un compte interne',
  (select lignes from ecartees_comptes_internes)::text,
  null,
  'information'
union all
select
  19,
  'Événements absents de la liste du contrôle',
  (select count(*) from evenements_hors_liste)::text
    || coalesce(' : ' || (select string_agg(evenement, ', ' order by evenement) from evenements_hors_liste), ''),
  null,
  case when (select count(*) from evenements_hors_liste) = 0 then 'ok' else 'à ajouter au contrôle' end
order by n;
