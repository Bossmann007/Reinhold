# Formato da cadeia: experimentos do ADR 0027

Testes descartáveis que sustentam o ADR 0027 (issue #38). Não são código da v2. Só dados sintéticos: nenhuma chave, endereço ou transação real.

Precisam de um PostgreSQL de teste na porta 5433, com o soquete em `/tmp` e o usuário `postgres` sem senha. Eles criam e apagam bancos `fc_*`, criam os papéis `reinhold_dono` e `reinhold_motor` e mudam `fsync` e `deadlock_timeout` durante a medição: nunca aponte para um servidor que importa.

| Comando | O que mostra |
|---|---|
| `npm ci` | instala `pg` e PGlite |
| `sh tudo.sh` | todas as conferências abaixo, menos a medição |
| `node ataques.mjs` | os três ataques da #38 e o "reescreve e assina de novo" contra o formato, cada um com o controle; valor zero; forma canônica |
| `node impasse.mjs` | a ordem das travas e os controles que entram em impasse |
| `node ambiguidade.mjs` | formas ingênuas de juntar campos colidem, o formato não |
| `recusas.json` | elos que as duas implementações precisam recusar |
| `node vetor.mjs` | gera `vetor.json` |
| `python3 formato.py` | segunda implementação, escrita só a partir do texto do ADR; confere `vetor.json` |
| `node navegador.cjs` | o mesmo `formato.mjs` no Chromium (precisa do Playwright) |
| `node pglite.mjs` | o mesmo esquema no PGlite |
| `node medir.mjs` | custo da fila, com dois controles (cerca de 1 minuto) |
| `node medir.mjs verificar` | tempo do verificador na escala de referência |

`esquema.sql` não confere no banco as casas nem o teto do ativo (ADR 0010 e regra C do ADR 0013): isso não é o assunto daqui, e o verificador confere os dois. Os testes de impasse criam mais de uma conta de carteira por ativo, só para ter contas cruzadas sem cliente.
