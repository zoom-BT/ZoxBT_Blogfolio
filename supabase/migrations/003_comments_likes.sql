-- Commentaires et likes des visiteurs connectés : tables, contrainte d'un seul niveau de réponses, sécurité.
-- À exécuter une fois dans l'éditeur SQL de Supabase, après 001 et 002. Peut être rejoué sans erreur.

-- Un profil par compte visiteur. L'adresse email n'est lue que par l'admin et l'email de notification.
create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text not null check (char_length(display_name) between 2 and 40),
  avatar_url text,
  blocked_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.comments (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('blog', 'research', 'projects')),
  slug text not null check (char_length(slug) between 1 and 200),
  parent_id bigint references public.comments (id) on delete cascade,
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  hidden_at timestamptz,
  deleted_at timestamptz,
  -- Un commentaire supprimé par son auteur garde sa ligne (pour ses réponses et la limite de rythme), sans texte.
  constraint comments_body_length check (deleted_at is not null or char_length(btrim(body)) between 1 and 2000)
);

create index if not exists comments_thread_idx on public.comments (kind, slug, created_at);
create index if not exists comments_user_created_idx on public.comments (user_id, created_at);
create index if not exists comments_parent_idx on public.comments (parent_id);

-- Un seul niveau de réponses, et une réponse reste sur la même publication que son parent.
create or replace function public.comments_check_parent()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  parent public.comments%rowtype;
begin
  if new.parent_id is null then
    return new;
  end if;
  select * into parent from public.comments where id = new.parent_id;
  if not found then
    raise exception 'parent comment % does not exist', new.parent_id;
  end if;
  if parent.parent_id is not null then
    raise exception 'a reply cannot have replies';
  end if;
  if parent.kind <> new.kind or parent.slug <> new.slug then
    raise exception 'a reply must stay on the publication of its parent';
  end if;
  return new;
end;
$$;

drop trigger if exists comments_check_parent on public.comments;
create trigger comments_check_parent
  before insert or update of parent_id on public.comments
  for each row execute function public.comments_check_parent();

create table if not exists public.likes (
  kind text not null check (kind in ('blog', 'research', 'projects')),
  slug text not null check (char_length(slug) between 1 and 200),
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (kind, slug, user_id)
);

alter table public.profiles enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;

-- Aucune politique : seule la clé secrète (rôle service_role, qui contourne RLS) lit et écrit.
revoke all on public.profiles, public.comments, public.likes from anon, authenticated;
revoke all on function public.comments_check_parent() from public, anon, authenticated;
