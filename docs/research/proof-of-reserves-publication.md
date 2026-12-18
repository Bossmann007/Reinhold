# Publicação da raiz, frequência, assinatura pós-quântica e formatos de prova

Pesquisa para a issue #9, feita em 18 de dezembro de 2026. Registra fatos e limites; não escolhe um desenho.

Marcação de cada afirmação:

- **[rodei X]**: executei aqui, na versão X, e vi o resultado. Scripts fora do repositório.
- **[lido]**: abri a fonte primária (código, README, LICENSE, documentação no GitHub ou metadados do npm/PyPI) e li o trecho.
- **[busca]**: vi o trecho numa busca restrita ao domínio oficial, mas a rede deste ambiente bloqueou a página.
- **[análise]**: conclusão desta pesquisa a partir das fontes citadas.
- **[não verifiquei]**: não confirmei em fonte primária nem rodando.

## Resumo

- **OpenTimestamps prova que um hash existia antes de um bloco do Bitcoin.** Não prova que aquela raiz é a única. Uma custodiante pode carimbar várias raízes [análise]. As bibliotecas oficiais em Python e JavaScript são LGPL-3.0 [lido]. Há uma em TypeScript com licença MIT, de terceiros, de 2026 [lido].
- **GitHub tem "releases imutáveis":** depois de publicada, a tag não se move e os arquivos anexos não mudam. Título e notas continuam editáveis, e a release pode ser apagada [lido]. Assinatura de commit e tag no GitHub aceita só algoritmos clássicos (RSA, DSA, ECDSA, EdDSA etc.) [lido].
- **Sigstore Rekor v2** é um log público só de acréscimo. Aceita ML-DSA-44 apenas no log de identidade, marcado como instável; o log padrão aceita só RSA, ECDSA e Ed25519 [lido].
- **Frequência declarada:** BitMEX, terça e quinta; OKX, mensal desde nov. 2022; Binance, foto no dia 1, publicada até o dia 7; Kraken, semestral e depois trimestral, com fontes divergentes. Tudo [busca].
- **@noble/post-quantum 0.8.0** (MIT, 8 dez. 2026) tem ML-DSA-44/65/87 e os 12 conjuntos SLH-DSA. Não tem auditoria independente; foi autoauditada na 0.6.1 [lido]. Rodou em Node 22: ML-DSA-65 assina em ~1,3 ms; SLH-DSA-SHA2-128s em ~600 ms [rodei 0.8.0].
- **A assinatura ML-DSA-65 feita pelo noble foi aceita pela `cryptography` 51.0.1 do Python** [rodei].
- **liboqs 0.17.0** (MIT, 9 dez. 2026) diz no README que não recomenda uso em produção [lido].
- **BitMEX publica a árvore inteira** e entrega a cada usuário um nonce; a folha é HMAC do valor e do índice [lido]. **OKX v1/v2** entregava caminho ou árvore com saldos em texto; o nó interno faz hash só da soma, não dos valores de cada filho [lido]. A versão atual da OKX usa zk-STARK (Plonky2) com folha Poseidon [lido].

## 1. Onde publicar a raiz assinada

### 1a. OpenTimestamps

**O que prova.**
- O cliente oficial descreve o resultado como "Bitcoin block N attests existence as of <data>" ([README do cliente](https://github.com/opentimestamps/opentimestamps-client/blob/master/README.md)) [lido].
- Os calendários remotos recebem só um digest opaco; cada arquivo tem nonce próprio ([README do cliente](https://github.com/opentimestamps/opentimestamps-client/blob/master/README.md)) [lido].
- O próprio README avisa que o horário do carimbo é metadado e pode ligar carimbos feitos juntos [lido].
- A confirmação leva "algumas horas", porque vários carimbos entram numa transação só [lido].
- A integração com Git carimba commits assinados com PGP. O objetivo declarado é provar que a assinatura existia antes de a chave expirar ou ser revogada ([git-integration.md](https://github.com/opentimestamps/opentimestamps-client/blob/master/doc/git-integration.md)) [lido].

**Como verifica.**
- O cliente Python pede um nó Bitcoin Core local para verificar; nó podado serve ([README do cliente](https://github.com/opentimestamps/opentimestamps-client/blob/master/README.md)) [lido].
- A biblioteca JavaScript tenta o nó local e cai para exploradores de bloco. No navegador sempre usa explorador. O README diz que isso "não é tão seguro quanto um nó local" ([README](https://github.com/opentimestamps/javascript-opentimestamps/blob/master/README.md)) [lido].
- Um carimbo "incompleto" precisa de um calendário remoto para buscar o caminho até o cabeçalho do bloco [lido].

**Bibliotecas.**

| Pacote | Licença | Última versão | Fonte |
|---|---|---|---|
| `opentimestamps` (PyPI, python-opentimestamps) | LGPL-3.0 | 0.5.0, 27 out. 2026 | [repo](https://github.com/opentimestamps/python-opentimestamps), [PyPI](https://pypi.org/project/opentimestamps/) [lido] |
| `opentimestamps-client` (PyPI, CLI `ots`) | LGPL-3.0 | 0.8.0, 27 out. 2026 | [repo](https://github.com/opentimestamps/opentimestamps-client) [lido] |
| `javascript-opentimestamps` / `opentimestamps` (npm) | LGPL-3.0 | 0.4.5 / 0.4.9; último commit do repo em 30 mar. 2022 | [repo](https://github.com/opentimestamps/javascript-opentimestamps) [lido] |
| `opentimestamps-javascript` (npm) | LGPL-3.0 | 1.0.1, 14 fev. 2025 | metadados npm [lido] |
| `@otskit/core` (npm) | MIT | 0.2.0, 10 jun. 2026 | [repo](https://github.com/OTSkit/OTSkit-core) [lido]. Implementação independente, "não afiliada" ao projeto OpenTimestamps; diz ser reescrita do zero [lido]. Se deriva de código LGPL, [não verifiquei] |
| `@vitrified/typescript-opentimestamps` | LGPL-3.0-or-later | 0.2.2, 17 out. 2026 | metadados npm [lido] |
| `@lacrypta/typescript-opentimestamps` | AGPL-3.0-or-later | 0.1.0, 2024 | metadados npm [lido] |

- O servidor de calendário (`opentimestamps-server`) também é LGPL-3.0 [lido].
- O site opentimestamps.org e os calendários públicos estavam bloqueados aqui [não verifiquei].

**Limite contra raízes diferentes para clientes diferentes** [análise]:
- O carimbo mostra que um hash existia antes de certa hora. Não mostra que ele foi o único publicado.
- A custodiante pode carimbar duas raízes e mostrar uma a cada grupo. Os dois carimbos são válidos.
- O carimbo ajuda contra trocar a raiz depois. Contra mostrar raízes diferentes ao mesmo tempo, precisa de um lugar único onde todos leem.

### 1b. Git e GitHub

**Commit e tag assinados.**
- O GitHub aceita chaves GPG RSA, ElGamal, DSA, ECDH, ECDSA e EdDSA ([supported-gpg-key-algorithms](https://github.com/github/docs/blob/main/data/reusables/gpg/supported-gpg-key-algorithms.md)) [lido]. Nenhum algoritmo pós-quântico aparece na lista [lido].
- O GitHub grava um registro de verificação ao receber o commit. O registro persiste mesmo se a chave for revogada ou expirar, e tem campo `verified_at` ([about-commit-signature-verification](https://github.com/github/docs/blob/main/content/authentication/managing-commit-signature-verification/about-commit-signature-verification.md)) [lido].
- Uma assinatura pós-quântica feita fora do Git pode ir como arquivo no commit. O GitHub não a verificaria [análise].

**Releases imutáveis** ([immutable-releases.md](https://github.com/github/docs/blob/main/content/code-security/concepts/supply-chain-security/immutable-releases.md)) [lido]:
- A tag fica presa ao commit e não pode ser movida nem apagada enquanto a release existir.
- Os arquivos anexos não podem ser trocados nem apagados.
- Título, notas e a marca de pré-release continuam editáveis.
- A release pode ser apagada; depois disso a tag pode ser apagada, mas o nome não pode ser reusado.
- Cada release imutável gera uma "release attestation" com tag, SHA do commit e arquivos. Verifica com `gh release verify` e `gh release verify-asset` ([verify-release-integrity.md](https://github.com/github/docs/blob/main/content/code-security/how-tos/secure-your-supply-chain/secure-your-dependencies/verify-release-integrity.md)) [lido].

**Limite** [análise]:
- Um repositório público dá um endereço único que todos leem. Mas quem controla o repositório controla o que aparece, e o GitHub é intermediário.
- Sem release imutável ou proteção de branch, o histórico pode ser reescrito com force-push.
- Cópias feitas por terceiros (forks, clones) servem de testemunha do que estava publicado.
- O GitHub pode servir conteúdos diferentes a pessoas diferentes. Não achei mecanismo que prove o contrário [não verifiquei].

### 1c. Outros meios

- **BitMEX:** publica num bucket próprio (`public.bitmex.com/?prefix=data/porl/`). Sugere que o usuário compare a raiz com a de outros usuários ([README](https://github.com/BitMEX/proof-of-reserves-liabilities/blob/master/README.md)) [lido]. O bucket estava bloqueado aqui [não verifiquei].
- **BitMEX:** nem o README nem o código do validador trazem assinatura da raiz [lido].
- **OKX:** os arquivos de reservas e passivos ficam numa página própria de download (`okx.com/proof-of-reserves/download`). O dado do próprio usuário vem da área logada ("Audits", "Copy data") ([README](https://github.com/okx/proof-of-reserves/blob/main/README.md)) [lido]. As páginas estavam bloqueadas [não verifiquei]. O código público só publica o validador e releases no GitHub [lido].
- **OKX, endereços:** cada endereço vem com mensagem e assinatura no CSV de reservas. O exemplo atual usa a mensagem `OKC_DTT_AUP2025` ([example/test.csv](https://github.com/okx/proof-of-reserves/blob/main/example/test.csv)) [lido]. O README cita a mensagem "I am an OKX address" [lido].
- **Sigstore Rekor v2** ([README](https://github.com/sigstore/rekor-tiles/blob/main/README.md), Apache-2.0, commit de 18 dez. 2026) [lido]:
  - log de transparência em tiles, só de acréscimo;
  - o log padrão (`hashedrekord`, `dsse`) aceita RSA PKCS#1 v1.5, ECDSA P-256/384/521 e Ed25519 ([algorithmregistry.go](https://github.com/sigstore/rekor-tiles/blob/main/internal/algorithmregistry/algorithmregistry.go)) [lido];
  - o log de identidade aceita ML-DSA-44 e está marcado "Unstable, do not use in production" ([CLIENTS.md](https://github.com/sigstore/rekor-tiles/blob/main/CLIENTS.md)) [lido].
- **Limite** [análise]: um log só de acréscimo impede apagar e reordenar. Duas visões diferentes do mesmo log só aparecem se alguém comparar os checkpoints (testemunhas). Não li a documentação de testemunhas do Sigstore [não verifiquei].

## 2. Frequência das provas publicadas

| Empresa | O que a fonte diz | Fonte | Marca |
|---|---|---|---|
| BitMEX | "regularly publish" ([README](https://github.com/BitMEX/proof-of-reserves-liabilities/blob/master/README.md)) | GitHub | [lido] |
| BitMEX | Processo duas vezes por semana; arquivos às terças e quintas | [bitmex.com/app/porlSnapshots](https://www.bitmex.com/app/porlSnapshots) | [busca] |
| BitMEX | Um guia de 2026 diz "bi-weekly", termo ambíguo | [bitmex.com/blog/what-is-crypto-custody](https://www.bitmex.com/blog/what-is-crypto-custody) | [busca] |
| OKX | Mensal desde nov. 2022; o 49º relatório aparece em página de 2 nov. 2026 | [okx.com/en-us/learn/proof-of-reserves-49](https://www.okx.com/en-us/learn/proof-of-reserves-49) | [busca] |
| OKX | README: Merkle v1 de 22 nov. 2022 a 16 mar. 2023; zk-STARK de 27 abr. 2023 a 8 ago. 2024; zk-STARK V2 desde 27 set. 2024 | [README](https://github.com/okx/proof-of-reserves/blob/main/README.md) | [lido] |
| Binance | Foto no dia 1 de cada mês às 00:00 UTC; resultado até o dia 7 | [FAQ Binance](https://www.binance.com/en-AU/support/faq/detail/815b25f0cb054bdd9d35eccc408fe981) | [busca] |
| Binance | Foto extra em 12 nov. 2026, após incidente de segurança | [anúncio](https://www.binance.com/en/support/announcement/detail/0729ad59cde74700b4eaa96c33441e71) | [busca] |
| Kraken | Semestral (2022, com Armanino); depois trimestral, prometido no 1º tri. 2025; a página de regulação ainda diz "duas vezes por ano" | [blog Kraken, Q1 2025](https://blog.kraken.com/news/kraken-q1-2025-financials); [kraken.com/learn/how-kraken-is-regulated](https://www.kraken.com/learn/how-kraken-is-regulated) | [busca]; cadência atual [não verifiquei] |

## 3. Bibliotecas de assinatura pós-quântica

### TypeScript (navegador e Node)

| Biblioteca | Licença | Versão e data | Auditoria | ML-DSA | SLH-DSA |
|---|---|---|---|---|---|
| [@noble/post-quantum](https://github.com/paulmillr/noble-post-quantum) | MIT | 0.8.0, 8 dez. 2026 | "has not been independently audited yet"; autoauditada na 0.6.1 (abr. 2026); estudo de reprodutibilidade ACVP na 0.7.0, "not an audit" | 44, 65, 87; contexto; HashML-DSA | SHA2 e SHAKE, 128/192/256, s e f (12) |
| Node `node:crypto` | MIT (Node) | ML-DSA desde v24.6.0; SLH-DSA desde v24.8.0; exige OpenSSL ≥ 3.5 ([crypto.md](https://github.com/nodejs/node/blob/main/doc/api/crypto.md)) | — | sim | sim |
| Node WebCrypto | MIT (Node) | ML-DSA desde v24.7.0, como "Modern Algorithms" ([webcrypto.md](https://github.com/nodejs/node/blob/main/doc/api/webcrypto.md)) | — | 44, 65, 87 | não |
| [mldsa-wasm](https://github.com/dchest/mldsa-wasm) | MIT | 0.0.4, 10 abr. 2026 | [não verifiquei] | [não verifiquei] | não |

- Tudo da tabela é [lido], salvo onde marcado.
- O noble avisa que não é tempo constante: o ML-DSA usa laços de rejeição e ponto flutuante dependentes da chave ([README](https://github.com/paulmillr/noble-post-quantum/blob/main/README.md)) [lido].
- O noble tem um wrapper `webcrypto.js` que usa o ML-DSA do próprio runtime quando existe [lido].
- O npm tem dezenas de outros pacotes ML-DSA de 2026, a maioria MIT (por exemplo `@theqrl/mldsa87`, `@rabbit-company/ml-dsa`, `mldsa65-wasm`) [lido nos metadados]. Não avaliei nenhum [não verifiquei].
- Suporte a ML-DSA no WebCrypto dos navegadores [não verifiquei].

### Python

| Biblioteca | Licença | Versão e data | Auditoria | ML-DSA | SLH-DSA |
|---|---|---|---|---|---|
| [cryptography](https://github.com/pyca/cryptography) (pyca) | Apache-2.0 ou BSD-3-Clause | 51.0.1, 3 dez. 2026 | [não verifiquei] | 44, 65, 87. Desde 47.0.0 com AWS-LC/BoringSSL; desde 48.0.0 nas wheels, com OpenSSL ≥ 3.5 ([CHANGELOG](https://github.com/pyca/cryptography/blob/main/CHANGELOG.rst)) | não aparece no CHANGELOG |
| [liboqs-python](https://github.com/open-quantum-safe/liboqs-python) | MIT | 0.17.0, 12 dez. 2026 | herda o aviso do liboqs | sim | sim |
| [liboqs](https://github.com/open-quantum-safe/liboqs) (C) | MIT, com partes de terceiros sob outras licenças | 0.17.0, 9 dez. 2026 | "WE DO NOT CURRENTLY RECOMMEND RELYING ON THIS LIBRARY IN A PRODUCTION ENVIRONMENT" | Tier 2, via mldsa-native | Tier 3 "best effort", via slhdsa-c |
| pqcrypto (PyPI) | Apache-2.0 | 1.0.0, 15 ago. 2026 | [não verifiquei] | [não verifiquei] | [não verifiquei] |
| dilithium-py (PyPI) | MIT | 1.5.1, 13 out. 2026 | [não verifiquei] | [não verifiquei] | não |
| slh-dsa (PyPI) | LGPL-3.0-or-later | 0.2.5, 17 ago. 2026 | [não verifiquei] | não | [não verifiquei] |

- Versões e licenças lidas no PyPI, nas tags do GitHub e nos LICENSE em 18 dez. 2026 [lido].
- liboqs-python precisa do liboqs compilado e instalado (CMake) ([README](https://github.com/open-quantum-safe/liboqs-python/blob/main/README.md)) [lido]. Não compilei.
- Não há binding oficial do liboqs para Node; não procurei a fundo [não verifiquei].

### Tamanhos (bytes)

| Conjunto | Chave pública | Chave secreta | Assinatura | Nível NIST |
|---|---|---|---|---|
| ML-DSA-44 | 1312 | 2560 | 2420 | 2 |
| ML-DSA-65 | 1952 | 4032 | 3309 | 3 |
| ML-DSA-87 | 2592 | 4896 | 4627 | 5 |
| SLH-DSA-SHA2-128s | 32 | 64 | 7856 | 1 |
| SLH-DSA-SHA2-128f | 32 | 64 | 17088 | 1 |

- Valores da documentação do liboqs ([ml_dsa.md](https://github.com/open-quantum-safe/liboqs/blob/main/docs/algorithms/sig/ml_dsa.md), [slh_dsa.md](https://github.com/open-quantum-safe/liboqs/blob/main/docs/algorithms/sig/slh_dsa.md)) [lido]. Os mesmos tamanhos saíram do noble [rodei 0.8.0].
- No noble, a chave secreta exportada pelo wrapper WebCrypto é a semente de 32 bytes [lido].
- O texto dos FIPS 204 e 205 em si não abri [não verifiquei].

### Teste local

Node 22.23.5, Intel Xeon 2,3 GHz, 4 núcleos. Mensagem de 51 bytes. Média de 10 execuções (3 no SLH-DSA-128s) [rodei @noble/post-quantum 0.8.0]:

| Conjunto | Gerar chave | Assinar | Verificar | Mensagem alterada recusada |
|---|---|---|---|---|
| ML-DSA-44 | 7,4 ms (inclui aquecimento do JIT) | 3,1 ms | 0,5 ms | sim |
| ML-DSA-65 | 0,6 ms | 1,3 ms | 0,5 ms | sim |
| ML-DSA-87 | 1,5 ms | 1,7 ms | 0,5 ms | sim |
| SLH-DSA-SHA2-128s | 89,7 ms | 599 ms | 1,1 ms | sim |
| SLH-DSA-SHA2-128f | 1,4 ms | 29,0 ms | 1,9 ms | sim |

- `node_modules` com o noble ocupou 3,7 MB [rodei].
- Uma assinatura ML-DSA-65 do noble foi verificada pela `cryptography` 51.0.1 (OpenSSL 4.1.1 da wheel) [rodei]. Ali, assinar levou 0,25 ms e verificar 0,05 ms [rodei].
- No Node 22.23.5 (OpenSSL 3.5.9), `node:crypto` recusou `ml-dsa-65` e `slh-dsa-sha2-128s`, e o WebCrypto deu `NotSupportedError` para ML-DSA-65 [rodei]. Bate com a doc: o suporte entrou na linha 24 [lido].
- `mldsa.is_supported()` não existe na 51.0.1; está anotado para a 52.0.0 [rodei; lido].

## 4. Formatos de folha e de prova

### BitMEX ([repo](https://github.com/BitMEX/proof-of-reserves-liabilities), MPL-2.0; só lido, nada copiado)

Último commit em 8 abr. 2026 [lido].

**Nonce.**
- Cada conta tem um nonce de 32 bytes para a vida inteira da conta [lido].
- Para cada altura de bloco: `sub_nonce = sha256(account_nonce || block_height || account_number)`. Altura e conta entram como 8 bytes little-endian [lido no README e no validador].
- O validador aceita `--nonce` (o sub-nonce da prova) ou `--account_nonce`, marcado "EXPERT", com aviso para preferir `--nonce` [lido].
- O README diz que o usuário recebe conta e nonce pela área logada ou pela API. Também diz que o nonce é "unique per proof" [lido]. As duas frases convivem porque há dois nonces [análise].

**Folha.**
- `leaf_digest = HMAC-SHA256(sub_nonce, leaf_value || leaf_index)`, os dois como 8 bytes sem sinal [lido].
- `leaf_value` vai em texto, em satoshis [lido].
- Saldos zero saem. Cada saldo é dividido em partes por sorteio e as partes são embaralhadas [lido].
- O gerador divide os saldos até o número de folhas ser potência de 2 [lido].

**Nó interno.**
- `node_digest = sha256(left_digest || left_value || right_digest || right_value)`; `node_value = left + right` [lido].
- Não há prefixo de folha ou de nó no hash [lido].

**Arquivos.**
- Passivos: CSV com a linha `block_height:N` e depois uma linha `hash,valor` por nó. Ordem: raiz, filho esquerdo, direito, e assim por nível [lido].
- O usuário baixa a árvore inteira. O validador testa cada folha com o nonce dele e refaz o caminho até a raiz [lido].
- Saída: soma validada da conta, total dos passivos e hash da raiz [lido].
- Reservas: YAML com `claim` (m de n do multisig), `keys`, `xpub` opcional, endereços com `addr_type`, `script` e saldo, e altura [lido nas chaves usadas pelo validador]. O validador exige um bitcoind próprio e rebobina a cadeia até a altura da prova [lido].

### OKX ([repo](https://github.com/okx/proof-of-reserves), MIT)

Último commit em 8 dez. 2026 [lido].

**Merkle v1 (nov. 2022 a mar. 2023)** ([common/merkle.go](https://github.com/okx/proof-of-reserves/blob/main/common/merkle.go)) [lido]:
- Folha: `sha256(nonce || saldos)`, com saldos como texto.
- Nó: `sha256(hash_esq || hash_dir || soma_BTC || soma_ETH || soma_USDT || altura)`, tudo como texto concatenado.
- O nó grava só a soma, não os valores de cada filho.
- O usuário baixava da área logada um JSON com o caminho: cada item tem `auditId`, `balances`, `type`, `hash`, `height`; o primeiro traz `nonce` ([merkle_proof_file.json](https://github.com/okx/proof-of-reserves/blob/main/example/merkle_proof_file.json)).

**Merkle v2 (a partir de 21 mar. 2023)** ([common/merklev2.go](https://github.com/okx/proof-of-reserves/blob/main/common/merklev2.go)) [lido]:
- O usuário recebe `hash`, `nonce`, `totalBalances` e uma lista `nodes`, cada um com `balances` e `hash` ([user_info_file.json](https://github.com/okx/proof-of-reserves/blob/main/example/user_info_file.json)).
- `hash = sha256(nonce || JSON(totalBalances))`. Cada parte: `sha256(hash || BTC || ETH || USDT)`. O saldo do usuário vem dividido em várias folhas.
- A árvore inteira é um TXT com `hash,altura,JSON dos saldos` por linha ([full-liabilities-merkle-tree.txt](https://github.com/okx/proof-of-reserves/blob/main/example/full-liabilities-merkle-tree.txt)).
- No exemplo, o nível 3 tem 6 nós e o nível 4 tem 4; duas linhas do nível 4 têm o mesmo hash e saldos diferentes [rodei contagem]. Não investiguei a regra de preenchimento [não verifiquei].

**zk-STARK V2 (desde 27 set. 2024)** ([proof-of-reserves-v2](https://github.com/okx/proof-of-reserves-v2), MIT, último commit 22 nov. 2024; [technical_spec.md](https://github.com/okx/proof-of-reserves-v2/blob/main/docs/technical_spec.md)) [lido]:
- Conta: `id` (hex de 256 bits), vetor `equity` e vetor `debt`, um item por ativo.
- Folha: `Poseidon(id, soma_equity, soma_debt)`. Nó: `Poseidon(hash_esq, hash_dir)`; as somas sobem ao lado.
- O circuito Plonky2 prova, sem revelar contas, que equity ≥ debt por conta e que as somas fecham.
- O usuário copia da área logada um `*_inclusion_proof.json` com `index`, `account`, `sum_tree_siblings` e `recursive_tree_siblings`. Baixa à parte o `sum_proof_data.json` global.
- A spec não diz como o `id` é derivado nem se há nonce separado [não verifiquei].
- Verificar a prova global recompila o circuito: 30 min com 8 GB, 10 min com 16 GB, 3 min com 32 GB, segundo o README [lido].

### Binance ([zkmerkle-proof-of-solvency](https://github.com/binance/zkmerkle-proof-of-solvency), MIT)

- O exemplo de prova do usuário tem `AccountIndex`, `AccountIdHash`, `TotalEquity`, `TotalDebt`, `TotalCollateral`, `Assets` (por ativo: equity, debt, loan, margin, portfolio margin), `Root` e `Proof` (lista de irmãos em base64) ([README](https://github.com/binance/zkmerkle-proof-of-solvency/blob/main/README.md)) [lido]. Último commit em 23 nov. 2026 [lido].
- `AccountIdHash` é descrito como "account hash id which contains user info" [lido]. A derivação [não verifiquei].

## O que não verifiquei

- Sites bloqueados aqui: opentimestamps.org e seus calendários, public.bitmex.com, blog.bitmex.com, okx.com, binance.com, kraken.com, csrc.nist.gov e nvlpubs.nist.gov, eprint.iacr.org.
- O texto dos FIPS 204 e 205; usei as tabelas do liboqs e a medição do noble.
- A cadência atual da Kraken em dezembro de 2026.
- Se `@otskit/core` deriva de código LGPL.
- ML-DSA no WebCrypto dos navegadores; ML-DSA e SLH-DSA no Node 24 ou mais novo (só tinha o Node 22 aqui).
- liboqs e liboqs-python rodando; pqcrypto, dilithium-py, slh-dsa e mldsa-wasm por dentro.
- Testemunhas de checkpoint do Sigstore e se o GitHub pode servir conteúdos diferentes a pessoas diferentes.
- Regra de preenchimento de níveis ímpares na OKX v2 e derivação do `id` na OKX zk-STARK V2 e do `AccountIdHash` na Binance.
- Desempenho no navegador; todos os tempos são Node em Linux x86_64.
