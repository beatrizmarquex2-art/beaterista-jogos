-- SÓ PARA TESTE LOCAL (Postgres descartável): imita o que o Supabase já tem (papéis, is_allowed, códigos, fig_*, storage). NUNCA rodar no Supabase de verdade.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
grant usage on schema public to anon, authenticated;
-- igual ao Supabase: toda função nova do schema public já nasce executável por anon e authenticated
alter default privileges in schema public grant execute on functions to anon, authenticated;
create table if not exists public.app_allowed_emails (email text primary key);
insert into public.app_allowed_emails values ('bea@exemplo.com') on conflict do nothing;
create or replace function public.is_allowed() returns boolean language sql stable security definer as $$
  select exists (select 1 from public.app_allowed_emails where lower(email) = lower(coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', '')));
$$;
create table if not exists public.alunos_codigos (code text primary key, nome text not null default '', ativo boolean not null default true, categoria text not null default 'aluno');
create table if not exists public.album_codigos (code text primary key, liberado boolean not null default false, dados jsonb);
create or replace function public.fig_canon(t text) returns text language sql immutable as $$ select upper(regexp_replace(coalesce(t, ''), '[^A-Za-z0-9]', '', 'g')); $$;
create or replace function public.fig_valido(c text) returns text language sql stable security definer set search_path = public as $$
  select coalesce((select x.nome from public.alunos_codigos x where x.code = c and x.ativo limit 1), (select coalesce(a.dados ->> 'n', '') from public.album_codigos a where public.fig_canon(a.code) = c and a.liberado limit 1));
$$;
create schema if not exists storage;
create table if not exists storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint);
create table if not exists storage.objects (id bigserial primary key, bucket_id text, name text, owner uuid);
alter table storage.objects enable row level security;
grant usage on schema storage to anon, authenticated; grant select, insert, delete on storage.objects to anon, authenticated; grant usage on sequence storage.objects_id_seq to anon, authenticated;
-- (026) tabelas que o ranking por código lê: figurinhas dos alunos e progresso na nuvem
create table if not exists public.fig_aluno (code text primary key, aluno text, nomes text[] not null default '{}', origem text, estado jsonb, primeiro_acesso timestamptz default now(), ultimo_acesso timestamptz default now(), acessos int default 1, coladas int not null default 0);
create table if not exists public.aluno_progresso (code text primary key, dados jsonb not null default '{}'::jsonb, atualizado_em timestamptz default now(), salvos int default 0);
