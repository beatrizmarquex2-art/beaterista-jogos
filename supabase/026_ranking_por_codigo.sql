-- RANKING POR CÓDIGO (30/nov/2026, pedido da Bea): o ranking passa a contar PESSOAS (códigos), não nomes. Cada aluno escolhe UM nome pra aparecer; quem trocou de nome não duplica.
-- E fica justo: o servidor calcula sozinho, pra TODOS os alunos ativos, o que já guarda deles (figurinhas, mundos, fases, estudos e Eco do Paul), mesmo de quem ainda não abriu o app novo.
-- O que só o aparelho sabe (estrelas, dias seguidos, Paul Rush, quadros "este mês") continua sendo enviado pelo app, agora com o CÓDIGO.
-- Também libera o quadro do Paul Rush. Tabelas fechadas (RLS); o app só chama as funções ranking_*. Seguro rodar de novo. Os quadros antigos por nome (ranking_scores) ficam como estão, sem uso.
-- >>> Aplicada no Supabase "beaterista-app" em 30/nov/2026 com o OK da Bea. <<<

-- limites por quadro (teto total · teto de quem ENTRA agora · quanto sobe por dia). NOVO: paulrush.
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
    ('dias',       400,   60,  1)
  ) v(q, teto, entrada, por_dia) where v.q = split_part(p_quadro, '|', 2)
$$;
revoke all on function public.ranking_limite(text) from public;

create table if not exists public.ranking_perfil (
  code text primary key check (code ~ '^[A-Z0-9]{4,12}$'),
  nome text check (nome is null or char_length(nome) between 1 and 20),     -- o nome público que a pessoa escolheu (ex.: "Bê", "Maria S.")
  aparecer boolean not null default true,
  atualizado_em timestamptz not null default now()
);
alter table public.ranking_perfil enable row level security;
revoke all on public.ranking_perfil from anon, authenticated;

create table if not exists public.ranking_codigo (
  board text not null check (char_length(board) between 4 and 60),
  code text not null check (code ~ '^[A-Z0-9]{4,12}$'),
  score integer not null check (score >= 0),
  dia date,
  base integer,
  atualizado_em timestamptz not null default now(),
  primary key (board, code)
);
alter table public.ranking_codigo enable row level security;
revoke all on public.ranking_codigo from anon, authenticated;

-- "Maria Clara Souza" → "Maria S." (mesma regra do app: ranking-dados.js nomePublico)
create or replace function public._rk_nome_publico(n text) returns text language plpgsql immutable as $$
declare p text[]; pr text; ul text;
begin
  p := regexp_split_to_array(btrim(regexp_replace(regexp_replace(coalesce(n, ''), '[^\w ''’-]', ' ', 'g'), '\s+', ' ', 'g')), ' ');
  if p is null or coalesce(p[1], '') = '' then return null; end if;
  pr := left(upper(left(p[1], 1)) || lower(substr(p[1], 2)), 14);
  if array_length(p, 1) = 1 then return pr; end if;
  ul := p[array_length(p, 1)];
  return pr || ' ' || upper(left(ul, 1)) || '.';
end $$;
revoke all on function public._rk_nome_publico(text) from public;

-- o que o servidor JÁ SABE de cada aluno ativo (não depende de a pessoa ter aberto o ranking): figurinhas, mundos, fases, estudos, eco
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
      ok as (select k.code, k.jogo, k.m[1] as mundo, k.m[2]::int as n from kv k where k.m is not null and k.m[2]::int between 1 and 12),
      por as (select o.code, o.jogo, o.mundo, count(distinct o.n)::int as c from ok o group by 1, 2, 3)
      select p.code, (case when p_cat = 'mundos' then count(*) filter (where p.c >= 12) else sum(p.c) end)::integer from por p where public.fig_valido(p.code) is not null group by p.code;
  elsif p_cat = 'estudos' then
    return query select a.code, (select coalesce(sum(case jsonb_typeof(o.value) when 'array' then jsonb_array_length(o.value) when 'object' then (select count(*) from jsonb_object_keys(o.value)) when 'number' then floor((o.value::text)::numeric) else 0 end), 0)
        from jsonb_each(case when jsonb_typeof(a.dados -> 'outros') = 'object' then a.dados -> 'outros' else '{}'::jsonb end) o
        where o.key in ('beaterista-teoria-feitas', 'beaterista-estudos-vistos', 'beaterista-caminhos-feitos'))::integer
      from public.aluno_progresso a where public.fig_valido(a.code) is not null;
  elsif p_cat = 'eco' then
    return query select a.code, coalesce((select max((r.value::text)::numeric) from jsonb_each(case when jsonb_typeof(a.dados -> 'jogos' -> 'genius' -> 'recs') = 'object' then a.dados -> 'jogos' -> 'genius' -> 'recs' else '{}'::jsonb end) r where jsonb_typeof(r.value) = 'number'), 0)::integer
      from public.aluno_progresso a where public.fig_valido(a.code) is not null;
  end if;
end $$;
revoke all on function public._rk_calculado(text) from public, anon, authenticated;

-- o aluno escolhe o NOME que aparece (e se quer aparecer). `nome` já vem no formato público ("Ana C."); o servidor limpa e guarda no máximo 20 letras.
create or replace function public.ranking_perfil_salvar(p_code text, p_nome text, p_aparecer boolean default true) returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public.fig_canon(p_code); n text := public._rk_nome_publico(p_nome);
begin
  if c is null or c = '' or public.fig_valido(c) is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  if n is null and nullif(btrim(coalesce(p_nome, '')), '') is not null then return jsonb_build_object('ok', false, 'motivo', 'nome'); end if; -- escreveu algo, mas sem letras: recusa. Sem nome (null) = só liga/desliga "aparecer" e mantém o nome escolhido
  insert into public.ranking_perfil(code, nome, aparecer) values (c, n, coalesce(p_aparecer, true))
  on conflict (code) do update set nome = coalesce(excluded.nome, public.ranking_perfil.nome), aparecer = excluded.aparecer, atualizado_em = now();
  return jsonb_build_object('ok', true, 'nome', (select nome from public.ranking_perfil where code = c));
end $$;

-- os nomes que a pessoa já usou (pra escolher um) + o escolhido
create or replace function public.ranking_meu_perfil(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public.fig_canon(p_code);
begin
  if c is null or c = '' or public.fig_valido(c) is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  return jsonb_build_object('ok', true,
    'nome', (select nome from public.ranking_perfil where code = c),
    'aparecer', coalesce((select aparecer from public.ranking_perfil where code = c), true),
    'padrao', (select public._rk_nome_publico(aluno) from public.fig_aluno where code = c),
    'nomes', coalesce((select jsonb_agg(distinct public._rk_nome_publico(x)) filter (where public._rk_nome_publico(x) is not null) from public.fig_aluno f, unnest(f.nomes || coalesce(array[f.aluno], '{}')) x where f.code = c), '[]'::jsonb));
end $$;

-- o app manda o número do aluno (por CÓDIGO). Mesmas regras de limite dos quadros novos: entra com no máximo `entrada`, sobe no máximo `por_dia` por dia, nunca passa do `teto`.
create or replace function public.ranking_enviar(p_code text, p_board text, p_score integer) returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public.fig_canon(p_code); lim record; cur record; novo integer; b integer; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if c is null or c = '' or public.fig_valido(c) is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  if p_board !~ '^rk\|[a-z]+\|(geral|[0-9]{4}-[0-9]{2})$' or p_score is null or p_score < 0 or p_score > 5000000 then return jsonb_build_object('ok', false, 'motivo', 'dados'); end if;
  select * into lim from public.ranking_limite(p_board); if not found then return jsonb_build_object('ok', false, 'motivo', 'quadro'); end if;
  perform pg_advisory_xact_lock(hashtext('rk:' || p_board || ':' || c));
  select * into cur from public.ranking_codigo where board = p_board and code = c;
  if not found then
    novo := least(p_score, lim.entrada);
    insert into public.ranking_codigo(board, code, score, dia, base) values (p_board, c, novo, hoje, novo);
  else
    b := case when cur.dia is distinct from hoje then cur.score else coalesce(cur.base, cur.score) end;
    novo := least(p_score, lim.teto, b + lim.por_dia);
    if novo > cur.score then update public.ranking_codigo set score = novo, dia = hoje, base = b, atualizado_em = now() where board = p_board and code = c;
    elsif cur.dia is distinct from hoje then update public.ranking_codigo set dia = hoje, base = cur.score where board = p_board and code = c; end if;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- top 10 do quadro: UMA linha por pessoa (código). Quadros "geral": junta o que o servidor calcula (todos os alunos ativos) com o que o app mandou (vale o maior). "Este mês": só o que o app mandou.
-- Quem escolheu não aparecer fica de fora. Só devolve nome público e número (nunca o código dos outros). Precisa de um código válido (não é lista pública).
create or replace function public.ranking_top_codigo(p_code text, p_board text) returns table(nome text, score integer, eu boolean)
language plpgsql security definer set search_path = public as $$
declare c text := public.fig_canon(p_code); cat text := split_part(p_board, '|', 2); per text := split_part(p_board, '|', 3); teto integer;
begin
  if c is null or c = '' or public.fig_valido(c) is null then return; end if;
  select l.teto into teto from public.ranking_limite(p_board) l; if teto is null then return; end if;
  return query
    with todos as (
      select r.code, r.score from public.ranking_codigo r where r.board = p_board
      union all
      select k.code, k.score from public._rk_calculado(cat) k where per = 'geral'
    ), melhor as (select t.code, least(max(t.score), teto) as score from todos t group by t.code having max(t.score) > 0)
    select coalesce(pf.nome, public._rk_nome_publico(fa.aluno)) as nome, m.score, (m.code = c) as eu
    from melhor m left join public.ranking_perfil pf on pf.code = m.code left join public.fig_aluno fa on fa.code = m.code
    where coalesce(pf.aparecer, true) and coalesce(pf.nome, public._rk_nome_publico(fa.aluno)) is not null and public.fig_valido(m.code) is not null
    order by m.score desc, 1 limit 10;
end $$;

-- ===== permissões (o Supabase dá EXECUTE a anon/authenticated por padrão em função nova: tira de forma explícita o que não é do aluno) =====
revoke all on function public.ranking_perfil_salvar(text, text, boolean), public.ranking_meu_perfil(text), public.ranking_enviar(text, text, integer), public.ranking_top_codigo(text, text) from public;
grant execute on function public.ranking_perfil_salvar(text, text, boolean), public.ranking_meu_perfil(text), public.ranking_enviar(text, text, integer), public.ranking_top_codigo(text, text) to anon, authenticated;
revoke all on function public._rk_nome_publico(text), public._rk_calculado(text) from anon, authenticated;
