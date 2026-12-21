# Trava da conta: saldo guardado na conta, atualizado só por lançamento

Dois saques simultâneos, em conexões diferentes, não podem deixar uma conta nunca negativa abaixo de zero (ADR 0011, caso Flexcoin). No PostgreSQL, a solução tem cinco peças e funciona no nível de isolamento padrão, READ COMMITTED, que ela exige:

1. **Sinal dos valores.** Cada lançamento tem um valor com sinal, e os lançamentos de uma transação somam zero por ativo (ADR 0009). Nas contas de cliente, positivo é o que a custodiante deve ao cliente. A conta de carteira espelha o on-chain com sinal oposto: um depósito põe o valor positivo no disponível do cliente e o mesmo valor negativo na carteira. "Nunca negativa" se refere a esse sinal. Isso decide o ponto que o ADR 0009 deixou para o esquema.
2. **Saldo guardado na conta.** Cada conta tem o próprio saldo, e o banco declara `CHECK (not nunca_negativa or saldo >= 0)`, além de recusar saldo `NaN` ou infinito. O saldo é a soma dos lançamentos da conta, guardada para que a recusa seja imediata e a trava caia numa linha só.
3. **O saldo só muda por lançamento.**
   - Toda conta nasce com saldo zero, e um trigger recusa criar conta com outro saldo.
   - Um trigger de instrução, disparado depois do INSERT de lançamentos, soma por conta os valores da instrução e atualiza o saldo. Antes do UPDATE, ele marca uma variável local da transação do banco (`set_config(..., true)`) e desmarca em seguida.
   - Outro trigger recusa qualquer mudança de saldo sem essa marca, inclusive a feita por outro trigger.
   - O motor grava todos os lançamentos de uma transação num INSERT só. Assim, debitar e creditar a mesma conta na mesma transação não passa por um saldo intermediário negativo.
4. **Trava em ordem.** Antes de somar, o trigger trava as contas envolvidas em ordem de identificador, com `FOR NO KEY UPDATE`. A segunda transação do banco espera a primeira terminar, relê o saldo já atualizado, e o `CHECK` a recusa. `FOR UPDATE` não serve: ele conflita com a trava `FOR KEY SHARE` que a chave estrangeira do lançamento já pegou na conta, e as duas entram em impasse.
5. **Três camadas (ADR 0009).**
   - O motor recusa antes, conferindo o saldo.
   - O banco recusa no `CHECK`, mesmo se o motor errar.
   - O verificador confere que o saldo de cada conta é igual à soma dos lançamentos dela. Quem tem o banco pode marcar a variável na mão e mudar o saldo; essa mudança deliberada passa pelo trigger, mas o verificador a mostra como divergência.

**Mudança no ADR 0011:** ele dizia que o banco confere a conta nunca negativa "no COMMIT". Com este ADR, o banco confere na hora, no `CHECK`. O INSERT único por transação dispensa a conferência adiada.

No PGlite, que tem uma conexão só, o mesmo esquema vale: não há corrida, mas o `CHECK` e os triggers funcionam igual. O teste com várias conexões roda só no PostgreSQL (ADR 0014).

Evidência (teste descartável, PostgreSQL 16.15 local e PGlite 0.6.3 com PostgreSQL 19.0; a revisão independente repetiu os testes):
- Dois saques de 0,6 contra um saldo de 1,0, em duas conexões, em 50 rodadas: sempre 1 aceito e 1 recusado pelo `CHECK` (`23514`). Nenhum saldo negativo.
- Oito saques de 0,2 contra 1,0, em oito conexões, em 30 rodadas: sempre exatamente 5 aceitos; saldo final 0.
- Controle sem trava, com o motor "confere e depois grava": saldo negativo em 50 de 50 rodadas.
- Com `FOR UPDATE` no lugar de `FOR NO KEY UPDATE`: impasse (`40P01`) em 46 a 48 de 50 rodadas, nos dois testes e nas duas execuções. Com `FOR NO KEY UPDATE`: 0 impasses. Sem a trava explícita, o teste de ordem cruzada também deu 0 impasses; a trava em ordem fica porque a documentação não garante a ordem do UPDATE e recomenda travar sempre na mesma ordem.
- Recusados com `RH001`: UPDATE direto no saldo, conta criada com saldo 1000 e mudança de saldo feita por um trigger de outra tabela. O código é da classe própria do projeto, `RH`. A primeira versão deste ADR usava `P0003`, que o PL/pgSQL já usa para outro erro, e o ADR 0018 trocou.
- Lançamento com `NaN`: recusado pelo `CHECK` do saldo. No esquema real, o `CHECK` do ADR 0010 já recusa no lançamento.
- No PGlite: o segundo saque de 0,6 foi recusado (`23514`); debitar 1 e creditar 0,9 na mesma conta, num INSERT só, foi aceito.
- Sob REPEATABLE READ (teste da revisão), um segundo saque que cabia no saldo foi recusado por erro de serialização (`40001`). Por isso o esquema exige READ COMMITTED.

Origens públicas:
- modos de trava de linha, a tabela de conflitos e a recomendação de travar em ordem: [mvcc.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/mvcc.sgml);
- a chave estrangeira confere com `FOR KEY SHARE`: comentário em [ri_triggers.c](https://github.com/postgres/postgres/blob/master/src/backend/utils/adt/ri_triggers.c);
- UPDATE em READ COMMITTED relê a linha atualizada por outra transação: [mvcc.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/mvcc.sgml);
- tabelas de transição em triggers de instrução: [create_trigger.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/ref/create_trigger.sgml);
- saldo guardado na conta e recusa por saldo: o TigerBeetle guarda débitos e créditos na conta e recusa com `debits_must_not_exceed_credits` ([account.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/reference/account.md)).

Rejeitados:
- Calcular o saldo somando os lançamentos a cada saque, porque a trava não tem uma linha onde cair e a consulta cresce com o histórico.
- Nível SERIALIZABLE ou REPEATABLE READ, porque recusam por erro de serialização e exigem repetir a transação.
- Trava consultiva (`pg_advisory_xact_lock`), porque o UPDATE do saldo já trava a linha; seria uma segunda trava para a mesma coisa.
- `CHECK` adiado por trigger no COMMIT, porque o `CHECK` imediato é declarativo e o INSERT único já evita o saldo intermediário.
- Proteger o saldo pela profundidade do trigger (`pg_trigger_depth`), porque qualquer trigger aninhado passava.

Consequências:
- O motor sempre grava uma transação num INSERT só.
- O saldo guardado é dado derivado, que o verificador recalcula.
- Se a tabela de lançamentos um dia for particionada, um INSERT direto numa partição não dispara o trigger da tabela-mãe. Isso precisará de trigger em cada partição.
- Os números de desempenho ficam para a #30.

Emendado pelo [ADR 0027](0027-formato-da-cadeia.md) (21/12/2026): o trigger do saldo trava a ponta da cadeia antes das contas.
