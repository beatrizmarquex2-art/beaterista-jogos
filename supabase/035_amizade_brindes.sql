-- BRINDE AMIZADE automático (pedido e autorização da Bea, 30/dez/2026). Só ADICIONA: 1 tabela e 3 funções. Não altera nada que já existe.
-- O aluno digita o código do amigo. Se o amigo tem pagamento comprovado no banco, libera na hora; se não, fica 'pendente' até a Bea decidir.
-- Cada amigo vale 1 vez; ninguém indica a si mesmo. Seguro rodar de novo.
create table if not exists public.amizade_brindes (
  id bigserial primary key,
  indicador text not null,
  amigo text not null unique,
  status text not null check (status in ('aprovado', 'pendente', 'recusado')),
  entregue_indicador boolean not null default false,
  entregue_amigo boolean not null default false,
  criado_em timestamptz not null default now(),
  decidido_em timestamptz,
  check (indicador <> amigo)
);
create index if not exists amizade_brindes_indicador_idx on public.amizade_brindes (indicador);
alter table public.amizade_brindes enable row level security;
revoke all on public.amizade_brindes from anon, authenticated;
grant select, update on public.amizade_brindes to authenticated;
drop policy if exists amizade_bea on public.amizade_brindes;
create policy amizade_bea on public.amizade_brindes for all to authenticated using (public.is_allowed()) with check (public.is_allowed());

-- devolve: 'ok' (liberado) | 'pendente' (a Bea confere) | 'codigo' | 'amigo' (código do amigo não existe) | 'mesmo' | 'ja_usado' | 'espere'
create or replace function public.amizade_indicar(p_meu text, p_amigo text) returns text
language plpgsql security definer set search_path = public as $$
declare m text := public.fig_canon(p_meu); a text := public.fig_canon(p_amigo); eu public.alunos_codigos%rowtype; am public.alunos_codigos%rowtype; pago boolean;
begin
  if (select count(*) from public.acesso_falhas where em > now() - interval '1 minute') > 120 then return 'espere'; end if;
  select * into eu from public.alunos_codigos where public.fig_canon(code) = m and ativo;
  if not found then insert into public.acesso_falhas default values; perform pg_sleep(0.4); return 'codigo'; end if;
  if m = a then return 'mesmo'; end if;
  select * into am from public.alunos_codigos where public.fig_canon(code) = a and ativo;
  if not found then insert into public.acesso_falhas default values; perform pg_sleep(0.4); return 'amigo'; end if;
  perform pg_advisory_xact_lock(hashtext('amizade' || a));
  if exists (select 1 from public.amizade_brindes where amigo = am.code or (indicador = am.code and amigo = eu.code)) then return 'ja_usado'; end if;
  if (select count(*) from public.amizade_brindes where indicador = eu.code and status = 'pendente') >= 5 then return 'espere'; end if;
  -- comprovado = o amigo entrou por Passe (não é aluno de turma), DEPOIS do meu código, e há pagamento registrado
  pago := am.tipo = 'passe' and am.criado_em > eu.criado_em and (
    am.passe_pago_em is not null
    or exists (select 1 from public.mercadopago_passe_vendas v where public.fig_canon(v.codigo) = a and v.status = 'aprovada')
    or exists (select 1 from public.hotmart_passe_vendas v where public.fig_canon(v.codigo) = a and v.status in ('aprovada', 'aprovado', 'approved')));
  insert into public.amizade_brindes (indicador, amigo, status, decidido_em)
    values (eu.code, am.code, case when pago then 'aprovado' else 'pendente' end, case when pago then now() end);
  return case when pago then 'ok' else 'pendente' end;
end $$;

-- o que é meu (como quem indicou ou como o amigo), sem mostrar o código da outra pessoa
create or replace function public.amizade_meus(p_code text)
returns table (id bigint, papel text, status text, ordem int, entregue boolean)
language sql security definer set search_path = public as $$
  select b.id, case when public.fig_canon(b.indicador) = public.fig_canon(p_code) then 'indicador' else 'amigo' end,
         b.status,
         case when public.fig_canon(b.indicador) = public.fig_canon(p_code)
              then (select count(*)::int from public.amizade_brindes o where o.indicador = b.indicador and o.status = 'aprovado' and o.id <= b.id) else 1 end,
         case when public.fig_canon(b.indicador) = public.fig_canon(p_code) then b.entregue_indicador else b.entregue_amigo end
    from public.amizade_brindes b
   where public.fig_canon(p_code) in (public.fig_canon(b.indicador), public.fig_canon(b.amigo))
   order by b.id;
$$;

create or replace function public.amizade_entregar(p_code text, p_id bigint) returns boolean
language plpgsql security definer set search_path = public as $$
declare c text := public.fig_canon(p_code); n int;
begin
  update public.amizade_brindes set entregue_indicador = true where id = p_id and status = 'aprovado' and not entregue_indicador and public.fig_canon(indicador) = c;
  get diagnostics n = row_count; if n > 0 then return true; end if;
  update public.amizade_brindes set entregue_amigo = true where id = p_id and status = 'aprovado' and not entregue_amigo and public.fig_canon(amigo) = c;
  get diagnostics n = row_count; return n > 0;
end $$;

revoke all on function public.amizade_indicar(text, text), public.amizade_meus(text), public.amizade_entregar(text, bigint) from public;
grant execute on function public.amizade_indicar(text, text), public.amizade_meus(text), public.amizade_entregar(text, bigint) to anon, authenticated;
