-- SHOW BEATERISTA: contador de visitas da página /ingresso/ (sem dado pessoal, sem ferramenta de terceiros). Uma linha por dia: total de aberturas e aberturas de aparelhos diferentes.
create table if not exists public.show_visitas (dia date primary key, total int not null default 0, unicas int not null default 0);
alter table public.show_visitas enable row level security;
revoke all on public.show_visitas from anon, authenticated;
create or replace function public.show_visita(p_nova boolean default false) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.show_visitas(dia, total, unicas) values ((now() at time zone 'America/Sao_Paulo')::date, 1, case when p_nova then 1 else 0 end)
  on conflict (dia) do update set total = show_visitas.total + 1, unicas = show_visitas.unicas + case when p_nova then 1 else 0 end;
end $$;
revoke all on function public.show_visita(boolean) from public;
grant execute on function public.show_visita(boolean) to anon, authenticated;
-- professora: resumo por dia (visitas, ingressos gerados, baixados, postados, amigos chamados)
create or replace function public.show_resumo() returns table(dia date, visitas int, unicas int, ingressos bigint, baixaram bigint, postaram bigint, chamaram bigint)
language plpgsql security definer set search_path = public as $$
begin
  perform public._bea_exige();
  return query
  with d as (select v.dia from public.show_visitas v union select (s.criado_em at time zone 'America/Sao_Paulo')::date from public.show_ingressos s)
  select d.dia, coalesce(v.total, 0), coalesce(v.unicas, 0),
    (select count(*) from public.show_ingressos s where (s.criado_em at time zone 'America/Sao_Paulo')::date = d.dia),
    (select count(*) from public.show_ingressos s where s.baixou and (s.criado_em at time zone 'America/Sao_Paulo')::date = d.dia),
    (select count(*) from public.show_ingressos s where s.postou and (s.criado_em at time zone 'America/Sao_Paulo')::date = d.dia),
    (select count(*) from public.show_ingressos s where s.chamou_amigo and (s.criado_em at time zone 'America/Sao_Paulo')::date = d.dia)
  from d left join public.show_visitas v on v.dia = d.dia order by d.dia desc limit 90;
end $$;
revoke all on function public.show_resumo() from public, anon;
grant execute on function public.show_resumo() to authenticated;
