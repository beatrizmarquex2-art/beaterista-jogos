-- RANKING (034, dez/2026, pedido da Bea): (1) "Quem mais estudou" por mérito também no servidor; (2) quadro "Arrancada da semana".
-- O servidor ainda contava abrir/ler (031) e ficava com o maior número. Os números antigos ficam guardados em ranking_codigo_backup_034.
-- >>> Aplicada no Supabase "beaterista-app" em 30/dez/2026 com o OK da Bea (migration ranking_merito_arrancada_034). <<<
-- DESFAZER: rodar de novo o trecho da 031; insert into ranking_codigo select ... from ranking_codigo_backup_034 (on conflict atualizando score).

create table if not exists public.ranking_codigo_backup_034 as select * from public.ranking_codigo where board like 'rk|estudos|%';
alter table public.ranking_codigo_backup_034 enable row level security;
revoke all on public.ranking_codigo_backup_034 from public, anon, authenticated;

create table if not exists public.ranking_base_semana (code text primary key, base integer not null, criado_em timestamptz not null default now());
alter table public.ranking_base_semana enable row level security;
revoke all on public.ranking_base_semana from public, anon, authenticated;

create or replace function public._rk_total_passos() returns table(code text, total integer) language plpgsql stable security definer set search_path = public as $$
begin
  return query select a.code, (coalesce(l.score, 0) + coalesce(e.score, 0))::integer
    from public.aluno_progresso a
    left join public._rk_calculado('longe') l on l.code = a.code
    left join public._rk_calculado('estudos') e on e.code = a.code
    where public.fig_valido(a.code) is not null;
end $$;
revoke all on function public._rk_total_passos() from public, anon, authenticated;

create or replace function public._rk_calculado(p_cat text) returns table(code text, score integer) language plpgsql stable security definer set search_path = public as $$
begin
  if p_cat = 'figurinhas' then
    return query select f.code, f.coladas::integer from public.fig_aluno f where f.coladas > 0 and public.fig_valido(f.code) is not null;
  elsif p_cat in ('mundos', 'longe') then
    return query with kv as (
        select a.code, g.g as jogo, regexp_match(e.key, '^(.+):(\d+)$') as m
        from public.aluno_progresso a cross join (values ('fuga'), ('figurix'), ('toca'), ('detetive')) g(g)
        cross join lateral jsonb_each(case when jsonb_typeof(a.dados -> 'jogos' -> g.g -> 'est') = 'object' then a.dados -> 'jogos' -> g.g -> 'est' else '{}'::jsonb end) e
        where jsonb_typeof(e.value) = 'number' and (e.value::text)::numeric >= 1),
      -- Figurix guarda só o número da fase ("1".."62"): de 12 em 12 fases é um mundo (1-12, 13-24, …). Os outros jogos seguem "mundo:fase".
      fx as (
        select a.code, 'figurix'::text as jogo, 'fx' || ceil(e.key::int / 12.0)::int as mundo, (((e.key::int - 1) % 12) + 1) as n
        from public.aluno_progresso a
        cross join lateral jsonb_each(case when jsonb_typeof(a.dados -> 'jogos' -> 'figurix' -> 'est') = 'object' then a.dados -> 'jogos' -> 'figurix' -> 'est' else '{}'::jsonb end) e
        where e.key ~ '^[0-9]{1,3}$' and e.key::int >= 1 and jsonb_typeof(e.value) = 'number' and (e.value::text)::numeric >= 1),
      ok as (select k.code, k.jogo, k.m[1] as mundo, k.m[2]::int as n from kv k where k.m is not null and k.m[2]::int between 1 and 12
             union all select x.code, x.jogo, x.mundo, x.n from fx x
             union all -- Paul Rush: um único mundo de 12 fases (só conta como mundo quando as 12 estão feitas); dado em jogos.paulrush.concluidas (lista de fases)
             select a.code, 'paulrush'::text, 'pr', (c.v)::int
               from public.aluno_progresso a cross join lateral jsonb_array_elements_text(case when jsonb_typeof(a.dados -> 'jogos' -> 'paulrush' -> 'concluidas') = 'array' then a.dados -> 'jogos' -> 'paulrush' -> 'concluidas' else '[]'::jsonb end) c(v)
               where c.v ~ '^[0-9]{1,2}$' and (c.v)::int between 1 and 12),
      por as (select o.code, o.jogo, o.mundo, count(distinct o.n)::int as c from ok o group by 1, 2, 3)
      select p.code, (case when p_cat = 'mundos' then count(*) filter (where p.c >= 12) else sum(p.c) end)::integer from por p where public.fig_valido(p.code) is not null group by p.code;
  elsif p_cat = 'estudos' then
    -- mérito: aula com quiz só com 3 acertos; prova só com nota máxima (valor = estrelas*10 + máximo). Abrir/ler não conta (mesma conta de js/ranking-dados.js)
    return query select a.code, (
        (select count(*) from jsonb_each(case when jsonb_typeof(a.dados -> 'outros' -> 'beaterista-teoria-feitas') = 'object' then a.dados -> 'outros' -> 'beaterista-teoria-feitas' else '{}'::jsonb end) t
          where case when jsonb_typeof(t.value) = 'number' then (t.value::text)::numeric >= 3 else false end)
      + (select count(*) from jsonb_each(case when jsonb_typeof(a.dados -> 'outros' -> 'bt-estudos-provas') = 'object' then a.dados -> 'outros' -> 'bt-estudos-provas' else '{}'::jsonb end) v
          where split_part(v.key, '|', 1) in ('dic', 'acorde', 'ritmo', 'dica', 'curio')
            and case when jsonb_typeof(v.value) = 'number' then mod((v.value::text)::numeric, 10) > 0 and floor((v.value::text)::numeric / 10) >= mod((v.value::text)::numeric, 10) else false end)
      )::integer
      from public.aluno_progresso a where public.fig_valido(a.code) is not null;
  elsif p_cat = 'arrancada' then
    -- arrancada da semana: fases novas + quizzes novos desde a foto de sexta 18h (quem não estava na foto é aluno novo: parte do zero)
    return query select t.code, greatest(0, t.total - coalesce(b.base, 0))::integer
      from public._rk_total_passos() t left join public.ranking_base_semana b on b.code = t.code;
  elsif p_cat = 'eco' then
    return query select a.code, coalesce((select max((r.value::text)::numeric) from jsonb_each(case when jsonb_typeof(a.dados -> 'jogos' -> 'genius' -> 'recs') = 'object' then a.dados -> 'jogos' -> 'genius' -> 'recs' else '{}'::jsonb end) r where jsonb_typeof(r.value) = 'number'), 0)::integer
      from public.aluno_progresso a where public.fig_valido(a.code) is not null;
  end if;
end $$;
revoke all on function public._rk_calculado(text) from public, anon, authenticated;

-- entrada 0 e 0 por dia: o app não consegue mandar número neste quadro, só o servidor calcula
create or replace function public.ranking_limite(p_quadro text)
returns table(teto integer, entrada integer, por_dia integer)
language sql immutable as $$
  select v.teto, v.entrada, v.por_dia from (values
    ('mundos',      36,   36,  2),
    ('longe',      600,  600, 40),
    ('estrelas',  5000, 5000, 150),
    ('figurinhas', 400,  400, 40),
    ('estudos',   3000, 3000, 80),
    ('eco',        200,   60, 15),
    ('paulrush', 1000000, 60000, 60000),
    ('dias',       400,   60,  1),
    ('arrancada',  500,    0,  0)
  ) v(q, teto, entrada, por_dia) where v.q = split_part(p_quadro, '|', 2)
$$;
revoke all on function public.ranking_limite(text) from public;

create or replace function public.ranking_foto_semana() returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  delete from public.ranking_base_semana where true;
  insert into public.ranking_base_semana(code, base) select t.code, t.total from public._rk_total_passos() t;
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.ranking_foto_semana() from public, anon, authenticated;

-- números de estudo mandados pelo app: apaga os guardados (o celular reenvia o número por mérito ao abrir)
delete from public.ranking_codigo where board like 'rk|estudos|%' and exists (select 1 from public.ranking_codigo_backup_034);
select public.ranking_foto_semana();

-- sexta 18:05 de Brasília (21:05 UTC), depois do giro: começa a semana nova
do $$ begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'beaterista-arrancada-semana';
  perform cron.schedule('beaterista-arrancada-semana', '5 21 * * 5', $c$select public.ranking_foto_semana()$c$);
exception when others then raise notice 'pg_cron indisponível: rodar ranking_foto_semana() toda sexta 21:05 UTC'; end $$;
