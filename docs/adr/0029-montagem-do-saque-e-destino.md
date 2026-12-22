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

- **Por que recusar confirmação sem montagem:** uma saída que confirmou foi montada. Se não há registro, o programa pulou um passo, e aceitar deixaria o registro opcional. Se o saque não tem montagem nenhuma, ele não fica preso: a montagem é registrada com atraso, e a confirmação passa. O quando dela mostra o atraso, com o limite do relógio (ADR 0020).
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
| depois de transmitir | saída que pode confirmar | procurar na blockchain quem gastou as entradas e então confirmar ou esperar |

A queda erra sempre para o lado seguro: o saque fica retido, nunca é liberado cedo demais.

**O que o ledger continua sem ver.** Ele não olha a blockchain. Estas três conferências ficam só no código do cenário, e quem audita pode refazê-las com a cadeia e a blockchain:
- **Se a entrada foi mesmo gasta**, por uma transação já confirmada. O ledger só guarda a afirmação. Quantas confirmações exigir não está em nenhum ADR. Se uma reorganização desfizer essa transação depois da liberação, a saída antiga volta a poder confirmar, e o cliente fica com o pagamento e o saldo. É limite declarado; se e como corrigir não é decidido aqui.
- **Se o saque já foi pago.** É o golpe alegado no caso Mt. Gox: a saída confirma com outro txid, e alguém a apresenta como "outra transação". O banco e o verificador aceitam essa liberação. Por isso o código do cenário não libera, com ou sem montagem, se alguma transação que gasta entradas da carteira paga o destino deste saque numa saída que não é a confirmação de outro. Procurar só na transação que gastou a entrada informada não basta: o pagamento pode ter saído por uma montagem não registrada.
- **Se a saída confirmada é uma das montadas.** O ledger não compara `saida_txid` com as entradas registradas.

**Limite declarado: o dono pode montar e transmitir sem registrar**, ou registrar uma montagem e transmitir outra.

| Quem | Percebe? |
|---|---|
| Banco e verificador da cadeia | não |
| Página do cliente | não: ela não recebe a cadeia |
| Prova de reservas | só como falta on-chain, se ela for maior que a sobra (ADR 0017), e sem dizer qual saque |
| Cliente que recebeu | sim, porque viu o dinheiro chegar; mas só vê que o saque foi liberado se alguém lhe mostrar a cadeia |
| Quem tem a cadeia e olha a blockchain | sim, se a saída pagou o destino registrado de um saque aberto ou liberado |

**Limite declarado: um saque pode ficar preso.** A montagem não se apaga, então um registro errado não tem conserto na v2. O valor continua retido e aparece como dívida, o que erra para o lado seguro. Acontece quando:
- uma entrada comum registrada não existe, ou deixou de existir por reorganização, e nenhuma outra comum pode ser gasta. Para evitar o primeiro caso, o código do cenário confere, antes de gravar, que cada entrada existe na blockchain, está livre e é da carteira;
- a saída que pagou o cliente não foi registrada e não tem entrada comum com as montagens gravadas. Ela já não pode ser registrada, e o saque não pode ser liberado, porque seria pago em dobro.

**Outro limite:** gastar uma entrada só para invalidar uma saída custa taxa de rede, e nenhuma forma da v2 registra uma taxa paga pela custodiante (ADR 0011). A carteira no ledger fica maior que a on-chain nesse valor.

## 2. Endereço de destino

**O campo** é `destino`, o último do registro `retencao`, obrigatório. Na cadeia simulada, a forma canônica é `rhsim-` seguido de 40 dígitos hexadecimais minúsculos. O prefixo e o tamanho impedem que um txid, ou um endereço de rede real, seja aceito por engano. Como esses 40 dígitos saem da chave fica para o SPEC. Uma rede nova define a sua forma antes de entrar.

- Fora da forma: `R0009`, e `23514` em `destino_canonico`. Mudar depois: `R0004` e `RH003`; o papel do motor nem tem esse direito.
- O destino faz parte do pedido: a mesma chave com outro destino é recusada (regra D do ADR 0013).

**O que ele não prova.** O campo diz para onde a custodiante registrou que pagaria. Não diz que:
- **a saída pagou esse endereço.** Quem confere é quem tem a cadeia e olha na blockchain a saída da confirmação. O cliente pode conferir sem o ledger se o próprio endereço recebeu;
- **esse é o endereço que o cliente pediu.** O dono pode registrar outro desde o começo. Só o cliente sabe, e só percebe se alguém lhe mostrar o registro. Uma prova disso pediria o pedido assinado pelo cliente, que está fora da v2.

**Quem enxerga:**

| Quem | Vê o destino? |
|---|---|
| Dono e operador | sim |
| Auditor, que recebe os dados exportados e roda o verificador da cadeia | sim: sem o destino, o hash do elo não pode ser recalculado |
| Página do cliente | não: ela não recebe a cadeia (ADR 0018) |
| Pacote publicado da prova de reservas | **não.** Ele leva raízes, totais, altura, ponta e hash do anterior (ADR 0012). A ponta depende do destino, mas é só um hash. Os endereços publicados são os da carteira, não os dos clientes |

**Privacidade.** Um endereço ligado a uma pessoa identificável é dado pessoal. O ADR 0025 já parte disso. É uma leitura da definição do art. 5º, I, da LGPD: o `docs/research/legal.md` cita a definição, mas não fala de endereço. O identificador opaco do cliente não resolve sozinho: se a custodiante guarda à parte quem ele é, o dado é pseudonimizado (art. 13, § 4º), e a lei não o lista entre os que deixam de ser pessoais.

**Limite declarado: a cadeia não deixa apagar o destino.** O titular pode pedir eliminação (art. 18), com exceção para obrigação legal ou regulatória (art. 16, I). O `legal.md` não achou texto que resolva o conflito com um registro imutável e marca o ponto como não verificado; este ADR também não o resolve. Na v2 os clientes e os endereços são fictícios. **Ninguém deve pôr dado real antes de isso ser decidido.**

**Em claro ou com compromisso.** A alternativa é pôr no elo só `SHA-256(sal ‖ endereço)`, com um sal sorteado por saque, e guardar o sal e o endereço fora do hash, onde podem ser apagados:

| | Em claro (decidido) | Compromisso com sal |
|---|---|---|
| Dono troca o destino | o verificador acusa | acusa, enquanto o sal existir |
| Dono apaga a evidência | não consegue sem quebrar a cadeia | consegue: apaga o sal e diz que foi um pedido de eliminação |
| Pedido de eliminação | não dá para atender | apaga o sal e o endereço, e a cadeia continua batendo |
| Saque já confirmado | o endereço está no elo | `saida_txid` e `saida_pos` continuam no elo e levam ao mesmo endereço na blockchain |
| Custo | um campo | dado que pode sumir, contra a regra do ADR 0027 de que toda coluna entra no hash ou é recalculada, e um terceiro resultado no verificador: "destino apagado" |

Para dados reais, em claro é pior na eliminação. Mas o compromisso sozinho só protege saque aberto ou liberado, porque o confirmado, como o depósito, já aponta para a blockchain. **Recomendação:** manter em claro na v2, com dados fictícios, e rever destino, saídas e identificador do cliente juntos antes do primeiro dado real. O custo de adiar é uma versão nova do formato. A escolha é do Enzo; este ADR segue a decisão dele, em claro.

## Vetor de teste

Continua o do ADR 0027 (item 6), do mesmo operador e com o mesmo ativo. A coluna de bytes inclui o prefixo.

| Posição | Quando | Conteúdo | Bytes | Hash |
|---|---|---|---|---|
| 5 | `1700000000005` | `conta` `3`, nunca negativa `1`, papel `em_saque`, cliente `c-1`, sem chave | 191 | `b0fcd0165c46229663ce4ba6a5984b8b40cf00eb2546e0fcd6a47f80125e3868` |
| 6 | `1700000000006` | `transacao`, chave `ped-2`, lançamentos conta `2` valor `-1` e conta `3` valor `1`; registro `retencao` do saque `1`, cliente `c-1`, ativo `rhsim:1/slip44:0`, retido `1`, destino `rhsim-000102030405060708090a0b0c0d0e0f10111213` | 300 | `1f1376dce96e6f217e720bb7d2e5f5f2766cecbc1784ad4797e2472746a45e83` |
| 7 | `1700000000007` | `anotacao`, sem chave; registro `montagem` do saque `1`, com duas entradas do txid `000102…1e1f` (os 32 bytes de `00` a `1f`), nas posições `2` e `10` | 351 | `bf049ebe5e9cc403a1ec48b0fddac16f346a4d263481316cd808de31f623e4f7` |

## Evidência

Teste descartável em 22/12/2026, fora do repositório, sobre uma cópia do protótipo do branch `research/formato-da-cadeia`. PostgreSQL 16 e PGlite 0.6.3, Node 22.24, Python 3.13. 53 casos no PostgreSQL e 44 no PGlite, que não tem papéis nem segunda conexão; todos com o resultado esperado. O script não foi publicado.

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
| **limite:** a entrada foi gasta pela própria saída, com outro txid | aceito | confere; só o código do cenário recusou, com uma blockchain simulada |
| o destino já foi pago por uma saída sem registro, e depois uma entrada comum é gasta | não vê | não vê; o código do cenário recusou. **Par:** aceito quando quem pagou o endereço foi um terceiro |

Os três elos do vetor foram gerados em JavaScript, e o codificador em Python do protótipo, com a mesma extensão, deu os mesmos bytes e hashes. Um agente de revisão, que só leu o texto dos ADRs 0027 e 0029, escreveu outro codificador e chegou aos mesmos oito hashes. Os dois primeiros recusam entradas fora de ordem, repetidas, sem par ou ausentes. Os cinco hashes do ADR 0027 não mudaram.

## Rejeitados

- **Tipo de elo `montagem`**, com o saque e as entradas no corpo, porque poria regra de saque dentro do motor neutro.
- **Transação sem lançamentos**, para não criar tipo, porque desfaz a regra dos dois lançamentos (ADR 0009).
- **Olhar só a última montagem**, porque uma anterior, já transmitida, ainda pode confirmar.
- **Exigir só que cada par de montagens tenha uma entrada em comum.** `{a,b}`, `{a,c}` e `{b,c}` também não confirmam juntas, mas nenhuma entrada sozinha prova que as três morreram, e a liberação precisaria de uma lista de provas. Com a entrada comum, os campos de `liberacao` não mudam. O custo: se as entradas comuns continuam livres e as outras já foram gastas, é preciso gastar uma comum para liberar.
- **Aceitar montagem sem entrada comum quando as anteriores já morreram.** O caminho é liberar o saque e abrir outro.
- **Proibir a mesma entrada em dois saques**, porque uma saída só pode pagar vários saques, e uma entrada pode voltar a ser usada depois de uma liberação.

## Consequências

- Este ADR emenda os ADRs 0009, 0011, 0013, 0014, 0017, 0018, 0020, 0022 e 0027.
- Continua em aberto o saque confirmado e desfeito pela blockchain (ADR 0028). Um saque encerrado não aceita montagem, então registrar a montagem não o corrige.
- Uma rede de contas, sem entradas, precisa definir antes de entrar o que faz o papel da entrada.
- Entram no glossário "Anotação", "Montagem" e "Endereço de destino".

Origens públicas:
- uma entrada gasta por duas transações é conflito, e a taxa sobe trocando a transação por outra que gasta a mesma entrada: [bip-0125.mediawiki](https://github.com/bitcoin/bips/blob/master/bip-0125.mediawiki);
- o txid pode mudar sem mudar o que a transação gasta: [bip-0141.mediawiki](https://github.com/bitcoin/bips/blob/master/bip-0141.mediawiki);
- caso Mt. Gox: `docs/research/custody-failures-and-method.md`; LGPD: `docs/research/legal.md`.
