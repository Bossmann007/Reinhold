# App nativo, página e extensão sem Tauri nem Electron

Pesquisa para a issue #36, feita em 21 de dezembro de 2026. A decisão volta para a #35 (pergunta 7) e vira ADR. Este texto registra fatos, limites e uma recomendação; não decide.

Marcação de cada afirmação:

- **[lido]**: abri a fonte primária (README, manifesto de build, `LICENSE` ou código no GitHub, ou o registro do pacote) e li o trecho.
- **[busca]**: vi o trecho só num resultado de busca. A rede deste ambiente só abre GitHub e registros de pacotes, então páginas como developer.apple.com, developer.android.com e developer.chrome.com não foram abertas.
- **[repo]**: lido neste repositório (`origin/main`).
- **[análise]**: conclusão desta pesquisa.
- **[não verifiquei]**: não confirmei em fonte primária.

Versões e datas lidas nos registros (crates.io, npm, pub.dev, Maven Central) em 21/12/2026.

## Resumo

- **"Rune" quase certamente é o framework de interface `anomalyco/rune`**: Rust, renderização própria na GPU, macOS, Windows, Linux, iOS, Android e web, MIT, com um guia para sair do Electron. Ele existe em público há dois meses, é pré-release, não tem versão publicada e não aceita pull request. Vale acompanhar; não vale apostar agora. Os outros "Rune" (protocolo Runes do Bitcoin, linguagem Rune, token RUNE da THORChain e as runes do Svelte) não mudam a arquitetura; o protocolo Runes interessa à análise de meme coin, que está fora da v2.
- **Só a opção A (base em Rust) roda o mesmo código compilado no app, na página e na extensão.** O Bitwarden faz isso hoje: um SDK em Rust com ligações UniFFI para Swift e Kotlin e WebAssembly para os clientes web, extensão incluída. Bitkey, Blockstream (LWK), BDK, LDK e Breez também põem a lógica de carteira em Rust.
- **Kotlin Multiplatform (B) é o que Phoenix e Blockstream Green usam no celular**, e o Green já tem app de computador com Compose Multiplatform. Mas as bibliotecas Bitcoin da ACINQ não têm alvo JavaScript nem WebAssembly, então a extensão não reaproveita a base. No computador, o app leva uma JVM (OpenJDK é GPLv2 com Classpath Exception).
- **Flutter (C) virou, na prática, interface sobre Rust:** Bull Bitcoin, Envoy e Frostsnap ligam o Flutter a crates Rust. As bibliotecas de criptografia em Dart são fracas (BIP-32 e BIP-39 sem versão desde 2021; ML-DSA só num pacote novo e pequeno). No Linux, o Flutter depende do GTK, que é LGPL.
- **Licenças pesam contra o caminho óbvio em Rust:** `rust-bitcoin`, `secp256k1`, `bip39` e `miniscript` são CC0, e o ADR 0023 recusa CC0 para código. O BDK depende deles. O UniFFI é MPL-2.0, fora da lista do ADR 0023. Há saídas (crates RustCrypto e Diplomat, com MIT ou Apache-2.0), mas cada uma tem custo.
- **Cofre do aparelho não guarda chave secp256k1.** O Secure Enclave e o StrongBox só fazem P-256. O padrão é guardar a frase-semente cifrada com uma chave presa ao cofre. O iOS 26 acrescentou ML-DSA no CryptoKit, também no Secure Enclave [busca].
- **PostgreSQL embutido fora do navegador ficou possível em 2026,** mas é novo: o Oliphaunt (ex-`pglite-oxide`, MIT) embute o PostgreSQL 18 em Rust, Swift, Kotlin, React Native e WebAssembly, na versão 0.3 e com quatro autores. O repositório do PGlite não tem pacote nativo.
- **Recomendação [análise]:** a v2 continua em JavaScript (ADR 0018 sem mudança). O app nativo é do produto (#35). Se o Enzo quer um núcleo só, a arquitetura de destino é a A: motor, verificador e criptografia em Rust; WebAssembly para a página e a extensão; SwiftUI e Jetpack Compose no celular; e uma só interface Rust no computador. Isso só fecha com dois ADRs de licença (CC0 e MPL) ou com bibliotecas trocadas, e com a ordem de plataformas definida, porque quatro interfaces são demais para uma pessoa.

## 1. O que "Rune" pode ser

| Candidato | O que é | Relevância para o Reinhold | Marca |
|---|---|---|---|
| `anomalyco/rune` | Framework de interface em Rust com renderizador, texto e layout próprios, para macOS, Windows, Linux, iOS, Android e web | Alta: é uma alternativa direta a Tauri e Electron, que o Enzo recusou | [lido] |
| Protocolo Runes (Bitcoin) | Tokens fungíveis gravados em saídas `OP_RETURN` seguidas de `OP_13`, ativo desde o bloco 840.000 | Só para análise de meme coin e etiquetas, fora da v2 | [lido] |
| Linguagem Rune (`rune-rs/rune`) | Linguagem de script dinâmica embutível em Rust, com máquina virtual de pilha | Baixa: serviria para regras escritas pelo usuário, que ninguém pediu | [lido] |
| RUNE da THORChain | Token nativo da THORChain, par de todo pool de liquidez, usado como garantia dos nós e em governança | Nenhuma: o CLAUDE.md proíbe lançar token, e o Reinhold não faz troca entre redes | [busca] |
| Runes do Svelte 5 | Palavras-chave do compilador do Svelte (`$state`, `$derived`) | Baixa: só importa se a página for escrita em Svelte | [lido] |
| `Losses/rune` | Tocador de música em Flutter com Rust | Nenhuma | [busca] |

### O framework Rune, em detalhe

- **Plataformas:** macOS, Windows, Linux, iOS, Android e web. O README diz "native GPU-rendered Rust UI framework" com "its own renderer, text, layout and springs" ([README][rune-readme], [lido]).
- **Web é experimental:** desenha num `<canvas>` com WebGPU e cai para um renderizador em CPU sem WebGPU ([WEB.md][rune-web], [lido]). Uma extensão com canvas e WebGPU é mais pesada que HTML [análise].
- **Não usa os componentes do sistema:** desenha tudo, como o Flutter. Faz pontes nativas de teclado (IME), acessibilidade (VoiceOver, Narrator, NVDA, Orca, TalkBack) e um espelho DOM semântico na web ([crates/rune/README.md][rune-crate], [lido]).
- **Senhas do sistema:** tem `rune::credentials`, sobre Keychain (macOS), Credential Manager (Windows) e Secret Service (Linux) ([ELECTRON.md][rune-electron], [lido]). Não achei acesso ao Secure Enclave nem ao Keystore do Android [não verifiquei].
- **Maturidade:** "Rune is pre-release. Pin a rev of `dev`" ([README][rune-readme], [lido]). O primeiro commit público é de 22/10/2026; há 9.518 commits até 22/12/2026, e um só autor tem 7.043 deles (contei no clone, [lido]). Não há release nem crate estável; só `0.0.0-dev.N`.
- **Governança:** "We don't take pull requests". Os problemas entram como issue, e os agentes do mantenedor fazem a correção ([README][rune-readme], [lido]).
- **Licença:** MIT, © Anomaly ([LICENSE][rune-license], [lido]). Leva fontes sob SIL OFL 1.1 ([THIRD_PARTY_NOTICES.md][rune-notices], [lido]); OFL fica fora da lista do ADR 0023, mas é licença de fonte, não de código [análise].
- **Leitura [análise]:** o Rune promete o que o Enzo pediu (nativo, sem Electron, um código só). Mas tem dois meses e um mantenedor dominante, e a web ainda é experimental. Para um projeto de segurança, a entrada razoável é reavaliar quando houver versão estável. O Rune não muda a escolha da base: ele é interface, e funciona por cima de uma base em Rust.

## 2. O que carteiras e ferramentas sérias usam

| Projeto | Interface | Lógica de carteira | Licença | Marca |
|---|---|---|---|---|
| Bitwarden | Clientes web, extensão e computador em TypeScript; celular nativo | `sdk-internal` em Rust: UniFFI (Swift, Kotlin) e WebAssembly (web) | GPLv3 e licença própria | [lido] ([sdk][bw-sdk], [clients][bw-clients]) |
| Bitkey (Block) | Android e iOS, com Kotlin Multiplatform em `app/shared` | Rust em `app/rust` e `core`, com UniFFI | MIT | [lido] ([README][bitkey]) |
| Blockstream Green | Android e computador em Compose Multiplatform (alvos `jvm("desktop")`, `iosArm64`); iOS em repositório próprio | GDK (C/C++ e Rust) e LWK | GPLv3 (app), MIT (GDK) | [lido] ([settings][green-settings], [compose][green-compose], [GDK][gdk-license]) |
| Phoenix (ACINQ) | Jetpack Compose no Android, Swift no iOS | `phoenix-shared` em Kotlin Multiplatform, sobre `lightning-kmp` | Apache-2.0 | [lido] ([README][phoenix]) |
| BDK | Biblioteca | Rust; `bdk-ffi` com UniFFI para Kotlin e Swift; `bdk-wasm` para navegador, Node e React Native | MIT ou Apache-2.0 | [lido] ([bdk-ffi][bdk-ffi], [bdk-wasm][bdk-wasm]) |
| LDK Node, Breez SDK | Biblioteca | Rust com UniFFI; o Breez publica Kotlin, Swift, Flutter, React Native, Go, Python, C# e WASM | MIT ou Apache-2.0 | [lido] ([ldk-node][ldk-node], [spark-sdk][breez]) |
| Matrix (Element X) | SwiftUI e Jetpack Compose | `matrix-rust-sdk`, com ligações | Apache-2.0 | [lido] ([README][matrix]) |
| Bull Bitcoin, Envoy, Frostsnap | Flutter | Rust via `flutter_rust_bridge` ou pacote `rust_bindings` | MIT (Bull, Frostsnap) | [lido] ([Bull][bull], [Envoy][envoy], [Frostsnap][frostsnap]) |
| Liana | `iced` (Rust) no computador | Rust | BSD-3-Clause | [lido] ([README][liana]) |
| Sparrow | JavaFX | Java 25, empacotado com `jpackage` | Apache-2.0 | [lido] ([README][sparrow]) |
| Bitcoin Core | Qt 6.2 | C++ | MIT (Qt é LGPL) | [lido] ([dependências][core-deps]) |
| Ledger Live, Trezor Suite | Electron no computador, React Native no celular | TypeScript | Trezor: licença própria | [lido] ([Ledger][ledger], [Trezor][trezor]) |
| BlueWallet | React Native | JavaScript | MIT | [lido] ([README][bluewallet]) |

**Padrão [análise]:** quem quer uma base só para vários sistemas pôs a lógica de chaves em Rust (Bitwarden, Bitkey, Blockstream, BDK, Breez, Matrix). O Kotlin Multiplatform aparece em quem vive no celular (Phoenix, Green, a camada de cima do Bitkey). O Flutter aparece como interface sobre Rust. Electron e React Native ficam com quem já tinha muito TypeScript.

## 3. As opções

### A) Base em Rust com ligações nativas e WebAssembly

- **Ligações:** UniFFI gera Kotlin, Swift, Python e Ruby. Terceiros mantêm C#, C++, Dart, Go, Java, Kotlin Multiplatform e React Native ou WASM. O README diz "ready for production use" e também "a long way from a 1.0" ([uniffi-rs][uniffi], [lido]).
- **Licença do UniFFI:** MPL-2.0 (`uniffi` e `uniffi_core` 0.33.0, [crates.io][crates], [lido]). O runtime entra no binário. O ADR 0023 não lista MPL e põe a MPL da BitMEX como "só ideia" [repo]. Usar o UniFFI exige ADR.
- **Alternativa sem MPL:** Diplomat (do ICU4X), MIT ou Apache-2.0, gera C, C++, Dart, JavaScript/TypeScript, C#, Kotlin (JNA) e Python ([README][diplomat], [lido]). Não gera Swift; o Swift chamaria a interface C [análise]. Também há `swift-bridge` e `jni`, MIT ou Apache-2.0 ([crates.io][crates], [lido]).
- **Web e extensão:** `wasm-bindgen` (MIT ou Apache-2.0). O BDK já roda em `wasm32-unknown-unknown` ([bdk-wasm][bdk-wasm], [lido]). No Chrome MV3, a extensão precisa de `'wasm-unsafe-eval'` em `extension_pages`, o que a Chrome Web Store aceita ([Chrome, CSP][chrome-csp], [busca]).
- **Interfaces:** SwiftUI (iOS e macOS) e Jetpack Compose (Android) têm acesso direto ao Secure Enclave e ao Keystore [análise]. No Windows, WinUI exigiria C# e uma ligação a mais. No Linux, a interface nativa é GTK ou Qt, ambos LGPL ([GTK COPYING][gtk], [lido]), o que o ADR 0023 recusa no núcleo [repo]. Uma interface Rust (iced, egui ou, mais tarde, Rune) cobre Windows e Linux sem LGPL [análise].
- **Peso para uma pessoa [análise]:** a base é uma só e testada uma vez. O custo está nas interfaces e no build (Xcode, Gradle, NDK, wasm-pack). O Bitwarden e o Matrix fazem isso com equipes.

### B) Kotlin Multiplatform com Compose Multiplatform

- **Plataformas:** iOS, Android, computador (Windows, macOS e Linux) e web em beta, sobre Kotlin/Wasm ([README][cmp], [lido]). Versão estável 1.13.0, de dezembro de 2026 ([CHANGELOG][cmp-changelog], [lido]). Apache-2.0 ([LICENSE][cmp-license], [lido]).
- **Bibliotecas Bitcoin:** `bitcoin-kmp` e `secp256k1-kmp` (Apache-2.0) têm alvos JVM, Linux, macOS e iOS, sem JavaScript nem Wasm ([bitcoin-kmp][bitcoin-kmp-build], [secp256k1-kmp][secp-kmp], [lido]). Então a página e a extensão não reaproveitam essa base [análise].
- **Pós-quântico:** Bouncy Castle 1.87 (licença MIT) só na JVM e no Android ([Maven][bc-maven], [LICENSE][bc-license], [lido]). `cryptography-kotlin` não tem ML-DSA (procurei no código, [lido]). No iOS, sobraria o CryptoKit do sistema [análise].
- **Computador:** o app leva uma JVM, e o Sparrow mostra esse modelo com `jpackage` ([README][sparrow], [lido]). OpenJDK é GPLv2 com Classpath Exception ([LICENSE][openjdk], [lido]), fora da lista do ADR 0023 [repo].
- **Quem usa:** Phoenix e Green, ambos em produção ([phoenix][phoenix], [green][green-settings], [lido]).

### C) Flutter

- **Plataformas:** iOS, Android, web, Windows, macOS e Linux, BSD-3-Clause ([README][flutter], [lido]). No Linux, o embedder depende do GTK, que é LGPL ([BUILD.gn][flutter-gtk], [lido]).
- **Criptografia em Dart:** `pointycastle` 4.0.0 (fev. 2025); `bip32` 2.0.0 e `bip39` 1.0.6 sem versão desde 2021; ML-DSA só em `pqcrypto` 0.5.0, de um mantenedor pequeno, e em `post_quantum`, pré-release de 2024 ([pub.dev][pubdev], [lido]). `bdk_dart` 1.1.0 liga o BDK em Rust ([pub.dev][pubdev], [lido]).
- **Leitura [análise]:** um Flutter sério para cripto é Flutter sobre Rust, como Bull, Envoy e Frostsnap. Isso é a opção A com outra interface. Flutter web numa extensão é pesado, e a página do verificador perderia o "mesmo arquivo" do ADR 0018.

### D) Outras opções

| Opção | Entra? | Por quê | Marca |
|---|---|---|---|
| React Native com a base em JavaScript | Talvez | Mantém o JavaScript do ADR 0018 e usa componentes nativos (Ledger, BlueWallet). Mas o Hermes não roda WebAssembly, então o PGlite não roda no celular. Não há React Native oficial para Linux | MIT [lido] ([README][rn]); Hermes sem Wasm [busca] |
| Rune | Ainda não | Ver seção 1 | [lido] |
| iced | Sim, no computador | MIT, Windows, macOS, Linux e web. Usado pelo Liana, mas o README diz "experimental software" | [lido] ([README][iced]) |
| egui | Talvez | MIT ou Apache-2.0, web, Linux, Mac, Windows e Android. Modo imediato, bom para ferramenta e fraco para app de consumidor [análise] | [lido] ([README][egui]) |
| Dioxus | Não | Desenha com HTML e CSS, por padrão numa webview: na prática é a ideia do Tauri. O renderizador nativo é experimental | [lido] ([README][dioxus]) |
| Qt | Não | LGPL ou GPL, recusadas no núcleo pelo ADR 0023 | [lido] ([LGPL][qt-lgpl]) |
| Slint | Não | GPLv3, licença própria "Royalty-free" ou comercial; nenhuma está na lista do ADR 0023 | [lido] ([LICENSE][slint]) |
| .NET MAUI | Não | Android, iOS, macOS e Windows, sem Linux | [lido] ([README][maui]) |
| Swift no Android | Não pesquisei | SDK oficial anunciado em 2025 | [não verifiquei] |

## 4. Criptografia: maturidade e licença

| Função | Rust | Kotlin | Dart | JavaScript (v2 hoje) |
|---|---|---|---|---|
| secp256k1 | `secp256k1` 0.33.1 (CC0) sobre libsecp256k1 (MIT); `k256` 0.14.0 (MIT ou Apache-2.0) | `secp256k1-kmp` (Apache-2.0) sobre libsecp256k1 | `pointycastle` (MIT) | `@noble/curves` 2.5.1 (MIT), auditada |
| BIP-32 e BIP-39 | `bip39` 3.0.0 (CC0); `bip32` 0.6.0 e `coins-bip39` 0.17.2 (MIT ou Apache-2.0) | `bitcoin-kmp` (Apache-2.0) | `bip32`, `bip39` (2021) | `@scure/bip32` e `@scure/bip39` 2.5.0 (MIT) |
| PSBT | `bitcoin` 0.32 (CC0), `bdk_wallet` 3.2.1 (MIT ou Apache-2.0, depende de `bitcoin` e `miniscript`, CC0) | `bitcoin-kmp` | via `bdk_dart` | `@scure/btc-signer` 2.5.0 (MIT), auditada |
| ML-DSA | `ml-dsa` 0.1.3 (RustCrypto, nunca auditada); `libcrux-ml-dsa` 0.0.13 (Apache-2.0, aritmética verificada com hax); `fips204` 0.5.2 | Bouncy Castle (só JVM) | `pqcrypto` 0.5.0 | `@noble/post-quantum` 0.8.0 (MIT, sem auditoria independente) |
| SLH-DSA | `slh-dsa` 0.2.0 (RustCrypto) | Bouncy Castle (só JVM) | `pqcrypto` 0.5.0 | `@noble/post-quantum` 0.8.0 |

Fontes: [crates.io][crates], [npm][npm], [pub.dev][pubdev], [Maven][bc-maven], READMEs de [ml-dsa][ml-dsa], [libcrux][libcrux], [noble-post-quantum][noble-pq], [noble-curves][noble-curves] e [btc-signer][btc-signer] e o `Cargo.toml` do [bdk_wallet][bdk-wallet-cargo] [lido].

- **O problema do CC0 [análise]:** o ADR 0023 aceita CC0 só para dados, porque o CC0 não concede patente [repo]. Em Rust, o ecossistema Bitcoin padrão (`bitcoin`, `secp256k1`, `bip39`, `miniscript`, `psbt-v2`) é CC0 [lido]. Usar BDK ou `rust-bitcoin` exige um ADR que aceite CC0 em dependência, ou montar PSBT sobre crates MIT ou Apache-2.0, o que significa escrever código de transação Bitcoin, o tipo de código que não se escreve sozinho.
- **ML-DSA [análise]:** nenhuma das três pilhas tem ML-DSA auditado de forma independente em biblioteca pura. O `libcrux` é o mais forte em Rust, por ter partes verificadas formalmente. No celular, o CryptoKit do iOS 26 faz ML-DSA-65 e ML-DSA-87, também no Secure Enclave ([Apple, guia de segurança][apple-pq], [busca]).

## 5. Cofre de chaves do aparelho

- **iOS e macOS:** o Secure Enclave só faz P-256 ([Apple, Protecting keys][apple-se], [busca]). Não guarda chave secp256k1. ML-DSA no Secure Enclave desde o iOS 26 ([Apple][apple-pq], [busca]).
- **Android:** o StrongBox só faz ECDSA e ECDH P-256; o Keystore lista P-224, P-256, P-384 e P-521, sem secp256k1 ([Android Keystore][android-ks], [busca]).
- **Computador:** Windows Credential Manager, Keychain e Secret Service guardam segredos, mas não são enclave. O Rune e outras bibliotecas expõem esses três ([ELECTRON.md][rune-electron], [lido]).
- **Navegador:** a extensão PRF do WebAuthn deriva uma chave de cifra de uma passkey. Bitwarden e 1Password usam para cifrar o cofre; o suporte varia entre navegador, sistema e autenticador ([Chromium, Intent to Ship][prf], [busca]).
- **Padrão para carteira [análise]:** a frase-semente fica cifrada com uma chave P-256 (ou ML-KEM) presa ao cofre, que exige biometria para abrir. A assinatura secp256k1 roda em memória, no processo do app. Isso vale para qualquer das opções: o acesso ao cofre é código da plataforma (Swift ou Kotlin), não da base.
- **Regra equivalente ao ADR 0002 num app nativo [análise]:** "a frase-semente, a passphrase e a chave privada nunca saem do aparelho e ficam em repouso só cifradas por chave do cofre do sistema". A pergunta 7 da #35 continua sendo do Enzo.

## 6. Banco local e o ADR 0005

- **PGlite** roda no navegador, Node, Bun e Deno, com persistência em arquivo ou IndexedDB; é Apache-2.0 ou PostgreSQL ([README][pglite], [lido]). O repositório não tem pacote nativo (listei `packages/`, [lido]). Um anúncio de "libpglite" nativo para React Native aparece só em busca ([Electric, v0.4][pglite-v04], [busca]).
- **Oliphaunt** (ex-`pglite-oxide`) embute o PostgreSQL 18 com SDKs para Rust, Swift, Kotlin (Android), React Native, TypeScript e WASIX no navegador. Licença MIT ([README][oliphaunt], [lido]). Crate `oliphaunt` 0.3.2, criada em julho de 2026, com 1.115 downloads; o repositório tem 157 commits e quatro autores ([crates.io][crates], [lido]).
- **`postgresql_embedded`** baixa ou embute os binários do PostgreSQL e roda um servidor em processo separado no Linux, macOS e Windows. Não cobre celular ([README][pg-embedded], [lido]).
- **Com base em Rust [análise]:** na página e na extensão, o WebAssembly do Rust chama o PGlite por JavaScript, e o SQL do motor continua um só. No computador, entram Oliphaunt ou PostgreSQL de verdade. No celular, só o Oliphaunt, novo demais para guardar o ledger de alguém. SQLite continua recusado pelo ADR 0005, por não ter decimal exato.
- **Com Kotlin [análise]:** PostgreSQL por JDBC no computador e Oliphaunt no Android e no iOS. Na web, nada.
- **Com React Native [análise]:** o PGlite em WebAssembly não roda no Hermes [busca]; sobraria o Oliphaunt para React Native.

## 7. Licenças dentro do ADR 0023

| Peça | Licença | Situação no ADR 0023 |
|---|---|---|
| UniFFI | MPL-2.0 | Fora da lista: exige ADR |
| Diplomat, `wasm-bindgen`, `jni`, `swift-bridge` | MIT ou Apache-2.0 | Aceitas |
| `rust-bitcoin`, `secp256k1`, `bip39`, `miniscript` | CC0 | Recusada para código: exige ADR ou outra biblioteca |
| BDK | MIT ou Apache-2.0 | Aceita, mas puxa as CC0 acima |
| Compose Multiplatform, Kotlin, bibliotecas ACINQ | Apache-2.0 | Aceitas |
| OpenJDK (app Compose no computador) | GPLv2 com Classpath Exception | Fora da lista: exige ADR |
| GTK (Flutter no Linux, interface nativa no Linux) | LGPL | Recusada |
| Qt, Slint | LGPL ou GPL; Slint também licença própria | Recusadas |
| Flutter, React Native | BSD-3-Clause, MIT | Aceitas |
| Rune, iced, egui | MIT; MIT ou Apache-2.0 | Aceitas (fontes do Rune em OFL) |
| Oliphaunt, PGlite | MIT; Apache-2.0 ou PostgreSQL | Aceitas |

Fontes: arquivos `LICENSE` e registros citados acima [lido]; ADR 0023 [repo].

## 8. Custo para uma pessoa

| Opção | Bases de código | Interfaces | Risco principal [análise] |
|---|---|---|---|
| A, completa | 1 (Rust) | 4: SwiftUI, Compose, Rust no computador, HTML na web | Quatro interfaces e quatro pipelines de build |
| A, enxuta | 1 (Rust) | 2: uma interface Rust (iced hoje, Rune depois) em todos os apps, e HTML na web | Interface menos "nativa" no celular; Rune imaturo |
| A com Compose Multiplatform | 1 (Rust) mais Kotlin fino | 2: Compose em celular e computador, HTML na web | JVM no computador (ADR); UniFFI ou ligação em Kotlin Multiplatform |
| B | 1 (Kotlin) mais a web à parte | 1 mais a web | A extensão não reaproveita a base; JVM |
| C | Dart mais Rust | 1 | Duas linguagens; GTK no Linux; criptografia fraca em Dart |
| D (React Native com JS) | 1 (JavaScript) | 1 mais a web | Sem PGlite no celular; sem Linux |

## 9. Impacto na v2 se a base sair do JavaScript

- **ADR 0018:** muda a linguagem. O "mesmo arquivo no Node e no navegador" vira "o mesmo WebAssembly na linha de comando e na página". O verificador continua um módulo separado, agora uma crate sem dependência do motor. O mapa de importação, o `connect-src 'none'` e o hash da release continuam valendo. A biblioteca deixa de ser "módulos JavaScript que qualquer programa importa" [repo, análise].
- **ADR 0014:** `npm ci` e `npm test` viram `cargo test`; `node:test` e `fast-check` viram `proptest` (ou parecido). O comando único sem Docker continua possível se os testes usarem Oliphaunt ou rodarem o PGlite pelo Node, o que mistura duas pilhas. Toda a evidência do ADR, colhida com PGlite 0.6.3 no Node, precisa ser refeita [repo, análise].
- **ADR 0005:** o PostgreSQL continua. O PGlite continua na página e na extensão. Fora do navegador, "PGlite por padrão" vira "Oliphaunt por padrão", que é 0.x e com menos uso: risco maior que o aceito para o PGlite [repo, análise].
- **ADR 0023:** a lista de dependências passa a vir do `Cargo.lock`, e o CI confere licenças com uma ferramenta como `cargo-deny`. Precisa decidir CC0 e MPL [repo, análise].
- **ADR 0002:** ganha a regra equivalente para app nativo (seção 5) [análise].

## 10. Recomendação [análise]

1. **v2 sem mudança.** O app nativo é do produto (#35). Trocar a linguagem agora reabre os ADRs 0005, 0014 e 0018, que já têm evidência, e atrasa a vitrine. O JavaScript também tem a melhor pilha de criptografia em licença (noble e scure, MIT, auditadas).
2. **Destino do produto: opção A, base em Rust.** É a única em que o motor, o verificador e a criptografia são o mesmo código no app, na página e na extensão. É também o que fazem Bitwarden, Bitkey, Blockstream e BDK. B não leva a base à extensão. C é A com outra interface e criptografia pior. D perde o banco no celular.
3. **Interfaces:** HTML na página e na extensão. No celular, SwiftUI e Jetpack Compose, pelo cofre do aparelho e pela aparência nativa. No computador, uma só interface Rust: iced agora, e o Rune quando tiver versão estável. Ou então começar só com página, extensão e um sistema e crescer depois.
4. **Antes de escrever Rust:** dois ADRs ou duas trocas. Aceitar CC0 em dependência (para usar `rust-bitcoin` e BDK) ou ficar em `k256`, `bip32` e `coins-bip39`. Aceitar MPL-2.0 sem modificação (UniFFI) ou usar Diplomat e ligações à mão.
5. **Migrar aos poucos:** reescrever primeiro o verificador do cliente em Rust e WebAssembly, que é pequeno e já roda no navegador. Comparar tamanho, velocidade e esforço com a versão JavaScript antes de mover o motor.

## 11. Perguntas para o Enzo

1. **"Rune" é o framework `anomalyco/rune`?** Ou outro dos candidatos da seção 1?
2. **A v2 continua em JavaScript** e o Rust fica para o produto? Ou a vitrine já deve nascer em Rust?
3. **Quais plataformas, em que ordem?** Por exemplo: página e extensão primeiro, depois macOS e iOS, depois Android, Windows e Linux.
4. **"Nativo de verdade" quer dizer componentes do sistema** (SwiftUI, Compose) ou basta um app sem navegador embutido, desenhado pela própria biblioteca (Rune, iced, Flutter)?
5. **Aceita CC0 em dependência** (exceção ao ADR 0023 para `rust-bitcoin` e BDK), ou só MIT e Apache-2.0?
6. **Aceita MPL-2.0 sem modificação** (UniFFI)?
7. **Qual regra substitui o ADR 0002 no app nativo?** A proposta da seção 5 serve?
8. **Fora do navegador, o banco padrão pode ser um projeto 0.x** como o Oliphaunt, ou o app exige PostgreSQL instalado?

## O que não verifiquei

- Páginas oficiais da Apple, do Android, do Chrome, da THORChain e do blog da Electric: só vi em busca.
- Se `anomalyco/rune` acessa Secure Enclave ou Keystore. Não achei, mas não li o código inteiro.
- Swift no Android e Kotlin/Wasm com bibliotecas Bitcoin de terceiros fora da ACINQ.
- Tamanho real do WebAssembly do motor e do PGlite juntos numa extensão. Nada foi compilado ou medido aqui.

## Fontes

[rune-readme]: https://github.com/anomalyco/rune/blob/dev/README.md "anomalyco/rune, README"
[rune-crate]: https://github.com/anomalyco/rune/blob/dev/crates/rune/README.md "anomalyco/rune, crates/rune/README.md"
[rune-web]: https://github.com/anomalyco/rune/blob/dev/WEB.md "anomalyco/rune, WEB.md"
[rune-electron]: https://github.com/anomalyco/rune/blob/dev/ELECTRON.md "anomalyco/rune, ELECTRON.md"
[rune-license]: https://github.com/anomalyco/rune/blob/dev/LICENSE "anomalyco/rune, LICENSE"
[rune-notices]: https://github.com/anomalyco/rune/blob/dev/THIRD_PARTY_NOTICES.md "anomalyco/rune, THIRD_PARTY_NOTICES.md"
[runes-spec]: https://github.com/ordinals/ord/blob/master/docs/src/runes/specification.md "ord, especificação de Runes"
[runes-doc]: https://github.com/ordinals/ord/blob/master/docs/src/runes.md "ord, Runes"
[rune-lang]: https://github.com/rune-rs/rune "rune-rs/rune"
[svelte-runes]: https://github.com/sveltejs/svelte/blob/main/documentation/docs/02-runes/01-what-are-runes.md "Svelte, What are runes?"
[thorchain]: https://docs.thorchain.org/understanding-thorchain/rune "THORChain, RUNE"
[losses-rune]: https://github.com/Losses/rune "Losses/rune"
[bw-sdk]: https://github.com/bitwarden/sdk-internal/blob/main/README.md "bitwarden/sdk-internal"
[bw-clients]: https://github.com/bitwarden/clients/blob/main/package.json "bitwarden/clients, package.json"
[bitkey]: https://github.com/proto-at-block/bitkey/blob/main/README.md "Bitkey"
[green-settings]: https://github.com/Blockstream/green_android/blob/master/settings.gradle.kts "Green Android, settings.gradle.kts"
[green-compose]: https://github.com/Blockstream/green_android/blob/master/compose/build.gradle.kts "Green Android, compose/build.gradle.kts"
[gdk-license]: https://github.com/Blockstream/gdk/blob/master/LICENSE "GDK, LICENSE"
[phoenix]: https://github.com/ACINQ/phoenix/blob/master/README.md "Phoenix"
[bdk-ffi]: https://github.com/bitcoindevkit/bdk-ffi/blob/master/README.md "bdk-ffi"
[bdk-wasm]: https://github.com/bitcoindevkit/bdk-wasm/blob/main/README.md "bdk-wasm"
[bdk-wallet-cargo]: https://github.com/bitcoindevkit/bdk_wallet/blob/master/Cargo.toml "bdk_wallet, Cargo.toml"
[ldk-node]: https://github.com/lightningdevkit/ldk-node/blob/main/README.md "LDK Node"
[breez]: https://github.com/breez/spark-sdk/blob/main/README.md "Breez spark-sdk"
[matrix]: https://github.com/matrix-org/matrix-rust-sdk/blob/main/README.md "matrix-rust-sdk"
[bull]: https://github.com/SatoshiPortal/bullbitcoin-mobile/blob/develop/pubspec.yaml "Bull Bitcoin, pubspec.yaml"
[envoy]: https://github.com/Foundation-Devices/envoy/blob/main/README.md "Envoy"
[frostsnap]: https://github.com/frostsnap/frostsnap/blob/master/README.md "Frostsnap"
[liana]: https://github.com/wizardsardine/liana/blob/master/README.md "Liana"
[sparrow]: https://github.com/sparrowwallet/sparrow/blob/master/README.md "Sparrow"
[core-deps]: https://github.com/bitcoin/bitcoin/blob/master/doc/dependencies.md "Bitcoin Core, dependencies.md"
[ledger]: https://github.com/LedgerHQ/ledger-live/blob/develop/README.md "Ledger Live"
[trezor]: https://github.com/trezor/trezor-suite/blob/develop/README.md "Trezor Suite"
[bluewallet]: https://github.com/BlueWallet/BlueWallet/blob/master/README.md "BlueWallet"
[uniffi]: https://github.com/mozilla/uniffi-rs/blob/main/README.md "uniffi-rs"
[diplomat]: https://github.com/rust-diplomat/diplomat/blob/main/README.md "Diplomat"
[cmp]: https://github.com/JetBrains/compose-multiplatform/blob/master/README.md "Compose Multiplatform"
[cmp-changelog]: https://github.com/JetBrains/compose-multiplatform/blob/master/CHANGELOG.md "Compose Multiplatform, CHANGELOG"
[cmp-license]: https://github.com/JetBrains/compose-multiplatform/blob/master/LICENSE.txt "Compose Multiplatform, LICENSE"
[bitcoin-kmp-build]: https://github.com/ACINQ/bitcoin-kmp/blob/master/build.gradle.kts "bitcoin-kmp, build.gradle.kts"
[secp-kmp]: https://github.com/ACINQ/secp256k1-kmp/blob/master/README.md "secp256k1-kmp"
[bc-maven]: https://repo1.maven.org/maven2/org/bouncycastle/bcprov-jdk18on/maven-metadata.xml "Bouncy Castle, Maven Central"
[bc-license]: https://github.com/bcgit/bc-java/blob/main/LICENSE.html "Bouncy Castle, LICENSE"
[openjdk]: https://github.com/openjdk/jdk/blob/master/LICENSE "OpenJDK, LICENSE"
[flutter]: https://github.com/flutter/flutter/blob/master/README.md "Flutter"
[flutter-gtk]: https://github.com/flutter/flutter/blob/master/engine/src/flutter/shell/platform/linux/BUILD.gn "Flutter, embedder Linux"
[rn]: https://github.com/facebook/react-native/blob/main/README.md "React Native"
[iced]: https://github.com/iced-rs/iced/blob/master/README.md "iced"
[egui]: https://github.com/emilk/egui/blob/main/README.md "egui"
[dioxus]: https://github.com/DioxusLabs/dioxus/blob/main/README.md "Dioxus"
[qt-lgpl]: https://github.com/qt/qtbase/blob/dev/LICENSES/LGPL-3.0-only.txt "Qt, LGPL-3.0"
[gtk]: https://github.com/GNOME/gtk/blob/main/COPYING "GTK, COPYING"
[slint]: https://github.com/slint-ui/slint/blob/master/LICENSE.md "Slint, LICENSE"
[maui]: https://github.com/dotnet/maui/blob/main/README.md ".NET MAUI"
[ml-dsa]: https://github.com/RustCrypto/signatures/blob/master/ml-dsa/README.md "RustCrypto ml-dsa"
[libcrux]: https://github.com/cryspen/libcrux/blob/main/README.md "libcrux"
[noble-pq]: https://github.com/paulmillr/noble-post-quantum/blob/main/README.md "noble-post-quantum"
[noble-curves]: https://github.com/paulmillr/noble-curves/blob/main/README.md "noble-curves"
[btc-signer]: https://github.com/paulmillr/scure-btc-signer/blob/main/README.md "scure-btc-signer"
[pglite]: https://github.com/electric-sql/pglite/blob/main/README.md "PGlite"
[pglite-v04]: https://electric-sql.com/blog/2026/03/25/announcing-pglite-v04 "Electric, PGlite v0.4"
[oliphaunt]: https://github.com/f0rr0/oliphaunt/blob/main/README.md "Oliphaunt"
[pg-embedded]: https://github.com/theseus-rs/postgresql-embedded/blob/main/README.md "postgresql_embedded"
[crates]: https://crates.io "crates.io"
[npm]: https://www.npmjs.com "npm"
[pubdev]: https://pub.dev "pub.dev"
[chrome-csp]: https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy "Chrome, CSP do manifesto"
[apple-se]: https://developer.apple.com/documentation/security/protecting-keys-with-the-secure-enclave "Apple, Protecting keys with the Secure Enclave"
[apple-pq]: https://support.apple.com/guide/security/secc7c82e533/web "Apple Platform Security, criptografia pós-quântica"
[android-ks]: https://developer.android.com/privacy-and-security/keystore "Android Keystore"
[prf]: https://groups.google.com/a/chromium.org/g/blink-dev/c/iTNOgLwD2bI "Chromium, Intent to Ship: WebAuthn PRF"

- Rune: [README][rune-readme], [crate][rune-crate], [WEB.md][rune-web], [ELECTRON.md][rune-electron], [LICENSE][rune-license], [avisos][rune-notices]
- Outros "Rune": [Runes][runes-doc], [especificação][runes-spec], [linguagem Rune][rune-lang], [Svelte][svelte-runes], [THORChain][thorchain], [Losses/rune][losses-rune]
- Carteiras: [Bitwarden SDK][bw-sdk], [Bitwarden clients][bw-clients], [Bitkey][bitkey], [Green][green-settings], [Green compose][green-compose], [GDK][gdk-license], [Phoenix][phoenix], [bdk-ffi][bdk-ffi], [bdk-wasm][bdk-wasm], [bdk_wallet][bdk-wallet-cargo], [LDK Node][ldk-node], [Breez][breez], [Matrix][matrix], [Bull][bull], [Envoy][envoy], [Frostsnap][frostsnap], [Liana][liana], [Sparrow][sparrow], [Bitcoin Core][core-deps], [Ledger][ledger], [Trezor][trezor], [BlueWallet][bluewallet]
- Ligações e interfaces: [UniFFI][uniffi], [Diplomat][diplomat], [Compose Multiplatform][cmp], [CHANGELOG][cmp-changelog], [LICENSE][cmp-license], [Flutter][flutter], [Flutter Linux][flutter-gtk], [React Native][rn], [iced][iced], [egui][egui], [Dioxus][dioxus], [Qt][qt-lgpl], [GTK][gtk], [Slint][slint], [MAUI][maui], [OpenJDK][openjdk]
- Criptografia: [bitcoin-kmp][bitcoin-kmp-build], [secp256k1-kmp][secp-kmp], [Bouncy Castle][bc-maven], [LICENSE][bc-license], [ml-dsa][ml-dsa], [libcrux][libcrux], [noble-post-quantum][noble-pq], [noble-curves][noble-curves], [btc-signer][btc-signer]
- Banco: [PGlite][pglite], [Oliphaunt][oliphaunt], [postgresql_embedded][pg-embedded]
- Registros: [crates.io][crates], [npm][npm], [pub.dev][pubdev]

Vistas só em busca: [Chrome CSP][chrome-csp], [Apple Secure Enclave][apple-se], [Apple pós-quântico][apple-pq], [Android Keystore][android-ks], [WebAuthn PRF][prf], [PGlite v0.4][pglite-v04], [THORChain][thorchain].
