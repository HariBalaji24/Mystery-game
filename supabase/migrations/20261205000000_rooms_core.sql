-- Two of a Kind: rooms, couple history and server-only access functions.
-- Before running on a new project, replace REPLACE_WITH_SHA256_OF_SERVER_SECRET with:
--   printf '%s' "$SERVER_SECRET" | sha256sum
-- Also enable Authentication → Sign In / Providers → "Allow anonymous sign-ins".

create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_cron;

-- Server secret hash: only Next.js server routes know the plaintext (env SERVER_SECRET).
create table public.app_config (key text primary key, value text not null);
alter table public.app_config enable row level security;
insert into public.app_config values ('server_secret_hash', 'REPLACE_WITH_SHA256_OF_SERVER_SECRET');

-- One row per game room. state = public shared state, secret = per-player private data + member ids.
-- RLS on, no policies: clients never read rooms directly; only srv_* functions (server routes) do.
create table public.rooms (
  code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  state jsonb not null,
  secret jsonb not null default '{}'::jsonb,
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.rooms enable row level security;
create index rooms_updated_at_idx on public.rooms (updated_at);

-- Long-term couple history; survives room expiry. Spoiler-free columns only.
create table public.completions (
  id bigint generated always as identity primary key,
  couple_key text not null,
  user_a uuid not null,
  user_b uuid not null,
  case_id text not null,
  case_version int not null default 1,
  completed_at timestamptz not null default now(),
  duration_ms int not null,
  hints int not null,
  accuracy int not null,
  agreement int not null,
  score int not null,
  rank text not null
);
create index completions_couple_idx on public.completions (couple_key);
create index completions_user_a_idx on public.completions (user_a);
create index completions_user_b_idx on public.completions (user_b);
alter table public.completions enable row level security;
create policy "players read own history" on public.completions
  for select to authenticated using ((select auth.uid()) in (user_a, user_b));

create function public._srv_check(p_secret text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_secret is null or encode(extensions.digest(p_secret, 'sha256'), 'hex')
     <> (select value from public.app_config where key = 'server_secret_hash') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end $$;

create function public.srv_get_room(p_secret text, p_code text)
returns table(state jsonb, secret jsonb, version int)
language plpgsql security definer set search_path = '' as $$
begin
  perform public._srv_check(p_secret);
  return query select r.state, r.secret, r.version from public.rooms r where r.code = p_code;
end $$;

create function public.srv_create_room(p_secret text, p_code text, p_state jsonb, p_private jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform public._srv_check(p_secret);
  insert into public.rooms (code, state, secret) values (p_code, p_state, p_private) on conflict (code) do nothing;
  return found;
end $$;

-- Optimistic concurrency: returns new version, or null if someone saved first.
create function public.srv_save_room(p_secret text, p_code text, p_version int, p_state jsonb, p_private jsonb)
returns int language plpgsql security definer set search_path = '' as $$
declare v int;
begin
  perform public._srv_check(p_secret);
  update public.rooms set state = p_state, secret = p_private, version = version + 1, updated_at = now()
   where code = p_code and version = p_version returning version into v;
  if v is not null then
    -- Ping only: carries the version number, never game content.
    perform realtime.send(jsonb_build_object('v', v), 'sync', 'room:' || p_code, false);
  end if;
  return v;
end $$;

create function public.srv_add_completion(p_secret text, p_row jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public._srv_check(p_secret);
  insert into public.completions (couple_key, user_a, user_b, case_id, case_version, duration_ms, hints, accuracy, agreement, score, rank)
  values (p_row->>'couple_key', (p_row->>'user_a')::uuid, (p_row->>'user_b')::uuid, p_row->>'case_id',
          coalesce((p_row->>'case_version')::int, 1), (p_row->>'duration_ms')::int, (p_row->>'hints')::int,
          (p_row->>'accuracy')::int, (p_row->>'agreement')::int, (p_row->>'score')::int, p_row->>'rank');
end $$;

revoke all on function public._srv_check(text) from public, anon, authenticated;
revoke all on function public.srv_get_room(text, text) from public;
revoke all on function public.srv_create_room(text, text, jsonb, jsonb) from public;
revoke all on function public.srv_save_room(text, text, int, jsonb, jsonb) from public;
revoke all on function public.srv_add_completion(text, jsonb) from public;
grant execute on function public.srv_get_room(text, text) to anon, authenticated;
grant execute on function public.srv_create_room(text, text, jsonb, jsonb) to anon, authenticated;
grant execute on function public.srv_save_room(text, text, int, jsonb, jsonb) to anon, authenticated;
grant execute on function public.srv_add_completion(text, jsonb) to anon, authenticated;

-- Inactive rooms vanish after 24 h. History lives in completions.
select cron.schedule('cleanup-inactive-rooms', '17 * * * *',
  $$delete from public.rooms where updated_at < now() - interval '24 hours'$$);
