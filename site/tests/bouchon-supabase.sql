-- Imite le strict nécessaire de Supabase, pour jouer schema.sql dans un Postgres jetable (`just sql`).
-- Ne jamais l'exécuter sur le vrai projet.
create role anon;
create role authenticated;
create role supabase_auth_admin; -- inscrit les comptes, sans aucun droit sur public

create schema auth;
grant usage on schema auth to anon, authenticated, supabase_auth_admin;
create table auth.users (id uuid primary key, email varchar(255), raw_user_meta_data jsonb, raw_app_meta_data jsonb);
grant all on auth.users to supabase_auth_admin;
-- Compte créé avant la roadmap : schema.sql doit lui ajouter son profil.
insert into auth.users values ('99999999-0000-4000-8000-000000000009', 'ancien@example.org');
create function auth.uid() returns uuid language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable
as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
create table auth.sessions (id uuid primary key, user_id uuid not null references auth.users (id) on delete cascade, created_at timestamptz);

create schema storage;
grant usage on schema storage to anon, authenticated;
create table storage.buckets (id text primary key, name text, public bool, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (bucket_id text, name text, created_at timestamptz default now());
alter table storage.objects enable row level security;
grant all on storage.objects to anon, authenticated;

-- Comme Supabase : tout est accordé d'office, schema.sql doit retirer lui-même ce qui est de trop.
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
