# Testes da Central de Participação (sem tocar no Supabase de produção)

Tudo roda num Postgres 16 **local e descartável**. Nada daqui fala com o banco "beaterista-app" nem com o "bm house".

```bash
# 1) Postgres local (porta 5544) e banco de teste
initdb -D /tmp/pgt/data -A trust && pg_ctl -D /tmp/pgt/data -o "-p 5544 -k /tmp/pgt" start
psql -h /tmp/pgt -p 5544 -U postgres -c "create database t"
# 2) imita o que o Supabase já tem + aplica a migração 025 (rode 2x: ela é idempotente)
psql -h /tmp/pgt -p 5544 -U postgres -d t -v ON_ERROR_STOP=1 -f supabase/tests/025_stubs_locais.sql -f supabase/025_central_participacao.sql
# 3) testes SQL (91 checagens; termina com rollback)
psql -h /tmp/pgt -p 5544 -U postgres -d t -f supabase/tests/025_central_participacao_teste.sql
# 4) front-end de verdade contra as funções SQL de verdade (precisa: npm i pg em /tmp/pgshim; playwright; site em http://localhost:8123)
python3 -m http.server 8123 &    # na raiz do repositório dos alunos
SHOTS=/tmp node supabase/tests/e2e/central.mjs     # 53 checagens + prints
# 5) lógica pura
node --test tests/participacao-logic.test.mjs
```
No app da Bea: `node tests/e2e/inteligencia.mjs` (painel Inteligência Beaterista, 23 checagens) e `node --test tests/inteligencia-logic.test.mjs`.
