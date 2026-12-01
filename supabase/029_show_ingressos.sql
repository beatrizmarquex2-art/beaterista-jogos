-- SHOW BEATERISTA 2026 (dez/2026): página pública /show/ ("garanta seu ingresso"). Guarda cada ingresso gerado: primeiro nome, Paul escolhido, quem convidou (?de=) e o que a pessoa fez (baixou / postou / chamou amigo).
-- Tabela FECHADA (igual presente_leads): ninguém lê nem escreve direto. O site chama show_registrar() e show_acao() (anônimo); a professora lê/apaga por funções próprias.
-- O contato (e-mail/WhatsApp) do bloco "quer mais presentes" continua indo pra presente_leads com origem 'show'. Seguro rodar de novo.

create table if not exists public.show_ingressos (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  nome text not null check (char_length(nome) between 2 and 24),
  personagem text not null check (personagem ~ '^[a-z-]{2,30}$'),
  convidado_por text check (convidado_por is null or char_length(convidado_por) between 2 and 24),
  baixou boolean not null default false,
  postou boolean not null default false,
  chamou_amigo boolean not null default false,
  atualizado_em timestamptz not null default now()
);
create index if not exists show_ingressos_criado_idx on public.show_ingressos (criado_em desc);
alter table public.show_ingressos enable row level security;
revoke all on public.show_ingressos from anon, authenticated;

create or replace function public.show_registrar(p_nome text, p_personagem text, p_de text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_nome text := left(btrim(regexp_replace(coalesce(p_nome, ''), '[\x00-\x1f\x7f<>"`]', '', 'g')), 24);
        v_de text := nullif(left(btrim(regexp_replace(coalesce(p_de, ''), '[\x00-\x1f\x7f<>"`]', '', 'g')), 24), '');
        v_pers text := lower(btrim(coalesce(p_personagem, ''))); v_id uuid;
begin
  if (select count(*) from public.show_ingressos where criado_em > now() - interval '1 minute') > 200 then raise exception 'muitas tentativas, espere um minuto'; end if;
  if char_length(v_nome) < 2 or v_pers !~ '^[a-z-]{2,30}$' then return jsonb_build_object('ok', false, 'motivo', 'dados'); end if;
  if v_de is not null and char_length(v_de) < 2 then v_de := null; end if;
  insert into public.show_ingressos(nome, personagem, convidado_por) values (v_nome, v_pers, v_de) returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;
revoke all on function public.show_registrar(text, text, text) from public;
grant execute on function public.show_registrar(text, text, text) to anon, authenticated;

create or replace function public.show_acao(p_id uuid, p_acao text) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_acao not in ('baixou', 'postou', 'chamou_amigo') then return false; end if;
  update public.show_ingressos set baixou = baixou or p_acao = 'baixou', postou = postou or p_acao = 'postou', chamou_amigo = chamou_amigo or p_acao = 'chamou_amigo', atualizado_em = now() where id = p_id;
  get diagnostics n = row_count; return n > 0;
end $$;
revoke all on function public.show_acao(uuid, text) from public;
grant execute on function public.show_acao(uuid, text) to anon, authenticated;

-- professora: ver a lista e apagar um ingresso (pedido do responsável)
create or replace function public.show_ingressos_listar() returns table(id uuid, criado_em timestamptz, nome text, personagem text, convidado_por text, baixou boolean, postou boolean, chamou_amigo boolean)
language plpgsql security definer set search_path = public as $$
begin
  perform public._bea_exige();
  return query select s.id, s.criado_em, s.nome, s.personagem, s.convidado_por, s.baixou, s.postou, s.chamou_amigo from public.show_ingressos s order by s.criado_em desc limit 5000;
end $$;
create or replace function public.show_ingresso_apagar(p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform public._bea_exige();
  delete from public.show_ingressos where id = p_id; get diagnostics n = row_count; return n > 0;
end $$;
do $$ declare f text; begin
  foreach f in array array['show_ingressos_listar()', 'show_ingresso_apagar(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
