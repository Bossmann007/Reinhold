# Experimentos

Testes descartáveis que sustentam os ADRs. Não são código da v2: servem para repetir a evidência e de ponto de partida para os testes de ataque (ADR 0014). Só dados sintéticos.

```console
npm ci
node credito2b.mjs                 # PGlite, sem servidor
```

Os que usam PostgreSQL esperam um servidor de teste na porta 5433, com o soquete em `/tmp` e o usuário `postgres` sem senha. Eles criam e apagam objetos: nunca aponte para um banco que importa.

| Arquivo | Banco | O que mostra | ADR |
|---|---|---|---|
| `ataque.test.mjs` | PGlite | o teste só passa com a recusa esperada | 0014 |
| `esquema.sql`, `corrida.mjs`, `corrida8.mjs` | PostgreSQL | saques concorrentes nunca deixam a conta negativa | 0016 |
| `pglite-esquema.mjs` | PGlite | o mesmo esquema, sem corrida | 0016 |
| `credito2b.mjs`, `credito3.mjs` | PGlite | a forma das transações e os registros imutáveis | 0017 |
| `papeis.sql` | PostgreSQL | papéis do dono e do motor | 0020 |
| `medir.mjs` | os dois | medição inicial | 0021 |
| `navegador/` | nenhum | verificador no Chromium; precisa de `@noble/post-quantum` 0.8.0 copiado em `vendor/@noble` | 0018 |
| `cadeia.mjs` | PostgreSQL | sem trava na ponta, a cadeia bifurca (banco `cadeia` criado antes) | lacuna |
| `junto.mjs` | PostgreSQL | os esquemas dos ADRs 0009, 0016, 0017 e 0020 juntos; o dono troca o cliente de uma conta sem a cadeia acusar | lacuna |
