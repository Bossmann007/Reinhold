# A v2 vive num repositório público próprio e é reescrita do zero

A v2 nasce num repositório novo, público desde o primeiro commit, com histórico limpo. O trabalho da faculdade continua no repositório Sledger, como portfólio; o estado entregue é o commit [`d6cbe82`](https://github.com/Bossmann007/Sledger/tree/d6cbe82). A v2 não reaproveita código, texto, comentários nem diagramas do curso. O motor é desenhado a partir do CONTEXT.md, e o cenário da custodiante é reconstruído com forma própria: nomes, decomposição e chaves diferentes. O curso serve só como fonte de regras, e um ADR registra de onde vem cada regra (regra → origem pública). O crédito é "inspirado em um trabalho acadêmico, reescrito do zero, sem reaproveitar código, texto ou diagramas". Assim a v2 tem autoria clara, pode ser licenciada (ADR 0007) e, depois, virar open core.

Rejeitados:
- Pasta nova no repositório do curso, porque mistura a vitrine com a entrega.
- Partir do DDL do curso, porque ele mistura motor e cenário e seria reescrito de MySQL de qualquer jeito.
- Repositório fechado, porque contradiz o showcase aberto (ADR 0001).

Consequências: o uso de IA é declarado, e o controle humano fica registrado (ADRs, commits pequenos, edição real) para sustentar a autoria.
