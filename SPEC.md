# Reinhold v2: o que construir, em que ordem e como conferir

Approved:

Rascunho de 22/12/2026. O código só começa quando o Enzo preencher a linha acima, que cobre a ordem das fatias e a fatia 1. As outras são detalhadas aqui, uma por vez, antes de começar, e cada mudança pede novo `Approved:`. A ordem vem do [ADR 0030](docs/adr/0030-etiquetas-e-mapa-antes-do-ledger.md).

## Fatias

1. **Buscador com OKX e OFAC**, em Tron e Bitcoin, do download à resposta. Detalhada abaixo.
2. **Listas pequenas e EVM:** Bitfinex, HTX, Bybit e Binance. Traz o EIP-55 e a dependência `@noble/hashes`. A Bybit põe vários endereços por célula; a da Binance vem de um endereço interno da página, que pode mudar sem aviso, e tem linhas guardadas por um custodiante de terceiro, que a etiqueta precisa citar.
3. **Etiquetas próprias:** arquivo local da pessoa, fora do repositório, com a mesma prova obrigatória.
4. **GraphSense:** YAML; pula o que vem do Etherscan, os pacotes de sanção (cópias velhas) e o que marca pessoas; conta uma vez as fontes que copiam a mesma origem.
5. **Mapa de rastreio:** lê o CSV do buscador. Antes, um ADR decide de onde vêm as transações.
6. **Motor:** soma zero, conta nunca negativa, PGlite e `atacar flexcoin` (sugestão da issue #40).
7. **Cadeia de hashes e verificador** (ADR 0027).
8. **Cenário da custodiante** (ADRs 0011, 0017 e 0028).
9. **Prova de reservas e verificador do cliente** (ADRs 0012 e 0018). O verificador nunca aceita quando há exceção (requisito em [`docs/prior-art.md`](docs/prior-art.md)).
10. **Museu dos colapsos, README final e primeira release** (ADRs 0014 e 0015).

## Regras de todas as fatias de etiqueta

- **Níveis:** o nível diz de onde o arquivo foi baixado, não se a etiqueta é verdadeira.
  - **A:** a própria corretora publicou, e o arquivo veio dela.
  - **B:** base curada, com fonte em cada registro.
  - **C:** inferida ou da comunidade.
  - **S:** sanção ou bloqueio. Não é um degrau abaixo de C: é outra informação, e aparece junto com as outras.
- **Texto:** "publicado por X", nunca "é de X". Estar numa lista de reservas mostra que a corretora o declarou. Pode ser carteira dela ou endereço de depósito de um cliente, e a resposta diz isso.
- **Duas datas:** a data que a lista declara e a data em que foi baixada. Se a lista não declara data, a saída diz isso.
- **Conflito:** todas as etiquetas aparecem, e a saída avisa que divergem. O programa não escolhe.
- **Prova:** link, trecho e data (ADR 0025). O trecho é a linha original da lista.
- **Nada de lista publicada:** nenhuma lista de corretora, nem um pedaço dela, entra no repositório, em teste, exemplo, issue ou PR (ADR 0030).
- **Termos:** cada fonte só entra depois que alguém leu a licença ou os termos de uso dela e os registrou.
- **Alcance:** só a OKX publica muitos endereços da Tron (474.530). As outras publicam dezenas, quase sempre carteiras principais: Binance 47, Bybit 41, HTX 15 e Bitfinex 2. Um endereço de depósito da Binance, por exemplo, sai "sem etiqueta", e a resposta avisa isso. Contagens de 21/12/2026; HTX e Bitfinex foram repetidas em 22/12/2026, as outras não.

## Fatia 1: buscador com OKX e OFAC

**Objetivo:** a pessoa baixa duas listas, pergunta por um endereço e recebe cada etiqueta com a prova, sem que o endereço saia da máquina.

**A troca:** a OKX entra porque é a única com muitos endereços da Tron. Com a Bitfinex, que tem 2, quase toda resposta seria "sem etiqueta". Para caber numa fatia, saíram a Bitfinex e as redes EVM, e com elas a dependência nova. O custo é que endereço EVM é recusado como "rede ainda não suportada" até a fatia 2.

**Primeiro passo, antes do resto:** confirmar que os links do ZIP estão no HTML da página da OKX, sem executar JavaScript, e que ela responde a um programa. Se não, a fatia para e volta ao Enzo.

### Comportamento

- `reinhold etiquetas baixar` (`labels fetch`) baixa as listas. É o único comando que usa a rede.
  - OFAC: os `.txt` de XBT, TRX e USDT no [branch `lists` de 0xB10C](https://github.com/0xB10C/ofac-sanctioned-digital-currency-addresses/tree/lists).
  - OKX: o arquivo mais novo que responde, achado assim:
    1. lê a [página de download](https://www.okx.com/en-sg/proof-of-reserves/download), o único endereço fixo;
    2. separa os links em `https://static.okx.com/` com nome `por_csv_<data>_V<versão>.zip`;
    3. ordena por data e versão, da mais nova para a mais velha;
    4. usa o primeiro que responde e passa em toda a conferência;
    5. diz quais pulou e por quê, por exemplo "a página anuncia 2026-12-01, que respondeu 404; usando 2026-11-01".
  - Sem link na página, ou se nenhum for mais novo que a lista guardada, avisa e mantém a que tem. Nunca inventa um endereço a partir da data.
- Cada lista fica em `~/.reinhold/etiquetas/<fonte>/`: o arquivo original, um CSV no formato da saída e um manifesto com URL, data, tamanho e SHA-256 dos dois. A troca só acontece depois que tudo foi conferido.
- `reinhold etiquetas buscar <endereço>` (`labels find`) ou `--arquivo <lista>`, um endereço por linha. `--csv` troca o texto por CSV.
- **Três respostas possíveis:** `etiquetado`, `sem_etiqueta` (com as fontes consultadas, a data de cada uma e o aviso de que isso não prova nada, porque a maioria das corretoras não publica endereços de depósito) e `recusado` (com o motivo).
- **Colunas do CSV:** `endereco, rede, etiqueta, nivel, fonte, link, data, resultado, baixado_em, trecho`. É o formato que o mapa vai ler. Na OKX, `data` vem do nome do arquivo; na OFAC, fica vazia, porque a cópia não a declara.
- **CSV da OKX:** depois do resumo por moeda, vem o detalhe. O importador acha o cabeçalho do detalhe e lê as colunas pelo nome, não pela posição, porque o [exemplo oficial](https://github.com/okx/proof-of-reserves/blob/main/example/okx_por_example.csv) tem colunas que o arquivo medido não tem. Endereço repetido em várias moedas vira uma etiqueta só, com a primeira linha como trecho e a contagem das outras.
- **Sem assinatura no arquivo:** a resposta diz que é declaração da OKX, não prova de controle.
- **Redes:** a rede vem do formato do endereço, não do nome da lista: em 22/12/2026, a lista XBT da OFAC tinha um endereço da Tron.
- **Forma canônica:** Tron em Base58Check com prefixo `T`; Bitcoin em Base58Check, Bech32 e Bech32m. O dígito de controle é sempre conferido.
- **Saída do `baixar`:** por fonte, quantos endereços entraram, quantos havia antes e quantos ficaram de fora, por motivo. Nada some calado.
- **Código de saída:** 0 se todo endereço teve resposta, 1 se algum foi recusado, 2 se o comando está errado ou falta fonte.

### Carteira da corretora ou depósito de cliente?

Não dá para provar, então o programa não separa.
- **Saldo:** 471.835 linhas de USDT-TRC20 têm menos de 1.000, o que sugere depósitos de clientes. Mas uma carteira da corretora pode estar quase vazia, e um cliente pode ter depositado muito.
- **Campo `Type`:** no exemplo oficial, os valores são `Non Staking`, `Staking`, `Native ETH Staking` e `Eigenlayer Staking`. Eles dizem se o saldo está em staking, não de quem é o endereço. Os valores do arquivo real não foram conferidos.
- O trecho mostra a linha original, com os dois campos.

### Como abrir o ZIP

O Node descomprime o conteúdo (`node:zlib`), mas não lê o formato ZIP.

| Opção | A favor | Contra |
|---|---|---|
| **Leitor próprio com `node:zlib`** | Sem dependência; só aceita o caso necessário | Código nosso para testar contra arquivo malicioso |
| [`yauzl`](https://www.npmjs.com/package/yauzl) 3.4.0 (MIT) | Leitor completo e em blocos | Traz mais uma dependência, `pend`, e os limites de tamanho continuam por nossa conta |
| [`fflate`](https://www.npmjs.com/package/fflate) 0.8.4 (MIT) | Sem dependências | Comprime e descomprime vários formatos; é mais do que precisamos |

**Recomendação: leitor próprio.** Um teste descartável, com cerca de 30 linhas, leu um ZIP sintético de 23 MB (73 MB aberto, 800 mil linhas) em 0,3 s com 85 MB de memória. Ele recusou bomba, tamanho mentiroso, dois arquivos, CRC errado e arquivo cortado. Se a OKX mudar para um formato que ele recusa, como ZIP64, a troca é para o `yauzl`.

**Limites:**
- 100 MB comprimido e 300 MB descomprimido (hoje são 22 e 75), contados durante a leitura, sem confiar no tamanho declarado;
- exatamente um arquivo dentro, com compressão comum, sem cifra e sem ZIP64; o nome dele é ignorado, e o programa grava só na pasta da fonte;
- CRC e tamanho conferidos antes de trocar a lista.

### Onde guardar

CSV próprio, lido inteiro a cada busca, sem índice. Se o mapa precisar de muitas buscas seguidas, a troca é para o `node:sqlite`. Medido em 22/12/2026 com 1 milhão de endereços sintéticos (Node 22.24.0, 4 núcleos):

| Opção | Um endereço | 10 mil endereços | Em disco | Observação |
|---|---|---|---|---|
| **CSV próprio** | 0,3 s, 75 MB de memória | 0,4 s | 107 MB | Sem dependência; dá para abrir e conferir. Conferir o SHA-256 a cada busca não está na conta: cerca de 0,1 s |
| `node:sqlite` | 1 ms, com o banco pronto | 0,1 s | 160 MB | 4 s de carga; ainda [experimental no Node 22](https://github.com/nodejs/node/blob/v22.x/doc/api/sqlite.md) |
| PGlite 0.6.4 | 0,3 s, 288 MB de memória | não medido | 390 MB | 3 s de carga, fora a criação do banco |

### Fora

- EVM e qualquer outra rede: recusadas como "rede ainda não suportada", nunca como "sem etiqueta".
- Qualquer outra fonte, etiqueta própria, mapa e transações.
- Dono provável, agrupamento de endereços e separação entre corretora e cliente.
- Nome da pessoa sancionada: a cópia de 0xB10C traz só o endereço, e o ADR 0025 pede a pesquisa legal antes.

### Critérios de aceite

1. Um endereço da lista da OKX devolve nível A, "publicado por OKX", link, trecho, as duas datas e o aviso sobre depósito de cliente.
2. Um endereço da lista da OFAC devolve nível S, "consta na lista", "a lista não declara data" e a data do download, sem nome.
3. Um endereço nas duas listas devolve as duas etiquetas.
4. Um endereço válido fora das listas devolve `sem_etiqueta` com as duas fontes e as datas.
5. Um caractere trocado, em Tron e em cada formato de Bitcoin, devolve `recusado`. Um endereço EVM devolve `recusado`, com "rede ainda não suportada".
6. Com o link mais novo em 404, o segundo entra, e a saída diz qual foi pulado.
7. Um arquivo com três endereços, um deles inválido, responde aos três, na ordem, e sai com código 1.
8. O CSV lido de volta dá os mesmos valores, inclusive com vírgula e aspas.
9. O SHA-256 do manifesto bate com o dos arquivos guardados.
10. Um endereço em três linhas da OKX vira uma etiqueta, com a contagem.
11. As mensagens existem em português e em inglês (ADR 0018).

### Ataques e erros

| Caso | Resultado exigido |
|---|---|
| A busca tenta usar a rede | O teste troca `net`, `tls`, `dns`, `dgram`, `fetch` e `child_process` por versões que falham: a busca termina igual. Outro teste confere que os módulos da busca não importam nada de rede |
| O download leva um endereço junto | Um servidor local grava tudo que recebe depois de uma busca: só os caminhos do catálogo, sem parâmetro nem corpo |
| A busca deixa rastro | Nenhum arquivo novo ou alterado em `~/.reinhold` |
| Nenhuma lista baixada | Erro com código 2, nunca `sem_etiqueta` |
| Só uma das listas baixada | Responde, diz qual falta e sai com código 2 |
| 404, queda no meio, página HTML no lugar da lista ou lista sem endereço válido | Mantém a lista anterior, com a data dela, e avisa |
| Link da página ou redirecionamento para outro servidor ou para HTTP; arquivo acima do limite da fonte | Recusa |
| ZIP que estoura o limite ou mente o tamanho | Para no limite, recusa e mantém a lista anterior |
| ZIP com zero ou dois arquivos, cifrado, ZIP64, cortado ou com CRC errado | Recusa e mantém a lista anterior |
| Nome dentro do ZIP com `../` ou caminho absoluto | O nome é ignorado, e nada aparece fora da pasta da fonte |
| CSV sem o cabeçalho do detalhe ou sem a coluna de endereço | Recusa a lista inteira |
| CSV guardado foi alterado | A busca recusa a fonte: o manifesto também guarda o SHA-256 do CSV |
| Etiqueta com sequência de controle do terminal | Os caracteres de controle, inclusive quebra de linha, são escapados ao importar |
| Etiqueta que começa com `=`, `+`, `-` ou `@` | O CSV não vira fórmula ao abrir numa planilha |
| Endereço que saiu da lista da OFAC | Depois do novo download, a etiqueta S some |

**Limites declarados:**
- quem publica a lista vê o IP de quem baixa;
- o endereço digitado fica no histórico do terminal, e `--arquivo` evita isso;
- abrir o link de uma etiqueta usa a rede, e em algumas bases o link contém o próprio endereço;
- o SHA-256 prova que o arquivo não mudou depois do download, não que a origem dizia a verdade;
- quem controla a máquina altera a lista e o manifesto juntos;
- o CSV de saída leva trechos da lista: quem o publica pode estar redistribuindo a lista da corretora.

### Como verificar

- `npm ci && npm test`, com listas e ZIPs inventados e o servidor local. O CI não depende da rede.
- À mão, uma vez: baixar as listas reais e buscar um endereço de cada. Para o PR vão só as contagens, as datas e os SHA-256, nunca um endereço ou trecho da lista da OKX.
- `scripts/verify origin/main` com código 0.
- **Pronto** só quando o Enzo usar e aceitar o resultado.
