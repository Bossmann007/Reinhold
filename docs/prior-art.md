# O que dá para aproveitar de outros repositórios

Prior-art check de 17/12/2026. Busca no GitHub por estrelas; a licença está anotada, mas a decisão sobre ela fica para depois.

| Área | Repositório (★, licença) | O que aproveitar |
|---|---|---|
| Motor | [tigerbeetle/tigerbeetle](https://github.com/tigerbeetle/tigerbeetle) (17,6k, Apache-2.0) | Regras de conta e transferência; foco em performance e testes de simulação |
| Motor | [formancehq/ledger](https://github.com/formancehq/ledger) (1,5k, MIT), [blnkfinance/blnk](https://github.com/blnkfinance/blnk) (630, Apache-2.0) | Modelo de contas e transações em várias moedas |
| Motor | [pgr0ss/pgledger](https://github.com/pgr0ss/pgledger) (517, MIT) | Ledger de partida dobrada dentro do banco, com funções SQL |
| Motor | [ChristoPy/izi-ledger](https://github.com/ChristoPy/izi-ledger) (51, MIT) | Soma zero e cadeia de hashes em SQLite: o mais perto da v2 |
| Motor | [ledger/ledger](https://github.com/ledger/ledger) (6k, BSD-3), [beancount](https://github.com/beancount/beancount) (GPLv2, fora do núcleo); [bex-co/beancount-io](https://github.com/bex-co/beancount-io) é outro projeto (1,4k, MIT) | Contabilidade pessoal local em texto puro |
| Cenário pessoal | [rotki/rotki](https://github.com/rotki/rotki) (4,1k, AGPL-3.0) | Contabilidade cripto local e privada; importação de várias redes |
| Prova de reservas | [okx/proof-of-reserves](https://github.com/okx/proof-of-reserves) (MIT), [olalonde/proof-of-liabilities](https://github.com/olalonde/proof-of-liabilities) (MIT), [cakedefi/merkle-proof-tool](https://github.com/cakedefi/merkle-proof-tool) (MIT) | Formato da folha, árvore de Merkle Sum e verificador do cliente |
| Pós-quântico | [open-quantum-safe/liboqs](https://github.com/open-quantum-safe/liboqs) (3,3k) e bindings Python/Rust (MIT/Apache) | Assinar a raiz da prova com ML-DSA ou SLH-DSA |
| Autocustódia | [iancoleman/bip39](https://github.com/iancoleman/bip39) (4,4k, MIT), [Coinomi/bip39-coinomi](https://github.com/Coinomi/bip39-coinomi) (MIT) | Ferramentas de frase-semente offline no navegador |
| Autocustódia | [Coding-Enthusiast/FinderOuter](https://github.com/Coding-Enthusiast/FinderOuter) (432, MIT) | Recuperar frase-semente ou chave danificada |
| Autocustódia | [sparrowwallet/sparrow](https://github.com/sparrowwallet/sparrow) (2,2k, Apache-2.0) | UX de carteira focada em segurança, ligada ao próprio nó |
| Nó próprio | [getumbrel/umbrel](https://github.com/getumbrel/umbrel) (12,7k), [minibolt-guide/minibolt](https://github.com/minibolt-guide/minibolt) (MIT) | Nó em casa com loja de apps; passo a passo para montar um nó |
| Nó próprio | [electrum-personal-server](https://github.com/chris-belcher/electrum-personal-server) (649, MIT), [mempool/mempool](https://github.com/mempool/mempool) (2,9k) | Servidor leve para um usuário; explorador no próprio nó |
| Rastreio | [graphsense/graphsense-lib](https://github.com/graphsense/graphsense-lib) (MIT) | Agrupamento de endereços e grafo de transações auto-hospedado |
| Etiquetas | [ImMike/crypto-wallet-address-labels](https://github.com/ImMike/crypto-wallet-address-labels) (MIT), [labelbase](https://github.com/CasaVinteUm/labelbase-startos) (MIT) | Base aberta de etiquetas; padrão BIP-329 de etiquetas |
| Etiquetas | [graphsense/graphsense-tagpacks](https://github.com/graphsense/graphsense-tagpacks) (MIT no repositório, o que não resolve o direito sobre o dado copiado) | Fonte de etiquetas para um importador (ADR 0030). Contagem de 22/12/2026, commit `b0f79eb`: 525.175 etiquetas; 483.447 endereços de Bitcoin, 16.550 EVM e 361 da Tron. O importador pula os 10.957 EVM que citam o Etherscan, os pacotes de sanção (93 endereços fora da lista atual da OFAC) e o pacote que marca pessoas por posição política |
| Etiquetas | [OFAC, `SDN.XML`](https://sanctionslistservice.ofac.treas.gov/api/PublicationPreview/exports/SDN.XML) (lista oficial do governo dos EUA; termos de reuso não verificados) | Fonte de sanções do buscador. Medido em 21/12/2026 fora da sessão que escreveu esta linha: 536 endereços em formato de Bitcoin, 353 da Tron e 127 EVM, com `Publish_Date` de 18/12/2026 |
| Etiquetas | [0xB10C/ofac-sanctioned-digital-currency-addresses](https://github.com/0xB10C/ofac-sanctioned-digital-currency-addresses/tree/lists) (MIT) | Cópia da mesma lista, por moeda. Não é fonte; o histórico dela serviu para medir quanto a lista encolhe (12,8% no máximo, em 62 mudanças) |
| Etiquetas | [bitfinexcom/pub](https://github.com/bitfinexcom/pub/blob/main/wallets.txt) (sem licença) | Carteiras que a Bitfinex publica. Só importador, sem copiar a lista: 2 da Tron, sem data declarada |
| Etiquetas | [huobiapi/Tool-Node.js-VerifyAddress](https://github.com/huobiapi/Tool-Node.js-VerifyAddress) (MIT) | Lista de reservas da HTX em `snapshot/huobi_por.csv`: 15 da Tron, atualizada em 14/12/2026 |
| Etiquetas | OKX, Bybit e Binance, nos sites delas (termos da OKX no ADR 0030; os da Bybit e da Binance não verificados) | Listas de reservas. Medido em 21/12/2026 fora da sessão que escreveu esta linha, e não repetido: 474.530, 41 e 47 endereços da Tron. O arquivo da OKX veio sem coluna de assinatura, embora o [exemplo oficial](https://github.com/okx/proof-of-reserves/blob/main/example/okx_por_example.csv) tenha. Na Binance, 79 linhas estão com um custodiante de terceiro. Bitget e KuCoin não trazem endereços no HTML da página, e a MEXC respondeu 403 |
| Etiquetas | [DefiLlama/DefiLlama-Adapters](https://github.com/DefiLlama/DefiLlama-Adapters) (nenhuma licença encontrada) | Só pista de onde cada corretora publica; não é fonte |
| Meme coin | [piccassol/rug-guard-dapp](https://github.com/piccassol/rug-guard-dapp) (MIT), [kukapay/honeypot-detector-mcp](https://github.com/kukapay/honeypot-detector-mcp) (MIT) | Sinais de rug pull e honeypot em tokens Solana e EVM |

**Decisão:** adaptar, não construir do zero. Nenhum repositório junta motor, prova de reservas, autocustódia, nó e rastreio num lugar só, em português; esse é o espaço do Sledger. Repositórios com poucas estrelas ou sem licença servem só de ideia.

Licenças conferidas em 18/12/2026 em [`docs/research/legal.md`](research/legal.md).

## Levantamento de 21/12/2026: peças em volta do motor

**Decisão:** o motor é construído aqui; para as peças em volta, reaproveitamos ideias e vetores de teste. Nada encontrado substitui o motor. Isso refina a decisão de 17/12/2026 ("adaptar, não construir do zero") e segue o ADR 0006: ideias e vetores são reaproveitados, código de terceiros não é copiado (ADR 0023).

| Peça | Origem e licença | O que aproveitar | Quando |
|---|---|---|---|
| Vetores de assinatura ML-DSA-65 | [C2SP/wycheproof](https://github.com/C2SP/wycheproof) (Apache-2.0), [`testvectors_v1/mldsa_65_verify_test.json`](https://github.com/C2SP/wycheproof/blob/cb2308fa39a7451e03405ef4796d62dc9924d82d/testvectors_v1/mldsa_65_verify_test.json), commit `cb2308fa39a7451e03405ef4796d62dc9924d82d` | Dados de teste: 210 casos de verificação | Na fatia da prova assinada |
| Vetores de assinatura SLH-DSA-SHA2-128s | [usnistgov/ACVP-Server](https://github.com/usnistgov/ACVP-Server) ([aviso do NIST no README](https://github.com/usnistgov/ACVP-Server/blob/3adf0837732eab0f801b387692b2db2166687208/README.md#license), que exige manter o aviso inteiro), [`gen-val/json-files/SLH-DSA-sigVer-FIPS205/internalProjection.json`](https://github.com/usnistgov/ACVP-Server/blob/3adf0837732eab0f801b387692b2db2166687208/gen-val/json-files/SLH-DSA-sigVer-FIPS205/internalProjection.json), commit `3adf0837732eab0f801b387692b2db2166687208` | Dados de teste: só o grupo `tgId` 19 (14 casos, 2 com assinatura válida), que é o external/pure deste parâmetro. Os grupos 20 (preHash) e 31 (internal) têm o mesmo parâmetro e ficam de fora. O arquivo tem 30 MB, por isso é recortado; ao recortar, o aviso do NIST recomenda registrar a mudança e a data. O Wycheproof não tem arquivo de SLH-DSA em `testvectors_v1` | Na mesma fatia |
| Ponta assinada com testemunhas | [C2SP/C2SP](https://github.com/C2SP/C2SP): [tlog-checkpoint](https://github.com/C2SP/C2SP/blob/036496465e60816d209d67dbf550e5f3d7c79d81/tlog-checkpoint.md), [tlog-cosignature](https://github.com/C2SP/C2SP/blob/036496465e60816d209d67dbf550e5f3d7c79d81/tlog-cosignature.md) e [tlog-witness](https://github.com/C2SP/C2SP/blob/036496465e60816d209d67dbf550e5f3d7c79d81/tlog-witness.md) (texto CC BY 4.0) | Só a ideia: terceiros assinam a mesma ponta, o que ajuda a mostrar duas versões diferentes da cadeia. Não encaixa direto: o checkpoint pede raiz de Merkle RFC 6962, e a cadeia daqui é linear; a cossignatura pós-quântica usa ML-DSA-44, e o ADR 0012 usa ML-DSA-65 com SLH-DSA | Depois da primeira publicação da prova |
| Casos de concorrência | [ept/hermitage](https://github.com/ept/hermitage) (CC BY 4.0, declarada no README; não há arquivo de licença) | Só a ideia, nada copiado | Nos testes no PostgreSQL |
| Museu dos colapsos | [SunWeb3Sec/DeFiHackLabs](https://github.com/SunWeb3Sec/DeFiHackLabs) (Apache-2.0) | Modelo de como reproduzir um incidente, com um teste por caso | Ao escrever os ataques |

**O que foi testado.** Teste rodado em 21/12/2026 por quem pediu este levantamento, com Node 26.13.1, `@noble/post-quantum` 0.8.0 e um script descartável, fora do repositório. Deram o veredito esperado 210 de 210 casos do Wycheproof e 14 de 14 do NIST, e trocar a mensagem invalidou todas as assinaturas válidas. A descoberta: com assinatura ou chave de tamanho errado, ou contexto acima de 255 bytes, a biblioteca lança exceção em vez de devolver `false` (12 casos no Wycheproof, 4 no NIST). Passar nesses vetores não é auditoria da biblioteca.

**Requisito a levar para o `SPEC.md` (issue #40), ainda não uma regra em vigor:** o verificador nunca aceita quando há exceção. Ele confere antes os tamanhos da assinatura, da chave e do contexto e responde "inválida" nesses casos. Qualquer outra exceção aparece como erro próprio, porque a biblioteca também lança `TypeError` quando quem chama erra, por exemplo com uma opção desconhecida ([`src/utils.ts`](https://github.com/paulmillr/noble-post-quantum/blob/1cafc45fca17e25d922cac777fac18157e5e9000/src/utils.ts), tag 0.8.0). Tratar isso como "inválida" faria um teste de ataque passar pelo motivo errado (ADR 0014).

**Para depois, só com aprovação:**

- [cloudflare/security-audit-skill](https://github.com/cloudflare/security-audit-skill) (MIT): auditoria, quando houver código.
- [githubnext/pdd-kit](https://github.com/githubnext/pdd-kit) (MIT) com [midspiral/LemmaScript](https://github.com/midspiral/LemmaScript) (MIT, em prévia técnica, feito para TypeScript): prova formal de uma função pequena. Se funciona com JavaScript e JSDoc: não verifiquei.

**Versões:** dois pacotes têm versão mais nova que a usada nas evidências dos ADRs: [`@electric-sql/pglite`](https://www.npmjs.com/package/@electric-sql/pglite) 0.6.4 (evidência com 0.6.3) e [`fast-check`](https://www.npmjs.com/package/fast-check) 5.0.1 (evidência com 4.11.1, versão maior). Repetir a evidência ao fixar as versões.
