# O que o MySQL consegue garantir em um razão append-only de partidas dobradas

## Resumo

- **Soma zero por ativo e mínimo de dois lançamentos: não há garantia declarativa para lançamentos em linhas separadas.** CHECK só enxerga a própria linha, o trigger roda por linha e nada é avaliado no COMMIT. Dá para garantir em um *ponto de passagem* (procedure única de escrita ou mudança de status validada por trigger), ou mudando o formato da linha (débito e crédito na mesma linha).
- **UPDATE/DELETE em lançamentos: dá para bloquear para contas comuns**, por privilégio e, como segunda camada, por trigger. Não dá para bloquear quem tem `TRIGGER`, `DROP` ou `ALTER` na tabela, nem root.
- **Uma reserva ativa por saque: sim, declarativo**, com UNIQUE sobre coluna gerada ou índice funcional que vira `NULL` quando a reserva é liberada. `UNIQUE (id_saque, liberada_em)` não funciona.
- **DECIMAL: máximo de 65 dígitos e 30 casas.** Casas a mais são arredondadas com uma *note*, sem erro, mesmo em modo estrito. `DECIMAL(20,8)` não representa ativos de 18 ou 24 casas; `BIGINT UNSIGNED` guarda só cerca de 18,4 unidades de um ativo de 18 casas.
- **Achado transversal:** qualquer conta pode desligar `foreign_key_checks` e o modo estrito na própria sessão. Uma conta com INSERT direto na tabela consegue, portanto, gravar lançamento órfão.

### Como ler as marcas
- **[docs]**: afirmação conferida nos manuais 8.0, 8.4 e 26.10. O link é do 26.10; a mesma página existe trocando `26.10` por `8.0` ou `8.4` na URL. Diferenças entre versões estão escritas no texto.
- **[empírico 26.10.0]**: executado em um `mysqld` 26.10.0 descartável, sem rede, com o SQL mode padrão (estrito) e InnoDB. **Nenhum teste foi feito em 8.0 ou 8.4.**
- O repositório diz "MySQL 8", mas 26.10 é outra série. Pisos dentro da 8.0: CHECK só é aplicado a partir da **8.0.16** (antes era lido e ignorado, [manual 8.0](https://dev.mysql.com/doc/refman/8.0/en/create-table-check-constraints.html)) e índice funcional existe a partir da **8.0.13** ([manual 8.0](https://dev.mysql.com/doc/refman/8.0/en/create-index.html)).

Nos testes, `lanc(id, tx, conta, tipo ENUM('D','C'), valor DECIMAL(20,8), CHECK (valor > 0))` imita a tabela de lançamentos e `tx` a de transações.

## 1. Soma zero por ativo e mínimo de dois lançamentos

Dois fatos do esquema atual (`sql/01-ddl.sql`) pesam aqui. `Lancamento` não tem `id_ativo`: o ativo vem de `Conta`, então "por ativo" exige join. E `valor > 0` com `tipo` significa que a soma é derivada, `SUM(IF(tipo='DEBITO', valor, -valor))`, não a soma direta da coluna.

### CHECK
- A expressão é avaliada por linha. Não pode ter subconsulta, colunas de outras tabelas, funções armazenadas nem variáveis. [docs] [CHECK Constraints](https://dev.mysql.com/doc/refman/26.10/en/create-table-check-constraints.html)
- [empírico 26.10.0] `CREATE TABLE c2(v INT, CHECK (SUM(v)=0))` falha com `ERROR 1111 Invalid use of group function`.
- `INSERT IGNORE` troca a violação por aviso e **pula só a linha ruim**. [docs] (mesma página). [empírico 26.10.0] `INSERT IGNORE INTO t(tx,v) VALUES (1,5),(1,-5)` gravou uma das duas linhas: uma transação pode perder uma perna sem erro.

### Restrições adiadas até o COMMIT
- Chaves estrangeiras são verificadas imediatamente, linha a linha; "the check is not deferred to transaction commit". [docs] [FOREIGN KEY Constraint Differences](https://dev.mysql.com/doc/refman/26.10/en/ansi-diff-foreign-keys.html)
- Exceção: o engine NDB adia a checagem de FK com `NO ACTION`. Vale só para FK, não para somas, e o projeto usa InnoDB. [docs] [FOREIGN KEY Constraints](https://dev.mysql.com/doc/refman/26.10/en/create-table-foreign-keys.html)
- [empírico 26.10.0] Dão erro de sintaxe (1064): `CHECK (v>0) DEFERRABLE INITIALLY DEFERRED`, o mesmo em `FOREIGN KEY`, `CREATE CONSTRAINT TRIGGER`, `CREATE ASSERTION`, `CREATE TRIGGER ... AFTER COMMIT` e `FOR EACH STATEMENT`.
- `DEFERRABLE`, `DEFERRED` e `ASSERTION` não constam na lista de palavras-chave das três versões. [docs] [Keywords](https://dev.mysql.com/doc/refman/26.10/en/keywords.html)

### O que o trigger de linha vê e não vê
| Pergunta | Resposta | Fonte |
|---|---|---|
| Quando roda? | Uma vez por linha afetada, antes ou depois dela | [docs] [Trigger Syntax](https://dev.mysql.com/doc/refman/26.10/en/trigger-syntax.html) |
| Pode ler a própria tabela? | Sim, inclusive as linhas já gravadas pelo mesmo comando | [empírico 26.10.0], abaixo |
| Pode alterar a própria tabela? | Não (`ERROR 1442`) | [docs] [Restrictions](https://dev.mysql.com/doc/refman/26.10/en/stored-program-restrictions.html) e [empírico 26.10.0] |
| Sabe se a linha é a última? | Não há sinal de fim de comando nem de transação | inferência dos itens acima |
| Pode fazer COMMIT ou ROLLBACK? | Não (`ERROR 1422`); só pode falhar e desfazer o comando | [docs] (Trigger Syntax) e [empírico 26.10.0] |
| Roda se a transação não tiver nenhum lançamento? | Não: sem INSERT na tabela, nada dispara | inferência; ver o teste do cabeçalho vazio |

[empírico 26.10.0] Um trigger `AFTER INSERT` que registra `COUNT(*)` e o saldo da transação, com `INSERT INTO lanc(tx,conta,tipo,valor) VALUES (1,1,'D',5),(1,2,'C',3),(1,2,'C',2)`, viu: linha 1 → 1 lançamento, saldo 5; linha 2 → 2, saldo 2; linha 3 → 3, saldo 0.

Consequência: um trigger que exige soma zero a cada linha **rejeita também a transação correta**. [empírico 26.10.0] Com esse trigger, `INSERT ... VALUES (2,1,'D',5),(2,2,'C',5)` falhou já na primeira linha, e `INSERT INTO tx VALUES (99,'P')`, um cabeçalho sem lançamentos, foi aceito.

### Stored procedure
- Pode inserir todas as linhas, conferir soma por ativo e contagem, e então dar COMMIT ou ROLLBACK. Só garante a regra se for o **único** caminho de escrita, isto é, se ninguém mais tiver INSERT na tabela. É garantia por privilégio, não por restrição.
- [empírico 26.10.0] Conta só com `EXECUTE`: `INSERT` direto negado (`ERROR 1142`), `CALL` da procedure `SQL SECURITY DEFINER` aceito. Conta com `INSERT` direto: gravou transação com um único lançamento e fez COMMIT sem erro.
- `START TRANSACTION` faz commit implícito da transação aberta por quem chamou; transações não se aninham. [docs] [Implicit Commit](https://dev.mysql.com/doc/refman/26.10/en/implicit-commit.html). [empírico 26.10.0] Após `START TRANSACTION; INSERT INTO tx VALUES (60,'R'); CALL st(); ROLLBACK;`, com `st()` abrindo e desfazendo a própria transação, a linha 60 ficou gravada.

### Padrões possíveis e o que cada um deixa aberto
| Padrão | O MySQL garante | Fica aberto |
|---|---|---|
| **A. Procedure única de escrita** | Tudo o que a procedure conferir, para contas sem INSERT direto | Dono da procedure, administradores e qualquer INSERT concedido por engano |
| **B. Status no cabeçalho** (`ABERTA` → `FECHADA`): trigger em `UPDATE` do cabeçalho confere soma e contagem; trigger em `INSERT` de lançamento recusa cabeçalho fechado | Recusa fechar transação desbalanceada, mesmo com INSERT direto. Para continuar balanceada depois, os lançamentos e `Conta.id_ativo` precisam ser imutáveis (seção 2) | Transações `ABERTA` podem ser confirmadas e ficar assim: toda consulta de saldo precisa filtrar. Exige leitura com lock (abaixo) |
| **C. Débito e crédito na mesma linha** (`conta_debito`, `conta_credito`, `id_ativo`, `valor`) | Soma zero por construção e mesmo ativo por FK composta `(conta, ativo)`. É o único totalmente declarativo | Muda o modelo: transação de N pernas vira pares; o saldo lê duas colunas. A parte "mesmo ativo" depende de FK, que a sessão pode desligar (seção 2) |
| **D. Auditoria periódica** (consulta que lista transações desbalanceadas) | Nada: detecta depois | Janela entre o erro e a detecção |

- **B, testado.** [empírico 26.10.0] Foram recusados: cabeçalho já criado `FECHADA`, fechamento sem lançamentos, fechamento com débito de 5 em um ativo e crédito de 5 em outro, e lançamento novo em transação fechada. Dois ativos balanceados separadamente foram aceitos.
- **B tem condição de corrida se os triggers usarem SELECT comum**, porque leitura comum em REPEATABLE READ usa o snapshot da transação ([manual 26.10](https://dev.mysql.com/doc/refman/26.10/en/innodb-consistent-read.html)). [empírico 26.10.0, REPEATABLE READ, 4 execuções com o mesmo resultado] `h` é o cabeçalho e `e` são os lançamentos; os cabeçalhos 1 e 2 começam com débito 5 e crédito 5.
  1. A: `START TRANSACTION; UPDATE h SET st='FECHADA' WHERE id=1;` · B: `INSERT INTO e(tx,conta,tipo,valor) VALUES (1,1,'D',100);` (espera) · A: `COMMIT;`
  2. A: `START TRANSACTION; SELECT COUNT(*) FROM e;` · B: `INSERT INTO e(tx,conta,tipo,valor) VALUES (2,1,'D',100);` · A: `UPDATE h SET st='FECHADA' WHERE id=2; COMMIT;`
  - Com SELECT comum, as duas transações terminaram `FECHADA` com saldo 100. Com `FOR SHARE` na leitura do status de `h` (trigger de INSERT em `e`) e nas duas leituras de `e`, contagem e soma por ativo (trigger de UPDATE em `h`), a primeira recusou B e a segunda recusou A.
- `FOR SHARE` exige só SELECT a partir da 8.0.22; antes exigia também DELETE, LOCK TABLES ou UPDATE. [Locking Reads 8.0](https://dev.mysql.com/doc/refman/8.0/en/innodb-locking-reads.html)
- **C, testado.** [empírico 26.10.0] Com `FOREIGN KEY (cc, ativo) REFERENCES conta (id, ativo)` e `UNIQUE (id, ativo)` em `conta`, o par com contas de ativos diferentes falhou com `ERROR 1452`; `CHECK (cd <> cc)` barrou conta igual dos dois lados.
- A mesma FK composta serve para gravar `id_ativo` em uma tabela de lançamentos comum coerente com `Conta`, o que dispensa o join na conferência. Vale a mesma ressalva: só enquanto `foreign_key_checks` estiver ligado.

## 2. Bloquear UPDATE e DELETE em lançamentos

### Camadas
1. **Privilégio.** Conceder só SELECT e INSERT, ou só EXECUTE. [empírico 26.10.0] Para uma conta com SELECT e INSERT foram negados (`ERROR 1142`): `UPDATE`, `DELETE`, `TRUNCATE`, `DROP TABLE`, `DROP TRIGGER`, `ALTER TABLE`, `REPLACE` e `INSERT ... ON DUPLICATE KEY UPDATE`.
   - Privilégios somam e não há negação por tabela. [empírico 26.10.0] Após `GRANT ALL ON l.*`, `REVOKE UPDATE ON l.lanc` falha com `ERROR 1147 There is no such grant`, inclusive com `partial_revokes=1`. Partial revokes valem só por schema. [docs] [Partial Revokes](https://dev.mysql.com/doc/refman/26.10/en/partial-revokes.html)
2. **Trigger** `BEFORE UPDATE` e `BEFORE DELETE` com `SIGNAL SQLSTATE '45000'`. Alcança também root em DML comum. [empírico 26.10.0] Barrou `UPDATE`, `DELETE`, `UPDATE IGNORE`, `DELETE IGNORE`, `REPLACE`, `ON DUPLICATE KEY UPDATE` e `DELETE` com `foreign_key_checks=0`.
   - São precisos **os dois** triggers. [empírico 26.10.0] Só com o de UPDATE, `REPLACE INTO g VALUES (1,2)` trocou a linha.
3. **Procedure `SQL SECURITY DEFINER`** (é o padrão). Roda com os privilégios do definer; quem chama só precisa de EXECUTE. [docs] [Stored Object Access Control](https://dev.mysql.com/doc/refman/26.10/en/stored-objects-security.html)
   - [empírico 26.10.0] O definer pode ser uma conta criada com `ACCOUNT LOCK` (sem login) e a procedure funciona. Se o definer não tem UPDATE, uma procedure que tente `UPDATE` falha: ele também deve ter o mínimo.

### Como cada camada é contornada
| Caminho | Privilégio necessário | O trigger pega? | Fonte |
|---|---|---|---|
| `TRUNCATE TABLE` | DROP | Não. Falha se outra tabela referencia esta por FK, mas passa com `foreign_key_checks=0`. Hoje nenhuma FK aponta para `Lancamento` | [docs] [TRUNCATE](https://dev.mysql.com/doc/refman/26.10/en/truncate-table.html); [empírico 26.10.0] |
| `DROP TABLE` | DROP | Não; apaga também os triggers | [docs] [DROP TABLE](https://dev.mysql.com/doc/refman/26.10/en/drop-table.html) |
| `DROP TRIGGER` e depois UPDATE | TRIGGER, mais UPDATE | Deixa de existir | [docs] [DROP TRIGGER](https://dev.mysql.com/doc/refman/26.10/en/drop-trigger.html); [empírico 26.10.0] |
| `ALTER TABLE ... MODIFY v DECIMAL(20,2)` | ALTER, CREATE, INSERT | Não. Mudou 1.12345678 para 1.12 com uma *note* | [empírico 26.10.0] |
| `ALTER TABLE ... ALTER CHECK x NOT ENFORCED` | ALTER | Não se aplica: desliga o CHECK | [docs] [ALTER TABLE](https://dev.mysql.com/doc/refman/26.10/en/alter-table.html); [empírico 26.10.0] |
| `CREATE TABLE t2 LIKE t` + `RENAME TABLE` | ALTER, DROP, CREATE, INSERT | Não: os triggers ficam na tabela antiga | [empírico 26.10.0] |
| `DROP PARTITION` / `TRUNCATE PARTITION` | DROP | Não. Tabela InnoDB com FK não pode ser particionada, então não se aplica hoje | [docs] [CREATE TRIGGER](https://dev.mysql.com/doc/refman/26.10/en/create-trigger.html), [Partitioning](https://dev.mysql.com/doc/refman/26.10/en/partitioning-limitations.html); [empírico 26.10.0] |
| FK `ON DELETE CASCADE` a partir da tabela pai | DELETE na pai | Por padrão, não | ver abaixo |
| Trocar a procedure | ALTER ROUTINE para remover, CREATE ROUTINE para recriar. Usar outro definer exige `SET_USER_ID` (8.0) ou `SET_ANY_DEFINER` (8.4 e 26.10); sem isso, a nova roda com os privilégios de quem a criou | Sim, se a nova fizer UPDATE ou DELETE | [docs] [Privileges](https://dev.mysql.com/doc/refman/26.10/en/privileges-provided.html), [Stored Object Access Control](https://dev.mysql.com/doc/refman/26.10/en/stored-objects-security.html); não testado |
| root ou conta administrativa | — | Só até remover o trigger | [empírico 26.10.0] |

### Cascata de FK muda conforme a versão
- **8.0 e 8.4:** "Cascaded foreign key actions do not activate triggers." [8.0](https://dev.mysql.com/doc/refman/8.0/en/create-trigger.html), [8.4](https://dev.mysql.com/doc/refman/8.4/en/create-trigger.html)
- **9.6:** FK passou do InnoDB para a camada SQL. [Notas 9.6.0](https://dev.mysql.com/doc/relnotes/mysql/9.7/en/news-9-6-0.html)
- **9.7 em diante, 26.10 incluída:** existe `enable_cascade_triggers`, variável só de sessão e desligada por padrão, que faz a cascata disparar triggers. [Notas 9.7.0](https://dev.mysql.com/doc/relnotes/mysql/9.7/en/news-9-7-0.html), [InnoDB Parameters](https://dev.mysql.com/doc/refman/26.10/en/innodb-parameters.html)
- [empírico 26.10.0] Com o padrão, `DELETE FROM pa WHERE id=1` apagou a linha filha protegida por trigger. Com `SET enable_cascade_triggers=1`, o comando equivalente para `id=2` falhou. A variável emite o aviso 1681, "deprecated and will be removed in a future release".
- O manual 26.10 se contradiz: a página [Restrictions](https://dev.mysql.com/doc/refman/26.10/en/stored-program-restrictions.html) ainda diz que ações de FK não ativam triggers.
- No esquema atual todas as FKs são `NO ACTION`, que no InnoDB equivale a `RESTRICT`. Esse caminho está fechado enquanto continuar assim.

### Verificações que a própria sessão desliga
- Alterar o valor de sessão da maioria das variáveis não exige privilégio, e a descrição de `foreign_key_checks` não marca restrição. [docs] [Privileges](https://dev.mysql.com/doc/refman/26.10/en/privileges-provided.html), [System Variables](https://dev.mysql.com/doc/refman/26.10/en/server-system-variables.html)
- [empírico 26.10.0] Conta só com SELECT e INSERT: `SET SESSION foreign_key_checks=0` e em seguida `INSERT` com `tx=777` inexistente foi aceito. Religar a variável não revalida as linhas. [docs] (System Variables)
- [empírico 26.10.0] A mesma conta, com `SET SESSION sql_mode=''`, inseriu `1e30` e foi gravado `999999999999.99999999`, com aviso. O CHECK continuou valendo: `-5` foi recusado.
- Procedures e triggers guardam o `sql_mode` de quando foram criados e o usam sempre. [docs] [CREATE PROCEDURE](https://dev.mysql.com/doc/refman/26.10/en/create-procedure.html), [CREATE TRIGGER](https://dev.mysql.com/doc/refman/26.10/en/create-trigger.html). O texto não fala de `foreign_key_checks`.
- `sql/01-ddl.sql` roda com `FOREIGN_KEY_CHECKS=0` e `UNIQUE_CHECKS=0` e restaura os valores no fim.

## 3. No máximo uma reserva ativa por saque

- O MySQL não tem índice único com filtro. [empírico 26.10.0] `CREATE UNIQUE INDEX w ON s3(saque) WHERE lib IS NULL` dá erro 1064.
- Índice UNIQUE aceita vários NULL em coluna que permite NULL. [docs] [CREATE INDEX](https://dev.mysql.com/doc/refman/26.10/en/create-index.html)
- Por isso a forma direta **não bloqueia nada**. [empírico 26.10.0] Com `UNIQUE (saque, lib)`, `INSERT INTO s1(saque) VALUES (1),(1)` gravou duas reservas ativas.

O mecanismo disponível é mapear a reserva ativa para uma constante e a liberada para NULL. Nos exemplos, `saque` é `id_saque` e `lib` é `liberada_em`.

```sql
-- coluna gerada (VIRTUAL ou STORED)
ativa TINYINT GENERATED ALWAYS AS (IF(lib IS NULL, 1, NULL)) VIRTUAL,
UNIQUE uk (saque, ativa)

-- índice funcional, 8.0.13+
UNIQUE uk (saque, (IF(lib IS NULL, 1, NULL)))
```

[empírico 26.10.0] As duas formas se comportaram igual em todos os casos testados nas duas:

| Operação | Resultado |
|---|---|
| Segunda reserva ativa do mesmo saque | `ERROR 1062 Duplicate entry '1-1'` |
| Liberar e criar outra | aceito |
| `UPDATE ... SET lib=NULL` em reserva antiga com outra ativa | `ERROR 1062` |

- Só na coluna gerada: várias liberadas para o mesmo saque foram aceitas, e escrever na coluna deu `ERROR 3105`. Só no índice funcional: com `unique_checks=0` ainda houve `ERROR 1062`. O manual avisa que, nesse modo, o engine *pode* supor que não há duplicatas. [docs] (System Variables)
- **`REPLACE` não falha: substitui.** [empírico 26.10.0, índice funcional] `REPLACE INTO s3(saque) VALUES (1)` apagou a reserva ativa e criou outra. Exige privilégio DELETE. [docs] [REPLACE](https://dev.mysql.com/doc/refman/26.10/en/replace.html)
- [empírico 26.10.0, índice funcional] `INSERT IGNORE` troca o erro por aviso e não grava. Criar o índice em tabela que já tem duas ativas falha com `ERROR 1062`. Com duas sessões inserindo reserva ativa para o mesmo saque, a segunda recebeu `ERROR 1062` após o COMMIT da primeira.
- A expressão precisa ser determinística: `NOW()` é recusado (`ERROR 3758`). Um índice não expressa "expira sozinha após X minutos". [empírico 26.10.0]

Diferenças: a coluna gerada aparece na tabela e pode ser consultada pelo nome; o índice funcional não acrescenta coluna visível, mas é implementado como coluna virtual oculta e conta no limite de colunas. Triggers não podem usar `NEW` ou `OLD` em coluna gerada. [docs] (CREATE INDEX e CREATE TRIGGER)

O índice garante só a unicidade. Não garante que o valor reservado caiba no saldo: isso depende de outras linhas e recai na seção 1.

## 4. Limites de DECIMAL e a alternativa inteira

### Limites e arredondamento
- Precisão de 1 a 65, escala de 0 a 30. [docs] [DECIMAL Characteristics](https://dev.mysql.com/doc/refman/26.10/en/precision-math-decimal-characteristics.html). [empírico 26.10.0] `DECIMAL(65,30)` aceito; `(65,31)` dá `ERROR 1425`; `(66,0)` dá `ERROR 1426`.
- Casas a mais: arredonda e gera *note*, "not an error, even in strict mode". Parte inteira grande demais: erro em modo estrito, valor cortado no limite com aviso fora dele. [docs] [Expression Handling](https://dev.mysql.com/doc/refman/26.10/en/precision-math-expressions.html)
- A regra é metade para longe do zero. [docs] [Rounding Behavior](https://dev.mysql.com/doc/refman/26.10/en/precision-math-rounding.html)
- O manual se contradiz: a página [Fixed-Point Types](https://dev.mysql.com/doc/refman/26.10/en/fixed-point-types.html) diz que o efeito "generally" é truncar e depende do sistema operacional. O teste abaixo mostrou arredondamento.

[empírico 26.10.0] `INSERT` em `DECIMAL(20,8)`, modo estrito:

| Enviado | Gravado | Retorno |
|---|---|---|
| `1.123456784` | `1.12345678` | Note 1265 |
| `1.123456785` (literal, string ou float) | `1.12345679` | Note 1265 |
| `-1.123456785` | `-1.12345679` | Note 1265 |
| `0.000000005` | `0.00000001` | Note 1265: dobrou o valor |
| `0.000000004`, com `CHECK (valor > 0)` | nada | `ERROR 3819`: o CHECK vê o valor **já arredondado** (0) |
| `0.000000000000000001` (1 unidade mínima de 18 casas), sem CHECK | `0.00000000` | Note 1265 |
| `1234567890123` | nada | `ERROR 1264` |

- **Trigger não detecta a perda.** [empírico 26.10.0] Em `BEFORE INSERT`, `NEW.v` já chegou como `1.12345679`.
- **Parâmetro de procedure também arredonda**, se tiver a mesma escala da coluna. [empírico 26.10.0] Com parâmetro `DECIMAL(65,30)` e o teste `IF p <> ROUND(p, 8) THEN SIGNAL ...`, o valor com 9 casas foi recusado. Acima de 30 casas a perda deve voltar no próprio parâmetro (inferência do limite de escala).
- `casas_decimais` fica em `Ativo`; um CHECK em `Lancamento` não a alcança (seção 1). Trigger ou procedure alcançam, desde que a coluna tenha escala suficiente.

### Ativos de 18 e 24 casas
Bytes calculados pela regra do manual (9 dígitos em 4 bytes, partes inteira e fracionária separadas). Capacidade é aritmética.

| Tipo | Dígitos inteiros | 18 casas | 24 casas | Bytes |
|---|---|---|---|---|
| `DECIMAL(20,8)` (atual) | 12 | perde 10 casas | perde 16 casas | 10 |
| `DECIMAL(38,18)` | 20 | exato | perde 6 casas | 17 |
| `DECIMAL(65,24)` | 41 | exato | exato | 30 |
| `BIGINT UNSIGNED`, menor unidade | — | até ~18,4 unidades | até ~0,0000184 unidade | 8 |
| `DECIMAL(38,0)`, menor unidade | — | até 10^20 unidades | até 10^14 unidades | 17 |
| `DECIMAL(65,0)`, menor unidade | — | até 10^47 unidades | até 10^41 unidades | 29 |

[empírico 26.10.0] `DECIMAL(65,24)` guardou `0.000000000000000000000001` e somou exatamente. Multiplicar duas colunas limita a escala do resultado a 30: 24 + 8 casas já passa do limite (`0.000000000000000000000003 * 0.10000001` perdeu os últimos dígitos).

### Menor unidade inteira
- `BIGINT UNSIGNED` vai de 0 a 2^64−1 = 18.446.744.073.709.551.615. [docs] [Integer Types](https://dev.mysql.com/doc/refman/26.10/en/integer-types.html)
- O manual desaconselha valores acima de 2^63−1 em aritmética, que é feita com BIGINT com sinal ou DOUBLE. [docs] [Numeric Type Syntax](https://dev.mysql.com/doc/refman/26.10/en/numeric-type-syntax.html)
- `SUM()` de inteiros devolve DECIMAL. [docs] [Aggregate Functions](https://dev.mysql.com/doc/refman/26.10/en/aggregate-functions.html). [empírico 26.10.0] `SUM(v)` de duas linhas com 2^64−1 cada funcionou; `v + v` deu `ERROR 1690`.
- Conta com sinal em coluna UNSIGNED depende da escrita. [empírico 26.10.0] `SUM(IF(t='D',v,-v))` deu −2; `SUM(IF(t='D',1,-1)*v)` deu `ERROR 1690`.
- **Inteiro também arredonda fração, e sem nenhum aviso.** [empírico 26.10.0] `INSERT INTO u VALUES (1.5)` em `BIGINT UNSIGNED` gravou 2 e `SHOW WARNINGS` veio vazio. Em `DECIMAL(65,0)` gravou 2 com Note 1265.
- `DECIMAL ... UNSIGNED` está descontinuado; o manual sugere CHECK. [docs] (Numeric Type Syntax)

| | Escala fixa `DECIMAL(M,D)` | Menor unidade em inteiro |
|---|---|---|
| Leitura direta | valor legível | exige dividir por 10^casas do ativo |
| Ativo novo com mais casas | pode exigir `ALTER` da coluna | só muda `casas_decimais` |
| Erro típico | arredondamento com *note* | confundir unidade inteira com menor unidade |
| `casas_decimais` | informativa | vira parte do significado do valor, e mudá-la altera saldos antigos |

## O que não foi verificado

- **Nenhum teste em 8.0 ou 8.4.** Lá, só os itens marcados [docs] têm respaldo. As corridas da seção 1 envolvem locks de FK, cuja implementação mudou na 9.6: refazer na versão escolhida antes de depender delas.
- As corridas cobrem só essas intercalações, com duas sessões e em REPEATABLE READ. Outras ordens, outros níveis de isolamento, deadlocks, carga e custo de `FOR SHARE` não foram medidos.
- Replicação, NDB, outros engines, serviços gerenciados e bypass por arquivos de dados, backup ou binlog, e o uso de auditoria externa ou encadeamento de hashes para detectar adulteração.
- O código-fonte do MySQL não foi lido (a base é o manual, as notas de versão e os testes), nem a conversão feita por drivers e ORMs antes de o valor chegar ao servidor.
