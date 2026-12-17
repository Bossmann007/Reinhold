# A virada pós-quântica de dezembro de 2026: o que muda no Sledger

Pesquisa para a issue #15, feita em 17 de dezembro de 2026. Os dados do repositório são sintéticos. Este texto registra fatos e limites; não escolhe um desenho.

Marcação de cada afirmação:

- **[lido]**: abri a fonte primária e li o trecho.
- **[busca]**: vi o trecho da fonte primária numa busca restrita ao domínio oficial, mas a rede deste ambiente bloqueou a abertura da página. Vale como pista forte, não como leitura.
- **[secundária]**: só achei em imprensa ou blog de terceiros.
- **[não verifiquei]**: não consegui confirmar na fonte primária.
- **[repo]**: lido no próprio repositório (`origin/main`).
- **[análise]**: conclusão desta pesquisa.

## Resumo

- Nada usado hoje foi **quebrado** em público. Nenhuma fonte oficial nomeia um algoritmo quebrado. O boato de quebra do RSA-2048 continua sem fatores, artigo ou código.
- Os artigos de reticulados da Anthropic são **enfraquecimento em teoria**: um algoritmo quântico assintótico para Module-LWE e problemas vizinhos, "não prático para os parâmetros de ML-KEM e ML-DSA". NIST e NCSC disseram que continuam confiando nesses padrões.
- Há um segundo achado, **sem nome**: em 5 de dezembro, Anthropic e OpenAI disseram que acharam fraquezas em "parte da criptografia da internet", sem relação com os reticulados e sem efeito nos padrões pós-quânticos. O algoritmo não foi divulgado.
- O tom oficial é **migrar por precaução, mais rápido**: NSA (1–2 dez.), declaração conjunta ONCD/NSA/CISA (2 dez.), NIST (dez.) e nove empresas (2 dez.). Nenhuma fonte fala em ameaça imediata.
- O aviso da NSA manda inventariar curvas elípticas fora de P-384 e P-521, e também EdDSA. secp256k1 e Ed25519 entram nessa lista, mas o aviso não diz que estão quebradas.
- No Sledger: o hash da árvore de Merkle (família SHA-2) só perde margem diante de computador quântico. Uma assinatura da raiz com ECDSA ou Ed25519 seria vulnerável a computador quântico; ML-DSA e SLH-DSA são as trocas padronizadas. secp256k1 no Bitcoin e no Ethereum continua sem migração ativada.
- O MySQL tem TLS 1.3 híbrido (ML-KEM) desde a 26.7.0 (28 jul. 2026), com OpenSSL 3.5 ou mais novo. Na linha 8.4 LTS só há promessa para a 8.4.14, em janeiro de 2027. A criptografia em repouso do InnoDB é AES-256, simétrica.
- Agilidade criptográfica tem formato conhecido: guardar o identificador do algoritmo junto do dado, aceitar mais de um algoritmo na transição e marcar quando parar de aceitar o antigo.
- Com dados sintéticos dá para demonstrar formato e verificação. Não dá para demonstrar custódia real: chave gerada num CI público é pública.

## 1. O que de fato foi anunciado

### Linha do tempo

| Data | Quem | O quê | Marca |
|---|---|---|---|
| 28 jul. 2026 | Anthropic | Ataques de IA a HAWK (candidato a assinatura) e AES-128 reduzido a 7 rodadas. "Nenhum dos dois resultados tem impacto prático" ([Anthropic, jul.][a-jul]) | [lido] |
| 16 out. 2026 | Anthropic | Origem das sementes das curvas NIST (P-256 etc.). "Não é uma quebra criptográfica" ([Anthropic, out.][a-ecdsa]) | [lido] |
| 28–30 nov. 2026 | Redes sociais | Boato de que um laboratório de IA fatorou RSA-2048 ([Sophos][sophos]; [SOCRadar][socradar]) | [secundária] |
| 30 nov. 2026 | Anthropic | Quatro artigos sobre reticulados, com prova formal em Lean 4 ([formal-math/lattices][lean]) | [lido] o repositório; a data e o post de blog só em [secundária] ([MIT Tech Review][mittr]) |
| 30 nov. 2026 | CIRG (21 criptógrafos) | Avaliação inicial: custo "galáctico", não ameaça ML-KEM e ML-DSA na prática ([AI Weekly][cirg2]) | [secundária]; não abri cirg.org |
| 1 dez. 2026 | NCSC (Reino Unido) | O trabalho "não representa ameaça" a ML-KEM e ML-DSA; manter os prazos ([NCSC][ncsc-stmt]) | [busca] |
| 1–2 dez. 2026 | NSA | Comunicado e aviso PP-26-4956, "Immediate Actions to Push Toward Post-Quantum" ([NSA][nsa-pr]; [aviso][nsa-csa]) | [busca] |
| 2 dez. 2026 | ONCD, NSA, CISA | Declaração conjunta: avanços de IA têm implicações, mas "não são ameaça imediata e generalizada" ([NSA][oncd]) | [busca] |
| 2 dez. 2026 | Nove empresas | Apoio às orientações do governo americano: migrar para os padrões do NIST "o quanto antes" ([Anthropic, 2 dez.][joint9]) | [lido] |
| dez. 2026 | NIST | Pede acelerar "agressivamente" a transição; diz confiar nos seus padrões pós-quânticos; promete cronograma de descontinuação mais agressivo ([NIST][nist-stmt]) | [busca]; não confirmei o dia |
| 5 dez. 2026 | Anthropic e OpenAI | Fraquezas em "parte da criptografia da internet", sem relação com reticulados ([Anthropic, 5 dez.][joint2]) | [lido] |

### O que os artigos de reticulados dizem

O README do repositório da Anthropic lista quatro artigos ([lean][lean], [lido]):

1. algoritmos quânticos em tempo quase-polinomial para reticulados inteiros e de módulo ("galactic");
2. reduções entre SVP aproximado, SIS, SIVP, LWE e GapSVP;
3. uma recíproca do ataque dual e uma equivalência quântica entre SIVP e LWE com ruído pequeno;
4. cifra de chave pública a partir de GapSVP, de forma clássica.

O teorema de exemplo resolve Module-LWE com tempo `2^(c · rank^8 · (log n)^2)`. O README diz: "The results are asymptotic, and the algorithms are not practical for the parameter sets of ML-KEM and ML-DSA" ([lean][lean], [lido]). Ring-LWE não aparece pelo nome.

A frase da Anthropic de que os resultados "reduzem a confiança de longo prazo em reticulados estruturados" só achei em imprensa ([FourWeekMBA][fwmba], [secundária]).

### O que foi declarado seguro

- **NCSC:** o resultado é um avanço teórico, e não é ameaça a ML-KEM e ML-DSA padronizados e em uso. Torná-lo prático exigiria recursos muito além de qualquer computador futuro realista ([NCSC][ncsc-stmt], [busca]).
- **NIST:** a revisão própria dos resultados da Anthropic deixou o NIST "confiante na segurança" dos seus padrões pós-quânticos ([NIST][nist-stmt], [busca]).
- **Anthropic e OpenAI:** as fraquezas de 5 de dezembro não afetam os padrões pós-quânticos do NIST, que usam outra matemática ([Anthropic, 5 dez.][joint2], [lido]).

### O que não foi dito

- **Qual algoritmo tem a fraqueza de 5 de dezembro.** O texto diz que as fraquezas estão "na matemática subjacente" e sempre existiram. Também diz que foram relatadas ao governo americano. Não nomeia RSA nem curva elíptica ([Anthropic, 5 dez.][joint2], [lido]).
- **Se curvas de 256 bits estão fracas.** O aviso da NSA manda inventariar "curvas elípticas que não sejam P-384 ou P-521" em ECDH e ECDSA, além de EdDSA e criptografia com emparelhamentos ([aviso NSA][nsa-csa], [busca]). Filippo Valsorda leu isso como pista de que curvas de 256 bits podem ser mais fracas que o esperado. É interpretação dele; nenhuma agência confirmou ([VentureBeat][vb], [secundária]).
- **Quebra do RSA-2048.** Não há fatores publicados, artigo, código nem nota de laboratório ([Sophos][sophos]; [SOCRadar][socradar], [secundária]). O comunicado de Matthew Prince (Cloudflare) sobre RSA e curvas elípticas aparece só em resumo de busca ([VentureBeat][vb-crisis], [não verifiquei]).

### Prazos que existem

- **EUA, sistemas de segurança nacional:** a partir de 2027, todo equipamento novo deve suportar algoritmos resistentes a quântico, pela CNSSP 15 ([NSA][nsa-pr], [busca]).
- **EUA, sistemas federais sensíveis:** acordo de chaves pós-quântico até 31 dez. 2030 e assinatura até 31 dez. 2031, pela EO 14412 e pelo memorando M-26-15 ([NIST][nist-stmt]; [NSA][oncd], [busca]).
- **NIST IR 8547 final**, de 27 out. 2026 ([CSRC][ir8547-news], [busca]). O rascunho de 2024 descontinuava ECDSA e RSA em 2030 e proibia em 2035 ([Entrust][entrust], [secundária]). Não li as datas da versão final. O NIST promete datas mais agressivas ([NIST][nist-stmt], [busca]).
- **Reino Unido:** planejar até 2028, migrar o prioritário entre 2028 e 2031, concluir até 2035 ([NCSC, prazos][ncsc-time], [busca]).
- **Empresas:** Anthropic e OpenAI anteciparam a própria migração para o primeiro semestre de 2027 ([Anthropic, 5 dez.][joint2], [lido]). A Cloudflare teria passado o alvo de 2029 para 2027 ([IT Brief][itbrief], [secundária]). Uma busca restrita a blog.cloudflare.com só achou o post antigo com alvo 2029 ([Cloudflare][cf-2029], [não verifiquei] a mudança).
- **Signatários da declaração de 2 dez.:** a página da Anthropic lista nove: Amazon, Anthropic, Apple, Cloudflare, Google, **Meta**, Microsoft, OpenAI e Oracle ([Anthropic, 2 dez.][joint9], [lido]). Parte da imprensa fala em oito, sem a Meta.

### Classificação

| Categoria | O que entra |
|---|---|
| **Quebrado** (na prática, em público) | Nada do que o Sledger usa ou cogita. HAWK teve a segurança de chave reduzida, mas é candidato, não padrão ([Anthropic, jul.][a-jul], [lido]). |
| **Enfraquecido em teoria** | Module-LWE e problemas vizinhos, por algoritmo quântico assintótico ([lean][lean], [lido]). AES-128 reduzido a 7 rodadas, SHA-1, Salsa20 e Poseidon com ganhos pequenos ([Anthropic, jul.][a-jul], [lido]). |
| **Fraqueza anunciada, sem nome** | O achado de Anthropic e OpenAI de 5 dez. ([lido]). Pela lista da NSA, curvas que não sejam P-384 ou P-521 e EdDSA saem do inventário aprovado ([busca]); a fraqueza em si não foi confirmada. |
| **Migrar por precaução** | Toda criptografia de chave pública clássica (RSA, ECDH, ECDSA, EdDSA), por causa de computador quântico futuro e de "colher agora, decifrar depois" ([NSA][nsa-pr], [busca]). |
| **Boato** | Quebra do RSA-2048 ([secundária]). |

## 2. A criptografia que o Sledger toca

### O que existe hoje

- `SnapshotReserva.merkle_root` e `FolhaProva.hash_folha` são `VARCHAR(128)`. Nenhuma coluna diz qual função de hash foi usada [repo].
- Não há assinatura da raiz nem coluna para ela [repo].
- O banco não guarda chaves privadas; o minimundo manda deixá-las em HSM ou carteira de hardware (`docs/01-minimundo.md`) [repo].

### Hashes da árvore de Merkle e de uma cadeia de hashes

- Computador quântico não "quebra" funções de hash. O NIST recomenda que a saída tenha o dobro do nível de segurança desejado, por causa do algoritmo de Grover ([NIST, critérios][nist-sec], [busca]).
- Nas categorias do NIST, achar colisão em SHA-256 é a categoria 2; em SHA-384 ou SHA3-384, a categoria 4 ([NIST, critérios][nist-sec], [busca]).
- A NSA considera SHA-384 seguro contra computador quântico grande e o mantém no CNSA 2.0 ([CNSA 2.0 FAQ][cnsa-faq], [busca]).
- Um artigo apresentado no NIST diz que, com técnicas atuais, o custo prático de Grover é limitado mesmo contra AES-128 ([NIST, Grover][grover], [busca]).
- Nada nos anúncios de dezembro toca SHA-2. O único hash citado é SHA-1, com ganho menor que 10× ([Anthropic, jul.][a-jul], [lido]).

### Assinatura da raiz da prova de reservas

- ECDSA e Ed25519 dependem de logaritmo discreto em curva elíptica. Algoritmo de Shor resolveria isso num computador quântico grande; por isso estão na lista "migrar por precaução" [análise, a partir de [NSA][nsa-pr]].
- Ed25519 é EdDSA e P-256 é curva fora de P-384/P-521. Os dois aparecem na lista de inventário do aviso da NSA ([aviso NSA][nsa-csa], [busca]).
- As trocas padronizadas são ML-DSA (FIPS 204, reticulado) e SLH-DSA (FIPS 205, só hash), publicadas em agosto de 2024 ([NIST, 2024][nist-2024], [busca]).
- SLH-DSA depende só da função de hash. Por isso não é tocado pelos artigos de reticulados [análise]. A conta é tamanho: uma entrada Bitcoin com SLH-DSA-SHA2-128s custaria cerca de 35 vezes uma entrada Taproot ([busca em github.com][btc-gh], [secundária]).
- ML-DSA é reticulado de módulo. Os artigos de novembro o enfraquecem só em teoria ([lean][lean], [lido]).
- Assinatura híbrida existe em rascunho no IETF: ML-DSA junto com RSA, ECDSA, Ed25519 ou Ed448, para resistir se um dos dois cair. A revisão 19 é de 21 abr. 2026 e expirou em out. 2026 ([IETF][composite], [busca]).

### Assinaturas das blockchains (secp256k1)

**Bitcoin**

- BIP-360 (P2MR, Pay-to-Merkle-Root) está em rascunho. Lista como expostas as saídas P2PK, as Taproot (pelo gasto por chave) e endereços reutilizados ([BIP-360][bip360], [lido]).
- A proposta cria uma saída SegWit v2 sem gasto por chave. Ela "não inclui" assinatura pós-quântica; protege só contra ataque de exposição longa ([BIP-360][bip360], [lido]).
- BIP-361, que congelaria moedas vulneráveis, e um rascunho de `OP_CHECKSIGPQ` (ML-DSA e SLH-DSA) existem só em descrições de terceiros ([busca em github.com][btc-gh], [não verifiquei]).
- Nenhuma dessas propostas foi ativada [não verifiquei por fonte primária; nenhuma fonte diz o contrário].

**Ethereum**

- O roteiro oficial não prevê troca única de secp256k1. Cada conta poderia adotar outro esquema de assinatura via EIP-8141 (Frame Transactions) ([ethereum.org][eth-road], [busca]).
- Contas que nunca enviaram transação não expuseram a chave pública; quem já enviou, expôs ([ethereum.org][eth-road], [busca]).
- A data do fork (Hegotá) diverge entre fontes: 2026 ou 2027 ([busca], [não verifiquei]). Nenhuma assinatura pós-quântica está ativa na mainnet ([busca]).

## 3. O que o MySQL oferece

### TLS pós-quântico ou híbrido

- **MySQL 26.7.0** (28 jul. 2026) trouxe criptografia pós-quântica no TLS 1.3, com OpenSSL 3.5.0 ou mais novo ([notas 26.7.0][my-rel], [busca]).
- **Grupos:** híbridos `X25519MLKEM768`, `secp256r1MLKEM768` e `secp384r1MLKEM1024`; puros `MLKEM512` e `MLKEM768` ([manual 26.10][my-pq], [busca]).
- **Configuração:** `tls_kex` escolhe os grupos. `force_pqc` (padrão OFF) derruba a conexão se não houver grupo pós-quântico. Há variantes para admin, replicação, Group Replication e X Plugin ([manual 26.10][my-pq], [busca]).
- **Conferência:** a variável de status `Tls_key_exchange_algorithm` mostra o grupo negociado. Fica vazia se não há TLS ou se a sessão foi retomada ([manual 26.10][my-pq], [busca]).
- **Cliente:** MySQL Shell 26.10 tem `--tls-kex`, `--force-pqc` e `use-pqc-sign`. A API C tem `MYSQL_OPT_TLS_KEX` e `MYSQL_OPT_FORCE_PQC` ([Shell 26.10][my-shell], [busca]).
- **Limite:** clientes antigos, pares só com TLS 1.2 e bibliotecas sem esses grupos não conectam num canal estrito ([manual 26.10][my-pq], [busca]).
- **MySQL 8.4 LTS:** a referência de variáveis não lista `force_pqc` na 8.4. Só o post japonês da Oracle cita 8.4.14, previsto para o patch de janeiro de 2027 ([Oracle JP][my-jp], [busca]; [não verifiquei] nas notas da 8.4).
- **OpenSSL 3.5:** já oferece `X25519MLKEM768` e `X25519` como chaves padrão do cliente TLS. Também traz ML-KEM, ML-DSA e SLH-DSA ([OpenSSL 3.5][ossl-35], [busca]). A documentação avisa que o ClientHello maior pode falhar atrás de alguns firewalls ([SSL_CTX_set1_curves][ossl-curves], [busca]).
- Não testei nenhum servidor. Não sei se um MySQL anterior ao 26.7, compilado com OpenSSL 3.5, negocia híbrido sozinho pelo padrão do OpenSSL [não verifiquei].

### Criptografia em repouso

- O InnoDB cifra tablespaces com AES-256. Cada tablespace tem uma chave própria, cifrada por uma chave-mestra da instância ([manual 8.4][my-tde], [busca]).
- A chave-mestra fica num componente de keyring. Girar a chave-mestra recifra só as chaves dos tablespaces, não os dados ([manual 8.4][my-tde], [busca]).
- Perder a chave-mestra torna os dados irrecuperáveis ([manual 8.4][my-tde], [busca]).
- AES-256 é simétrico; a NSA o considera seguro contra computador quântico ([CNSA 2.0 FAQ][cnsa-faq], [busca]). O risco pós-quântico aqui está em como a chave chega ao keyring (por exemplo, por KMIP sobre TLS), não no AES [análise].

## 4. Agilidade criptográfica

**Definição do NCSC:** capacidade de adotar algoritmos novos e abandonar os fracos sem parar a operação. É um espectro, não um sim ou não ([NCSC, agilidade][ncsc-agil], [busca]).

**Passos que o NCSC lista** ([NCSC, agilidade][ncsc-agil], [busca]):

- saber onde cada algoritmo é usado;
- preferir protocolos que negociam o algoritmo;
- usar bibliotecas que permitem adicionar e remover algoritmos;
- aceitar os dois mundos durante a transição e definir quando parar de aceitar o antigo.

**Padrões em uso:**

- **Identificador gravado junto do dado:** em X.509, a assinatura carrega um identificador de algoritmo. As assinaturas compostas do IETF ganham identificadores próprios ([IETF][composite], [busca]).
- **Versão de saída na blockchain:** o Bitcoin usa versões de saída SegWit. P2MR é a versão 2, e uma assinatura pós-quântica viria numa versão de folha ou proposta futura ([BIP-360][bip360], [lido]).
- **Dupla assinatura:** a assinatura composta só vale se as duas componentes forem válidas ([IETF][composite], [busca]).
- **Escolha por conta:** o Ethereum deixa cada conta escolher o esquema, sem troca global ([ethereum.org][eth-road], [busca]).

**O que isso significa para registros antigos** [análise]:

- Um registro só continua verificável se diz como foi feito.
- Hoje `merkle_root` e `hash_folha` não dizem qual hash nem qual regra de folha usaram [repo].
- Uma assinatura antiga com ECDSA não fica falsa quando o ECDSA cai. Ela só deixa de provar que veio da custodiante, porque um atacante poderia forjar outra igual.
- O que preserva provas antigas é algo que não dependa só daquela assinatura: carimbo de tempo externo, nova assinatura com algoritmo novo, ou publicação num registro só de acréscimo.

## 5. O que dá para demonstrar com dados sintéticos

Fatos que limitam o que um repositório público consegue mostrar [análise, salvo indicação]:

- **Chaves:** dá para gerar ML-DSA, SLH-DSA, Ed25519 e ECDSA com OpenSSL 3.5 e assinar raízes sintéticas ([OpenSSL 3.5][ossl-35], [busca]). Uma chave gerada ou guardada num repositório público ou num CI público não prova custódia: qualquer um pode ter a chave privada.
- **Verificação:** dá para mostrar um verificador que recusa uma raiz alterada, uma assinatura com algoritmo não aceito ou um registro sem versão. Isso prova a regra, não a operação.
- **TLS do banco:** dá para subir MySQL 26.7 ou mais novo com OpenSSL 3.5 e ler `Tls_key_exchange_algorithm` ([manual 26.10][my-pq], [busca]). Não confirmei se há imagem oficial dessa versão pronta para GitHub Actions [não verifiquei].
- **Blockchains:** endereços e transações podem ser de regtest ou testnet. P2MR e assinaturas pós-quânticas não estão ativas na mainnet do Bitcoin; no Ethereum, nenhuma assinatura pós-quântica está ativa ([BIP-360][bip360], [lido]; [ethereum.org][eth-road], [busca]).
- **Quebra:** não dá para demonstrar ataque quântico real. Dá para simular "este algoritmo foi declarado quebrado a partir de tal data" e ver o que o sistema faz com os registros antigos.

## O que isso abre para o Sledger

Perguntas para os tickets de grilling (#9, #11, #12, #14), sem resposta aqui:

1. A v2 deve gravar o algoritmo de hash e a versão da regra de folha em cada snapshot e folha? Como coluna, como prefixo no valor, ou não gravar?
2. A raiz publicada vai ser assinada? Se sim: só clássica, só pós-quântica (ML-DSA ou SLH-DSA), ou as duas ao mesmo tempo?
3. SHA-256 basta para a árvore, ou a v2 deve usar SHA-384 por coerência com o CNSA 2.0? Qual o custo em tamanho de prova?
4. O README deve contar a história de dezembro de 2026? Se sim, como separar fato, teoria e boato em duas linhas?
5. A versão do MySQL (#14) deve levar em conta o TLS pós-quântico? Isso puxa para 26.7 ou mais novo, ou esperar a 8.4.14?
6. Os testes (#12) devem cobrir "algoritmo declarado quebrado": recusar novas provas com ele e manter as antigas legíveis, mas marcadas?
7. O modelo deve registrar o tipo de saída on-chain dos endereços da custodiante (P2PK, P2WPKH, Taproot, P2MR) para medir exposição quântica nas reservas?
8. Onde fica a fronteira entre o que a v2 demonstra (formato, regra, verificação) e o que ela declara não provar (custódia real, segurança de chave)?

## Fontes

Lidas na íntegra:

[a-jul]: https://www.anthropic.com/research/discovering-cryptographic-weaknesses "Anthropic, Discovering cryptographic weaknesses with Claude, 28 jul. 2026"
[a-ecdsa]: https://www.anthropic.com/research/ecdsa-curve-origins "Anthropic, Claude reveals ECDSA curve origins, 16 out. 2026"
[lean]: https://github.com/anthropics/formal-math/tree/main/lattices "anthropics/formal-math, lattices/README.md, lido em 17 dez. 2026"
[joint9]: https://www.anthropic.com/news/joint-statement-post-quantum-cryptography "Joint statement on transition to post-quantum cryptography, 2 dez. 2026"
[joint2]: https://www.anthropic.com/news/joint-statement-cryptography "Joint statement from Anthropic and OpenAI on recent advances in cryptography, 5 dez. 2026"
[bip360]: https://github.com/bitcoin/bips/blob/master/bip-0360.mediawiki "BIP-360 P2MR, rascunho 0.13.0, lido em 17 dez. 2026"

- [Anthropic, 28 jul. 2026][a-jul]
- [Anthropic, 16 out. 2026][a-ecdsa]
- [anthropics/formal-math, lattices][lean]
- [Anthropic, declaração de 2 dez. 2026][joint9]
- [Anthropic e OpenAI, 5 dez. 2026][joint2]
- [BIP-360][bip360]

Vistas só por busca restrita ao domínio oficial (a página não abriu neste ambiente):

[nsa-pr]: https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/ "NSA, comunicado, 2 dez. 2026"
[nsa-csa]: https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF "NSA, PP-26-4956, 1 dez. 2026"
[oncd]: https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662453/joint-statement-from-oncd-nsa-and-cisa-on-recent-advances-in-cryptographic-and/ "ONCD, NSA e CISA, 2 dez. 2026"
[nist-stmt]: https://www.nist.gov/pqc/nist-statement-implications-recent-research-cryptographic-security "NIST, dez. 2026"
[ir8547-news]: https://csrc.nist.gov/News/2026/transition-to-pqc-standards-nist-ir-8547 "NIST IR 8547 final, 27 out. 2026"
[nist-sec]: https://csrc.nist.gov/projects/post-quantum-cryptography/post-quantum-cryptography-standardization/evaluation-criteria/security-(evaluation-criteria) "NIST, critérios de segurança"
[grover]: https://csrc.nist.gov/csrc/media/Events/2024/fifth-pqc-standardization-conference/documents/papers/on-practical-cost-of-grover.pdf "On the practical cost of Grover, 2024"
[nist-2024]: https://www.nist.gov/news-events/news/2024/08/nist-releases-first-3-finalized-post-quantum-encryption-standards "NIST, ago. 2024"
[cnsa-faq]: https://media.defense.gov/2022/Sep/07/2003071836/-1/-1/0/CSI_CNSA_2.0_FAQ_.PDF "NSA, CNSA 2.0 FAQ"
[ncsc-stmt]: https://www.ncsc.gov.uk/news/ncsc-statement-on-recent-post-quantum-cryptography-research "NCSC, 1 dez. 2026"
[ncsc-agil]: https://www.ncsc.gov.uk/blogs/cryptographic-agility-part-of-your-pqc-migration "NCSC, dez. 2026"
[ncsc-time]: https://www.ncsc.gov.uk/guidance/pqc-migration-timelines "NCSC, prazos"
[my-rel]: https://dev.mysql.com/doc/relnotes/mysql/26.7/en/news-26-7-0.html "MySQL 26.7.0, 28 jul. 2026"
[my-pq]: https://dev.mysql.com/doc/refman/26.10/en/post-quantum-crytpography-ssl.html "MySQL 26.10, 8.3.6"
[my-shell]: https://dev.mysql.com/doc/relnotes/mysql-shell/26.10/en/news-26-10-0.html "MySQL Shell 26.10.0, 20 out. 2026"
[my-jp]: https://blogs.oracle.com/mysql-jp/mysql-and-post-quantum-cryptography-what-dbas-should-do-now "Oracle, blog MySQL Japão"
[my-tde]: https://dev.mysql.com/doc/refman/8.4/en/innodb-data-encryption.html "MySQL 8.4, 17.13"
[ossl-35]: https://openssl-library.org/post/2025-03-25-openssl-3.5-beta/ "OpenSSL 3.5 beta, 25 mar. 2025"
[ossl-curves]: https://docs.openssl.org/3.5/man3/SSL_CTX_set1_curves/ "OpenSSL 3.5, SSL_CTX_set1_curves"
[eth-road]: https://ethereum.org/roadmap/future-proofing/ "ethereum.org, roadmap"
[composite]: https://datatracker.ietf.org/doc/draft-ietf-lamps-pq-composite-sigs/ "IETF, draft-ietf-lamps-pq-composite-sigs-19, 21 abr. 2026"
[cf-2029]: https://blog.cloudflare.com/post-quantum-roadmap/ "Cloudflare, alvo 2029"

- NSA: [comunicado][nsa-pr], [aviso PP-26-4956][nsa-csa], [declaração ONCD/NSA/CISA][oncd], [CNSA 2.0 FAQ][cnsa-faq]
- NIST: [declaração de dez.][nist-stmt], [IR 8547][ir8547-news], [critérios][nist-sec], [Grover][grover], [padrões de 2024][nist-2024]
- NCSC: [declaração][ncsc-stmt], [agilidade][ncsc-agil], [prazos][ncsc-time]
- MySQL e Oracle: [26.7.0][my-rel], [manual 26.10][my-pq], [Shell 26.10][my-shell], [blog JP][my-jp], [InnoDB 8.4][my-tde]
- OpenSSL: [3.5][ossl-35], [SSL_CTX_set1_curves][ossl-curves]
- Outras: [ethereum.org][eth-road], [IETF][composite], [Cloudflare 2029][cf-2029]

Secundárias, sem fonte primária lida:

[mittr]: https://www.technologyreview.com/2026/12/01/1150237/ "MIT Technology Review, 1 dez. 2026"
[cirg2]: https://aiweekly.co/alerts/anthropic-lattice-finding-not-a-practical-break-cirg-says "AI Weekly sobre o CIRG"
[fwmba]: https://fourweekmba.com/ai-anthropic-lattice-results-lower-our-long-term-confidence/ "FourWeekMBA"
[sophos]: https://www.sophos.com/en-us/blog/rsa-crypto-cracked-or-perhaps-not "Sophos"
[socradar]: https://socradar.io/blog/rsa-2048-break-rumor-ai-cryptanalysis/ "SOCRadar"
[vb]: https://venturebeat.com/security/nsa-cites-ai-discoveries-in-encryption-warning-as-a-cryptographer-says-the-threat-may-not-require-quantum-computers "VentureBeat"
[vb-crisis]: https://venturebeat.com/security/the-great-cryptography-crisis-of-2026-whats-happening-and-what-should-you-do-about-it "VentureBeat"
[itbrief]: https://itbrief.co.uk/story/cloudflare-brings-forward-post-quantum-target-to-2027 "IT Brief, 4 dez. 2026"
[entrust]: https://www.entrust.com/pt/blog/2024/12/nists-urgent-call-deprecating-traditional-crypto-by-2030 "Entrust, dez. 2024"
[btc-gh]: https://github.com/presidiobtc/bitcoin-quantum/ "presidiobtc/bitcoin-quantum"

- [MIT Technology Review][mittr], [AI Weekly/CIRG][cirg2], [FourWeekMBA][fwmba], [Sophos][sophos], [SOCRadar][socradar], [VentureBeat][vb], [VentureBeat][vb-crisis], [IT Brief][itbrief], [Entrust][entrust], [presidiobtc/bitcoin-quantum][btc-gh]

Não verifiquei, por bloqueio de rede neste ambiente: o post de blog da Anthropic de 30 nov. em si, cirg.org, o texto integral do aviso da NSA, a página do NIST, as páginas do NCSC, dev.mysql.com, blog.cloudflare.com, openai.com e eips.ethereum.org.
