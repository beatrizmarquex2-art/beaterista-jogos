-- Teste da 025 em Postgres LOCAL descartável (rodar depois de 025_stubs_locais.sql e 025_central_participacao.sql). Mostra uma linha por checagem (ok = true/false).
-- psql -v ON_ERROR_STOP=1 -d t -f 025_stubs_locais.sql -f ../025_central_participacao.sql -f 025_central_participacao_teste.sql
begin;
create temp table res(t text, ok boolean, d text) on commit drop; grant all on res to anon, authenticated;
insert into public.alunos_codigos(code, nome, ativo, categoria) values ('ANA001', 'Ana', true, 'aluno'), ('BIA002', 'Bia', true, 'amigo'), ('OFF003', 'Off', false, 'aluno');
insert into public.album_codigos(code, liberado, dados) values ('BEA-0404', true, '{"n":"Caio"}');
do $t$
declare a jsonb; b jsonb; g1 bigint; n int; q1 int; q2 int; dep bigint; ped bigint; r text;
begin
  -- ===== permissões: tabelas fechadas =====
  insert into res select 'tabelas cp_* fechadas: anon/authenticated nao leem nem escrevem', not (select bool_or(has_table_privilege(ro, 'public.' || tb, 'select') or has_table_privilege(ro, 'public.' || tb, 'insert') or has_table_privilege(ro, 'public.' || tb, 'update') or has_table_privilege(ro, 'public.' || tb, 'delete'))
    from unnest(array['anon','authenticated']) ro, unnest(array['cp_pesquisas','cp_giros','cp_depoimentos','cp_dep_reservas','cp_pedidos','cp_votos','cp_artistas','cp_artistas_alias','cp_artistas_pedidos','cp_falhas']) tb), null;
  insert into res select 'RLS ligado em todas', (select bool_and(relrowsecurity) from pg_class where relname like 'cp\_%' and relkind = 'r'), null;
  insert into res select 'anon nao executa cp_admin_*', not (has_function_privilege('anon', 'public.cp_admin_resumo(timestamptz,timestamptz,text,text)', 'execute') or has_function_privilege('anon', 'public.cp_admin_dep_publicar(bigint,boolean,text)', 'execute')), null;
  insert into res select 'anon e authenticated NAO executam _cp_dar_giro/_cp_guarda/_cp_qtd/_cp_categoria (mesmo com default privileges do Supabase)', not (select bool_or(has_function_privilege(ro, f, 'execute')) from unnest(array['anon','authenticated']) ro, unnest(array['public._cp_dar_giro(text,text,text)','public._cp_guarda(text)','public._cp_qtd()','public._cp_categoria(text)']) f), null;
  insert into res select 'authenticated executa cp_admin_* (cada uma confere is_allowed) e anon nao', has_function_privilege('authenticated','public.cp_admin_pedidos()','execute') and not has_function_privilege('anon','public.cp_admin_pedidos()','execute'), null;
  insert into res select 'anon nao executa as funcoes internas (_cp_*)', not (has_function_privilege('anon', 'public._cp_dar_giro(text,text,text)', 'execute') or has_function_privilege('anon', 'public._cp_guarda(text)', 'execute')), null;
  set local role anon;
  begin perform 1 from public.cp_pesquisas; insert into res values ('anon nao le a tabela direto', false, null); exception when insufficient_privilege then insert into res values ('anon nao le a tabela direto', true, null); end;
  begin perform public.cp_admin_resumo(); insert into res values ('anon nao chama o painel da Bea', false, null); exception when insufficient_privilege then insert into res values ('anon nao chama o painel da Bea', true, null); end;
  -- ===== codigo validado no servidor =====
  a := public.cp_pesquisa_estado('XXXX'); insert into res values ('codigo inexistente recusa', not (a ->> 'ok')::boolean and a ->> 'motivo' = 'codigo', a::text);
  a := public.cp_pesquisa_estado('OFF003'); insert into res values ('codigo desativado recusa', not (a ->> 'ok')::boolean, null);
  a := public.cp_pesquisa_estado('ana-001'); insert into res values ('codigo com traco/minuscula vale (canon)', (a ->> 'ok')::boolean and (a ->> 'disponivel')::boolean, a::text);
  a := public.cp_pesquisa_estado('BEA-0404'); insert into res values ('codigo do album BEA-0000 vale', (a ->> 'ok')::boolean, null);
  a := public.cp_pedido_enviar('XXXX', 'bug', 'travou aqui', null); insert into res values ('pedido com codigo falso recusa', not (a ->> 'ok')::boolean, null);
  -- ===== pesquisa =====
  a := public.cp_pesquisa_enviar('ANA001', 1, 'paulrush', 'nao', 'violao', 0, 'tudo ruim', null);
  insert into res values ('pesquisa NOTA BAIXA tambem libera giro (recompensa independe da nota)', (a ->> 'ok')::boolean and (a ->> 'giro') is not null, a::text);
  b := public.cp_pesquisa_enviar('ANA001', 5, 'x', 'sim', 'bateria', 10, null, null);
  insert into res values ('2a pesquisa em menos de 30 dias: recusa com a data da proxima', not (b ->> 'ok')::boolean and b ->> 'motivo' = 'cedo' and b ->> 'proxima' is not null, b::text);
  reset role; insert into res values ('so existe 1 giro de pesquisa pra ANA001', (select count(*) from public.cp_giros where code = 'ANA001' and tipo = 'pesquisa') = 1, null); set local role anon;
  a := public.cp_pesquisa_enviar('BIA002', 6, 'x', 'sim', 'bateria', 10, null, null); insert into res values ('nota fora de 1-5 recusa', not (a ->> 'ok')::boolean, null);
  a := public.cp_pesquisa_enviar('BIA002', 5, 'x', 'sim', 'bateria', 11, null, null); insert into res values ('nps fora de 0-10 recusa', not (a ->> 'ok')::boolean, null);
  a := public.cp_pesquisa_enviar('BIA002', 5, 'x', 'talvez', 'bateria', 9, null, null); insert into res values ('aprendendo invalido recusa', not (a ->> 'ok')::boolean, null);
  a := public.cp_pesquisa_enviar('BIA002', 5, 'figurix', 'sim', 'teclado', 9, 'mais fases', 'quero musicas do Queen');
  reset role; insert into res values ('pesquisa valida da Bia (categoria amigo guardada)', (a ->> 'ok')::boolean and (select categoria from public.cp_pesquisas where code = 'BIA002') = 'amigo', a::text); set local role anon;
  -- ===== giro: pendente, abrir, idempotencia =====
  a := public.cp_giros_pendentes('ANA001'); insert into res values ('giro pendente aparece SEM revelar a quantidade', jsonb_array_length(a -> 'giros') = 1 and not (a -> 'giros' -> 0) ? 'qtd', a::text);
  g1 := (a -> 'giros' -> 0 ->> 'id')::bigint;
  a := public.cp_giro_abrir('BIA002', g1); insert into res values ('abrir giro de OUTRO aluno recusa', not (a ->> 'ok')::boolean, a::text);
  a := public.cp_giro_abrir('ANA001', g1); q1 := (a ->> 'qtd')::int; insert into res values ('abrir giro: qtd entre 1 e 3', (a ->> 'ok')::boolean and q1 between 1 and 3 and not (a ->> 'ja')::boolean, a::text);
  b := public.cp_giro_abrir('ANA001', g1); q2 := (b ->> 'qtd')::int; insert into res values ('abrir de novo (recarregou/outro aparelho): MESMA quantidade, ja = true', q1 = q2 and (b ->> 'ja')::boolean, b::text);
  a := public.cp_giros_pendentes('ANA001'); insert into res values ('depois de aberto, nao fica pendente', jsonb_array_length(a -> 'giros') = 0, null);
  a := public.cp_giros_abertos('ANA001'); insert into res values ('giros abertos listam id e qtd (sincroniza o album em outro aparelho)', jsonb_array_length(a -> 'giros') = 1 and (a -> 'giros' -> 0 ->> 'qtd')::int = q1, a::text);
  a := public.cp_giro_abrir('ANA001', 99999); insert into res values ('giro inexistente recusa', not (a ->> 'ok')::boolean, null);
  -- ===== depoimentos =====
  a := public.cp_dep_enviar('BIA002', 'texto', 'curto', '{}', null, null, false, null, null); reset role; insert into res values ('texto curto demais nao vale (e nao da giro)', not (a ->> 'ok')::boolean and not exists (select 1 from public.cp_giros where code = 'BIA002' and tipo = 'depoimento'), a::text); set local role anon;
  a := public.cp_dep_enviar('BIA002', 'texto', 'Eu aprendi a ler pauta jogando o Paul Rush. Achei ruim o Uno.', '{"gosta":"o Paul","lixo":"x"}', null, null, false, null, null);
  dep := (a ->> 'id')::bigint; insert into res values ('1o depoimento valido libera giro (mesmo com critica)', (a ->> 'ok')::boolean and (a ->> 'giro') is not null, a::text);
  reset role; insert into res values ('so as 4 respostas-guia sao guardadas', (select respostas from public.cp_depoimentos where id = dep) = '{"gosta":"o Paul"}'::jsonb, null); set local role anon;
  b := public.cp_dep_enviar('BIA002', 'texto', 'Segundo depoimento, bem longo, pra testar que nao dobra o giro.', '{}', null, null, false, null, null);
  reset role; insert into res values ('2o depoimento nao da outro giro', (b ->> 'ok')::boolean and (b ->> 'giro') is null and (select count(*) from public.cp_giros where code = 'BIA002' and tipo = 'depoimento') = 1, b::text); set local role anon;
  reset role; insert into res values ('giro do depoimento nasce SEM autorizacao de divulgacao (autoriza=false) e a recompensa ja saiu', (select not autoriza from public.cp_depoimentos where id = dep), null); set local role anon;
  a := public.cp_dep_autorizar('ANA001', dep, true); insert into res values ('autorizar depoimento de outro aluno recusa', not (a ->> 'ok')::boolean, null);
  -- menor
  a := public.cp_dep_enviar('ANA001', 'texto', 'Sou menor e adoro o jogo de pauta, aprendi muito.', '{}', null, null, true, 'Maria', 'maria@exemplo.com'); n := (a ->> 'id')::bigint;
  reset role; insert into res values ('depoimento de menor guarda o responsavel e fica nao verificado', (a ->> 'ok')::boolean and (select menor and responsavel_verificado_em is null and responsavel_contato = 'maria@exemplo.com' from public.cp_depoimentos where id = n), null); set local role anon;
  a := public.cp_dep_autorizar('ANA001', n, true); insert into res values ('aluno autoriza a divulgacao (a parte)', (a ->> 'ok')::boolean, null);
  -- arquivo: precisa de reserva + arquivo enviado
  a := public.cp_dep_reservar('BIA002', 'video', 'video/mp4', 100); insert into res values ('reserva com tamanho minusculo recusa', not (a ->> 'ok')::boolean, null);
  a := public.cp_dep_reservar('BIA002', 'audio', 'video/mp4', 20000); insert into res values ('audio com mime de video recusa', not (a ->> 'ok')::boolean, null);
  a := public.cp_dep_reservar('BIA002', 'video', 'application/x-sh', 20000); insert into res values ('mime perigoso recusa', not (a ->> 'ok')::boolean, null);
  a := public.cp_dep_reservar('BIA002', 'video', 'video/mp4', 60000000); insert into res values ('video acima de 50MB recusa', not (a ->> 'ok')::boolean, null);
  a := public.cp_dep_reservar('BIA002', 'audio', 'audio/webm;codecs=opus', 30000); r := a ->> 'path'; insert into res values ('reserva valida devolve caminho dentro da pasta do codigo', (a ->> 'ok')::boolean and r like 'BIA002/%.webm', a::text);
  b := public.cp_dep_enviar('BIA002', 'audio', null, '{}', r, 30000, false, null, null); insert into res values ('enviar audio SEM o arquivo ter subido recusa (sem_arquivo)', not (b ->> 'ok')::boolean and b ->> 'motivo' = 'sem_arquivo', b::text);
  begin insert into storage.objects(bucket_id, name) values ('depoimentos', 'BIA002/outro-caminho.webm'); insert into res values ('upload em caminho NAO reservado e barrado pela politica', false, null); exception when others then insert into res values ('upload em caminho NAO reservado e barrado pela politica', true, sqlerrm); end;
  begin insert into storage.objects(bucket_id, name) values ('depoimentos', r); insert into res values ('upload no caminho reservado passa', true, null); exception when others then insert into res values ('upload no caminho reservado passa', false, sqlerrm); end;
  begin perform 1 from storage.objects where bucket_id = 'depoimentos' limit 1; insert into res values ('anon NAO le o storage', not found, null); exception when others then insert into res values ('anon NAO le o storage', true, null); end;
  begin delete from storage.objects where bucket_id = 'depoimentos'; insert into res values ('anon NAO apaga do storage', not found, null); exception when others then insert into res values ('anon NAO apaga do storage', true, null); end;
  b := public.cp_dep_enviar('BIA002', 'audio', null, '{}', r, 30000, false, null, null); insert into res values ('audio com arquivo enviado vale', (b ->> 'ok')::boolean, b::text);
  b := public.cp_dep_enviar('BIA002', 'audio', null, '{}', r, 30000, false, null, null); insert into res values ('mesma reserva nao serve duas vezes', not (b ->> 'ok')::boolean, b::text);
  a := public.cp_dep_enviar('BIA002', 'texto', 'terceiro depoimento do dia pra bater o limite', '{}', null, null, false, null, null); b := public.cp_dep_enviar('BIA002', 'texto', 'quarto depoimento do dia, passa do limite de tres', '{}', null, null, false, null, null);
  insert into res values ('limite de 3 depoimentos por dia (anti-spam)', not (b ->> 'ok')::boolean and b ->> 'motivo' = 'limite', b::text);
  -- ===== pedidos e votos =====
  a := public.cp_pedido_enviar('ANA001', 'novo-jogo', 'um jogo de baixo', 'quero tocar baixo'); ped := (a ->> 'id')::bigint; insert into res values ('pedido valido', (a ->> 'ok')::boolean, a::text);
  a := public.cp_pedido_enviar('ANA001', 'lixo', 'x', null); insert into res values ('categoria invalida recusa', not (a ->> 'ok')::boolean, null);
  a := public.cp_pedido_votar('BIA002', ped); insert into res values ('outro aluno vota: 2 votos', (a ->> 'votos')::int = 2, a::text);
  a := public.cp_pedido_votar('BIA002', ped); insert into res values ('voto repetido nao soma (sem duplicar)', (a ->> 'votos')::int = 2, a::text);
  a := public.cp_pedido_votar('ANA001', ped); insert into res values ('quem pediu ja tinha 1 voto: votar de novo nao soma', (a ->> 'votos')::int = 2, a::text);
  a := public.cp_pedido_votar('BIA002', ped, false); insert into res values ('tirar o voto', (a ->> 'votos')::int = 1, a::text);
  a := public.cp_pedidos_lista('BIA002'); insert into res values ('lista publica NAO traz codigo de ninguem', not (a::text ~* 'ANA001|BIA002|"code"'), left(a::text, 120));
  insert into res values ('lista marca "meu" e "votei" so pro proprio aluno', (a -> 'pedidos' -> 0 ->> 'meu')::boolean = false and (a -> 'pedidos' -> 0 ->> 'votei')::boolean = false, null);
  for n in 1..6 loop a := public.cp_pedido_enviar('BIA002', 'bug', 'bug numero ' || n, null); end loop; insert into res values ('limite de 5 pedidos/dia (o 6o e recusado)', not (a ->> 'ok')::boolean and a ->> 'motivo' = 'limite', a::text);
  -- ===== artistas =====
  a := public.cp_artista_pedir('ANA001', 'The Beatles', 'Hey Jude', 'Uno Musical', 'amo'); insert into res values ('artista novo criado', (a ->> 'ok')::boolean and (a ->> 'novo')::boolean, a::text);
  b := public.cp_artista_pedir('BIA002', 'beatles!', null, null, null); insert into res values ('"beatles!" cai no MESMO artista de "The Beatles"', (b ->> 'artista') = (a ->> 'artista') and not (b ->> 'novo')::boolean, b::text);
  b := public.cp_artista_pedir('BIA002', 'BEATLES', 'Let it be', null, null); reset role; insert into res values ('mesmo aluno pedindo de novo nao duplica o voto (atualiza detalhes)', (select count(*) from public.cp_artistas_pedidos where artista_id = (a ->> 'artista')::bigint) = 2, null); set local role anon;
  a := public.cp_artista_pedir('ANA001', 'Legião Urbana', null, null, null); b := public.cp_artista_pedir('BIA002', 'legiao urbana', null, null, null); insert into res values ('acentos e caixa agrupam ("Legião Urbana" = "legiao urbana")', (a ->> 'artista') = (b ->> 'artista'), null);
  a := public.cp_artistas_lista('ANA001'); insert into res values ('lista de artistas: ranking por pedidos, sem codigo/comentario', exists (select 1 from jsonb_array_elements(a -> 'votacao') v where v ->> 'nome' = 'The Beatles' and (v ->> 'pedidos')::int = 2) and not (a::text ~* 'ANA001|BIA002|comentario|amo'), left(a::text, 160));
  a := public.cp_artista_pedir('ANA001', 'x', null, null, null); insert into res values ('nome curto demais recusa', not (a ->> 'ok')::boolean, null);
  reset role;
  -- ===== professora =====
  set local role authenticated; perform set_config('request.jwt.claims', '{"email":"intruso@exemplo.com"}', true);
  begin perform public.cp_admin_resumo(); insert into res values ('intruso nao ve o resumo', false, null); exception when others then insert into res values ('intruso nao ve o resumo', true, sqlerrm); end;
  begin perform * from public.cp_admin_depoimentos(); insert into res values ('intruso nao lista depoimentos', false, null); exception when others then insert into res values ('intruso nao lista depoimentos', true, null); end;
  begin perform public.cp_admin_dep_publicar(1, true, 'x'); insert into res values ('intruso nao publica', false, null); exception when others then insert into res values ('intruso nao publica', true, null); end;
  begin perform 1 from storage.objects where bucket_id = 'depoimentos'; insert into res values ('intruso (logado) nao le o arquivo', not found, null); exception when others then insert into res values ('intruso (logado) nao le o arquivo', true, null); end;
  perform set_config('request.jwt.claims', '{"email":"bea@exemplo.com"}', true);
  a := public.cp_admin_resumo(); insert into res values ('resumo: 2 respostas, satisfacao media 3, NPS', (a ->> 'respostas')::int = 2 and (a ->> 'satisfacao_media')::numeric = 3.00 and (a ->> 'nps')::int = 0, a::text);
  insert into res values ('resumo: jogos favoritos e instrumentos', jsonb_array_length(a -> 'jogos_favoritos') = 2 and jsonb_array_length(a -> 'instrumentos') = 2, null);
  insert into res values ('resumo: giros distribuidos (2 pesquisa + 2 depoimento) e figurinhas dos abertos', (a -> 'giros' ->> 'pesquisa')::int = 2 and (a -> 'giros' ->> 'depoimento')::int = 2 and (a -> 'giros' ->> 'abertos')::int = 1 and (a -> 'giros' ->> 'figurinhas')::int = q1, (a -> 'giros')::text);
  a := public.cp_admin_resumo(null, null, 'amigo'); insert into res values ('filtro por modalidade (amigo = 1 resposta)', (a ->> 'respostas')::int = 1 and (a ->> 'satisfacao_media')::numeric = 5, null);
  a := public.cp_admin_resumo(now() + interval '1 day', null); insert into res values ('filtro por periodo (futuro = 0 respostas, NPS nulo)', (a ->> 'respostas')::int = 0 and (a -> 'nps') = 'null'::jsonb, null);
  insert into res values ('lista de pesquisas traz o codigo (so pra Bea)', (select count(*) from public.cp_admin_pesquisas()) = 2 and (select count(*) from public.cp_admin_pesquisas(null, null, 'amigo')) = 1, null);
  -- publicar: sem autorizacao nao; menor sem verificacao nao; com tudo sim
  a := public.cp_admin_dep_publicar(dep, true, 'Bia'); insert into res values ('NAO publica sem autorizacao do aluno', not (a ->> 'ok')::boolean and a ->> 'motivo' = 'sem_autorizacao', a::text);
  a := public.cp_admin_dep_publicar(n, true, 'Ana'); insert into res values ('NAO publica menor sem responsavel verificado', not (a ->> 'ok')::boolean and a ->> 'motivo' = 'responsavel', a::text);
  a := public.cp_admin_dep_verificar_responsavel(n); insert into res values ('Bea verifica o responsavel', (a ->> 'ok')::boolean, null);
  a := public.cp_admin_dep_publicar(n, true, 'Ana'); insert into res values ('agora publica', (a ->> 'ok')::boolean, a::text);
  reset role; set local role anon;
  a := public.cp_dep_publicos(); insert into res values ('pagina publica mostra o depoimento autorizado, sem codigo nem contato', jsonb_array_length(a) = 1 and a -> 0 ->> 'nome' = 'Ana' and not (a::text ~* 'ANA001|maria|exemplo.com'), a::text);
  a := public.cp_dep_autorizar('ANA001', n, false); insert into res values ('aluno RETIRA a autorizacao', (a ->> 'ok')::boolean, null);
  a := public.cp_dep_publicos(); insert into res values ('retirou: sai da pagina publica na hora', jsonb_array_length(a) = 0, a::text);
  a := public.cp_dep_autorizar('ANA001', n, true); insert into res values ('autorizou de novo: continua oculto ate a Bea publicar', jsonb_array_length(public.cp_dep_publicos()) = 0, null);
  a := public.cp_dep_excluir('ANA001', n); insert into res values ('aluno apaga o depoimento', (a ->> 'ok')::boolean, null);
  reset role;
  insert into res values ('apagar: texto e contato do responsavel somem; os 2 giros ganhos ficam', (select texto is null and responsavel_contato is null and excluido_em is not null from public.cp_depoimentos where id = n) and (select count(*) from public.cp_giros where code = 'ANA001') = 2, null);
  set local role authenticated; perform set_config('request.jwt.claims', '{"email":"bea@exemplo.com"}', true);
  -- pedidos/artistas (professora)
  a := public.cp_admin_pedido_status(ped, 'planejado'); reset role; insert into res values ('Bea muda status do pedido', (a ->> 'ok')::boolean and (select status from public.cp_pedidos where id = ped) = 'planejado', null); set local role authenticated;
  a := public.cp_admin_pedido_status(ped, 'inventado'); insert into res values ('status invalido recusa', not (a ->> 'ok')::boolean, null);
  set local role anon; a := public.cp_pedidos_lista('ANA001'); insert into res values ('aluno ve o status novo', (select p ->> 'status' from jsonb_array_elements(a -> 'pedidos') p where (p ->> 'id')::bigint = ped) = 'planejado', null);
  reset role; set local role authenticated; perform set_config('request.jwt.claims', '{"email":"bea@exemplo.com"}', true);
  a := public.cp_admin_pedido_status(ped, null, true); set local role anon; insert into res values ('pedido ocultado some da lista', not exists (select 1 from jsonb_array_elements(public.cp_pedidos_lista('ANA001') -> 'pedidos') p where (p ->> 'id')::bigint = ped), null);
  reset role; set local role authenticated; perform set_config('request.jwt.claims', '{"email":"bea@exemplo.com"}', true);
  insert into res values ('Bea exporta pedidos (com codigo)', (select count(*) from public.cp_admin_pedidos()) >= 6, null);
  -- juntar artistas
  set local role anon; perform public.cp_artista_pedir('ANA001', 'Beatle', null, null, null); reset role; set local role authenticated; perform set_config('request.jwt.claims', '{"email":"bea@exemplo.com"}', true);
  insert into res values ('"Beatle" virou artista separado (ainda nao juntado)', (select count(*) from public.cp_admin_artistas() where nome = 'Beatle') = 1, null);
  a := public.cp_admin_artista_juntar((select id from public.cp_admin_artistas() where nome = 'Beatle'), (select id from public.cp_admin_artistas() where nome = 'The Beatles')); insert into res values ('Bea junta "Beatle" em "The Beatles" (quem ja pedia os dois conta 1 vez)', (a ->> 'ok')::boolean and (select pedidos from public.cp_admin_artistas() where nome = 'The Beatles') = 2, a::text);
  set local role anon; a := public.cp_artista_pedir('BIA002', 'Beatle', null, null, null); reset role; insert into res values ('depois de juntar, "Beatle" cai no destino', not (a ->> 'novo')::boolean, a::text);
  set local role authenticated; perform set_config('request.jwt.claims', '{"email":"bea@exemplo.com"}', true);
  a := public.cp_admin_artista_status((select id from public.cp_admin_artistas() where nome = 'The Beatles'), 'adicionado'); set local role anon;
  insert into res values ('artista adicionado sai da votacao e vai pra "adicionados"', (public.cp_artistas_lista('ANA001') -> 'adicionados' -> 0 ->> 'nome') = 'The Beatles' and not exists (select 1 from jsonb_array_elements(public.cp_artistas_lista('ANA001') -> 'votacao') v where v ->> 'nome' = 'The Beatles'), null);
  reset role;
  -- peso 45/35/20 do sorteio (1000 sorteios): tolerancia larga
  select count(*) filter (where q = 1), count(*) filter (where q = 2), count(*) filter (where q = 3) into q1, q2, n from (select public._cp_qtd() q from generate_series(1, 4000)) s;
  insert into res values ('pesos 45/35/20 respeitados (4000 sorteios)', abs(q1 / 40.0 - 45) < 4 and abs(q2 / 40.0 - 35) < 4 and abs(n / 40.0 - 20) < 4, q1 || '/' || q2 || '/' || n);
end $t$;
select case when ok then 'PASS' else 'FAIL' end as r, t, coalesce(left(d, 140), '') as detalhe from res order by (not ok) desc, t;
rollback;
