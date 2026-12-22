# Formato da cadeia: ponta travada primeiro, bytes com tamanho e tudo que não é derivado no hash

A cadeia de hashes (ADR 0009) não tinha ordem de travas, bytes nem lista do que cobre, e por isso bifurcava e deixava o dono trocar o cliente de uma conta sem ser acusado ([#38](https://github.com/Bossmann007/reinhold/issues/38)). Este ADR fixa o **formato 1**. A regra que decide tudo: **toda coluna do ledger ou entra no hash, ou é derivada e o verificador a recalcula.** Ledger aqui são ativos, contas, transações, lançamentos, depósitos, saques e montagens.

## 1. Ordem das travas: a ponta, depois as contas e os saques

- A tabela `ponta` tem uma linha só: posição, hash e quando do último elo.
- Toda gravação trava a ponta primeiro, com `FOR NO KEY UPDATE`. Só depois vêm as contas, em ordem de identificador (ADR 0016), e o saque que encerra. Vale também para cadastro de ativo e de conta.
- O banco confere, sem depender do motor:
  - O motor lê e trava a ponta pela função `tranca_ponta()`, que roda com os direitos do dono. O papel do motor não tem `UPDATE` em `ponta` nem em `conta`, então não consegue travar uma conta antes da ponta: `SELECT ... FOR NO KEY UPDATE` exige esse direito.
  - O trigger do elo trava a ponta, recusa com `RH006` o elo que não vem logo depois dela ou cujo quando é menor, e avança a ponta. Sem a linha da ponta, recusa tudo.
  - O trigger do saldo (ADR 0016) trava a ponta antes das contas. Ele recusa com `RH006` lançamento fora do elo da ponta, em elo que não é de transação, acrescentado a um elo que já tem os seus, ou com `linha` que não seja 1, 2, 3... sem falha.
  - Os triggers de cadastro travam a ponta e recusam com `RH006` ativo, conta ou montagem que não aponta para o elo da ponta, do tipo certo, e entrada acrescentada a uma montagem já gravada.
  - Um trigger adiado recusa com `RH006`, no COMMIT, elo sem o seu conteúdo.
  - Um trigger de instrução trava a ponta antes de gravar depósito ou saque e antes de encerrar um saque.
  - Com isso, e com o valor zero recusado (item 4), o banco passa a recusar também a transação com menos de dois lançamentos, que o ADR 0009 deixava só no motor: nenhum lançamento é `RH006`, e um só não soma zero (`RH004`).
- **Limite declarado:** o papel do motor tem `UPDATE` nas colunas de encerramento do saque (ADR 0020), então ainda pode travar um saque com um `SELECT` explícito antes da ponta. Isso dá impasse, e o PostgreSQL desfaz uma das duas transações: perde-se uma tentativa, não a cadeia. O motor não pode fazer isso, e um teste precisa conferir.
- `UNIQUE` no hash anterior fica como segunda barreira declarativa contra bifurcação.
- A trava dura até o COMMIT, então o motor não faz nada externo com ela na mão. O papel do motor tem `idle_in_transaction_session_timeout`, para uma conexão parada não segurar a fila. O valor de partida é 5 s; não foi calibrado.

## 2. Os bytes

Tudo que entra no hash é uma sequência destas peças, sem nada entre elas:

- **N(k):** o número `k` em 4 bytes, sem sinal, do byte mais significativo para o menos.
- **T(x):** `N(tamanho de x em bytes)` seguido dos bytes de `x`.
- **O(x):** campo opcional. Ausente é `N(0)`; presente é `N(1)` seguido de `T(x)`.

O hash do elo é `SHA-256(prefixo ‖ cabeçalho ‖ corpo)`, com os 32 bytes inteiros.

- **Prefixo:** os 25 bytes ASCII de `reinhold/cadeia/1/sha-256` e uma quebra de linha (`0x0a`), 26 no total. Junta a separação de domínio, a versão do formato e o algoritmo, que só entram no hash por aqui. Não leva tamanho na frente de propósito: com `N`, o primeiro byte seria `0x00`, que é o prefixo de folha da RFC 6962 usado na árvore da prova (ADR 0012).
- **Cabeçalho:** `T(tipo) T(posição) T(hash anterior) T(quando) T(operador) O(chave do pedido)`. O hash anterior vai em 32 bytes crus. É a única exceção: todo outro campo, aqui e no corpo, é texto ASCII, inclusive números, hashes on-chain e o identificador da cadeia.
- **Corpo, por tipo:**

| Tipo | Corpo |
|---|---|
| `genese` | `T(identificador da cadeia)`, sem registro nenhum, nem `N(0)` |
| `ativo` | `T(CAIP-19) T(casas) T(teto)` e o registro |
| `conta` | `T(número da conta) T(CAIP-19 do ativo) T(nunca negativa: 1 ou 0)` e o registro |
| `transacao` | `N(quantidade de lançamentos)`, depois `T(número da conta) T(valor)` de cada um, na ordem da coluna `linha` (1, 2, 3...), e o registro |
| `anotacao` | só o registro, sempre presente: um fato do cenário que não move valor (ADR 0029) |

- **Registro do cenário:** ausente é `N(0)`. Presente é `N(1) T(nome) N(quantidade de campos)`, depois `T(nome do campo) T(valor)` de cada um, na ordem abaixo. O motor só codifica pares de texto e continua neutro (ADR 0004); quem conhece os nomes é o cenário.

| Registro | Tipo do elo | Campos, nesta ordem |
|---|---|---|
| `ativo` | `ativo`, sempre | `confirmacoes` |
| `conta` | `conta`, sempre | `papel` (`disponivel`, `em_saque` ou `carteira`), `cliente` |
| `deposito` | `transacao` | `cliente`, `ativo`, `saida_txid`, `saida_pos`, `valor` |
| `retencao` | `transacao` | `saque`, `cliente`, `ativo`, `retido`, `valor_pedido`, `destino` |
| `confirmacao` | `transacao` | `saque`, `enviado`, `saida_txid`, `saida_pos` |
| `liberacao` | `transacao` | `saque`, `entrada_txid`, `entrada_pos`, `gasta_por` |
| `montagem` | `anotacao` | `saque`, depois `entrada_txid`, `entrada_pos` de cada entrada, uma ou mais |

Todo campo é obrigatório, com duas exceções, em que o campo some da lista e da contagem: `cliente` não existe na conta de papel `carteira`, e só nela; os três últimos campos de `liberacao` somem juntos quando o saque não tem montagem, e só então (ADR 0029). Em `montagem`, e só nela, um par de campos se repete: as entradas vão em ordem crescente de txid, como texto, e depois de posição, como número (`2` antes de `10`), sem repetir. Cada campo conta na quantidade: com `n` entradas, são `1 + 2n`. O banco não guarda essa ordem: ela sai dos dados. A chave do pedido é obrigatória no elo de `deposito` e no de `retencao`, que são os pedidos da regra D do ADR 0013: sem ela, o motor recusa com `R0003` e o banco com `RH002` e o nome `pedido_com_chave`, para não se confundir com a forma errada, que tem o mesmo código. É opcional em `confirmacao` e `liberacao`, que encerram um saque já pedido e só acontecem uma vez, nos cadastros, na `montagem` e nas outras transações. Uma transação tem no máximo um registro, e só a que não mexe em conta de cliente pode não ter nenhum (ADR 0017).

**Primeiro elo:** tipo `genese`, posição `0`, hash anterior com tamanho zero (`N(0)`, sem bytes), sem chave do pedido. Só ele pode ter esse tipo, essa posição e esse hash anterior vazio. O identificador da cadeia são 16 bytes sorteados na criação do banco, escritos como 32 dígitos hexadecimais minúsculos. Ele impede que a ponta de um ledger valha para outro com os mesmos dados. Nos testes ele vem da semente de dados.

**Forma canônica.** O que está fora dela não vira bytes, não entra no banco e é recusado pelo verificador, que nunca conserta. A única conversão é a do motor na entrada de um valor, antes de tudo isso. As expressões valem para o texto inteiro, sem quebra de linha no fim:

- **Valor** (do lançamento, do depósito, `retido`, `valor_pedido`, `enviado` e teto): decimal sem expoente, sem `+`, sem zero à esquerda, com ponto decimal e sem zero à direita na parte decimal. Zero é só `0`. Expressão: `^(0|-?[1-9][0-9]*|-?(0|[1-9][0-9]*)\.[0-9]*[1-9])$`.
  - O do lançamento tem sinal e nunca é zero (item 4). Os outros são maiores que zero.
  - O motor recebe valor só como texto, tira os zeros que sobram (`1.50` vira `1.5`, `1.0` vira `1`; isso não é arredondar) e só então confere as casas. Número do JavaScript é recusado.
  - O banco confere com `scale(v) = min_scale(v)`. Isso fecha o ponto que o ADR 0010 deixou aberto.
- **Inteiro** (posição, quando, número da conta, número do saque, casas, confirmações, `saida_pos`, `entrada_pos`): `0`, ou dígitos sem zero à esquerda, até 2⁶³ − 1. Em JavaScript, isso pede `BigInt`, não `Number`.
- **Quando:** milissegundos desde 1970-01-01T00:00:00Z, inteiro. A coluna é `bigint`, não `timestamptz`.
- **Texto:** de 1 a 300 caracteres ASCII visíveis (`0x21` a `0x7e`), sem espaço. Vale para operador, chave do pedido e cliente.
- **Ativo (CAIP-19):** na v2, só a cadeia simulada: `^rhsim:(0|[1-9][0-9]{0,31})/(slip44|token):(0|[1-9][0-9]{0,127})$`. `slip44` é a moeda da própria rede, e `token` é um token nela. Sem zero à esquerda, `rhsim:1/slip44:0` e `rhsim:1/slip44:00` não viram dois ativos.
  - **Cada rede tem uma só moeda própria:** para cada `rhsim:N`, no máximo um ativo `slip44`. Por enquanto isso é só regra de texto, sem código de recusa. No protótipo, o motor, o banco e o verificador aceitam `rhsim:1/slip44:0` e `rhsim:1/slip44:60` juntos.
  - **Consequência, declarada:** com os dois cadastrados, a mesma saída on-chain é creditada uma vez em cada um, porque a restrição única inclui o ativo. A recusa entra no catálogo (ADR 0018), com teste de ataque, junto com o primeiro código do cadastro de ativos.
  - **A regra não cobre moeda e token.** A mesma saída em `rhsim:1/slip44:0` e em `rhsim:1/token:7` também é creditada nos dois, porque a unicidade do ADR 0011 vale só dentro do mesmo ativo. O ledger não sabe qual ativo a saída carrega.
- **Saída e entrada on-chain** (`saida_txid`, `entrada_txid`, `gasta_por`): na cadeia simulada (`rhsim`, ADR 0022), 64 dígitos hexadecimais minúsculos. Sem isso, a mesma saída em maiúsculas passaria pela restrição única e seria creditada de novo. Uma rede nova define antes de entrar a sua forma, também para o destino e para o CAIP-19: um endereço de contrato com maiúsculas e outro sem seriam dois ativos. Uma rede com endereços reais também não entra antes de estar decidido o que fazer com o destino, que a cadeia não deixa apagar (ADR 0029).
- **Destino do saque** (`destino`): na cadeia simulada, `^rhsim-[0-9a-f]{40}$` (ADR 0029).

Quem decodifica recusa marca de presença diferente de 0 e 1, registro ou campo fora das tabelas e bytes que sobram.

**Evolução:**
- O elo guarda a versão (`1`) e o algoritmo (`sha-256`), e é deles que sai o prefixo. O verificador só aceita pares que conhece, e a versão nunca diminui ao longo da cadeia.
- **Uma forma nova de transação cabe no formato 1.** Ela é um nome de registro novo, com a sua lista de campos; a gramática e os hashes antigos não mudam. Exige ADR, forma fixa e teste (ADR 0017), e um verificador atualizado: o antigo recusa nome que não conhece.
- Mudar o cabeçalho, o corpo de um tipo, a lista de campos de um registro existente, criar um tipo de elo ou trocar o algoritmo exige versão nova. **Isso vale a partir da primeira cadeia gravada por código do produto e guardada.** Cadeia de teste ou de CI, criada e descartada na própria execução, não conta; a da demonstração publicada conta. Antes dela, o ADR 0029 acrescentou o tipo `anotacao` e o campo `destino` ainda na versão 1: só existiam o protótipo e o vetor do item 6, que não muda.
- Depois disso, um fato novo que não move valor cabe no formato 1 como registro novo de `anotacao`, do mesmo jeito que uma forma nova de transação.

## 3. O que entra no hash

Cadastro de ativo e de conta viram elos próprios, na mesma cadeia. A montagem de um saque também é um elo próprio. Depósito, retenção, confirmação e liberação entram no elo da transação que sustentam. A transação é identificada pela posição do elo; não há outro número.

| O que entra | Ataque que passa se ficar de fora |
|---|---|
| Lançamentos (conta, valor, ordem) | O dono muda um saldo e ajusta a contrapartida |
| Conta: cliente e papel | O dono passa o saldo de um cliente para outro sem mexer em lançamento |
| Conta: nunca negativa | O dono desliga a regra e esconde que a conta podia ficar negativa (caso FTX, ADR 0013) |
| Conta e ativo: número e CAIP-19 | O dono troca de qual moeda é a dívida |
| Ativo: casas e teto | O dono sobe o teto depois de gravar um valor que devia ter sido recusado |
| Ativo: confirmações exigidas | O dono nega que creditava cedo demais |
| Depósito: saída, valor, cliente | O dono aponta o crédito para outra saída on-chain, ou libera a saída para creditá-la de novo |
| Retenção: saque, cliente, retido, valor pedido, destino | O dono liga o encerramento a outro saque ou muda o valor retido |
| Retenção: destino | O dono paga outro endereço e depois troca o registro, para dizer que o cliente pediu aquele |
| Montagem: saque e entradas | O dono apaga ou troca a montagem de um saque ainda vivo e justifica a liberação |
| Confirmação: enviado e saída | O dono aponta para outra saída como se fosse o pagamento do cliente |
| Liberação: entrada gasta e quem a gastou | O dono inventa depois a justificativa da liberação (regra B do ADR 0013) |
| Quando e operador | O dono muda a data ou o autor (ADR 0020) |
| Chave do pedido | O dono troca a chave, e o mesmo pedido é aceito de novo (regra D do ADR 0013) |
| Hash anterior | Não há cadeia |
| Posição | Nenhum ataque novo: o hash anterior já fixa a ordem. Entra porque é a identidade da transação e diz onde a cadeia quebrou |
| Identificador da cadeia, versão, algoritmo | A ponta de outro ledger, ou de outro formato, passa por esta |

**Derivados, fora do hash e recalculados pelo verificador:** saldo guardado, a linha `ponta`, a rede do ativo (ADR 0022) e o ativo repetido no lançamento.

**O verificador** não para no hash, porque o dono pode acrescentar elos falsos com o hash certo. Ele também confere, a partir dos dados:

- linha que nenhum elo descreve, elo sem o seu conteúdo e posição faltando;
- as quatro formas do ADR 0017, a soma zero, as casas e o teto;
- a conta nunca negativa, a cada elo e não só no fim: um saldo que ficou negativo e voltou também é acusado;
- o que o banco declara único: ativo, número da conta, número do saque, chave do pedido, saída creditada, saída de saque e uma conta por cliente, ativo e papel;
- que o papel combina com ter cliente e com nunca negativa;
- as regras da montagem, elo a elo (ADR 0029).

**O verificador recebe todas as pontas da série de provas (ADR 0012), não só a última.** Cada uma precisa aparecer como hash de um elo, na ordem da série; duas provas seguidas podem ter a mesma ponta. Com uma ponta só, este ataque passa: o dono muda um registro antigo, recalcula todos os elos e assina uma ponta nova. A série de pacotes não quebra, porque os pacotes antigos continuam intactos; quem quebra é a ponta antiga, que some da cadeia reescrita. A última ponta pode ser mais antiga que o fim da cadeia, e a proteção vai até o elo dela.

**De onde vêm as pontas.** O verificador não aceita uma lista de pontas pronta. Ele recebe a **união** de todos os pacotes publicados com os que a pessoa recebeu ou guardou, nunca só os do banco do dono, e segue cinco passos:

1. **Assinaturas.** Confere as duas de cada pacote da união, com as duas chaves públicas da custodiante, uma por algoritmo, que vêm do lugar de publicação. Pacote repetido, com o mesmo hash, conta uma vez.
2. **Nada falta.** Todo pacote apontado como anterior está na união.
3. **Nada sobra.** Não há dois pacotes com o mesmo anterior, nem dois que declarem não ter anterior. Se houver, o verificador mostra os dois: assinados com as mesmas chaves, eles podem provar uma troca. Não provam sempre: um operador honesto com dois ledgers e as mesmas chaves também é recusado aqui. O identificador da cadeia dentro do pacote separaria os dois casos, e fica para o SPEC.
4. **Um caminho só.** Com isso, resta uma sequência única, que passa por todos os pacotes: do que nenhum outro aponta como anterior até o que declara não ter anterior.
5. **Pontas.** Lida ao contrário, do pacote mais velho para o mais novo, essa sequência dá a ordem em que as pontas precisam aparecer na cadeia.

Se um dos passos falhar, o verificador recusa a série inteira. Se todos passarem, ele diz qual foi o último pacote e quantos conferiu, só para informar até onde foi. Os passos dependem de o hash do pacote cobrir todos os campos do conteúdo (ADR 0012): sem o "hash do anterior", daria para trocar o anterior sem mudar o hash; sem a ponta, dois pacotes com pontas diferentes contariam como repetidos.

**Por que a união.** O dono tem as chaves, então os pacotes sozinhos nunca provam que a história é a original. Na união, cada pacote original ou entra em conflito com os novos (passo 2 ou 3), ou entra no caminho e a ponta dele é cobrada na cadeia (passo 5).

**Limites declarados:**

- **Conjunto menor que o publicado.** É preciso baixar todos os pacotes, não só o mais novo. Quem confere menos não tem essa garantia, e o verificador não sabe o que faltou.
- **Pacote fora da união.** Se o dono apagou um pacote da publicação, ou nunca o publicou, e ninguém o trouxe, a história nova passa, até uma série refeita desde o primeiro pacote. Uma release imutável não impede que ele a apague (`docs/research/proof-of-reserves-publication.md`). Só percebe quem guardou o pacote que ficou fora, ou quem tem um registro dele fora do controle do dono. O carimbo de tempo, que o ADR 0012 deixa para depois, ajuda só em parte: ele data um pacote que alguém ainda tem, mas não avisa que outro sumiu.
- **Troca de chave.** Com chaves novas, os pacotes antigos falham no passo 1 e a série inteira é recusada. A v2 não define como trocar de chave.

**Nenhum pacote, antes da primeira prova:** o verificador confere a cadeia por dentro e, se nada falhar, responde "coerente por dentro, sem ponta assinada". É um resultado à parte, nunca o de uma cadeia conferida contra a série. Ele não sabe se ainda não existe prova ou se não lhe entregaram nenhuma, e manda olhar o lugar de publicação.

**A definir no SPEC, antes do primeiro código:**

- **Total do pacote e ledger.** Nenhum ADR manda comparar o total devido do pacote com a soma dos saldos dos clientes no ledger, na ponta daquele pacote. O ADR 0022 (regra 18) só compara o total com o on-chain e com a soma das folhas. Hoje, um pacote com a ponta certa e um total menor que o do ledger passa no verificador da cadeia.
- **Altura do bloco.** Nenhum passo exige que ela cresça de um pacote para o outro. O ADR 0012 põe a altura no pacote, mas não diz isso.

**Colunas do saque.** O registro de saque guarda o `valor_pedido` e o `destino` desde a retenção e ganha as colunas `saida_txid`, `saida_pos`, `entrada_txid`, `entrada_pos` e `gasta_por`, preenchidas no encerramento. A mesma saída não confirma dois saques: `UNIQUE (ativo, saida_txid, saida_pos)`, com o código `R0005`.

**Montagem.** O ledger registra quando a saída de um saque é montada e com quais entradas, e o banco e o verificador conferem a liberação e a confirmação contra isso. As regras, as recusas (`R0012` e `RH008`; `R0013`, só do código do cenário; e `R0014`, dos valores do saque) e o que o ledger continua sem ver estão no [ADR 0029](0029-montagem-do-saque-e-destino.md).

## 4. Valor zero é recusado

Um lançamento de valor zero não move nada, e uma transação só com zeros criaria um elo sem fato contábil. Nenhuma das quatro formas do ADR 0017 precisa dele: sem sobra de taxa, o lançamento da sobra não existe. O motor recusa, e o banco confere com `CHECK (v <> 0)`.

Códigos novos no catálogo de recusas (ADR 0018):

| Código | Motor | Banco | Exemplo |
|---|---|---|---|
| `R0008` | lançamento de valor zero | `23514` em `lanc_valor_nao_zero` | `0` ou `-0.00` |
| `R0009` | campo fora da forma canônica | `23514` em `valor_canonico`, `texto_canonico`, `ativo_canonico`, `saida_canonica`, `destino_canonico` ou `entrada_canonica`; `23505` em `montagem_entrada_unica` | `1e3`, `NaN`, chave com espaço |
| `R0010` | gravação fora da ponta, ou elo sem conteúdo | `RH006` nos triggers do elo, do saldo e do cadastro; `23505` em `elo_anterior_unico` | segundo elo sobre o mesmo hash anterior |
| `R0011` | cadastro ou elo não muda | `RH007` nos triggers de elo, primeiro elo, ativo e conta | UPDATE no cliente de uma conta; DELETE ou TRUNCATE nos elos |

## 5. Custo da fila

Todas as gravações passam a esperar umas pelas outras. Transações gravadas por segundo, menor e maior de 3 execuções de 1,5 s, cada uma um depósito com 2 lançamentos e o esquema completo:

| PostgreSQL | 1 conexão, `fsync` ligado | 8 conexões, `fsync` ligado | 1 conexão, desligado | 8 conexões, desligado |
|---|---|---|---|---|
| **Proposta: ponta travada** | 181 a 261 | 147 a 162 | 194 a 241 | 181 a 192 |
| Controle: sem ponta, só as contas do ADR 0016 | 221 a 289 | 184 a 198 | 215 a 230 | 172 a 262 |
| Controle: sem ponta e sem travar a carteira | 174 a 204 | 595 a 754 | 181 a 247 | 825 a 875 |

- **Com uma conexão**, que é o uso normal da v2, as faixas da proposta e dos dois controles se sobrepõem: nesta medição o custo não se distingue da variação entre execuções. Na repetição abaixo, com `fsync` ligado, as faixas também se sobrepõem: de 203 a 262, contra 192 a 246 e 191 a 221. Com ele desligado, a proposta ficou atrás: de 173 a 213, contra 221 a 327 e 237 a 257. Todos os números da repetição vêm de uma mesma execução de `node medir.mjs`, e a saída dela não foi publicada no branch.
- **Com oito conexões**, perde-se o paralelismo: de 3,7 a 5,1 vezes menos que o controle sem fila nenhuma com `fsync` ligado, e de 4,3 a 4,8 vezes com ele desligado. Os depósitos já faziam fila na conta de carteira (ADR 0016) e perdem menos: de 184 a 198 para 147 a 162 com `fsync` ligado. Em medições anteriores do mesmo dia, com um esquema quase igual, essa perda chegou a metade.
- A tabela foi medida antes de a chave do pedido ser obrigatória. Repetida com a chave, a razão com oito conexões foi de 3,6 a 4,7 com `fsync` ligado e de 4,4 a 5,7 desligado.
- A medição só grava depósitos. A retenção não toca a carteira, então o controle sem carteira é a melhor estimativa do que ela perde. Isso é inferência, não medida.
- PGlite, em memória, uma conexão: de 240 a 260 por segundo, em 3 execuções de 3.000 depósitos.
- Verificar 120.003 elos (100 mil transações e 10 mil clientes, a escala de referência): de 13,4 a 15,3 s em 3 execuções, no Node, com `crypto.subtle`. Uma execução da revisão levou 16,5 s.

Condições: 21/12/2026, máquina virtual com 4 núcleos Xeon a 2,8 GHz, Linux 6.18, Node 22.24, PostgreSQL 16.16 por soquete local, PGlite 0.6.3 (PostgreSQL 19.0). A medição usa um protótipo, com seis idas ao banco por transação. Os números não se comparam com os do ADR 0021: lá a gravação era um INSERT só, com menos triggers, e o mesmo script daquele ADR deu 1.748 por segundo nesta máquina.

O custo é aceito: a v2 roda na máquina de uma pessoa e não tem alvo de volume (ADR 0021).

## 6. Vetor de teste

Cinco elos encadeados, todos do operador `op-1`, com o ativo `rhsim:1/slip44:0`. Dados sintéticos. A coluna de bytes conta tudo que entra no SHA-256, inclusive o prefixo.

| Posição | Quando | Conteúdo | Bytes | Hash |
|---|---|---|---|---|
| 0 | `1700000000000` | `genese`, identificador `00112233445566778899aabbccddeeff`, sem chave | 110 | `7dbe62d4462cd8d6da84c61df6e0f937505725aadb76afccfbca091154cea0cb` |
| 1 | `1700000000001` | `ativo`, casas `8`, teto `21000000`, `confirmacoes` `6`, sem chave | 180 | `3f5309f97e31c57ce0bcf5164eae74edf54ff371fe73affa936c2b664d923c79` |
| 2 | `1700000000002` | `conta` `1`, nunca negativa `0`, papel `carteira`, sem cliente, sem chave | 173 | `078613a726b30347395ef870e09acc91256ffcc72d2b26994f4ef9292956bd72` |
| 3 | `1700000000003` | `conta` `2`, nunca negativa `1`, papel `disponivel`, cliente `c-1`, sem chave | 193 | `063fd341e2cd2574b4922aeaaee552efe642e30f109c2d177e9e56345195e18c` |
| 4 | `1700000000004` | `transacao`, chave `ped-1`, lançamentos conta `2` valor `1.5` e conta `1` valor `-1.5`; registro `deposito` do cliente `c-1`, ativo `rhsim:1/slip44:0`, saída `000102…1e1f` (os 32 bytes de `00` a `1f`), posição `0`, valor `1.5` | 330 | `7bd277410f71e1cd5749576fd7285f39fea4c546d30ca17a080c9eaf168902c1` |

Bytes do elo 0:

```text
7265696e686f6c642f6361646569612f312f7368612d3235360a0000000667656e6573650000000130000000000000000d31373030303030303030303030000000046f702d3100000000000000203030313132323333343435353636373738383939616162626363646465656666
```

Bytes do elo 4:

```text
7265696e686f6c642f6361646569612f312f7368612d3235360a000000097472616e736163616f000000013400000020063fd341e2cd2574b4922aeaaee552efe642e30f109c2d177e9e56345195e18c0000000d31373030303030303030303034000000046f702d3100000001000000057065642d3100000002000000013200000003312e350000000131000000042d312e3500000001000000086465706f7369746f0000000500000007636c69656e746500000003632d3100000005617469766f00000010726873696d3a312f736c697034343a300000000a73616964615f7478696400000040303030313032303330343035303630373038303930613062306330643065306631303131313231333134313531363137313831393161316231633164316531660000000973616964615f706f7300000001300000000576616c6f7200000003312e35
```

## Evidência

Protótipo descartável no branch [`research/formato-da-cadeia`](https://github.com/Bossmann007/reinhold/tree/research/formato-da-cadeia/docs/research/formato-da-cadeia). Os experimentos anteriores (`cadeia.mjs` e `junto.mjs`, no branch `research/experimentos`) foram repetidos em 21/12/2026 com o mesmo resultado da #38.

| Comando | Resultado |
|---|---|
| `node cadeia.mjs` | sem trava, 50 de 50 rodadas bifurcaram; `UNIQUE`, 0 de 50 com metade recusada (`23505`); ponta travada, 0 de 50 e 100 aceitas |
| `node junto.mjs` | troca de cliente não acusada; valor zero aceito |
| `node impasse.mjs` | proposta: 2 conexões com contas cruzadas, 200 de 200 aceitas; 8 conexões com contas cruzadas, depósitos e cadastro, 400 de 400 aceitas |
| idem, controles | uma conexão ponta→conta e outra conta→ponta: impasse (`40P01`) em 20 de 20; contas cruzadas sem ponta nem ordem: 20 de 20; papel do motor travando conta: `42501`; **limite**, papel do motor travando o saque com `SELECT` antes da ponta: 20 de 20 |
| `node ataques.mjs`, bifurcação | recusada pelo trigger (`RH006`); sem o trigger, pela restrição (`23505`); **controle** sem os dois, a cadeia bifurca e o verificador acusa; 50 rodadas com 2 conexões, 0 bifurcações e 100 aceitas |
| idem, troca de cliente da conta | motor `42501`; dono `RH007`; dono com o trigger desligado, acusado no elo da conta; **controle** com só lançamentos no hash, passa |
| idem, registro alterado pelo dono | depósito (saída, valor, cliente), saque (retido, saída, entrada gasta), ativo (casas, teto, confirmações), quando, operador, chave e identificador: todos acusados; **controle**, todos passam |
| idem, cadeia recalculada inteira | acusada pela ponta assinada; **controle** aceitando a ponta de dentro do banco, passa |
| idem, reescreve e assina de novo | o dono troca a saída de um depósito antigo, recalcula tudo, deposita mais e assina P2: com a lista de pontas P1, P, P2, acusado; **controle** com só a ponta P2, passa; a cadeia honesta que cresceu confere com a série inteira |
| idem, limite do protótipo | ele recebe a lista de pontas pronta e recusa a lista vazia. Não abre pacote, não confere assinatura e não segue o hash do anterior; essa parte do item 3 ainda não tem teste no branch |
| idem, chave e CAIP-19 | depósito e retenção sem chave: `R0003` e `RH002`; `slip44:00`: `R0009` e `23514`. **Falta no protótipo:** o erro sem chave sai igual ao de forma errada, sem nome, e não há o par, que é o mesmo pedido com chave sendo aceito. O teste do produto precisa dos dois |
| `node impasse.mjs`, leitura da prova | gravação no meio da leitura: em `REPEATABLE READ`, o devido lido bate com a ponta lida; **controle** em `READ COMMITTED`, não bate |
| `node ataques.mjs`, bug do motor direto no banco | elo sem conteúdo, conta em elo antigo, lançamento em elo de conta, lançamentos que não começam na linha 1 e ponta apagada: `RH006`; um lançamento só: `RH004`; segunda conta do mesmo papel: `23505` |
| idem, elo falso com hash certo, sem as travas do banco | a mesma saída creditada de novo e o crédito a outro cliente: gravados, e acusados pelo verificador |
| `node ambiguidade.mjs` | com separador `\|`, dois elos diferentes dão os mesmos bytes; com tamanho, não. Os 16 elos de `recusas.json` são recusados em JavaScript e em Python |
| `node vetor.mjs`, `python3 formato.py`, `node navegador.cjs` | os cinco hashes batem no Node, no Python e no Chromium 159. O codificador em Python foi escrito por um agente que só leu o texto dos itens 2 e 6, sem os hashes nem o código em JavaScript, e acertou os cinco de primeira; depois da revisão entraram nele as recusas novas do texto. Ele também decodifica, e 2.005 elos voltaram iguais |
| `node pglite.mjs`, `node medir.mjs`, `node medir.mjs verificar` | números do item 5 |

Origens públicas:
- `FOR NO KEY UPDATE` exige direito de `UPDATE`, e o `ORDER BY` com trava pode devolver linha já mudada: [select.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/ref/select.sgml);
- impasse se evita travando sempre na mesma ordem: [mvcc.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/mvcc.sgml);
- `min_scale`: [func-math.sgml](https://github.com/postgres/postgres/blob/master/doc/src/sgml/func/func-math.sgml);
- prefixos diferentes por uso do hash: RFC 6962, em `docs/research/proof-of-liabilities.md`.

## Rejeitados

- **Travas:**
  - Só `UNIQUE` no hash anterior, porque metade das gravações simultâneas é recusada e precisa repetir.
  - Contas antes da ponta, porque entra em impasse com qualquer caminho que comece pela ponta, e o motor não sabe a posição do elo antes de travar.
  - Travar o último elo com `ORDER BY ... LIMIT 1`, porque quem espera acorda com o elo velho (20 de 20 no teste).
  - Trava consultiva, porque nada no banco obriga a usá-la.
  - Encadear depois, em lote, para manter o paralelismo: enquanto o lote não fecha, há transação gravada fora da cadeia.
- **Bytes:**
  - Texto com separador, porque é ambíguo.
  - JSON canônico ([JCS, RFC 8785](https://github.com/cyberphone/json-canonicalization)), porque os números dele são os do JavaScript e os valores teriam de ir como texto de qualquer jeito; sobra uma regra de ordenação e de escape a mais para cada implementação errar.
  - CBOR determinístico, porque pede biblioteca ou um codificador próprio maior que as três peças acima. A especificação não foi aberta aqui.
  - Unicode livre, porque a mesma palavra tem mais de uma sequência de bytes e o `TextEncoder` troca textos inválidos diferentes pelo mesmo caractere.
  - Data em texto ou `timestamptz`, porque o texto depende do fuso da sessão, e o banco guarda microssegundos que o `Date` do JavaScript perde: o dono mudaria esses dígitos sem ser acusado.
- **Cobertura:**
  - Só lançamentos, pelo ataque da #38.
  - Repetir os dados da conta em cada transação, porque uma conta sem movimento ficaria fora do hash.
  - Uma cadeia para o cadastro e outra para as transações, porque seriam duas pontas para assinar, sem ordem entre elas.
- **Série de provas:** conferir só os pacotes recebidos e comparar o último hash e a contagem com a publicação, porque passa sem apagar nada: publicados P1, P e N2; recebidos P1, N e N2, com N apontando para P1 e N2 para N. O último hash bate, e são três pacotes dos dois lados.
- **Valor zero:** aceitar e ignorar, porque o elo existiria sem fato contábil.

## Consequências

- **Cadastro não muda no formato 1**, nem o teto de um ativo de oferta variável. Mudar exige ADR e versão nova.
- **Endereços da carteira ficam fora da cadeia** (ADR 0022, regra 23). O cliente os confere no pacote assinado da prova, com a prova de controle (ADR 0012), não no ledger.
- **O banco não recalcula o hash** (ADR 0009). Se um bug do motor gravar um hash errado, só o verificador mostra, e o elo não tem conserto. Por isso todo teste que grava termina com o verificador.
- **O que veio depois da última ponta publicada não tem proteção.** O dono pode recalcular esse trecho. O que veio antes só está protegido para quem confere com a união dos pacotes, com os limites do item 3.
- **Transação sem efeito líquido** (`+5` e `-5` na mesma conta de carteira) continua aceita: tem valor diferente de zero e soma zero.
- Um relógio adiantado por engano fixa o quando de todos os elos seguintes até o relógio real alcançá-lo (regra do maior, ADR 0020).
- O verificador da cadeia precisa dos dados de todas as contas, então é de quem opera e de quem audita. O verificador do cliente (ADR 0018) não recebe a cadeia: dela, só vê a ponta que vem em cada pacote da prova. `crypto.subtle` só existe em página servida por HTTPS ou em `localhost`.
- **O símbolo do ativo** só aparece na tela e não está em nenhum registro. Guardá-lo na cadeia exige decidir antes da primeira cadeia gravada por código do produto e guardada (item 2), ou versão nova.
- Este ADR emenda os ADRs 0009, 0010, 0012, 0013, 0014, 0016, 0017, 0018, 0020 e 0021.
- Entram no glossário "Elo", "Primeiro elo", "Registro do cenário" e "Forma canônica".

Emendado pelo [ADR 0029](0029-montagem-do-saque-e-destino.md) (21/12/2026): entram o tipo `anotacao`, o registro `montagem` e os campos `valor_pedido` e `destino`, e a exigência de versão nova passa a valer da primeira cadeia gravada por código do produto e guardada. O texto acima já traz a emenda; o protótipo citado na evidência é anterior a ela.
