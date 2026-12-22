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
- A base própria sob ODbL (ADR 0025) e os arquivos assinados pelo projeto (ADR 0026) continuam decididos, para quando o Reinhold publicar etiquetas dele. Nestas entregas ele não publica nenhuma.

**Pessoas.** As regras do ADR 0025 valem também para o que é importado:
- O importador pula o que marca pessoa sem decisão oficial. O caso concreto é o pacote `Alt-Right.yaml` do GraphSense: 517 endereços marcados por posição política, que é dado sensível na LGPD quando ligado a uma pessoa natural ([art. 5º, II](https://github.com/Kyll-afk/leis-digitais-br/blob/d488f8e/references/leis/01-protecao-de-dados/lei-13709-2018-08-14.md)).
- Uma lista de reservas pode trazer endereços de depósito de clientes. A etiqueta diz quem publicou a lista e nunca que o endereço "é de" alguém.
- A pesquisa legal sobre pessoas, exigida pelo ADR 0025, continua obrigatória antes da primeira etiqueta com nome de pessoa. Por isso, a etiqueta de sanção não mostra nome.

## O que este ADR emenda

| Onde | O que dizia | O que passa a valer |
|---|---|---|
| ADR 0001 | A demonstração começa pela custodiante; primeiro a base, depois as funcionalidades | A primeira demonstração é o buscador de etiquetas |
| ADR 0024 | "Nada daqui entra na v2"; nenhum código antes de três condições | Etiquetas e rastreio entram na v2. "v2 entregue" e "arquitetura do app" deixam de travar essas duas entregas e continuam valendo para o resto do produto. A terceira condição está em aberto, abaixo |
| ADR 0025 | Vale para o produto, não para a v2 | As regras de prova e de pessoas valem já. A licença ODbL espera a primeira base publicada |
| ADR 0026 | Vale para o produto; arquivos assinados são a fonte única | A consulta local vale já. Na v2, a fonte é a lista baixada da origem |
| `CLAUDE.md` | Rastreio e etiquetas na lista "Fora da v2" | Saem da lista; a análise de meme coin fica |

**Continua fora:** análise de meme coin, API hospedada, app nativo, extensão do navegador, produto pago, token e tudo de "Nunca entra, nem depois" (ADR 0024).

## Em aberto, para o Enzo responder

**A busca da marca no INPI e a leitura da regra da universidade travam o código aberto ou só o produto pago?** O ADR 0024 as exige antes de "nenhum código do produto", e etiquetas eram produto. Já o ADR 0008 e o `CLAUDE.md` exigem a busca só antes do produto pago.

- **Opção A: travam o código aberto.** Nenhuma fatia começa antes das duas. É mais seguro contra trocar de nome depois ou descobrir uma regra sobre titularidade. O custo é que tudo espera duas tarefas que só podem ser feitas à mão.
- **Opção B: travam só o produto pago.** O código aberto começa com o `Approved:`. O risco é ter de trocar o nome com código já publicado, ou descobrir tarde uma regra da universidade.

**Recomendação do agente: B.** O nome e os ADRs já são públicos, então segurar o código não desfaz essa exposição. O buscador também não usa nenhuma regra do curso. Como a titularidade pesa mais no ledger, que usa o curso como fonte de regras (ADR 0022), vale ler a regra da universidade antes da primeira fatia dele. Isso não é aconselhamento jurídico.

Até a resposta, vale o texto do ADR 0024, que é a opção A.

## Consequências

- A pessoa que visita o repositório vê primeiro uma ferramenta de consulta, e não o motor que recusa golpes. O README e o modelo dele foram pensados para a segunda e precisam ser revistos.
- "Sem etiqueta" vai ser a resposta mais comum. Só a OKX publica muitos endereços da Tron; as outras corretoras publicam dezenas, quase sempre carteiras principais (contagens no `SPEC.md`).
- O mapa precisa das transações, e as etiquetas não trazem isso. Sem nó próprio, elas vêm de um provedor, que vê os endereços pesquisados (limite já declarado no ADR 0026). De onde elas vêm e o que a pessoa aceita revelar exigem um ADR antes da fatia do mapa.
- O modelo de ameaça ainda não cobre listas trocadas na origem, texto malicioso em etiqueta nem vazamento da consulta.
- A sugestão de primeira fatia da issue #40 (motor e `atacar flexcoin`) vira a primeira fatia do ledger.

## Rejeitados

- Manter o ledger primeiro, porque o Enzo quer a ferramenta de consulta antes e aceitou o atraso da prova de reservas.
- Fazer as duas frentes em paralelo, pelo motivo que o ADR 0024 já registrou: divide o tempo de uma pessoa só.
- Publicar as listas já juntas no repositório, por causa da licença incerta, do tamanho e porque uma cópia velha continua mostrando sanção que já saiu da lista. Um sinal disso: em 22/12/2026, 93 endereços de sanção do GraphSense não estavam mais na [lista atual da OFAC mantida por 0xB10C](https://github.com/0xB10C/ofac-sanctioned-digital-currency-addresses/tree/lists), 37 deles também no pacote do Tornado Cash.
