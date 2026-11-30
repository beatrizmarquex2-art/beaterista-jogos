-- CENTRAL DE PARTICIPAÇÃO do Beaterista Play (nov/2026): pesquisa de satisfação (a cada 30 dias), depoimentos (texto, áudio, vídeo), pedidos de atualização
-- com votos e status, "quem você quer ver no Play?" (bandas e artistas) e o GIRO ESPECIAL (Paul & Billie), a recompensa surpresa.
--
-- >>> Aplicada no Supabase "beaterista-app" em 30/nov/2026, com a aprovação da Bea (o banco é protegido). Seguro rodar de novo. <<<
--
-- Regras de segurança (mesmo desenho das migrações 011/018/023):
--  * TODAS as tabelas são fechadas (RLS ligado, nada liberado pra anon/authenticated). O site só chama funções cp_* (security definer).
--  * O código do aluno é validado NO SERVIDOR (fig_valido, da 011) em toda chamada. Código desativado/inexistente = recusa.
--  * Recompensa = linha em cp_giros, criada na MESMA transação do envio, com chave única (code, chave): enviar duas vezes, recarregar a página
--    ou trocar de aparelho nunca gera um 2º giro. A quantidade (1 a 3, pesos 45/35/20 = ROLETA_QTD do álbum) é sorteada no servidor
--    ao criar o giro e só é revelada quando o aluno abre (cp_giro_abrir, idempotente: abrir de novo devolve o mesmo número).
--  * Nada de estrelas/moedas/giros comuns é tocado. Giro não se compra e não tem aposta.
--  * Dados pessoais nunca saem nas listas públicas (pedidos, artistas, depoimentos só com autorização).
--  * Anti-spam: limites por código (por dia) e um limite global por minuto, como em fig_entrar.
--  * Arquivos de depoimento (áudio/vídeo): bucket PRIVADO "depoimentos"; o aluno só consegue enviar para um caminho previamente reservado
--    por cp_dep_reservar (uso único, vence em 30 min); só a professora (is_allowed) lê.
-- Seguro rodar de novo.

create extension if not exists pgcrypto;

-- ---------- utilidades ----------
create or replace function public._bea_exige() returns void language plpgsql security definer set search_path = public as $$
begin if not public.is_allowed() then raise exception 'nao autorizado'; end if; end $$;
revoke all on function public._bea_exige() from public;

-- nome de artista "igual" ao outro: minúsculas, sem acento, sem pontuação, sem "a/o/the/banda" no começo ("The Beatles" = "beatles" = "Beatles!")
create or replace function public.cp_norm(t text) returns text language sql immutable as $$
  select regexp_replace(regexp_replace(
    regexp_replace(translate(lower(btrim(coalesce(t, ''))), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'), '[^a-z0-9 ]', '', 'g'),
    '^(the|a|o|as|os|banda|grupo|conjunto) +', ''), ' +', '', 'g');
$$;

alter function public.cp_norm(text) set search_path = public;

-- ---------- pesquisa de satisfação ----------
create table if not exists public.cp_pesquisas (
  id bigserial primary key,
  code text not null check (code ~ '^[A-Z0-9]{4,12}$'),
  criado_em timestamptz not null default now(),
  nota smallint not null check (nota between 1 and 5),
  jogo_favorito text check (jogo_favorito is null or char_length(jogo_favorito) <= 60),
  aprendendo text not null check (aprendendo in ('sim', 'mais-ou-menos', 'nao')),
  instrumento text check (instrumento is null or char_length(instrumento) <= 40),
  nps smallint not null check (nps between 0 and 10),
  melhorar text check (melhorar is null or char_length(melhorar) <= 1000),
  conteudo text check (conteudo is null or char_length(conteudo) <= 1000),
  categoria text,   -- cópia de alunos_codigos.categoria no momento do envio (modalidade de acesso); null se o código é do álbum (BEA-0000)
  curso text        -- reservado: o app pode mandar o "caminho" atual do aluno (ex.: 'bateria'); sem isso fica null
);
create index if not exists cp_pesquisas_code_idx on public.cp_pesquisas (code, criado_em desc);
alter table public.cp_pesquisas enable row level security;
revoke all on public.cp_pesquisas from anon, authenticated;
revoke all on sequence public.cp_pesquisas_id_seq from anon, authenticated;

-- ---------- giro especial ----------
create table if not exists public.cp_giros (
  id bigserial primary key,
  code text not null check (code ~ '^[A-Z0-9]{4,12}$'),
  tipo text not null check (tipo in ('pesquisa', 'depoimento')),
  chave text not null check (char_length(chave) <= 60),            -- 'pesquisa:<id>' | 'depoimento:primeiro'
  qtd smallint not null check (qtd between 1 and 3),                -- sorteada no servidor ao criar; revelada só ao abrir
  criado_em timestamptz not null default now(),
  aberto_em timestamptz,
  unique (code, chave)
);
alter table public.cp_giros enable row level security;
revoke all on public.cp_giros from anon, authenticated;
revoke all on sequence public.cp_giros_id_seq from anon, authenticated;

-- 1 a 3 figurinhas, pesos 45 / 35 / 20 (os mesmos da roleta do álbum: ROLETA_QTD em js/figurinhas/album-logic.js). random() roda no servidor.
create or replace function public._cp_qtd() returns smallint language sql volatile as $$
  select (case when r < 0.45 then 1 when r < 0.80 then 2 else 3 end)::smallint from (select random() as r) x;
$$;
revoke all on function public._cp_qtd() from public;

-- ---------- depoimentos ----------
create table if not exists public.cp_depoimentos (
  id bigserial primary key,
  code text not null check (code ~ '^[A-Z0-9]{4,12}$'),
  criado_em timestamptz not null default now(),
  tipo text not null check (tipo in ('texto', 'audio', 'video')),
  texto text check (texto is null or char_length(texto) <= 2000),
  respostas jsonb not null default '{}'::jsonb check (length(respostas::text) <= 4000),   -- as 4 perguntas guia (opcionais)
  arquivo_path text check (arquivo_path is null or char_length(arquivo_path) <= 200),
  arquivo_mime text check (arquivo_mime is null or char_length(arquivo_mime) <= 60),
  arquivo_bytes bigint check (arquivo_bytes is null or arquivo_bytes between 1 and 52428800),
  menor boolean not null default false,
  responsavel_nome text check (responsavel_nome is null or char_length(responsavel_nome) <= 80),
  responsavel_contato text check (responsavel_contato is null or char_length(responsavel_contato) <= 120),
  responsavel_verificado_em timestamptz,                -- a professora confirma com o responsável (ligação/WhatsApp) e marca aqui
  autoriza boolean not null default false,              -- autorização de divulgação: PERGUNTADA À PARTE, nunca condiciona o giro
  autoriza_em timestamptz,
  autoriza_retirada_em timestamptz,
  status text not null default 'recebido' check (status in ('recebido', 'publicado', 'oculto')),
  nome_exibicao text check (nome_exibicao is null or char_length(nome_exibicao) <= 40),
  publicado_em timestamptz,
  excluido_em timestamptz,                              -- o aluno/responsável pediu pra apagar: texto some na hora; arquivo entra na fila de apagar
  arquivo_apagar boolean not null default false,
  categoria text
);
create index if not exists cp_dep_code_idx on public.cp_depoimentos (code, criado_em desc);
alter table public.cp_depoimentos enable row level security;
revoke all on public.cp_depoimentos from anon, authenticated;
revoke all on sequence public.cp_depoimentos_id_seq from anon, authenticated;

create table if not exists public.cp_dep_reservas (    -- caminho reservado pro upload (uso único)
  path text primary key,
  code text not null,
  mime text not null,
  criado_em timestamptz not null default now(),
  usado boolean not null default false
);
alter table public.cp_dep_reservas enable row level security;
revoke all on public.cp_dep_reservas from anon, authenticated;

-- ---------- pedidos de atualização ----------
create table if not exists public.cp_pedidos (
  id bigserial primary key,
  code text not null check (code ~ '^[A-Z0-9]{4,12}$'),     -- NUNCA sai nas listas públicas
  criado_em timestamptz not null default now(),
  categoria text not null check (categoria in ('novo-jogo', 'novas-fases', 'instrumentos', 'visual', 'figurinhas', 'bug', 'conteudo', 'outros')),
  titulo text not null check (char_length(titulo) between 3 and 80),
  descricao text check (descricao is null or char_length(descricao) <= 800),
  status text not null default 'recebido' check (status in ('recebido', 'analise', 'planejado', 'desenvolvimento', 'implementado')),
  status_em timestamptz not null default now(),
  oculto boolean not null default false                      -- a professora esconde spam/ofensa
);
alter table public.cp_pedidos enable row level security;
revoke all on public.cp_pedidos from anon, authenticated;
revoke all on sequence public.cp_pedidos_id_seq from anon, authenticated;

create table if not exists public.cp_votos (
  pedido_id bigint not null references public.cp_pedidos(id) on delete cascade,
  code text not null,
  criado_em timestamptz not null default now(),
  primary key (pedido_id, code)                                -- sem voto duplicado, mesmo com 2 aparelhos
);
alter table public.cp_votos enable row level security;
revoke all on public.cp_votos from anon, authenticated;

-- ---------- bandas e artistas ----------
create table if not exists public.cp_artistas (
  id bigserial primary key,
  norm text not null unique,                                   -- cp_norm(nome): agrupa nomes equivalentes
  nome text not null check (char_length(nome) between 2 and 80),   -- como aparece (o 1º nome enviado, ou o que a professora escolher)
  status text not null default 'votacao' check (status in ('votacao', 'adicionado', 'recusado')),
  adicionado_em timestamptz,
  criado_em timestamptz not null default now()
);
alter table public.cp_artistas enable row level security;
revoke all on public.cp_artistas from anon, authenticated;
revoke all on sequence public.cp_artistas_id_seq from anon, authenticated;

create table if not exists public.cp_artistas_alias (          -- "Beatles" juntado em "The Beatles" pela professora: pedidos novos caem no mesmo artista
  norm text primary key,
  artista_id bigint not null references public.cp_artistas(id) on delete cascade
);
alter table public.cp_artistas_alias enable row level security;
revoke all on public.cp_artistas_alias from anon, authenticated;

create table if not exists public.cp_artistas_pedidos (
  id bigserial primary key,
  artista_id bigint not null references public.cp_artistas(id) on delete cascade,
  code text not null,
  criado_em timestamptz not null default now(),
  musica text check (musica is null or char_length(musica) <= 80),
  jogo text check (jogo is null or char_length(jogo) <= 60),
  comentario text check (comentario is null or char_length(comentario) <= 400),
  unique (artista_id, code)                                    -- 1 voto por aluno por artista (pedir de novo só atualiza os detalhes)
);
alter table public.cp_artistas_pedidos enable row level security;
revoke all on public.cp_artistas_pedidos from anon, authenticated;
revoke all on sequence public.cp_artistas_pedidos_id_seq from anon, authenticated;

create table if not exists public.cp_falhas (em timestamptz not null default now());   -- limite global por minuto (anti-flood), como fig_falhas
alter table public.cp_falhas enable row level security;
revoke all on public.cp_falhas from anon, authenticated;

-- ---------- guarda comum: código válido + anti-flood ----------
create or replace function public._cp_guarda(p_code text) returns text language plpgsql security definer set search_path = public as $$
declare c text := public.fig_canon(p_code);
begin
  insert into public.cp_falhas default values;
  delete from public.cp_falhas where em < now() - interval '2 minutes';
  if (select count(*) from public.cp_falhas where em > now() - interval '1 minute') > 300 then raise exception 'muitas tentativas, espere um minuto'; end if;
  if c is null or public.fig_valido(c) is null then return null; end if;
  return c;
end $$;
revoke all on function public._cp_guarda(text) from public;

create or replace function public._cp_categoria(c text) returns text language plpgsql stable security definer set search_path = public as $$
declare r text;
begin
  begin execute 'select categoria from public.alunos_codigos where code = $1' into r using c; exception when others then r := null; end;
  return r;
end $$;
revoke all on function public._cp_categoria(text) from public;

-- cria o giro (idempotente). Devolve o id do giro novo, ou null se esse (code, chave) já tinha giro.
create or replace function public._cp_dar_giro(c text, p_tipo text, p_chave text) returns bigint language plpgsql security definer set search_path = public as $$
declare v bigint;
begin
  insert into public.cp_giros(code, tipo, chave, qtd) values (c, p_tipo, p_chave, public._cp_qtd()) on conflict (code, chave) do nothing returning id into v;
  return v;
end $$;
revoke all on function public._cp_dar_giro(text, text, text) from public;

-- ===================== ALUNO: PESQUISA =====================
create or replace function public.cp_pesquisa_estado(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public._cp_guarda(p_code); ult timestamptz;
begin
  if c is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  select max(criado_em) into ult from public.cp_pesquisas where code = c;
  return jsonb_build_object('ok', true, 'disponivel', ult is null or ult + interval '30 days' <= now(), 'proxima', case when ult is null then null else ult + interval '30 days' end, 'ultima', ult);
end $$;

create or replace function public.cp_pesquisa_enviar(p_code text, p_nota int, p_jogo text, p_aprendendo text, p_instrumento text, p_nps int, p_melhorar text, p_conteudo text, p_curso text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public._cp_guarda(p_code); ult timestamptz; v_id bigint; g bigint;
begin
  if c is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  perform pg_advisory_xact_lock(hashtext('cp:pesq:' || c));                                       -- 2 aparelhos ao mesmo tempo: um espera o outro
  select max(criado_em) into ult from public.cp_pesquisas where code = c;
  if ult is not null and ult + interval '30 days' > now() then return jsonb_build_object('ok', false, 'motivo', 'cedo', 'proxima', ult + interval '30 days'); end if;
  if p_nota is null or p_nota not between 1 and 5 or p_nps is null or p_nps not between 0 and 10 or p_aprendendo not in ('sim', 'mais-ou-menos', 'nao') then return jsonb_build_object('ok', false, 'motivo', 'dados'); end if;
  insert into public.cp_pesquisas(code, nota, jogo_favorito, aprendendo, instrumento, nps, melhorar, conteudo, categoria, curso)
  values (c, p_nota, nullif(left(btrim(coalesce(p_jogo, '')), 60), ''), p_aprendendo, nullif(left(btrim(coalesce(p_instrumento, '')), 40), ''), p_nps,
          nullif(left(btrim(coalesce(p_melhorar, '')), 1000), ''), nullif(left(btrim(coalesce(p_conteudo, '')), 1000), ''), public._cp_categoria(c), nullif(left(btrim(coalesce(p_curso, '')), 30), ''))
  returning id into v_id;
  g := public._cp_dar_giro(c, 'pesquisa', 'pesquisa:' || v_id);                                  -- a recompensa NÃO depende da nota
  return jsonb_build_object('ok', true, 'giro', g, 'proxima', now() + interval '30 days');
end $$;

-- ===================== ALUNO: GIRO ESPECIAL =====================
-- giros ainda fechados (sem a quantidade: ela é surpresa). Qualquer aparelho com o código vê os mesmos giros.
create or replace function public.cp_giros_pendentes(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public._cp_guarda(p_code);
begin
  if c is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  return jsonb_build_object('ok', true, 'giros', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'tipo', tipo, 'criado_em', criado_em) order by id) from public.cp_giros where code = c and aberto_em is null), '[]'::jsonb));
end $$;

-- abre o giro. Atômico: dois aparelhos abrindo juntos recebem o MESMO resultado; abrir de novo devolve o mesmo número (ja = true).
create or replace function public.cp_giro_abrir(p_code text, p_id bigint) returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public._cp_guarda(p_code); q smallint; ja boolean := false;
begin
  if c is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  update public.cp_giros set aberto_em = now() where id = p_id and code = c and aberto_em is null returning qtd into q;
  if q is null then select qtd into q from public.cp_giros where id = p_id and code = c and aberto_em is not null; ja := true; end if;
  if q is null then return jsonb_build_object('ok', false, 'motivo', 'giro'); end if;
  return jsonb_build_object('ok', true, 'qtd', q, 'ja', ja, 'id', p_id);
end $$;

-- giros já abertos (pra outro aparelho colar no álbum o que ainda não colou: o id do pacote é giro:<id>:<qtd>, as figurinhas saem da mesma semente)
create or replace function public.cp_giros_abertos(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public._cp_guarda(p_code);
begin
  if c is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  return jsonb_build_object('ok', true, 'giros', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'qtd', qtd, 'tipo', tipo) order by id) from public.cp_giros where code = c and aberto_em is not null), '[]'::jsonb));
end $$;

-- ===================== ALUNO: DEPOIMENTOS =====================
create or replace function public.cp_dep_reservar(p_code text, p_tipo text, p_mime text, p_bytes bigint) returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public._cp_guarda(p_code); p text;
begin
  if c is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  if p_tipo not in ('audio', 'video') or p_mime !~ '^(audio|video)/[a-z0-9.+-]{2,40}(;.*)?$' or (p_tipo = 'audio' and p_mime not like 'audio/%') or (p_tipo = 'video' and p_mime not like 'video/%')
     or p_bytes is null or p_bytes < 1000 or p_bytes > (case when p_tipo = 'audio' then 15728640 else 52428800 end) then return jsonb_build_object('ok', false, 'motivo', 'arquivo'); end if;
  if (select count(*) from public.cp_dep_reservas where code = c and criado_em > now() - interval '1 day') >= 6 then return jsonb_build_object('ok', false, 'motivo', 'limite'); end if;
  p := c || '/' || to_char(now(), 'YYYYMMDD') || '-' || encode(gen_random_bytes(8), 'hex') || case when p_mime like '%mp4%' then '.mp4' when p_mime like '%webm%' then '.webm' when p_mime like '%ogg%' then '.ogg' when p_mime like '%mpeg%' then '.mp3' when p_mime like '%quicktime%' then '.mov' else '.bin' end;
  insert into public.cp_dep_reservas(path, code, mime) values (p, c, split_part(p_mime, ';', 1));
  return jsonb_build_object('ok', true, 'path', p);
end $$;

-- p_resp = { gosta, aprendeu, jogo, mudou } (opcionais). p_autoriza e a autorização de menor são tratados à parte (cp_dep_autorizar).
create or replace function public.cp_dep_enviar(p_code text, p_tipo text, p_texto text, p_resp jsonb, p_path text, p_bytes bigint, p_menor boolean, p_resp_nome text, p_resp_contato text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public._cp_guarda(p_code); v_id bigint; g bigint; rv public.cp_dep_reservas; t text := nullif(left(btrim(coalesce(p_texto, '')), 2000), ''); resp jsonb := '{}'::jsonb; k text;
begin
  if c is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  if p_tipo not in ('texto', 'audio', 'video') then return jsonb_build_object('ok', false, 'motivo', 'dados'); end if;
  if p_resp is not null and jsonb_typeof(p_resp) = 'object' then foreach k in array array['gosta', 'aprendeu', 'jogo', 'mudou'] loop if nullif(btrim(coalesce(p_resp ->> k, '')), '') is not null then resp := resp || jsonb_build_object(k, left(btrim(p_resp ->> k), 500)); end if; end loop; end if;
  if p_tipo = 'texto' and (t is null or char_length(t) < 10) then return jsonb_build_object('ok', false, 'motivo', 'curto'); end if;   -- "válido" = tem conteúdo; o teor (elogio ou crítica) não importa
  if (select count(*) from public.cp_depoimentos where code = c and criado_em > now() - interval '1 day' and excluido_em is null) >= 3 then return jsonb_build_object('ok', false, 'motivo', 'limite'); end if;
  if p_tipo <> 'texto' then
    select * into rv from public.cp_dep_reservas where path = p_path and code = c and not usado and criado_em > now() - interval '30 minutes' for update;
    if rv.path is null then return jsonb_build_object('ok', false, 'motivo', 'arquivo'); end if;
    if not exists (select 1 from storage.objects o where o.bucket_id = 'depoimentos' and o.name = p_path) then return jsonb_build_object('ok', false, 'motivo', 'sem_arquivo'); end if;  -- o envio do arquivo precisa ter terminado
    update public.cp_dep_reservas set usado = true where path = p_path;
  end if;
  if coalesce(p_menor, false) and (nullif(btrim(coalesce(p_resp_nome, '')), '') is null or nullif(btrim(coalesce(p_resp_contato, '')), '') is null) then
    -- menor sem responsável: o depoimento é recebido normalmente (e o giro sai), mas NUNCA poderá ser publicado sem a verificação do responsável
    null;
  end if;
  insert into public.cp_depoimentos(code, tipo, texto, respostas, arquivo_path, arquivo_mime, arquivo_bytes, menor, responsavel_nome, responsavel_contato, categoria)
  values (c, p_tipo, t, resp, case when p_tipo = 'texto' then null else p_path end, case when p_tipo = 'texto' then null else rv.mime end, case when p_tipo = 'texto' then null else p_bytes end,
          coalesce(p_menor, false), nullif(left(btrim(coalesce(p_resp_nome, '')), 80), ''), nullif(left(btrim(coalesce(p_resp_contato, '')), 120), ''), public._cp_categoria(c))
  returning id into v_id;
  perform pg_advisory_xact_lock(hashtext('cp:dep:' || c));
  g := public._cp_dar_giro(c, 'depoimento', 'depoimento:primeiro');                               -- só o 1º depoimento válido dá giro; os outros não
  return jsonb_build_object('ok', true, 'id', v_id, 'giro', g);
end $$;

-- autorização de divulgação: pergunta SEPARADA (o giro já saiu no envio). Pode ser dada ou retirada quando quiser.
create or replace function public.cp_dep_autorizar(p_code text, p_id bigint, p_autoriza boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public._cp_guarda(p_code);
begin
  if c is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  update public.cp_depoimentos set autoriza = coalesce(p_autoriza, false),
    autoriza_em = case when coalesce(p_autoriza, false) then now() else autoriza_em end,
    autoriza_retirada_em = case when coalesce(p_autoriza, false) then null else now() end,
    status = case when coalesce(p_autoriza, false) then status else case when status = 'publicado' then 'oculto' else status end end,   -- retirou: sai do ar na hora
    publicado_em = case when coalesce(p_autoriza, false) then publicado_em else null end
  where id = p_id and code = c and excluido_em is null;
  if not found then return jsonb_build_object('ok', false, 'motivo', 'dep'); end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.cp_dep_meus(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public._cp_guarda(p_code);
begin
  if c is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  return jsonb_build_object('ok', true, 'deps', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'tipo', tipo, 'criado_em', criado_em, 'autoriza', autoriza, 'publicado', status = 'publicado', 'menor', menor, 'verificado', responsavel_verificado_em is not null) order by id desc)
    from public.cp_depoimentos where code = c and excluido_em is null), '[]'::jsonb), 'tem_giro_dep', exists (select 1 from public.cp_giros where code = c and chave = 'depoimento:primeiro'));
end $$;

-- apagar o depoimento (aluno/responsável): o texto some agora; o arquivo vai pra fila de apagar (a professora apaga no armazenamento)
create or replace function public.cp_dep_excluir(p_code text, p_id bigint) returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public._cp_guarda(p_code);
begin
  if c is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  update public.cp_depoimentos set excluido_em = now(), texto = null, respostas = '{}'::jsonb, status = 'oculto', publicado_em = null, autoriza = false, autoriza_retirada_em = now(),
    arquivo_apagar = arquivo_path is not null, responsavel_nome = null, responsavel_contato = null where id = p_id and code = c and excluido_em is null;
  if not found then return jsonb_build_object('ok', false, 'motivo', 'dep'); end if;
  return jsonb_build_object('ok', true);   -- o giro já ganho continua do aluno (apagar não tira recompensa)
end $$;

-- depoimentos publicados (página de vendas / app): só os autorizados, publicados pela professora e, se menor, com o responsável verificado. Sem código, sem contato.
create or replace function public.cp_dep_publicos() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'tipo', tipo, 'texto', texto, 'nome', coalesce(nome_exibicao, 'aluno(a)'), 'em', publicado_em) order by publicado_em desc), '[]'::jsonb)
  from public.cp_depoimentos where status = 'publicado' and autoriza and excluido_em is null and (not menor or responsavel_verificado_em is not null) and tipo = 'texto';
$$;

-- ===================== ALUNO: PEDIDOS =====================
create or replace function public.cp_pedido_enviar(p_code text, p_categoria text, p_titulo text, p_descricao text) returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public._cp_guarda(p_code); v_id bigint; t text := left(btrim(regexp_replace(coalesce(p_titulo, ''), '\s+', ' ', 'g')), 80);
begin
  if c is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  if p_categoria not in ('novo-jogo', 'novas-fases', 'instrumentos', 'visual', 'figurinhas', 'bug', 'conteudo', 'outros') or char_length(t) < 3 then return jsonb_build_object('ok', false, 'motivo', 'dados'); end if;
  if (select count(*) from public.cp_pedidos where code = c and criado_em > now() - interval '1 day') >= 5 then return jsonb_build_object('ok', false, 'motivo', 'limite'); end if;
  insert into public.cp_pedidos(code, categoria, titulo, descricao) values (c, p_categoria, t, nullif(left(btrim(coalesce(p_descricao, '')), 800), '')) returning id into v_id;
  insert into public.cp_votos(pedido_id, code) values (v_id, c);                                   -- quem pede já conta como 1 voto
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

create or replace function public.cp_pedidos_lista(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public._cp_guarda(p_code);
begin
  if c is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  return jsonb_build_object('ok', true, 'pedidos', coalesce((select jsonb_agg(x order by (x ->> 'votos')::int desc, (x ->> 'id')::bigint desc) from (
    select jsonb_build_object('id', p.id, 'categoria', p.categoria, 'titulo', p.titulo, 'descricao', p.descricao, 'status', p.status, 'status_em', p.status_em,
      'votos', (select count(*) from public.cp_votos v where v.pedido_id = p.id), 'votei', exists (select 1 from public.cp_votos v where v.pedido_id = p.id and v.code = c), 'meu', p.code = c) as x
    from public.cp_pedidos p where not p.oculto order by p.id desc limit 200) s), '[]'::jsonb));   -- sem code de ninguém
end $$;

create or replace function public.cp_pedido_votar(p_code text, p_id bigint, p_voto boolean default true) returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public._cp_guarda(p_code); n int;
begin
  if c is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  if not exists (select 1 from public.cp_pedidos where id = p_id and not oculto) then return jsonb_build_object('ok', false, 'motivo', 'pedido'); end if;
  if coalesce(p_voto, true) then
    if (select count(*) from public.cp_votos where code = c and criado_em > now() - interval '1 day') >= 60 then return jsonb_build_object('ok', false, 'motivo', 'limite'); end if;
    insert into public.cp_votos(pedido_id, code) values (p_id, c) on conflict do nothing;
  else delete from public.cp_votos where pedido_id = p_id and code = c; end if;
  select count(*) into n from public.cp_votos where pedido_id = p_id;
  return jsonb_build_object('ok', true, 'votos', n, 'votei', coalesce(p_voto, true));
end $$;

-- ===================== ALUNO: BANDAS E ARTISTAS =====================
create or replace function public.cp_artista_pedir(p_code text, p_nome text, p_musica text, p_jogo text, p_comentario text) returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public._cp_guarda(p_code); nm text := left(btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g')), 80); nn text := public.cp_norm(nm); a bigint; novo boolean := false;
begin
  if c is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  if char_length(nm) < 2 or char_length(nn) < 2 then return jsonb_build_object('ok', false, 'motivo', 'dados'); end if;
  perform pg_advisory_xact_lock(hashtext('cp:art:' || nn));                                         -- 2 alunos pedindo o mesmo nome juntos não criam 2 artistas
  select artista_id into a from public.cp_artistas_alias where norm = nn;
  if a is null then select id into a from public.cp_artistas where norm = nn; end if;
  if (select count(*) from public.cp_artistas_pedidos where code = c and criado_em > now() - interval '1 day') >= 10 then return jsonb_build_object('ok', false, 'motivo', 'limite'); end if;
  if a is null then insert into public.cp_artistas(norm, nome) values (nn, nm) returning id into a; novo := true; end if;
  insert into public.cp_artistas_pedidos(artista_id, code, musica, jogo, comentario)
  values (a, c, nullif(left(btrim(coalesce(p_musica, '')), 80), ''), nullif(left(btrim(coalesce(p_jogo, '')), 60), ''), nullif(left(btrim(coalesce(p_comentario, '')), 400), ''))
  on conflict (artista_id, code) do update set musica = coalesce(excluded.musica, public.cp_artistas_pedidos.musica), jogo = coalesce(excluded.jogo, public.cp_artistas_pedidos.jogo), comentario = coalesce(excluded.comentario, public.cp_artistas_pedidos.comentario);
  return jsonb_build_object('ok', true, 'artista', a, 'novo', novo);
end $$;

-- o que o aluno vê: artistas em votação (ranking) e os adicionados há pouco. Só número de pedidos; nenhum código, nenhum comentário.
create or replace function public.cp_artistas_lista(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := public._cp_guarda(p_code);
begin
  if c is null then return jsonb_build_object('ok', false, 'motivo', 'codigo'); end if;
  return jsonb_build_object('ok', true,
    'votacao', coalesce((select jsonb_agg(x order by (x ->> 'pedidos')::int desc, x ->> 'nome') from (select jsonb_build_object('id', a.id, 'nome', a.nome, 'pedidos', (select count(*) from public.cp_artistas_pedidos p where p.artista_id = a.id),
       'pedi', exists (select 1 from public.cp_artistas_pedidos p where p.artista_id = a.id and p.code = c)) x from public.cp_artistas a where a.status = 'votacao' order by (select count(*) from public.cp_artistas_pedidos p where p.artista_id = a.id) desc limit 50) s), '[]'::jsonb),
    'adicionados', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'nome', a.nome, 'em', a.adicionado_em) order by a.adicionado_em desc) from (select * from public.cp_artistas where status = 'adicionado' order by adicionado_em desc limit 20) a), '[]'::jsonb));
end $$;

-- ===================== PROFESSORA (só is_allowed) =====================
create or replace function public.cp_admin_resumo(p_de timestamptz default null, p_ate timestamptz default null, p_categoria text default null, p_curso text default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare de timestamptz := coalesce(p_de, '-infinity'); ate timestamptz := coalesce(p_ate, 'infinity'); n int; prom int; det int; r jsonb;
begin
  perform public._bea_exige();
  select count(*), count(*) filter (where nps >= 9), count(*) filter (where nps <= 6) into n, prom, det from public.cp_pesquisas where criado_em between de and ate and (p_categoria is null or categoria = p_categoria) and (p_curso is null or curso = p_curso);
  r := jsonb_build_object(
    'respostas', n,
    'satisfacao_media', (select round(avg(nota)::numeric, 2) from public.cp_pesquisas where criado_em between de and ate and (p_categoria is null or categoria = p_categoria) and (p_curso is null or curso = p_curso)),
    'nps', case when n = 0 then null else round(100.0 * (prom - det) / n) end,
    'aprendizado', (select coalesce(jsonb_object_agg(aprendendo, q), '{}'::jsonb) from (select aprendendo, count(*) q from public.cp_pesquisas where criado_em between de and ate and (p_categoria is null or categoria = p_categoria) and (p_curso is null or curso = p_curso) group by 1) s),
    'jogos_favoritos', (select coalesce(jsonb_agg(jsonb_build_object('nome', jogo_favorito, 'q', q) order by q desc), '[]'::jsonb) from (select jogo_favorito, count(*) q from public.cp_pesquisas where jogo_favorito is not null and criado_em between de and ate and (p_categoria is null or categoria = p_categoria) and (p_curso is null or curso = p_curso) group by 1 order by 2 desc limit 10) s),
    'instrumentos', (select coalesce(jsonb_agg(jsonb_build_object('nome', instrumento, 'q', q) order by q desc), '[]'::jsonb) from (select lower(instrumento) instrumento, count(*) q from public.cp_pesquisas where instrumento is not null and criado_em between de and ate and (p_categoria is null or categoria = p_categoria) and (p_curso is null or curso = p_curso) group by 1 order by 2 desc limit 10) s),
    'artistas', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'nome', a.nome, 'status', a.status, 'q', q) order by q desc), '[]'::jsonb) from (select artista_id, count(*) q from public.cp_artistas_pedidos where criado_em between de and ate group by 1 order by 2 desc limit 15) s join public.cp_artistas a on a.id = s.artista_id),
    'pedidos', (select coalesce(jsonb_object_agg(status, q), '{}'::jsonb) from (select status, count(*) q from public.cp_pedidos where criado_em between de and ate group by 1) s),
    'depoimentos', jsonb_build_object('total', (select count(*) from public.cp_depoimentos where criado_em between de and ate and excluido_em is null), 'autorizados', (select count(*) from public.cp_depoimentos where criado_em between de and ate and excluido_em is null and autoriza), 'publicados', (select count(*) from public.cp_depoimentos where status = 'publicado' and excluido_em is null)),
    'giros', jsonb_build_object('pesquisa', (select count(*) from public.cp_giros where tipo = 'pesquisa' and criado_em between de and ate), 'depoimento', (select count(*) from public.cp_giros where tipo = 'depoimento' and criado_em between de and ate),
       'abertos', (select count(*) from public.cp_giros where aberto_em is not null and criado_em between de and ate), 'figurinhas', (select coalesce(sum(qtd), 0) from public.cp_giros where aberto_em is not null and criado_em between de and ate)));
  return r;
end $$;

create or replace function public.cp_admin_pesquisas(p_de timestamptz default null, p_ate timestamptz default null, p_categoria text default null, p_curso text default null) returns table(id bigint, code text, criado_em timestamptz, nota smallint, jogo_favorito text, aprendendo text, instrumento text, nps smallint, melhorar text, conteudo text, categoria text, curso text)
language plpgsql security definer set search_path = public as $$
begin perform public._bea_exige();
  return query select p.id, p.code, p.criado_em, p.nota, p.jogo_favorito, p.aprendendo, p.instrumento, p.nps, p.melhorar, p.conteudo, p.categoria, p.curso from public.cp_pesquisas p
    where p.criado_em between coalesce(p_de, '-infinity') and coalesce(p_ate, 'infinity') and (p_categoria is null or p.categoria = p_categoria) and (p_curso is null or p.curso = p_curso) order by p.id desc limit 2000;
end $$;

create or replace function public.cp_admin_depoimentos() returns table(id bigint, code text, criado_em timestamptz, tipo text, texto text, respostas jsonb, arquivo_path text, arquivo_mime text, menor boolean, responsavel_nome text, responsavel_contato text, responsavel_verificado_em timestamptz, autoriza boolean, autoriza_em timestamptz, autoriza_retirada_em timestamptz, status text, nome_exibicao text, publicado_em timestamptz, excluido_em timestamptz, arquivo_apagar boolean)
language plpgsql security definer set search_path = public as $$
begin perform public._bea_exige();
  return query select d.id, d.code, d.criado_em, d.tipo, d.texto, d.respostas, d.arquivo_path, d.arquivo_mime, d.menor, d.responsavel_nome, d.responsavel_contato, d.responsavel_verificado_em, d.autoriza, d.autoriza_em, d.autoriza_retirada_em, d.status, d.nome_exibicao, d.publicado_em, d.excluido_em, d.arquivo_apagar from public.cp_depoimentos d order by d.id desc limit 1000;
end $$;

create or replace function public.cp_admin_dep_verificar_responsavel(p_id bigint, p_ok boolean default true) returns jsonb language plpgsql security definer set search_path = public as $$
begin perform public._bea_exige();
  update public.cp_depoimentos set responsavel_verificado_em = case when coalesce(p_ok, true) then now() else null end,
    status = case when coalesce(p_ok, true) then status when status = 'publicado' then 'oculto' else status end, publicado_em = case when coalesce(p_ok, true) then publicado_em when status = 'publicado' then null else publicado_em end where id = p_id and menor and excluido_em is null;
  return jsonb_build_object('ok', found);
end $$;

-- publicar: só com autorização do aluno e, se menor, com o responsável verificado. Retirar (p_publicar=false) sempre pode.
create or replace function public.cp_admin_dep_publicar(p_id bigint, p_publicar boolean, p_nome text default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare d public.cp_depoimentos;
begin perform public._bea_exige();
  select * into d from public.cp_depoimentos where id = p_id for update;
  if d.id is null or d.excluido_em is not null then return jsonb_build_object('ok', false, 'motivo', 'dep'); end if;
  if coalesce(p_publicar, false) then
    if not d.autoriza then return jsonb_build_object('ok', false, 'motivo', 'sem_autorizacao'); end if;
    if d.menor and d.responsavel_verificado_em is null then return jsonb_build_object('ok', false, 'motivo', 'responsavel'); end if;
    update public.cp_depoimentos set status = 'publicado', publicado_em = now(), nome_exibicao = nullif(left(btrim(coalesce(p_nome, d.nome_exibicao, '')), 40), '') where id = p_id;
  else update public.cp_depoimentos set status = 'oculto', publicado_em = null where id = p_id; end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.cp_admin_dep_arquivo_apagado(p_id bigint) returns jsonb language plpgsql security definer set search_path = public as $$
begin perform public._bea_exige(); update public.cp_depoimentos set arquivo_apagar = false, arquivo_path = null where id = p_id and arquivo_apagar; return jsonb_build_object('ok', found); end $$;

create or replace function public.cp_admin_pedidos() returns table(id bigint, criado_em timestamptz, categoria text, titulo text, descricao text, status text, status_em timestamptz, votos bigint, oculto boolean, code text)
language plpgsql security definer set search_path = public as $$
begin perform public._bea_exige();
  return query select p.id, p.criado_em, p.categoria, p.titulo, p.descricao, p.status, p.status_em, (select count(*) from public.cp_votos v where v.pedido_id = p.id), p.oculto, p.code from public.cp_pedidos p order by 8 desc, p.id desc limit 1000;
end $$;

create or replace function public.cp_admin_pedido_status(p_id bigint, p_status text default null, p_oculto boolean default null) returns jsonb language plpgsql security definer set search_path = public as $$
begin perform public._bea_exige();
  if p_status is not null and p_status not in ('recebido', 'analise', 'planejado', 'desenvolvimento', 'implementado') then return jsonb_build_object('ok', false, 'motivo', 'status'); end if;
  update public.cp_pedidos set status = coalesce(p_status, status), status_em = case when p_status is not null and p_status <> status then now() else status_em end, oculto = coalesce(p_oculto, oculto) where id = p_id;
  return jsonb_build_object('ok', found);
end $$;

create or replace function public.cp_admin_artistas() returns table(id bigint, nome text, status text, pedidos bigint, adicionado_em timestamptz, nomes_juntados text[])
language plpgsql security definer set search_path = public as $$
begin perform public._bea_exige();
  return query select a.id, a.nome, a.status, (select count(*) from public.cp_artistas_pedidos p where p.artista_id = a.id), a.adicionado_em, coalesce((select array_agg(l.norm) from public.cp_artistas_alias l where l.artista_id = a.id), '{}') from public.cp_artistas a order by 4 desc, a.nome;
end $$;

create or replace function public.cp_admin_artista_status(p_id bigint, p_status text, p_nome text default null) returns jsonb language plpgsql security definer set search_path = public as $$
begin perform public._bea_exige();
  if p_status not in ('votacao', 'adicionado', 'recusado') then return jsonb_build_object('ok', false, 'motivo', 'status'); end if;
  update public.cp_artistas set status = p_status, nome = coalesce(nullif(left(btrim(coalesce(p_nome, '')), 80), ''), nome), adicionado_em = case when p_status = 'adicionado' then coalesce(adicionado_em, now()) else null end where id = p_id;
  return jsonb_build_object('ok', found);
end $$;

-- junta "Beatles" em "The Beatles" (pedidos passam pro destino; quem já tinha pedido nos dois conta 1 vez; o nome antigo vira apelido)
create or replace function public.cp_admin_artista_juntar(p_de bigint, p_para bigint) returns jsonb language plpgsql security definer set search_path = public as $$
declare n_de text;
begin perform public._bea_exige();
  if p_de = p_para or not exists (select 1 from public.cp_artistas where id = p_de) or not exists (select 1 from public.cp_artistas where id = p_para) then return jsonb_build_object('ok', false, 'motivo', 'artista'); end if;
  select norm into n_de from public.cp_artistas where id = p_de;
  delete from public.cp_artistas_pedidos x where x.artista_id = p_de and exists (select 1 from public.cp_artistas_pedidos y where y.artista_id = p_para and y.code = x.code);
  update public.cp_artistas_pedidos set artista_id = p_para where artista_id = p_de;
  update public.cp_artistas_alias set artista_id = p_para where artista_id = p_de;
  delete from public.cp_artistas where id = p_de;
  insert into public.cp_artistas_alias(norm, artista_id) values (n_de, p_para) on conflict (norm) do update set artista_id = excluded.artista_id;
  return jsonb_build_object('ok', true);
end $$;

-- a política de armazenamento roda com o papel de quem envia (anon), que não lê cp_dep_reservas: por isso a conferência fica numa função security definer
create or replace function public._cp_dep_caminho_ok(p text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.cp_dep_reservas r where r.path = p and not r.usado and r.criado_em > now() - interval '30 minutes');
$$;
revoke all on function public._cp_dep_caminho_ok(text) from public;
grant execute on function public._cp_dep_caminho_ok(text) to anon, authenticated;

-- ===================== ARMAZENAMENTO PRIVADO (áudio/vídeo dos depoimentos) =====================
-- O bucket é privado (public = false). O aluno (anônimo) só consegue ENVIAR (insert) um arquivo cujo caminho foi reservado por cp_dep_reservar;
-- ninguém anônimo lê, lista, troca ou apaga. A professora (is_allowed) lê e apaga.
do $$ begin
  if exists (select 1 from information_schema.tables where table_schema = 'storage' and table_name = 'buckets') then
    insert into storage.buckets (id, name, public, file_size_limit) values ('depoimentos', 'depoimentos', false, 52428800) on conflict (id) do update set public = false, file_size_limit = 52428800;
    drop policy if exists cp_dep_enviar on storage.objects; drop policy if exists cp_dep_bea_ler on storage.objects; drop policy if exists cp_dep_bea_apagar on storage.objects;
    create policy cp_dep_enviar on storage.objects for insert to anon, authenticated with check (bucket_id = 'depoimentos' and public._cp_dep_caminho_ok(name));
    create policy cp_dep_bea_ler on storage.objects for select to authenticated using (bucket_id = 'depoimentos' and public.is_allowed());
    create policy cp_dep_bea_apagar on storage.objects for delete to authenticated using (bucket_id = 'depoimentos' and public.is_allowed());
  end if;
end $$;

-- ===================== PERMISSÕES =====================
-- aluno (anônimo): só as funções do aluno. professora (authenticated): as cp_admin_* (cada uma confere is_allowed()).
revoke all on function public.cp_norm(text), public.cp_pesquisa_estado(text), public.cp_pesquisa_enviar(text, int, text, text, text, int, text, text, text), public.cp_giros_pendentes(text), public.cp_giro_abrir(text, bigint), public.cp_giros_abertos(text),
  public.cp_dep_reservar(text, text, text, bigint), public.cp_dep_enviar(text, text, text, jsonb, text, bigint, boolean, text, text), public.cp_dep_autorizar(text, bigint, boolean), public.cp_dep_meus(text), public.cp_dep_excluir(text, bigint), public.cp_dep_publicos(),
  public.cp_pedido_enviar(text, text, text, text), public.cp_pedidos_lista(text), public.cp_pedido_votar(text, bigint, boolean), public.cp_artista_pedir(text, text, text, text, text), public.cp_artistas_lista(text),
  public.cp_admin_resumo(timestamptz, timestamptz, text, text), public.cp_admin_pesquisas(timestamptz, timestamptz, text, text), public.cp_admin_depoimentos(), public.cp_admin_dep_verificar_responsavel(bigint, boolean), public.cp_admin_dep_publicar(bigint, boolean, text),
  public.cp_admin_dep_arquivo_apagado(bigint), public.cp_admin_pedidos(), public.cp_admin_pedido_status(bigint, text, boolean), public.cp_admin_artistas(), public.cp_admin_artista_status(bigint, text, text), public.cp_admin_artista_juntar(bigint, bigint) from public;
grant execute on function public.cp_pesquisa_estado(text), public.cp_pesquisa_enviar(text, int, text, text, text, int, text, text, text), public.cp_giros_pendentes(text), public.cp_giro_abrir(text, bigint), public.cp_giros_abertos(text),
  public.cp_dep_reservar(text, text, text, bigint), public.cp_dep_enviar(text, text, text, jsonb, text, bigint, boolean, text, text), public.cp_dep_autorizar(text, bigint, boolean), public.cp_dep_meus(text), public.cp_dep_excluir(text, bigint), public.cp_dep_publicos(),
  public.cp_pedido_enviar(text, text, text, text), public.cp_pedidos_lista(text), public.cp_pedido_votar(text, bigint, boolean), public.cp_artista_pedir(text, text, text, text, text), public.cp_artistas_lista(text) to anon, authenticated;
grant execute on function public.cp_admin_resumo(timestamptz, timestamptz, text, text), public.cp_admin_pesquisas(timestamptz, timestamptz, text, text), public.cp_admin_depoimentos(), public.cp_admin_dep_verificar_responsavel(bigint, boolean), public.cp_admin_dep_publicar(bigint, boolean, text),
  public.cp_admin_dep_arquivo_apagado(bigint), public.cp_admin_pedidos(), public.cp_admin_pedido_status(bigint, text, boolean), public.cp_admin_artistas(), public.cp_admin_artista_status(bigint, text, text), public.cp_admin_artista_juntar(bigint, bigint) to authenticated;

-- O Supabase dá EXECUTE a anon/authenticated por padrão em toda função nova do schema public (default privileges), e "revoke ... from public" não tira isso.
-- Então tiramos de forma EXPLÍCITA: as funções internas (_cp_*) não são chamáveis por ninguém de fora, e as cp_admin_* não são chamáveis por anônimo.
revoke all on function public._cp_guarda(text), public._cp_categoria(text), public._cp_dar_giro(text, text, text), public._cp_qtd() from anon, authenticated;
revoke all on function public.cp_admin_resumo(timestamptz, timestamptz, text, text), public.cp_admin_pesquisas(timestamptz, timestamptz, text, text), public.cp_admin_depoimentos(), public.cp_admin_dep_verificar_responsavel(bigint, boolean), public.cp_admin_dep_publicar(bigint, boolean, text),
  public.cp_admin_dep_arquivo_apagado(bigint), public.cp_admin_pedidos(), public.cp_admin_pedido_status(bigint, text, boolean), public.cp_admin_artistas(), public.cp_admin_artista_status(bigint, text, text), public.cp_admin_artista_juntar(bigint, bigint) from anon;
grant execute on function public.cp_admin_resumo(timestamptz, timestamptz, text, text), public.cp_admin_pesquisas(timestamptz, timestamptz, text, text), public.cp_admin_depoimentos(), public.cp_admin_dep_verificar_responsavel(bigint, boolean), public.cp_admin_dep_publicar(bigint, boolean, text),
  public.cp_admin_dep_arquivo_apagado(bigint), public.cp_admin_pedidos(), public.cp_admin_pedido_status(bigint, text, boolean), public.cp_admin_artistas(), public.cp_admin_artista_status(bigint, text, text), public.cp_admin_artista_juntar(bigint, bigint) to authenticated;
