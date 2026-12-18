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
| Meme coin | [piccassol/rug-guard-dapp](https://github.com/piccassol/rug-guard-dapp) (MIT), [kukapay/honeypot-detector-mcp](https://github.com/kukapay/honeypot-detector-mcp) (MIT) | Sinais de rug pull e honeypot em tokens Solana e EVM |

**Decisão:** adaptar, não construir do zero. Nenhum repositório junta motor, prova de reservas, autocustódia, nó e rastreio num lugar só, em português; esse é o espaço do Sledger. Repositórios com poucas estrelas ou sem licença servem só de ideia.

Licenças conferidas em 18/12/2026 em [`docs/research/legal.md`](research/legal.md).
