# As ferramentas do Ian Coleman entram na base, refeitas com bibliotecas atuais

**Status: proposto em 22/12/2026 e aprovado pelo Enzo em 23/12/2026.** Ele decidiu que as ferramentas entram e valem para a base inteira. O código das chaves é a fatia 2 e só começa com a linha `Approved:` dela no [`SPEC.md`](../../SPEC.md). É o ADR que o [ADR 0023](0023-codigo-de-terceiros.md) pedia.

## Decisão

**As funções entram; o código original não é copiado.** O Reinhold refaz cada função com bibliotecas atuais e prova, por teste, que o resultado é igual ao da ferramenta original. O crédito ao Ian Coleman aparece na página, no `NOTICE` e no README, sem sugerir que ele apoia o projeto.

**Por que não copiar:**
- **Licença.** A página `bip39` é MIT, mas o pacote de bibliotecas dela inclui `nebulas` 0.5.6, que é LGPL-3.0. O ADR 0023 não aceita LGPL. Outras partes vêm de endereços do GitHub, sem licença conferida.
- **Idade e tamanho.** A última versão é a 0.5.6, de 1/8/2023. O arquivo tem 4,6 MB e atende dezenas de moedas que não usamos.
- **Revisão.** Ninguém aqui conseguiria revisar 3,5 MB de código compactado que toca na frase-semente.

**O que entra no lugar:** `@scure/bip39`, `@scure/bip32` e `@scure/btc-signer`, todas MIT. As três declaram auditoria da Cure53 em versões antigas (2022 e 2023) e uma feita pelos próprios autores na 2.2.0, de 2026. A versão testada é a 2.5.0, posterior a todas: "auditada" vale para o histórico, não para esta versão.

## Teste de igualdade

Teste descartável, em 22/12/2026, com o código original e as bibliotecas novas recebendo os mesmos dados sorteados:

| O que foi comparado | Casos | Diferenças |
|---|---|---|
| Frase, semente, chave mestra, chave privada e endereços `1…`, `3…` e `bc1q…` | 58 frases, em inglês e português, de 12 a 24 palavras | 0 |
| Frase derivada (BIP85) | 48 das 58 | 0 |
| Vetor público do BIP39 (zeros, senha `TREZOR`) | 1 | 0 |
| Juntar partes (SLIP39), biblioteca `slip39` 0.1.9 contra os vetores que acompanham o pacote | 45 | 0 |

- As 10 primeiras frases ficaram sem o BIP85 por erro do próprio teste, corrigido depois.
- 50 frases usaram a senha extra vazia, 4 uma senha simples e 4 uma senha com acento.
- **Dividir em partes não foi testado:** os vetores só cobrem juntar. Uma divisão com sorteio fraco passaria nos 45.
- O original usa a `slip39` 0.1.7. As duas versões não foram comparadas entre si.

Na fatia, valores gerados pelo original com frases de teste entram como arquivo de dados, com a origem (ADR 0023, regra 3), e o CI compara a cada mudança.

## O que entra

| Ferramenta original | No Reinhold | Fatia |
|---|---|---|
| **bip39:** criar frase, com sorteio do navegador ou dados | Criar carteira, com a frase em inglês | 2 |
| **bip39:** conferir frase e senha extra | Conferir o backup, em inglês ou português | 2 |
| **bip39:** endereços e chave pública estendida (BIPs 44, 49 e 84) | Ver endereços e levar a chave pública ao registro. Entra também o BIP86, que o original não tem | 2 |
| **bip39:** frase derivada (BIP85) | Uma frase para cada uso | 2 |
| **slip39:** dividir e juntar | Criar carteira **nova** com o backup em partes, como 2 de 3 | 2, se passar nas condições abaixo |
| **keycompression** e **entropy_bias_calculator** | Modo avançado | 2 |
| **bip39:** Ethereum e Tron | Junto com essas redes no registro | 5 |
| **eip2333-tool:** chaves de validador do Ethereum | A avaliar com o Ethereum | 5 |

**Por que a frase é criada em inglês:** o próprio BIP39 desaconselha as outras línguas, porque muitas carteiras só aceitam inglês. Português serve para conferir um backup que já existe.

### Backup em partes: só para carteira nova

O SLIP39 não divide uma frase BIP39. Ele divide outro segredo, e juntar as partes não devolve a frase. Conferido em 22/12/2026 com o vetor público de zeros:

| O que foi dividido | Palavras por parte | Endereço depois de juntar |
|---|---|---|
| Nada, a frase BIP39 original | | `bc1qcr8te4…` |
| Os 16 bytes que geram a frase | 20 | `bc1qsqs4ja…`: **outra carteira, vazia** |
| A semente de 64 bytes | 59 | `bc1qcr8te4…` |

Por isso, a página não oferece dividir uma frase que já existe. Ela cria uma carteira nova, em que as partes são o backup, e diz que só volta em carteira que aceita SLIP39. Condições para entrar na fatia 2:
- sorteio só com `crypto.getRandomValues`, que falha se faltar. Teste não prova que um sorteio é bom: o revisor confere no código;
- antes de mostrar o primeiro endereço, a pessoa digita **cada** parte ao menos uma vez, e a página confere que deu a mesma carteira. Em 2 de 3, juntar duas não confere a terceira;
- aviso de que perder partes demais (em 2 de 3, duas) perde a carteira, e de que partes guardadas juntas não protegem;
- aviso de que senha errada no SLIP39 não dá erro: abre outra carteira.

Quem revisa a divisão decide se as condições passaram. Sem o parecer por escrito, ela fica fora da primeira release, e o Enzo é avisado.

### Fora por enquanto

O Enzo pode mudar:
- **shamir39:** divide a frase BIP39 e devolve a mesma, o que o SLIP39 não faz. Mas a própria especificação diz que é rascunho, e quase nenhuma carteira o lê;
- **shamir:** divide texto comum, sem padrão de carteira;
- **cartões de divisão do bip39:** cada cartão mostra parte da frase, e a página original avisa do risco;
- **multisig:** parado desde 2017. Carteira de várias assinaturas merece desenho próprio;
- **BIP38, QR e as outras moedas:** aumentam o que precisa ser revisado sem servir à base.

## Onde elas aparecem na base

1. **Criar:** a página de chaves gera a frase e mostra os endereços.
2. **Conferir:** a pessoa digita o backup e vê se os endereços são os mesmos.
3. **Registrar:** ela copia só a chave pública estendida, e o registro passa a acompanhar a carteira.
4. **Declarar:** o registro soma o mês e monta a DeCripto.

O passo 3 é manual de propósito: a página de chaves não fala com o registro (ADR 0032). Quem recebe a chave pública estendida vê todos os endereços da carteira. Sozinha, ela não move nada. **Junto com a chave privada de um único endereço, ela permite mover a conta inteira** (BIP32; conferido com o vetor público). A tela diz isso e avisa para nunca exportar a chave de um endereço de carteira cuja chave pública foi copiada.

## Segurança da página de chaves

- **Um arquivo HTML só,** que abre com dois cliques e sem internet, como o original. O navegador bloqueia módulos em `file://` (ADR 0018), por isso esta página tem uma etapa que junta tudo num arquivo.
- **Política de conteúdo:** bloqueia script, imagem e envio para fora, inclusive formulário (`form-action 'none'`, que o `default-src` não cobre), e um teste confere. Ela **não** bloqueia navegar para outro endereço, WebRTC nem consulta de DNS. O código não usa nenhum dos três, e o teste cobre `location`, `window.open`, link e WebRTC. Desconectar o computador impede o envio enquanto durar, mas não protege contra frase que o ladrão já conhece. Por isso, a tela pede para fechar o navegador inteiro antes de religar a internet e não reabrir a página conectado.
- **A página não grava nada de propósito:** sem `localStorage`, cookie ou log. Fechar não garante apagar: memória, arquivo de troca, restauração de sessão, corretor ortográfico e área de transferência podem guardar cópia. Os campos desligam o corretor e o preenchimento automático, e não há botão de copiar a frase.
- **Sorteio só do navegador** (`crypto.getRandomValues`) ou de dados físicos. Sem ele, a página recusa criar. Com dado de 6 faces, o mínimo é 50 lançamentos para 12 palavras e 100 para 24; com menos, recusa. A regra que transforma os lançamentos em frase é definida e publicada antes da fatia 2, para outra ferramenta chegar à mesma frase.
- **Avisos antes de toda tela que recebe ou mostra segredo,** não só ao criar: baixar, desligar a internet, abrir, anotar no papel, nunca fotografar. Para valor alto, a recomendação é carteira física.
- **Arquivo trocado é a maior ameaça.** Uma cópia falsa rouba mesmo sem internet no momento, porque pode gerar frases que o ladrão já conhece. Essa discussão existe no projeto original ([issue 560](https://github.com/iancoleman/bip39/issues/560)). A resposta é o atestado de build e o SHA-256 da release (ADR 0015).
  - A conferência é ensinada fora da página, no README e na release, porque uma página falsa ensinaria errado. A página só lembra de conferir, sem dizer que está íntegra.
  - O passo sem terminal precisa ser provado no Windows, no macOS e no Linux antes de prometido. A prova é dar o mesmo SHA-256 que o terminal dá para o HTML final, com parecer de quem faz a revisão independente. **Se faltar em um dos três, a página de chaves inteira fica fora da release.** Em 22/12/2026, não achamos um passo pronto no Windows; no macOS há indício de um no app Atalhos, não testado.
  - O SHA-256 não protege se a conta do projeto for tomada, porque muda junto.
  - Quem não conferiu o arquivo não deve criar aqui carteira com valor **nem digitar frase que já guarda valor**. Para criar: use carteira física, ou dados físicos com a mesma frase recalculada em outra ferramenta.
- **Alerta do sistema:** pacote sem assinatura pode fazer o sistema avisar, e ensinar a pessoa a ignorar avisos é ruim. Assinar ou não é decidido antes da fatia 3.
- **Revisão de segurança independente** antes da primeira release com esta página, por quem não escreveu o código. Cobre sorteio, derivação, divisão, montagem do arquivo, política de conteúdo e a conferência sem terminal. O parecer vale para o SHA-256 do HTML final, e qualquer mudança pede outro. O ADR 0015 não conta revisão por agente como revisão humana: a recomendação é uma pessoa de fora, e o Enzo decide na aprovação da fatia 2.

**Limites declarados:** um vírus na máquina vê o que a pessoa digita; o JavaScript não garante apagar a frase da memória; e extensão do navegador pode ler a página.

## Ordem

As chaves são a **segunda** fatia, antes da primeira release. Se ela passar nas condições acima, a primeira versão que alguém baixa já tem as ferramentas. Se não, a release sai só com registro e declaração. O registro e a declaração continuam em primeiro, porque não tocam em chave e já servem a quem tem carteira.

## Rejeitados

- **Copiar a página inteira:** pela LGPL e pelo que não dá para revisar.
- **Copiar e arrancar as moedas extras:** continuaria com bibliotecas antigas, e viraria uma versão nossa sem as correções de ninguém.
- **Só pôr um link para o original:** o ADR 0002 já rejeitou, e a pessoa ficaria com duas ferramentas em inglês e sem ligação com o registro.
- **Pôr as chaves dentro do registro:** juntaria a frase-semente com código que usa internet.

## Em aberto

- A `slip39` não declara auditoria, diz no README que está em fase inicial ("use it at your own risk") e pede o módulo `crypto` do Node, que não existe no navegador. Antes de usá-la: adaptar, trocar ou escrever a nossa. Passar nos vetores não basta, porque eles não testam a divisão.
- Conferir a licença e a origem de cada pacote que entrar, em `docs/third-party.md`.

## Fontes

Lidas em 22/12/2026: repositórios [bip39](https://github.com/iancoleman/bip39), [slip39](https://github.com/iancoleman/slip39), [shamir39](https://github.com/iancoleman/shamir39), [shamir](https://github.com/iancoleman/shamir), [multisig](https://github.com/iancoleman/multisig), [keycompression](https://github.com/iancoleman/keycompression), [eip2333-tool](https://github.com/iancoleman/eip2333-tool) e [entropy_bias_calculator](https://github.com/iancoleman/entropy_bias_calculator); [licença da nebulas 0.5.6](https://registry.npmjs.org/nebulas/0.5.6); [scure-bip39](https://github.com/paulmillr/scure-bip39); [slip39-js](https://github.com/ilap/slip39-js); [SLIP-0039](https://github.com/satoshilabs/slips/blob/master/slip-0039.md); [BIP32](https://github.com/bitcoin/bips/blob/master/bip-0032.mediawiki) e [BIP39](https://github.com/bitcoin/bips/blob/master/bip-0039.mediawiki); [limites da política de conteúdo](https://github.com/w3c/webappsec/issues/656).

## O que a aprovação mudou nos outros documentos

- O ADR 0023 ganha a linha "Emendado por" no trecho das ferramentas; o ADR 0018, pela etapa que junta a página num arquivo.
- O `CLAUDE.md` tira a autocustódia e as ferramentas de "Fora da v2".
- O `THREAT_MODEL.md` refaz a linha 17 e ganha: página trocada, sorteio fraco e extensão que lê a tela.
