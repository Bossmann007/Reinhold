# Reinhold v2: o que construir, em que ordem e como conferir

Approved:

Rascunho de 22/12/2026. O código só começa quando o Enzo preencher a linha acima. Ela aprova a ordem das fatias e a fatia 1, e nada mais: cada fatia seguinte é detalhada aqui e recebe a própria linha `Approved:` antes de começar. A ordem vem do [ADR 0030](docs/adr/0030-etiquetas-e-mapa-antes-do-ledger.md).

**Quem mediu:** "revisão" é a medição feita fora da sessão que escreveu este arquivo, em 21 ou 22/12/2026, e não repetida aqui. "Sessão" é a medição de 22/12/2026, com Node 22.24.0 e dados inventados, salvo indicação.

## Fatias

1. **Buscador com OKX e OFAC**, em Tron e Bitcoin, do download ao CSV que o mapa lê. Detalhada abaixo.
2. **Listas pequenas e EVM:** Bitfinex, HTX, Bybit e Binance, com o EIP-55 e a dependência `@noble/hashes`. A Bybit põe vários endereços por célula. A da Binance vem de um endereço interno da página, que pode mudar sem aviso, e tem linhas guardadas por um custodiante de terceiro, que a etiqueta precisa citar.
3. **Etiquetas próprias:** arquivo local da pessoa, fora do repositório, com a mesma prova obrigatória.
4. **GraphSense:** YAML; pula o que vem do Etherscan, os pacotes de sanção (cópias velhas) e o que marca pessoas; conta uma vez as fontes que copiam a mesma origem.
5. **Mapa de rastreio:** lê o CSV do buscador. Antes, um ADR decide de onde vêm as transações.
6. **Motor:** soma zero, conta nunca negativa, PGlite e `atacar flexcoin` (sugestão da issue #40).
7. **Cadeia de hashes e verificador** (ADR 0027).
8. **Cenário da custodiante** (ADRs 0011, 0017 e 0028).
9. **Prova de reservas e verificador do cliente** (ADRs 0012 e 0018). O verificador nunca aceita quando há exceção (requisito em [`docs/prior-art.md`](docs/prior-art.md)).
10. **Museu dos colapsos, README final e primeira release** (ADRs 0014 e 0015).

## Regras de todas as fatias de etiqueta

- **Níveis:** dizem de onde veio o arquivo, não se a etiqueta é verdadeira. **A**, a própria corretora publicou; **B**, base curada com fonte em cada registro; **C**, inferida ou da comunidade; **S**, sanção ou bloqueio, que é outra informação e aparece junto com as outras.
- **Tipo** (ADR 0025): `entidade`, `autodeclarada` ou `decisão oficial`.
- **Texto:** "publicado por X", nunca "é de X". Numa lista de reservas, o endereço pode ser da corretora ou de depósito de um cliente, e a resposta diz isso.
- **Prova** (ADR 0025): link, trecho e data. São duas datas, a que a lista declara e a do download.
- **Divergência:** duas etiquetas que não são S, de origens diferentes, com entidades diferentes. Todas aparecem, com o aviso `divergem`; o programa não escolhe. Uma etiqueta S ao lado de uma A não é divergência.
- **Nada de lista publicada:** nenhuma lista de corretora, nem um pedaço dela, entra em arquivo, teste, issue ou PR (ADR 0030).
- **Termos:** cada fonte só entra depois que alguém leu a licença ou os termos dela e os registrou.
- **Alcance:** só a OKX publica muitos endereços da Tron (474.530). As outras publicam dezenas, quase sempre carteiras principais: Binance 47, Bybit 41, HTX 15 e Bitfinex 2. Um endereço de depósito da Binance sai "sem etiqueta". (Revisão; HTX e Bitfinex também na sessão.)

## Fatia 1: buscador com OKX e OFAC

**Objetivo:** a pessoa baixa duas listas, pergunta por um endereço e recebe cada etiqueta com a prova, sem que o endereço saia da máquina.

**A troca:** com a Bitfinex, que tem 2 endereços da Tron, quase toda resposta seria "sem etiqueta". Entrou a OKX e saíram a Bitfinex e as redes EVM, e com elas a dependência nova.

**Primeiro passo, antes do resto.** Se algum item falhar, a fatia para e volta ao Enzo:
- pedir a página da OKX 20 vezes por programa e contar quantas trazem os links;
- baixar o XML da OFAC e conferir o redirecionamento e a estrutura descritos abaixo.

**Dois PRs de código, sob o mesmo `Approved:`:**
- **PR 1, OFAC de ponta a ponta:** critérios 2, 5, 6, 7, 9, 10 e 16, a parte da OFAC em 14 e 15 e o código 2 do critério 8. A OKX conta como fonte ausente: o que não for achado dá `incompleto`, e os dois comandos saem com 2.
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

- Todo `sem_etiqueta` e todo `incompleto` traz: **"não quer dizer seguro nem não sancionado"**. A própria OFAC diz que a lista de endereços dela provavelmente não é completa ([FAQ 562](https://ofac.treasury.gov/faqs/562)).
- **Lista velha:** a busca avisa e responde, sem recusar.
  - **OFAC: 7 dias** desde o último download conferido. Ela muda sem calendário: no histórico da cópia de 0xB10C (2022 a 2026), os endereços mudaram a cada 17 dias, na mediana.
  - **OKX: 62 dias** desde a data da lista. Ela sai todo mês; em 62 dias, uma edição inteira se perdeu. Com 45, o aviso já estaria ligado hoje, com a lista mais nova que responde.

**Colunas do CSV**, uma linha por etiqueta ou uma por endereço sem etiqueta:

| Coluna | Valor |
|---|---|
| `endereco` | Na forma canônica; se recusado, como veio, codificado |
| `rede` | `tron` ou `bitcoin`; vazia se recusado |
| `etiqueta` | "publicado por OKX" ou "consta na lista de sanções da OFAC" |
| `nivel`, `tipo` | `A` e `entidade` (OKX); `S` e `decisão oficial` (OFAC) |
| `fonte` | `okx` ou `ofac` |
| `link` | O ZIP usado (OKX) ou o endereço oficial do XML, antes do redirecionamento (OFAC) |
| `data` | OKX: os 8 primeiros dígitos do nome do ZIP. OFAC: `Publish_Date`. Formato `AAAA-MM-DD`, sem fuso, porque a fonte não o declara |
| `baixado_em` | Data e hora em UTC |
| `resultado`, `motivo` | A resposta e, se recusado ou incompleto, o porquê |
| `trecho` | A linha do CSV (OKX) ou o tipo e o número do registro (OFAC) |
| `declarado` | O que a fonte escreveu: `Network` (OKX) ou o código depois de `Digital Currency Address - ` (OFAC) |
| `registro` | Número da linha (OKX) ou `uid` do registro (OFAC), para conferir na origem |
| `fontes_consultadas`, `fontes_faltando` | Nomes separados por espaço |
| `aviso` | Avisos da resposta, inclusive lista velha e "mais N linhas" |

**Estado (vigente, revogada):** esta fatia não tem a coluna. A lista da OFAC só traz o que está em vigor; quem sai dela perde a etiqueta no download seguinte.

**Texto que vem de fora é codificado** em toda coluna e em toda mensagem, no terminal e no CSV: `trecho`, `endereco` recusado, nome de arquivo, erro do servidor.
- Só passa ASCII visível. O resto, a barra invertida e `;` viram `\u{HEX}`. Isso cobre tab, CR, LF, C1, bidi, invisíveis e formas de largura cheia.
- `=`, `+`, `-` e `@` também, no começo da célula ou depois de vírgula, aspas ou espaço, e o espaço das pontas.
- A regra do começo da célula vale para toda coluna, até as que o programa escreve.
- É reversível: trocar cada `\u{HEX}` pelo caractere devolve o original. Na sessão, 300 mil textos hostis sorteados voltaram iguais, e nenhum saiu com caractere perigoso.

### Endereços aceitos

| Rede | Aceito |
|---|---|
| Bitcoin | Base58Check com versão `0x00` ou `0x05` e 21 bytes; `bc1` em Bech32 (versão 0) ou Bech32m (1 a 16). Todo em maiúsculas é válido e vira minúsculas; misturado é recusado |
| Tron | Base58Check com versão `0x41` e 21 bytes |

O resto é recusado, inclusive EVM, testnet, Litecoin e Dogecoin. **Limite:** endereços antigos de Bitcoin Cash e de Bitcoin SV, e os `3...` antigos de Litecoin, são iguais aos de Bitcoin; pelo texto, não dá para saber.

### Fonte OFAC

- **Origem:** o [`SDN.XML` oficial](https://sanctionslistservice.ofac.treas.gov/api/PublicationPreview/exports/SDN.XML), sem chave. Tem 29,7 MB e redireciona para o S3 do governo dos EUA. (Revisão, com `Publish_Date` de 18/12/2026.)
- **O que lê:** `Publish_Date` e cada `<id>` com `<idType>Digital Currency Address - XXX</idType>` e `<idNumber>`, com o `uid` do registro. O nome da pessoa não é importado nem mostrado (ADR 0025).
- **Rede pelo formato, com o tipo declarado à vista.** Todos os tipos entram: na revisão, 536 endereços em formato de Bitcoin, 353 da Tron e 127 EVM. Dois dos de Bitcoin estão sob BCH e BSV. Numa sanção, deixar de mostrar é pior do que mostrar com "declarado como BCH".
- **Leitura sem dependência:** só esse trecho fixo, não XML em geral. A lista inteira é recusada se:
  - tiver DOCTYPE, ENTITY, CDATA ou byte fora de UTF-8;
  - faltar `Publish_Date`, ou não sobrar nenhum endereço de Bitcoin ou Tron;
  - algum `<idType>Digital Currency Address` não couber no formato esperado.

### Fonte OKX

- **Achar o arquivo mais novo:**
  1. pede a [página de download](https://www.okx.com/en-sg/proof-of-reserves/download), o único endereço fixo;
  2. separa os links de `https://static.okx.com/` com nome `por_csv_<data>_V<versão>.zip`, em que `<data>` tem 10 dígitos, como 2026120300;
  3. tenta da mais nova para a mais velha e nunca troca a lista guardada por uma mais velha;
  4. diz quais pulou. Pular um 404 não é falha; pular um ZIP recusado na conferência é.
- **Página sem links:** às vezes ela responde 200 sem nenhum (11 de 42 pedidos na revisão; os outros trouxeram 7). São até 5 tentativas, com pausa crescente a partir de 2 s. Depois disso é falha: "a página veio sem a lista", nunca "nada novo".
- **Mesmo nome, conteúdo novo:** baixa de novo se o tamanho ou o `Last-Modified` mudou. Na revisão, todos os ZIPs que respondem tinham `Last-Modified` de 10/12/2026.
- **CSV:** um resumo por moeda e depois o detalhe, com `coin,Type,Network,Snapshot Height,address,amount,message` (revisão, ZIP de 01/11/2026). As colunas são achadas pelo nome.
- **Linhas que entram:** só `Network` `TRON` ou `BTC`, com o formato da mesma rede. Há 21 linhas BCH com formato válido de Bitcoin (revisão), que sairiam com uma rede que a OKX não declarou.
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

- **Pastas:** cada download vai para uma pasta nova em `~/.reinhold/etiquetas/`, com o original, um CSV e um manifesto (link, data, `baixado_em`, tamanho, `Last-Modified` e SHA-256 dos dois).
- **Ponteiro:** um só arquivo, `atual.json`, diz qual pasta vale para cada fonte e o SHA-256 do manifesto dela. Ele é trocado por último, de uma vez. Dois `baixar` juntos são seguros: vence o último, e as duas versões são válidas.
- **Busca:** lê o ponteiro uma vez e confere o SHA-256 do manifesto e do CSV, nos mesmos bytes que interpreta, antes de mostrar qualquer resultado. Se não bater, a fonte conta como ausente.
- **Limpeza:** o `baixar` só apaga pasta fora do ponteiro e com mais de 24 horas.
- **"Mantém a que tem"** só vale se ela passa na conferência. Se não passa, `baixar` baixa de novo, e sem lista boa a fonte fica ausente.
- **Lista que encolhe:** se a quantidade de endereços cai mais de **20%**, mantém a antiga, avisa e sai com 2. `--aceitar-queda` aceita a nova.
  - **Motivo:** em 62 mudanças da cópia de 0xB10C (2022 a 2026), a maior queda foi de 12,8%, em 22/03/2025, quando saíram 90 endereços; a segunda foi de 0,2%.
  - Para a OKX não há histórico medido: o número é o mesmo e deve ser revisto depois de três listas.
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
2. Endereço da OFAC: nível S, `decisão oficial`, `Publish_Date`, tipo declarado e `uid`, sem nome. Um declarado como BCH em formato de Bitcoin aparece, com "BCH" à vista.
3. Endereço nas duas listas: as duas etiquetas, sem `divergem`.
4. Endereço válido fora das listas: `sem_etiqueta`, com as fontes, as datas e o aviso do item "Respostas".
5. Sem uma das listas: `incompleto` se não achou; `etiquetado` com aviso se achou. Código 2 nos dois.
6. Um caractere trocado, em Tron e em cada formato de Bitcoin, dá `recusado`. EVM, testnet, Litecoin (`L`, `M`, `ltc1`) e Dogecoin também.
7. `BC1Q...` todo em maiúsculas dá a mesma resposta que em minúsculas; misturado dá `recusado`.
8. Três endereços num arquivo, um inválido: três respostas na ordem e código 1. Se também falta fonte, código 2.
9. Arquivo com BOM, CRLF, espaços e linhas vazias responde igual ao arquivo limpo; arquivo vazio sai com 2.
10. Lido de volta e decodificado, o CSV dá os valores originais.
11. O link mais novo em 404: entra o segundo, a saída diz qual foi pulado, e o código é 0.
12. Só linhas `TRON` e `BTC` da OKX entram; uma linha BCH com formato de Bitcoin é contada como fora.
13. Endereço em três linhas da OKX vira uma etiqueta, com a contagem.
14. `baixar` mostra, por fonte, quantos entraram, quantos havia e quantos ficaram de fora, por motivo.
15. Lista mais velha que o prazo da fonte: a resposta traz o aviso, e o código não muda.
16. As mensagens existem em português e em inglês (ADR 0018).

### Ataques e erros

| Caso | Resultado exigido |
|---|---|
| A busca tenta usar a rede | O comando real roda num processo sem rede no CI (`unshare -n`) e responde igual |
| O download leva um endereço junto | Um servidor local grava tudo depois de uma busca: só os pedidos do catálogo e o redirecionamento recebido |
| A busca deixa rastro | Nenhum arquivo novo ou alterado em `~/.reinhold` |
| Nenhuma lista baixada | `incompleto` e código 2, nunca `sem_etiqueta` |
| CSV ou manifesto alterado | A busca trata a fonte como ausente; o `baixar` seguinte baixa de novo |
| Original alterado | O `baixar` seguinte baixa de novo |
| Página sem links em todas as tentativas; na terceira, com links | Falha e código 2; na terceira, segue normal |
| ZIP com o mesmo nome e outro tamanho ou `Last-Modified` | Baixa de novo |
| 404 em todos, queda no meio, tempo esgotado ou HTML no lugar da lista | Mantém a antiga, se ela confere, e sai com 2 |
| Busca durante um `baixar`; dois `baixar` juntos; processo morto antes da troca | A busca vê uma versão inteira, a velha ou a nova |
| Lista com queda de 21%; a mesma com `--aceitar-queda`; queda de 13% | Mantém a antiga e sai com 2; aceita; aceita |
| `~/.reinhold` ou a pasta de etiquetas é um atalho; `umask` aberta | Recusa e não escreve no destino; as permissões continuam 0700 e 0600 |
| Link ou redirecionamento para outro servidor, inclusive outro nome antes de `.s3.us-gov-west-1.amazonaws.com`, para HTTP ou, na OFAC, para caminho fora de `/Published/…/SDN.XML` | Recusa |
| ZIP com dois arquivos, contagem falsa, cifra, ZIP64, CRC errado, corte, bytes sobrando ou cabeçalhos que se contradizem | Recusa |
| ZIP, página ou XML que passa do limite, inclusive com tamanho declarado falso; linha longa demais | Para no limite e recusa |
| Nome dentro do ZIP com `../` ou caminho absoluto | Nada aparece fora da pasta do download |
| CSV da OKX sem o cabeçalho do detalhe ou sem uma coluna usada | Recusa a lista inteira |
| XML com DOCTYPE, ENTITY ou CDATA, sem `Publish_Date` ou com um `idType` fora do formato | Recusa a lista inteira |
| `trecho`, endereço recusado ou nome de arquivo com `=1+1`, `;=1+1`, `＝1`, tab, CR, LF, escape do terminal, bidi ou invisível | Sai codificado, no CSV e no terminal |
| Endereço que saiu da lista da OFAC | Depois do novo download, a etiqueta S some |

**Limites declarados:**
- se a OFAC trocar o servidor do redirecionamento, o `baixar` recusa e mantém a lista antiga até o SPEC e o código serem atualizados;
- quem publica a lista vê o IP de quem baixa;
- o endereço digitado fica no histórico do terminal; `--arquivo` evita isso;
- **pesquisar o endereço no site da OFAC, ou num explorador, revela o endereço a eles.** Para conferir uma sanção, use o `uid` no XML baixado;
- o SHA-256 prova que o arquivo não mudou depois do download, não que a origem dizia a verdade, e quem controla a máquina altera tudo junto;
- o CSV de saída leva trechos: quem o publica pode estar redistribuindo a lista da OKX.

### O que mais entra na fatia 1

`package.json` com `engines` (Node 22), lockfile, conferência de tipos, job de teste no CI, CodeQL de JavaScript, `docs/third-party.md` com as ferramentas de desenvolvimento e as ameaças das listas no `THREAT_MODEL.md`.

### Como verificar

- `npm ci && npm test`, com listas, ZIPs e XMLs inventados e um servidor local. O catálogo de fontes entra nos testes como parâmetro da biblioteca, nunca por opção do comando ou variável de ambiente.
- À mão, uma vez, com as listas reais. Para o PR vão só contagens, datas e SHA-256, nunca um endereço, trecho ou nome.
- `scripts/verify origin/main` com código 0.
- **Pronto** só quando o Enzo usar e aceitar o resultado.
