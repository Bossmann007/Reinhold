# O ledger registra a montagem do saque e o endereço de destino

Decisão do Enzo, em 21/12/2026, sobre dois pontos que o ADR 0027 deixou em aberto: **o ledger registra quando a saída de um saque é montada e guarda o endereço de destino.** Com isso, o banco e o verificador passam a conferir a parte da regra B do ADR 0013 que não depende da blockchain. Os bytes dos dois registros estão no ADR 0027, item 2; aqui ficam as regras, as recusas e os limites.

## 1. Montagem

**O que é gravado.** Cada montagem é um elo do tipo `anotacao`, que não tem lançamento, com o registro `montagem`: o número do saque e as entradas que a saída gasta.
- **O tipo é neutro.** O motor só sabe que uma anotação não move valor. "Saque" e "entrada" ficam no registro do cenário, como nas outras transações, porque o motor não conhece o cenário (ADR 0004).
- **O txid não entra.** Ele pode mudar sem que as entradas mudem, e a regra B reconhece o saque pelas entradas.
- **A versão continua 1.** Ainda não há código do produto nem cadeia gravada por ele. Só existem um protótipo descartável e o vetor de teste do ADR 0027, e os cinco hashes desse vetor não mudam.

**Mais de uma montagem.** Uma saída pode ser montada de novo, por exemplo com taxa maior. As anteriores continuam valendo, porque uma saída já transmitida ainda pode confirmar. Daí duas regras:
- **Toda montagem nova tem pelo menos uma entrada comum a todas as anteriores do mesmo saque.** Uma entrada só é gasta uma vez, então no máximo uma das montagens registradas confirma. Sem essa regra, duas montagens sem entrada em comum poderiam confirmar as duas, e o cliente receberia em dobro.
- **A liberação só vale quando nenhuma montagem pode mais confirmar.** A entrada gasta que ela informa precisa estar em todas as montagens do saque. Uma entrada que só está numa delas não diz nada sobre as outras.

**Recusas.** Todas são `R0012` no código do cenário e `RH008` no banco, e o nome da regra vai no campo `CONSTRAINT` (ADR 0018). O verificador confere as mesmas regras elo a elo e acusa com o mesmo nome:

| Nome | O que recusa |
|---|---|
| `liberacao_com_entrada` | liberação sem entrada gasta, quando há montagem |
| `liberacao_entrada_comum` | liberação com uma entrada que não está em todas as montagens do saque: é de outro saque, é só de uma delas, ou não há montagem nenhuma |
| `montagem_saque_aberto` | montagem de saque já encerrado |
| `montagem_entrada_comum` | montagem nova sem entrada comum a todas as anteriores |
| `confirmacao_com_montagem` | confirmação de saque sem montagem |

- **Por que recusar confirmação sem montagem:** uma saída que confirmou foi montada. Se não há registro, o programa pulou um passo, e aceitar deixaria o registro opcional. Se o saque não tem montagem nenhuma, ele não fica preso: a montagem é registrada com atraso (abaixo), e a confirmação passa. O quando dela mostra o atraso, com o limite do relógio (ADR 0020).
- **Outros códigos:**
  - alterar ou apagar uma montagem é `R0004` e `RH003`;
  - montagem sem entrada, ou com entrada acrescentada depois, é `R0010` e `RH006`;
  - entrada repetida na mesma montagem é `R0009` e `23505` em `montagem_entrada_unica`;
  - montagem de saque que não existe é `R0012` e `23503` em `montagem_do_saque`, a chave estrangeira.
- **Corrida:** montar e liberar o mesmo saque ao mesmo tempo não passam os dois, porque as duas gravações travam a ponta antes (ADR 0027, item 1).

**Quem registra e em que ordem.** O código do cenário grava pelo motor, com o papel `reinhold_motor`, que só ganha INSERT nas tabelas da montagem (ADR 0020). O operador vai no cabeçalho do elo. A ordem é: escolher as entradas, gravar a montagem, esperar o COMMIT, assinar e transmitir. Gravar antes de transmitir é a regra; gravar já antes de assinar custa o mesmo e evita que exista uma saída assinada sem registro.

| O programa cai | O que sobra | O que fazer |
|---|---|---|
| antes do COMMIT | nada gravado, nada transmitido | começar de novo |
| durante o COMMIT, sem resposta | gravada ou não | ler a cadeia antes de repetir; repetir a mesma montagem não faz mal, porque as entradas são as mesmas |
| depois do COMMIT, antes de transmitir | montagem que talvez nunca tenha saído | montar de novo com uma entrada comum e transmitir; ou gastar uma entrada comum em outra transação e, depois que ela confirmar, liberar |
| depois de transmitir | saída que pode confirmar | procurar na blockchain quem gastou as entradas e então confirmar, com as conferências abaixo, ou esperar |

A queda erra sempre para o lado seguro: o saque fica retido, nunca é liberado cedo demais.

**O que o ledger continua sem ver.** Ele não olha a blockchain. As conferências abaixo ficam só no código do cenário, com o código `R0013` e sem par no banco. O banco e o verificador aceitam o que elas recusam. Quem audita pode refazê-las com a cadeia e a blockchain. Todas olham só transação confirmada; quantas confirmações exigir não está em nenhum ADR.

| Antes de | O que confere | Nome |
|---|---|---|
| reter | o destino pedido não tem pagamento solto | `destino_com_pagamento_solto` |
| confirmar | a saída informada existe numa transação confirmada | `saida_confirmada` |
| confirmar | as entradas dessa transação são exatamente as de uma montagem do saque | `saida_montada` |
| confirmar | a saída paga o destino **deste** saque | `saida_paga_destino` |
| confirmar | o valor da saída é o `enviado` menos a parte da taxa que cabe ao saque | `saida_valor` |
| liberar e montar | o saque não tem pagamento solto | `saque_ja_pago` |
| liberar | a entrada informada foi gasta | `entrada_gasta` |
| montar | cada entrada existe na blockchain, é da carteira e está livre | `entrada_livre` |

- **Pagamento solto** é uma saída que paga o destino do saque, numa transação que gasta entradas da carteira, e que não é a confirmação de outro saque. A confirmação do outro só conta se passar de novo nas quatro conferências: o banco aceita uma confirmação falsa, então estar gravada não basta. É isso que recusa o golpe alegado no caso Mt. Gox, em que a saída confirma com outro txid e é apresentada como "outra transação". Procurar só na transação que gastou a entrada informada não basta, porque o pagamento pode ter saído sem registro.
- **Por que conferir a confirmação.** Sem isso, um cliente recebe duas vezes e outro nenhuma: os saques B e C são montados com a mesma entrada, a transação paga B, a saída dela é usada para confirmar C, e B é liberado. A prova de reservas não mostra nada, porque a dívida que some de C é a que volta para B.
- **Uma saída por saque.** Uma transação pode pagar vários saques, mas cada um tem a sua própria saída (txid e posição), mesmo quando o destino é o mesmo. O código do cenário não monta nem transmite de outro jeito. Se dois forem pagos numa saída só, a conferência do valor recusa a confirmação, e o pagamento solto recusa a liberação dos dois. Sobra um caso: se o total couber na retenção de um deles, esse pode ser confirmado com o total como `enviado`, porque o ledger não guarda o valor pedido. A custodiante não perde, mas um cliente paga pelos dois.
- **Por que conferir antes de reter.** Um pagamento solto para o destino impede liberar e montar qualquer saque para ele, inclusive um novo e honesto, que nasceria preso. Recusado antes da retenção, o valor continua disponível. O operador registra com atraso e confirma o saque a que o pagamento pertence, se der, ou o cliente informa outro endereço.
- **Livre** quer dizer que nenhuma transação confirmada gastou a entrada. Uma transação ainda não confirmada não conta, e por isso dá para montar de novo com taxa maior.
- **Registro atrasado.** Se há pagamento solto, a única montagem aceita é a dele, com exatamente as entradas da transação que pagou. Ela serve para confirmar, não para transmitir. O código não sabe a qual saque de mesmo destino e valor o pagamento pertence: quem escolhe é o operador, e uma escolha errada cobra um saque que não foi pago. A regra da entrada comum continua valendo.
- **Reorganização.** Se ela desfizer, depois da liberação, a transação que gastou a entrada, a saída antiga volta a poder confirmar, e o cliente fica com o pagamento e o saldo. É limite declarado; se e como corrigir não é decidido aqui.

**Limite declarado: o dono pode montar e transmitir sem registrar**, ou registrar uma montagem e transmitir outra. Enquanto essa transação não confirma, nem o código do cenário a vê, e montar de novo ou liberar pode pagar em dobro.

| Quem | Percebe? |
|---|---|
| Banco e verificador da cadeia | não |
| Página do cliente | não: ela não recebe a cadeia |
| Prova de reservas | só como falta on-chain, se ela for maior que a sobra (ADR 0017), e sem dizer qual saque |
| Cliente que recebeu | sim, porque viu o dinheiro chegar; mas só vê que o saque foi liberado se alguém lhe mostrar a cadeia |
| Quem tem a cadeia e olha a blockchain | sim, se a saída pagou o destino registrado de um saque aberto ou liberado, ou se um saque foi confirmado por uma transação que não é nenhuma das montadas |

**Limite declarado: um saque pode ficar preso.** A montagem não se apaga, então um registro errado não tem conserto na v2. O valor continua retido e aparece como dívida, o que erra para o lado seguro. Acontece quando:
- uma entrada comum registrada não existe, ou deixou de existir por reorganização, e nenhuma outra comum pode ser gasta. A conferência `entrada_livre` evita o primeiro caso;
- a saída que pagou o cliente não foi registrada e não tem entrada comum com as montagens gravadas. Ela já não pode ser registrada, e o saque não pode ser liberado, porque seria pago em dobro;
- outro saque com o mesmo destino está nessa situação. O pagamento dele é solto também para este, que não é liberado mesmo com a entrada comum já gasta. Se o outro puder ser registrado com atraso e confirmado, este se solta;
- dois saques foram pagos numa saída só;
- um pagamento antigo para o mesmo destino só apareceu depois da retenção: confirmou tarde, ou é uma confirmação que uma reorganização trouxe de volta com outro txid. Se o saque a que ele pertence está aberto e aceita registro atrasado, confirmá-lo solta este. Se não, a v2 não tem saída: o valor fica retido e aparece como dívida, a não ser que a saída deste saque já tenha sido transmitida e confirme.

**Outro limite:** gastar uma entrada só para invalidar uma saída custa taxa de rede, e nenhuma forma da v2 registra uma taxa paga pela custodiante (ADR 0011). A carteira no ledger fica maior que a on-chain nesse valor.

## 2. Endereço de destino

**O campo** é `destino`, o último do registro `retencao`, obrigatório. Na cadeia simulada, a forma canônica é `rhsim-` seguido de 40 dígitos hexadecimais minúsculos. O prefixo e o tamanho impedem que um txid, ou um endereço de rede real, seja aceito por engano. Como esses 40 dígitos saem da chave fica para o SPEC. Uma rede nova define a sua forma antes de entrar.

- Fora da forma: `R0009`, e `23514` em `destino_canonico`; o txid de uma entrada de montagem fora da forma é o mesmo, em `entrada_canonica`. Mudar depois: `R0004` e `RH003`; o papel do motor nem tem esse direito.
- O destino faz parte do pedido: a mesma chave com outro destino é recusada (regra D do ADR 0013).

**O que ele não prova.** O campo diz para onde a custodiante registrou que pagaria. Não diz que:
- **a saída pagou esse endereço.** O código do cenário confere antes de confirmar, mas o banco e o verificador não sabem se ele conferiu. Quem tem a cadeia pode olhar na blockchain a saída da confirmação. O cliente pode conferir sem o ledger se o próprio endereço recebeu;
- **esse é o endereço que o cliente pediu.** O dono pode registrar outro desde o começo. Só o cliente sabe, e só percebe se alguém lhe mostrar o registro. Uma prova disso pediria o pedido assinado pelo cliente, que está fora da v2.

**Quem enxerga:**

| Quem | Vê o destino? |
|---|---|
| Dono e operador | sim |
| Auditor, que recebe os dados exportados e roda o verificador da cadeia | sim: sem o destino, o hash do elo não pode ser recalculado |
| Página do cliente | não: ela não recebe a cadeia (ADR 0018) |
| Quem só tem o pacote publicado da prova de reservas | o destino **não aparece** nele: há raízes, totais, altura, ponta, hash do anterior e os endereços da carteira (ADR 0012). **Mas a ponta não é sigilo:** o elo não leva nada sorteado, e quem conhece ou adivinha o resto dele confirma um palpite de destino |
| Quem olha a blockchain com os endereços publicados da carteira | sim, o de cada saque pago, com o valor; sem o identificador do cliente nem o número do saque |
| Backup do banco e exportação | sim, inteiro: quem tem a cópia vê o mesmo que o dono |
| Log e mensagem de erro | não deveriam. O protótipo repete o valor recusado na mensagem, e o PostgreSQL pode pôr a linha inteira no detalhe do erro. Fica para o SPEC que a recusa não repita o valor |

**Privacidade.** Um endereço ligado a uma pessoa identificável é dado pessoal. O ADR 0025 já parte disso. É uma leitura da definição do art. 5º, I, da LGPD: o `docs/research/legal.md` cita a definição, mas não fala de endereço. O identificador opaco do cliente não resolve sozinho: se a custodiante guarda à parte quem ele é, o dado é pseudonimizado (art. 13, § 4º), e a lei não o lista entre os que deixam de ser pessoais.

**Limite declarado: a cadeia não deixa apagar o destino.** Também não deixa corrigir. O `legal.md` registra que o art. 18, III e VI, da LGPD pede correção e eliminação, e que a eliminação não alcança dado guardado por obrigação legal ou regulatória (art. 16, I). Ele não detalha em que casos a eliminação cabe, então este ADR não a trata como direito geral. O `legal.md` não achou texto que resolva o conflito com um registro imutável e marca o ponto como não verificado; este ADR também não o resolve. Na v2 os clientes e os endereços são fictícios. **Ninguém deve pôr dado real antes de isso ser decidido.**

**Se um dado real entrar por engano na demonstração:** parar de gravar, não publicar ponta nova, descartar o banco, as exportações e os backups, e começar outra cadeia. O que já foi publicado não volta: uma ponta que cobre o dado ainda serve para confirmar um palpite. A série nova também não se junta à antiga: com as mesmas chaves, há dois pacotes sem anterior, e com chaves novas, os antigos falham na assinatura (ADR 0027, item 3). Como publicar a série nova fica para o SPEC.

**Em claro ou com compromisso.** A alternativa é pôr no elo só `SHA-256(sal ‖ endereço)`, com um sal sorteado por saque, e guardar o sal e o endereço fora do hash, onde podem ser apagados:

| | Em claro (decidido) | Compromisso com sal |
|---|---|---|
| Dono troca o destino | o verificador acusa, até a última ponta publicada | o mesmo, enquanto o sal existir |
| Dono apaga a evidência | não consegue sem quebrar a cadeia, até a última ponta publicada; depois dela, pode recalcular | consegue: apaga o sal e diz que foi um pedido de eliminação |
| Pedido de eliminação | não dá para atender | apaga o sal e o endereço, e a cadeia continua batendo |
| Saque já confirmado | o endereço está no elo | `saida_txid` e `saida_pos` continuam no elo e levam ao mesmo endereço na blockchain |
| Custo | um campo | dado que pode sumir, contra a regra do ADR 0027 de que toda coluna entra no hash ou é recalculada, e um terceiro resultado no verificador: "destino apagado" |

Para dados reais, em claro é pior na eliminação. Mas o compromisso sozinho só protege saque aberto ou liberado, porque o confirmado, como o depósito, já aponta para a blockchain. **Recomendação:** manter em claro na v2, com dados fictícios, e rever destino, saídas e identificador do cliente juntos antes do primeiro dado real. O custo de adiar é uma versão nova do formato. A escolha é do Enzo; este ADR segue a decisão dele, em claro.

## A definir no SPEC, antes do primeiro código

- Como dividir a taxa de uma transação que paga vários saques. As partes precisam somar a taxa exata, e `saida_valor` depende disso.
- Quantas confirmações uma transação precisa ter nas conferências do cenário.
- Como os 40 dígitos do destino saem da chave.
- O código do cenário só aceitar destino gerado pela cadeia simulada, e o cliente ter uma forma fixa, para um dado real não caber nos dois campos.
- Mensagem de recusa e log sem o valor recusado.
- Como publicar uma série nova depois de descartar uma cadeia.

## Vetor de teste

Continua o do ADR 0027 (item 6), do mesmo operador e com o mesmo ativo. A coluna de bytes inclui o prefixo.

| Posição | Quando | Conteúdo | Bytes | Hash |
|---|---|---|---|---|
| 5 | `1700000000005` | `conta` `3`, nunca negativa `1`, papel `em_saque`, cliente `c-1`, sem chave | 191 | `b0fcd0165c46229663ce4ba6a5984b8b40cf00eb2546e0fcd6a47f80125e3868` |
| 6 | `1700000000006` | `transacao`, chave `ped-2`, lançamentos conta `2` valor `-1` e conta `3` valor `1`; registro `retencao` do saque `1`, cliente `c-1`, ativo `rhsim:1/slip44:0`, retido `1`, destino `rhsim-000102030405060708090a0b0c0d0e0f10111213` | 300 | `1f1376dce96e6f217e720bb7d2e5f5f2766cecbc1784ad4797e2472746a45e83` |
| 7 | `1700000000007` | `anotacao`, sem chave; registro `montagem` do saque `1`, com duas entradas do txid `000102…1e1f` (os 32 bytes de `00` a `1f`), nas posições `2` e `10` | 351 | `bf049ebe5e9cc403a1ec48b0fddac16f346a4d263481316cd808de31f623e4f7` |

## Evidência

Teste descartável em 22/12/2026, fora do repositório, sobre uma cópia do protótipo do branch `research/formato-da-cadeia`. PostgreSQL 16 e PGlite 0.6.3, Node 22.24, Python 3.13. 56 casos no PostgreSQL e 42 no PGlite, que não tem papéis nem segunda conexão, mais 64 das conferências do cenário, com uma blockchain simulada; todos com o resultado esperado. Os scripts não foram publicados.

| Caso | Banco (motor sem conferir nada) | Verificador (dono sem triggers, elo falso com hash certo) |
|---|---|---|
| liberar sem entrada, com montagem viva | `RH008` `liberacao_com_entrada` | acusa, mesmo nome |
| liberar com entrada de outro saque, ou sem montagem nenhuma | `RH008` `liberacao_entrada_comum` | acusa, mesmo nome |
| montagens `{a,b}` e `{a,c}`: gasta só `b`, ou só `c` | `RH008` `liberacao_entrada_comum` | acusa, mesmo nome (só `b`) |
| **par:** as mesmas duas montagens, com `a` gasta | aceito | não testado sozinho; a cadeia inteira confere |
| montar `{c}` depois de `{a,b}`; montar `{b,c}` depois de `{a,b}` e `{a,c}` | `RH008` `montagem_entrada_comum` | acusa, mesmo nome (o primeiro caso) |
| montar saque encerrado | `RH008` `montagem_saque_aberto` | acusa, mesmo nome |
| confirmar sem montagem; **par:** com montagem | `RH008` `confirmacao_com_montagem`; aceito | acusa, mesmo nome |
| trocar o destino depois de gravado | papel do motor `42501`; dono `RH003` | acusa no hash do elo |
| destino em maiúsculas, sem prefixo, ou um txid no lugar | `23514` `destino_canonico` (motor: `R0009`) | não testado |
| elo de anotação vazio, montagem sem entrada, entrada acrescentada depois | `RH006` | não testado |
| montar e liberar ao mesmo tempo, 2 conexões, 40 rodadas | sempre uma aceita e a outra `RH008` | confere no fim |
| alterar, apagar ou truncar uma montagem | papel do motor `42501`; dono `RH003` | troca de entrada: acusa no hash; apagar: não testado |
| mesma entrada duas vezes na montagem | `23505` `montagem_entrada_unica` | não testado |
| montagem de saque que não existe | `23503` `montagem_do_saque` | não testado |
| txid de entrada fora da forma | `23514` `entrada_canonica` | não testado |
| a mesma chave do pedido com outro destino | não testado | não testado |
| **limite:** a entrada foi gasta pela própria saída, com outro txid | aceito | confere |
| **limite:** confirmar C com a saída que pagou B e liberar B | aceito | confere, e o devido bate com o on-chain |

O código do cenário, sobre a blockchain simulada. O controle é a regra da primeira versão deste ADR, que não conferia a confirmação:

| Caso | Regra atual | Controle ou par |
|---|---|---|
| confirmar C com a saída que pagou B | recusa, `saida_paga_destino` | par: confirmar B com ela, aceito |
| liberar B depois de C ter sido confirmado assim | recusa, `saque_ja_pago` | controle: aceito, pagamento em dobro. Par: B confirmado e C liberado, aceito |
| B e C com o mesmo destino, pagos numa saída só: confirmar B | recusa, `saida_valor` | par: uma saída para cada um, aceito |
| idem, liberar C com B confirmado | recusa, `saque_ja_pago` | controle: aceito |
| confirmar com saída que não existe, com valor que não bate ou com entradas de nenhuma montagem | recusa, `saida_confirmada`, `saida_valor` e `saida_montada` | par: o mesmo do primeiro caso |
| dois saques de 5, mesmo destino, `T` paga 10 numa saída só (taxa 1, retido 6 cada): confirmar o 1; liberar o 2 | recusa, `saida_valor`; recusa, `saque_ja_pago` | controle, só o banco: confirma o 1, recusa confirmar o 2 (`23505`) e libera o 2; devido 44 contra 39 on-chain. Par: duas saídas de 5, os dois confirmados |
| idem, com o total cabendo na retenção do 1 (11) | aceita confirmar o 1 com enviado 11 e liberar o 2 | devido 39 contra 39: a custodiante não perde. Par: retido 6, o banco recusa (`23514`) |
| reter para um destino com pagamento solto antigo | recusa, `destino_com_pagamento_solto` | controle: retido sem conferir, não monta nem libera. Pares, aceitos: outro endereço; o mesmo, depois de confirmar o saque antigo |
| o pagamento antigo só aparece depois da retenção | **limite:** não monta de novo nem libera | confirma, se a saída do saque já tinha sido transmitida |
| registrar com atraso o pagamento feito sem registro, e confirmar | aceito | controle: recusado, saque preso |
| montar de novo um saque já pago sem registro | recusa, `saque_ja_pago` | controle: aceito |
| montar com entrada gasta em outra coisa, ou que não é da carteira | recusa, `entrada_livre` | par: entrada usada só em transação não confirmada, aceito |
| liberar C quando B, de mesmo destino, foi pago sem registro | recusa, `saque_ja_pago` | par: B registrado com atraso e confirmado, aceito |

Com duas pontas separadas por um elo e os outros campos conhecidos, um destino entre 200 candidatos foi confirmado em 43 ms.

Os três elos do vetor foram gerados em JavaScript, e o codificador em Python do protótipo, com a mesma extensão, deu os mesmos bytes e hashes. Um agente de revisão, que só leu o texto dos ADRs 0027 e 0029, escreveu outro codificador e chegou aos mesmos oito hashes. Os dois primeiros recusam entradas fora de ordem, repetidas, sem par ou ausentes. Os cinco hashes do ADR 0027 não mudaram.

## Rejeitados

- **Tipo de elo `montagem`**, com o saque e as entradas no corpo, porque poria regra de saque dentro do motor neutro.
- **Transação sem lançamentos**, para não criar tipo, porque desfaz a regra dos dois lançamentos (ADR 0009).
- **Olhar só a última montagem**, porque uma anterior, já transmitida, ainda pode confirmar.
- **Exigir só que cada par de montagens tenha uma entrada em comum.** `{a,b}`, `{a,c}` e `{b,c}` também não confirmam juntas, mas nenhuma entrada sozinha prova que as três morreram, e a liberação precisaria de uma lista de provas. Com a entrada comum, os campos de `liberacao` não mudam. O custo: se as entradas comuns continuam livres e as outras já foram gastas, é preciso gastar uma comum para liberar.
- **Aceitar montagem sem entrada comum quando as anteriores já morreram.** O caminho é liberar o saque e abrir outro.
- **Ignorar pagamento solto anterior à retenção**, comparando a data do bloco com o quando do elo, porque um relógio errado faria um pagamento deste saque parecer antigo, e ele seria pago em dobro.
- **Proibir a mesma entrada em dois saques**, porque uma transação só pode pagar vários saques, cada um na sua saída, e uma entrada pode voltar a ser usada depois de uma liberação.

## Consequências

- Este ADR emenda os ADRs 0009, 0011, 0013, 0014, 0017, 0018, 0020, 0022 e 0027.
- Continua em aberto o saque confirmado e desfeito pela blockchain (ADR 0028). Um saque encerrado não aceita montagem, então registrar a montagem não o corrige.
- Uma rede de contas, sem entradas, precisa definir antes de entrar o que faz o papel da entrada.
- Entram no glossário "Anotação", "Montagem" e "Endereço de destino".

Origens públicas:
- uma entrada gasta por duas transações é conflito, e a taxa sobe trocando a transação por outra que gasta a mesma entrada: [bip-0125.mediawiki](https://github.com/bitcoin/bips/blob/master/bip-0125.mediawiki);
- o txid pode mudar sem mudar o que a transação gasta: [bip-0141.mediawiki](https://github.com/bitcoin/bips/blob/master/bip-0141.mediawiki);
- caso Mt. Gox: `docs/research/custody-failures-and-method.md`; LGPD: `docs/research/legal.md`.
