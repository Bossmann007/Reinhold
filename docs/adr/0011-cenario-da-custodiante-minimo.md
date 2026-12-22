# Cenário da custodiante: mínimo, com o saque retido no próprio ledger

O cenário da custodiante é uma demonstração: quem roda o Reinhold faz o papel da custodiante, com clientes fictícios, para mostrar as garantias do motor e a prova de reservas (ADR 0001). Por isso ele tem só o necessário:

- **Fluxos:** depósito, saque em duas etapas e prova de reservas. Transferência entre clientes e taxas cobradas pela custodiante ficam para depois.
- **Contas:** para cada ativo, o cliente tem uma conta disponível e uma em saque, as duas dívidas da custodiante com ele; a custodiante tem uma conta de carteira. Quais endereços compõem a carteira, e como o saldo deles é lido, fica para a #9.
- **Saque:** a retenção é uma transação que move o valor do disponível para o em saque. A confirmação tira do em saque e da carteira; a liberação devolve ao disponível. O motor continua só com transações imutáveis.
- **Conta nunca negativa:** é propriedade de conta no motor, não regra do cenário. O cenário marca como nunca negativas as contas disponíveis dos clientes. O motor recusa, o banco confere de novo no COMMIT, e o teste de ataque são dois saques concorrentes disputando o mesmo saldo. Como travar a conta no PostgreSQL com várias conexões fica para o esquema, com esse teste como critério.
- **Depósito:** vira saldo disponível numa transação só, depois das confirmações exigidas para o ativo. A prova mede as dívidas e o saldo on-chain na mesma altura de bloco (#9).
- **Taxa de rede:** o cliente paga. A retenção cobre o valor mais uma taxa estimada; na confirmação, a taxa real sai da retenção e a sobra volta ao disponível. A custodiante nunca monta a saída, nem a monta de novo, com taxa acima da retida: se a rede encareceu, ela espera ou libera o saque.
- **Cliente:** só um identificador opaco. Nome, documento e KYC ficam fora do Reinhold.

Regras do cenário, cada uma declarativa no banco além da recusa no código (ADR 0009):

- cada depósito creditado tem exatamente uma transação;
- cada saque tem exatamente uma retenção e no máximo um fechamento (confirmação ou liberação);
- a mesma saída on-chain (transação e posição) não é creditada duas vezes no mesmo ativo.

A regra do curso "cada movimentação tem exatamente um subtipo" some, porque depósito e saque são registros distintos.

Origens públicas: transferências em duas fases e a propriedade de conta que não deixa os débitos passarem dos créditos (`debits_must_not_exceed_credits`) existem no TigerBeetle ([transfer.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/reference/transfer.md), [account.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/reference/account.md)); a recusa por saldo foi testada em `docs/research/local-databases.md`. O vazamento de identidade pela folha da prova está em `docs/research/proof-of-liabilities.md`.

Rejeitados:

- Retenção como registro com estado fora do ledger, porque cria uma segunda fonte de verdade fora da cadeia de hashes.
- Transferência pendente dentro do motor, porque põe estado num motor neutro por causa de um cenário (ADR 0004).
- Nome e documento do cliente, porque o Reinhold passaria a guardar dado pessoal (ADR 0003).
- Custodiante pagando a taxa de rede, por escolha do Enzo.
- Uma conta por carteira (quente e fria) ou por endereço, porque acrescenta fluxos que a demonstração não precisa.

O valor separado de um saque se chama retenção, não reserva, para não confundir com as reservas da prova de reservas.

Consequências: ao fechar um saque, a carteira no ledger diminui o mesmo que a on-chain, porque a taxa sai junto com o valor. Depósitos ainda sem as confirmações exigidas já estão on-chain e ainda não no ledger; a regra de corte da #9 trata essa diferença. O ledger pessoal, depois, reaproveita o motor e a conta nunca negativa sem nada deste cenário.

Emendado pelo [ADR 0029](0029-montagem-do-saque-e-destino.md) (21/12/2026): o saque guarda o endereço de destino e o valor pedido, e cada montagem da sua saída é registrada antes de transmitir. O cliente continua só um identificador opaco, mas um endereço ligado a uma pessoa real é dado pessoal; por isso, só endereços fictícios. Depois de uma montagem, liberar exige que uma entrada comum tenha sido gasta. Se a custodiante gastar a entrada só para isso, ela paga a taxa, que não tem lançamento na v2, e a carteira no ledger deixa de bater com a on-chain nesse valor. Se a entrada foi gasta pagando outro saque, isso não acontece.
