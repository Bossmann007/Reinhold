# Testes: cada regra tem um teste de ataque, com um comando só

Os testes do Reinhold provam que as regras recusam, não só que o caso feliz funciona. Quem clona o repositório roda com um comando, sem servidor nem Docker, tudo menos os testes que precisam de várias conexões, e o visitante vê o resultado no README sem clonar.

1. **Quais regras têm teste de ataque:** todas. Cada regra de um ADR que recusa algo (motor, banco ou cenário) tem pelo menos um teste que tenta quebrá-la, e cada recusa que o banco também confere é atacada duas vezes: uma pelo motor e outra direto no banco, sem passar pelo motor (ADR 0009). O teste só passa se vier a recusa com o código de erro esperado; um erro qualquer, ou nenhum, faz o teste falhar. Fora isso:
   - o verificador recalcula a cadeia no CI e precisa acusar cada adulteração simulada (lançamento trocado, transação apagada, cadeia recalculada inteira com uma ponta nova que não bate com a ponta assinada);
   - o caso "reescreve e assina de novo" (ADR 0027) é obrigatório: com P1 e P publicados, o dono muda um registro que fica entre a ponta de P1 e a de P, recalcula a cadeia e assina P2', que aponta direto para P1.
     - Ataque: `[P1, P, P2']` é recusado, porque P e P2' têm o mesmo anterior (passo 3).
     - Controle: `[P1, P2']`, com a mesma cadeia, passa. Isso acontece sempre que P fica fora da união: não foi publicado, foi apagado, ou foi publicado e quem confere não o baixou nem o guardou. É o limite declarado no ADR 0027.
     - Enchimento: com P1, P e N2 publicados, a pessoa recebe P1, N e N2, com N apontando para P1 e N2 para N. A união `[P1, P, N, N2]` é recusada, porque P e N têm o mesmo anterior (passo 3).
     - Segunda forma, só no verificador da cadeia: se P2' apontar para P, `[P1, P, P2']` é recusado porque a ponta de P sumiu da cadeia (passo 5). A página do cliente aceita essa série, porque não recebe a cadeia e só faz os passos 1 a 4. Sem esta forma, o teste não cobriria a conferência das pontas;
   - as fraudes da prova de reservas do ADR 0012 e os quatro casos do ADR 0013 são testes de ataque;
   - a montagem e o destino do saque (ADR 0029), cada recusa com o seu par aceito:
     - liberar sem entrada gasta um saque com montagem viva;
     - liberar com entrada de outro saque, com entrada sem montagem nenhuma, e com duas montagens quando só uma foi gasta;
     - montar de novo sem entrada comum, montar um saque encerrado e confirmar sem montagem;
     - gravar montagem sem entrada, com entrada repetida ou com entrada acrescentada depois;
     - trocar o destino ou uma entrada depois de gravados, ou apagar uma montagem: o banco recusa e, com o trigger desligado, o verificador acusa;
     - gravar um destino fora da forma, e repetir a chave do pedido com outro destino;
     - liberar com a entrada gasta pela própria saída, com outro txid (caso Mt. Gox): só o código do cenário recusa, e o teste diz isso;
     - confirmar o saque C com a saída que pagou o saque B, montado com a mesma entrada, e depois liberar B: só o código do cenário recusa os dois passos. O par confirma B com essa saída e libera C;
     - pagar numa saída só dois saques de mesmo destino: só o código do cenário recusa confirmar um e liberar o outro. O par é uma transação com duas saídas, uma para cada saque;
     - pagar na mesma transação pedidos de 5 e 8, de mesmo destino, e confirmar o de 8 com a saída de 5: idem. O par confirma cada um com a sua;
     - confirmar o saque de um ativo com a saída que pagou outro ativo ao mesmo destino: idem. O par é uma transação que paga os dois ativos;
     - gravar valor pedido zero ou maior que o retido, e confirmar com enviado menor que o valor pedido: o banco recusa e, sem a restrição, o verificador acusa. O par é um pedido de 5, retido 6 e enviado 6;
     - reter para um endereço que é ou já foi da carteira: só o código do cenário recusa. O par é outro endereço;
     - liberar com a entrada ainda não gasta, ou com um `gasta_por` que não a gastou: idem. O par é a mesma liberação depois que outra transação a gastou;
     - repetir o mesmo pedido depois que o destino ganhou um pagamento solto: devolve o resultado original. O par, recusado, é um pedido novo para o mesmo destino;
     - reter para um destino que já recebeu um pagamento que não confirma saque nenhum: idem. Os pares são outro endereço, e o mesmo depois de confirmar o saque antigo;
     - confirmar com saída que não existe, com valor que não bate ou com entradas de nenhuma montagem do saque: idem;
     - liberar ou montar de novo um saque que já foi pago por uma saída não registrada: idem. O par registra essa saída com atraso e confirma;
     - montar com uma entrada que não existe, não é da carteira ou já foi gasta em outra coisa: idem. O par usa uma entrada que só está numa transação ainda não confirmada;
     - montar e liberar ao mesmo tempo, com duas conexões, só no PostgreSQL;
   - os saques concorrentes do ADR 0011 rodam com duas conexões, então só no PostgreSQL.
2. **Museu dos colapsos:** os casos reais de perda de fundos (FTX, Flexcoin com a Poloniex, QuadrigaCX, Mt. Gox e o estouro de valor do Bitcoin em 2010, que é falha de protocolo e não de custodiante) ficam numa pasta cada. A pasta tem um README curto em português e em inglês, com o que aconteceu, a fonte e as regras, além do teste que reproduz o golpe com dados sintéticos e falha se o Reinhold aceitar. Os números de cada caso só entram depois de conferidos na fonte.
3. **Dados sintéticos: os dois tipos.** Casos fixos e pequenos, legíveis, para os testes de ataque e o museu. Dados gerados por semente para os testes de propriedade, que conferem as invariantes (soma zero por ativo, conta nunca negativa, cadeia que bate com todas as pontas da série de provas) em milhares de transações, e para a cadeia simulada da prova (ADR 0012). Quando um teste de propriedade falha, a semente aparece na saída, e a mesma semente reproduz o erro na máquina de qualquer pessoa. Os testes de propriedade com fast-check também contam como fuzzing no OpenSSF Scorecard.
4. **Onde rodam: nos dois lugares.** Localmente e no GitHub Actions a cada push e a cada PR, com as sementes fixas, para que o resultado seja o mesmo. Uma execução agendada no Actions usa sementes novas a cada vez e mostra a semente quando falha; uma semente que falhar vira caso fixo na suíte. No CI, a mesma suíte roda no PGlite e no PostgreSQL, este como serviço do Actions (ADR 0005).
5. **Comando único:** instala com `npm ci` e roda com `npm test`. Sem variável de ambiente, roda no PGlite, e os testes de várias conexões aparecem como pulados na saída, com o motivo, nunca como aprovados. Com o endereço de um PostgreSQL numa variável, roda também nele. O executor é o `node:test`, embutido no Node, e os testes de propriedade usam fast-check (MIT); nenhum outro framework.
6. **O que o visitante vê:** o selo do CI no README, que mostra só o workflow de push na main, e a tabela do museu dos colapsos, cada caso ligado ao seu teste. O README de cada caso é bilíngue.

Evidência (teste descartável, Node 22, PGlite 0.6.3, fast-check 4.11.1):
- o `node --test` achou os arquivos `*.test.mjs` sozinho;
- uma transação desbalanceada e um UPDATE num lançamento, feitos direto no banco, foram recusados com o código de erro esperado;
- 200 transações geradas com a semente 42 somaram zero (mostra o valor exato, não testa regra);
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
- Vitest, Jest ou Mocha, porque o `node:test` faz o necessário sem dependência a mais. Testcontainers e Docker obrigatório na máquina de quem clona, porque o PGlite dispensa servidor.

Consequências: Node 22.13 ou mais novo na linha 22, ou 23.4 em diante, vira requisito para rodar os testes (campo `engines`). Os testes que precisam de várias conexões não rodam no comando local sem PostgreSQL; é a única exceção ao "um só conjunto de testes" do ADR 0005. As actions de terceiros do CI (checkout, setup-node) precisam de origem e licença registradas quando o CI for montado. O cenário da "custodiante desonesta", um desafio em que a semente esconde um desfalque e o visitante tenta achá-lo com o verificador, fica como ideia para depois da v2.

Emendado pelo [ADR 0027](0027-formato-da-cadeia.md) (21/12/2026): entra o caso "reescreve e assina de novo", nas duas formas, com o enchimento e o controle, e a cadeia é conferida com as pontas da união dos pacotes, não com uma só.

Emendado pelo [ADR 0029](0029-montagem-do-saque-e-destino.md) (21/12/2026): entram os testes da montagem e do destino do saque.
