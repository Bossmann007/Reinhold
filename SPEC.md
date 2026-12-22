# Reinhold v2: o que construir, em que ordem e como conferir

Approved:

Rascunho de 22/12/2026. O código só começa quando o Enzo preencher a linha acima, que cobre a ordem das fatias e a fatia 1. As outras são detalhadas aqui, uma por vez, antes de começar, e cada mudança pede novo `Approved:`. A ordem vem do [ADR 0030](docs/adr/0030-etiquetas-e-mapa-antes-do-ledger.md).

## Fatias

1. **Buscador com duas fontes pequenas:** Bitfinex (nível A) e a lista de sanções da OFAC (nível S), do download à resposta. Detalhada abaixo.
2. **OKX:** ZIP, CSV de 75 MB com cabeçalho em duas partes, link da página que responde 404 e, se o arquivo trouxer, a assinatura de cada endereço.
3. **HTX, Bybit e Binance:** vários endereços por célula na Bybit; na Binance, um endereço interno da página, que pode mudar sem aviso, e linhas guardadas por um custodiante de terceiro, que a etiqueta precisa citar.
4. **GraphSense:** YAML; pula o que vem do Etherscan, os pacotes de sanção (cópias velhas) e o que marca pessoas; conta uma vez as fontes que copiam a mesma origem.
5. **Etiquetas próprias:** arquivo local da pessoa, fora do repositório, com a mesma prova obrigatória.
6. **Mapa de rastreio:** lê o CSV do buscador. Antes, um ADR decide de onde vêm as transações.
7. **Motor:** soma zero, conta nunca negativa, PGlite e `atacar flexcoin` (sugestão da issue #40).
8. **Cadeia de hashes e verificador** (ADR 0027).
9. **Cenário da custodiante** (ADRs 0011, 0017 e 0028).
10. **Prova de reservas e verificador do cliente** (ADRs 0012 e 0018). O verificador nunca aceita quando há exceção (requisito em [`docs/prior-art.md`](docs/prior-art.md)).
11. **Museu dos colapsos, README final e primeira release** (ADRs 0014 e 0015).

## Regras de todas as fatias de etiqueta

- **Níveis:** o nível diz de onde o arquivo foi baixado, não se a etiqueta é verdadeira.
  - **A:** a própria corretora publicou, e o arquivo veio dela.
  - **B:** base curada, com fonte em cada registro.
  - **C:** inferida ou da comunidade.
  - **S:** sanção ou bloqueio. Não é um degrau abaixo de C: é outra informação, e aparece junto com as outras.
- **Texto:** "publicado por X", nunca "é de X". Estar numa lista de reservas mostra que a corretora o declarou, sem dizer se é dela ou de depósito de cliente.
- **Duas datas:** a data que a lista declara e a data em que foi baixada. Se a lista não declara data, a saída diz isso.
- **Conflito:** todas as etiquetas aparecem, e a saída avisa que divergem. O programa não escolhe.
- **Prova:** link, trecho e data (ADR 0025). O trecho é a linha original da lista.
- **Termos:** cada fonte só entra depois que alguém leu a licença ou os termos de uso dela e os registrou.
- **Alcance:** só a OKX publica muitos endereços da Tron (474.530). As outras publicam dezenas, quase sempre carteiras principais: Binance 47, Bybit 41, HTX 15 e Bitfinex 2. Um endereço de depósito da Binance, por exemplo, sai "sem etiqueta", e a resposta avisa isso. Contagens de 21/12/2026; HTX e Bitfinex foram repetidas em 22/12/2026, as outras não.

## Fatia 1: buscador com Bitfinex e OFAC

**Objetivo:** a pessoa baixa duas listas, pergunta por um endereço e recebe cada etiqueta com a prova, sem que o endereço saia da máquina.

**Por que estas duas:** são texto simples, estão no GitHub e exercitam dois níveis e três redes. ZIP, YAML e arquivo grande ficam para as fatias que precisam deles.

### Comportamento

- `reinhold etiquetas baixar` (`labels fetch`) baixa as listas. É o único comando que usa a rede.
  - Bitfinex: [`wallets.txt`](https://raw.githubusercontent.com/bitfinexcom/pub/main/wallets.txt).
  - OFAC: os `.txt` de XBT, ETH, TRX, USDT, USDC, ETC, ARB e BSC no [branch `lists` de 0xB10C](https://github.com/0xB10C/ofac-sanctioned-digital-currency-addresses/tree/lists).
- Cada lista fica em `~/.reinhold/etiquetas/<fonte>/`: o arquivo original, um CSV no formato da saída e um manifesto com URL, data, tamanho e SHA-256. A troca só acontece depois que tudo foi conferido.
- `reinhold etiquetas buscar <endereço>` (`labels find`) ou `--arquivo <lista>`, um endereço por linha. `--csv` troca o texto por CSV.
- **Três respostas possíveis:** `etiquetado`, `sem_etiqueta` (com as fontes consultadas, a data de cada uma e o aviso de que isso não prova nada, porque a maioria das corretoras não publica endereços de depósito) e `recusado` (com o motivo).
- **Colunas do CSV:** `endereco, rede, etiqueta, nivel, fonte, link, data, resultado, baixado_em, trecho`. É o formato que o mapa vai ler. `data` fica vazia se a lista não a declara.
- **Redes:** Bitcoin, Tron e EVM. A rede vem do formato do endereço, não do nome da lista: em 22/12/2026, a lista XBT da OFAC tinha um endereço da Tron.
- **Forma canônica:**
  - Bitcoin: Base58Check, Bech32 e Bech32m com o dígito de controle conferido.
  - Tron: Base58Check com prefixo `T`.
  - EVM: guardado em minúsculas. Com maiúsculas e minúsculas misturadas, o [EIP-55](https://github.com/ethereum/ERCs/blob/master/ERCS/erc-55.md) é conferido. Se falhar na busca, é recusado, com a instrução de conferir e, se estiver certo, escrever em minúsculas. Se falhar numa lista, entra em minúsculas e o relatório avisa: a lista da Bitfinex tem um caso.
- **Saída do `baixar`:** por fonte, quantos endereços entraram e quantos ficaram de fora, por motivo. Nada some calado.
- **Código de saída:** 0 se todo endereço teve resposta, 1 se algum foi recusado, 2 se o comando está errado ou falta fonte.

### Onde guardar

Arquivo CSV próprio, lido inteiro a cada busca, sem índice. Medido em 22/12/2026 com 1 milhão de endereços sintéticos (Node 22.24.0, 4 núcleos):

| Opção | Um endereço | 10 mil endereços | Em disco | Observação |
|---|---|---|---|---|
| **CSV próprio** | 0,3 s, 75 MB de memória | 0,4 s | 107 MB | Sem dependência; dá para abrir e conferir. Conferir o SHA-256 a cada busca não está na conta: cerca de 0,1 s |
| `node:sqlite` | 1 ms, com o banco pronto | 0,1 s | 160 MB | 4 s de carga; ainda [experimental no Node 22](https://github.com/nodejs/node/blob/v22.x/doc/api/sqlite.md) |
| PGlite 0.6.4 | 0,3 s, 288 MB de memória | não medido | 390 MB | 3 s de carga, fora a criação do banco |

Rever se o mapa precisar de muitas buscas seguidas no mesmo processo; a troca seria para o `node:sqlite`.

### Dependência

`@noble/hashes` (MIT), só para o Keccak-256 do EIP-55, que o `node:crypto` do Node 22 não tem. Já viria com o `@noble/post-quantum` da fatia 10. Sem ela, um erro de digitação em endereço EVM viraria "sem etiqueta".

### Fora

- Qualquer outra fonte, etiqueta própria, mapa e transações.
- Saldo, dono provável e agrupamento de endereços.
- Nome da pessoa sancionada: a cópia de 0xB10C traz só o endereço, e o ADR 0025 pede a pesquisa legal antes.
- Outras redes: são recusadas como "rede não suportada", nunca como "sem etiqueta".

### Critérios de aceite

1. Um endereço da lista da Bitfinex devolve nível A, "publicado por Bitfinex", link, trecho, "a lista não declara data" e a data do download.
2. Um endereço da lista da OFAC devolve nível S e o texto "consta na lista", sem nome.
3. Um endereço nas duas listas (dados inventados) devolve as duas etiquetas.
4. Um endereço válido fora das listas devolve `sem_etiqueta` com as duas fontes e as datas.
5. Um caractere trocado em endereço de cada rede devolve `recusado`.
6. O mesmo endereço EVM em minúsculas e com EIP-55 correto dá a mesma resposta.
7. Um arquivo com três endereços, um deles inválido, responde aos três, na ordem, e sai com código 1.
8. O CSV lido de volta dá os mesmos valores, inclusive com vírgula e aspas.
9. O SHA-256 do manifesto bate com o do arquivo guardado.
10. As mensagens existem em português e em inglês (ADR 0018).

### Ataques e erros

| Caso | Resultado exigido |
|---|---|
| A busca tenta usar a rede | O teste troca `net`, `tls`, `dns`, `dgram`, `fetch` e `child_process` por versões que falham: a busca termina igual. Outro teste confere que os módulos da busca não importam nada de rede |
| O download leva um endereço junto | Um servidor local grava tudo que recebe depois de uma busca: só os caminhos do catálogo, sem parâmetro nem corpo |
| A busca deixa rastro | Nenhum arquivo novo ou alterado em `~/.reinhold` |
| Nenhuma lista baixada | Erro com código 2, nunca `sem_etiqueta` |
| Só uma das listas baixada | Responde, diz qual falta e sai com código 2 |
| 404, queda no meio, página HTML no lugar da lista ou lista sem endereço válido | Mantém a lista anterior, com a data dela, e avisa |
| Redirecionamento para outro servidor ou para HTTP; arquivo acima do limite da fonte | Recusa |
| CSV guardado foi alterado | A busca recusa a fonte: o manifesto também guarda o SHA-256 do CSV |
| Etiqueta com sequência de controle do terminal | Os caracteres de controle, inclusive quebra de linha, são escapados ao importar |
| Etiqueta que começa com `=`, `+`, `-` ou `@` | O CSV não vira fórmula ao abrir numa planilha |
| Endereço que saiu da lista da OFAC | Depois do novo download, a etiqueta S some |

**Limites declarados:**
- quem publica a lista vê o IP de quem baixa;
- o endereço digitado fica no histórico do terminal, e `--arquivo` evita isso;
- abrir o link de uma etiqueta usa a rede, e em algumas bases o link contém o próprio endereço;
- o SHA-256 prova que o arquivo não mudou depois do download, não que a origem dizia a verdade;
- quem controla a máquina altera a lista e o manifesto juntos.

### Como verificar

- `npm ci && npm test`, com listas pequenas inventadas e o servidor local. O CI não depende da rede.
- À mão, uma vez: baixar as listas reais e buscar um endereço que a Bitfinex publica como dela. A saída vai para o PR.
- `scripts/verify origin/main` com código 0.
- **Pronto** só quando o Enzo usar num caso dele.
