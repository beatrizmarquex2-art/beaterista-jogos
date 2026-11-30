-- RANKING DO PAUL RUSH (30/nov/2026): libera o quadro `rk|paulrush|geral` (maior pontuação numa corrida) com limites anti-trapaça, igual aos outros quadros (024).
-- >>> NÃO APLICADA: o banco "beaterista-app" é protegido; só roda com o OK da Bea. Seguro rodar de novo. <<<
-- Sem esta migração o app já manda a pontuação, mas o servidor responde "quadro inválido" e nada quebra (o quadro só fica vazio).
-- Limites: teto 1.000.000; quem ENTRA agora já com recorde entra com no máximo 60.000; depois só sobe até 60.000 por dia.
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
    ('paulrush', 1000000, 60000, 60000),   -- NOVO: maior pontuação numa corrida do Paul Rush
    ('dias',       400,   60,  1)
  ) v(q, teto, entrada, por_dia) where v.q = split_part(p_quadro, '|', 2)
$$;
revoke all on function public.ranking_limite(text) from public;
