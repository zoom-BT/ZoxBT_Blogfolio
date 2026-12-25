-- Statistiques de visite : tables, index et sécurité.
-- À exécuter une fois dans l'éditeur SQL de Supabase, avant 002_analytics_functions.sql.

create table public.events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  type text not null check (type in ('pageview', 'click')),
  name text check (name in ('cv_download', 'outbound', 'share', 'contact_submit', 'lang_switch')),
  target text,
  pageview_id text not null,
  path text not null,
  locale text,
  visitor_hash text not null,
  referrer_host text,
  source text not null,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  country text,
  region text,
  city text,
  lat double precision,
  lon double precision,
  network text,
  device text not null check (device in ('mobile', 'tablet', 'desktop')),
  os text,
  browser text,
  screen_w int,
  lang text,
  duration_ms int,
  scroll_pct smallint
);

create index events_created_at_idx on public.events (created_at desc);
create index events_visitor_idx on public.events (visitor_hash, created_at desc);
create index events_pageview_idx on public.events (pageview_id);
create index events_path_idx on public.events (path);
create index events_source_idx on public.events (source);
create index events_country_idx on public.events (country);

-- Sel du jour pour l'empreinte des visiteurs. Les anciens jours sont supprimés par le site.
create table public.daily_salts (
  day date primary key,
  salt text not null
);

alter table public.events enable row level security;
alter table public.daily_salts enable row level security;

-- Aucune politique : seule la clé secrète (rôle service_role, qui contourne RLS) lit et écrit.
revoke all on public.events, public.daily_salts from anon, authenticated;
