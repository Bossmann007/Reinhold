# Reinhold v2: o que construir, em que ordem e como conferir

Approved: Enzo 2026-12-23

Texto de 22/12/2026. Em 23/12/2026, antes do merge, o Enzo aprovou mais quatro regras da fatia 1: transação que some, leitura inteira, "nunca foi meu" e registro estragado. A linha acima aprova a ordem das fatias, a fatia 1 e os ADRs 0031, 0032 e 0033, e nada mais: cada fatia seguinte é detalhada aqui e recebe a própria linha `Approved:` antes de começar. A ordem vem do [ADR 0032](docs/adr/0032-base-autocustodia-local.md), que muda a do [ADR 0030](docs/adr/0030-etiquetas-e-mapa-antes-do-ledger.md).

**Quem mediu:** "revisão" é a medição feita fora da sessão que escreveu este arquivo, em 21 ou 22/12/2026, e não repetida aqui. "Sessão" é a medição de 22/12/2026, com Node 22.24.0 e dados inventados, salvo indicação.

## Fatias

**A base (ADRs 0032 e 0033):**

1. **Registro e declaração, em Bitcoin:** lê as carteiras da pessoa, soma o mês, avisa e monta a DeCripto. Detalhada abaixo.
2. **Chaves, sem internet:** as ferramentas do Ian Coleman, refeitas com bibliotecas atuais, em parte auditadas, e conferidas contra as originais, numa página separada ([ADR 0033](docs/adr/0033-ferramentas-do-ian-coleman.md)). Criar carteira, conferir o backup, ver endereços e criar carteira nova com backup em partes (SLIP39).
3. **Primeira release:** registro, declaração e chaves num pacote que abre com dois cliques, para quem não usa terminal, com atestado de build (ADR 0015). Abre no navegador, não é app nativo. A página de chaves só entra se passar nas condições do ADR 0033; sem elas, saem só registro e declaração, e o README não promete chaves. Se o programa abrir o navegador sozinho e o código de uso único já tiver sido usado, ele avisa, encerra a sessão e gera outro segredo.
4. **Avisos por e-mail:** dois por mês, com servidor que guarda só o e-mail (ADR 0032).
5. **Ethereum e Tron,** no registro e nas chaves, com permuta e contrato inteligente.

**Depois da base:**

6. **Buscador com OKX e OFAC**, em Tron e Bitcoin, do download ao CSV que o mapa lê. Detalhada no fim deste arquivo.
7. **Listas pequenas e EVM:** Bitfinex, HTX, Bybit e Binance, com o EIP-55 e a dependência `@noble/hashes`. A Bybit põe vários endereços por célula. A da Binance vem de um endereço interno da página, que pode mudar sem aviso, e tem linhas guardadas por um custodiante de terceiro, que a etiqueta precisa citar.
8. **Etiquetas próprias:** arquivo local da pessoa, fora do repositório, com a mesma prova obrigatória.
9. **GraphSense:** YAML; pula o que vem do Etherscan, os pacotes de sanção (cópias velhas) e o que marca pessoas; conta uma vez as fontes que copiam a mesma origem.
10. **Mapa de rastreio:** lê o CSV do buscador. Antes, um ADR decide de onde vêm as transações.
11. **Motor:** soma zero, conta nunca negativa, PGlite e `atacar flexcoin` (sugestão da issue #40).
12. **Cadeia de hashes e verificador** (ADR 0027).
13. **Cenário da custodiante** (ADRs 0011, 0017 e 0028).
14. **Prova de reservas e verificador do cliente** (ADRs 0012 e 0018, [ADR 0031](docs/adr/0031-divisao-do-saldo-e-saidas.md)): saldo em 8 partes por cortes sorteados por igual, e carimbo do pacote no Bitcoin. O verificador nunca aceita quando há exceção (requisito em [`docs/prior-art.md`](docs/prior-art.md)).
15. **Museu dos colapsos e README final** (ADRs 0014 e 0015).
16. **Saídas da custodiante** (ADR 0031): DeCripto, Diário e Razão auxiliares para a ECD, com nome e CPF fora do ledger.
17. **Arquivo do Banco Central** (ADR 0031): parado até sair o formato novo da Res. BCB 629/2026.

**Sem fatia:** risco quântico, demonstração para advogados (com caso inventado), alertas, painel e meme coin.

O `Approved:` do topo aceita a ordem, a fatia 1 e os ADRs 0031, 0032 e 0033. Só libera o código da fatia 1. As propostas da fatia 6 e a dos ADRs 0025 e 0030 (etiqueta de sanção sem nome antes da pesquisa legal) esperam a linha `Approved:` da fatia 6.

## Fatia 1: registro e declaração, em Bitcoin

**Objetivo:** a pessoa cadastra os endereços públicos dela, vê as operações do mês com o valor em reais, explica cada uma e sai com o arquivo da DeCripto pronto para revisar, sem que nome ou CPF saia da máquina. O serviço da blockchain vê o IP e os endereços consultados e, por eles, saldo e valores.

**Primeiro passo, antes do resto.** Se algum item falhar, a fatia para e volta ao Enzo:
- registrar em [`docs/prior-art.md`](docs/prior-art.md) os [termos do mempool.space](https://mempool.space/terms-of-service) e a licença da PTAX (ODbL), e medir quantos pedidos o mempool.space aceita antes de barrar;
- conferir com um contador as dúvidas do ADR 0032. Sem resposta, o código segue, mas tudo sai marcado como rascunho: no nome do arquivo, no resumo e na tela, nunca dentro do `.txt`, para não quebrar o leiaute.

**Dois PRs de código, sob o mesmo `Approved:`:**
- **PR 1, registro:** critérios 1 a 8, 14 a 16, 18 a 20, 28 e 31 a 34. O que os critérios 4, 28 e 31 a 33 dizem da soma, do valor digitado, do mês `incompleta` e do mês já enviado é conferido no PR 2.
- **PR 2, declaração:** critérios 9 a 13, 17, 21 a 27, 29 e 30. Os critérios 3, 15 e 34 valem de novo para os campos, os pedidos e os arquivos novos.

### Como a pessoa usa

`reinhold abrir` (`open`) sobe uma página em `127.0.0.1` e mostra o link. Quatro telas:

1. **Carteiras:** nome e endereços, ou a chave pública estendida (`xpub`, `ypub`, `zpub`). Com endereço solto, a tela avisa: troco em endereço não cadastrado vai parecer pagamento.
2. **Mês:** as operações, a soma, o limite de R$ 35 mil e o prazo.
3. **Explicar:** o que foi cada operação e com quem.
4. **Declaração:** conferência, arquivo e resumo para digitar no formulário online.

### De onde vêm os dados

| Dado | Origem | Conferido em 22/12/2026 |
|---|---|---|
| Transações | `mempool.space`, API no formato Esplora. A pessoa pode trocar pelo servidor dela (Esplora ou mempool próprio; o Bitcoin Core sozinho não responde nesse formato); o preço continua vindo do mempool.space | Respondeu sem chave; o formato traz 25 transações por página. O mempool próprio ligado a um servidor Electrum traz 10, pelo [código dele](https://github.com/mempool/mempool/blob/master/backend/src/api/bitcoin/electrum-api.ts) lido em 23/12/2026 |
| Preço em dólar | `mempool.space`, histórico de preços; vale o da hora do bloco | Respondeu para 1/7/2026: US$ 58.877. O histórico inteiro vem numa resposta só (1,1 MB, um preço por hora em julho, outubro e dezembro de 2026). Em reais, não respondeu |
| Dólar em reais | PTAX de fechamento, venda, do Banco Central (`olinda.bcb.gov.br`) | Respondeu para 1/7/2026: R$ 5,1950. Dados abertos, licença ODbL |

- **Conversão:** preço em dólar vezes a PTAX de venda da data da operação, como manda o art. 11 da IN. Em dia sem PTAX, usa a do dia útil anterior e avisa: a IN não trata desse caso. Dia cuja PTAX ainda não saiu conta como falta de preço.
- **Os pedidos de preço não dizem o dia nem a hora da operação:** o programa baixa o histórico inteiro de preços, sem dizer a hora procurada, e a PTAX do mês inteiro com os 10 dias anteriores. O Banco Central vê o IP e o mês. Se o histórico não tiver a hora do bloco, é falta de preço.
- **Centavos:** cada operação é arredondada ao centavo mais próximo, meio para cima, e a soma usa os valores já arredondados, os mesmos do arquivo. A conta é decimal, não em ponto flutuante. Operação que daria R$ 0,00 fica fora do arquivo, que não aceita zero, e aparece no resumo.
- **Por que não a Binance:** ela tem o par em reais, mas os [termos dos dados](https://github.com/binance/binance-public-data/blob/master/TERMS_AND_CONDITIONS.md) (versão 1.1, item 3) só permitem uso não comercial, e o Reinhold precisa poder ser vendido. Na hora testada, o preço dela ficou 0,7% acima do nosso.
- **Preço:** a IN aceita cotação de site especializado para transferência (art. 10, § 4º), e o campo `AvaliacaoAlternativaValor` sai com o código 2. Ele é o campo 9 em `0350`, `0450` e `0750` e o campo 8 em `0550` e `0650`. Se a pessoa trocar o preço nesses registros, ela escolhe 2 (cotação de outro site), 3 (avaliação mais recente) ou 4 (estimativa razoável). Em compra e venda vale o que foi pago de verdade (§ 1º), e a pessoa digita. Todo preço pode ser trocado, e fica marcado quem o informou.
- **Data:** a do bloco, no horário de Brasília.
- **Confirmações:** só entra transação com 6 ou mais. As outras aparecem como "aguardando". A cada leitura, as transações já lidas daquele endereço são conferidas de novo; a que sumiu ou mudou de bloco é avisada. A que já está na soma e aparece em outro bloco com menos de 6 confirmações continua no mês antigo, que fica `incompleta`, até ter 6 no bloco novo. **Sumir** é ter tido bloco e não vir mais com bloco, venha sem bloco ou não venha, numa leitura inteira de um serviço que já chegou à altura desse bloco. O mês dela, qualquer que seja, fica `incompleta` até ela voltar a ter bloco ou a pessoa confirmar que não existe mais, e a que já estava na soma continua nela até lá. Se voltar com bloco depois da confirmação, vale de novo, e a confirmação deixa de valer: se sumir outra vez, precisa de outra. A confirmação fica guardada com a data, e a pessoa pode desfazer: a pendência volta, e a operação que estava na soma volta a ela. Num serviço que ainda não chegou a essa altura, a transação que vem sem bloco, ou não vem, fica como estava, na soma ou aguardando, e a tela diz que ele está atrasado. A que já está na soma também não sai dela só porque um serviço atrasado mostra menos de 6 confirmações para o mesmo bloco.
- **Leitura inteira:** um endereço só conta como lido por inteiro quando o número de transações confirmadas diferentes que chegaram bate com o total que o serviço informa para ele. O tamanho da página não diz que acabou. Se não bater, o programa lê de novo; se continuar sem bater, essa leitura não vale, e o que já tinha sido lido fica como estava. Uma `xpub` só conta como lida por inteiro quando todos os endereços dela contam na mesma leitura. Se um não contar, nada dessa leitura da `xpub` vale, e a tela diz qual não foi lida: sem isso, troco em endereço ainda não lido pareceria pagamento. Para fechar o mês e para dizer que uma transação sumiu, vale o último bloco que o serviço mostrava quando a leitura começou, e só se ele já entrou no histórico dos endereços. O programa confere isso antes de ler os endereços da pessoa: pega uma transação desse bloco e vê se ela aparece, com esse mesmo bloco, no histórico de um endereço que recebeu nela. Se não aparecer, espera e tenta de novo. Se continuar sem aparecer, o que chegou entra e as confirmações contam pela altura mostrada, mas a leitura não fecha mês nem diz que algo sumiu.
- **`xpub`:** os endereços são calculados na máquina, e a `xpub` nunca é enviada. Isso não esconde a carteira: o serviço recebe todos os endereços calculados, inclusive os sem uso (20 por ramo e tipo, até 160 por `xpub`), e pode ligá-los à mesma pessoa. A tela pede confirmação antes da primeira consulta. Ela vale por carteira e por serviço: juntar endereço ou `xpub`, ou trocar o nó pelo mempool.space, pede outra. Atualizar o que já foi aceito não pede. Quem não aceita pode usar o próprio nó ou só ver o que já foi lido.
- **Aviso no cadastro da `xpub`:** junto com a chave privada de um único endereço, ela permite mover a conta inteira (ADR 0033).
- **Tipo da `xpub`:** ela serve a endereços `1…` e `bc1p…`, e algumas carteiras a usam em todos. O programa procura nos quatro tipos e mostra em quais achou uso. São lidos o ramo de recebimento e o de troco, e cada um para depois de 20 endereços seguidos sem uso. A tela diz que carteira que pulou mais de 20 pode ficar incompleta. Se não achar uso em nenhum tipo, avisa com destaque, e o mês fica `incompleta` até a pessoa responder "é nova, sem uso". Dependências: `@scure/bip32` e `@scure/btc-signer` (MIT).

### Como uma transação vira operação

Cada endereço pertence a uma carteira só:
- se uma `xpub` contém um endereço já cadastrado solto, na hora do cadastro ou numa leitura posterior, ele passa para a carteira da `xpub`. As operações são refeitas, e as respostas das que continuam iguais ficam. Em qualquer mudança de cadastro, ou leitura que ache endereço novo de uma `xpub`, a resposta e o valor digitado deixam de valer se a operação mudar de quantidade em bitcoin, de tipo (entrada, saída ou transferência) ou de endereço (os da pessoa que receberam, numa entrada; o de destino, numa saída ou transferência), ou se mudarem os endereços da pessoa que participam de uma transação que estava em `precisa_revisar`, ou que passa a estar, mesmo já respondida, ou se a transação entrar em `precisa_revisar` ou sair dela. A tela pergunta de novo o que ainda precisar e mostra a resposta antiga. O que a pessoa digitou fica guardado, e só volta a valer sozinho se a operação voltar a ser igual. Se a soma de um mês mudar, a tela diz qual mês e quanto mudou;
- uma segunda chave pública que gera os mesmos endereços é recusada, com o motivo;
- a pessoa pode mover ou remover endereço e carteira. Antes, a tela lista os meses que mudam. Pôr dois endereços na mesma carteira faz o que um manda ao outro virar troco e sair da soma: a tela diz isso, e o valor aparece ao lado dela. Remover é dizer **"nunca foi meu"**, para endereço ou chave de outra pessoa, cadastrado por engano:
  - Sai da soma tudo o que só entrou por causa dele, e as outras operações são refeitas. Transação que também gasta ou recebe em outro endereço da pessoa fica, refeita pela tabela abaixo. Endereço que uma `xpub` cadastrada calcula não se move nem sai sozinho: a tela recusa e explica. Quando a `xpub` sai, o que a pessoa cadastrou solto, ou marcou como troco, antes ou depois de a `xpub` passar a calculá-lo, fica: volta para a carteira em que a pessoa o cadastrou, antes ou depois da `xpub`, e continua sendo lido. Remover uma carteira tira também os endereços soltos dela que uma `xpub` calcula: eles perdem essa marca e saem quando a `xpub` sair. Antes do clique, a tela lista esses endereços. Cadastrar solto um endereço que a `xpub` já calcula não muda a carteira dele, mas o registro guarda que a pessoa o cadastrou.
  - No clique, a tela avisa: use só se o endereço não é seu; se é seu, os pagamentos dele deixam de contar, e o mês pode parecer abaixo do limite. Se o serviço parou de responder, troque de serviço.
  - O que já foi enviado não é alterado: a tela avisa que o mês mudou e sugere conferir e retificar.
- endereço da pessoa não tem opção de parar de ler. Enquanto está cadastrado, ele é lido, e os meses esperam por ele: parar de ler um endereço que ainda pode receber ou pagar faria a tela dizer "não passou" sem saber;
- apagar os dados do disco é outra ação, com aviso: apaga o registro inteiro, que não volta sem cópia de segurança, e não desfaz o que o serviço já viu. O `.txt`, o resumo e o `.ics` ficam, e a tela diz onde estão e que podem ter CPF.

| Na transação | Vira |
|---|---|
| Nenhuma entrada é da pessoa; alguma saída é | Uma entrada, com a soma recebida por carteira |
| Todas as entradas são de uma só carteira da pessoa | Cada saída segue as três linhas abaixo |
| → volta para a mesma carteira | Troco: não é operação |
| → vai para outra carteira dela | Transferência entre carteiras próprias |
| → vai para qualquer outro destino | Uma saída para cada destino. A pessoa pode marcar "é meu troco": o endereço entra na carteira, e a operação sai da soma. Ela pode desfazer, e desfazer vale como "nunca foi meu"; se uma `xpub` dela calcula o endereço, a tela recusa e explica |
| Todas as entradas são da pessoa, de duas ou mais carteiras | `precisa_revisar`: a tela mostra quanto cada carteira ganhou ou perdeu e cada destino de fora, e ela diz o que foi. Depois da resposta, cada destino de fora conta como uma saída, e o que cada carteira dela ganhou, já descontado o que ela pôs na transação, conta como transferência entre carteiras próprias |
| Só parte das entradas é da pessoa, mesmo que de duas ou mais carteiras dela | `precisa_revisar`: a tela mostra quanto cada carteira dela ganhou ou perdeu. Ela digita o valor do que foi com gente de fora, e o programa não o calcula. Depois da resposta, conta também, como transferência entre carteiras próprias, o menor entre o total que saiu das carteiras dela que perderam e o total que entrou nas que ganharam. Na soma com as transferências, a transação nunca conta menos do que contaria com "não sabe dizer", na linha abaixo, mesmo em compra ou venda; só o que ela disser que foi para corretora brasileira, ou veio dela, sai também desse mínimo e aparece ao lado da soma. Esse mínimo vale só para a soma: no arquivo vai o valor que ela digitou |
| → em `precisa_revisar`, ela não sabe dizer | Pode tirar do arquivo, e sai no resumo como **não declarada**. Na soma sem transferências próprias, conta o que as carteiras dela ganharam ou perderam juntas. Na soma com elas, conta o maior entre o total que saiu das carteiras que perderam e o total que entrou nas que ganharam |
| Saída de valor zero, como `OP_RETURN` | Não é operação |

### O que a pessoa responde e o que sai

| Resposta | Registro da DeCripto |
|---|---|
| Comprei ou vendi, direto com alguém | `0110` ou `0120` |
| Recebi: pagamento, mineração, airdrop, staking, empréstimo, garantia devolvida, outro, não sei | `0350`, com o código da tabela 2.5.3 |
| Recebi de carteira minha que não está cadastrada | Fora do arquivo. Conta só na soma com as transferências próprias, e a tela pede para cadastrar a carteira |
| Enviei: pagamento de empréstimo, compra de bem ou serviço, garantia, outro, não sei | `0450`, com o código da tabela 2.5.4 |
| Paguei bem ou serviço acima de US$ 50 mil | `0550`, escolhido pelo programa a partir do valor |
| Enviei para carteira de alguém, ou minha | `0650` |
| Perdi | `0750`, com a descrição da perda, que é obrigatória |
| Perdi a frase ou o acesso à carteira | Não há transação, então o programa não vê. A tela diz que a norma conta como perda (IN, anexo I, item 30): some você ao mês e, se passar do limite, declare no formulário online até DD/MM |
| Veio de corretora estrangeira ou foi para ela | Fora deste arquivo: a norma pede outro leiaute, com os dados da corretora (capítulo 5). Conta na soma, e o resumo a lista como **não declarada aqui** |
| Troquei por outra cripto, ou usei contrato inteligente | Fora do arquivo até a fatia 5. Conta na soma, e o resumo a lista como **não declarada aqui** |
| Veio de corretora brasileira, foi para ela ou foi feita nela | Fora: a corretora informa (dúvida para o contador). A tela explica: brasileira é a residente no Brasil. A de fora continua estrangeira, mesmo com site `.br` ou PIX. Na dúvida, "corretora estrangeira", que conta na soma |

- **Compra de bem ou serviço é o código 3.** A tabela 2.5.4 do manual 2.0 foi corrigida para 3, mas o exemplo do item 6.6 ainda usa 4, que hoje é garantia. Vale a tabela.
- **"Não declarada aqui"** vem com o aviso da multa e o caminho do formulário online da Receita. O texto é: "se o seu mês passar do limite, esta também entra na declaração, até DD/MM; o Reinhold ainda não monta esse registro". Se há arquivo no mesmo mês, avisa que não sabemos se o formulário soma ou substitui (ADR 0032): perguntar a um contador antes de enviar os dois.
- "Não sei" é resposta válida, porque a norma tem o tipo "desconhecidas". Quem está do outro lado continua obrigatório no leiaute; se faltar, o mês conta como `incompleta`: o arquivo não sai, e o resumo sai com a lista do que falta. Para um desconhecido não travar o mês inteiro, a pessoa pode tirar a operação do arquivo de propósito: o resumo a lista como **não declarada**, com o aviso da multa. Ela continua na soma.

### Soma e aviso

- **Meses antes de julho de 2026** aparecem só no registro, sem limite nem arquivo. A tela diz que até 30/6/2026 valia a IN 1.888, com outro limite, e que o Reinhold não cuida dela.
- A soma usa as operações feitas sem prestadora brasileira. Ela aparece com e sem as transferências entre carteiras próprias.
- **Acima de R$ 35.000,00** em qualquer uma das duas: "Pela soma que o Reinhold vê, o seu mês passou do limite. Confira e declare até DD/MM." Se só passa contando operação sem resposta, o texto é "pode ter passado: explique as operações até DD/MM". Com o prazo vencido, diz que venceu e que há multa por atraso.
- **Até o limite:** "O que o Reinhold vê não passou do limite. Corretora estrangeira e outras carteiras também contam."
- **A soma fica `incompleta`**, e a tela nunca diz que não passou, quando: não há nenhum endereço nem `xpub` cadastrado; falta resposta, ou falta preço em operação, em valor da lista ao lado da soma (menos o de transação que nunca teve bloco) ou em transação com entrada de outra pessoa, mesmo com valor digitado (a pessoa pode digitar o preço); há transação do mês aguardando ou em `precisa_revisar`; o mês ainda não fechou; uma transação do mês sumiu, e a pessoa ainda não confirmou que ela não existe mais; algum endereço ou `xpub` não foi lido por inteiro depois do fim do mês, com o serviço já mostrando 6 blocos de hora posterior a ele; uma `xpub` sem nenhum uso ainda não foi confirmada como nova; ou falta campo obrigatório, ou há documento inválido, em operação que vai para o arquivo. Se o que já tem preço passa do limite, o aviso sai mesmo assim. Enquanto uma transação em `precisa_revisar` espera resposta, ela conta nas duas somas como na linha "ela não sabe dizer", ou pelo valor que a pessoa já digitou, se for maior, e vale para ela o texto da operação sem resposta. Antes de dizer "não passou", o programa refaz a conta do zero, por outro caminho, a partir das transações lidas: todo valor do mês que entrou ou saiu de endereço cadastrado, hoje ou antes, tem de estar na soma, na lista abaixo ou numa das exceções dela. Se faltar algum, a tela diz "pode ter passado" e mostra a transação.
- **Com o mês `incompleta`, o `.txt` não sai, mas o resumo sai,** marcado INCOMPLETO: as operações prontas na ordem do formulário, o que falta, o prazo e o caminho do formulário online. Assim, ninguém perde o prazo porque o serviço caiu: a pessoa pode declarar à mão e retificar depois (art. 15; dúvida para o contador).
- **Aguardando, de que mês:** transação com bloco e menos de 6 confirmações é do mês do bloco. A que nunca teve bloco, ou que está sem bloco enquanto vale a confirmação de que não existe mais, só aparece no mês corrente e não trava mês fechado.
- **O que ficou fora aparece ao lado da soma,** inclusive no texto "não passou": quanto foi para corretora brasileira ou veio dela (dúvida para o contador), quanto uma carteira mandou para outro endereço dela mesma, seja marcado como troco, cadastrado junto ou movido para ela (todas as transações do mês, não só a que a pessoa marcou, inclusive as pagas também por outra carteira ou por outra pessoa: nessas, conta o que voltou para cada carteira que pagou, até o valor que ela pôs; não conta quando uma mesma `xpub` cadastrada calcula todos os endereços que pagaram e o que recebeu, nem quando o único endereço que pagou é o que recebeu), quanto deu zero real, a perda de acesso que ela informou, quanto veio de carteira dela não cadastrada, cuja saída não está no arquivo, quanto o valor que ela digitou ficou abaixo do calculado, em operação comum, quanto, por "nunca foi meu", deixou de aparecer tanto na soma quanto no resto desta lista, inclusive o que estava aguardando ou em `precisa_revisar` sem resposta (recalculado por transação: o que ela mostraria se nada tivesse saído, contando os endereços de uma `xpub` que saiu como soltos, menos o que mostra hoje), e quanto ela confirmou que não existe mais. Esses dois aparecem no mês do último bloco que o programa viu na transação; a que nunca teve bloco aparece em bitcoin, do mês em que foi vista em diante. Valor desta lista sem preço também aparece em bitcoin. Cadastrar, mover ou remover endereço ou carteira nunca faz um valor sumir da soma e desta lista ao mesmo tempo; as únicas exceções são o troco dentro de uma mesma `xpub` cadastrada, a taxa paga à rede, o centavo do arredondamento e a diferença entre o valor digitado e o calculado, na operação que virou troco ou transferência ou que voltou a esperar resposta. O resumo repete essa lista.
- **Prazo:** último dia de segunda a sexta do mês seguinte que não é feriado nacional. Em dúvida, usa o dia anterior.
- **Calendário:** arquivo `.ics` com dois lembretes por mês, sem valor nem carteira no texto.

### O arquivo

- CPF e CNPJ têm o dígito verificador conferido. O programa avisa, e com documento inválido o mês conta como `incompleta`: sai só o resumo. CNPJ com letras existe desde julho de 2026, mas o manual descreve o campo como número: é aceito no registro, e a operação sai como "não declarada aqui" até o contador responder.
- Leiaute do capítulo 6 do manual 2.0: UTF-8, campos com `|`, linha com CR e LF, vírgula decimal, data `ddmmaaaa`. O código recusa `|`, apóstrofo e caractere de controle nos textos.
- Sai com `.txt`, um resumo legível na mesma ordem e um SHA-256. Permissão só do dono.
- O nome do arquivo e a tela dizem a versão do manual. O Reinhold não envia e não pede senha do gov.br.
- **Arquivo parcial:** a tela do arquivo e a marca "enviei" mostram quantas operações do mês não estão nele e quanto somam. Se nenhuma entra, não sai `.txt` vazio, só o resumo.
- Depois de enviar, a pessoa marca "enviei em DD/MM". Se uma operação desse mês mudar, aparecer ou sumir, a tela sugere conferir e retificar (art. 15).

### Segurança

- **Chave colada por engano:** a página confere antes de enviar ao programa, e o programa confere de novo antes de gravar, em todo campo de texto. São recusados: qualquer trecho de 12 palavras seguidas, sem contar números e pontuação, em que a maioria esteja numa lista BIP39 (qualquer idioma) ou SLIP39, `xprv` e parentes, chave WIF, chave BIP38 e 64 dígitos hexadecimais. O texto não aparece em erro nem em log. O identificador de uma transação também tem 64 dígitos: a mensagem explica isso, e a regra não vale para a resposta do provedor. É uma rede de proteção, não garantia.
- **Página local:** só em `127.0.0.1`, com segredo sorteado no link. Confere `Host` e `Origin`, sem CORS, e a política de conteúdo só permite a própria página. Assim, outro site aberto no navegador não lê o registro.
  - O segredo e a porta são novos a cada execução. O segredo vem depois do `#`, sai da barra ao abrir e nunca vai em cookie; a comparação leva tempo constante e a página não envia `Referer`.
  - O navegador não envia o que vem depois do `#`. Por isso, a página inicial e os arquivos fixos dela abrem sem o segredo e não têm dado nenhum. Todo pedido de dado o exige, em cabeçalho, nunca na URL. Recarregar a página perde o segredo: a tela pede para abrir de novo o link do terminal.
  - Toda escrita exige `Origin` correto, e escrita sem `Origin` é recusada. As escritas usam `fetch` no modo `cors`, não formulário comum, que sem `Referer` mandaria `Origin: null`. Nenhum GET muda dado.
  - O link é mostrado no terminal. Se um dia o programa abrir o navegador sozinho, usa um código de uso único, porque outro usuário do computador pode ver a linha de comando.
  - Extensão do navegador e outro programa do mesmo usuário ficam fora dessa proteção.
- **Rede:** só o programa fala com fora, só com os dois serviços da tabela, por HTTPS, ou com o nó que a pessoa configurou. HTTP sem cifra só vale para o nó, e só na própria máquina ou na rede local. Redirecionamento é recusado.
  - "Local" é decidido pelo IP, não pelo nome: `127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `::1` e `fc00::/7`. IPv4 dentro de IPv6 é convertido antes. Se o nome der vários IPs, todos precisam ser locais, e a conexão usa o IP conferido, sem proxy. Usuário e senha não vão por HTTP. VPN com IP privado passa sem ser notada; `.onion` fica para depois.
  - A tela avisa que quem está na mesma rede pode ver e mudar as respostas: fora de casa, não use.
  - Com nó configurado, endereço e transação nunca vão ao mempool.space, nem quando o nó falha.
- **Pasta:** `~/.reinhold/registro/`, só do dono, com gravação atômica. **Só uma execução abre o registro por vez:** a trava é criada de forma exclusiva, antes de ler o registro. A segunda avisa, diz como fechar a primeira, não abre e não grava. Ao fechar, o programa solta a própria trava. A de outra execução ele só remove se o processo que a criou não existe mais, nunca pela idade, e se duas acharem a mesma trava morta, só uma abre. Na dúvida, não abre e explica como soltar a trava sem apagar o registro. Antes de cada gravação, confere que a trava ainda é a dele; se não for, não grava e avisa. A trava não é arquivo do registro nem arquivo alheio: pasta só com ela conta como vazia. **Não é cifrada:** a tela diz isso, recomenda o disco cifrado do sistema, lembra que o backup do computador copia a pasta e ensina a apagar. **Se um arquivo do registro estiver cortado, ilegível ou faltando,** o programa não abre o registro, não grava por cima e diz qual arquivo está com problema. O `.txt`, o resumo, o `.ics` e arquivo alheio não são arquivos do registro. No Windows, a permissão "só do dono" não vale. O `.txt` é gravado pelo programa, não baixado pelo navegador.
- **O provedor pode mentir.** O registro guarda a resposta e a origem. Conferir com um segundo serviço fica para depois.

### Critérios de aceite

1. Endereço válido dos quatro tipos do Bitcoin é aceito; inválido ou de outra rede é recusado com o motivo.
2. As chaves públicas dos vetores dos BIPs 84 e 86 geram os endereços publicados. O BIP44 não tem vetor de endereço e o do BIP49 é da rede de teste: para esses, valores gerados pela ferramenta original, com a origem registrada. Uma `xpub` de carteira `bc1p…` acha as operações dela.
3. Cada formato da lista de recusa, em cada campo de texto, é barrado na página sem pedido ao programa, e barrado no programa se chegar direto a ele. Nenhum arquivo ou log contém o texto.
4. Carteira com mais de 25 transações vem inteira, com páginas de 25 e de 10; página repetida não duplica operação. Se o serviço informa 12 transações e só 10 chegam, essa leitura não vale; se era a primeira depois do fim do mês, a tela não diz "não passou". Se um endereço de uma `xpub` não bate e os outros batem, nada dessa leitura entra.
5. Troco não vira operação. Uma transação com três destinos vira três saídas.
6. Por carteira, sem as transações em `precisa_revisar`: o que entrou, menos o que saiu, menos as taxas, é igual à diferença de saldo, em satoshi exato. Transação aguardando ou sumida fica fora dos dois lados, e troco não entra na conta. Exemplo: a transação gasta 100.000 da carteira, paga 30.000, troco 69.000, taxa 1.000; a diferença é −31.000.
7. Transação com entradas de outra pessoa fica em `precisa_revisar`.
8. Sem internet, a tela abre com o que já foi lido e a data da última leitura.
9. R$ 35.000,00 não passa do limite; R$ 35.000,01 passa.
10. Cada motivo de soma `incompleta` impede o texto "não passou". Inclui preço sem a hora do bloco no histórico, a última leitura feita antes do fim do mês, com a tela aberta depois sem internet, o nó que responde, mas parou antes do fim do mês, a leitura que começou antes do fim do mês e acabou depois, e o registro sem nenhum endereço. Com R$ 40.000,00 já somados e outra operação sem preço, o aviso de que passou sai. Se a1 manda bitcoin a a2, da mesma carteira, numa hora sem preço, o mês fica `incompleta`, e a lista mostra o valor em bitcoin. Num teste que tira de propósito uma transação da soma e da lista, a tela diz "pode ter passado" e mostra qual é.
11. Cada registro gerado bate, campo a campo, com um exemplo escrito à mão a partir das tabelas do manual. Compra de bem ou serviço sai com o código 3.
12. Transação às 23h59 e às 00h01 de Brasília cai no dia e no mês certos.
13. O prazo de novembro de 2026 é 30/12/2026, e o de dezembro é 29/1/2027.
14. Pedido com outro `Host` ou outro `Origin` recebe recusa. Sem o segredo, só saem os arquivos fixos da página, sem dado nenhum; todo pedido de dado ou de escrita é recusado. Escrita com o segredo certo e sem `Origin` também.
15. Fora os dois serviços e o nó configurado, nenhum pedido sai da máquina, conferido por um servidor de teste. Com nó, nenhum endereço ou transação vai ao mempool.space, mesmo com o nó fora do ar. HTTP é recusado para IP público, `0.0.0.0`, `169.254.0.0/16`, `100.64.0.0/10` e `fe80::/10`, para nome que aponta para ele e para nome que muda de IP entre a conferência e a conexão. O pedido de preço não leva hora.
16. Mineração vem sem a origem da entrada, e isso é aceito. Fora esse caso, a resposta do provedor com campo faltando, valor negativo ou JSON cortado é recusada e não muda o que estava guardado.
17. O arquivo não sai com campo obrigatório vazio, e a tela lista o que falta.
18. Uma transferência entre carteiras próprias aparece uma vez, com a taxa só na carteira que enviou.
19. Troco em endereço não cadastrado deixa de ser operação quando a pessoa marca "é meu troco", e volta quando ela desfaz. Entradas de duas carteiras próprias ficam em `precisa_revisar`. `OP_RETURN` de valor zero não vira operação.
20. Antes da primeira consulta de cada carteira em cada serviço, a tela diz que ele vai ver IP, endereços, saldo e valores, e espera a confirmação. Sem ela, nenhum pedido sai. Tirar o nó próprio pede outra.
21. Junho de 2026 não tem limite nem arquivo, só a nota da regra antiga; julho de 2026 tem.
22. O `.ics` não traz valor nem carteira. No envio a carteira própria (`0650`), o campo 8 é o código da avaliação e o campo 9 é o tipo de documento da pessoa.
23. Um envio de R$ 300 mil a corretora brasileira não entra na soma, e a tela mostra esse valor ao lado de "não passou". Vale igual se um estranho pagou uma parte da mesma transação. O valor marcado como troco e a perda de acesso informada também aparecem. Se R$ 1 mil e R$ 40 mil foram da mesma carteira para o mesmo endereço e a pessoa marca só o primeiro, a tela mostra R$ 41 mil como troco. Se a1 e a2 são endereços soltos de carteiras diferentes, a1 manda R$ 40 mil para a2 e a pessoa move a2 para a carteira de a1, a soma cai, e a tela mostra os R$ 40 mil ao lado de "não passou". Vale igual se os dois foram cadastrados juntos desde o começo. Vale também se a2 pagou uma parte da mesma transação. Se outra carteira dela pagou R$ 1 mil dos R$ 40 mil, esse R$ 1 mil conta na soma, e R$ 39 mil aparecem ao lado. Troco em que uma mesma `xpub` calcula todos os endereços não aparece ao lado. Um envio igual a corretora de fora que aceita PIX entra na soma.
24. Duas operações de R$ 20 mil, uma tirada do arquivo: a soma é R$ 40 mil, o aviso sai, e o resumo lista a tirada como não declarada.
25. Um recebimento de carteira própria não cadastrada não vira `0350` e só conta na soma com as transferências próprias. Se a carteira é cadastrada depois, a operação aparece uma vez só, como `0650`.
26. Um saque de R$ 60 mil de corretora estrangeira e uma troca de R$ 46 mil por outra cripto não geram registro no arquivo, contam na soma e saem no resumo como "não declarada aqui". Se o mês só tem essas, não sai `.txt`.
27. Com o mês `incompleta`, por qualquer motivo da lista, o `.txt` não sai e o resumo sai marcado INCOMPLETO, com as operações prontas, o que falta, o prazo e o formulário online. Uma transação que nunca teve bloco não deixa `incompleta` um mês já fechado; quando confirma, entra no mês do bloco.
28. O mesmo endereço, solto e dentro de uma `xpub`, não conta duas vezes. Cadastrado solto antes e pela `xpub` depois, o troco continua troco e não vira transferência. Se uma compra pagou R$ 10 mil a a1 e R$ 40 mil a a2, só a1 estava cadastrado, a pessoa digitou R$ 10 mil e depois cadastra a `xpub` que calcula os dois, a operação passa a ser de R$ 50 mil, os R$ 10 mil deixam de valer, e até a nova resposta a tela não diz "não passou". Vale igual se é uma leitura posterior da `xpub` que acha a2, ou se a transação tem entrada de outra pessoa, ela digitou R$ 10 mil por a1 e depois cadastra a3, que pagou R$ 40 mil na mesma transação. Se ela desfaz o cadastro, a resposta antiga volta a valer. Se a mesma transação paga R$ 40 mil a a1 e R$ 40 mil a a2, ela responde "corretora brasileira" só com a1 cadastrado, depois cadastra a2 na mesma carteira e diz que a1 nunca foi dela, os R$ 40 mil de a2 ficam sem resposta, e a tela não diz "não passou". Mover um endereço que a `xpub` calcula é recusado, e ler de novo sem dado novo não muda a soma.
29. Com uma operação no arquivo e outra fora, a marca "enviei" mostra que falta uma e quanto ela vale.
30. Transação em `precisa_revisar` sem resposta já conta na soma. Exemplo: a1 e a2, na mesma carteira, pagam juntos R$ 40 mil a alguém, e a tela diz que passou; se a pessoa move a2 para outra carteira, os R$ 40 mil continuam na soma, e a tela diz que passou ou que pode ter passado. Se só a1 é dela, um estranho paga o resto, ela não responde e diz que a1 nunca foi dela, o que saiu de a1 aparece ao lado como "nunca foi meu". Transação em `precisa_revisar` que a pessoa tira do arquivo deixa de travar o mês e sai como não declarada. Exemplo: A e B, com 0,1 BTC cada, mandam 0,1999 BTC para C, tudo da pessoa. Uma soma conta só a taxa de 0,0001 BTC; a outra conta 0,2 BTC, e o aviso sai se passar do limite. Com resposta, nada some: se A põe R$ 20 mil e B põe R$ 25 mil, R$ 5 mil vão a uma loja e R$ 40 mil a C, também dela, e ela responde que os R$ 5 mil foram compra, a soma com as transferências é R$ 45 mil, sem contar a taxa. Se A põe R$ 1 mil, B põe R$ 40 mil e A recebe os R$ 41 mil, essa soma conta os R$ 40 mil que A ganhou, e só R$ 1 mil aparece ao lado. Se A põe R$ 39 mil, um estranho põe R$ 1 mil, C, também dela, recebe os R$ 40 mil e ela digita R$ 1 mil, a soma com as transferências é R$ 40 mil. Se A põe R$ 30 mil e um estranho põe R$ 15 mil, R$ 40 mil vão a C e R$ 5 mil a uma loja, e ela digita R$ 5 mil, essa soma também é R$ 40 mil, a mesma de "não sabe dizer".
31. Endereço cadastrado continua sendo lido, mesmo vazio, e a tela não oferece parar. Exemplo: em 5/12, a pessoa marca como troco um destino de novembro que, em 20/11, pagou R$ 40 mil a alguém. O endereço é lido, os R$ 40 mil entram em novembro, e até essa leitura a tela não diz "não passou".
32. "Nunca foi meu" tira da soma tudo o que só veio daquele endereço. Exemplo: a pessoa marca como troco o endereço de uma corretora, o programa lê as transações da corretora, e ela desfaz: o pagamento volta a ser operação, e as da corretora saem. Transação que também passa por outro endereço dela fica: se ela paga R$ 40 mil a alguém e R$ 1 mil a um endereço que depois diz que nunca foi dela, os R$ 41 mil contam como saída. Se ela cadastra um endereço solto, depois uma `xpub` que o contém, e diz que a `xpub` nunca foi dela, o endereço solto volta para a carteira de antes, e as operações dele ficam na soma. O mesmo vale se ela cadastra o endereço solto depois da `xpub`, mesmo que ele ainda não tenha sido lido: a tela não diz "não passou" sem ler esse endereço. O valor que saiu aparece ao lado da soma. Vale também para o que já estava só ao lado dela: se a1 e a2 estão na mesma carteira, a1 mandou R$ 40 mil a a2 e a pessoa remove a carteira inteira, os R$ 40 mil aparecem como "nunca foi meu". Se ela remove só a2, os R$ 40 mil voltam à soma e não aparecem como "nunca foi meu". Num mês já enviado, o `.txt` gerado não muda, e a tela sugere conferir e retificar.
33. Uma operação de R$ 40 mil já lida some da resposta seguinte: ela continua na soma, e o mês fica `incompleta`. Se a transação volta com bloco, ou se a pessoa confirma que ela não existe mais, essa pendência acaba; no segundo caso, a operação sai da soma, e volta se a transação reaparecer com bloco e 6 confirmações; se sumir outra vez, a pendência volta, e só outra confirmação a encerra. Antes da confirmação, voltar sem bloco é o mesmo que sumir. O valor confirmado como inexistente aparece ao lado da soma, e desfazer a confirmação traz de volta a pendência e o valor à soma. Uma leitura que não é inteira, ou de um nó que ainda não chegou ao bloco dela, não muda a soma. Exemplo: novembro passou do limite com um envio de R$ 40 mil em bloco de 30/11, mais R$ 1 mil; a pessoa troca para o nó dela, parado antes desse bloco, que mostra o envio sem bloco: a soma continua R$ 41 mil, e a tela não diz "não passou".
34. Com qualquer arquivo do registro cortado no meio, vazio, com conteúdo ilegível ou apagado, o programa não abre o registro e diz qual arquivo é, e o conteúdo dos arquivos que estão na pasta continua igual, byte a byte. Com o registro já aberto, um segundo `reinhold abrir` avisa e não muda nenhum arquivo; se o primeiro morreu sem fechar, o seguinte abre, e de dois abertos juntos só um abre. Trava trocada ou apagada com o programa aberto impede a gravação seguinte. Trava vazia, ou com o número de um processo que hoje é outro programa, não faz o registro contar como estragado, e a tela diz como soltá-la. Pasta que não existe ou não tem arquivo nenhum abre como registro novo; se só sobrou `.txt`, resumo, `.ics` ou arquivo alheio, a tela diz que não achou o registro, lembra da cópia de segurança e só cria outro se a pessoa pedir.

### O que entra junto com o código

`package.json` com `engines` (Node 22), lockfile, conferência de tipos, job de teste no CI, CodeQL de JavaScript, `docs/third-party.md` com cada pacote e as ameaças do registro no `THREAT_MODEL.md`. Textos em português e inglês (ADR 0018).

### Fora desta fatia

Imposto e ganho de capital, custo de compra, corretora estrangeira (capítulo 5 do manual), Lightning, outras redes, e-mail, chaves, parar de ler um endereço da pessoa, envio à Receita e programa com instalador.

### Como verificar

- `npm ci && npm test`, com carteiras, preços e pessoas inventados e servidor local. CPF e CNPJ de teste têm dígito inválido: os testes passam à biblioteca um conferidor próprio, por parâmetro, nunca por opção do comando ou variável de ambiente. O conferidor de verdade é testado à parte.
- À mão, uma vez, fora do repositório, com uma carteira de verdade. Para o PR vão só contagens, nunca endereço, valor ou nome.
- O arquivo aberto no programa da Receita, se ele permitir validar sem enviar. Não sabemos se permite.
- `scripts/verify origin/main` com código 0.
- **Pronto** só quando o Enzo usar e aceitar o resultado.

## Regras de todas as fatias de etiqueta

- **Níveis:** dizem de onde veio o arquivo, não se a etiqueta é verdadeira. **A**, a própria corretora publicou; **B**, base curada com fonte em cada registro; **C**, inferida ou da comunidade; **S**, sanção ou bloqueio, que é outra informação e aparece junto com as outras.
- **Tipo** (ADR 0025): `entidade`, `autodeclarada` ou `decisão oficial`.
- **Texto:** "publicado por X", nunca "é de X". Numa lista de reservas, o endereço pode ser da corretora ou de depósito de um cliente, e a resposta diz isso.
- **Prova** (ADR 0025): link, trecho e data. São duas datas, a que a lista declara e a do download.
- **Divergência:** duas etiquetas que não são S, de origens diferentes, com entidades diferentes. Todas aparecem, com o aviso `divergem`; o programa não escolhe. Uma etiqueta S ao lado de uma A não é divergência.
- **Nada de lista publicada:** nenhuma lista de corretora, nem um pedaço dela, entra em arquivo, teste, issue ou PR (ADR 0030).
- **Termos:** cada fonte só entra depois que alguém leu a licença ou os termos dela e os registrou.
- **Alcance:** só a OKX publica muitos endereços da Tron (474.530). As outras publicam dezenas, quase sempre carteiras principais: Binance 47, Bybit 41, HTX 15 e Bitfinex 2. Um endereço de depósito da Binance sai "sem etiqueta". (Revisão; HTX e Bitfinex também na sessão.)

## Fatia 6: buscador com OKX e OFAC

Texto escrito quando esta era a primeira fatia. Continua valendo, e recebe a própria linha `Approved:` antes de começar.

**Objetivo:** a pessoa baixa duas listas, pergunta por um endereço e recebe cada etiqueta com a prova, sem que o endereço saia da máquina.

**A troca:** com a Bitfinex, que tem 2 endereços da Tron, quase toda resposta seria "sem etiqueta". Entrou a OKX e saíram a Bitfinex e as redes EVM, e com elas a dependência nova.

**Primeiro passo, antes do resto.** Se algum item falhar, a fatia para e volta ao Enzo:
- ler os termos de reuso da lista da OFAC e registrá-los em [`docs/prior-art.md`](docs/prior-art.md); sem isso, o PR 1 não começa;
- conferir que o XML real da OFAC, com o redirecionamento, e o ZIP real da OKX passam em todas as regras de recusa abaixo;
- pedir a página da OKX por programa, em 4 rodadas de até 5 tentativas. Passa se cada rodada trouxer os links ao menos uma vez. O `fetch` do Node ficou sem links em 5 de 12 pedidos (revisão).

**Dois PRs de código, sob o mesmo `Approved:`:**
- **PR 1, OFAC de ponta a ponta:** critérios 2, 5, 6, 7, 9, 10, 16 e 17, a parte da OFAC em 14 e 15 e o código 2 do critério 8. A OKX conta como fonte ausente: o que não for achado dá `incompleto`, e os dois comandos saem com 2.
- **PR 2, OKX:** critérios 1, 3, 4, 11, 12 e 13, o resto de 8, 14 e 15 e os ataques à página, ao ZIP e ao CSV dela. Os outros ataques fecham no PR 1.

### Comandos

- `reinhold etiquetas baixar` (`labels fetch`) baixa as listas. É o único que usa a rede.
- `reinhold etiquetas buscar <endereço>` (`labels find`) ou `--arquivo <lista>`. `--csv` troca o texto por CSV.
- **`--arquivo`:** um endereço por linha, em UTF-8. Aceita BOM no começo e CRLF, tira espaços das pontas e pula linha vazia. Repetido é respondido de novo, na ordem. Arquivo sem endereço, fora de UTF-8, com mais de 10 MB ou com linha acima de 1.000 caracteres é erro de uso.

| Código | `buscar` | `baixar` |
|---|---|---|
| 0 | Todo endereço teve resposta com as duas fontes | Todas as fontes conferidas |
| 1 | Algum endereço foi recusado | Não usa |
| 2 | Uso errado, ou fonte ausente ou recusada. Vence o 1 | Alguma fonte não foi conferida, mesmo que a lista antiga tenha ficado |

### Respostas

| Resultado | Quando |
|---|---|
| `etiquetado` | Achou. Se uma fonte faltou, mostra a etiqueta e o aviso |
| `sem_etiqueta` | Não achou, e todas as fontes foram consultadas |
| `incompleto` | Não achou, e uma fonte faltou ou foi recusada na conferência |
| `recusado` | Endereço inválido ou de rede ainda não suportada, com o motivo |

- Todo `sem_etiqueta` e todo `incompleto` traz: **"não quer dizer seguro nem não sancionado"**. O `etiquetado` só pela OKX traz "não quer dizer não sancionado". A própria OFAC diz que a lista de endereços dela provavelmente não é completa ([FAQ 562](https://ofac.treasury.gov/faqs/562)).
- **Lista velha:** a busca avisa e responde, sem recusar. Os prazos são proposta.
  - **OFAC: 7 dias** desde o último download conferido. Ela muda sem calendário: no histórico da cópia de 0xB10C (2022 a 2026), os endereços mudaram a cada 17 dias, na mediana.
  - **OKX: 62 dias** desde a data da lista. Ela sai todo mês; em 62 dias, uma edição inteira se perdeu. Com 45, o aviso já estaria ligado hoje, com a lista mais nova que responde.
  - **Data no futuro:** se `baixado_em` ou a data da lista guardada estiver mais de um dia à frente do relógio da máquina, a busca avisa "data ou relógio errado", porque a idade não pode ser calculada.

**Colunas do CSV**, uma linha por etiqueta ou uma por endereço sem etiqueta. Separador vírgula, aspas da RFC 4180, UTF-8, com cabeçalho:

| Coluna | Valor |
|---|---|
| `endereco` | Na forma canônica; se recusado, como veio, codificado |
| `rede` | `tron` ou `bitcoin`; vazia se recusado |
| `etiqueta` | "publicado por OKX" ou "consta na lista de sanções da OFAC" |
| `nivel`, `tipo` | `A` e `entidade` (OKX); `S` e `decisão oficial` (OFAC) |
| `fonte` | `okx` ou `ofac` |
| `link` | O ZIP usado (OKX) ou o endereço oficial do XML, antes do redirecionamento (OFAC) |
| `data` | OKX: os 8 primeiros dígitos do nome do ZIP. OFAC: `Publish_Date`. Formato `AAAA-MM-DD`, sem fuso, porque a fonte não o declara. Vazia se não há etiqueta |
| `baixado_em` | Data e hora do download, em UTC. Vazia se não há etiqueta |
| `resultado`, `motivo` | A resposta e, se recusado ou incompleto, o porquê |
| `trecho` | A linha do CSV (OKX) ou o `idType` com o `uid` que fica dentro do `<id>` (OFAC) |
| `declarado` | O que a fonte escreveu: `Network` (OKX) ou o código depois de `Digital Currency Address - ` (OFAC) |
| `registro` | Número da linha (OKX) ou o `uid` do `<sdnEntry>` (OFAC), que é o que a pessoa procura na origem. Não coincide com o `uid` do `<id>` |
| `fontes_consultadas` | `nome:data:baixado_em` de cada fonte, separadas por espaço |
| `fontes_faltando` | Nomes separados por espaço |
| `aviso` | Avisos da resposta, inclusive lista velha e "mais N linhas", separados por uma barra vertical entre espaços |

**Idioma do CSV:** os nomes das colunas, `resultado`, `tipo` e `etiqueta` são fixos em português. `motivo` e `aviso` seguem o idioma e são só para leitura: o mapa não decide por eles.

**Estado (vigente, revogada):** esta fatia não tem a coluna. A lista da OFAC só traz o que está em vigor; quem sai dela perde a etiqueta no download seguinte.

**Texto que vem de fora é codificado** em toda coluna e em toda mensagem, no terminal e no CSV: `trecho`, `endereco` recusado, nome de arquivo, erro do servidor.
- Só passa ASCII visível. O resto, a barra invertida e `;` viram `\u{HEX}`, o ponto de código em hexadecimal maiúsculo, sem zeros à esquerda. Isso cobre tab, CR, LF, C1, bidi, invisíveis e formas de largura cheia.
- `=`, `+`, `-` e `@` também, no começo da célula ou depois de vírgula, aspas ou espaço, e o espaço das pontas.
- A regra do começo da célula vale para toda coluna, até as que o programa escreve.
- É reversível: trocar cada `\u{HEX}` pelo caractere devolve o original. Na sessão, 300 mil textos hostis sorteados voltaram iguais, e nenhum saiu com caractere perigoso.

### Endereços aceitos

| Rede | Aceito |
|---|---|
| Bitcoin | Base58Check com versão `0x00` ou `0x05` e 21 bytes; `bc1` em Bech32 (versão 0) ou Bech32m (1 a 16). Todo em maiúsculas é válido e vira minúsculas; misturado é recusado |
| Tron | Base58Check com versão `0x41` e 21 bytes |

O resto é recusado, inclusive EVM, testnet de Bitcoin, Litecoin e Dogecoin. **Limite:** endereços antigos de Bitcoin Cash e de Bitcoin SV, e os `3...` antigos de Litecoin, são iguais aos de Bitcoin; pelo texto, não dá para saber. O mesmo vale para a testnet da Tron, que usa `0x41` (de memória, não testado).

### Fonte OFAC

- **Origem:** o [`SDN.XML` oficial](https://sanctionslistservice.ofac.treas.gov/api/PublicationPreview/exports/SDN.XML), sem chave. Tem 29,7 MB e redireciona para o S3 do governo dos EUA. (Revisão, com `Publish_Date` de 18/12/2026.)
- **O que lê:** `Publish_Date` e cada `<id>` com `<idType>Digital Currency Address - XXX</idType>` e `<idNumber>`, com o `uid` do `<id>` e o do `<sdnEntry>` em que ele está. O nome da pessoa não é importado nem mostrado (ADR 0025).
- **Rede pelo formato, com o tipo declarado à vista.** Todos os tipos entram: na revisão, 536 endereços em formato de Bitcoin, 353 da Tron e 127 EVM. Dois dos de Bitcoin estão sob BCH e BSV. Numa sanção, deixar de mostrar é pior do que mostrar com "declarado como BCH".
- **Endereço repetido:** cada `<id>` lido vira uma etiqueta, sem `divergem`. Há 6 casos reais, com tipos ou registros diferentes (revisão).
- **Leitura sem dependência:** só esse trecho fixo, não XML em geral. A lista inteira é recusada se:
  - tiver `<!DOCTYPE`, `<!ENTITY`, `<![CDATA[` ou byte fora de UTF-8. A palavra "ENTITY" solta é normal no texto;
  - não terminar em `</sdnList>`, fora espaço em branco, ou o número de `<sdnEntry>` for diferente de `Record_Count`;
  - `Publish_Date` (`MM/DD/AAAA`) faltar ou for inválida;
  - não sobrar nenhum endereço de Bitcoin ou Tron, ou algum `<idType>Digital Currency Address` não couber no formato esperado;
  - um registro declarado XBT, TRX ou USDT tiver `<idNumber>` que não é endereço válido de Bitcoin, Tron ou EVM;
  - uma varredura do texto inteiro achar um endereço que passa no dígito de Bitcoin ou Tron e que a leitura não trouxe.
- **Na revisão,** o arquivo real passou em todas, e as cópias alteradas da tabela de ataques foram recusadas.

### Fonte OKX

- **Achar o arquivo mais novo:**
  1. pede a [página de download](https://www.okx.com/en-sg/proof-of-reserves/download), o único endereço fixo;
  2. separa os links de `https://static.okx.com/` com nome `por_csv_<data>_V<versão>.zip`, em que `<data>` tem 10 dígitos, como 2026120300;
  3. tenta da mais nova para a mais velha, com `<versão>` comparada como número;
  4. diz quais pulou. Pular um 404 não é falha; pular por outro erro, ou por ZIP recusado na conferência, usa o seguinte e sai com 2.
- **Página sem links:** às vezes ela responde 200 sem nenhum (11 de 42 pedidos na revisão; os outros trouxeram 7). São até 5 tentativas, com pausa crescente a partir de 2 s. Depois disso é falha: "a página veio sem a lista", nunca "nada novo".
- **Mesmo nome, conteúdo novo:** baixa de novo se o tamanho ou o `Last-Modified` mudou. Na revisão, todos os ZIPs que respondem tinham `Last-Modified` de 10/12/2026.
- **CSV:** um resumo por moeda e depois o detalhe, com `coin,Type,Network,Snapshot Height,address,amount,message` (revisão, ZIP de 01/11/2026). As colunas são achadas pelo nome. Fora de UTF-8, é recusado.
- **Linhas que entram:** só `Network` `TRON` ou `BTC`. Se uma delas não tiver endereço válido da mesma rede, a lista é recusada. Há 21 linhas BCH com formato válido de Bitcoin (revisão), que sairiam com uma rede que a OKX não declarou.
- **Endereço repetido** vira uma etiqueta, com a primeira linha como trecho e a contagem das outras.
- **Sem assinatura no arquivo:** a resposta diz que é declaração da OKX, não prova de controle.
- **Corretora ou cliente?** Não dá para provar, então o programa não separa. O saldo só sugere: 471.835 linhas de USDT-TRC20 têm menos de 1.000 (revisão, 21/12/2026). O `Type` fala de staking, não de dono: Non Staking 679.631, Native ETH Staking 6.245, Eigenlayer Staking 316 e Native Staking 32 (revisão, ZIP de 01/11/2026).

### Como abrir o ZIP

| Opção | A favor | Contra |
|---|---|---|
| **Leitor próprio com `node:zlib`** | Sem dependência; só aceita o caso necessário | Código nosso para testar |
| `zlib.ZipFile` do Node | Sem dependência | Só no [Node 26.8 ou mais novo](https://github.com/nodejs/node/blob/v26.x/doc/api/zlib.md), em "Early development"; não está na documentação do 22 nem do 24 |
| [`yauzl`](https://www.npmjs.com/package/yauzl) 3.4.0 (MIT) | Leitor completo | Traz também o `pend`; os limites continuam por nossa conta |
| [`fflate`](https://www.npmjs.com/package/fflate) 0.8.4 (MIT) | Sem dependências | Faz bem mais do que precisamos |

**Recomendação: leitor próprio.** Na sessão, um protótipo descartável leu um ZIP de 23 MB (73 MB aberto) em 0,4 s e recusou os 12 arquivos ruins testados. Se a OKX mudar para um formato que ele recusa, a troca é para o `yauzl`.

**O que ele exige:**
- exatamente um arquivo, conferido na contagem e no diretório central; o nome dele nunca vira caminho;
- compressão deflate, sem cifra e sem ZIP64;
- tamanho e CRC tirados do diretório central. O ZIP da OKX usa data descriptor (flags `0x808`), com zeros no cabeçalho local (revisão); fora esse caso, os dois cabeçalhos têm de concordar;
- nenhum byte antes, depois, entre as partes ou após o conteúdo comprimido.

### Rede e limites

| Pedido | Tamanho máximo | Tempo máximo |
|---|---|---|
| Página da OKX | 5 MB | 30 s |
| ZIP da OKX | 100 MB, 300 MB aberto, 5 milhões de linhas de até 4.096 bytes | 10 min |
| XML da OFAC | 100 MB | 10 min |

- O tamanho é contado durante a leitura, já descomprimido, sem confiar no declarado.
- **Servidores exatos, só HTTPS, reconferidos a cada redirecionamento:** `www.okx.com`, `static.okx.com`, `sanctionslistservice.ofac.treas.gov` e `wc2h-sls-prod-public-published.s3.us-gov-west-1.amazonaws.com`. Neste último, o caminho começa com `/Published/` e termina com `/SDN.XML`.

### Guardar e trocar

**Princípio:** uma lista só entra se provar que está inteira, que não é mais velha que a guardada e que todo endereço declarado foi lido. A regra da queda é a última rede.

- **Mais velha, nas duas fontes:** a data da lista não pode ser anterior à da guardada que passa na conferência. Também não pode estar mais de um dia no futuro, porque isso travaria todas as seguintes.
- **Um `baixar` por vez:** a trava é criada de forma exclusiva antes de ler o ponteiro. O segundo avisa, não muda nada e sai com 2. Trava de processo morto é detectada e removida, e o `baixar` confere que a trava ainda é a dele antes de trocar o ponteiro.
- **Pastas:** cada download vai para uma pasta nova em `~/.reinhold/etiquetas/`, com o original, um CSV e um manifesto (versão do formato, link, data, `baixado_em`, tamanho, `Last-Modified` e SHA-256 dos dois). Outra versão do formato conta como fonte ausente: sem isso, a fatia 7 diria `sem_etiqueta` para EVM com uma lista antiga.
- **Ponteiro:** um só arquivo, `atual.json`, diz qual pasta vale para cada fonte e o SHA-256 do manifesto dela. Ele é trocado por último, de uma vez, e só aceita nome de pasta no formato que o programa cria.
- **Busca:** lê o ponteiro uma vez e confere o SHA-256 do manifesto e do CSV, nos mesmos bytes que interpreta, antes de mostrar qualquer resultado. Se não bater, a fonte conta como ausente.
- **Limpeza:** o `baixar` só apaga pasta que saiu do ponteiro há mais de 24 horas; o ponteiro guarda essa hora. A que nunca entrou conta desde a criação.
- **"Mantém a que tem"** só vale se ela passa na conferência. Se não passa, `baixar` baixa de novo, e sem lista boa a fonte fica ausente.
- **Lista que encolhe:** se os endereços distintos caem mais de **20%** (proposta), no total ou em uma das redes, mantém a antiga, avisa e sai com 2. `--aceitar-queda` libera só esta regra. Contar por rede importa: perder metade da Tron dá só 19% do total da OFAC, e o Bitcoin é 1,4% da lista da OKX (revisão).
  - **OFAC:** em 62 mudanças da cópia de 0xB10C (2022 a 2026), a maior queda foi de 12,8%, em 22/03/2025, quando saíram 90 endereços; a segunda foi de 0,2%.
  - **OKX:** em seis edições, os endereços distintos da Tron foram 12.974, 17.803, 19.320, 297.137, 384.027 e 474.530. A única queda foi no Bitcoin, de 2,4% (revisão). Os ZIPs de junho e julho têm dois arquivos e seriam recusados; os de agosto a novembro têm um.
- **Permissões:** pastas 0700 e arquivos 0600 desde a criação, sem seguir atalho. No Windows, essas permissões não valem.

**Formato:** CSV próprio, sem índice. Ele guarda só o que muda por linha (endereço, rede, declarado, registro, repetições e trecho); o resto sai do manifesto. Medido na sessão, já com o SHA-256:

| Opção | Linhas | Uma busca | Em disco |
|---|---|---|---|
| **Só o que muda por linha** | 480 mil | 0,2 s, 70 MB de memória | 76 MB |
| Todas as colunas da saída | 480 mil | 0,4 s | 180 MB |
| **Só o que muda por linha** | 1 milhão | 0,5 s | 158 MB |
| `node:sqlite`, com menos colunas | 1 milhão | 1 ms, mais 4 s de carga | 160 MB |
| PGlite 0.6.4, com menos colunas | 1 milhão | 0,3 s, mais 3 s de carga | 390 MB |

O `node:sqlite` ainda é [experimental no Node 22](https://github.com/nodejs/node/blob/v22.x/doc/api/sqlite.md). Vira a melhor troca se o mapa precisar de muitas buscas seguidas.

### Fora

- EVM e outras redes, outras fontes, etiqueta própria, mapa e transações.
- Dono provável, agrupamento de endereços e separação entre corretora e cliente.
- Nome da pessoa sancionada, até a pesquisa legal do ADR 0025.

### Critérios de aceite

1. Endereço da OKX: nível A, `entidade`, "publicado por OKX", link, trecho, as duas datas e o aviso sobre depósito de cliente.
2. Endereço da OFAC: nível S, `decisão oficial`, `Publish_Date`, tipo declarado e os dois `uid`, cada um na sua coluna, sem nome. Um declarado como BCH em formato de Bitcoin aparece, com "BCH" à vista.
3. Endereço nas duas listas: as duas etiquetas, sem `divergem`. Só na OKX: traz "não quer dizer não sancionado".
4. Endereço válido fora das listas: `sem_etiqueta`, com `data` e `baixado_em` vazias, as datas de cada fonte em `fontes_consultadas` e o aviso do item "Respostas".
5. Sem uma das listas: `incompleto` se não achou; `etiquetado` com aviso se achou. Código 2 nos dois.
6. Um caractere trocado, em Tron e em cada formato de Bitcoin, dá `recusado`. EVM, testnet de Bitcoin, Litecoin (`L`, `M`, `ltc1`) e Dogecoin também.
7. `BC1Q...` todo em maiúsculas dá a mesma resposta que em minúsculas; misturado dá `recusado`.
8. Três endereços num arquivo, um inválido: três respostas na ordem e código 1. Se também falta fonte, código 2.
9. Arquivo com BOM, CRLF, espaços e linhas vazias responde igual ao arquivo limpo; arquivo vazio sai com 2.
10. Lido de volta e decodificado, o CSV dá os valores originais. Em português e em inglês, só `motivo` e `aviso` mudam.
11. O link mais novo em 404: entra o segundo, a saída diz qual foi pulado, e o código é 0. Com erro 500 no mais novo, o mesmo, com código 2. `V10` vem antes de `V9`.
12. Só linhas `TRON` e `BTC` da OKX entram; uma linha BCH com formato de Bitcoin é contada como fora.
13. Endereço em três linhas da OKX vira uma etiqueta, com a contagem.
14. `baixar` mostra, por fonte, quantos endereços distintos entraram, quantos havia e quantos ficaram de fora, por motivo.
15. Lista mais velha que o prazo da fonte: a resposta traz o aviso, e o código não muda.
16. As mensagens existem em português e em inglês (ADR 0018).
17. Endereço em dois `<id>` da OFAC, no mesmo registro ou em registros diferentes: duas etiquetas, sem `divergem`, contado uma vez.

### Ataques e erros

| Caso | Resultado exigido |
|---|---|
| A busca tenta usar a rede | O comando real roda num processo sem rede no CI (`unshare -n`) e responde igual. Só no Linux; fora do CI, o teste é pulado com o motivo |
| O download leva um endereço junto | Um servidor local grava tudo depois de uma busca: só os pedidos do catálogo e o redirecionamento recebido |
| A busca deixa rastro | Nenhum arquivo novo ou alterado em `~/.reinhold` |
| Nenhuma lista baixada | `incompleto` e código 2, nunca `sem_etiqueta` |
| CSV ou manifesto alterado | A busca trata a fonte como ausente; o `baixar` seguinte baixa de novo |
| Original alterado | O `baixar` seguinte baixa de novo |
| Página sem links em todas as tentativas; na terceira, com links | Falha e código 2; na terceira, segue normal |
| ZIP com o mesmo nome e outro tamanho ou `Last-Modified` | Baixa de novo |
| 404 em todos, queda no meio, tempo esgotado ou HTML no lugar da lista | Mantém a antiga, se ela confere, e sai com 2 |
| Busca durante um `baixar`; processo morto antes da troca | A busca vê uma versão inteira, a velha ou a nova; o `baixar` seguinte remove a trava e funciona |
| Segundo `baixar` enquanto o primeiro roda, inclusive com falha na OFAC | O segundo avisa, não muda nada e sai com 2; a lista nova do primeiro fica |
| Lista guardada há dias, que acabou de sair do ponteiro | A limpeza não a apaga antes de 24 horas |
| Manifesto de outra versão; ponteiro com `../` ou nome fora do formato | A fonte conta como ausente; nada é lido fora da pasta |
| Queda de 21% no total; metade da Tron some; a mesma com `--aceitar-queda`; queda de 13% | Mantém a antiga e sai com 2, nas duas primeiras; aceita; aceita |
| Lista mais velha que a guardada, ou com data no futuro, nas duas fontes | Mantém a antiga e sai com 2, mesmo com `--aceitar-queda` |
| `~/.reinhold` ou a pasta de etiquetas é um atalho; `umask` aberta | Recusa e não escreve no destino; as permissões continuam 0700 e 0600 |
| Link ou redirecionamento para outro servidor, inclusive outro nome antes de `.s3.us-gov-west-1.amazonaws.com`, para HTTP ou, na OFAC, para caminho fora de `/Published/…/SDN.XML` | Recusa |
| ZIP com dois arquivos, contagem falsa, cifra, ZIP64, CRC errado, corte, bytes sobrando ou cabeçalhos que se contradizem | Recusa |
| ZIP, página ou XML que passa do limite, inclusive com tamanho declarado falso; linha longa demais | Para no limite e recusa |
| Nome dentro do ZIP com `../` ou caminho absoluto | Nada aparece fora da pasta do download |
| CSV da OKX sem o cabeçalho do detalhe, sem uma coluna usada, fora de UTF-8 ou com endereço inválido em linha `TRON` ou `BTC` | Recusa a lista inteira |
| XML com `<!DOCTYPE`, `<!ENTITY` ou `<![CDATA[`; `Publish_Date` ausente ou inválida; `idType` fora do formato | Recusa a lista inteira |
| XML com a palavra "ENTITY" no texto | Aceita |
| XML cortado em 85%, sem `</sdnList>` ou com `Record_Count` diferente | Recusa a lista inteira |
| `<idNumber>` com espaço, quebra de linha, caractere invisível, referência (`&#…;`) ou dois endereços | Recusa a lista inteira |
| Rótulo `Digital Currency Address` em outra caixa ou com nome novo | A varredura acha o endereço não lido e recusa a lista inteira |
| `trecho`, endereço recusado ou nome de arquivo com `=1+1`, `;=1+1`, `＝1`, tab, CR, LF, escape do terminal, bidi ou invisível | Sai codificado, no CSV e no terminal |
| Endereço que saiu da lista da OFAC | Depois do novo download, a etiqueta S some |

**Limites declarados:**
- se a OFAC trocar o servidor do redirecionamento, o `baixar` recusa e mantém a lista antiga até o SPEC e o código serem atualizados;
- um erro de digitação da própria OFAC para a atualização: o `baixar` mostra o `uid` do registro, sai com 2 e mantém a lista antiga, que passa a avisar quando fica velha;
- 6 endereços da OFAC estão na forma nova de Bitcoin Cash e não são achados pela forma antiga (revisão);
- quem publica a lista vê o IP de quem baixa;
- o endereço digitado fica no histórico do terminal; `--arquivo` evita isso;
- **pesquisar o endereço no site da OFAC, ou num explorador, revela o endereço a eles.** Para conferir uma sanção, use o `registro` no XML baixado;
- o SHA-256 prova que o arquivo não mudou depois do download, não que a origem dizia a verdade, e quem controla a máquina altera tudo junto;
- o CSV de saída contém os endereços pesquisados e sai com a permissão padrão do terminal. Ele também leva trechos: quem o publica pode estar redistribuindo a lista da OKX.

### O que mais entra na fatia 6

As ameaças das listas no `THREAT_MODEL.md`. O `package.json`, os testes no CI e o CodeQL de JavaScript já vêm da fatia 1.

### Como verificar

- `npm ci && npm test`, com listas, ZIPs e XMLs inventados e um servidor local. O catálogo de fontes entra nos testes como parâmetro da biblioteca, nunca por opção do comando ou variável de ambiente.
- À mão, uma vez, com as listas reais. Para o PR vão só contagens, datas e SHA-256, nunca um endereço, trecho ou nome.
- `scripts/verify origin/main` com código 0.
- **Pronto** só quando o Enzo usar e aceitar o resultado.
