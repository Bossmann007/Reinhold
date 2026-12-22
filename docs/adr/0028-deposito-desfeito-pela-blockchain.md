# Depósito desfeito pela blockchain: limite declarado, sem correção na v2

Uma reorganização da blockchain pode desfazer um depósito que já tinha as confirmações exigidas e já virou saldo do cliente ([#39](https://github.com/Bossmann007/reinhold/issues/39)). Decisão do Enzo, em 21/12/2026: **a v2 não corrige.** O crédito continua no ledger, a dívida com o cliente continua valendo, e a prova de reservas mostra a falta on-chain.

Motivo:
- Na demonstração a blockchain é simulada por semente (ADR 0012) e não se reorganiza.
- Desfazer o depósito criaria uma quinta forma de transação de cliente (ADR 0017), com registro, trigger e testes próprios, para um caso que a demonstração não produz.

## O que a prova mostra, e o que não mostra

O limite do ADR 0017 vale aqui também: **a falta só aparece se for maior que a sobra que a custodiante tiver on-chain.** A conta é direta. Com dívida `D`, saldo on-chain `O` e `v` como a soma dos depósitos desfeitos daquele ativo, a prova acusa quando `O − v < D`, ou seja, quando `v` é maior que a sobra `O − D`:

| Dívida | On-chain antes | Sobra | Soma dos depósitos desfeitos | On-chain depois | A prova |
|---|---|---|---|---|---|
| 10 | 10 | 0 | 1 | 9 | mostra falta de 1 |
| 10 | 10,5 | 0,5 | 1 | 9,5 | mostra falta de 0,5, não de 1 |
| 10 | 11 | 1 | 1 | 10 | não mostra nada |
| 10 | 12 | 2 | 1 | 11 | não mostra nada |

Mais quatro limites:
- **Um saque confirmado também pode ser desfeito.** O ledger já o deu como pago e tirou a dívida, mas o dinheiro volta para o saldo on-chain. Volta o **total debitado**, que é o campo `enviado` do ADR 0027 e o **e** do ADR 0017: o valor do saque mais a taxa real, uma vez só, porque a transação inteira deixa de existir. Seja `s` a soma do total debitado dos saques desfeitos daquele ativo. A sobra cresce, e a prova só acusa quando `O − v + s < D`, ou seja, quando `v` é maior que `O − D + s`. Exemplo: com `D` = 10, `O` = 10, `v` = 1,125 e um saque de 1 com taxa de 0,25, `s` é 1,25. O saldo on-chain vai a 10,125, e a prova não mostra nada. Sem a taxa, a conta daria 9,875 e preveria uma falta que não existe. Sempre que `s` é igual ou maior que `v`, o saldo on-chain não cai, e o depósito desfeito não aparece na prova. O cliente que ficou sem receber também não aparece. A v2 ainda não corrige um saque desfeito, e essa decisão está em aberto: a do começo deste ADR é só sobre depósito.
- Depósito ainda sem as confirmações exigidas conta no lado on-chain e não no das dívidas (ADR 0012). Ele aumenta a sobra e pode esconder a falta por um tempo.
- A prova mostra o total que falta por ativo. Ela não diz quais depósitos foram desfeitos.
- Se o pagamento voltar com outro identificador de transação, ele é outra saída on-chain, e a restrição que impede creditar duas vezes (ADR 0011) não o reconhece. Creditá-lo de novo dobra a dívida. A mesma conta acima vale para essa diferença.

Se a mesma transação voltar a ser confirmada com o mesmo identificador, nada falta e nada precisa ser feito.

## Estorno e depósito errado

O ADR 0009 diz que correção é estorno, e o ADR 0017 diz que depósito errado não tem correção. Os dois valem, em lugares diferentes:
- **No motor**, que é neutro, o estorno é a única forma de corrigir uma transação.
- **No cenário da custodiante**, só existem as quatro formas do ADR 0017, e nenhuma delas é estorno. Retenção se desfaz com a liberação. Depósito errado ou desfeito pela blockchain não se desfaz na v2.

## Rejeitado

- **Opção B, reversão de depósito:** uma quinta forma, que tiraria o valor do disponível do cliente e seria recusada se o saldo não cobrisse. Rejeitada pelos motivos acima. Ela também não resolve o pior caso: se o cliente já sacou, a reversão é recusada e a falta continua.

## Consequências

- **Quando reabrir:** antes de ligar o Reinhold a uma blockchain de verdade. A forma nova cabe no formato 1 da cadeia, como um nome de registro novo (ADR 0027).
- O teste de ataque da prova com saída inexistente na cadeia simulada (ADR 0017) já cobre o efeito: dívida sem saldo on-chain. Não há teste novo.
- Este ADR emenda os ADRs 0009, 0012 e 0017.
- O THREAT_MODEL.md ganha a linha da reorganização, e o glossário não muda.

Origem pública: um bloco recente pode ser substituído, e cada confirmação a mais reduz o risco, sem zerá-lo ([payment_processing.rst](https://github.com/bitcoin-dot-org/developer.bitcoin.org/blob/master/devguide/payment_processing.rst)).
