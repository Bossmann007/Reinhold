# Papéis e trilha de auditoria: dono e motor no PostgreSQL, a cadeia como trilha

Cada pessoa roda o seu Reinhold (ADR 0003), e uma pessoa só opera o banco. Por isso a v2 não tem autenticação, contas de acesso nem permissões por pessoa. Os papéis do banco servem para conter bug do próprio código, que é a primeira ameaça do ADR 0009, e não para separar pessoas.

**Papéis no PostgreSQL:**
- **`reinhold_dono`:** é dono das tabelas, dos triggers, das funções e do esquema.
  - Não é superusuário.
  - Só o comando que cria e migra o banco usa as credenciais dele.
- **`reinhold_motor`:** é o papel com que o motor se conecta no dia a dia.
  - Não é membro de `reinhold_dono` e não recebe as credenciais dele.
  - Pode ler tudo e inserir contas, lançamentos, transações e registros do cenário. A conta nasce com saldo zero (ADR 0016).
  - Tem UPDATE só nas colunas que encerram um saque (a transação do encerramento e o valor enviado, ADR 0017). Os triggers do ADR 0017 continuam garantindo que isso acontece uma vez só.
  - Não tem UPDATE, DELETE nem TRUNCATE nos lançamentos.
  - Não pode desligar, apagar ou trocar triggers e funções, porque não é dono deles nem pode criar objetos no esquema.
  - Não pode criar tabela temporária (`REVOKE TEMPORARY`). Uma tabela temporária com o nome de uma tabela do esquema poderia enganar uma função que não fixasse o `search_path`.
- **Funções de trigger:**
  - Todas fixam `search_path = public, pg_temp`, nessa ordem.
  - A que atualiza o saldo (ADR 0016) roda com os direitos do dono (`SECURITY DEFINER`). Assim o papel do motor não precisa de UPDATE em conta nenhuma. Por isso, mesmo que o motor marque a variável que libera a mudança de saldo (ADR 0016), ele recebe "permissão negada".
- Com essas regras de esquema, um bug no motor não consegue desligar a segunda camada.
- **No PGlite** há um usuário só, com poder total. Os papéis não existem ali, e isso fica declarado. As outras camadas continuam valendo.

**Trilha de auditoria:**
- **A cadeia de hashes é a trilha** (ADR 0009). Cada transação grava, dentro do que entra no hash:
  - quando foi registrada: o motor grava o maior entre o relógio e o "quando" da transação anterior, para um ajuste de relógio não quebrar a cadeia;
  - quem registrou: um identificador do operador, configurado na instalação. É um pseudônimo, nunca nome ou e-mail;
  - a chave do pedido que a originou, quando houver (regra D do ADR 0013).
- A ordem das transações vem da cadeia, não do número de identificação. O papel do motor consegue escolher esse número ao inserir (`OVERRIDING SYSTEM VALUE`), então ele não serve como prova de ordem.
- O **verificador**:
  - reconstrói a trilha a partir dos dados e confere a ponta assinada de cada pacote da série de provas, não só a última (ADR 0027);
  - confere que o "quando" nunca diminui ao longo da cadeia.
- **Limite declarado:** o dono do banco controla o relógio e o identificador, então pode mentir sobre quando e quem.
  - A ponta assinada e publicada só dá um limite: tudo antes dela existia na data da publicação.
  - O que ele não consegue é mudar uma transação depois de a ponta ter sido assinada e publicada sem que o verificador acuse, desde que ele confira a cadeia contra a união de todos os pacotes publicados com os que a pessoa recebeu ou guardou (ADR 0027). Quem confere menos pode não ver a mudança, porque o dono pode reescrever a cadeia e assinar pacotes novos. Se ele também apagar da publicação o pacote antigo, só percebe quem o guardou, ou quem tem um registro dele fora do controle do dono.

**Fora da v2, declarado:** autenticação, vários operadores com permissões diferentes, separação entre quem pede e quem aprova um saque, papéis por cliente e assinatura de cada transação por quem a fez. Isso vale para um serviço com várias pessoas, que a v2 não é.

Origens públicas:
- dono do objeto e privilégios: [ddl.sgml, Privileges](https://github.com/postgres/postgres/blob/master/doc/src/sgml/ddl.sgml);
- só o dono desliga trigger: [alter_table.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/ref/alter_table.sgml); só o dono apaga trigger: [drop_trigger.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/ref/drop_trigger.sgml);
- `SECURITY DEFINER` seguro, com `pg_temp` por último no `search_path`: [create_function.sgml, Writing SECURITY DEFINER Functions Safely](https://github.com/postgres/postgres/blob/master/doc/src/sgml/ref/create_function.sgml);
- trilha que não muda e se corrige por estorno: ADR 0009;
- rejeição de um registro de auditoria separado da cadeia: ADR 0013, regra A.

Rejeitados:
- Tabela de auditoria separada, porque fica fora da cadeia e o dono do arquivo apaga as duas (ADR 0013).
- Autenticação e papéis por pessoa, porque a v2 roda localmente para uma pessoa só (ADR 0003).
- O motor conectando como dono, porque um bug poderia desligar os triggers que conferem o próprio motor.
- Dono superusuário, porque uma função `SECURITY DEFINER` de superusuário transforma qualquer falha em controle total.

Evidência (teste descartável, PostgreSQL 16.15, esquema do ADR 0016 com o trigger de soma zero do ADR 0009 e a tabela de saques; dono sem superusuário; papel do motor com SELECT, INSERT e UPDATE só nas colunas de encerramento):

| Tentativa do papel do motor | Resultado |
|---|---|
| inserir lançamentos | aceito, e o saldo atualizado pelo trigger do dono |
| UPDATE, DELETE ou TRUNCATE em lançamento | `permission denied` |
| UPDATE no saldo | `permission denied` |
| marcar a variável que libera o saldo e depois UPDATE | `permission denied` |
| desligar ou apagar trigger | `must be owner` |
| trocar a função de um trigger | `permission denied for schema public` |
| `SET session_replication_role = replica` | `permission denied to set parameter` |
| criar tabela temporária | `permission denied to create temporary tables` |
| encerrar um saque (colunas de encerramento) | aceito |
| mudar o valor retido de um saque | `permission denied` |
| com TEMP concedido de propósito: tabela temporária `conta` mascarando a do esquema | recusado (`23514`), porque o trigger ignora a temporária |
| com TEMP concedido de propósito: tabela temporária `lanc` e transação desbalanceada | recusado (`RH004`, soma zero) |

Antes da correção, com `search_path = public` e TEMP liberado, a revisão mostrou as duas máscaras passando: uma conta "nunca negativa" ficou com soma de lançamentos -98,5 e saldo guardado 1,5.

Consequências:
- A instalação no PostgreSQL cria os dois papéis e tira `TEMPORARY` e `CREATE` no esquema de quem não é dono.
- Os testes de ataque conferem que o papel do motor recebe "permissão negada" ao tentar UPDATE num lançamento e ao tentar desligar um trigger, e que uma tabela temporária com o nome de uma tabela do esquema não engana nem o `CHECK` nem a soma zero.
- O THREAT_MODEL.md ganha as linhas "bug no motor usando direitos de dono ou mascarando tabela" e "quem e quando registrou".
- Entram no glossário "Papel do banco", "Operador" e "Trilha de auditoria".

Emendado pelo [ADR 0027](0027-formato-da-cadeia.md) (21/12/2026): o motor trava a ponta por uma função do dono, e as colunas que encerram um saque passam a incluir a saída on-chain e a entrada gasta. O verificador confere a série inteira de pontas assinadas, não uma só.

Emendado pelo [ADR 0029](0029-montagem-do-saque-e-destino.md) (21/12/2026): o papel do motor ganha INSERT nas tabelas da montagem, e nenhum direito de mudá-las. A montagem é gravada antes de transmitir a saída, com quando e operador, como todo elo.
