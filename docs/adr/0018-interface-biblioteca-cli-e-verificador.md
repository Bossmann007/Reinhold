# Interface: biblioteca, linha de comando e verificador do cliente

A v2 não tem servidor próprio nem serviço hospedado com dados (ADR 0003). Ela tem três partes, e cada pessoa roda tudo na própria máquina:

1. **Biblioteca:** o motor e o cenário da custodiante, como módulos JavaScript que qualquer programa importa. Os testes exercitam essa parte (ADR 0014).
2. **Linha de comando `reinhold`:**
   - cria o banco, roda o cenário, gera a prova de reservas, verifica a cadeia e roda a demonstração dos golpes (ADR 0019);
   - usa PGlite por padrão e PostgreSQL quando recebe o endereço de um (ADR 0005);
   - na v2 roda a partir do repositório clonado: o executável é `bin/reinhold.js` e cada comando tem um atalho `npm run` (por exemplo, `npm run atacar -- flexcoin`).
3. **Verificador do cliente:** a página estática em que o cliente confere a prova de reservas.
   - O cliente escolhe na página todos os pacotes publicados, os que guardou e a própria prova de inclusão. A página confere a raiz e a soma do pacote dessa prova, as duas assinaturas de cada pacote e a série (ADR 0012, ADR 0027).
   - O código é um módulo à parte, separado do motor e do cenário. Ele não importa nada do motor nem de `node:`, e um teste confere essas importações. Assim o mesmo arquivo roda no navegador e na linha de comando, que é como o CI o testa.
   - A página não roda aberta como arquivo local (`file://`), porque o navegador bloqueia módulos ali. Ela é servida pelo GitHub Pages, a partir da release, ou localmente com `reinhold verificar --pagina`.
   - As dependências (como `@noble/post-quantum`) vão copiadas junto da página, com um mapa de importação. A página não busca nada fora dela.
   - Política de segurança de conteúdo com `connect-src 'none'`: nada que o cliente escolhe sai do navegador.
   - A cópia atestada é a do arquivo da release (ADR 0015). A página do GitHub Pages é publicada a partir desse mesmo arquivo, e a página mostra o hash dele. Esse hash só ajuda a comparar: uma página falsa mostraria o mesmo número. Quem quiser conferir baixa o arquivo da release e roda `gh attestation verify`.
   - Limites: arquivo da prova até 50 MB e verificação de uma prova de inclusão por vez.

**Linguagem:** JavaScript em módulos ES, com tipos em comentários JSDoc conferidos pelo TypeScript no CI (`tsc --noEmit`, com `checkJs` no `tsconfig.json`).
- O mesmo arquivo roda no Node e no navegador, sem etapa de compilação. Isso importa para o verificador do cliente, que precisa ser o mesmo código nos dois lugares.
- Ferramentas só de desenvolvimento: `typescript` (Apache-2.0) e `@types/node` (MIT, que traz `undici-types`, também MIT). Elas não vão no que é entregue.

**Idioma:**
- Toda mensagem existe em português e em inglês, num catálogo por idioma. Um teste confere que os dois catálogos têm as mesmas chaves.
- A linha de comando escolhe o idioma nesta ordem: `--idioma` (apelido `--lang`), `LC_ALL`, `LC_MESSAGES`, `LANG` e o idioma do `Intl`. Se não reconhecer nenhum, usa inglês.
- A página escolhe pelo idioma do navegador e tem um botão para trocar.
- Os comandos têm nome em português e apelido em inglês (`verificar` e `verify`).

**Catálogo de recusas:** um catálogo só liga as três formas de dizer o mesmo erro.

| Código | Motor | Banco | Exemplo |
|---|---|---|---|
| `R0001` | saldo ficaria negativo | `23514` no `CHECK` da conta | saque maior que o saldo |
| `R0002` | saldo mudou fora de lançamento | `RH001` no trigger do saldo | UPDATE direto no saldo |
| `R0003` | transação de cliente fora da forma | `RH002` nos triggers do ADR 0017 | crédito sem depósito |
| `R0004` | registro do cenário não muda | `RH003` nos triggers do ADR 0017 | apagar um depósito |
| `R0005` | mesma saída on-chain duas vezes | `23505` na restrição única | o mesmo depósito duas vezes |
| `R0006` | transação desbalanceada | `RH004` no trigger adiado de soma zero (ADR 0009) | débito sem crédito |
| `R0007` | lançamento não muda | `RH005` no trigger dos lançamentos (ADR 0009) | UPDATE num lançamento |

- O código `R` é estável, e o texto pode mudar sem quebrar teste.
- Os testes conferem o código e o nome da restrição ou do trigger que recusou, não só o SQLSTATE, porque `23514` vale para qualquer `CHECK`.
- Os triggers do projeto usam a classe própria `RH`, e não a classe `P0` do PL/pgSQL, onde `P0003` e `P0004` já têm outro sentido (`too_many_rows` e `assert_failure`). Este ADR corrige os ADRs 0016 e 0017 nesse ponto.
- A lista acima é a inicial. Cada nova regra entra no catálogo com o seu código.

Origens públicas:
- PGlite roda no navegador e no Node: [README do PGlite](https://github.com/electric-sql/pglite/blob/main/README.md);
- conferência de tipos em JavaScript com JSDoc: [TypeScript, JS Projects Utilizing TypeScript](https://github.com/microsoft/TypeScript-Website/blob/v2/packages/documentation/copy/en/javascript/Intro%20to%20JS%20with%20TS.md);
- execução de TypeScript pelo Node ainda instável e recusada dentro de `node_modules`: [typescript.md](https://github.com/nodejs/node/blob/v22.x/doc/api/typescript.md);
- códigos de erro já usados pelo PostgreSQL: [errcodes.txt](https://github.com/postgres/postgres/blob/master/src/backend/utils/errcodes.txt).

Rejeitados:
- Aplicativo web com servidor, porque contradiz "cada pessoa roda o seu" (ADR 0003) e põe dados de cliente num servidor.
- Só biblioteca, porque o visitante não teria como ver nada funcionando sem escrever código.
- Verificador só na linha de comando, porque o cliente da demonstração não é desenvolvedor.
- TypeScript compilado, porque acrescenta etapa de build e duas versões do verificador.
- Página que roda aberta como arquivo local, porque o navegador bloqueia módulos em `file://` (teste abaixo).
- Mensagens só em inglês, porque contradiz o projeto bilíngue (ADR 0001).

Evidência (teste descartável, Chromium sem interface, `@noble/post-quantum` 0.8.0 copiado ao lado da página, com mapa de importação):
- servida por HTTP: assinatura ML-DSA-65 válida aceita, mensagem trocada recusada, SLH-DSA-SHA2-128s aceita, e um `fetch` externo bloqueado pela política `connect-src 'none'`;
- aberta como `file://`: o navegador bloqueou o módulo e nada rodou.

Consequências:
- Entram no glossário "Verificador do cliente" e "Catálogo de recusas".
- A interface gráfica do cenário inteiro fica para depois da v2.
- Publicar no npm também fica para depois. Quando houver pacote, o verificador do cliente é publicado junto e atestado da mesma forma.

Emendado pelo [ADR 0027](0027-formato-da-cadeia.md) (21/12/2026): entram no catálogo os códigos `R0008` a `R0011`, com `RH006` e `RH007` no banco. Um `RAISE` de trigger não traz o nome de quem recusou; por isso, cada um preenche o campo `CONSTRAINT` do erro com o nome da regra, e é esse nome que o teste confere. Onde duas regras têm o mesmo código, o teste traz também o par: o mesmo pedido, só com aquele defeito corrigido, é aceito. A página do cliente confere a série pelos passos 1 a 4 do ADR 0027 (item 3), sobre os pacotes que ele escolher. Como ela não busca nada na rede, ela instrui: baixe e escolha todos os pacotes publicados e junte os que você guardou. Um pacote que declara não ter anterior já é uma série de um pacote; se faltar um anterior, ela recusa a série e diz qual falta. Com a série recusada, ainda mostra o resultado das outras conferências do pacote (assinaturas, raiz, soma e inclusão), separado do da série e nunca como prova aceita. Se a série passar, diz até qual pacote conferiu, que não sabe se faltou algum publicado e que não confere a cadeia, porque não a recebe. Nunca diz que aquele pacote é o mais novo.

Emendado pelo [ADR 0029](0029-montagem-do-saque-e-destino.md) (21/12/2026): entra no catálogo o código `R0012`, montagem, confirmação ou liberação que não combina com as montagens do saque, com `RH008` no banco. Dois casos usam outro código do banco: saque que não existe (`R0012`, `23503` em `montagem_do_saque`) e entrada repetida (`R0009`, `23505` em `montagem_entrada_unica`). O destino fora da forma é `R0009`, com `23514` em `destino_canonico`, e o txid de uma entrada fora da forma, `23514` em `entrada_canonica`. Entra também o `R0013`, o que o código do cenário recusa por olhar a blockchain, sem par no banco, e o `R0014`, valor pedido que não combina com o retido ou com o enviado, com `23514`. Os nomes estão nas tabelas do ADR 0029.

Emendado pelo [ADR 0032](0032-base-autocustodia-local.md) (23/12/2026): entra uma página local para o registro, além da linha de comando; a primeira release abre com dois cliques, não só do repositório clonado; e o aviso por e-mail, na fatia 4, precisa de servidor.

Emendado pelo [ADR 0033](0033-ferramentas-do-ian-coleman.md) (23/12/2026): a página de chaves abre como arquivo local, e por isso tem uma etapa que junta tudo num HTML só. O resto do projeto continua sem etapa de compilação.

Emendado pelo [ADR 0031](0031-divisao-do-saldo-e-saidas.md) (23/12/2026): entram os comandos de saída da custodiante, com nome definido quando a fatia for detalhada.
