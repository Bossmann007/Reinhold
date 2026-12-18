# Casos reais, lacunas do prior art e método: insumo para o brainstorming do Reinhold

Pesquisa de 18 de dezembro de 2026, para alimentar as issues #9, #10 e #11. Registra fatos e lista ideias; não decide nada. Os dados usados nos testes seriam sintéticos.

Marcação de cada afirmação:

- **[lido]**: abri a fonte primária no GitHub (código, README ou fonte da documentação) e li o trecho.
- **[busca]**: vi o trecho numa busca, mas o host da fonte primária estava bloqueado aqui (osc.ca, courtlistener, justice.gov, sec.gov, arxiv.org, eprint.iacr.org). Vale como pista forte, não como leitura.
- **[api]**: número lido na API de busca do GitHub hoje (estrelas, último push, licença).
- **[nota anterior]**: vem de outra nota em `docs/research/`.
- **[não verifiquei]**: não confirmei.
- **[ideia]**: proposta desta pesquisa, para o Enzo decidir. Não é fato.

## Resumo

- **Quase todo colapso famoso de custodiante cabe numa regra que o Reinhold já decidiu.** O "allow negative" da FTX e o saque concorrente da Flexcoin e da Poloniex são a conta nunca negativa (ADR 0011). O crédito de US$ 100 milhões numa conta fictícia da QuadrigaCX é o depósito com exatamente uma transação ligada a uma saída on-chain (ADR 0011). O sumiço de moedas da Mt. Gox sem ninguém perceber é o que a prova de reservas mede.
- **Três casos sugerem regras novas.** (1) A FTX ligou o "allow negative" numa coluna da conta: se a propriedade "nunca negativa" for uma coluna alterável, o dono do arquivo desliga a regra sem deixar rastro na cadeia. (2) Na Mt. Gox, um txid maleável fez saques parecerem falhos: liberar um saque só porque o txid não apareceu permite pagar duas vezes. (3) O bug de 2010 do Bitcoin criou 184 bilhões de BTC por estouro: `numeric` sem escala (ADR 0010) aceita qualquer tamanho, então falta um teto por ativo.
- **Nenhum projeto aberto encontrado junta as quatro peças:** ledger local de partida dobrada, testes de ataque, prova de reservas e assinatura pós-quântica. O mais perto do motor é o izi-ledger (51★), que tem cadeia de hashes e checkpoint assinado com Ed25519, sem prova de reservas. O único com ML-DSA numa cadeia de hashes é o glassbox (8★), que é log de IA, não ledger.
- **As provas de reservas abertas são ferramentas de exchange real**, com dados reais e sem ledger: OKX (79★, MIT), Binance (204★, MIT), BitMEX (35★), Gate (422★, GPL-3.0). Nenhuma assina a raiz com algoritmo pós-quântico [api].
- **Método barato para um repositório solo:** `SECURITY.md`, modelo de ameaça com STRIDE (já meio pronto no ADR 0009), OpenSSF Scorecard numa Action, testes baseados em propriedade (fast-check conta como fuzzing no Scorecard) e atestado de build com `actions/attest-build-provenance` (SLSA Build L2 em releases). Builds reprodutíveis e SLSA L3 são caros para agora.

## 1. Casos públicos de custódia e a regra que os pegaria

Cada linha vira, em tese, um teste de ataque com dados sintéticos: reproduzir o golpe e ver o Reinhold recusar ou expor.

| Caso | O que falhou | Fonte | Regra do Reinhold | Coberto? |
|---|---|---|---|---|
| **FTX, "allow_negative" (2019–2022)** | Um campo marcava as contas da Alameda para aceitar saldo negativo; outro código impedia a liquidação. Segundo o depoimento de Gary Wang, a linha de crédito chegava a US$ 65 bilhões [busca] | Depoimento no julgamento de out. 2023, só em imprensa ([Axios](https://www.axios.com/2023/10/10/ftx-sbf-gary-wang-trial), [The Register](https://www.theregister.com/2023/10/10/ftx_python_code/)) [busca] | Conta nunca negativa (ADR 0011): o motor recusa, o banco confere no COMMIT | Sim, para o saldo. **Não** para a troca da propriedade: ver regra nova A |
| **FTX, controles e mistura de fundos** | Cerca de 80 mil lançamentos sem processar; 56 entidades sem demonstrações; mistura de fundos de clientes "por desenho" [busca] | Relatórios de John J. Ray III, abr. e jun. 2023, no processo de falência (courtlistener bloqueado) [busca] | Transação inteira ou nada; soma zero por ativo; cadeia de hashes; prova por ativo, nunca somada em dólar | Sim, em parte. Mistura entre entidades fica fora: a v2 tem uma custodiante só |
| **Flexcoin e Poloniex (mar. 2014)** | Pedidos de saque simultâneos deixaram contas negativas; Flexcoin perdeu 896 BTC e fechou; Poloniex perdeu 12,3% e passou a checar saldo negativo antes de pagar [busca] | Imprensa ([PCWorld](https://www.pcworld.com/article/444202/withdrawal-vulnerabilities-enabled-bitcoin-theft-from-flexcoin-and-poloniex.html)); análise em [hackingdistributed](https://hackingdistributed.com/2014/04/06/another-one-bites-the-dust-flexcoin) [busca] | Exatamente o teste de ataque do ADR 0011: dois saques concorrentes disputando o mesmo saldo | Sim. É o caso mais didático para o README [ideia] |
| **Mt. Gox, maleabilidade (fev. 2014)** | A exchange disse que um txid alterado fazia um saque parecer falho e ser reenviado. O estudo da ETH Zurich achou só cerca de 386 BTC atribuíveis a isso, contra cerca de 850 mil sumidos [busca] | Decker e Wattenhofer, ESORICS 2014, [arXiv 1403.6676](https://arxiv.org/abs/1403.6676) (bloqueado) [busca] | Saque com uma retenção e no máximo um fechamento (ADR 0011) impede fechar duas vezes. **Não** impede liberar por engano e o cliente pedir de novo: ver regra nova B | Em parte |
| **Mt. Gox, moedas sumindo por anos** | Segundo a WizSec, a carteira foi esvaziada desde 2011 sem que o banco interno percebesse [busca] | [WizSec, abr. 2015](https://blog.wizsec.jp/2015/04/the-missing-mtgox-bitcoins.html) [busca]. O "Willy report", sobre contas-robô comprando sem fundos, é anônimo e contestado [não verifiquei] | Prova de reservas: dívidas e saldo on-chain na mesma altura de bloco (#9) | Sim, se a prova for periódica e a série for publicada [ideia] |
| **QuadrigaCX (2019)** | O fundador creditou depósitos fictícios em contas com nomes falsos (um de US$ 100 milhões e outro de US$ 50 milhões na conta "Chris Markay") e operou contra clientes. Prejuízo de pelo menos CA$ 169 milhões [busca] | Relatório da equipe da Ontario Securities Commission, jun. 2020 ([osc.ca](https://www.osc.ca/quadrigacxreport/index.html), bloqueado) [busca] | "Cada depósito creditado tem exatamente uma transação" e "a mesma saída on-chain não é creditada duas vezes" (ADR 0011). Um crédito sem saída on-chain não tem de onde vir | Sim, se todo crédito no disponível vier de um depósito ligado a uma saída on-chain. Vale escrever isso como invariante e testar [ideia] |
| **Bitfinex (ago. 2016)** | 119.756 BTC levados da carteira com multiassinatura da BitGo; todos os clientes perderam 36%, compensados com o token BFX [busca] | Imprensa e [OCCRP](https://www.occrp.org/en/blog/17670-confidential-report-flags-bitfinex-security-lapses-in-huge-2016-hack) [busca] | Gestão de chaves está fora da v2. A perda socializada é um bom exemplo de transação legítima e visível na cadeia | Fora do escopo, exceto como cenário de demonstração [ideia] |
| **Celsius (2022)** | Programas "Custody" e "Withhold" sem segregação; ativos de outras áreas cobriram buracos; a empresa não conseguia acompanhar ativos e passivos [busca] | Relatórios da examinadora Shoba Pillay, nov. 2022 e jan. 2023 (imprensa) [busca] | Contas separadas por cliente e ativo; prova por ativo | Sim, no limite da demonstração |
| **Binance, prova de reservas (nov. 2022)** | Críticos apontaram que saldos negativos ou usuários fictícios na árvore reduzem o total; a Binance acrescentou zk-SNARK em fev. 2023 para provar que ninguém tem saldo líquido negativo [busca] | Já tratado em `docs/research/proof-of-liabilities.md` ("dummy user attack") [nota anterior] | Folha só com saldo positivo; conta nunca negativa | Sim [nota anterior] |
| **Bitcoin, CVE-2010-5139** | Estouro de valor criou cerca de 184 bilhões de BTC numa transação. O Bitcoin Core hoje recusa saída negativa, acima do teto e total acima do teto (`bad-txns-vout-negative`, `bad-txns-vout-toolarge`, `bad-txns-txouttotal-toolarge`) [lido] | [`src/consensus/tx_check.cpp`](https://github.com/bitcoin/bitcoin/blob/master/src/consensus/tx_check.cpp) [lido]; o número de 184 bilhões, [não verifiquei] | ADR 0010 recusa casas a mais e valores não finitos, mas não tem teto | Não: ver regra nova C |
| **Bitcoin, CVE-2018-17144** | Entrada duplicada na mesma transação não era recusada; o Core passou a recusar (`bad-txns-inputs-duplicate`) [lido] | Mesmo arquivo [lido] | Análogo: a mesma requisição de saque enviada duas vezes (retry) | Não decidido: ver regra nova D |

### Regras novas sugeridas pelos casos [ideia]

- **A. Propriedade de conta não muda calada.** Se "nunca negativa" for uma coluna, o dono do arquivo faz um `UPDATE` e a regra some sem passar pela cadeia. Opções: a propriedade é imutável depois de criada; ou toda mudança dela é uma transação, com hash na cadeia. Teste de ataque: desligar a propriedade direto no banco e ver o verificador acusar. É o "allow_negative" da FTX visto pelo lado do código.
- **B. Saque identificado pelas saídas gastas, não pelo txid.** A liberação só acontece quando a transação de saque não pode mais confirmar (por exemplo, uma das suas entradas foi gasta por outra transação). Teste: simular um txid maleado que confirma depois de a custodiante achar que falhou. A fonte de dados on-chain é sintética, então o teste é barato.
- **C. Teto por ativo.** Recusar valor acima da oferta máxima do ativo (21 milhões para BTC; para USDC e ETH não há teto fixo, então seria um limite de sanidade declarado). Teste: o equivalente ao CVE-2010-5139 no motor.
- **D. Idempotência de requisição.** Uma chave por pedido: o mesmo pedido duas vezes devolve a transação original. pg-ledger e izi-ledger fazem isso [lido]; o pg-ledger recusa a mesma chave com lançamentos diferentes (`IdempotencyConflictError`) [lido].

## 2. Lacunas no prior art

Números de hoje pela API de busca do GitHub [api]. A API `repos/` estava fechada para repositórios fora da sessão, por isso só a busca.

| Projeto | ★, último push, licença | Ledger local | Testes de ataque | Prova de reservas | Assinatura pós-quântica | O que falta para o papel do Reinhold |
|---|---|---|---|---|---|---|
| [tigerbeetle/tigerbeetle](https://github.com/tigerbeetle/tigerbeetle) | 17.631, 18/12/2026, Apache-2.0 | servidor | simulação determinística (VOPR) por semente [lido `docs/internals/vopr.md`] | não | não | Não tem SQL, decimal, cadeia exposta ao cliente nem prova |
| [formancehq/ledger](https://github.com/formancehq/ledger) | 1.519, 18/12/2026, MIT | servidor | não verifiquei | não | não | Feito para fintech; sem prova nem assinatura |
| [blnkfinance/blnk](https://github.com/blnkfinance/blnk) | 630, 11/12/2026, Apache-2.0 | servidor | não verifiquei | não | não | Igual |
| [pgr0ss/pgledger](https://github.com/pgr0ss/pgledger) | 517, 18/12/2026, MIT | PostgreSQL | testes em Go [lido] | não | não | Sem cadeia de hashes |
| [wonderful-guy/pg-ledger](https://github.com/wonderful-guy/pg-ledger) | 2, 04/12/2026, MIT | PostgreSQL, regras no banco | não verifiquei | reconciliação com extrato externo [lido] | não | Muito novo; sem cadeia e sem prova pública |
| [ChristoPy/izi-ledger](https://github.com/ChristoPy/izi-ledger) | 51, 08/09/2026, MIT | SQLite | detecta edição pelo shell do `sqlite3` [lido] | não | Ed25519 no checkpoint [lido] | Sem prova de reservas; assinatura não pós-quântica; inteiro em unidade mínima |
| [codenotary/immudb](https://github.com/codenotary/immudb) | 9.066, 15/12/2026, BSL | servidor | não verifiquei | não | não | Licença BSL; contornos silenciosos já anotados [nota anterior] |
| [okx/proof-of-reserves](https://github.com/okx/proof-of-reserves) | 79, 08/12/2026, MIT | não | não | Merkle, zk-STARK, assinatura de endereço [lido] | não | Só verificador de exchange real |
| [binance/zkmerkle-proof-of-solvency](https://github.com/binance/zkmerkle-proof-of-solvency) | 204, 23/11/2026, MIT | não | não | zk (Groth16 sobre BN254) [lido] | não; BN254 não é pós-quântico [não verifiquei a fundo] | Pesado; sem ledger |
| [BitMEX/proof-of-reserves-liabilities](https://github.com/BitMEX/proof-of-reserves-liabilities) | 35, 08/04/2026, sem SPDX | não | não | reservas pelo próprio nó Bitcoin [lido] | não | Precisa de nó (fora da v2) |
| [summa-dev/summa-solvency](https://github.com/summa-dev/summa-solvency) | 99, 26/08/2024, Apache-2.0 | não | não | zk | não | Parado desde 2024 |
| [nobitex/sigmab](https://github.com/nobitex/sigmab) | 68, 06/09/2024, sem licença | não | não | prova privada, extensão de navegador [lido] | não | Sem licença: só ideia |
| [farooqarahim/glassbox](https://github.com/farooqarahim/glassbox) | 8, 16/12/2026, Apache-2.0 | log, não ledger | verificador que para no primeiro erro [lido] | não | **Ed25519 + ML-DSA-65 híbrido** [lido] | Domínio diferente (IA); referência de formato de assinatura híbrida |

Buscas por "proof of reserves post-quantum", "proof of reserves simulator" e "exchange insolvency simulation" voltaram vazias ou com projetos de 0★ [api].

**Lacuna:** nenhum projeto encontrado reproduz golpes reais de custódia como testes que falham no CI. Os ledgers não fazem prova; as provas não têm ledger; quase nenhum assina com algoritmo pós-quântico; nenhum é bilíngue em português **[análise]**.

## 3. Método: práticas de projetos de segurança e o custo para um repositório solo

| Prática | O que é | Fonte primária no GitHub | Custo agora |
|---|---|---|---|
| Modelo de ameaça com STRIDE | Seis perguntas (falsificação, adulteração, repúdio, vazamento, negação de serviço, elevação de privilégio) sobre cada fronteira de confiança | [OWASP Threat Modeling Cheat Sheet](https://github.com/OWASP/CheatSheetSeries/blob/master/cheatsheets/Threat_Modeling_Cheat_Sheet.md) [lido]; ferramenta [OWASP/threat-dragon](https://github.com/OWASP/threat-dragon) (1.730★, Apache-2.0) [api] | Baixo. O ADR 0009 já tem a tabela de ameaças; faltaria a passada por STRIDE e o diagrama de fluxo [ideia] |
| `SECURITY.md` | Como reportar falha e em quanto tempo | Check `Security-Policy` do [Scorecard](https://github.com/ossf/scorecard/blob/main/docs/checks.md): pontua link ou e-mail, texto livre e prazos (ex.: 90 dias) [lido] | Muito baixo. Pode usar o reporte privado do GitHub [não verifiquei se está ligado] |
| OpenSSF Scorecard | Nota automática de 0 a 10 por check: proteção de branch, dependências fixadas, permissões de token, SAST, releases assinadas | [ossf/scorecard](https://github.com/ossf/scorecard) (5.941★, Apache-2.0) [api]; [checks.md](https://github.com/ossf/scorecard/blob/main/docs/checks.md) [lido] | Baixo: uma Action. O selo no README é visível para recrutador [ideia] |
| OpenSSF Best Practices | Lista de critérios com selo (passing, silver, gold) | [criteria.md](https://github.com/coreinfrastructure/best-practices-badge/blob/main/docs/criteria.md) [lido o arquivo, não os critérios um a um] | Médio: preencher formulário fora do GitHub |
| Testes baseados em propriedade | Gerar milhares de transações aleatórias e conferir invariantes (soma zero, nunca negativa, cadeia bate) | [fast-check](https://github.com/dubzzz/fast-check) (5.448★, MIT) e [Hypothesis](https://github.com/HypothesisWorks/hypothesis) (9.423★) [api]. O Scorecard conta fast-check como fuzzing [lido] | Baixo a médio. Casa com a pergunta 2 da #10 (dados por semente) |
| Simulação determinística | Tudo depende de uma semente; um erro se reproduz com a mesma semente | [TigerBeetle VOPR](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/internals/vopr.md) [lido] | Médio. Versão mínima: semente fixa nos dados sintéticos e impressa quando falha [ideia] |
| Fuzzing contínuo | Entrada aleatória contra o parser | [google/oss-fuzz](https://github.com/google/oss-fuzz) (13.036★) [api] | Alto para agora: exige aceitação no programa |
| Atestado de build (SLSA) | Build L1: proveniência existe. L2: proveniência assinada por plataforma hospedada. L3: plataforma endurecida | [SLSA build track](https://github.com/slsa-framework/slsa/blob/main/spec/build-track-basics.md) [lido]; [actions/attest-build-provenance](https://github.com/actions/attest-build-provenance) gera proveniência SLSA assinada com Sigstore, grátis em repositório público [lido] | Baixo quando houver release. L3 não se aplica agora |
| Assinatura de release | Assinar o artefato e publicar o bundle | [cosign sign-blob](https://github.com/sigstore/cosign/blob/main/doc/cosign_sign-blob.md) [lido]. O Scorecard dá 8 com `.sig`/`.sigstore.json` e 10 com `.intoto.jsonl` [lido] | Baixo. Nota: Sigstore usa curvas elípticas, não pós-quântico [não verifiquei o estado em dez./2026] |
| Builds reprodutíveis | Qualquer um recompila e obtém os mesmos bytes | Site [reproducible-builds](https://github.com/reproducible-builds/reproducible-website) (não consegui baixar a definição) [não verifiquei] | Alto com WASM e npm; deixar declarado como não feito [ideia] |
| Testes de ataque no CI | Cada regra tem um teste que tenta quebrá-la e precisa ver a recusa | Já é a direção do ADR 0009; `docs/research/sql-testing.md` mostra a armadilha do teste que passa sem erro esperado [nota anterior] | Já decidido; falta a lista (#10) |

## 4. Ideias para a v2 [ideia]

Todas dentro do escopo: sem autocustódia, nó próprio, rastreio, meme coin, etiquetas, DuckDB, MySQL, produto pago ou token.

1. **"Museu dos colapsos" como suíte de testes.** Uma pasta por caso (FTX, Flexcoin, Quadriga, Mt. Gox, Bitcoin 2010), cada uma com um README de três linhas (o que aconteceu, fonte, regra) e um teste que reproduz o golpe com dados sintéticos e falha se o Reinhold aceitar. O README principal mostra a tabela com o status do CI. É a resposta direta à pergunta 1 da #10 e um ângulo forte para a #11.
2. **Demonstração "ataque o seu próprio banco".** Um comando que roda o golpe na máquina da pessoa: tenta o `allow_negative`, o saque duplo e a edição direta no arquivo, e mostra a recusa ou o verificador acusando. Serve de GIF no README.
3. **Verificador do cliente no navegador**, sem servidor: o cliente cola a folha, o caminho e a raiz assinada, e o navegador confere a inclusão e a assinatura ML-DSA. Liga com a pergunta 1 da #9.
4. **Assinatura híbrida da raiz e da ponta** (Ed25519 + ML-DSA), com o identificador do algoritmo gravado, no formato do glassbox. Mostra agilidade criptográfica sem apostar só num algoritmo.
5. **Série de provas publicada** num arquivo só de acréscimo no próprio repositório (ou em GitHub Releases com atestado), para que uma prova mostrada diferente a dois clientes seja detectável. Responde ao "bulletin board" do DAPOL+ [nota anterior] dentro do escopo.
6. **Cenário "custodiante desonesta"** com uma semente: a demonstração esconde um desfalque e o visitante tenta achar com o verificador. Vira desafio de CTF para a rede de cripto.
7. **Testes por propriedade com semente impressa**, ao estilo do VOPR: o CI roda N sementes; quando falha, mostra a semente para reproduzir local.
8. **`THREAT_MODEL.md` com STRIDE** em uma página, ligando cada ameaça à regra, ao teste e ao que fica fora (ADR 0009). Recrutador de cibersegurança reconhece o formato.
9. **Selos de higiene:** Scorecard, `SECURITY.md`, dependências fixadas por hash e atestado SLSA na primeira release.
10. **Seção "o que o Reinhold não prova"** no README, com os limites da prova (controle não é propriedade, ativos emprestados, mesmo instante) e os casos reais que esses limites não pegariam (Bitfinex, chave comprometida).
11. **Glossário bilíngue de colapsos**: cada caso explicado em português e inglês em linguagem de recrutador, ligado ao teste.

## 5. O que não verifiquei

- Nenhuma fonte primária dos casos abriu aqui: osc.ca, courtlistener, justice.gov, sec.gov, arxiv.org e eprint.iacr.org deram 403 no proxy. Tudo da seção 1, exceto o Bitcoin Core, é [busca] ou [não verifiquei]. Antes de citar no README, abrir o relatório da OSC, os relatórios de John J. Ray III, a transcrição do julgamento da FTX e o artigo de Decker e Wattenhofer.
- Os números (US$ 65 bilhões, 896 BTC, 12,3%, 386 BTC, 36%, 184 bilhões) vêm de imprensa e variam entre fontes.
- O "Willy report" é anônimo e contestado.
- A licença do glassbox e do izi-ledger foi lida na API, não no arquivo LICENSE. A do BitMEX não tem SPDX reconhecido.
- Não abri a definição de reproducible-builds, a página do GitHub sobre `SECURITY.md`, nem a documentação de testes stateful do Hypothesis (os caminhos tentados deram 404).
- Se o Sigstore ou o GitHub já assinam com algoritmo pós-quântico em dezembro de 2026.
- Testes e CI de formancehq, blnk e pg-ledger.
- Desempenho e custo real de ML-DSA no navegador.
