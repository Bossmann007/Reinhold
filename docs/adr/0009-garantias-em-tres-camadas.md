# Garantias em três camadas: o motor recusa, o banco confere, a cadeia expõe

Como cada pessoa roda o seu Reinhold (ADR 0003), quem tem o arquivo do banco é administrador dele e pode apagar triggers e constraints. Por isso as garantias do ledger ficam em três camadas, cada uma contra uma ameaça:

| Ameaça | Coberta por |
|---|---|
| Erro do próprio código (bug no motor, migração ruim) | O motor recusa; o banco confere de novo; testes de ataque no CI |
| A própria pessoa diante de terceiros (a custodiante mentindo aos clientes) | Cadeia de hashes com a ponta de cada prova assinada fora do banco e conferida em série (ADR 0027) |
| Outro programa na máquina escrevendo no arquivo | Fora do escopo, declarado no README: é papel do sistema operacional |

Regras do motor:

- **Soma zero por ativo e pelo menos dois lançamentos.** O motor só aceita a transação inteira, numa chamada, e recusa a que tiver menos de dois lançamentos ou soma diferente de zero em algum ativo. No PGlite e no PostgreSQL, um constraint trigger adiado confere de novo a soma por ativo no COMMIT. O mínimo de lançamentos fica só no motor.
- **Lançamentos não mudam.** O motor não tem operação de alterar nem de apagar; correção é estorno. Um trigger bloqueia UPDATE, DELETE e TRUNCATE nos lançamentos.
- **Restrições declarativas.** O banco também declara o que consegue sem trigger: NOT NULL, CHECK de linha, chaves estrangeiras (inclusive a composta que prende o ativo do lançamento ao da conta) e UNIQUE. A precisão dos valores fica para a #8, e o sinal do valor (positivo com débito e crédito, ou com sinal), para o desenho do esquema.
- **Cadeia de hashes.** O motor calcula cada elo, com o hash anterior e o identificador do algoritmo. Um verificador independente recalcula a cadeia a partir dos dados, também no CI. A cada prova, a ponta sai do banco e é assinada, e o verificador confere as pontas de toda a série (ADR 0027); onde é publicada, com que algoritmo e com que frequência fica para a #9, junto com a raiz da prova de reservas.

As regras do cenário da custodiante seguem as mesmas camadas: o código do cenário recusa, o banco declara o que couber e a cadeia expõe. O detalhe de cada regra fica para uma issue nova de modelagem do cenário da custodiante.

Origens públicas:

- Transação sem entradas ou sem saídas é recusada pelo próprio código de validação no Bitcoin Core (`bad-txns-vin-empty`, `bad-txns-vout-empty` em [`src/consensus/tx_check.cpp`](https://github.com/bitcoin/bitcoin/blob/master/src/consensus/tx_check.cpp)), não pelo banco do nó.
- Constraint triggers podem rodar no fim da transação ([create_trigger.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/ref/create_trigger.sgml)); CHECK não é adiável ([create_table.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/ref/create_table.sgml)).
- Testes em `docs/research/local-databases.md`: o trigger adiado recusou desbalanceado no PGlite 0.6.3, mas aceitou transação sem lançamentos; uma cadeia recalculada inteira passou na verificação com a ponta dentro do banco.

Rejeitados:

- Só o motor, sem regras no banco (como o nó do Bitcoin), porque desfaz a segunda camada do ADR 0005 e tira o teste de ataque que prova a recusa no banco.
- Trigger também para o mínimo de dois lançamentos, porque o motor já impede transação vazia pelo formato da chamada.
- Cadeia calculada por trigger, ou pelo motor e conferida por trigger, porque só vale no PostgreSQL e duas implementações precisariam gerar os mesmos bytes.

Consequências: nenhuma camada dentro da máquina segura o dono do arquivo; só as pontas assinadas fora do banco, conferidas em série, expõem a adulteração dele, com os limites do ADR 0027. Cada banco extra (DuckDB, MySQL) traz na ficha quais destas segundas camadas consegue impor.

Emendado pelo [ADR 0027](0027-formato-da-cadeia.md) (21/12/2026): a cadeia cobre também o cadastro de ativo e de conta e os registros do cenário, e o banco recusa um elo fora da ponta, sem calcular o hash. O mínimo de dois lançamentos passa a ser recusado também no banco. O verificador confere as pontas de toda a série de provas, não só a última.

Emendado pelo [ADR 0028](0028-deposito-desfeito-pela-blockchain.md) (21/12/2026): o estorno vale para o motor; no cenário da custodiante, depósito errado ou desfeito pela blockchain não tem correção na v2.

Emendado pelo [ADR 0029](0029-montagem-do-saque-e-destino.md) (21/12/2026): a cadeia cobre também a montagem da saída de um saque, que não move valor e por isso não tem lançamento. O mínimo de dois lançamentos continua valendo para toda transação.
