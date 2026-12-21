# Código de terceiros / Third-party code

Tudo que entra no repositório sem ter sido escrito aqui, com a origem, a versão fixada e a licença (CLAUDE.md, ADR 0007). Nada GPL, LGPL ou AGPL entra no núcleo (ADR 0007, ADR 0023).

## Actions do CI

Fixadas por hash de commit (ADR 0015). O Dependabot abre PR quando sai versão nova; ao aceitar, atualize esta tabela.

| Action | Versão | Commit | Licença | Usada em |
|---|---|---|---|---|
| [actions/checkout](https://github.com/actions/checkout) | v7.0.1 | `3d3c42e5aac5ba805825da76410c181273ba90b1` | MIT | `scorecard.yml`, `codeql.yml`, `verify.yml` |
| [ossf/scorecard-action](https://github.com/ossf/scorecard-action) | v2.6.0 | `23f22cd43608bae7a1f1fa2603d7314dee9538a5` | Apache-2.0 | `scorecard.yml` |
| [actions/upload-artifact](https://github.com/actions/upload-artifact) | v7.0.2 | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` | MIT | `scorecard.yml` |
| [github/codeql-action](https://github.com/github/codeql-action) (`init`, `analyze`, `upload-sarif`) | v4.39.7 | `536ab0cf61cdc964bbc218ac93b5274e7c297b2c` | MIT | `scorecard.yml`, `codeql.yml` |

## Pacotes

Ainda não há. Os previstos são `@electric-sql/pglite` (Apache-2.0 ou PostgreSQL License, à escolha; ADR 0005), `@noble/post-quantum` (MIT, ADR 0012), `fast-check` (MIT, ADR 0014) e, só para desenvolvimento, `typescript` (Apache-2.0) e `@types/node` (MIT, com `undici-types`, MIT; ADR 0018). Cada um entra nesta tabela quando entrar no `package.json`. As dependências transitivas são conferidas pelo `package-lock.json` (ADR 0023).

## Dados de terceiros

Vetores de teste e dados de referência, guardados como arquivos de dados com a origem no cabeçalho (ADR 0023). Ainda não há.
