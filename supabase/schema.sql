-- La Boîte Armand — schéma Supabase
-- Lecture et dépôt publics (sans compte), modifications réservées à l'admin via un code secret.

create extension if not exists pgcrypto with schema extensions;

-- ───────────── Table des idées ─────────────
create table if not exists public.ideas (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  author      text not null check (char_length(btrim(author)) between 1 and 40),
  title       text not null check (char_length(btrim(title)) between 3 and 80),
  description text not null check (char_length(btrim(description)) between 10 and 2000),
  genre       text not null check (genre in ('obby','tycoon','simulateur','horreur','pvp','roleplay','aventure','autre')),
  hype        smallint not null default 5 check (hype between 1 and 10),
  status      text not null default 'recue' check (status in ('recue','construction','sortie')),
  game_url    text check (game_url is null or game_url ~ '^https://[^ ]+$')
);

create index if not exists ideas_created_at_idx on public.ideas (created_at desc);

alter table public.ideas enable row level security;

drop policy if exists "lecture publique" on public.ideas;
create policy "lecture publique" on public.ideas
  for select to anon, authenticated using (true);

drop policy if exists "depot public" on public.ideas;
create policy "depot public" on public.ideas
  for insert to anon, authenticated
  with check (status = 'recue' and game_url is null);

grant select, insert on public.ideas to anon, authenticated;
revoke update, delete on public.ideas from anon, authenticated;

-- Anti-spam : 20 idées max toutes les 10 minutes (toutes sources confondues).
create or replace function public.ideas_rate_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.ideas where created_at > now() - interval '10 minutes') >= 20 then
    raise exception 'La boîte déborde ! Réessaie dans quelques minutes.' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists ideas_rate_limit on public.ideas;
create trigger ideas_rate_limit before insert on public.ideas
  for each row execute function public.ideas_rate_limit();

-- ───────────── Partie admin (schéma non exposé) ─────────────
create schema if not exists private;
revoke all on schema private from anon, authenticated;

create table if not exists private.admin_secret (
  id        int primary key default 1 check (id = 1),
  code_hash text not null
);

create table if not exists private.admin_failures (
  at timestamptz not null default now()
);

-- À lancer une fois à la main : select private.set_admin_code('ton-code');
create or replace function private.set_admin_code(p_code text) returns void
language sql security definer set search_path = '' as $$
  insert into private.admin_secret (id, code_hash)
  values (1, extensions.crypt(p_code, extensions.gen_salt('bf')))
  on conflict (id) do update set code_hash = excluded.code_hash;
$$;

-- Vérifie le code ; bloque après 10 échecs en 10 minutes.
create or replace function private.verify_admin(p_code text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare ok boolean;
begin
  if (select count(*) from private.admin_failures where at > now() - interval '10 minutes') >= 10 then
    raise exception 'Trop d''essais ratés. La boîte est verrouillée 10 minutes.' using errcode = 'P0001';
  end if;
  select s.code_hash = extensions.crypt(coalesce(p_code, ''), s.code_hash) into ok
    from private.admin_secret s where s.id = 1;
  if coalesce(ok, false) then
    return true;
  end if;
  insert into private.admin_failures default values;
  delete from private.admin_failures where at < now() - interval '1 day';
  return false;
end $$;

create or replace function public.admin_check(p_code text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  return private.verify_admin(p_code);
end $$;

-- Renvoie false si le code est faux (pas d'exception : l'échec reste compté).
create or replace function public.admin_update_idea(p_code text, p_id uuid, p_status text, p_game_url text)
returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not private.verify_admin(p_code) then
    return false;
  end if;
  update public.ideas
     set status = p_status,
         game_url = nullif(btrim(coalesce(p_game_url, '')), '')
   where id = p_id;
  return true;
end $$;

create or replace function public.admin_delete_idea(p_code text, p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not private.verify_admin(p_code) then
    return false;
  end if;
  delete from public.ideas where id = p_id;
  return true;
end $$;

revoke all on function public.admin_check(text) from public;
revoke all on function public.admin_update_idea(text, uuid, text, text) from public;
revoke all on function public.admin_delete_idea(text, uuid) from public;
revoke all on function public.ideas_rate_limit() from public, anon, authenticated;
grant execute on function public.admin_check(text) to anon, authenticated;
grant execute on function public.admin_update_idea(text, uuid, text, text) to anon, authenticated;
grant execute on function public.admin_delete_idea(text, uuid) to anon, authenticated;
