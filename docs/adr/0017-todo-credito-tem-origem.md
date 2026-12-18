# Todo crédito no disponível tem origem: um depósito on-chain ou o fechamento de um saque

O caso QuadrigaCX (ADR 0013) foi saldo creditado sem dinheiro de verdade por trás. O ADR 0011 já impede creditar a mesma saída on-chain duas vezes, mas não impede um crédito sem depósito nenhum. A regra que falta:

**A conta disponível de um cliente só recebe crédito em duas transações:**
1. **Depósito:** a transação ligada a um registro de depósito desse cliente, que aponta para uma saída on-chain (transação e posição) com as confirmações exigidas. A contrapartida é a conta de carteira. A mesma saída nunca é creditada duas vezes (ADR 0011).
2. **Fechamento de saque:** a liberação, que devolve a retenção inteira, ou a sobra da taxa na confirmação. Nos dois casos o valor vem do em saque do mesmo cliente (ADR 0011).

Não há outra forma de creditar o disponível na v2. Bônus, reembolso, transferência entre clientes e taxas da custodiante ficam para depois, e cada um vai precisar de um ADR que diga de onde vem o crédito.

Camadas (ADR 0009):
- **Motor do cenário:** só monta crédito no disponível a partir de um depósito ou de um fechamento de saque.
- **Banco:** um trigger adiado confere no COMMIT que cada lançamento positivo numa conta disponível pertence a um depósito ou a um fechamento de saque do mesmo cliente. A unicidade da saída on-chain já é declarada (ADR 0011).
- **Prova de reservas:** o banco só confere que o depósito aponta para uma saída. Ele não sabe se ela existe na blockchain. Um depósito apontando para uma saída inventada aumenta as dívidas sem aumentar o saldo on-chain, e a prova de reservas mostra a falta (ADR 0012). Essa é a camada que pega a fraude que passa pelo banco.

Teste de ataque (ADR 0014): crédito no disponível sem depósito (o caso QuadrigaCX do museu dos colapsos), crédito reaproveitando o depósito de outro cliente, a mesma saída on-chain creditada de novo e, na prova, um depósito com saída inexistente na cadeia simulada.

Evidência (teste descartável, PGlite 0.6.3):
- depósito com saída on-chain: aceito;
- crédito sem depósito: recusado (`P0004`);
- a mesma saída creditada de novo: recusado (`23505`);
- crédito usando o depósito de outro cliente: recusado (`P0004`);
- liberação de saque: aceita.

Origens públicas: o caso QuadrigaCX em `docs/research/custody-failures-and-method.md` (relatório da Ontario Securities Commission, só por imprensa; precisa ser conferido antes do README); constraint triggers adiados em [create_trigger.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/ref/create_trigger.sgml).

Rejeitados:
- Uma lista de tipos de transação dentro do motor, porque o motor é neutro (ADR 0004); quem sabe o que é depósito é o cenário.
- Conferir no banco se a saída existe na blockchain, porque o banco não tem a blockchain e a v2 não tem nó próprio. Quem confere é a prova.
- Permitir crédito manual "de ajuste", porque é exatamente o caminho do caso QuadrigaCX; correção é estorno (ADR 0009).

Consequências: estornar uma retenção é a liberação, não um estorno genérico. Qualquer forma nova de crédito no disponível exige ADR e teste de ataque.
