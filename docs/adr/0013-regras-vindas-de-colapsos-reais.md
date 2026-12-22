# Regras vindas de colapsos reais de custódia

A pesquisa `docs/research/custody-failures-and-method.md` cruzou colapsos documentados com as regras já decididas. A maioria já é coberta: o saldo negativo da FTX e os saques concorrentes da Flexcoin e da Poloniex são a conta nunca negativa (ADR 0011); os depósitos fictícios da QuadrigaCX são o depósito ligado a uma saída on-chain; o sumiço de moedas da Mt. Gox é o que a prova de reservas mede (ADR 0012). Quatro casos pedem regras novas, com as mesmas camadas do ADR 0009:

- **A. Propriedade de conta não muda calada.** "Nunca negativa" é definida na criação da conta e não muda depois. Para mudar, cria-se outra conta e o saldo passa por transação, que entra na cadeia. O banco bloqueia UPDATE dessa propriedade. Origem: o "allow_negative" da FTX era uma marcação de conta.
- **B. Saque reconhecido pelas entradas que gasta.** A custodiante só libera um saque quando a saída montada não pode mais confirmar, porque uma das suas entradas foi gasta por outra transação. Se a saída foi montada mais de uma vez, isso vale para todas as montagens, não só para a última. Um txid que não aparece não basta. Origem: a maleabilidade de transação alegada pela Mt. Gox em 2014.
- **C. Teto por ativo.** Cada ativo tem um teto, e o motor e o banco recusam valores acima dele: a oferta total quando ela é fixa (21 milhões de BTC) e um teto declarado quando não é. Origem: o estouro de valor do Bitcoin em 2010 (CVE-2010-5139), hoje recusado pelo Bitcoin Core (`bad-txns-vout-toolarge`).
- **D. Pedido idempotente.** Cada pedido de depósito ou de saque tem uma chave única. Repetir o pedido devolve o resultado original; a mesma chave com outro conteúdo é recusada. O banco declara a unicidade. Origem: [pg-ledger](https://github.com/wonderful-guy/pg-ledger) e izi-ledger fazem isso; o Bitcoin Core recusa entrada duplicada (`bad-txns-inputs-duplicate`).

Cada caso vira um teste de ataque com dados sintéticos. A lista completa fica para a #10.

Rejeitados:

- Propriedade "nunca negativa" editável com registro em log, porque o log fica fora da cadeia e o dono do arquivo apaga os dois.
- Liberar um saque por prazo, porque é o caminho do pagamento em dobro.
- Valores sem teto, porque `numeric` sem escala (ADR 0010) aceita qualquer tamanho.

Consequências: mais quatro restrições declarativas no banco e quatro testes de ataque. Os números dos casos vêm de imprensa ou de fontes que este ambiente não abriu; precisam ser conferidos antes de aparecer no README.

Emendado pelo [ADR 0029](0029-montagem-do-saque-e-destino.md) (21/12/2026), que substitui a emenda do ADR 0027 à regra B: o ledger registra cada montagem com as entradas dela. O banco e o verificador conferem que a entrada informada na liberação está em todas as montagens do saque. Só o código do cenário confere, olhando a blockchain, se ela foi mesmo gasta, se o saque já não foi pago e se a saída que o confirma paga o destino, o ativo e o valor pedido dele.
