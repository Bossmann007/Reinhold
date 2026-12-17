# Como testar um repositório MySQL só com SQL, localmente e no GitHub Actions

Pesquisa de 2026-12-15, em fontes primárias. Traz fatos e trade-offs; não escolhe ferramenta.
Os itens marcados **[obs. 26.10.0]** foram observados em um servidor descartável local, com cliente e servidor 26.10.0. Não foram repetidos em outras versões.

## Resumo

- **Há quatro caminhos viáveis.** Script SQL com o cliente `mysql` é o que exige menos instalação. pytest com driver dá asserção de erro e relatório por teste, mas adiciona Python. `mysqltest` tem asserção de erro nativa, mas foi feito para testar o próprio MySQL. MyTAP está sem commits desde 2021 e precisou de ajustes na 26.10.
- **`mysql --force` não serve como teste sozinho.** Ele termina com código 0 mesmo com erros, então a CI não percebe se um erro esperado deixou de ocorrer. É preciso conferir o erro: com handler e `SIGNAL`, com `--error` do `mysqltest` ou com `pytest.raises`.
- **No Actions, o service container permite escolher a versão** (8.4, 9.7 ou 26.10). O MySQL pré-instalado é fixo por imagem: 8.4 no `ubuntu-latest` (26.04) e 8.0 no `ubuntu-24.04`.
- **"MySQL 8" hoje é ambíguo.** A 8.0 saiu do suporte estendido em abril de 2026. As LTS com suporte são 8.4 e 9.7; a Innovation atual é 26.10, numerada por ano e mês. No Docker, `mysql:8` aponta para a 8.4.

## 1. Formas de escrever os testes

| Opção | O que instalar | Última versão | Último commit | Versões de MySQL declaradas |
|---|---|---|---|---|
| Scripts SQL + cliente `mysql` | só o cliente | acompanha o servidor: 26.10.0.1, 9.7.4.1 e 8.4.13.1 ([download](https://dev.mysql.com/downloads/mysql/)) | acompanha o servidor | a própria versão |
| MyTAP | SQL carregado no servidor (schema `tap`); `my_prove` (Perl) opcional | v1.0, 2018-07-21 ([releases](https://github.com/hepabolu/mytap/releases)) | 2021-10-06 ([commits](https://github.com/hepabolu/mytap/commits/master)) | 5.5 a 8.0 ([README][mytap]) |
| pytest | Python ≥ 3.10 ([pyproject](https://github.com/pytest-dev/pytest/blob/main/pyproject.toml)) e um driver | 9.2.0, 2026-10-27 ([releases](https://github.com/pytest-dev/pytest/releases)) | 2026-12-15 | depende do driver |
| Driver PyMySQL | pacote Python puro | 1.2.4, 2026-11-09 ([releases](https://github.com/PyMySQL/PyMySQL/releases)) | 2026-11-09 | "LTS versions" ([README](https://github.com/PyMySQL/PyMySQL)); a CI testa 5.7, 8.0, 8.4 e 9 ([workflow](https://github.com/PyMySQL/PyMySQL/blob/main/.github/workflows/test.yaml)) |
| Driver MySQL Connector/Python | pacote Python ≥ 3.10 | 26.10.0, 2026-10-22 ([PyPI](https://pypi.org/project/mysql-connector-python/)) | 2026-09-23 ([repo](https://github.com/mysql/mysql-connector-python)) | não conferido |
| Testcontainers (Python) | Python ≥ 3.10, Docker e driver | 4.15.0, 2026-07-24 ([releases](https://github.com/testcontainers/testcontainers-python/releases)) | 2026-12-10 | qualquer tag da imagem; o padrão é `mysql:latest` ([código][tc-mysql]) |
| `mysqltest` / MTR | binário `mysqltest`; o MTR exige também Perl e a árvore `mysql-test` ([requisitos][mtr]) | acompanha o servidor | 2026-11-24 ([repo](https://github.com/mysql/mysql-server)) | a própria versão |

### Scripts SQL puros

- A favor: nenhuma dependência nova, e os testes usam a mesma linguagem do projeto.
- Contra: não há relatório por teste. A falha precisa virar erro SQL (por exemplo, `SIGNAL`) para mudar o código de saída.
- Consultas de evidência que retornam linhas quando há problema não falham sozinhas: um `SELECT` com resultado termina com 0. Algo precisa avaliar esse resultado.
- **Armadilha de versão:** desde a 9.4.0 o cliente desativa `source` e a maioria dos comandos locais, salvo com `--commands` ([notas 9.4.0](https://dev.mysql.com/doc/relnotes/mysql/9.7/en/news-9-4-0.html)). Na 8.4 a opção existe desde a 8.4.6 e vem ligada ([manual 8.4](https://dev.mysql.com/doc/refman/8.4/en/mysql-command-options.html)). Na 26.10 o padrão é `FALSE` ([manual 26.10](https://dev.mysql.com/doc/refman/26.10/en/mysql-command-options.html)). `delimiter` continua ativo, e redirecionar com `mysql < arquivo.sql` evita o problema.

### MyTAP

- Oferece asserções de estrutura (tabela, coluna, constraint, índice, trigger, rotina) e saída TAP ([README][mytap]).
- A CI do projeto ainda está descrita para Travis, com MySQL 5.5 a 8.0 ([.travis.yml](https://github.com/hepabolu/mytap/blob/master/.travis.yml)). A issue para migrar ao GitHub Actions está aberta desde 2023 ([#57](https://github.com/hepabolu/mytap/issues/57)).
- Não encontrei `throws_ok` nem `lives_ok` no código: não há asserção pronta para "este comando deve falhar".
- `not ok` não muda o código de saída do cliente **[obs. 26.10.0]**. A CI precisa de um leitor de TAP ou de um `grep`.
- Para funcionar **[obs. 26.10.0]**:
  - O `install.sh` usa `--execute 'source ...'` ([código](https://github.com/hepabolu/mytap/blob/master/install.sh)), que falha com o padrão novo do cliente. Foi preciso passar `--commands`.
  - Foi preciso passar `--skip-comments`; sem isso, cinco arquivos falharam em linhas `DELIMITER` logo após comentários.
  - Foi preciso instalar `component_classic_hashing`, porque `SHA1()` e `MD5()` saíram do núcleo na 9.6.0 ([notas 9.6.0](https://dev.mysql.com/doc/relnotes/mysql/9.7/en/news-9-6-0.html)).
  - Com os três ajustes, a suíte do próprio MyTAP ainda teve 41 `not ok` (coluna 9, rotinas 25, tabela 6, utilitários 1). A causa não foi investigada.

### pytest com driver, com ou sem Testcontainers

- A favor: relatório por teste, isolamento com fixture e `rollback`, e acesso direto ao número do erro.
- Contra: introduz Python e dependências em um repositório que hoje só tem SQL nos testes.
- Testcontainers sobe o próprio MySQL e carrega `.sql` pelo parâmetro `seed`, via `/docker-entrypoint-initdb.d/` ([código][tc-mysql]). Exige Docker também na máquina local. Sem Docker, resta pytest contra um servidor local.

### `mysqltest` e MTR

- É o framework do próprio MySQL: compara a saída com um arquivo `.result` e tem o comando `--error` ([manual no código-fonte][mtr]).
- O MTR sobe servidores próprios. Também aceita um servidor já ativo com `--extern`, desde que exista o banco `test` ([manual][mtr]).
- `mysqltest` funcionou sozinho, sem o MTR, contra um servidor já iniciado **[obs. 26.10.0]**.
- Pode vir em pacote separado: `mysql-community-test` nos RPMs da Oracle ([manual](https://dev.mysql.com/doc/refman/8.4/en/linux-installation-rpm.html)) e `mysql-testsuite-8.0` no Ubuntu 24.04 ([pacote](https://packages.ubuntu.com/noble/mysql-testsuite-8.0)).
- Contra: a linguagem é própria, o arquivo `.result` é sensível a qualquer mudança de saída, e a documentação mira quem desenvolve o servidor.

## 2. MySQL no GitHub Actions

### Versões disponíveis hoje

| Origem | Versões |
|---|---|
| Imagem oficial no Docker | 26.10.0.1 (`latest`, `innovation`, `26`), 9.7.4.1 (`lts`, `9`), 8.4.13.1 (`8.4`, `8`) ([tags](https://github.com/docker-library/official-images/blob/master/library/mysql)) |
| Runner `ubuntu-26.04` = `ubuntu-latest` | 8.4.13 ([imagem][u26]) |
| Runner `ubuntu-24.04` | 8.0.46 ([imagem](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2404-Readme.md)) |
| Runner `ubuntu-22.04` | 8.0.46 ([imagem](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2204-Readme.md)); será retirado em 2027-04-17 ([aviso](https://github.com/actions/runner-images/issues/14254)) |
| Runners Windows 2022 e 2025 | 8.4.13 ([imagem](https://github.com/actions/runner-images/blob/main/images/windows/Windows2025-VS2026-Readme.md)) |
| Runners macOS 15 e 26 | nenhum MySQL listado ([imagem](https://github.com/actions/runner-images/blob/main/images/macos/macos-26-arm64-Readme.md)) |

- A imagem Docker da 8.0 foi removida da manutenção em 2026-04-22 por fim de vida ([commit](https://github.com/docker-library/mysql/commit/b6c1f399)). A tag `8.0` ainda existe, com última atualização em 2026-05-05 ([Docker Hub](https://hub.docker.com/v2/repositories/library/mysql/tags/8.0)).
- `ubuntu-latest` passou do 24.04 para o 26.04 entre outubro e novembro de 2026 ([aviso](https://github.com/actions/runner-images/issues/14748)). Quem usa o MySQL pré-instalado mudou de 8.0 para 8.4 sem alterar o workflow.

### Comparação

| | Service container | Pré-instalado |
|---|---|---|
| Escolha da versão | tag da imagem; permite matriz | fixa pela imagem do runner |
| Início | automático, antes dos passos | `sudo systemctl start mysql.service`; vem desativado ([imagem][u26]) |
| Acesso | `127.0.0.1` e porta mapeada ([docs][svc]) | local; usuário e senha `root` / `root` ([imagem][u26]) |
| Sistema | só runner Linux/Ubuntu ([docs][svc]) | Ubuntu e Windows |
| Custo | baixar a imagem | nenhum download |

### Health check

- O GitHub repassa `options` ao `docker create` ([sintaxe][wf]). O exemplo oficial, com PostgreSQL, usa `--health-cmd`, `--health-interval`, `--health-timeout` e `--health-retries` ([tutorial](https://docs.github.com/en/actions/tutorials/use-containerized-services/create-postgresql-service-containers)).
- O runner espera enquanto o estado é `starting` e falha o job se não chegar a `healthy`. **Sem health check, considera o serviço pronto na hora** ([código do runner](https://github.com/actions/runner/blob/main/src/Runner.Worker/ContainerOperationProvider.cs)).
- Os Dockerfiles 8.4, 9.7 e Innovation da imagem oficial não definem `HEALTHCHECK` ([exemplo 8.4](https://github.com/docker-library/mysql/blob/master/8.4/Dockerfile.oracle)); é preciso configurá-lo no workflow.
- Na inicialização, a imagem sobe um servidor temporário com `--skip-networking`, acessível só por socket ([entrypoint](https://github.com/docker-library/mysql/blob/master/docker-entrypoint.sh)). Por isso o teste deve usar TCP (`-h 127.0.0.1`); por socket, pode passar cedo demais.
- `mysqladmin ping` retorna 0 até com `Access denied` ([manual](https://dev.mysql.com/doc/refman/8.4/en/mysqladmin.html)). Ele prova que o servidor responde, não que a senha funciona. Um `SELECT 1` autenticado prova os dois.

### Carregar os arquivos `.sql`

- A imagem executa `.sql`, `.sh` e `.sql.gz` (entre outros) de `/docker-entrypoint-initdb.d`, em ordem alfabética, só na primeira inicialização ([docs da imagem](https://hub.docker.com/_/mysql)).
- No Actions isso não alcança os arquivos do repositório de forma direta: os serviços sobem na etapa "Initialize containers", anterior aos passos do job ([código](https://github.com/actions/runner/blob/main/src/Runner.Worker/JobExtension.cs)), e o `checkout` é um desses passos.
- O caminho simples é um passo depois do `checkout`: `mysql -h 127.0.0.1 -u root -p... < arquivo.sql`. As imagens Ubuntu instalam `mysql-client` ([script](https://github.com/actions/runner-images/blob/main/images/ubuntu/scripts/build/install-mysql.sh)).
- O shell padrão roda com `bash -e` ([sintaxe][wf]): um `mysql` sem `--force` que falhe derruba o passo.

## 3. Verificar que um comando falha com o erro esperado

### Código de saída do cliente `mysql`

O manual diz apenas que `--force` continua após um erro ([modo batch](https://dev.mysql.com/doc/refman/8.4/en/batch-mode.html)). Comportamento **[obs. 26.10.0]**:

| Execução | Após o erro | Código |
|---|---|---|
| `mysql < f.sql` | para no primeiro erro | 1 |
| `mysql --force < f.sql` | continua | **0**, mesmo se o último comando falhar |
| `mysql --force --commands -e "source f.sql"` | para no primeiro erro | 1 |

Os scripts atuais do repositório, no mesmo servidor **[obs. 26.10.0]**:

- `parte2/08-testes-melhorias.sql` com `--force`: 9 erros (dois 1062 e sete 3819) e código 0. Sem `--force`: para no primeiro erro, com código 1.
- Os demais scripts executáveis das três partes terminaram com código 0.
- Para aproveitar esse estilo na CI sem editar o arquivo, dá para capturar `stderr` e comparar a lista de erros com a esperada.

### Dentro do SQL

- `DECLARE ... HANDLER` aceita número do erro, `SQLSTATE` ou `SQLEXCEPTION`, e só existe em programas armazenados ([manual](https://dev.mysql.com/doc/refman/8.4/en/declare-handler.html)).
- `GET DIAGNOSTICS` lê `MYSQL_ERRNO`, `RETURNED_SQLSTATE` e `MESSAGE_TEXT`. O MySQL também o permite fora de handler ([manual][diag]), mas no cliente isso exige `--force` para passar do erro.
- Com mais de uma condição, o manual orienta ler `NUMBER` primeiro e usar esse índice, em vez de assumir a condição 1 ([manual][diag]).
- `SIGNAL SQLSTATE '45000'` gera erro definido pelo usuário ([manual](https://dev.mysql.com/doc/refman/8.4/en/signal.html)). Sem handler, ele chega ao cliente e muda o código de saída.

Padrão testado **[obs. 26.10.0]**: passou com o erro certo; saiu com código 1 com erro diferente e também sem erro.

```sql
DECLARE CONTINUE HANDLER FOR SQLEXCEPTION
  GET DIAGNOSTICS CONDITION 1 cod = MYSQL_ERRNO;
-- executa o comando recebido com PREPARE / EXECUTE
IF cod <> esperado THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'erro diferente do esperado';
END IF;
```

### O que cada opção oferece

| Opção | Asserção de erro | Falha se o comando passar? |
|---|---|---|
| `mysql --force` | nenhuma; só leitura humana | não |
| Procedure com handler e `SIGNAL` | número, `SQLSTATE` ou mensagem | sim, se comparar com 0 |
| MyTAP | sem função pronta encontrada | é preciso escrever o handler |
| pytest + PyMySQL | `pytest.raises` e `e.value.args[0]` | sim |
| `mysqltest` | `--error 3819`, `--error ER_...` ou `--error S23000` | sim |

- No `mysqltest`, número puro é código de erro; `SQLSTATE` leva o prefixo `S` ([manual][mtr]). `--error 23000` falhou; `--error S23000` passou **[obs. 26.10.0]**.
- No PyMySQL, 1062 vira `IntegrityError`, mas 3819 (violação de `CHECK`) não está no mapa e vira `OperationalError` ([código](https://github.com/PyMySQL/PyMySQL/blob/main/pymysql/err.py); confirmado em teste). Comparar o número é mais seguro que a classe.
- `SQLSTATE` é menos específico: 3819 retorna `HY000`, o estado genérico.

## 4. Versões de MySQL com suporte em 2026-12-15

| Linha | Tipo | GA | Fim do Premier | Fim do Extended |
|---|---|---|---|---|
| 8.0 | anterior ao modelo LTS | abr/2018 | abr/2025 | **abr/2026 (encerrado)** |
| 8.4 | LTS | abr/2024 | abr/2029 | abr/2032 |
| 9.7 | LTS | abr/2026 | abr/2031 | abr/2034 |
| 26.10 | Innovation | 2026-10-20 | até a próxima Innovation | não se aplica |

Datas de 8.0, 8.4 e 9.7: [Oracle Lifetime Support Policy](https://www.oracle.com/us/support/library/lifetime-support-technology-069183.pdf), vigente desde 2026-12-04. Tipo e regra da Innovation: [manual][rel]. GA da 26.10: [notas][rn2610].

- **Numeração:** a 9.7 foi a última linha sequencial. A 26.7 (julho de 2026) abriu o formato por calendário, `AA.M.P.U` a partir da 26.10 ([manual][rel]). "26.10.0" é, portanto, outubro de 2026.
- `VERSION()` continua com três partes ([notas][rn2610]).
- O número não indica se a versão é LTS ou Innovation ([manual][rel]).
- A 27.1.0 aparece como "Early Access Release" em 2026-12-11 ([índice](https://dev.mysql.com/doc/relnotes/mysql/26.10/en/)). Quando a próxima Innovation sair, a 26.10 perde o suporte.
- A 8.0 está em Sustaining Support desde abril de 2026 ([aviso](https://www.mysql.com/support/eol-notice.html)). O pacote 8.0.46 do `ubuntu-24.04` vem do Ubuntu, não da Oracle.
- Atualização direta só para a LTS seguinte: 8.4 para 9.7, e só a 9.7 entra na linha 26.x ([manual][rel]).

**Trade-off para o "MySQL 8" do repositório:** testar na 8.4 cobre a leitura literal com suporte; a 9.7 é a LTS com prazo mais longo; a 26.10 coincide com o cliente local, mas muda a cada poucos meses. Uma matriz cobre mais de uma, com mais tempo de CI.

## O que não foi verificado

- Nada foi executado no GitHub Actions nem em Docker. Nada foi executado em 8.0, 8.4 ou 9.7: os códigos de saída e os ajustes do MyTAP valem só para a 26.10.0.
- Os códigos de saída do cliente não aparecem nas páginas do manual lidas; vêm de teste.
- A data de GA da 27.1 e da próxima LTS. O blog da Oracle sobre o calendário recusou acesso (403), então o fim exato do suporte da 26.10 fica em aberto.
- Se `mysqltest` está presente nos runners ou na imagem Docker, e se o Ubuntu 26.04 tem pacote equivalente ao `mysql-testsuite-8.0`.
- O estado de manutenção do `my_prove` e as versões de servidor suportadas pelo Connector/Python.
- Por quanto tempo o Ubuntu corrige o pacote 8.0 do 24.04.
- Tempo de execução de cada opção na CI.

[mytap]: https://github.com/hepabolu/mytap
[tc-mysql]: https://github.com/testcontainers/testcontainers-python/blob/main/src/testcontainers/community/mysql/__init__.py
[mtr]: https://github.com/mysql/mysql-server/blob/trunk/mysql-test/mysql-test-run.dox
[rn2610]: https://dev.mysql.com/doc/relnotes/mysql/26.10/en/news-26-10-0.html
[diag]: https://dev.mysql.com/doc/refman/8.4/en/get-diagnostics.html
[rel]: https://dev.mysql.com/doc/refman/26.10/en/mysql-releases.html
[u26]: https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2604-Readme.md
[svc]: https://docs.github.com/en/actions/tutorials/use-containerized-services/use-docker-service-containers
[wf]: https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax
