# Bancos locais para o motor da v2

Pesquisa para a issue #16, feita em 17 de dezembro de 2026. Registra fatos e limites de cada banco; a escolha fica para a issue #14.

Marcação de cada afirmação:

- **[rodei X]**: executei aqui, na versão X, e vi o resultado. Os scripts ficaram fora do repositório.
- **[lido]**: abri a fonte primária (código, README, LICENSE ou fonte da documentação no GitHub) e li o trecho.
- **[busca]**: vi o trecho da página oficial numa busca restrita ao domínio, mas a rede deste ambiente bloqueou a página (sqlite.org, postgresql.org, duckdb.org, pglite.dev, docs de TigerBeetle, Dolt, immudb e Zetetic).
- **[nota anterior]**: vem de `docs/research/mysql-ledger-enforcement.md` ou `docs/research/sql-testing.md` (branches `research/*`).
- **[não verifiquei]**: não confirmei em fonte primária nem rodando.

## Resumo

- **Nenhum banco embutido testado tem soma zero declarativa.** CHECK só enxerga a linha em SQLite, DuckDB, Dolt e MySQL. O único com checagem no COMMIT feita pelo próprio banco é o PostgreSQL (aqui, PGlite 0.6.3): `CONSTRAINT TRIGGER ... DEFERRABLE INITIALLY DEFERRED` recusou no COMMIT uma transação desbalanceada e aceitou a balanceada, escrita em dois INSERTs.
- **TigerBeetle impõe partida dobrada por construção**: cada transferência tem débito e crédito, exige o mesmo `ledger` e não tem API de UPDATE nem DELETE. Não tem SQL, valores decimais nem autenticação.
- **SQLite não tem DECIMAL.** `DECIMAL(38,24)` é aceito como nome e o valor de 24 casas virou REAL (`1.1234567890123457`). Contornos: inteiro em unidades mínimas (só até cerca de 9,22 unidades com 18 casas; menos de 1 unidade com 24), texto com a extensão `decimal` (precisa ser carregada em toda conexão), ou outro banco. PostgreSQL e DuckDB guardaram 24 casas exatas; Dolt e MySQL vão até 30.
- **Sem usuários, quem tem o arquivo manda.** Em SQLite, libSQL, SQLCipher, DuckDB e PGlite, qualquer conexão pode apagar o trigger que bloqueia UPDATE. O authorizer do SQLite e `SQLITE_DBCONFIG_DEFENSIVE` valem só para a conexão que os liga. PGlite tem papéis, mas é monousuário e roda como superusuário.
- **Adulteração só fica exposta se a cabeça da cadeia estiver fora do banco.** Uma cadeia de hashes feita por trigger no PGlite denunciou um UPDATE, mas, depois de recalculada inteira, passou na verificação. No Dolt, o histórico foi reescrito com `dolt_reset` e um novo commit. O SQLCipher detectou 1 byte alterado, mas abriu sem erro uma cópia antiga do arquivo inteiro.
- **Dois achados de contorno silencioso.** No immudb 1.12.3 pela porta PostgreSQL, `CHECK` é removido do DDL, `CREATE TRIGGER` vira no-op e `DECIMAL`/`NUMERIC` viram `FLOAT`. No Dolt 2.8.4, `REPLACE` trocou uma linha protegida por triggers de UPDATE e DELETE.
- **Peso medido:** biblioteca do SQLite já vem no Python; SQLite WASM 0,9 MB; PGlite 27 MB instalado; DuckDB 69 MB; immudb 44 MB; Dolt 127 MB; TigerBeetle 20 MB de binário, mas pré-aloca 1,06 GiB de arquivo e alocou 1451 MiB de RAM ao iniciar em modo `--development`.
- **Licenças:** SQLite é domínio público; libSQL, Turso e DuckDB são MIT; PGlite é Apache-2.0 ou PostgreSQL; Dolt e TigerBeetle são Apache-2.0; SQLCipher Community é BSD; **immudb é Business Source License** (vira Apache-2.0 quatro anos após cada versão); MySQL Community é GPLv2.

## 1. Versões testadas

| Banco | Versão testada | Última versão vista | Forma |
|---|---|---|---|
| SQLite | 3.53.1 (Python 3.13) e 3.55.0 (apsw e build WASM oficial) | 3.55.0 ([PyPI apsw](https://pypi.org/project/apsw/), [npm @sqlite.org/sqlite-wasm](https://www.npmjs.com/package/@sqlite.org/sqlite-wasm)) | embutido |
| SQLCipher | 4.12.0 community (pacote `sqlcipher3-wheels` 0.5.7, base SQLite 3.51.1) | tag v4.22.0 ([repo](https://github.com/sqlcipher/sqlcipher)) | embutido |
| libSQL | cliente Python `libsql` 0.1.11 (base SQLite 3.45.1) | npm `libsql` 0.5.29 | embutido ou servidor |
| Turso Database | não testado | 0.8.4 ([PyPI pyturso](https://pypi.org/project/pyturso/)) | embutido |
| PGlite | 0.6.3, que reporta PostgreSQL 19.0 | 0.6.3 ([npm](https://www.npmjs.com/package/@electric-sql/pglite)) | embutido (WASM) |
| DuckDB | 2.0.1 | 2.0.1 ([PyPI](https://pypi.org/project/duckdb/)) | embutido |
| immudb | 1.12.3, compilado do código (commit `9a2bc87`), acessado pela porta PostgreSQL | v1.12.3; há v2.0.0-RC1 | servidor ou biblioteca Go |
| Dolt | 2.8.4 | 2.8.4 ([releases](https://github.com/dolthub/dolt/releases)) | CLI ou servidor |
| TigerBeetle | 0.18.1 (binário e cliente Python) | 0.18.1 ([releases](https://github.com/tigerbeetle/tigerbeetle/releases)) | servidor |
| MySQL | 26.10.0 [nota anterior] | 26.10, 9.7 LTS, 8.4 LTS | servidor |

Versões de pacotes lidas nos registros npm e PyPI em 17/12/2026. O binário de release do immudb 1.12.3 não foi encontrado com o nome usado até a 1.10.0 (`immudb-v1.10.0-linux-amd64` existe; o da 1.12.3 deu 404), por isso compilei.

## 2. Comparação

| | SQLite | SQLCipher | libSQL | PGlite | DuckDB | immudb | Dolt | TigerBeetle | MySQL |
|---|---|---|---|---|---|---|---|---|---|
| Servidor? | não | não | não (tem servidor opcional) | não | não | sim; ou biblioteca Go | CLI ou servidor | sim | sim |
| Navegador (WASM) | sim [rodei 3.55.0 em Node] | não verifiquei | Turso diz que sim [lido] | sim [lido] | sim (pacote duckdb-wasm) [lido npm] | não encontrei | não encontrei | não encontrei | não |
| Soma zero no COMMIT | não | não | não | sim, constraint trigger [rodei] | não | não | não | por construção [rodei] | não [nota anterior] |
| FK adiada ao COMMIT | sim [rodei] | herda SQLite | herda SQLite | sim [lido] | não; só PK/UNIQUE adiados [lido] | não verifiquei | não verifiquei | não se aplica | não [nota anterior] |
| Bloquear UPDATE/DELETE | trigger; sem privilégio | igual | igual | privilégio + trigger [rodei] | não há trigger nem GRANT [rodei] | UPDATE/DELETE existem, mas guardam histórico [rodei] | trigger; `REPLACE` passa [rodei] | não há operação [lido] | privilégio + trigger [nota anterior] |
| Decimal exato | não [rodei] | não | não [rodei] | `numeric` [rodei] | `DECIMAL` até 38 dígitos [rodei] | não, vira FLOAT [rodei] | `DECIMAL(65,30)` [rodei] | inteiro u128 [rodei] | `DECIMAL(65,30)` [nota anterior] |
| Criptografia em repouso | só SEE, paga [busca] | AES-256 + HMAC por página [rodei] | sim [rodei] | não; texto em claro [rodei] | AES-256-GCM [lido] | não verifiquei | não verifiquei | não encontrei | InnoDB AES-256 [nota anterior] |
| Histórico verificável | não | não | não | não | não | sim, provas no cliente [lido] | sim, commits com hash [rodei] | log interno com hash [lido] | não |
| Licença | domínio público | BSD | MIT | Apache-2.0 ou PostgreSQL | MIT | BSL 1.1 | Apache-2.0 | Apache-2.0 | GPLv2 |

## 3. Peso local

| Banco | Instalação | Tamanho medido | Mais de uma instância |
|---|---|---|---|
| SQLite | já vem no Python (`sqlite3`); no navegador, `@sqlite.org/sqlite-wasm` | `sqlite3.wasm` de 909 KB; pacote npm de 2,4 MB [rodei] | um arquivo por cenário ou pessoa |
| SQLCipher | pacote com OpenSSL | 21 MB instalado (`sqlcipher3-wheels`) [rodei] | um arquivo e uma chave por instância |
| libSQL | pacote | 13 MB instalado (Python) [rodei] | um arquivo por instância |
| PGlite | `npm i @electric-sql/pglite`; roda em Node, Bun, Deno e navegador ([README](https://github.com/electric-sql/pglite)) [lido] | 27 MB instalado: `pglite.wasm` 9,5 MB e `pglite.data` 6,3 MB. O README diz "3mb gzipped". Iniciar levou 1,6 s; um `dataDir` novo ocupou 40,1 MB [rodei 0.6.3] | um `dataDir` (ou IndexedDB no navegador) por instância. "PGlite is single user/connection" ([README](https://github.com/electric-sql/pglite)) [lido] |
| DuckDB | `pip install duckdb` | `_duckdb.abi3.so` de 69 MB; bindings Node de 93 MB [rodei 2.0.1] | um arquivo por instância. Só um processo escreve; vários processos só leem em modo `READ_ONLY` ([docs 2.0](https://github.com/duckdb/duckdb-web/blob/main/docs/2.0/connect/concurrency.md)) [lido] |
| immudb | binário Go; também roda dentro de um programa Go ([README](https://github.com/codenotary/immudb)) [lido] | 44 MB compilado [rodei 1.12.3] | um diretório e portas por instância |
| Dolt | binário único | 127 MB; um repositório novo ocupou 88 KB [rodei 2.8.4] | um diretório por instância |
| TigerBeetle | binário único (Linux, macOS, Windows x86_64) ([installing.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/operating/installing.md)) [lido] | 20 MB. `format` criou arquivo de 1,06 GiB; `start` alocou 1451 MiB [rodei 0.18.1 `--development`] | um arquivo de dados, `cluster` e porta por instância. Produção pede ECC e NVMe ([hardware.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/operating/hardware.md)) [lido] |
| MySQL | servidor | não medido | um servidor ou schema por instância |

- Dolt envia métricas de uso por padrão: o CLI tentou falar com `eventsapi.dolthub.com` durante os testes. Desliga com `dolt config --global --add metrics.disabled true` [rodei 2.8.4].
- Turso Database ainda não chegou ao 1.0 e marca criptografia em repouso como experimental ([README](https://github.com/tursodatabase/turso)) [lido]. O README do libSQL diz que o desenvolvimento novo está no Turso e que o driver Python do libSQL é experimental ([README](https://github.com/tursodatabase/libsql)) [lido].

## 4. Garantias do ledger

Nos testes, `l(tx, ativo, v)` é a tabela de lançamentos e `tx` a de transações.

### Soma zero por transação e por ativo, e mínimo de dois lançamentos

- **SQLite, libSQL, SQLCipher.** `CHECK (SUM(v)=0)` dá `misuse of aggregate function SUM()`. `CREATE CONSTRAINT TRIGGER` é erro de sintaxe. `DEFERRABLE` em CHECK é aceito, mas o CHECK falhou já no INSERT dentro da transação: a palavra é ignorada [rodei 3.53.1 e 3.55.0; libSQL 3.45.1].
  - Só a FK adia: `REFERENCES tx(id) DEFERRABLE INITIALLY DEFERRED` aceitou filho antes do pai e recusou no COMMIT quando o pai não veio [rodei 3.53.1].
  - O `commit_hook` não serve para conferir saldo: uma consulta dentro dele deu `RecursionError` [rodei apsw 3.55.0].
  - O que resta é um ponto de passagem na aplicação, que confere a soma antes do COMMIT. Só vale se for o único caminho de escrita.
- **PGlite (PostgreSQL).** CHECK não é adiável: "NOT NULL and CHECK constraints are not deferrable" ([create_table.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/ref/create_table.sgml)) [lido]. Constraint triggers podem rodar "at the end of the containing transaction" ([create_trigger.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/ref/create_trigger.sgml)) [lido].
  - [rodei 0.6.3] Um constraint trigger adiado que confere contagem ≥ 2 e soma por ativo: aceitou débito e crédito em dois INSERTs separados; recusou no COMMIT soma 5 − 4; recusou 5 ETH contra −5 BTC; `SET CONSTRAINTS ... IMMEDIATE` antecipou a falha.
  - Furo: uma transação sem nenhum lançamento foi aceita, porque o trigger só dispara com INSERT.
  - Contornos que funcionaram como superusuário: `ALTER TABLE l DISABLE TRIGGER` e `SET session_replication_role = replica` [rodei 0.6.3].
  - Com várias conexões, um trigger desses tem os mesmos riscos de snapshot vistos no MySQL [nota anterior]. No PGlite isso não se aplica, porque há uma conexão só.
- **DuckDB.** `aggregate functions are not allowed in check constraints`. FK `DEFERRABLE` é erro de sintaxe. Na 2.0, só PRIMARY KEY e UNIQUE podem ser `DEFERRED` ([constraints.md 2.0](https://github.com/duckdb/duckdb-web/blob/main/docs/2.0/sql/constraints.md)) [lido; rodei 2.0.1].
- **Dolt.** CHECK com `SUM` falha e `DEFERRABLE` é erro de sintaxe [rodei 2.8.4]. Segue o modelo do MySQL.
- **immudb.** Pela porta PostgreSQL, `CHECK` some do DDL: o código tem a regra `Strip CHECK constraints` ([query_machine.go](https://github.com/codenotary/immudb/blob/v1.12.3/pkg/pgsql/server/query_machine.go)) [lido]. Uma tabela com `CHECK (v > 0)` aceitou `-1` [rodei 1.12.3]. O motor nativo tem CHECK no catálogo; não testei pelo cliente nativo [não verifiquei].
- **TigerBeetle.** Cada transferência tem uma conta de débito e uma de crédito com o mesmo valor, então a soma zero vem do formato. Contas de `ledger` diferentes são recusadas (`ACCOUNTS_MUST_HAVE_THE_SAME_LEDGER`). Transferências com `flags.linked` dão certo ou falham juntas: na cadeia com uma falha, a primeira também não foi gravada (`LINKED_EVENT_FAILED`). Há limite de saldo por conta (`DEBITS_MUST_NOT_EXCEED_CREDITS` deu `EXCEEDS_CREDITS`) [rodei 0.18.1]. Transferência com `amount=0` foi aceita [rodei 0.18.1].
- **MySQL.** Nada é avaliado no COMMIT; exige procedure única ou status no cabeçalho [nota anterior].

### Bloqueio de UPDATE e DELETE

| Banco | O que bloqueou | O que contornou |
|---|---|---|
| SQLite | Trigger `BEFORE UPDATE` e `BEFORE DELETE` com `RAISE(ABORT)`; também `ON CONFLICT DO UPDATE` [rodei 3.53.1] | `REPLACE` trocou a linha com `recursive_triggers` desligado (o padrão); ligado, foi recusado. `DROP TRIGGER` funciona em qualquer conexão. `PRAGMA ignore_check_constraints=ON` desliga CHECK. `PRAGMA foreign_keys` vem `0`: órfão aceito [rodei 3.53.1] |
| SQLite, por conexão | `set_authorizer` negou UPDATE, DELETE e DROP. `SQLITE_DBCONFIG_DEFENSIVE` impediu apagar trigger por `sqlite_schema` [rodei apsw 3.55.0] | Os dois valem só na conexão que os ligou. Com `DEFENSIVE`, `DROP TRIGGER` continuou permitido; sem ele, `writable_schema` apagou o trigger [rodei] |
| PGlite | Papel `app` com só SELECT e INSERT: UPDATE deu `permission denied` e `DROP TRIGGER` deu `must be owner`. Trigger barrou o superusuário em UPDATE e `TRUNCATE` [rodei 0.6.3] | Quem está em `SET ROLE app` voltou ao superusuário com `RESET ROLE`. Como PGlite é monousuário, o papel só protege contra erro do próprio código [rodei] |
| DuckDB | Nada: `CREATE TRIGGER`, `CREATE ROLE` e `GRANT` são erro de sintaxe [rodei 2.0.1] | Qualquer conexão de escrita faz UPDATE e DELETE |
| Dolt | Triggers com `SIGNAL` barraram UPDATE, DELETE e `ON DUPLICATE KEY UPDATE` [rodei 2.8.4] | `REPLACE` trocou a linha. `DROP TRIGGER` seguido de UPDATE e `dolt_commit` funcionou. `SET FOREIGN_KEY_CHECKS=0` aceitou órfão [rodei 2.8.4] |
| immudb | — | UPDATE e DELETE são aceitos e as versões antigas ficam consultáveis com `BEFORE TX n` [rodei 1.12.3]. `CREATE TRIGGER` pela porta PostgreSQL retorna sucesso e não cria nada (lista `pgUnsupportedDDL` em [stmts_handler.go](https://github.com/codenotary/immudb/blob/v1.12.3/pkg/pgsql/server/stmts_handler.go)) [lido; rodei] |
| TigerBeetle | Não há operação de UPDATE nem DELETE no cliente: só `create_*`, `lookup_*`, `query_*` e `get_*` [rodei 0.18.1]. "Transfers cannot be modified" e "cannot be deleted" ([transfer.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/reference/transfer.md)) [lido] | Quem acessa o arquivo de dados. "TigerBeetle does not support authentication" e processos não confiáveis não devem acessar o arquivo ([system-architecture.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/coding/system-architecture.md)) [lido] |
| MySQL | Privilégio e triggers, inclusive `REPLACE` com os dois triggers | `TRUNCATE`, `DROP`, `ALTER` e root [nota anterior] |

## 5. Precisão

Quanto cabe em inteiro de unidades mínimas:

| Tipo | 8 casas | 18 casas | 24 casas |
|---|---|---|---|
| int64 (SQLite `INTEGER`) | ~92,2 bilhões de unidades | ~9,22 unidades | menos de 1 unidade |
| u128 (TigerBeetle, DuckDB `UHUGEINT`) | — | ~340 quintilhões de unidades | ~340 trilhões de unidades [rodei] |

- **SQLite não tem DECIMAL.** Um tipo declarado `DECIMAL(p,s)` recebe afinidade NUMERIC e o `(p,s)` é ignorado ([datatype3](https://www.sqlite.org/datatype3.html)) [busca]. [rodei 3.53.1] `'1.123456789012345678901234'` virou REAL `1.1234567890123457`; `0.1+0.2` deu `0.30000000000000004`; `9223372036854775807+1` virou REAL sem erro.
  - Tabela `STRICT` recusa texto e REAL numa coluna INTEGER e recusa o tipo `DECIMAL` (`unknown datatype`) [rodei 3.53.1].
  - **Extensão `decimal`** ([decimal.c](https://github.com/sqlite/sqlite/blob/master/ext/misc/decimal.c)) [lido]: vem embutida no CLI `sqlite3` (`shell.c.in`), mas não no Python, no apsw nem no build WASM oficial [rodei]. Compilada como extensão: `decimal_add` com 24 casas foi exato e `decimal_sum` de 0,1 + 0,2 − 0,3 deu `0.0` (o `SUM` nativo deu `2.8e-17`). Mas `decimal('abc')` devolveu `'0'` sem erro, e uma conexão sem a extensão falhou ao inserir numa tabela cujo CHECK usa `decimal_cmp` [rodei 3.53.1].
- **libSQL** se comportou igual ao SQLite (REAL, sem `decimal_add`) [rodei 3.45.1].
- **PGlite**: `numeric` é exato; `numeric(38,24)` arredondou a 25ª casa e deu `numeric field overflow` com 15 dígitos inteiros [rodei 0.6.3]. Limite: "up to 131072 digits before the decimal point; up to 16383 digits after" ([datatype.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/datatype.sgml)) [lido].
- **DuckDB**: largura máxima 38 (`DECIMAL(39,24)` dá erro). `SUM` de `DECIMAL(38,24)` foi exato. A 25ª casa foi arredondada sem erro [rodei 2.0.1].
- **Dolt**: `DECIMAL(65,30)` guardou 24 casas. Com 31 casas, arredondou sem aviso em `SHOW WARNINGS` [rodei 2.8.4]. O MySQL arredonda com uma *note* [nota anterior].
- **immudb**: o motor só tem `INTEGER`, `BOOLEAN`, `VARCHAR`, `UUID`, `BLOB`, `TIMESTAMP`, `FLOAT` e `JSON` ([sql_grammar.y](https://github.com/codenotary/immudb/blob/v1.12.3/embedded/sql/sql_grammar.y)) [lido]. Pela porta PostgreSQL, `numeric` e `decimal(...)` são reescritos para `FLOAT` [lido]; 24 casas voltaram como `1.1234567890123457` [rodei 1.12.3].
- **TigerBeetle**: valores são inteiros u128 com escala definida pela aplicação; a escala "cannot be easily changed" ([data-modeling.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/coding/data-modeling.md)) [lido]. 1000 unidades com 24 casas mais 1 unidade mínima foram gravadas exatas [rodei 0.18.1].

## 6. Segurança

### Criptografia em repouso

- **SQLite**: a criptografia oficial é a SEE, licença de código de US$ 2.000 ([SEE](https://sqlite.org/com/see.html)) [busca].
- **SQLCipher**: o texto gravado não aparece no arquivo, o SQLite comum diz `file is not a database` e a chave errada também. Alterar 1 byte deu `database disk image is malformed` e `cipher_integrity_check` apontou `HMAC verification failed for page 2` [rodei 4.12.0]. **Trocar o arquivo inteiro por uma cópia antiga passou sem erro e sem alerta do integrity check** [rodei 4.12.0]. Versões maiores diferentes não abrem o mesmo arquivo por padrão ([README](https://github.com/sqlcipher/sqlcipher)) [lido].
- **libSQL**: `connect(..., encryption_key=...)` gerou arquivo sem o texto em claro; sem chave ou com chave errada, `file is not a database` [rodei 0.1.11].
- **PGlite**: o texto apareceu em claro em `base/5/...` do `dataDir` [rodei 0.6.3]. Não encontrei opção de criptografia [não verifiquei na documentação].
- **DuckDB**: AES-256-GCM cobrindo arquivo, WAL e temporários ([attach.md 2.0](https://github.com/duckdb/duckdb-web/blob/main/docs/2.0/sql/statements/attach.md)) [lido]. Para gravar, o DuckDB 2.0.1 exige a extensão `httpfs` (OpenSSL); sem ela, o erro sugere `force_mbedtls_unsafe`, que grava "NOT securely encrypted" [rodei]. Não consegui baixar a `httpfs` aqui, então **não testei a gravação cifrada**.
- **TigerBeetle**: não encontrei criptografia em repouso nos docs [não verifiquei].
- **immudb, Dolt**: não verifiquei.

### Detecção de adulteração

- **Cadeia de hashes feita pelo banco** (PGlite com `pgcrypto`): trigger que grava `prev` e `h = sha256(prev || dados)`. Um UPDATE sem recalcular foi denunciado (1 linha quebrada). Depois de recalcular a cadeia inteira como superusuário, a verificação passou e só a cabeça mudou [rodei 0.6.3]. **A cadeia só expõe adulteração se a cabeça estiver guardada fora do banco** (assinada, publicada ou com outra pessoa). Isso vale para qualquer banco da tabela.
- SQLite, libSQL e o build WASM não têm função de hash no núcleo (`sha3` não existe no Python nem no WASM) [rodei]. A cadeia precisaria ser calculada pela aplicação ou por extensão.
- **immudb**: "the integrity of the history will be protected by the clients, without the need to trust the database" ([README](https://github.com/codenotary/immudb)) [lido]. A verificação depende do cliente guardar o estado e pedir provas; não testei as provas [não verifiquei]. O changelog da 1.11.1 diz que a auditoria padrão só confere a cadeia, e que reler e conferir cada valor é opcional (`--audit-verify-values`) ([CHANGELOG](https://github.com/codenotary/immudb/blob/v1.12.3/CHANGELOG.md)) [lido].
- **Dolt**: `dolt_diff_l` mostrou o valor antigo e o novo de uma linha adulterada e o commit que mudou. Mas `dolt_reset('--soft','HEAD~1')` seguido de novo commit apagou do log o commit "adulterado" [rodei 2.8.4]. Como no Git, só quem guardou o hash antigo percebe.
- **TigerBeetle**: o log interno é "immutable, hash-chained, append-only" ([ARCHITECTURE.md](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/ARCHITECTURE.md)) [lido]. Serve para detectar corrupção de disco e para as réplicas concordarem; não encontrei API para provar o histórico a terceiros [não verifiquei].

### Sem usuários e permissões

- Em banco embutido, a pessoa dona da máquina é a administradora. Trigger, CHECK, authorizer e papéis protegem contra erro do código, não contra quem tem o arquivo.
- PGlite e immudb rodam com superusuário: PGlite como `postgres` com `usesuper = true` [rodei 0.6.3]; immudb com o usuário padrão `immudb` / `immudb` e porta PostgreSQL sem TLS, que o próprio log avisa [rodei 1.12.3].
- TigerBeetle não tem autenticação [lido]; qualquer processo que alcance a porta grava.

## 7. Testes no GitHub Actions

- O `ubuntu-latest` (26.04) traz Python 3.14.4, `sqlite3` 3.46.1, PostgreSQL 18.7 (serviço desligado) e MySQL 8.4.13 ([imagem](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2604-Readme.md)) [lido]. Note que o CLI do runner é mais antigo que o SQLite do Python.
- SQLite, SQLCipher, libSQL e DuckDB: `pip install` e pytest. PGlite: `npm i` e um teste em Node. Dolt, immudb e TigerBeetle: baixar o binário do release no job (TigerBeetle precisa de cerca de 1,1 GiB de disco e 1,5 GiB de RAM por instância, medido acima).
- **Afirmar que o erro esperado aconteceu.** [rodei pytest 9.2.0 com SQLite 3.53.1] `with pytest.raises(sqlite3.IntegrityError, match="append-only"):` passou quando o trigger barrou o UPDATE, e **falhou** (`DID NOT RAISE`) quando a tabela não tinha trigger. É isso que faz o teste de ataque quebrar a CI se a proteção sumir.
- Cuidados por banco:
  - **TigerBeetle não lança exceção**: o erro volta como status (`EXCEEDS_CREDITS`, `LINKED_EVENT_FAILED`). O teste precisa conferir o status de cada item [rodei 0.18.1].
  - **immudb pela porta PostgreSQL responde sucesso a DDL que ignora** (CHECK, TRIGGER). Um teste que só confere "não deu erro no DDL" passa sem proteger nada [rodei 1.12.3].
  - **Erros que viram aviso**: arredondamento de casas em DuckDB, Dolt e PGlite não dá erro; o teste precisa comparar o valor gravado [rodei].
  - PGlite: os códigos SQLSTATE chegam no erro (`P0001`, `42501`, `22003`) [rodei 0.6.3].
  - MySQL: `mysql --force` termina com 0 mesmo com erro [nota anterior].

## 8. Maturidade e licença

| Banco | Licença (lida no repositório) | Atividade vista | Open core depois |
|---|---|---|---|
| SQLite | domínio público ([LICENSE.md](https://github.com/sqlite/sqlite/blob/master/LICENSE.md)) | pacotes da 3.55.0 publicados em dez./2026 (apsw, sqlite-wasm) | sem restrição |
| SQLCipher | BSD, Community Edition ([README](https://github.com/sqlcipher/sqlcipher)); contribuições exigem acordo com a Zetetic | tag v4.22.0 | BSD permite; existem edições comerciais da Zetetic [não verifiquei os termos] |
| libSQL | MIT | npm `libsql` 0.5.29 em set./2026; PyPI `libsql` 0.1.11 em set./2025 | permite |
| Turso | MIT; beta, antes do 1.0 | 0.8.4 | permite |
| PGlite | Apache-2.0 ou PostgreSQL ([README](https://github.com/electric-sql/pglite)) | 0.6.3 em dez./2026; ainda 0.x | permite |
| DuckDB | MIT (DuckDB Foundation) | 2.0.1 em nov./2026 | permite |
| immudb | **BSL 1.1**: uso em produção permitido, menos oferecer a terceiros, hospedado ou embutido, algo pago que concorra com as versões pagas da Codenotary; cada versão vira Apache-2.0 após quatro anos ([LICENSE](https://github.com/codenotary/immudb/blob/master/LICENSE)) | último commit da tag em 6/12/2026 | um open core pago que embuta o immudb pode cair na restrição; a leitura jurídica fica para a issue #14 |
| Dolt | Apache-2.0 | 2.8.4 em dez./2026 | permite |
| TigerBeetle | Apache-2.0 | 0.18.1 em dez./2026; ainda 0.x | permite |
| MySQL | GPLv2 (Community) [não verifiquei aqui] | 26.10 [nota anterior] | GPL no servidor; não verifiquei o efeito para o Sledger |

- **Adoção:** não consegui medir. A API do GitHub (estrelas) e as estatísticas de download do npm estavam bloqueadas aqui. O único número disponível é o do `v2/docs/prior-art.md` (TigerBeetle com 17,6 mil estrelas).

## 9. O que não verifiquei

- Páginas de sqlite.org, postgresql.org, duckdb.org, pglite.dev e dos docs de TigerBeetle, Dolt, immudb e Zetetic: bloqueadas. Usei a fonte da documentação no GitHub quando existia; o resto está marcado [busca] ou [não verifiquei].
- Gravação cifrada do DuckDB, criptografia do Turso, provas criptográficas do immudb pelo cliente nativo, CHECK do immudb fora da porta PostgreSQL.
- SQLCipher, Dolt, immudb e TigerBeetle no navegador.
- Desempenho: nenhum benchmark foi feito.
- Comportamento em Windows e macOS: todos os testes rodaram em Linux x86_64.

## O que isso abre para o Sledger

- A soma zero precisa ser garantida pelo próprio banco (hoje só o PostgreSQL faz isso no COMMIT, e o TigerBeetle pelo formato), ou basta um ponto de passagem no código do motor, testado por ataque?
- "Cada pessoa roda o seu" inclui rodar no navegador, ou só no computador? Isso muda quais bancos entram.
- Como representar 18 e 24 casas: decimal do banco, inteiro em unidades mínimas (u128 ou texto) ou texto com extensão?
- Onde fica a cabeça da cadeia de hashes, para que recalcular a cadeia inteira não passe despercebido?
- Se a pessoa é dona do arquivo, o que o motor promete proteger: erro do código, outro programa na máquina ou a própria pessoa diante de terceiros?
- A criptografia em repouso é obrigatória no motor ou fica para o disco da pessoa? Se obrigatória, como guardar e trocar a chave?
- Uma licença como a BSL do immudb é aceitável para um open core depois?
- Vale aceitar um banco ainda 0.x ou beta (PGlite, TigerBeetle, Turso) na base da v2?
- O curso continua em MySQL e a v2 usa outro banco, ou o motor deve rodar nos dois?
