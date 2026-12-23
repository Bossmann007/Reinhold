# Etiquetas e mapa de rastreio vêm antes do ledger

Decidido pelo Enzo em 21/12/2026: o Reinhold começa pelo buscador de etiquetas e pelo mapa de rastreio. O ledger e a prova de reservas vêm depois. O custo aceito é que a prova de reservas atrasa.

**A ordem nova da v2:**
1. **Buscador de etiquetas.** Roda na máquina da pessoa, junta bases abertas e as listas que as corretoras publicam, e devolve cada etiqueta com link e data.
2. **Mapa de rastreio**, dentro do Reinhold, com os nomes preenchidos pelo buscador.
3. **Ledger, cenário da custodiante e prova de reservas**, como já decididos nos ADRs 0004 a 0022, 0027 e 0028. Muda só quando são feitos.

O [`SPEC.md`](../../SPEC.md) divide isso em fatias. Nenhum código começa sem a linha `Approved:` preenchida pelo Enzo.

**O Reinhold publica importadores, não as listas.** Cada pessoa baixa cada lista direto da origem, e a consulta roda só na máquina dela.
- O repositório não redistribui dado de licença incerta nem arquivo grande.
- Isso reduz o problema de direito sobre os dados, mas não o resolve: os termos de quem publica também podem limitar quem baixa e usa. Cada fonte só entra com a licença ou os termos lidos e registrados.
- **O Reinhold nunca publica a lista de uma corretora nem um pedaço dela**, nem em teste, exemplo, issue ou PR. Os testes usam listas inventadas.
- **OKX.** A cláusula 8 dos [termos de uso](https://www.okx.com/help/terms-of-service) (versão em português, lida em 21/12/2026 por quem pediu este ADR) proíbe a quem usa a plataforma copiar, distribuir, publicar ou criar obra derivada dos "produtos e Serviços". A mesma empresa oferece o arquivo para baixar e conferir, na [página da prova de reservas](https://www.okx.com/en-sg/proof-of-reserves/download).
  - Os termos mudam por país e por data. A data da versão em português não foi anotada. A cláusula 9.4 da versão em inglês, atualizada em 16/12/2026 e lida na página por um revisor, proíbe uso comercial da plataforma e dos Serviços sem autorização. Ler a versão que vale para o Brasil antes de qualquer uso pago.
  - A leitura do projeto, que não é parecer jurídico: baixar e consultar na própria máquina é o uso que ela convida; redistribuir a lista ou uma base derivada, não.
  - O risco que sobra: "copiar" e "obra derivada", lidos ao pé da letra, poderiam alcançar até o índice local.
- A base própria sob ODbL (ADR 0025) e os arquivos assinados pelo projeto (ADR 0026) continuam decididos, para quando o Reinhold publicar etiquetas dele. Nestas entregas ele não publica nenhuma.

**Pessoas.** As regras do ADR 0025 valem também para o que é importado:
- O importador pula o que marca pessoa sem decisão oficial. O caso concreto é o pacote `Alt-Right.yaml` do GraphSense: 517 endereços marcados por posição política, que é dado sensível na LGPD quando ligado a uma pessoa natural ([art. 5º, II](https://github.com/Kyll-afk/leis-digitais-br/blob/d488f8e/references/leis/01-protecao-de-dados/lei-13709-2018-08-14.md)).
- Uma lista de reservas pode trazer endereços de depósito de clientes. A etiqueta diz quem publicou a lista e nunca que o endereço "é de" alguém.
- **Proposta, que só vale com o `Approved:` do Enzo no `SPEC.md`:** a pesquisa legal do ADR 0025 passa a ser exigida antes da primeira etiqueta com nome de pessoa; a de sanção sem nome pode sair antes. Até lá, vale o ADR 0025, que a exige antes de qualquer etiqueta de pessoa. O ponto é concreto: 364 dos 889 endereços de Bitcoin e Tron da OFAC são de registros de pessoas (medido em 22/12/2026 por um revisor). Por isso, a etiqueta de sanção não importa nem mostra o nome, embora a lista oficial o traga.

## O que este ADR emenda

| Onde | O que dizia | O que passa a valer |
|---|---|---|
| ADR 0001 | A demonstração começa pela custodiante; primeiro a base, depois as funcionalidades | A primeira demonstração é o buscador de etiquetas |
| ADR 0004 | A primeira demonstração é a custodiante | A custodiante é a primeira demonstração do motor, não da v2 |
| ADR 0024 | "Nada daqui entra na v2"; nenhum código antes de três condições | Etiquetas e rastreio entram na v2. "v2 entregue" e "arquitetura do app" deixam de travar essas duas entregas e continuam valendo para o resto do produto. A terceira condição está resolvida, abaixo |
| ADR 0025 | Vale para o produto, não para a v2 | As regras de prova e de pessoas valem já. A licença ODbL espera a primeira base publicada |
| ADR 0026 | Vale para o produto; arquivos assinados são a fonte única | A consulta local vale já. Na v2, a fonte é a lista baixada da origem |
| `CLAUDE.md` | Rastreio e etiquetas na lista "Fora da v2" | Saem da lista; a análise de meme coin fica |

**Continua fora:** análise de meme coin, API hospedada, app nativo, extensão do navegador, produto pago, token e tudo de "Nunca entra, nem depois" (ADR 0024).

## As condições do ADR 0024

Nenhuma das três trava as etiquetas e o mapa. Falta só o `Approved:` do Enzo no `SPEC.md`.

- **v2 entregue e arquitetura do app:** não se aplicam a estas duas entregas.
- **Regra da universidade:** por decisão do Enzo em 21/12/2026, a leitura deixou de ser condição para escrever código.
- **Marca no INPI:** busca feita em 21/12/2026 na consulta pública (`busca.inpi.gov.br`, sem login, pesquisa radical, todas as classes). "Reinhold" tem 2 processos: um arquivado definitivamente, na classe 41, e um indeferido, na classe 25. Nenhum está nas classes de software (9 e 42) nem na de finanças (36). O limite: isso não é parecer de marca, e a busca se repete antes de qualquer produto pago (ADR 0008).

## Consequências

- A pessoa que visita o repositório vê primeiro uma ferramenta de consulta, e não o motor que recusa golpes. O README e o modelo dele foram pensados para a segunda; a revisão fica para outro PR.
- "Sem etiqueta" vai ser a resposta mais comum. Só a OKX publica muitos endereços da Tron; as outras corretoras publicam dezenas, quase sempre carteiras principais (contagens no `SPEC.md`).
- O mapa precisa das transações, e as etiquetas não trazem isso. Sem nó próprio, elas vêm de um provedor, que vê os endereços pesquisados (limite já declarado no ADR 0026). De onde elas vêm e o que a pessoa aceita revelar exigem um ADR antes da fatia do mapa.
- O modelo de ameaça ainda não cobre listas trocadas na origem, texto malicioso em etiqueta nem vazamento da consulta.
- A sugestão de primeira fatia da issue #40 (motor e `atacar flexcoin`) vira a primeira fatia do ledger.

## Rejeitados

- Manter o ledger primeiro, porque o Enzo quer a ferramenta de consulta antes e aceitou o atraso da prova de reservas.
- Fazer as duas frentes em paralelo, pelo motivo que o ADR 0024 já registrou: divide o tempo de uma pessoa só.
- Publicar as listas já juntas no repositório, por causa da licença incerta, do tamanho e porque uma cópia velha continua mostrando sanção que já saiu da lista. Um sinal disso: em 22/12/2026, 93 endereços de sanção do GraphSense não estavam mais na [cópia da lista da OFAC mantida por 0xB10C](https://github.com/0xB10C/ofac-sanctioned-digital-currency-addresses/tree/lists), 37 deles também no pacote do Tornado Cash.

Emendado pelo [ADR 0032](0032-base-autocustodia-local.md) (23/12/2026): a autocustódia local passa a ser a base, e as etiquetas e o mapa vêm depois dela. O que este ADR decide sobre as etiquetas continua, mas onde ele diz "o `Approved:`" leia o `Approved:` da fatia correspondente (6 para as etiquetas, 10 para o mapa): o de 23/12/2026 cobre só a fatia 1 e não libera nada de etiqueta, nem a proposta da sanção sem nome.

Emendado pelo [ADR 0031](0031-divisao-do-saldo-e-saidas.md) (23/12/2026): entram as saídas da custodiante e o arquivo do Banco Central, nas fatias 16 e 17.
