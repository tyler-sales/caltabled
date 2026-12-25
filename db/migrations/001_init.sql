-- Plain Postgres. Runs on local PGlite now and on Supabase later.
-- Roles anon / service_role already exist on Supabase; the local bootstrap creates them first.
create table clubs (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null, name text not null, pitch text not null, description text not null,
  interests text[] not null, formats text[] not null, goals jsonb not null, vibe jsonb not null,
  size_band text check (size_band in ('small','medium','large')), size_note text,
  hours_min numeric, hours_max numeric, requires_application boolean,
  deadline text, how_to_join text, join_url text, website_url text,
  sprite_motif text not null, sprite_path text not null,
  source_urls text[] not null default '{}', verified_at date,
  is_test boolean not null default false, published boolean not null default false,
  -- Nothing real goes live without a source and a date.
  constraint published_needs_source check (not published or is_test or (cardinality(source_urls) > 0 and verified_at is not null))
);
create table profiles (id uuid primary key default gen_random_uuid(), email text unique not null, created_at timestamptz not null default now());
create table responses (
  id uuid primary key default gen_random_uuid(), attempt_id uuid unique not null, answers jsonb not null,
  outcome jsonb not null, owner_hash text not null,
  user_id uuid references profiles(id) on delete cascade, created_at timestamptz not null default now()
);
create table recommendations (
  response_id uuid not null references responses(id) on delete cascade, club_id uuid not null references clubs(id) on delete cascade,
  rank int not null, is_wildcard boolean not null, score numeric not null, primary key (response_id, club_id)
);
create table events (
  id bigint generated always as identity primary key, type text not null, attempt_id uuid not null,
  response_id uuid references responses(id) on delete cascade, club_id uuid references clubs(id) on delete set null,
  question_id text, created_at timestamptz not null default now()
);
create table login_tokens (token_hash text primary key, email text not null, response_id uuid references responses(id) on delete cascade, expires_at timestamptz not null, used_at timestamptz);
create table sessions (token_hash text primary key, user_id uuid not null references profiles(id) on delete cascade, expires_at timestamptz not null);
create table corrections (id bigint generated always as identity primary key, club_id uuid not null references clubs(id) on delete cascade, message text not null, created_at timestamptz not null default now());
create index on events (type, created_at);
create index on responses (user_id);

alter table clubs enable row level security;
alter table profiles enable row level security;
alter table responses enable row level security;
alter table recommendations enable row level security;
alter table events enable row level security;
alter table login_tokens enable row level security;
alter table sessions enable row level security;
alter table corrections enable row level security;

revoke all on all tables in schema public from anon;
grant select on clubs to anon;
grant all on all tables in schema public to service_role;
grant usage on all sequences in schema public to service_role;
create policy "anyone reads published clubs" on clubs for select to anon using (published);
