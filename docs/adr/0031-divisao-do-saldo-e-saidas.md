# Divisão do saldo na árvore e saídas do mesmo ledger

**Status: proposto em 22/12/2026 e aprovado pelo Enzo em 23/12/2026.** O pedido é do Enzo: melhorar a árvore de Merkle da custodiante e preparar as entregas à Receita, da pessoa em autocustódia até a custodiante. As fatias 14, 16 e 17, que usam estas decisões, só começam com a própria linha `Approved:` no [`SPEC.md`](../../SPEC.md).

São cinco decisões:

1. o saldo é dividido em 8 partes, por cortes sorteados por igual;
2. todas as saídas nascem do mesmo ledger, como arquivos que a pessoa revisa e envia;
3. nome e CPF ficam fora do ledger e só se juntam na exportação;
4. o pacote da prova é publicado e carimbado no Bitcoin;
5. o arquivo do Banco Central espera o formato novo.

## 1. Divisão do saldo

O ADR 0012 manda dividir o saldo em várias folhas, mas não diz em quantas nem como. O "como" pesa mais que o "quantas".

- **Regra:** o saldo `B`, em unidades mínimas do ativo (satoshi, wei), é cortado em `k = min(8, B)` partes. Sorteiam-se `k − 1` pontos diferentes entre 1 e `B − 1`, todos com a mesma chance, e as partes são as distâncias entre eles. Toda parte é positiva e a soma é exata.
- **Sorteio:** gerador criptográfico do sistema, com rejeição, sem resto de divisão. Nos testes, a semente de dados (ADR 0014) entra como parâmetro da biblioteca, nunca por opção do comando.
- **Nonce:** cada folha tem o seu, derivado do nonce secreto do cliente naquela captura e do número da parte, por função de sentido único: quem vê o de uma folha não chega ao das outras.
- **Ordem:** as folhas são embaralhadas de novo a cada captura, com o mesmo tipo de sorteio.
- **O que não muda:** SHA-256, uma árvore por ativo, dois filhos por nó e o resto do ADR 0012.

Quanto o vizinho imediato vê, em 400 mil saldos simulados por linha:

| Como corta | Partes | Alguma parte tem 90% ou mais do saldo | Alguma parte tem metade ou mais | Uma parte vezes `k` acerta o saldo com erro de até 10% |
|---|---|---|---|---|
| uma parte do que sobrou por vez | 4 | 10,55% | 71,94% | 5,35% |
| uma parte do que sobrou por vez | 8 | 10,51% | 69,25% | 2,49% |
| cortes sorteados por igual | 4 | 0,40% | 50,06% | 8,39% |
| **cortes sorteados por igual** | **8** | **0,00%** | **6,29%** | **7,89%** |
| partes iguais | 8 | 0,00% | 0,00% | 100,00% |

- Sortear uma parte do que sobrou por vez não melhora de 4 para 8 partes: a primeira parte sozinha passa de 90% em cerca de 1 caso em 10.
- Partes iguais escondem o tamanho da fatia, mas quem vê uma multiplica por 8 e descobre o saldo.

A regra escolhida, numa árvore completa de um ativo:

| Clientes | Folhas | Gerar a árvore | Provas de um cliente | Conferir as 8 folhas |
|---|---|---|---|---|
| 10 mil (escala de referência) | 80 mil | 0,90 a 0,93 s | 6,7 KB | 0,7 a 1,5 ms |
| 100 mil | 800 mil | 7,6 a 7,7 s | 7,9 KB | cerca de 0,6 ms |

Comparações com um saldo por folha e 100 mil clientes, salvo indicação:

| Opção | Resultado | Decisão |
|---|---|---|
| SHA-256 do Node, SHA-256 e BLAKE3 da `@noble/hashes` | 778, 895 e 774 ms | fica SHA-256: a troca não traz ganho relevante |
| 2, 4, 8 e 16 filhos por nó | prova de 0,9, 1,2, 1,8 e 2,9 KB; 673, 596, 464 e 446 ms | ficam 2: a prova é a menor |
| 4 árvores de um ativo ou 1 árvore de 4 ativos (10 mil clientes, 4 partes) | 12,5 KB e 953 ms, ou 6,2 KB e 329 ms | ficam separadas: a árvore única mostra ao vizinho a composição da carteira |

**Condições:** teste descartável, fora do repositório, em 22/12/2026. Apple M4, 10 núcleos, 16 GB, Node 26.13.1, `@noble/hashes` 2.5.1, saldos inventados. A máquina estava ocupada (carga de 10 a 24), então os tempos são aproximados e não se comparam com os do ADR 0021. Duas execuções na tabela da regra escolhida; mediana de 3 ou 5 repetições na de comparações. Não medido: Node 22, navegador, assinatura e leitura do banco.

**Ataques no protótipo:** foram recusados total diminuído, irmão alterado, irmão negativo, caminho encurtado e tamanho errado da árvore; e uma folha duplicada deu outra raiz.

**Limites declarados:**
- a divisão reduz o que o vizinho aprende, mas não esconde tudo. Somas parciais aparecem nos níveis de cima, e o tamanho da árvore indica o número de clientes;
- com poucos clientes ela protege pouco. Com dois, cada um descobre o saldo do outro pelo total;
- a tabela mede só o vizinho imediato, não clientes que juntam as suas provas;
- com prova todo dia, a diferença entre um total e o do dia seguinte mostra as entradas e saídas, e um cliente muito grande pode ser reconhecido por elas;
- esconder os valores de verdade exige prova de conhecimento zero, que continua como evolução (ADR 0012).

## 2. Saídas do mesmo ledger

| Quem | Para quem | Saída | Fatia |
|---|---|---|---|
| Custodiante | Clientes e público | pacote da prova e carimbo | 14 |
| Custodiante | Receita | DeCripto, leiaute de prestadora | 16 |
| Custodiante | Contador, que envia à Receita | Diário e Razão auxiliares, para a ECD | 16 |
| Pessoa em autocustódia | Receita | DeCripto, leiaute de quem não usa prestadora | 1 (ADR 0032) |
| Custodiante | Banco Central | saldos, carteiras e prova de reservas | 17, pendente |

**Regras de toda saída:**
- **O Reinhold gera o arquivo; a pessoa revisa, assina e envia.** Ele não entra no e-CAC, não pede senha nem certificado e não transmite. Não encontrei envio automático oficial para a DeCripto.
- **Nada é adivinhado.** O que o ledger não sabe vem do complemento (parte 3). Se falta campo obrigatório, a saída é recusada, com a lista do que falta.
- **Nas saídas da custodiante, só parte de cadeia conferida.** A da pessoa parte do registro, que não tem cadeia (ADR 0032). O verificador roda antes (ADR 0027). O resumo da saída diz a ponta usada, o período e o SHA-256 do arquivo.
- **O leiaute tem versão.** Cada saída grava o nome e a versão do manual que seguiu.
- **Só na máquina da pessoa.** O arquivo tem dado pessoal: sai com permissão só do dono, fora do repositório, e nunca vai para issue, teste, release ou pacote publicado.
- **Na demonstração, tudo é inventado,** e o CPF tem dígito verificador inválido de propósito, para não ser o de ninguém.

### DeCripto da custodiante

Leiaute do capítulo 4 do manual 2.0. As transações do ADR 0017 viram registros assim:

| No ledger | Na DeCripto |
|---|---|
| Depósito | `0350`, transferência para a conta do cliente |
| Confirmação do saque | `0450`, ou `0650` se o destino é carteira não vinculada a uma prestadora. O valor é o pedido; a taxa real vai no campo de taxa |
| Retenção, montagem e liberação | nada: não são operação do cliente com terceiro |
| Saldo em 31/12 | `1000` e `1010`, na entrega de janeiro. Soma o disponível e o em saque |
| Compra, venda e permuta (`0110`, `0210`) | não existem no cenário. Cada uma precisa antes de um ADR com a sua forma (ADR 0017) |
| `2000` e filhos, do padrão internacional CARF | fora. O `2000` é obrigatório em janeiro: a saída desse mês avisa que o arquivo está incompleto |

- **Ligação com o ledger:** o campo opcional `OperacaoID` recebe o hash do elo da transação. É uso nosso: a Receita não o confere contra a cadeia. Ele também liga o arquivo, que tem CPF, ao ledger: quem tiver os dois sabe de quem é cada transação. Vale o mesmo para o Razão auxiliar.
- **Casas decimais:** a quantidade tem 10 casas no leiaute, e ativos como ETH e NEAR têm 18 e 24. O ledger continua exato (ADR 0010). A saída arredonda para a casa mais próxima e lista cada diferença; quantidade que viraria zero é recusada. A IN pede a quantidade "até a décima casa decimal" (art. 9º, V, para a pessoa) e não diz se arredonda ou corta: um contador precisa confirmar.

### Diário e Razão, para a ECD

- **Quem entrega:** empresa obrigada à escrituração digital. A pessoa física comum não entrega.
- **O que o Reinhold gera:** um Diário auxiliar e um Razão auxiliar do cripto custodiado, em CSV, com data, conta, débito, crédito, quantidade, valor em reais e hash do elo. Não é a contabilidade da empresa nem o arquivo final da ECD: plano de contas, escolha do livro principal, assinatura e envio são do contador.
- **Onde o hash entra na ECD:** o Razão auxiliar (livro `Z`) tem colunas definidas por quem escritura (`I510` e `I550`), então cabem a quantidade e o hash do elo. O livro principal leva o hash de cada livro auxiliar no `I012`; esse hash é o que o programa da ECD calcula, não o nosso.
- **Centavos:** o ledger soma zero em quantidade, e a conversão para reais pode sobrar 1 centavo. Em cada transação, a última partida absorve a diferença, para débito e crédito baterem.

### DeCripto da pessoa em autocustódia

- **Quando entrega:** se as operações sem prestadora passam de R$ 35 mil no mês (IN RFB 2.291/2025, art. 5º). O resumo mostra a soma do mês e o limite, e não decide por ela.
- **Leiaute:** capítulo 6 do manual, com os registros `0110`, `0120`, `0210`, `0350`, `0450`, `0550`, `0650`, `0750` e `0980`. O `0980` pede o hash da transação na blockchain, para operações de contrato inteligente feitas de uma vez só.
- **Alternativa:** existe formulário online no e-CAC para esse caso. Por isso o resumo também sai legível, na ordem dos campos, para quem prefere digitar.
- **É a fatia 1.** O [ADR 0032](0032-base-autocustodia-local.md) a detalha: um registro com endereços, chaves públicas, transações e o que a pessoa informa sobre cada uma, nunca frase-semente nem chave (ADR 0002).

## 3. Identidade só na exportação

O cliente continua sendo um identificador opaco no ledger (ADR 0011). O que as saídas pedem a mais fica num arquivo separado, o **complemento**:

- por cliente: tipo de documento, CPF ou CNPJ, nome e país;
- por ativo e dia: valor em reais e de onde veio;
- por transação, quando preciso: tipo da transferência e se o destino é de uma prestadora.

O complemento fica na máquina de quem opera, fora do banco e da cadeia. Assim, a cadeia não guarda para sempre um dado pessoal, e ele pode ser corrigido ou apagado. Apagá-lo não apaga as cópias que já saíram nos arquivos. Ele é gravado só para o dono, sem cifra própria: quem opera precisa de disco cifrado. O custo é que o ledger não prova que o CPF ligado ao cliente é o certo.

O uso com gente real está fora desta decisão: antes dele, alguém da área jurídica precisa olhar prazo de guarda e LGPD.

## 4. Pacote publicado e carimbado

- **O que é publicado:** o pacote do ADR 0012, com a raiz e o total de cada ativo, a altura do bloco, a ponta da cadeia, o hash do pacote anterior e as duas assinaturas. Os totais são públicos, porque o cliente precisa deles para conferir. Saldo de cliente, prova de inclusão e complemento nunca vão.
- **O carimbo:** OpenTimestamps sobre o arquivo assinado, que gera um `.ots` publicado ao lado. Só um hash sai da máquina.
- **Como, sem dependência nova:** a pessoa roda o cliente oficial (`ots stamp <pacote>`), instalado por ela. Ele é LGPL-3.0 e não entra no repositório nem na release (ADR 0023). O Reinhold só documenta o passo.
- **O que ele prova:** que o pacote existia até aquela data. A confirmação leva algumas horas, e conferir sem confiar em terceiro exige um nó de Bitcoin. A falta do carimbo não reprova a prova.
- **O que ele não prova:** que todos viram o mesmo pacote. Isso continua dependendo do lugar único de publicação e de quem guarda os pacotes (ADR 0027).

## 5. Banco Central: pendente

A prova de reservas vai para o Banco Central, não para a Receita. A Res. BCB 629, de 15/12/2026, vale a partir de 1º/1/2027:
- a prova é mensal até julho de 2027 e diária a partir de 1º de agosto (arts. 11 e 12);
- a posição do cliente vai separada quando o estoque ou o fluxo do dia chega a US$ 10 mil (art. 5º);
- os dados e cálculos ficam guardados por 5 anos (art. 19);
- a forma, o canal e as tabelas de códigos ainda serão definidos (art. 20).

Os documentos em uso, 5710 e 5711, não têm campo para raiz, hash ou assinatura. A resolução não os cita, e o escritório Pinheiro Neto espera novos leiautes. Escrever um exportador agora seria trabalho para jogar fora. A fatia 17 só é detalhada quando o Banco Central publicar o formato. O pacote e a cadeia já servem como memória de cálculo.

## Conferência com os ADRs atuais

| ADR | Situação |
|---|---|
| 0002, 0003 | Mantidos: nenhuma chave, tudo na máquina da pessoa |
| 0010 | Mantido no ledger. O arredondamento existe só no arquivo de saída e é listado |
| 0011 | Mantido: cliente opaco, identidade fora do Reinhold até a exportação |
| 0012 | **Emendado:** define a divisão; o carimbo deixa de ser "para depois"; a frequência mensal citada lá muda com a Res. 629 |
| 0017 | Mantido: nenhuma forma nova de transação |
| 0018 | **Emendado:** entram os comandos de saída, com nome definido no detalhamento da fatia |
| 0021 | Mantido: estes números não são alvo |
| 0023 | Mantido: nenhuma dependência nem código novo |
| 0024, 0030 | **Emendados:** entram as saídas da custodiante e o arquivo do Banco Central. A ordem das fatias é a do ADR 0032 |
| 0027 | Mantido: a saída lê a cadeia e não acrescenta elo |

## Rejeitados

- **Partes iguais ou uma parte do que sobrou por vez,** pela tabela da parte 1.
- **16 partes ou mais:** não medido. Dobraria a prova para melhorar uma exposição de 90% que já está em 0,00%.
- **CPF no ledger, mesmo cifrado ou em hash:** a cadeia não deixa apagar, e o hash de um CPF se descobre testando todos.
- **Enviar à Receita pelo programa:** exigiria a senha ou o certificado da pessoa.
- **Gerar o arquivo final da ECD:** exigiria a contabilidade inteira da empresa.
- **Biblioteca de carimbo dentro do projeto:** a oficial é LGPL-3.0, e o comando externo resolve.

## Fontes

Lidas em 22/12/2026: [manual da DeCripto, versão 2.0](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/manuais/manual-orientacao-leiaute-criptoativos/manualdecripto_v2.pdf) (ADE Copes 1/2026); [IN RFB 2.291/2025](https://normasinternet2.receita.fazenda.gov.br/#/consulta/externa/147709); [IN RFB 2.003/2021](http://sped.rfb.gov.br/pagina/show/5727); [manual da ECD, leiaute 9, janeiro de 2026](http://sped.rfb.gov.br/estatico/66/D1D73A379CB13BC5CDE7B7948B1F6C48967CCE/Manual_de_Orienta%C3%A7%C3%A3o_da_ECD_Leiaute_9_janeiro_2026.pdf) (itens 1.6 a 1.8, `I012`, `I510`); [Res. BCB 629/2026](https://www.bcb.gov.br/estabilidadefinanceira/exibenormativo?numero=629&tipo=Resolu%C3%A7%C3%A3o+BCB); documentos [5710](https://www.bcb.gov.br/content/estabilidadefinanceira/Documents/Leiaute_de_documentos/5710_V0.pdf) e [5711](https://www.bcb.gov.br/content/estabilidadefinanceira/Documents/Leiaute_de_documentos/5711_V0.pdf); [análise do Pinheiro Neto](https://pinheironeto.com.br/conhecimento-juridico/alerta/banco-central-disciplina-a-remessa-de-informacoes-sobre-custodia-provas-de-reservas-e-staking-pelas-prestadoras-de-servicos-de-ativos-virtuais), só em trecho de busca; [cliente do OpenTimestamps](https://github.com/opentimestamps/opentimestamps-client). A divisão e o embaralhamento vêm da BitMEX (`docs/research/proof-of-liabilities.md`).

**Não verificado:** nenhum arquivo foi testado nos programas da Receita, e nenhum contador ou advogado revisou este texto.

## O que a aprovação mudou nos outros documentos

- Os ADRs 0012, 0018, 0024 e 0030 ganham a linha "Emendado por".
- Entram no `CONTEXT.md`: Divisão do saldo, Saída, Complemento e Carimbo.
- O `THREAT_MODEL.md` muda a linha 16 e ganha duas: complemento vazado e saída com campo errado.
- O `docs/research/legal.md` recebe a Res. BCB 629.
- A divisão entra nos testes da fatia 14: soma exata, partes positivas, saldos de 1 a 9 unidades e a tabela de exposição com semente fixa.
