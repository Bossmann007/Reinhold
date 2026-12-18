# Trava da conta: saldo guardado na conta, atualizado só por lançamento

Dois saques simultâneos, em conexões diferentes, não podem deixar uma conta nunca negativa abaixo de zero (ADR 0011, caso Flexcoin). No PostgreSQL, a solução fica em quatro peças, sem nível de isolamento especial:

1. **Saldo guardado na conta.** Cada conta tem o próprio saldo, e o banco declara `CHECK (not nunca_negativa or saldo >= 0)`. O saldo é a soma dos lançamentos da conta, guardada para que a recusa seja imediata e a trava caia numa linha só.
2. **O saldo só muda por lançamento.** Um trigger de instrução, disparado depois do INSERT de lançamentos, soma o valor líquido de cada conta e atualiza o saldo. Outro trigger recusa UPDATE direto no saldo. O motor grava todos os lançamentos de uma transação num INSERT só; assim, debitar e creditar a mesma conta na mesma transação não passa por um saldo intermediário negativo.
3. **Trava em ordem.** Antes de somar, o trigger trava as contas envolvidas em ordem de identificador, com `FOR NO KEY UPDATE`. A segunda transação espera a primeira terminar, relê o saldo já atualizado, e o `CHECK` a recusa. `FOR UPDATE` não serve: ele conflita com a trava que a chave estrangeira do lançamento já pegou na conta, e as transações entram em impasse.
4. **Três camadas (ADR 0009).** O motor recusa antes, conferindo o saldo. O banco recusa no `CHECK`, mesmo se o motor errar. O verificador confere que o saldo de cada conta é igual à soma dos lançamentos dela; um saldo mexido por fora aparece como divergência.

No PGlite, que tem uma conexão só, o mesmo esquema vale: não há corrida, mas o `CHECK`, os triggers e a recusa de UPDATE funcionam igual. O teste com várias conexões roda só no PostgreSQL (ADR 0014).

Evidência (teste descartável, PostgreSQL 16.15 local e PGlite 0.6.3 com PostgreSQL 19.0):
- Dois saques de 0,6 contra um saldo de 1,0, em duas conexões, em 50 rodadas: sempre 1 aceito e 1 recusado pelo `CHECK` (`23514`). Nenhum saldo negativo.
- Oito saques de 0,2 contra 1,0, em oito conexões, em 30 rodadas: sempre exatamente 5 aceitos; saldo final 0.
- Controle sem trava, com o motor "confere e depois grava": saldo negativo em 50 de 50 rodadas.
- Com `FOR UPDATE` no lugar de `FOR NO KEY UPDATE`: 48 de 50 rodadas terminaram em impasse (`40P01`), e 45 de 50 no teste de duas contas em ordem cruzada. Com `FOR NO KEY UPDATE`: 0 impasses. Sem a trava explícita, o teste de ordem cruzada também deu 0 impasses em 50 rodadas; a trava em ordem fica porque a ordem do UPDATE não é garantida pela documentação.
- UPDATE direto no saldo: recusado (`P0003`). Saldo igual à soma dos lançamentos ao fim dos testes.
- No PGlite: o segundo saque de 0,6 foi recusado (`23514`); debitar 1 e creditar 0,9 na mesma conta, num INSERT só, foi aceito.

Origens públicas:
- modos de trava de linha e conflitos entre eles (`FOR KEY SHARE` contra `FOR UPDATE` e `FOR NO KEY UPDATE`): [mvcc.sgml, seção de travas explícitas](https://github.com/postgres/postgres/blob/master/doc/src/sgml/mvcc.sgml);
- UPDATE em READ COMMITTED relê a linha atualizada por outra transação antes de aplicar: [mvcc.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/mvcc.sgml);
- tabelas de transição em triggers de instrução: [create_trigger.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/ref/create_trigger.sgml);
- saldo guardado na conta e recusa por saldo: o TigerBeetle guarda débitos e créditos na conta e recusa com `debits_must_not_exceed_credits` ([account.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/reference/account.md)).

Rejeitados:
- Calcular o saldo somando os lançamentos a cada saque, porque a trava não tem uma linha onde cair e a consulta cresce com o histórico.
- Nível SERIALIZABLE, porque falha com erro de serialização e exige repetir a transação. A trava em ordem resolve com READ COMMITTED, o padrão.
- Trava consultiva (`pg_advisory_xact_lock`), porque fica só no motor e não protege um INSERT feito direto no banco.
- `CHECK` adiado por trigger no COMMIT, porque o `CHECK` imediato é declarativo e o INSERT único já evita o saldo intermediário.

Consequências: o motor sempre grava uma transação num INSERT só. O saldo guardado é dado derivado, que o verificador recalcula. Os números de desempenho ficam para a #30.
