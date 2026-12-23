# Reinhold: instruções para agentes

Reinhold é o antigo "Sledger v2": a base de código aberto de um kit de segurança cripto que cada pessoa roda na própria máquina. É um motor de partida dobrada que impõe as próprias regras, expõe adulteração e é testado por ataques no CI. A v2 começa pela autocustódia local: um registro das carteiras da pessoa que monta a DeCripto e, separadas dele, as ferramentas de chaves (ADRs 0032 e 0033). Depois vêm o buscador de etiquetas com o mapa de rastreio (ADR 0030) e uma custodiante que publica prova de reservas assinada com criptografia pós-quântica. Leve, bilíngue (português e inglês) e com um README que um recrutador entende em 2 minutos.

## Onde está cada coisa
- **Mapa do planejamento:** issue #1. Comece por ela.
- **Glossário:** `CONTEXT.md`. Use os termos de lá e evite os da lista "Avoid".
- **Decisões:** `docs/adr/`. Leia antes de propor algo que as contradiga.
- **Pesquisas:** `docs/research/`.
- **Trabalhos parecidos:** `docs/prior-art.md`.
- **Trabalho da faculdade:** fica no repositório Bossmann007/Sledger (estado entregue no commit [`d6cbe82`](https://github.com/Bossmann007/Sledger/tree/d6cbe82)). Nunca altere nada lá.

## Modo atual: código só da fatia aprovada
- O [`SPEC.md`](SPEC.md) diz a ordem das fatias e os critérios. Código só existe para a fatia que a linha `Approved:` cobre; hoje, a fatia 1. O resto do projeto continua em planejamento, com as regras abaixo.
- A linha `Approved:` é do Enzo. O agente não a preenche.
- A fatia 1 começa pelo "Primeiro passo" dela, antes de qualquer código.
- O fluxo é Wayfinder, com as skills estack: wayfinder, grilling, domain-modeling, grill-with-docs, research, prior-art-check e emode.
- Cada issue do mapa fecha com uma decisão, não com código.
- Issues de grilling e de protótipo só se resolvem com o Enzo respondendo. O agente explica o que a pergunta significa, dá opções e pode recomendar uma, mas não responde por ele. Uma pergunta por vez.
- Ao fechar uma issue:
  1. escreva as respostas num comentário de resolução;
  2. feche a issue;
  3. acrescente uma linha em "Decisions so far" no mapa (#1);
  4. registre termos novos no `CONTEXT.md` e decisões difíceis de reverter como ADR.
- Pesquisas ficam em branches `research/<nome>`, sem PR e sem merge. A nota final vai para `docs/research/`.

## Regras fixas
- **Nada copiado do curso:** nem código, nem texto, nem comentários, nem diagramas. O curso é só fonte de regras, e cada regra precisa de uma origem pública registrada (ADR 0006).
- **Frase-semente, passphrase e chave privada nunca saem do navegador:** nada disso chega a servidor, log ou banco (ADR 0002).
- **Chaves e registro ficam separados:** a página de chaves não tem código de rede nem acesso à pasta do registro, e o registro recusa os formatos de frase-semente e chave privada que reconhece, o que é rede de proteção, não garantia (ADR 0032).
- **Dados no repositório e nos testes:** só dados públicos (casos documentados e on-chain) ou inventados. Nenhum dado de cliente, chave real ou fundo real. O que a pessoa cadastra nunca entra no repositório.
- **Repositório público:** nenhum dado pessoal, nome de colega ou professor, nem segredo, em issue, branch ou arquivo.
- **Código de terceiros:** só entra com origem e licença registradas, e nada GPL ou AGPL entra no núcleo. A licença é Apache-2.0, e contribuições usam DCO (`git commit -s`) (ADR 0007).
- **Uso de IA:** é declarado. Mantenha o controle humano visível: commits pequenos, decisões em ADR.
- **Nome:** o README não sugere endosso de ninguém chamado Reinhold. Antes de qualquer produto pago, é obrigatório buscar a marca no INPI (ADR 0008).
- **Fora da v2:**
  - rodar um nó de Bitcoin (ligar o registro ao nó da pessoa pode, ver a fatia 1);
  - análise de meme coin;
  - API hospedada, app nativo e extensão do navegador (o aviso por e-mail da fatia 4 é a única exceção de servidor, ADR 0032);
  - DuckDB e MySQL;
  - produto pago;
  - lançar qualquer token.
