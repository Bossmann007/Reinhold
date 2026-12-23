# Licenças, dados pessoais, regulação cripto, marca e autoria

Pesquisa feita em 18 de dezembro de 2026. Registra fatos com fonte; a decisão fica para as issues. Não é aconselhamento jurídico.

Marcação de cada afirmação:

- **[lido]**: abri o texto e li o trecho. Licenças: arquivo LICENSE do repositório em `raw.githubusercontent.com`, ramo padrão (`HEAD`), em 18/12/2026. Leis e resoluções: espelho no GitHub [Kyll-afk/leis-digitais-br](https://github.com/Kyll-afk/leis-digitais-br), commit `d488f8e` (30/11/2026), que converte textos de `normas.leg.br` e do DOU baixados em outubro de 2026. É conversão automática de terceiro, não o Diário Oficial.
- **[busca]**: vi o trecho só no resultado de uma busca; a página foi bloqueada pela rede deste ambiente (planalto.gov.br, gov.br, bcb.gov.br, site da universidade).
- **[não verifiquei]**: não confirmei em fonte primária.

## Resumo

- **Licenças do prior-art:** quase tudo é MIT. TigerBeetle e Blnk são Apache-2.0, sem arquivo NOTICE na raiz [lido]. O repositório da BitMEX é MPL-2.0 [lido]. rotki é AGPL-3.0 [lido]. Dois achados: `ledger/ledger` é BSD de 3 cláusulas, e o Beancount original (`beancount/beancount`) é GPLv2; o MIT do prior-art é do `bex-co/beancount-io`, outro projeto [lido].
- **MPL-2.0 é copyleft por arquivo:** quem distribui um arquivo MPL, modificado ou não, mantém aquele arquivo sob MPL e com fonte disponível. O resto do programa pode ter outra licença ("Larger Work", seção 3.3) [lido].
- **LGPD:** não se aplica a dado anonimizado (art. 12) nem a tratamento por pessoa natural "para fins exclusivamente particulares e não econômicos" (art. 4º, I) [lido]. Dado pseudonimizado, que volta a ser ligado à pessoa com uma tabela guardada à parte, é definido no art. 13, § 4º, e não está entre as exceções [lido].
- **Uma custodiante real é controladora:** precisa de base legal (art. 7º), registro das operações (art. 37), encarregado (art. 41), segurança desde a concepção (art. 46, § 2º) e aviso de incidente (art. 48). O titular pode pedir eliminação (art. 18), com exceção para obrigação legal (art. 16, I) [lido].
- **Regulação cripto:** só pessoa jurídica autorizada pode prestar serviço de ativos virtuais, e custódia é um desses serviços (Lei 14.478/2022, arts. 2º e 5º, IV) [lido]. O Banco Central é o regulador (Decreto 11.563/2023) [lido]. A Resolução BCB 520/2025 define "prova de reservas" (art. 2º, XIII), exige política de segregação com métodos de prova de reservas (art. 30) e entra em vigor em 2/2/2026 (art. 92) [lido].
- **Nome:** a expressão "Sociedade Prestadora de Serviços de Ativos Virtuais" é privativa dessas sociedades (Res. BCB 520, art. 15, § 1º) [lido].
- **Marca:** a propriedade vem do registro no INPI (Lei 9.279, art. 129). Não é registrável nome de família de terceiro sem consentimento (art. 124, XV), nem imitação de marca alheia no mesmo ramo (art. 124, XIX) [lido]. A base do INPI não abriu daqui [não verifiquei].
- **Autoria:** ideias, métodos, sistemas e "regras para realizar atos mentais, jogos ou negócios" não são protegidos por direito autoral (Lei 9.610, art. 8º, I e II) [lido]. Software de bolsista ou estagiário segue a regra do empregador (Lei 9.609, art. 4º, § 3º) [lido]. A resolução da universidade sobre inovação é uma política de inovação; não consegui abrir o texto [busca].

## 1. Licenças de terceiros

| Área | Repositório | Licença (arquivo lido) | O que a licença pede ao reaproveitar código |
|---|---|---|---|
| Motor | tigerbeetle/tigerbeetle | Apache-2.0 (`LICENSE`); sem `NOTICE` na raiz | ver abaixo |
| Motor | formancehq/ledger | MIT (`LICENSE`), "Copyright (c) 2021-present Formance Solutions" | manter aviso de copyright e de permissão |
| Motor | blnkfinance/blnk | Apache-2.0 (`LICENSE.md`); sem `NOTICE` na raiz | ver abaixo |
| Motor | pgr0ss/pgledger | MIT (`LICENSE`) | manter aviso |
| Motor | ChristoPy/izi-ledger | MIT (`LICENSE`), "izi-ledger contributors" | manter aviso |
| Motor | ledger/ledger | BSD de 3 cláusulas (`LICENSE.md`) | manter aviso no fonte e na documentação do binário; não usar o nome "New Artisans LLC" para endossar |
| Motor | bex-co/beancount-io | MIT (`LICENSE`) | manter aviso |
| Motor | beancount/beancount (o original) | GPLv2 (`COPYING`) | copyleft; fora do núcleo pela ADR 0007 |
| Prova de reservas | okx/proof-of-reserves | MIT (`LICENSE`) | manter aviso |
| Prova de reservas | olalonde/proof-of-liabilities | MIT (`LICENSE`) | manter aviso |
| Prova de reservas | cakedefi/merkle-proof-tool | MIT (`LICENSE`) | manter aviso |
| Prova de reservas | BitMEX/proof-of-reserves-liabilities | MPL-2.0 (`LICENSE.txt`) | copyleft por arquivo; ver abaixo |
| Pós-quântico | open-quantum-safe/liboqs | MIT (`LICENSE.txt`), com partes de terceiros sob outras licenças, cada uma na sua subpasta | manter aviso; conferir a licença de cada subpasta usada |
| Pós-quântico | open-quantum-safe/liboqs-python | MIT (`LICENSE.txt`) | manter aviso |
| Pós-quântico | open-quantum-safe/liboqs-rust | MIT e Apache-2.0, segundo o README; na raiz achei só `LICENSE-MIT` | manter aviso |
| Pós-quântico | paulmillr/noble-post-quantum (`@noble/post-quantum`) | MIT (`LICENSE`) | manter aviso |
| Cenário pessoal | rotki/rotki | AGPL-3.0 (`LICENSE.md`) | copyleft forte; fora do núcleo pela ADR 0007 |

Todas as linhas: [lido], em 18/12/2026. A API do GitHub recusou estes repositórios nesta sessão; li os arquivos por `raw.githubusercontent.com`.

**MIT.** Pede que "the above copyright notice and this permission notice" acompanhem todas as cópias ou partes substanciais [lido].

**Apache-2.0, seção 4** (texto do `LICENSE` do TigerBeetle) [lido]:

- (a) entregar cópia da licença;
- (b) marcar com aviso visível os arquivos modificados;
- (c) manter, no fonte, os avisos de copyright, patente, marca e atribuição;
- (d) se a obra tiver um arquivo `NOTICE`, repassar o conteúdo dele num `NOTICE`, no fonte ou na documentação.
- Quem modifica pode pôr o próprio copyright nas mudanças e licenciá-las de outro jeito, desde que cumpra o resto.

**MPL-2.0** (texto oficial no espelho do SPDX, `spdx/license-list-data/text/MPL-2.0.txt`) [lido]:

- "Modifications" é definido por arquivo (1.10): um arquivo do fonte alterado continua coberto.
- 3.1: distribuir o fonte de software coberto, com as modificações, só sob a MPL, e avisar onde obter a licença.
- 3.2: distribuir binário obriga a oferecer o fonte da parte coberta.
- 3.3: um "Larger Work" (o coberto junto com arquivos separados que não são cobertos) pode sair sob termos do autor, se a parte coberta continuar cumprindo a MPL.
- 1.12: GPL 2.0, LGPL 2.1 e AGPL 3.0 são "Secondary Licenses", compatíveis com a MPL salvo aviso de incompatibilidade.
- O `LICENSE.txt` da BitMEX é só o aviso do Anexo A da MPL, com "Copyright (c) 2021 BitMEX" [lido].

## 2. LGPD (Lei 13.709/2018)

Texto compilado do espelho [lido].

- **Quem está sujeito:** qualquer tratamento por pessoa natural ou jurídica, se feito no Brasil, voltado a pessoas no Brasil ou com dados coletados no Brasil (art. 3º).
- **Exceção pessoal:** a lei não se aplica ao tratamento "realizado por pessoa natural para fins exclusivamente particulares e não econômicos" (art. 4º, I). Fins acadêmicos também ficam fora, mas os arts. 7º e 11 continuam valendo (art. 4º, II, b).
- **Definições:** dado pessoal é informação de pessoa natural identificada ou identificável (art. 5º, I). Dado anonimizado é o de titular que não pode ser identificado com meios técnicos razoáveis (art. 5º, III). Tratamento inclui armazenar, processar, transmitir e eliminar (art. 5º, X). Controlador decide sobre o tratamento; operador trata em nome dele (art. 5º, VI e VII).
- **Anonimizado:** não é dado pessoal, salvo se a anonimização puder ser revertida com esforço razoável, medido por custo e tempo (art. 12 e § 1º).
- **Pseudonimizado:** perde a ligação com a pessoa "senão pelo uso de informação adicional mantida separadamente pelo controlador" (art. 13, § 4º). A lei não lista esse dado entre os que deixam de ser pessoais.
- **Se o dado é sintético:** se nenhum dado se refere a pessoa natural, a definição do art. 5º, I, não é atendida. É leitura do texto, não parecer.
- **Obrigações de quem trata dados reais** (a custodiante, e não quem escreve o código):
  - base legal, como obrigação legal ou regulatória e execução de contrato (art. 7º, II e V);
  - registro das operações de tratamento (art. 37);
  - encarregado indicado (art. 41);
  - medidas de segurança "desde a fase de concepção do produto ou do serviço" (art. 46 e § 2º);
  - aviso de incidente à ANPD e ao titular (art. 48);
  - direitos do titular, entre eles acesso, correção e eliminação (art. 18). A eliminação não alcança dado guardado por obrigação legal ou regulatória (art. 16, I).
- **Ledger imutável e direito de correção:** o art. 18, III e VI, pede correção e eliminação. A lei não fala de registro imutável. Não achei texto que resolva esse conflito [não verifiquei].
- **DCO e dado pessoal:** o item (d) do DCO 1.1 diz que o registro da contribuição, "including all personal information I submit with it, including my sign-off", fica guardado para sempre e pode ser redistribuído [lido, ver seção 6].

## 3. Regulação cripto no Brasil

Lei 14.478/2022, versão original no espelho [lido]:

- Prestadora de serviços de ativos virtuais é a pessoa jurídica que executa, "em nome de terceiros", pelo menos um serviço. Um deles é "custódia ou administração de ativos virtuais ou de instrumentos que possibilitem controle sobre ativos virtuais" (art. 5º, IV).
- Só funciona no País com autorização prévia (art. 2º).
- As diretrizes incluem transparência, segurança da informação e proteção de dados, defesa do consumidor e prevenção à lavagem de dinheiro (art. 4º).
- O Código de Defesa do Consumidor vale para o mercado (art. 13). O Código Penal ganhou o art. 171-A, sobre fraude com ativos virtuais (art. 10).
- O Decreto 11.563/2023 dá ao Banco Central a regulação e a supervisão (art. 2º) [lido].

Resolução BCB 520, de 10/11/2025, publicação original no DOU (fonte `in.gov.br`) [lido]:

- "Prova de reservas: mecanismo utilizado para demonstrar que a prestadora de serviços de ativos virtuais possui os ativos virtuais que declara ter em nome de seus clientes e usuários" (art. 2º, XIII).
- A política de segregação precisa incluir carteiras separadas, "os métodos utilizados para a realização de provas de reserva" e auditoria independente bienal, com o relatório publicado no site (art. 30, I a III e § 1º).
- A prestadora pode manter ativos próprios nas carteiras dos clientes, limitados a 5% do total dos clientes, só para liquidez imediata (art. 30, §§ 2º e 3º).
- O custodiante segrega os ativos dos clientes dos próprios (art. 78) e responde por perdas por ação ou omissão (art. 81). Também faz testes de estresse (art. 82).
- Quem já operava envia ao BC, até a fase 1 da autorização, "mensalmente, demonstrações verificáveis, na forma de provas de reservas", por ativo (art. 88, III, d). Na mesma fase, envia diariamente o total custodiado e o total agregado por cliente (art. 88, III, c).
- O nome "Sociedade Prestadora de Serviços de Ativos Virtuais" é privativo (art. 15, § 1º). Também é vedado nome empresarial que sugira atividade não autorizada (art. 15, § 2º, II).
- Vigência: 2 de fevereiro de 2026 (art. 92). A Resolução BCB 519 (autorização) tem a mesma data (art. 28) [lido].
- Um voto do BC de 2026 propõe mudar o art. 88, III, da Resolução 520 [busca]. Não sei se a mudança foi aprovada [não verifiquei].
- A Resolução BCB 521/2025 (câmbio) não está no espelho [não verifiquei].

[Resolução BCB 629](https://www.bcb.gov.br/estabilidadefinanceira/exibenormativo?numero=629&tipo=Resolu%C3%A7%C3%A3o+BCB), de 15/12/2026, lida em 22/12/2026 para o [ADR 0031](../adr/0031-divisao-do-saldo-e-saidas.md). Vale a partir de 1º/1/2027:

- A prova de reservas vai ao Banco Central todo mês até julho de 2027 e todo dia a partir de 1º de agosto (arts. 11 e 12).
- A posição do cliente vai separada quando o estoque ou o fluxo do dia chega a US$ 10 mil (art. 5º).
- Os dados e cálculos ficam guardados por 5 anos (art. 19).
- A forma, o canal e as tabelas de códigos ainda serão definidos (art. 20).

O que a Lei 14.478 e a Resolução 520 dizem sobre uma demonstração com dados sintéticos: nenhum dos artigos lidos delas trata de software, demonstração ou simulação. A definição do art. 5º da lei fala de pessoa jurídica que executa o serviço em nome de terceiros.

## 4. Marca (Lei 9.279/1996 e INPI)

Texto compilado do espelho [lido]:

- A propriedade da marca se adquire pelo registro validamente expedido, com uso exclusivo no território nacional (art. 129).
- Não são registráveis como marca o "nome civil ou sua assinatura, nome de família ou patronímico e imagem de terceiros, salvo com consentimento do titular, herdeiros ou sucessores" (art. 124, XV).
- Também não é registrável a reprodução ou imitação de marca alheia registrada para produto ou serviço "idêntico, semelhante ou afim", que possa causar confusão (art. 124, XIX).
- Publicado o pedido, há 60 dias para oposição (art. 158).

Do INPI, só pela busca:

- O guia do INPI recomenda pesquisar na base (`busca.inpi.gov.br`), com a pesquisa "Radical", e trata a classe de Nice como dado prioritário [busca].
- O INPI vende um certificado de busca por classe, com marcas idênticas ou semelhantes publicadas ou registradas até a data do pedido [busca].
- Classes 9 e 42: não li o texto da Classificação de Nice nem o enquadramento de software no INPI [não verifiquei].
- Nenhuma busca por "Reinhold" foi feita na base do INPI, porque o host está bloqueado aqui [não verifiquei].

## 5. Autoria de software feito por estudante

Lei 9.609/1998 (software), publicação original no espelho [lido]:

- Software tem a proteção das obras literárias (art. 2º). Os direitos morais ficam restritos a reivindicar a autoria e a se opor a alterações que deformem o programa e prejudiquem a honra (art. 2º, § 1º).
- A proteção dura 50 anos e "independe de registro" (art. 2º, §§ 2º e 3º). O registro é opcional (art. 3º).
- Salvo contrato em contrário, os direitos pertencem ao empregador ou contratante quando o software é feito em vínculo destinado a isso (art. 4º). Pertencem ao empregado quando o software não tem relação com o vínculo nem usa recursos do empregador (art. 4º, § 2º).
- "O tratamento previsto neste artigo será aplicado nos casos em que o programa de computador for desenvolvido por bolsistas, estagiários e assemelhados" (art. 4º, § 3º).
- A lei não fala de aluno sem bolsa nem estágio. Não achei texto que trate desse caso [não verifiquei].

Lei 9.610/1998 (direitos autorais), texto compilado no espelho [lido]:

- Programas de computador são obra protegida, com lei específica (art. 7º, XII e § 1º).
- Não são protegidos "as idéias, procedimentos normativos, sistemas, métodos, projetos ou conceitos matemáticos como tais" nem "os esquemas, planos ou regras para realizar atos mentais, jogos ou negócios" (art. 8º, I e II). Também não é protegido o aproveitamento industrial ou comercial das ideias de uma obra (art. 8º, VII).
- Autor é a pessoa física criadora (art. 11). A proteção independe de registro (art. 18). Os direitos morais e patrimoniais pertencem ao autor (art. 22).

Universidade:

- A Resolução 351/2022 do CONSUN aprova a Política de Inovação Tecnológica e trata de gestão de propriedade intelectual e transferência de tecnologia [busca].
- O PDF fica em site da universidade, bloqueado aqui. Não sei se a resolução trata de trabalho de disciplina ou de aluno sem vínculo [não verifiquei].

## 6. DCO e CLA

Texto do Developer's Certificate of Origin 1.1, na cópia do kernel Linux (`torvalds/linux`, `Documentation/process/submitting-patches.rst`) [lido]:

- (a) a contribuição foi criada por quem a envia, com direito de submetê-la sob a licença do arquivo; ou
- (b) baseia-se em trabalho anterior sob licença aberta adequada, com direito de submetê-lo sob a mesma licença; ou
- (c) foi recebida de outra pessoa que certificou (a), (b) ou (c), sem alteração;
- (d) o projeto e a contribuição são públicos, e o registro, inclusive o sign-off, fica guardado para sempre.
- O sinal é a linha `Signed-off-by`, com "a known identity (sorry, no anonymous contributions.)". O comando `git commit -s` acrescenta a linha.
- O site `developercertificate.org` não foi aberto daqui [não verifiquei].

CLA:

- O DCO só certifica origem e direito de enviar; ele não transfere nem licencia direitos além da licença do arquivo (leitura do texto acima).
- A ADR 0007 já registra a consequência: com DCO, o código de terceiros não pode ser relicenciado pelo autor do projeto, e vender licença de exceção exigiria CLA dali em diante.
- Não li nenhum modelo de CLA (Apache ICLA, por exemplo) [não verifiquei].

## 7. O que não verifiquei

- Textos oficiais em `planalto.gov.br`, `bcb.gov.br`, `gov.br` e no DOU. Usei um espelho de terceiro no GitHub; alterações depois de outubro de 2026 podem faltar.
- A Lei 9.609 e a Lei 14.478 estão no espelho em "publicação original", não em texto compilado.
- Resolução BCB 521/2025 e o voto de 2026 que altera o art. 88 da Resolução 520.
- Regulamentos da ANPD sobre anonimização, encarregado e incidentes.
- resolução de inovação da universidade e qualquer regra da universidade sobre trabalhos de disciplina.
- Busca de "Reinhold" no INPI, classes 9 e 42, e em bases de outros países.
- Arquivo `LICENSE-APACHE` do liboqs-rust e as licenças das subpastas do liboqs.
- Licença de cada dependência transitiva das bibliotecas listadas.
- Nenhuma afirmação aqui foi revisada por advogado.

## Perguntas que isso abre

- O cliente da demonstração é só um identificador opaco (ADR 0011). Isso basta para dizer que não há dado pessoal, ou é pseudonimização quando uma custodiante real usar o Reinhold?
- Como o ledger imutável convive com o pedido de correção e eliminação do art. 18, quando uma custodiante real usar o Reinhold?
- O README precisa dizer que a custodiante é fictícia e que o Reinhold não é prestadora autorizada nem substitui a prova de reservas exigida pelo BC?
- Algum código MPL-2.0 da BitMEX entra, ou só a ideia? Se entrar, fica em arquivo separado?
- O que a resolução de inovação da universidade diz sobre trabalho de disciplina, e isso muda algo para um repositório reescrito do zero?
- Quando fazer a busca no INPI, e em quais classes?
