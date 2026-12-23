# Depois da vitrine: uma plataforma aberta de transparência e inteligência on-chain

Decidido pelo Enzo no grilling da #35 (18 a 21/12/2026). Este ADR detalha o "produto depois" do ADR 0001. Etiquetas e rastreio entram na v2 (ADR 0030); o resto continua para depois.

**O que é:** uma plataforma que junta, num lugar só, três frentes:
- **transparência:** o ledger que recusa fraude e expõe adulteração, a prova de reservas e o verificador do cliente;
- **inteligência on-chain:** etiquetas de endereços e transações, rastreio e análise de meme coin (ADR 0025);
- **segurança pessoal:** ledger pessoal, diagnóstico de exposição a computador quântico e ferramentas de autocustódia.

O foco está nas duas primeiras. A transparência continua a linha do trabalho da faculdade (ADR 0006), e a inteligência on-chain segue o estilo de plataformas como o Arkham, mas aberta.

**Para quem:** jornalistas e investigadores, equipes de compliance de corretoras, e traders, ao mesmo tempo. Nenhum público vem antes dos outros.

**Aberto:** o código continua Apache-2.0 com DCO (ADR 0007), sem CLA. As etiquetas também são abertas (ADR 0025). Nada é vendido como licença.

**Dinheiro, em ordem:**
1. Bolsas para código aberto de Bitcoin e patrocínio. Os recebimentos ficam publicados de forma verificável.
2. Quando houver usuários e uma empresa constituída (com CNPJ): API hospedada para empresas (ADR 0026), relatórios sob encomenda e consultoria, como ajudar uma corretora a publicar prova de reservas.

**Quando começa:** nenhum código do produto antes de três condições (para etiquetas e rastreio, veja a emenda no fim):
- **a v2 entregue:**
  - primeira release com atestado de build (ADR 0015);
  - CI verde no PGlite e no PostgreSQL;
  - os cinco casos do museu passando como testes de ataque (ADR 0014);
  - verificador do cliente publicado (ADR 0018);
  - README no modelo da #11, aprovado no teste dos 2 minutos;
- a arquitetura do app decidida (#36);
- a busca da marca no INPI (ADR 0008), feita em 21/12/2026 (resultado e limite no ADR 0030).

**Nunca entra, nem depois:**
1. Lançar token (ADR 0001).
2. Guardar cripto de terceiros. Isso seria custódia, serviço que só pessoa jurídica autorizada pode prestar (Lei 14.478/2022, arts. 2º e 5º, IV) e que o Banco Central regula (Res. BCB 520/2025; `docs/research/legal.md`) e contradiz "cada pessoa roda o seu" (ADR 0003).
3. Receber chave privada, frase-semente ou passphrase em servidor, log ou banco de dados (ADR 0002, ADR 0026).
4. Etiquetar pessoa sem prova pública (ADR 0025).
5. Registrar ou vender o que cada pessoa consulta, anúncio ou coleta de dados de uso (ADR 0026).
6. Licença fechada do código ou das etiquetas.
7. Ferramenta para driblar compliance ou sanção, como esconder a origem de fundos. O projeto serve para expor fraude, não para escondê-la.

**Ideias registradas para avaliar dentro do produto** (comentário na #35):
- diagnóstico de exposição quântica, só leitura: endereços P2PK, reutilizados e Taproot;
- migração de fundos montada pelo app e assinada na carteira da pessoa;
- alertas de movimento de carteiras etiquetadas;
- painel de carteiras.

Rejeitados:
- Produto fechado e pago, no modelo do Arkham ou da Chainalysis, porque o Enzo quer o projeto aberto. Competir de frente com quem tem anos de dados fechados também não fecha a conta para uma pessoa só.
- Etiquetas vendidas com atraso ou em parte, porque contradiz "tudo aberto".
- Começar o produto em paralelo com a v2, porque divide o tempo de uma pessoa só e põe o produto em cima de uma base que ainda muda.

Consequências:
- Este ADR emenda o ADR 0001 (de open core para tudo aberto: sai "vender etiquetas como dados", entra ganho com serviço) e o ADR 0007 (não há extras fechados).
- A arquitetura (nativo e navegador, sem Tauri nem Electron) espera a #36.
- O Enzo pediu para ver o "Rune". A que ele se refere é uma pergunta para ele: se for o protocolo Runes de tokens no Bitcoin, entra na análise de meme coin, e criar um token Runes cai no item 1 da lista acima. A #36 também olha o tema.

Emendado pelo [ADR 0030](0030-etiquetas-e-mapa-antes-do-ledger.md) (21/12/2026): o buscador de etiquetas e o mapa de rastreio passam para a v2, antes do ledger. Para os dois, deixam de valer as condições "a v2 entregue" e "a arquitetura do app decidida". A busca da marca foi feita, e a leitura da regra da universidade deixou de ser condição para escrever código, por decisão do Enzo. Nenhuma das três condições trava as etiquetas. O rejeitado "começar o produto em paralelo com a v2" continua: as frentes são feitas uma de cada vez, em outra ordem.

Emendado pelo [ADR 0032](0032-base-autocustodia-local.md) (23/12/2026): a autocustódia passa para a frente, e etiquetas e mapa vêm depois. Para a base, deixam de valer as condições "a v2 entregue" e "a arquitetura do app decidida".

Emendado pelo [ADR 0031](0031-divisao-do-saldo-e-saidas.md) (23/12/2026): entram as saídas da custodiante e o arquivo do Banco Central.
