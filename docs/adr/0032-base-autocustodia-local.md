# A base é a autocustódia local: registro, declaração e chaves

**Status: proposto em 22/12/2026 e aprovado pelo Enzo em 23/12/2026.** Ele escolheu a direção: descer de várias frentes para uma base só, a autocustódia que roda na máquina da pessoa, com a DeCripto e avisos para declarar. A aprovação libera só o código da fatia 1 do [`SPEC.md`](../../SPEC.md).

## A base

Três partes, para uma pessoa comum:

| Parte | O que faz | Toca em chave? | Usa internet? |
|---|---|---|---|
| **Registro** | Guarda as operações das carteiras da pessoa, lidas da blockchain, e o que ela explica sobre cada uma | Não, só endereço e chave pública | Sim, para ler a blockchain e o preço |
| **Declaração** | Soma o mês, avisa e monta a DeCripto | Não | Não |
| **Chaves** | Cria e confere carteiras, com as ferramentas do Ian Coleman (ADR 0033) | Sim | Não precisa: use desconectado |

**As chaves ficam separadas do resto.** São outra página, sem código de rede e sem acesso à pasta do registro. Nada passa de uma para a outra sozinho: a pessoa copia o endereço ou a chave pública. Um erro no registro, que usa internet, não alcança a frase-semente.

**Ordem:** registro e declaração, chaves, primeira release, avisos por e-mail, outras redes. A página de chaves só entra na release se passar nas condições do ADR 0033. Começa pelo que não mexe em chave e que a pessoa usa todo mês. Só Bitcoin no começo: uma transferência nele é mais simples que um contrato inteligente.

## Regras

1. **O programa não decide se a pessoa deve declarar.** Ele soma, mostra o limite de R$ 35 mil e lembra. Quem decide, revisa e envia é ela.
2. **O programa não adivinha o motivo de uma operação.** A blockchain mostra que o bitcoin saiu, não se foi venda, pagamento ou outra carteira dela. A pessoa responde, e operação sem resposta não entra calada no arquivo.
3. **O aviso diz só o que o programa vê.** Corretora estrangeira e carteira não cadastrada também contam para o limite, e ele não as conhece.
4. **Cada item guarda a prova:** de onde veio, quando foi lido e o SHA-256 da resposta original. É o mesmo princípio das etiquetas (ADR 0025), e serve depois ao mapa e à custodiante.
5. **Chave nunca entra no registro.** Se a pessoa colar frase-semente ou chave privada, o programa recusa os formatos que reconhece, não grava e não repete o texto. É rede de proteção, não garantia.
6. **Imposto fica fora.** Informar operação e pagar imposto são coisas diferentes (IN RFB 2.291/2025, art. 16).

## Avisos

- **Prazo:** último dia útil do mês seguinte ao das operações, até 23h59 de Brasília (art. 12). As operações de dezembro de 2026 vencem em 29/1/2027.
- **No programa:** ao abrir, mostra o mês fechado, a soma e quantos dias faltam. Também gera um arquivo de calendário com os lembretes, que funciona sem servidor.
- **Por e-mail, na fatia 4:** dois avisos por mês, um no começo e outro uma semana antes do prazo. O texto é igual para todos: "confira se o seu mês passou de R$ 35 mil".
  - O servidor guarda só o e-mail e a data do aceite, com confirmação e saída em um clique.
  - A lista em si revela quem mexe com cripto, e o serviço de envio guarda registros próprios. Isso é dito no cadastro.
  - Golpista vai imitar o aviso. Por isso ele não tem anexo, o único link é o de sair, e traz a frase "nunca pedimos frase nem chave".
  - O programa local nunca manda nada a ele: nem valor, nem carteira, nem se a pessoa já declarou.
  - Isso é uma exceção às regras de não ter conta nem dado de pessoa usuária (ADRs 0003 e 0026). Antes da fatia: escolher o serviço de envio, o custo e quem responde pelos dados (LGPD).

## O que cada ideia vira

| Ideia | Onde roda | Situação |
|---|---|---|
| Registro, declaração e chaves | Local | A base |
| Etiquetas e mapa | Local; web só com listas que podemos publicar | Depois da base |
| Custodiante e prova de reservas | Na máquina da custodiante; o verificador é web | Depois |
| Museu dos golpes | Web | Depois |
| Risco quântico, demonstração para advogados (com caso inventado), alertas, painel e meme coin | A decidir | Sem fatia |

"Web" aqui é página estática. Etiqueta de corretora continua sem ser republicada (ADR 0030), por isso o buscador completo não vira site.

## Pontos em aberto na norma

A IN e o manual não respondem, ou eu não achei. O programa mostra a escolha feita e deixa trocar. Um contador precisa confirmar todos antes de alguém enviar um arquivo real:

| Dúvida | O que o programa faz |
|---|---|
| Transferência entre carteiras da própria pessoa conta para os R$ 35 mil? O art. 6º, VI, lista o envio para carteira sem prestadora e não faz exceção para a própria | Mostra duas somas, com e sem elas, e avisa pela maior |
| Nesse caso, declara a saída, a entrada ou as duas? | Só a saída (`0650`), com a própria pessoa como destinatário |
| A taxa de rede entra no campo de taxas? A IN fala em "taxas de serviços" | Deixa o campo vazio e mostra o valor ao lado |
| Saque ou depósito em corretora brasileira | A corretora informa. A pessoa marca, a operação fica fora da soma, e o valor aparece ao lado dela. Se outra pessoa também pagou a transação, ela conta na soma |
| Saque ou depósito em corretora estrangeira: vai pelo capítulo 5 do manual, com os dados da corretora, ou pode ir pelo 6? | Pelo 5, que esta base ainda não monta. Conta na soma, e o resumo avisa |
| Mês incompleto perto do prazo: declarar o que está pronto e retificar depois evita a multa (art. 15, parágrafo único)? | O resumo INCOMPLETO mostra esse caminho, e a pessoa decide |
| Arquivo e formulário online no mesmo mês: um soma ou substitui o outro? O manual diz que a transmissão é única para todos os arquivos do período (item 2.2.1) | Avisa da dúvida quando há operação fora do arquivo |
| Pagar alguém que usa carteira própria é `0450` com código 3 ou `0650`? | `0450`, pela resposta da pessoa |
| Corretora de fora que atua no Brasil também declara (art. 5º, § 1º). Isso dispensa a pessoa? | Não supõe dispensa: continua estrangeira e conta na soma |
| Data e valor da perda de acesso, quando a pessoa não sabe o dia | Avisa e deixa para o formulário online |
| CNPJ com letras num campo que o manual descreve como número | Aceita no registro, e a operação fica fora do arquivo |
| Recebimento de carteira própria não cadastrada | Fora do arquivo: declarar é na saída. A tela pede para cadastrar |
| Compra de bem ou serviço é código 3 (tabela 2.5.4) ou 4 (exemplo do item 6.6)? Vale também para os meses de julho a novembro de 2026? O manual 2.0 é de dezembro | 3, pela tabela corrigida |
| O arquivo da pessoa leva registro de abertura e de encerramento? A parte geral do manual fala neles, inclusive para arquivo dividido, e o capítulo 6 não os lista | Segue o capítulo 6 |
| Recebimento de desconhecido: o leiaute exige nome e documento de quem enviou | A operação trava o arquivo até a pessoa preencher ou tirá-la de propósito, com aviso |
| 31 de dezembro conta como dia útil? | Na dúvida, usa o dia anterior |

## Conferência com os ADRs atuais

| ADR | Situação |
|---|---|
| 0002 | Mantido. A frase-semente só existe na página de chaves |
| 0003 | **Emendado** só pelo aviso por e-mail, quando a fatia 4 for aprovada |
| 0004 | Mantido: o motor continua neutro. O registro da pessoa vem antes dele e não o usa |
| 0026 | **Emendado:** "a v2 não toca em chave" deixa de valer com a fatia 2, e o aviso por e-mail entra com a fatia 4 |
| 0010 | Mantido: valor exato, em satoshi. O Bitcoin tem 8 casas e a DeCripto aceita 10, então nada é arredondado |
| 0001, 0015 | A primeira release passa a ser a da base, e a demonstração da custodiante vem depois. O atestado de build continua; o pacote da prova de reservas entra na release da fatia 14 |
| 0018 | **Emendado:** entra uma página local para o registro, além da linha de comando; a primeira release abre com dois cliques, não só do repositório clonado; e o aviso por e-mail precisa de servidor |
| 0023 | O ADR que ele exige para as ferramentas do Ian Coleman é o [0033](0033-ferramentas-do-ian-coleman.md) |
| 0024, 0030 | **Emendados:** a autocustódia passa para a frente, e etiquetas e mapa vêm depois. O que eles decidem sobre etiquetas continua. As condições do 0024 para começar o produto (v2 entregue e arquitetura do app decidida) deixam de valer para a base, como já deixaram para etiquetas e mapa |
| 0031 | Ajustado: a DeCripto da pessoa passa a ser a fatia 1. As decisões da custodiante não mudam |

## Riscos assumidos

- **O mercado já existe.** Blue Cripto, ControleCripto e CriptoTax tratam de DeCripto ou imposto. O que oferecemos de diferente é rodar local, ser aberto e cuidar também das chaves. Não há prova de que alguém pague por isso.
- **Há formulário online na Receita.** Para poucas operações ele basta. O valor está em lembrar, juntar as operações e achar o preço.
- **Erro custa dinheiro à pessoa.** Informação errada ou omitida tem multa de 1,5% do valor da operação; atraso, R$ 100 por mês (art. 13). Por isso o programa mostra tudo antes e não envia.
- **O serviço da blockchain vê os endereços consultados** e, por eles, saldo e valores. A tela avisa antes da primeira consulta, e a pessoa pode apontar para o nó dela.

## Rejeitados

- **Fazer tudo num site nosso:** guardaria carteira e CPF de outras pessoas.
- **Chaves e registro na mesma página:** juntaria a frase-semente com código que usa internet.
- **Começar pelas chaves:** maior risco, e as ferramentas originais já funcionam.
- **E-mail com o valor do mês:** o servidor passaria a saber quanto cada um movimenta.
- **Motor de partida dobrada já na fatia 1:** uma lista de operações com prova resolve. O motor entra com a custodiante.

## Fontes

Lidas em 22/12/2026: [IN RFB 2.291/2025, texto do DOU](https://static.poder360.com.br/2025/11/INStrucao-normativa-rfb-No-2.291-DE-14-DE-NOVEMBRO-DE-2025-INStrucao-normativa-rfb-No-2.291-DE-14-DE-NOVEMBRO-DE-2025-DOU-Imprensa-Nacional.pdf) (arts. 4º a 6º, 9º a 13, 15 a 17); [manual da DeCripto 2.0](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/manuais/manual-orientacao-leiaute-criptoativos/manualdecripto_v2.pdf), capítulo 6; [serviço no gov.br](https://www.gov.br/pt-br/servicos/declarar-operacoes-com-criptoativos); [bip39 do Ian Coleman](https://github.com/iancoleman/bip39) (MIT, versão 0.5.6, de 1/8/2023). Leituras de mercado, só em trecho de busca: [Blue Consult](https://blueconsult.com.br/autocustodia-decripto/) e [CriptoTax](https://criptotax.pro/decripto/carteira-propria-e-dex), que também apontam a dúvida das carteiras próprias.

## O que a aprovação mudou nos outros documentos

- Os ADRs 0001, 0015, 0018, 0024 e 0030 ganham a linha "Emendado por". O 0026, com a fatia 2 e a 4; o 0003, só com a fatia 4.
- O `CLAUDE.md` tira a autocustódia de "Fora da v2", troca "nenhuma chave ou fundo real" por uma regra que valha só para o repositório e os testes, e muda a descrição do projeto; o `README.md` acompanha.
- O ADR 0025 diz "primeira fatia" onde agora é a fatia 6: ganha a nota.
- Entram no `CONTEXT.md`: Registro, Operação da declaração, Declaração e Aviso. "Operação" sozinha continua fora como sinônimo de Transação.
- O `THREAT_MODEL.md` ganha: chave colada no registro, página local atacada por outro site, provedor que mente ou vigia, e arquivo com CPF vazado. O resumo em inglês deixa de dizer que a v2 nunca lida com frase-semente.
