# Toda transação de cliente tem forma fixa: depósito, retenção, confirmação ou liberação

O caso QuadrigaCX (ADR 0013) foi saldo creditado sem dinheiro de verdade por trás. O ADR 0011 já impede creditar a mesma saída on-chain duas vezes, mas não impede um crédito sem depósito, uma liberação maior que a retenção, nem um "depósito" pago por outro cliente. A regra que falta é mais ampla que "todo crédito tem origem":

**Toda transação que mexe numa conta de cliente é uma de quatro, e tem exatamente esta forma** (sinais do ADR 0016):

| Transação | Lançamentos, por ativo | Registro do cenário que a sustenta |
|---|---|---|
| Depósito | conta disponível do cliente **+v**; carteira **−v** | depósito do cliente, com a saída on-chain (transação e posição) e o valor **v** dela |
| Retenção | conta disponível do cliente **−r**; conta em saque do mesmo cliente **+r** | saque do cliente, com o valor retido **r** |
| Confirmação do saque | conta em saque **−r**; carteira **+e**; conta disponível **+(r − e)**, se sobrar | o mesmo saque, com o valor enviado **e** (valor mais taxa real), sendo e ≤ r |
| Liberação | conta em saque **−r**; conta disponível **+r** | o mesmo saque |

Os lançamentos reais da transação precisam ser exatamente os da tabela: mesmo cliente, mesmo ativo e mesmos valores, sem lançamento a mais. Assim ficam recusados, entre outros:
- crédito sem depósito;
- depósito com valor diferente do da saída;
- depósito cuja contrapartida é outro cliente;
- liberação maior que a retenção;
- transferência entre clientes.

Transferência entre clientes, bônus, reembolso e taxas da custodiante ficam para depois. Cada um vai precisar de um ADR com a sua forma e o seu teste.

Camadas (ADR 0009):
- **Código do cenário:** só monta essas quatro transações, a partir dos registros de depósito e de saque.
- **Banco:**
  - Um trigger adiado confere no COMMIT que toda transação com lançamento em conta de cliente tem a forma do registro que a sustenta.
  - Outro trigger confere, do lado dos registros, que cada depósito, retenção, confirmação e liberação aponta para uma transação com a forma certa. Isso impede, por exemplo, uma retenção apontando para a transação de um depósito.
  - Os registros de depósito e de saque não mudam nem são apagados: um trigger recusa UPDATE, DELETE e TRUNCATE neles. A única exceção é o encerramento do saque, que preenche uma vez a transação de confirmação ou de liberação e o valor enviado, antes vazios. Assim, um saque não é encerrado duas vezes (ADR 0011), e uma saída on-chain não volta a ficar livre para outro crédito.
  - Cada cliente tem uma só conta disponível e uma só conta em saque por ativo (ADR 0011), e o banco declara isso como único. Assim, uma liberação não pode cair numa segunda conta do mesmo cliente.
  - Cada transação é sustentada por um registro só: a mesma transação não pode ser depósito e retenção ao mesmo tempo.
  - O banco também declara que o valor enviado não passa do retido, que a mesma saída on-chain não é creditada duas vezes e que a conta em saque é nunca negativa.
- **Verificador:** refaz a mesma conferência a partir dos dados exportados, sem confiar no banco.
- **Prova de reservas:** o banco não sabe se a saída on-chain existe nem se o valor dela é o registrado, porque a v2 não tem nó próprio. Um depósito com saída inventada ou com valor maior aumenta as dívidas sem aumentar o saldo on-chain, e a prova de reservas mostra a falta (ADR 0012). Limite declarado: a falta só aparece se for maior que a sobra que a custodiante tiver on-chain.

Teste de ataque (ADR 0014): cada caso recusado da evidência abaixo, e na prova um depósito com saída inexistente ou com valor maior na cadeia simulada. O caso QuadrigaCX do museu dos colapsos é o crédito sem depósito.

Evidência (teste descartável, PGlite 0.6.3; os ataques vieram das duas rodadas de revisão independente):

Os códigos `RH002` e `RH003` são da classe própria do projeto. A primeira versão deste ADR usava `P0004` e `P0006`, da classe do PL/pgSQL, e o ADR 0018 trocou.

| Caso | Resultado |
|---|---|
| depósito certo | aceito |
| retenção certa | aceito |
| confirmação certa, com sobra de taxa | aceito |
| crédito sem depósito | recusado (`RH002`) |
| depósito com valor maior que o registrado | recusado (`RH002`) |
| depósito com contrapartida em outro cliente | recusado (`RH002`) |
| saque falso, sem retenção real | recusado (`RH002`) |
| liberação de 50 contra retenção de 2 | recusado (`RH002`) |
| retenção apontando para a transação de um depósito | recusado (`RH002`) |
| transferência entre clientes | recusado (`RH002`) |
| mesma saída on-chain creditada de novo | recusado (`23505`) |
| encerrar o mesmo saque de novo | recusado (`RH003`) |
| mudar a saída on-chain de um registro de depósito | recusado (`RH003`) |
| apagar ou truncar os registros de depósito | recusado (`RH003`) |
| apagar um saque liberado e liberá-lo de novo com outro registro | recusado (`RH003`) |
| mudar o valor retido de um saque aberto | recusado (`RH003`) |
| a mesma transação como depósito e retenção | recusado (`RH002`) |
| valor enviado maior que o retido | recusado (`23514`) |

Origens públicas: o caso QuadrigaCX em `docs/research/custody-failures-and-method.md` (relatório da Ontario Securities Commission, só por imprensa; precisa ser conferido antes do README); constraint triggers adiados em [create_trigger.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/ref/create_trigger.sgml); transferências em duas fases do TigerBeetle, em que a conclusão não passa do valor pendente ([transfer.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/reference/transfer.md)).

Rejeitados:
- Conferir só que o crédito tem um registro, porque a revisão mostrou cinco formas de passar com registro falso ou com valor errado.
- Registros de cenário editáveis, porque a segunda revisão creditou três vezes a mesma saída on-chain trocando ou apagando o registro.
- Uma lista de tipos de transação dentro do motor, porque o motor é neutro (ADR 0004); quem sabe o que é depósito é o cenário.
- Conferir no banco se a saída existe na blockchain, porque o banco não tem a blockchain. Quem confere é a prova.
- Crédito manual "de ajuste", porque é exatamente o caminho do caso QuadrigaCX.

Consequências:
- Desfazer uma retenção é a liberação. Um estorno nunca credita uma conta disponível.
- O registro de depósito guarda o valor da saída. Um depósito registrado errado não tem correção na v2: a mesma saída não pode ser creditada de novo. Fica declarado como limite, e corrigir isso exige ADR.
- Qualquer transação nova que mexa em conta de cliente exige ADR, forma fixa e teste de ataque.

Emendado pelo [ADR 0027](0027-formato-da-cadeia.md) (21/12/2026): encerrar um saque também preenche a saída on-chain que o confirmou, ou a entrada gasta que justificou a liberação.

Emendado pelo [ADR 0028](0028-deposito-desfeito-pela-blockchain.md) (21/12/2026): depósito desfeito por reorganização da blockchain também não tem correção na v2; o estorno do ADR 0009 vale para o motor, não para as quatro formas deste ADR.

Emendado pelo [ADR 0029](0029-montagem-do-saque-e-destino.md) (21/12/2026): a montagem não é uma quinta forma, porque não move valor nem mexe em conta. O registro de saque guarda o destino e o valor pedido **p**, que não mudam, com 0 < p ≤ r e e ≥ p, e as montagens seguem a mesma regra: sem UPDATE, DELETE nem TRUNCATE. Confirmação exige montagem, e liberação de saque montado exige uma entrada gasta comum a todas as montagens.
