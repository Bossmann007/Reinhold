# Testes: cada regra tem um teste de ataque, com um comando só

Os testes do Reinhold provam que as regras recusam, não só que o caso feliz funciona. Quem clona o repositório roda tudo com um comando, sem servidor nem Docker, e o visitante vê o resultado no README sem clonar.

1. **Quais regras têm teste de ataque:** todas. Cada regra de um ADR que recusa algo (motor, banco ou cenário) tem pelo menos um teste que tenta quebrá-la, e cada recusa que o banco também confere é atacada duas vezes: uma pelo motor e outra direto no banco, sem passar pelo motor (ADR 0009). O teste só passa se vier a recusa com o código de erro esperado; um erro qualquer, ou nenhum, faz o teste falhar. Fora isso:
   - o verificador recalcula a cadeia no CI e precisa acusar cada adulteração simulada (lançamento trocado, transação apagada, cadeia recalculada sem a ponta assinada);
   - as fraudes da prova de reservas do ADR 0012 e os quatro casos do ADR 0013 são testes de ataque;
   - os saques concorrentes do ADR 0011 rodam com duas conexões, então só no PostgreSQL.
2. **Museu dos colapsos:** os casos reais (FTX, Flexcoin, QuadrigaCX, Mt. Gox e o estouro de valor do Bitcoin em 2010) ficam numa pasta cada. A pasta tem um README curto em português e em inglês, com o que aconteceu, a fonte e a regra, além do teste que reproduz o golpe com dados sintéticos e falha se o Reinhold aceitar. Os números de cada caso só entram depois de conferidos na fonte.
3. **Dados sintéticos: os dois tipos.** Casos fixos e pequenos, legíveis, para os testes de ataque e o museu. Dados gerados por semente para os testes de propriedade, que conferem as invariantes (soma zero por ativo, conta nunca negativa, cadeia que bate com a ponta) em milhares de transações, e para a cadeia simulada da prova (ADR 0012). Quando um teste de propriedade falha, a semente aparece na saída, e a mesma semente reproduz o erro na máquina de qualquer pessoa.
4. **Onde rodam: nos dois lugares.** Localmente e no GitHub Actions a cada push e a cada PR, com as sementes fixas, para que o resultado seja o mesmo. Uma execução agendada no Actions usa sementes novas a cada vez e mostra a semente quando falha. No CI, a mesma suíte roda no PGlite e no PostgreSQL, este como serviço do Actions (ADR 0005).
5. **Comando único:** `npm ci && npm test`. Sem variável de ambiente, roda no PGlite. Com o endereço de um PostgreSQL numa variável, roda também nele. O executor é o `node:test`, embutido no Node, e os testes de propriedade usam fast-check (MIT); nenhum outro framework.
6. **O que o visitante vê:** o selo do CI no README e a tabela do museu dos colapsos, cada caso ligado ao seu teste. O README de cada caso é bilíngue.

Evidência (teste descartável, Node 22, PGlite 0.6.3, fast-check 4.11.1):
- o `node --test` achou os arquivos `*.test.mjs` sozinho;
- uma transação desbalanceada e um UPDATE num lançamento, feitos direto no banco, foram recusados com o código de erro esperado;
- 200 transações geradas com a semente 42 somaram zero;
- um teste que esperava erro falhou quando o erro não veio;
- com o trigger sabotado, só o teste de ataque correspondente falhou;
- a propriedade quebrada mostrou `seed: 7` na saída.

Origens públicas:
- simulação determinística por semente: o VOPR do TigerBeetle ([vopr.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/internals/vopr.md));
- o teste que passa sem o erro esperado: `docs/research/sql-testing.md`;
- descoberta de arquivos pelo `node --test`: [test.md](https://github.com/nodejs/node/blob/v22.x/doc/api/test.md);
- PostgreSQL como serviço no Actions: [create-postgresql-service-containers.md](https://github.com/github/docs/blob/main/content/actions/tutorials/use-containerized-services/create-postgresql-service-containers.md);
- testes de propriedade contados como fuzzing pelo OpenSSF Scorecard: [checks.md](https://github.com/ossf/scorecard/blob/main/docs/checks.md);
- casos do museu: `docs/research/custody-failures-and-method.md`.

Rejeitados:
- Só consultas que confirmam o caso feliz, porque não provam a recusa (ADR 0009).
- Só dados fixos, porque não acham o caso que ninguém imaginou; só dados aleatórios, porque o teste de ataque precisa ser legível e o CI de PR precisa dar o mesmo resultado sempre.
- Testes só locais, porque o visitante não veria nada; só no CI, porque quem clona precisa reproduzir.
- Vitest, Jest ou Mocha, porque o `node:test` faz o necessário sem dependência a mais. Testcontainers e Docker obrigatórios, porque o PGlite dispensa servidor.

Consequências: o Node vira requisito para rodar os testes. Os testes que precisam de várias conexões não rodam no comando local sem PostgreSQL. O cenário da "custodiante desonesta", um desafio em que a semente esconde um desfalque e o visitante tenta achá-lo com o verificador, fica como ideia para depois da v2.
