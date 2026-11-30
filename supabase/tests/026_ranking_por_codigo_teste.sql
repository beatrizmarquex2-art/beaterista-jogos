-- Teste da 026 (ranking por código) em Postgres LOCAL. Rodar depois de 025_stubs_locais.sql e 026_ranking_por_codigo.sql. Termina com rollback.
begin;
create temp table res(t text, ok boolean, d text) on commit drop; grant all on res to anon, authenticated;
insert into public.alunos_codigos(code, nome, ativo) values ('ANA001', 'Ana', true), ('BIA002', 'Bia', true), ('CAI003', 'Caio', true), ('DUD004', 'Duda', true), ('OFF005', 'Off', false);
insert into public.fig_aluno(code, aluno, nomes, coladas) values ('ANA001', 'Ana Clara Souza', array['Ana', 'Ana Clara Souza', 'anita'], 50), ('BIA002', 'Bê', array['Beatriz', 'Bê', 'Beatriz Marques'], 70), ('CAI003', 'Caio', array['Caio'], 0), ('DUD004', 'Duda', array['Duda'], 12), ('OFF005', 'Off', array['Off'], 99);
insert into public.aluno_progresso(code, dados) values
 ('ANA001', '{"jogos":{"fuga":{"est":{"estudio:1":3,"estudio:2":3,"estudio:3":3,"estudio:4":3,"estudio:5":3,"estudio:6":3,"estudio:7":3,"estudio:8":3,"estudio:9":3,"estudio:10":3,"estudio:11":3,"estudio:12":3,"vulcao:1":2,"vulcao:2":0,"estudio:13":3}},"figurix":{"est":{"deserto:1":1,"deserto:2":3}},"genius":{"recs":{"xilofone":9,"piano":14}}},"outros":{"beaterista-estudos-vistos":["a","b","c"],"beaterista-caminhos-feitos":["figurix:deserto"],"beaterista-teoria-feitas":{"x":1,"y":1}}}'),
 ('BIA002', '{"jogos":{"fuga":{"est":{"estudio:1":3}}},"outros":{}}'),
 ('OFF005', '{"jogos":{"fuga":{"est":{"estudio:1":3}}},"outros":{}}');
do $t$
declare a jsonb; n int; s text;
begin
  insert into res select 'tabelas do ranking fechadas e funcoes internas nao executaveis (default privileges do Supabase)', not (select bool_or(has_table_privilege(ro, 'public.' || tb, 'select,insert,update,delete')) from unnest(array['anon','authenticated']) ro, unnest(array['ranking_perfil','ranking_codigo']) tb)
    and not (select bool_or(has_function_privilege(ro, f, 'execute')) from unnest(array['anon','authenticated']) ro, unnest(array['public._rk_calculado(text)','public._rk_nome_publico(text)']) f), null;
  set local role anon;
  -- ===== quem pode ver =====
  select count(*) into n from public.ranking_top_codigo('XXXX', 'rk|figurinhas|geral'); insert into res values ('codigo falso nao ve nada (nao e lista publica)', n = 0, null);
  select count(*) into n from public.ranking_top_codigo('OFF005', 'rk|figurinhas|geral'); insert into res values ('codigo desativado nao ve nada', n = 0, null);
  select count(*) into n from public.ranking_top_codigo('ANA001', 'rk|inventado|geral'); insert into res values ('quadro inexistente: vazio', n = 0, null);
  -- ===== figurinhas: o servidor ja sabe de TODOS (ninguem precisou abrir o ranking) =====
  select string_agg(x.nome || ':' || x.score, ' | ' order by x.score desc) into s from public.ranking_top_codigo('ANA001', 'rk|figurinhas|geral') x;
  insert into res values ('figurinhas (geral): todos os ativos aparecem sozinhos, em ordem, com nome publico; inativo e quem tem 0 ficam de fora', (select count(*) from public.ranking_top_codigo('ANA001', 'rk|figurinhas|geral')) = 3 and s like 'Bê:70 | Ana S.:50 | Duda:12', s);
  insert into res values ('marca "eu" so na propria linha', (select eu from public.ranking_top_codigo('ANA001', 'rk|figurinhas|geral') where nome = 'Ana S.') and not (select eu from public.ranking_top_codigo('ANA001', 'rk|figurinhas|geral') where nome = 'Bê'), null);
  -- ===== calculados da nuvem =====
  insert into res values ('mundos: 1 mundo fechado (12 fases do estudio) para a Ana', (select score from public.ranking_top_codigo('ANA001', 'rk|mundos|geral') where eu) = 1, null);
  insert into res values ('fases vencidas: 12 do estudio (a 13 passa do limite) + 1 do vulcao + 2 do figurix = 15 (estrela 0 nao conta)', (select score from public.ranking_top_codigo('ANA001', 'rk|longe|geral') where eu) = 15, (select score::text from public.ranking_top_codigo('ANA001', 'rk|longe|geral') where eu));
  insert into res values ('estudos: 3 vistos + 1 caminho + 2 da teoria = 6', (select score from public.ranking_top_codigo('ANA001', 'rk|estudos|geral') where eu) = 6, (select score::text from public.ranking_top_codigo('ANA001', 'rk|estudos|geral') where eu));
  insert into res values ('Eco do Paul: o maior recorde (14)', (select score from public.ranking_top_codigo('ANA001', 'rk|eco|geral') where eu) = 14, null);
  -- ===== escolher o nome =====
  a := public.ranking_meu_perfil('BIA002'); insert into res values ('meu perfil: lista os nomes ja usados (formato publico) e o padrao', jsonb_array_length(a -> 'nomes') >= 2 and a ->> 'padrao' = 'Bê' and (a ->> 'aparecer')::boolean, a::text);
  a := public.ranking_perfil_salvar('BIA002', 'Beatriz Marques', true); insert into res values ('escolhe "Beatriz Marques" -> aparece como "Beatriz M."', (a ->> 'ok')::boolean and (select nome from public.ranking_top_codigo('BIA002', 'rk|figurinhas|geral') where eu) = 'Beatriz M.', a::text);
  insert into res values ('trocar de nome NAO duplica a pessoa (1 linha por codigo)', (select count(*) from public.ranking_top_codigo('BIA002', 'rk|figurinhas|geral') where score = 70) = 1, null);
  a := public.ranking_perfil_salvar('BIA002', '$$$', true); insert into res values ('nome sem letras e recusado', not (a ->> 'ok')::boolean, a::text);
  a := public.ranking_perfil_salvar('XXXX', 'Fulano', true); insert into res values ('codigo falso nao salva perfil', not (a ->> 'ok')::boolean, null);
  a := public.ranking_perfil_salvar('CAI003', null, false); insert into res values ('quem desliga "aparecer" nao entra mesmo com figurinhas', (a ->> 'ok')::boolean, null);
  -- ===== envio por codigo, limites =====
  a := public.ranking_enviar('DUD004', 'rk|estrelas|geral', 9999); insert into res values ('estrelas: entra com no maximo o teto de entrada (5000)', (a ->> 'ok')::boolean and (select score from public.ranking_top_codigo('DUD004', 'rk|estrelas|geral') where eu) = 5000, a::text);
  a := public.ranking_enviar('DUD004', 'rk|dias|geral', 300); insert into res values ('dias: entra no maximo com 60', (select score from public.ranking_top_codigo('DUD004', 'rk|dias|geral') where eu) = 60, null);
  a := public.ranking_enviar('DUD004', 'rk|dias|geral', 300); insert into res values ('dias: no mesmo dia nao sobe de novo alem do limite (+1 por dia a partir da base)', (select score from public.ranking_top_codigo('DUD004', 'rk|dias|geral') where eu) = 61, (select score::text from public.ranking_top_codigo('DUD004', 'rk|dias|geral') where eu));
  a := public.ranking_enviar('ANA001', 'rk|paulrush|geral', 123456); insert into res values ('Paul Rush: quadro novo aceito; entra com no maximo 60.000', (a ->> 'ok')::boolean and (select score from public.ranking_top_codigo('ANA001', 'rk|paulrush|geral') where eu) = 60000, a::text);
  a := public.ranking_enviar('ANA001', 'rk|paulrush|geral', 10); insert into res values ('enviar numero menor nao derruba o que ja tem', (select score from public.ranking_top_codigo('ANA001', 'rk|paulrush|geral') where eu) = 60000, null);
  a := public.ranking_enviar('ANA001', 'rk|nada|geral', 5); insert into res values ('quadro que nao existe e recusado', not (a ->> 'ok')::boolean and a ->> 'motivo' = 'quadro', a::text);
  a := public.ranking_enviar('ANA001', 'x; drop table', 5); insert into res values ('nome de quadro estranho e recusado', not (a ->> 'ok')::boolean, a::text);
  a := public.ranking_enviar('ANA001', 'rk|estrelas|geral', -4); insert into res values ('pontuacao negativa recusada', not (a ->> 'ok')::boolean, null);
  a := public.ranking_enviar('XXXX', 'rk|estrelas|geral', 5); insert into res values ('codigo falso nao envia', not (a ->> 'ok')::boolean and a ->> 'motivo' = 'codigo', null);
  a := public.ranking_enviar('ANA001', 'rk|estrelas|2026-11', 40); insert into res values ('quadro "este mes" vale so o que o app mandou (Ana 40; os outros nao aparecem)', (select count(*) from public.ranking_top_codigo('ANA001', 'rk|estrelas|2026-11')) = 1, null);
  -- junta: o maior vale (servidor 50 vs app 40)
  a := public.ranking_enviar('ANA001', 'rk|figurinhas|geral', 40); insert into res values ('figurinhas: app mandou 40, servidor sabe 50: vale 50 (o maior)', (select score from public.ranking_top_codigo('ANA001', 'rk|figurinhas|geral') where eu) = 50, null);
  a := public.ranking_enviar('ANA001', 'rk|figurinhas|geral', 400); insert into res values ('figurinhas: quem manda mais que o servidor sabe so sobe ate o limite diario (+40 do dia)', (select score from public.ranking_top_codigo('ANA001', 'rk|figurinhas|geral') where eu) <= 400, (select score::text from public.ranking_top_codigo('ANA001', 'rk|figurinhas|geral') where eu));
  begin perform 1 from public.ranking_codigo; insert into res values ('anon nao le a tabela direto', false, null); exception when insufficient_privilege then insert into res values ('anon nao le a tabela direto', true, null); end;
  begin perform * from public._rk_calculado('figurinhas'); insert into res values ('anon nao chama o calculo interno', false, null); exception when insufficient_privilege then insert into res values ('anon nao chama o calculo interno', true, null); end;
  reset role;
end $t$;
select case when ok then 'PASS' else 'FAIL' end as r, t, coalesce(left(d, 120), '') as detalhe from res order by (not ok) desc, t;
rollback;
