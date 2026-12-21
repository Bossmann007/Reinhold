# Valores em numeric sem escala fixa, com recusa acima das casas do ativo

Os ativos têm de 6 a 24 casas decimais, e nenhum valor pode perder precisão ([#12](https://github.com/Bossmann007/reinhold/issues/12)). Por isso todo valor é guardado em `numeric` sem precisão nem escala, que o PostgreSQL e o PGlite guardam exatamente como recebem. Cada ativo guarda as suas casas decimais. Um valor com mais casas do que o ativo permite é recusado, nunca arredondado:

- o motor recusa antes de gravar;
- o banco confere de novo com `CHECK`, que também recusa `NaN`, `Infinity` e `-Infinity`. Uma coluna `numeric` sem escala aceita esses três, e `scale()` devolve nulo para eles, então um `CHECK (scale(v) <= n)` sozinho os deixa passar.

Como o banco sabe as casas de cada ativo (chave estrangeira composta ou trigger) fica para o desenho do esquema. Os dados de demonstração e os testes usam USDC (6 casas), BTC (8), ETH (18) e NEAR (24); o modelo aceita qualquer ativo.

Evidência (teste no PGlite 0.6.3, PostgreSQL 19.0, em 17/12/2026; script fora do repositório):

| Teste | Resultado |
|---|---|
| `numeric` sem escala | Guardou 28 casas e 30 dígitos inteiros exatos; a soma foi exata |
| `numeric(38,24)` | Arredondou a 25ª casa sem erro; 30 dígitos inteiros deram `numeric field overflow` |
| `CHECK (scale(v) <= 18)` | Recusou 19 casas, mas aceitou `NaN` e `Infinity` |
| `CHECK (v <> 'NaN' and v > '-Infinity' and v < 'Infinity' and scale(v) <= 18)` | Recusou os três e 19 casas; aceitou 18 |

Fonte: a coluna sem escala "will not coerce input values to any particular scale", e só ela guarda infinito ([datatype.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/datatype.sgml)).

Rejeitados:

- `numeric(p,24)` fixo, porque arredonda calado acima da 24ª casa e o motor teria de conferir de qualquer jeito.
- Inteiro na menor unidade (satoshi, wei), porque a tabela fica ilegível e as casas do ativo passam a mudar o significado de saldos antigos.
- Limitar a ativos de até 8 casas, porque contradiz a [#12](https://github.com/Bossmann007/reinhold/issues/12).

Consequências: o `CHECK` de valor finito entra junto do de casas em todo banco. `scale()` conta zeros à direita (`1.50` tem 2 casas); como o motor trata esses zeros fica para o desenho do esquema. A ficha de cada banco futuro diz o limite de dígitos dele (o DuckDB vai até 38).

Emendado pelo [ADR 0027](0027-formato-da-cadeia.md) (21/12/2026): o motor tira os zeros à direita antes de conferir as casas, e o banco recusa valor guardado com eles.
