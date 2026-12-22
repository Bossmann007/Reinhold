# Regras do curso na v2: cada uma com origem pública

O curso é só fonte de regras (ADR 0006). Este ADR é o registro regra → origem pública. Cada linha diz o que o trabalho entregue (Sledger, commit [`d6cbe82`](https://github.com/Bossmann007/Sledger/tree/d6cbe82)) exigia, de onde a regra vem fora do curso e onde ela está na v2. As frases foram escritas aqui, e uma comparação automática de sequências de quatro palavras contra o texto do curso só achou termos técnicos comuns, como "regra 3-2-1".

Marcas da coluna "Na v2": sem marca, a regra continua igual; **Muda** diz como mudou; **Some** diz por que saiu.

| # | Regra do curso, em uma frase | Origem pública | Na v2 |
|---|---|---|---|
| 1 | Uma transação tem lançamentos dos dois lados e soma zero | TigerBeetle: a soma dos débitos de todas as contas é igual à soma dos créditos ([account.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/reference/account.md)); o Bitcoin Core recusa transação sem entradas ou sem saídas ([tx_check.cpp](https://github.com/bitcoin/bitcoin/blob/master/src/consensus/tx_check.cpp)) | ADR 0009 |
| 2 | Histórico financeiro não se apaga; o erro se desfaz com estorno | TigerBeetle: transferências imutáveis ([transfer.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/reference/transfer.md)) | ADR 0009 (estorno; um trigger bloqueia UPDATE, DELETE e TRUNCATE) |
| 3 | O saldo vem dos lançamentos | TigerBeetle guarda débitos e créditos na conta, atualizados pelas transferências ([account.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/reference/account.md)) | **Muda:** o saldo fica guardado na conta, atualizado só por lançamento e recalculado pelo verificador (ADR 0016). No curso o saldo era só calculado |
| 4 | O saldo disponível do cliente nunca fica negativo | TigerBeetle: a opção que impede débitos maiores que créditos ([account.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/reference/account.md), `debits_must_not_exceed_credits`) | ADR 0011 e ADR 0016 |
| 5 | Lançamento só depois da confirmação on-chain | Cada bloco a mais reduz o risco de gasto duplo, e transação sem confirmação não deve ser aceita sem análise de risco ([payment_processing.rst](https://github.com/bitcoin-dot-org/developer.bitcoin.org/blob/master/devguide/payment_processing.rst)) | ADR 0011 (depósito após N confirmações) |
| 6 | Um movimento on-chain não é creditado duas vezes, e cada movimento confirmado tem exatamente uma transação no ledger | Caso QuadrigaCX (`docs/research/custody-failures-and-method.md`) | ADR 0011 e ADR 0017 (a saída on-chain é única, e há um registro por transação) |
| 7 | Um movimento só mexe na conta do mesmo cliente e do mesmo ativo | Partida dobrada por ativo, como na regra 13 | ADR 0017 (forma de cada transação de cliente) |
| 8 | O valor de um saque fica separado até a confirmação, com no máximo uma separação ativa por saque | TigerBeetle: transferências em duas fases ([transfer.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/reference/transfer.md)) | **Muda:** a retenção é uma transação dentro do ledger, não um registro fora dele (ADR 0011) |
| 9 | Saque que não sai devolve o valor, e o registro fica | Mesma origem da regra 8 | **Muda:** o curso liberava por prazo vencido. Na v2, o saque sem montagem registrada pode ser liberado; com montagem, só quando uma entrada comum a todas elas já foi gasta (ADR 0013, regra B; ADR 0029). O registro fica (ADR 0017) |
| 10 | Dois saques ao mesmo tempo não gastam o mesmo saldo | Caso Flexcoin (`docs/research/custody-failures-and-method.md`); trava de linha do PostgreSQL ([mvcc.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/mvcc.sgml)) | ADR 0016 |
| 11 | Frase-semente, passphrase e chave privada nunca entram no banco | OWASP: chaves nunca devem ser guardadas em texto aberto ([Key Management Cheat Sheet](https://github.com/OWASP/CheatSheetSeries/blob/master/cheatsheets/Key_Management_Cheat_Sheet.md)) | ADR 0002 e CLAUDE.md |
| 12 | Dado pessoal do cliente fica protegido | LGPD, art. 46, § 2º, segurança desde a concepção (`docs/research/legal.md`) | **Muda, para mais forte:** o cliente é só um identificador opaco (ADR 0011), e os dados são fictícios. O destino do saque seria dado pessoal com um cliente real, e a cadeia não deixa apagá-lo: limite declarado (ADR 0029) |
| 13 | Toda conta é de um ativo só, e a carteira da custodiante é uma conta sem cliente | TigerBeetle: cada conta pertence a um `ledger`, e só contas do mesmo `ledger` trocam valor ([account.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/reference/account.md)) | ADR 0009 (chave estrangeira composta do ativo) e ADR 0011 (conta de carteira) |
| 14 | Uma transação não mistura ativos | Mesma origem da regra 13 | **Muda:** o motor aceita vários ativos, com soma zero em cada um (ADR 0009); o cenário da custodiante usa um só por transação (ADR 0017) |
| 15 | Valor sempre positivo, com o tipo débito ou crédito ao lado | Documentação do tipo `numeric` do PostgreSQL ([datatype.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/datatype.sgml)) | **Muda:** um valor só, com sinal (ADR 0016) |
| 16 | Valores decimais exatos, sem ponto flutuante | Mesma origem da regra 15 | **Muda:** `numeric` sem escala fixa, com casas por ativo (ADR 0010). O curso fixava 8 casas |
| 17 | Cada cliente tem uma conta para cada ativo, e só conta de cliente tem titular | Partida dobrada por ativo, como na regra 13 | **Muda:** duas contas para cada cliente e ativo, disponível e em saque, e uma só por papel (ADR 0011 e ADR 0017) |
| 18 | O total devido é comparado ao total on-chain, o total devido é a soma das folhas, e os dois lados usam o mesmo corte | Provisions e DAPOL+ (`docs/research/proof-of-liabilities.md`); a Res. BCB 520/2025 define prova de reservas (art. 2º, XIII; `docs/research/legal.md`) | ADR 0012 (árvore de soma, prova ligada ao ledger, mesma altura de bloco) |
| 19 | Uma prova por ativo, sem somar ativos diferentes | Mesma origem da regra 18 | ADR 0012 (uma árvore por ativo) |
| 20 | Folha da prova só com saldo positivo | Mesma origem da regra 18 | ADR 0012 |
| 21 | Uma folha da prova por cliente | Folhas divididas da BitMEX (`docs/research/proof-of-liabilities.md`) | **Muda:** o saldo é dividido em várias folhas embaralhadas (ADR 0012) |
| 22 | Um ativo é identificado pela rede, não só pelo símbolo | O mesmo símbolo existe em várias redes; o padrão CAIP-19 identifica o ativo pela rede e pelo contrato ([caip-19.md](https://github.com/ChainAgnostic/CAIPs/blob/main/CAIPs/caip-19.md), CC0, ainda em revisão) | **Muda:** o curso exigia rede e símbolo únicos juntos. Na v2 o ativo é identificado pelo CAIP-19, e o símbolo só aparece na tela (abaixo) |
| 23 | Cada endereço da carteira aparece uma vez só | Análise própria: contar o mesmo endereço duas vezes infla as reservas. Apoio: provas simultâneas de duas corretoras revelam endereços repetidos (Provisions, §2.3.2, em `docs/research/proof-of-liabilities.md`) | **Sem ADR até aqui, decidido neste:** o banco declara o endereço como único, e o verificador recusa uma prova com endereço repetido |
| 24 | Depósito e saque eram subtipos de um mesmo registro | — | **Some:** depósito e saque são registros separados (ADR 0011) |
| 25 | Operadores com perfis, separação entre quem registra e quem aprova um saque, e trilha de auditoria | Privilégios e dono de objeto no PostgreSQL ([ddl.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/ddl.sgml)) | **Muda:** sem perfis por pessoa; só os papéis `reinhold_dono` e `reinhold_motor`, e a cadeia de hashes é a trilha (ADR 0009 e ADR 0020). A separação de funções sai, porque uma pessoa só opera |
| 26 | Saque aprovado tem data, saque recusado tem motivo, e retenção liberada tem motivo | Trilha que não muda (regra 2) | **Muda:** a data e o autor ficam na cadeia (ADR 0020), e a liberação aponta para a entrada gasta, quando houve montagem (ADR 0013, regra B; ADR 0029) |
| 27 | Cliente suspenso ou conta bloqueada não movimenta | — | **Some:** a v2 não tem cadastro nem estado de cliente (ADR 0011); bloquear um cliente real é decisão de um serviço, que a v2 não é |
| 28 | Backup cifrado, regra 3-2-1 e retenção do log do banco | — | **Some:** cada pessoa roda o seu e cuida do próprio backup (ADR 0003). A cadeia assinada mostra se um backup restaurado foi adulterado |
| 29 | Metas de volume e de disponibilidade | — | **Some:** sem alvo; os números são medidos e publicados (ADR 0021) |

**Ativo pela rede (regra 22):**
- O ativo guarda só o identificador CAIP-19, que já começa pela rede (CAIP-2). A rede é uma coluna gerada a partir desse prefixo, então as duas nunca divergem.
- Os ativos da cadeia simulada (ADR 0012) usam um espaço de nomes próprio, `rhsim`, declarado como não registrado no CAIP.
- O CAIP-19 ainda está em revisão. Se mudar, muda só o formato do identificador.

Regras novas que este registro cria: a 22 (ativo pela rede) e a 23 (endereço único). As duas seguem as camadas do ADR 0009 e ganham teste de ataque (ADR 0014): um ativo repetido com o mesmo identificador e uma prova com o mesmo endereço contado duas vezes.

Rejeitados:
- Copiar a modelagem do curso, porque o ADR 0006 proíbe.
- Manter uma regra só porque estava no curso, sem origem pública, porque ela não teria como ser defendida fora dele.
- Guardar a rede e o identificador CAIP-19 em colunas independentes, porque poderiam divergir.

Consequências:
- Uma regra nova vinda do curso só entra com uma linha nesta tabela.
- Este ADR depende do ADR 0020 (regra 25) e entra junto com ele.
