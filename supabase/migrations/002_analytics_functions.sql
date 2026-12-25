-- Statistiques de visite : fonctions de calcul du tableau de bord.
-- À exécuter dans l'éditeur SQL de Supabase, après 001_analytics_events.sql.
-- Peut être relancé sans risque (create or replace).
--
-- p_from nul = depuis le début. p_filters : objet JSON dont les clés sont des colonnes
-- (source, country, city, path, device, browser, os, lang, network) ; une clé absente ne filtre pas.
-- Les jours sont ceux de Douala (Africa/Douala, UTC+1).

create or replace function public.analytics_match(e public.events, p_filters jsonb)
returns boolean
language sql stable
set search_path = ''
as $$
  select (p_filters ->> 'source' is null or e.source = p_filters ->> 'source')
     and (p_filters ->> 'country' is null or e.country = p_filters ->> 'country')
     and (p_filters ->> 'city' is null or e.city = p_filters ->> 'city')
     and (p_filters ->> 'path' is null or e.path = p_filters ->> 'path')
     and (p_filters ->> 'device' is null or e.device = p_filters ->> 'device')
     and (p_filters ->> 'browser' is null or e.browser = p_filters ->> 'browser')
     and (p_filters ->> 'os' is null or e.os = p_filters ->> 'os')
     and (p_filters ->> 'lang' is null or e.lang = p_filters ->> 'lang')
     and (p_filters ->> 'network' is null or e.network = p_filters ->> 'network');
$$;

-- Visiteurs = empreintes distinctes. L'empreinte change chaque jour : c'est la somme des visiteurs de chaque jour.
create or replace function public.analytics_kpis(p_from timestamptz, p_filters jsonb)
returns table (visitors bigint, pageviews bigint, avg_duration_ms numeric, cv_downloads bigint)
language sql stable
set search_path = ''
as $$
  select count(distinct e.visitor_hash),
         count(*) filter (where e.type = 'pageview'),
         avg(e.duration_ms) filter (where e.type = 'pageview' and e.duration_ms is not null),
         count(*) filter (where e.type = 'click' and e.name = 'cv_download')
  from public.events e
  where (p_from is null or e.created_at >= p_from)
    and public.analytics_match(e, coalesce(p_filters, '{}'::jsonb));
$$;

-- Une ligne par jour, jours sans visite inclus à zéro.
create or replace function public.analytics_daily(p_from timestamptz, p_filters jsonb)
returns table (day date, visitors bigint, pageviews bigint)
language sql stable
set search_path = ''
as $$
  with bounds as (
    select coalesce(
             (p_from at time zone 'Africa/Douala')::date,
             (select min((ev.created_at at time zone 'Africa/Douala')::date) from public.events ev),
             (now() at time zone 'Africa/Douala')::date
           ) as d0,
           (now() at time zone 'Africa/Douala')::date as d1
  ),
  days as (
    select gs::date as day
    from bounds, generate_series(bounds.d0::timestamp, bounds.d1::timestamp, interval '1 day') as gs
  ),
  agg as (
    select (e.created_at at time zone 'Africa/Douala')::date as day,
           count(distinct e.visitor_hash) as visitors,
           count(*) filter (where e.type = 'pageview') as pageviews
    from public.events e
    where (p_from is null or e.created_at >= p_from)
      and public.analytics_match(e, coalesce(p_filters, '{}'::jsonb))
    group by 1
  )
  select d.day, coalesce(a.visitors, 0)::bigint, coalesce(a.pageviews, 0)::bigint
  from days d
  left join agg a on a.day = d.day
  order by d.day;
$$;

-- Classement selon une dimension. 'outbound' : cibles des clics sortants, comptés dans pageviews.
create or replace function public.analytics_breakdown(p_from timestamptz, p_filters jsonb, p_dimension text, p_limit int)
returns table (value text, visitors bigint, pageviews bigint)
language sql stable
set search_path = ''
as $$
  select v.value,
         count(distinct v.visitor_hash) as visitors,
         count(*) filter (where v.counted) as pageviews
  from (
    select case p_dimension
             when 'source' then e.source
             when 'country' then e.country
             when 'city' then e.city
             when 'path' then e.path
             when 'device' then e.device
             when 'browser' then e.browser
             when 'os' then e.os
             when 'lang' then e.lang
             when 'network' then e.network
             when 'outbound' then e.target
           end as value,
           e.visitor_hash,
           case when p_dimension = 'outbound' then true else e.type = 'pageview' end as counted
    from public.events e
    where (p_from is null or e.created_at >= p_from)
      and public.analytics_match(e, coalesce(p_filters, '{}'::jsonb))
      and (p_dimension <> 'outbound' or (e.type = 'click' and e.name = 'outbound'))
  ) v
  where v.value is not null
  group by v.value
  order by visitors desc, pageviews desc, v.value
  limit greatest(coalesce(p_limit, 10), 0);
$$;

-- Bulles de la carte : par ville et pays, coordonnées moyennes. Sans coordonnées : exclu.
create or replace function public.analytics_map(p_from timestamptz, p_filters jsonb)
returns table (city text, country text, lat double precision, lon double precision, visitors bigint)
language sql stable
set search_path = ''
as $$
  select coalesce(e.city, 'Ville inconnue'),
         e.country,
         avg(e.lat),
         avg(e.lon),
         count(distinct e.visitor_hash)
  from public.events e
  where e.lat is not null
    and e.lon is not null
    and (p_from is null or e.created_at >= p_from)
    and public.analytics_match(e, coalesce(p_filters, '{}'::jsonb))
  group by coalesce(e.city, 'Ville inconnue'), e.country
  order by 5 desc;
$$;

create or replace function public.analytics_article(p_path text, p_from timestamptz)
returns table (readers bigint, avg_duration_ms numeric, avg_scroll_pct numeric)
language sql stable
set search_path = ''
as $$
  select count(distinct e.visitor_hash),
         avg(e.duration_ms) filter (where e.duration_ms is not null),
         avg(e.scroll_pct) filter (where e.scroll_pct is not null)
  from public.events e
  where e.type = 'pageview'
    and e.path = p_path
    and (p_from is null or e.created_at >= p_from);
$$;

-- Points du bouton « Rejouer » : les p_limit pages vues les plus récentes, dans l'ordre chronologique.
create or replace function public.analytics_replay(p_from timestamptz, p_filters jsonb, p_limit int)
returns table (t timestamptz, city text, lat double precision, lon double precision)
language sql stable
set search_path = ''
as $$
  select r.t, r.city, r.lat, r.lon
  from (
    select e.created_at as t, coalesce(e.city, 'Ville inconnue') as city, e.lat, e.lon
    from public.events e
    where e.type = 'pageview'
      and e.lat is not null
      and e.lon is not null
      and (p_from is null or e.created_at >= p_from)
      and public.analytics_match(e, coalesce(p_filters, '{}'::jsonb))
    order by e.created_at desc
    limit greatest(coalesce(p_limit, 5000), 0)
  ) r
  order by r.t;
$$;

-- Seule la clé secrète (service_role) peut appeler ces fonctions.
revoke execute on function public.analytics_match(public.events, jsonb) from public, anon, authenticated;
revoke execute on function public.analytics_kpis(timestamptz, jsonb) from public, anon, authenticated;
revoke execute on function public.analytics_daily(timestamptz, jsonb) from public, anon, authenticated;
revoke execute on function public.analytics_breakdown(timestamptz, jsonb, text, int) from public, anon, authenticated;
revoke execute on function public.analytics_map(timestamptz, jsonb) from public, anon, authenticated;
revoke execute on function public.analytics_article(text, timestamptz) from public, anon, authenticated;
revoke execute on function public.analytics_replay(timestamptz, jsonb, int) from public, anon, authenticated;

grant execute on function public.analytics_match(public.events, jsonb) to service_role;
grant execute on function public.analytics_kpis(timestamptz, jsonb) to service_role;
grant execute on function public.analytics_daily(timestamptz, jsonb) to service_role;
grant execute on function public.analytics_breakdown(timestamptz, jsonb, text, int) to service_role;
grant execute on function public.analytics_map(timestamptz, jsonb) to service_role;
grant execute on function public.analytics_article(text, timestamptz) to service_role;
grant execute on function public.analytics_replay(timestamptz, jsonb, int) to service_role;
