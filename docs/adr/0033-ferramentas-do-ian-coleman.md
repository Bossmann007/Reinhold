# As ferramentas do Ian Coleman entram na base, refeitas com bibliotecas auditadas

**Status: proposta de 22/12/2026, não aprovada.** O Enzo decidiu nessa data que as ferramentas entram e valem para a base inteira. O modo de trazê-las, abaixo, é recomendação e vale quando ele preencher `Approved:` no [`SPEC.md`](../../SPEC.md). É o ADR que o [ADR 0023](0023-codigo-de-terceiros.md) pedia.

## Decisão

**As funções entram; o código original não é copiado.** O Reinhold refaz cada função com bibliotecas atuais e prova, por teste, que o resultado é igual ao da ferramenta original. O crédito ao Ian Coleman aparece na página, no `NOTICE` e no README, sem sugerir que ele apoia o projeto.

**Por que não copiar:**
- **Licença.** A página `bip39` é MIT, mas o pacote de bibliotecas dela inclui `nebulas` 0.5.6, que é LGPL-3.0. O ADR 0023 não aceita LGPL. Outras partes vêm de endereços do GitHub, sem licença conferida.
- **Idade e tamanho.** A última versão é a 0.5.6, de 1/8/2023. O arquivo tem 4,6 MB e atende dezenas de moedas que não usamos.
- **Revisão.** Ninguém aqui conseguiria revisar 3,5 MB de código compactado que toca na frase-semente.

**O que entra no lugar:** `@scure/bip39`, `@scure/bip32` e `@scure/btc-signer`, todas MIT. A `@scure/bip39` declara auditoria da Cure53 na versão 1.0.0, de 2022, e uma feita pelos próprios autores na 2.2.0, de 2026. A versão testada é a 2.5.0, posterior às duas.

## Teste de igualdade

Teste descartável, em 22/12/2026, com o código original e as bibliotecas novas recebendo os mesmos dados sorteados:

| O que foi comparado | Casos | Diferenças |
|---|---|---|
| Frase, semente, chave mestra, chave privada e endereços `1…`, `3…` e `bc1q…` | 58 frases, em inglês e português, de 12 a 24 palavras | 0 |
| Frase derivada (BIP85) | 48 das 58 | 0 |
| Vetor público do BIP39 (zeros, senha `TREZOR`) | 1 | 0 |
| Divisão da frase (SLIP39), biblioteca `slip39` 0.1.9 contra os vetores que acompanham o pacote | 45 | 0 |

- As 10 primeiras frases ficaram sem o BIP85 por erro do próprio teste, corrigido depois.
- 50 frases usaram a senha extra vazia, 4 uma senha simples e 4 uma senha com acento.
- O original usa a `slip39` 0.1.7. As duas versões não foram comparadas entre si.

Na fatia, valores gerados pelo original com frases de teste entram como arquivo de dados, com a origem (ADR 0023, regra 3), e o CI compara a cada mudança.

## O que entra

| Ferramenta original | No Reinhold | Fatia |
|---|---|---|
| **bip39:** criar frase, com sorteio do navegador ou dados | Criar carteira | 2 |
| **bip39:** conferir frase e senha extra | Conferir o backup | 2 |
| **bip39:** endereços e chave pública estendida (BIPs 44, 49 e 84) | Ver endereços e levar a chave pública ao registro. Entra também o BIP86, que o original não tem | 2 |
| **bip39:** frase derivada (BIP85) | Uma frase para cada uso | 2 |
| **slip39:** dividir e juntar | Dividir o backup em partes, como 2 de 3 | 2 |
| **keycompression** e **entropy_bias_calculator** | Modo avançado | 2 |
| **bip39:** Ethereum e Tron | Junto com essas redes no registro | 5 |
| **eip2333-tool:** chaves de validador do Ethereum | A avaliar com o Ethereum | 5 |

**Fora por enquanto,** e o Enzo pode mudar:
- **shamir39:** a própria especificação diz que é rascunho, e o SLIP39 faz o mesmo com um padrão publicado;
- **shamir:** divide texto comum, sem padrão de carteira;
- **cartões de divisão do bip39:** cada cartão mostra parte da frase, e a página original avisa do risco;
- **multisig:** parado desde 2017. Carteira de várias assinaturas merece desenho próprio;
- **BIP38, QR e as outras moedas:** aumentam o que precisa ser revisado sem servir à base.

## Onde elas aparecem na base

1. **Criar:** a página de chaves gera a frase e mostra os endereços.
2. **Conferir:** a pessoa digita o backup e vê se os endereços são os mesmos.
3. **Registrar:** ela copia só a chave pública estendida, e o registro passa a acompanhar a carteira.
4. **Declarar:** o registro soma o mês e monta a DeCripto.

O passo 3 é manual de propósito: a página de chaves não fala com o registro (ADR 0032). Quem recebe a chave pública estendida vê todos os endereços da carteira, mas não move nada. A tela diz isso.

## Segurança da página de chaves

- **Um arquivo HTML só,** que abre com dois cliques e sem internet, como o original. O navegador bloqueia módulos em `file://` (ADR 0018), por isso esta página tem uma etapa que junta tudo num arquivo.
- **Política de conteúdo sem rede nenhuma:** nem script, imagem ou envio para fora. Um teste tenta sair e precisa falhar.
- **Nada é guardado:** sem `localStorage`, cookie ou log. Fechar a página apaga.
- **Sorteio só do navegador** (`crypto.getRandomValues`) ou de dados físicos. Sem ele, a página recusa criar.
- **Avisos antes de criar:** baixar, desligar a internet, abrir, anotar no papel, nunca fotografar. Para valor alto, a recomendação é carteira física.
- **Arquivo trocado é a maior ameaça.** Uma cópia falsa rouba mesmo sem internet no momento, porque pode gerar frases que o ladrão já conhece. Essa discussão existe no projeto original ([issue 560](https://github.com/iancoleman/bip39/issues/560)). A resposta é o atestado de build e o SHA-256 da release (ADR 0015), e a página ensina a conferir. Ela não promete que está íntegra: uma falsa prometeria o mesmo.
- **Revisão de segurança independente** antes da primeira release com esta página.

**Limites declarados:** um vírus na máquina vê o que a pessoa digita; o JavaScript não garante apagar a frase da memória; e extensão do navegador pode ler a página.

## Ordem

As chaves passam da quarta para a **segunda** fatia, antes da primeira release. Assim, a primeira versão que alguém baixa já tem as ferramentas. O registro e a declaração continuam em primeiro, porque não tocam em chave e já servem a quem tem carteira.

## Rejeitados

- **Copiar a página inteira:** pela LGPL e pelo que não dá para revisar.
- **Copiar e arrancar as moedas extras:** continuaria com bibliotecas antigas, e viraria uma versão nossa sem as correções de ninguém.
- **Só pôr um link para o original:** o ADR 0002 já rejeitou, e a pessoa ficaria com duas ferramentas em inglês e sem ligação com o registro.
- **Pôr as chaves dentro do registro:** juntaria a frase-semente com código que usa internet.

## Em aberto

- A `slip39` não declara auditoria e pede o módulo `crypto` do Node, que não existe no navegador. Antes de usá-la: adaptar, trocar ou escrever a nossa contra os vetores oficiais.
- Conferir a licença e a origem de cada pacote que entrar, em `docs/third-party.md`.

## Fontes

Lidas em 22/12/2026: repositórios [bip39](https://github.com/iancoleman/bip39), [slip39](https://github.com/iancoleman/slip39), [shamir39](https://github.com/iancoleman/shamir39), [shamir](https://github.com/iancoleman/shamir), [multisig](https://github.com/iancoleman/multisig), [keycompression](https://github.com/iancoleman/keycompression), [eip2333-tool](https://github.com/iancoleman/eip2333-tool) e [entropy_bias_calculator](https://github.com/iancoleman/entropy_bias_calculator); [licença da nebulas 0.5.6](https://registry.npmjs.org/nebulas/0.5.6); [scure-bip39](https://github.com/paulmillr/scure-bip39); [slip39-js](https://github.com/ilap/slip39-js).

## Se for aprovado

- O ADR 0023 ganha a linha "Emendado por" no trecho das ferramentas; o ADR 0018, pela etapa que junta a página num arquivo.
- O `CLAUDE.md` tira a autocustódia e as ferramentas de "Fora da v2".
- O `THREAT_MODEL.md` refaz a linha 17 e ganha: página trocada, sorteio fraco e extensão que lê a tela.
