# A v2 usa a licença Apache-2.0, com DCO para contribuições

A v2 é publicada sob a Apache-2.0. Ela é permissiva, tem concessão explícita de patentes (relevante em cripto e segurança), exige aviso de origem (NOTICE) e é compatível com PGlite (Apache-2.0), PostgreSQL (PostgreSQL License) e as ferramentas MIT do Ian Coleman. Quem contribuir assina o DCO em cada commit (`Signed-off-by`). O open core continua possível: o núcleo fica aberto e os extras pagos ficam fechados, por cima. Código de terceiros só entra com origem e licença registradas, e nenhum código GPL ou AGPL entra no núcleo.

Rejeitados:
- MIT, por não ter cláusula de patentes.
- AGPL-3.0 com CLA, que protege contra serviço hospedado (algo que a v2 não é, pela ADR 0003) e afasta contribuidores.
- BSL ou FSL, por não serem código aberto.

Consequência aceita: com DCO, o código de contribuidores externos não pode ser relicenciado pelo Enzo. Se um dia for preciso vender licença de exceção, isso exige CLA dali em diante.

Emendado pelo ADR 0024 (21/12/2026): não haverá extras fechados nem licença de exceção, então o CLA não é necessário.
