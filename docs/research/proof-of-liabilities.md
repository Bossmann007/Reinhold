# Prova de passivos com árvore de Merkle: o que o cliente precisa e o que o modelo guarda

Pesquisa em fontes primárias, dezembro de 2026. Os dados do repositório são sintéticos. Este texto registra fatos, lacunas e trade-offs; não escolhe um desenho.

Marcação: **[fonte]** vem do documento ligado; **[repo]** foi lido ou executado no repositório; **[análise]** é conclusão desta pesquisa.

## Resumo

Para conferir sozinho, o cliente precisa de: os campos exatos da folha, um nonce secreto, o caminho de irmãos com posições, o tamanho da árvore, a regra de hash e uma raiz obtida em local público, igual para todos. Se a prova também deve sustentar o **total** devido, a raiz precisa comprometer as somas, não só os hashes.

O modelo atual guarda a raiz, os totais, o saldo e o hash de cada folha. Com os hashes irmãos, um cliente até confere que certo hash está sob a raiz. O que ele não consegue é ligar esse hash ao próprio saldo, nem saber que a raiz é a mesma mostrada aos outros:

- o nonce não está em nenhuma coluna, e a regra de formação da folha só existe no gerador;
- não há índice de folha, tamanho da árvore, versão do esquema nem local de publicação da raiz;
- `total_devido_clientes` não está ligado à raiz: é um número ao lado dela;
- nada liga `total_on_chain` a endereços, altura de bloco ou assinatura.

Com tudo isso resolvido, a prova ainda depende de clientes que confiram. E só cobre passivos: solvência exige também a prova de ativos.

## 1. O que o cliente precisa receber

| Item | Para que serve | Fonte |
|---|---|---|
| Campos da folha (id, saldo, ativo, instante) | Recalcular a folha a partir de dados que ele conhece | [Provisions, §2.2][prov]: folha = hash de saldo, id do cliente e nonce |
| Nonce ou máscara | Abrir o compromisso e impedir que terceiros adivinhem a folha | [Provisions, §2.2][prov]; [DAPOL+, §4.1][gpol]: deve ser difícil de adivinhar |
| Um irmão por nível | Refazer os hashes até a raiz; os nós do próprio caminho ele calcula | [Provisions, §2.2][prov]; [RFC 6962, §2.1.1][6962] |
| Posição da folha e tamanho da árvore | Saber se o irmão entra à esquerda ou à direita e quando parar | [RFC 9162, §2.1.3.2][9162]: usa `leaf_index` e `tree_size` e rejeita caminho de comprimento errado |
| Soma de cada irmão (só em árvore de soma) | Refazer o total | [DAPOL+, §2][gpol] |
| Raiz, e total se houver | Comparar o resultado | [DAPOL+, §2][gpol] |

**Onde a raiz é publicada.** O DAPOL+ exige um "public bulletin board": memória pública, só de acréscimo, com a mesma visão para todos. Sem isso, o provador pode mostrar totais diferentes a clientes diferentes e omitir saldos sem ser detectado ([DAPOL+, §2 e C.1][gpol]). Uma raiz exibida só na área logada não dá essa garantia **[análise]**. Na prática, a BitMEX publica os arquivos num endereço público próprio e sugere comparar a raiz com a de outros usuários ([README][bitmex]). É um local controlado pela própria empresa, mais fraco que uma memória só de acréscimo **[análise]**.

**Como entregar o caminho.** Há dois formatos em uso:

- caminho individual: a OKX entregava o caminho de cada usuário na primeira versão ([OKX, README][okx]);
- árvore inteira pública: a BitMEX publica todos os nós e entrega só o nonce a cada usuário ([BitMEX, README][bitmex]). Isso dispensa pedir o caminho, mas expõe todos os valores de nó.

**Nonce por conta ou por captura.** A BitMEX mantém um nonce de 32 bytes por conta e deriva um sub-nonce por altura de bloco, para poder revelar uma captura sem revelar as outras ([README][bitmex]). O DAPOL+ deriva as máscaras de um segredo-mestre com KDF, para guardar menos dados ([§4.1][gpol]). A alternativa é sortear e armazenar um nonce por folha: mais simples, com mais linhas secretas para proteger **[análise]**.

**Verificador.** O Provisions recomenda usar uma ferramenta que não venha da própria exchange ([§9.2][prov]).

## 2. Árvore comum e árvore de soma

| | Árvore de hash comum | Soma original (Maxwell) | Soma corrigida ("Maxwell+") |
|---|---|---|---|
| Nó interno | `H(h_e, h_d)` | `c = c_e + c_d`; `H(c, h_e, h_d)` | `c = c_e + c_d`; `H(c_e, c_d, h_e, h_d)` |
| A raiz compromete | A lista ordenada de folhas | Hashes e total, sem ligar o total aos valores dos filhos | Hashes e cada soma parcial |
| Omitir cliente | Só detecta quem confere | Só detecta quem confere | Só detecta quem confere |
| Total menor que o real | Aberto: o total fica fora da raiz | **Aberto mesmo se todos conferirem** | Fechado para quem confere |
| Saldo negativo | Não aparece para o cliente | Checar o sinal não basta: o valor do irmão não está preso ao hash | Visível se ele checar o sinal dos irmãos |
| Vaza somas de vizinhos | Não, se a folha tem nonce secreto | Sim | Sim |

As fórmulas de soma vêm do [DAPOL+, §2][gpol]. A coluna da árvore comum e a linha de saldo negativo na soma original são **[análise]**.

**A falha da árvore de soma original.** O hash do nó inclui a soma, mas não os valores de cada filho. O operador pode gravar `max(c_e, c_d)` no lugar da soma e entregar a cada cliente um valor de irmão que fecha a conta. Todos verificam com sucesso e o total publicado é menor ([DAPOL+, §2 e B.1][gpol], que credita a descoberta a [Hu, Zhang e Guo][hu]). A correção põe os dois valores dos filhos no hash. A BitMEX cita o mesmo ataque como motivo para comprometer os valores separadamente ([README][bitmex]).

Teste local desta pesquisa, com saldos 5, 2, 3 e 1 (total 11): na regra original os 4 clientes aceitam um total publicado de 5; na regra corrigida os 4 rejeitam a mesma fraude.

**Saldos negativos.** Uma conta fictícia negativa reduz o total.

- Com valores visíveis, o cliente confere que nenhum irmão é negativo. Com valores ocultos, cada nó precisa de prova de intervalo ([Provisions, §5][prov]).
- A OKX usa zk-STARK para provar inclusão, total e não negatividade juntos ([README][okx]).
- O problema volta quando há empréstimos entre ativos: a Binance documenta o "dummy user attack", em que usuários fictícios com dívida em um ativo e saldo em outro distorcem os totais por ativo ([documento da Binance][binance]).

**Omissão.** Nenhuma árvore resolve sozinha. A chance de o operador escapar cai quando mais clientes conferem, desde que ele não saiba quem vai conferir ([Provisions, §9.2][prov]; [DAPOL+, §4.4.3 e §5][gpol]). Os dois artigos discordam num ponto: o Provisions diz que a chance não depende do valor zerado; o DAPOL+ mostra que depende, se quem tem mais saldo confere mais.

**Conluio.** Um cliente pode aceitar ter o saldo reduzido na captura. Os esquemas baseados em conferência individual não impedem isso ([arXiv 2603.12990, §1][collusion], preprint de 2026).

## 3. Falhas de construção conhecidas

### Duplicar o último nó em nível ímpar

- O comentário no [código do Bitcoin Core][core] descreve a falha e a liga à CVE-2012-2459: as listas `[1,2,3,4,5,6]` e `[1,2,3,4,5,6,5,6]` têm a mesma raiz.
- O [registro da CVE][cve] é mais vago: fala em vulnerabilidade "unspecified" que causa negação de serviço. O mecanismo vem do Bitcoin Core, não do registro.
- O Bitcoin Core manteve a regra e passou a detectar pares iguais. Já a RFC 6962 evita a duplicação: divide a lista na maior potência de 2 menor que `n`, e o tamanho define a forma da árvore ([§2.1][6962]).
- **Efeito em prova de passivos [análise]:** uma mesma raiz passa a servir para duas listas, com quantidades e somas diferentes. Em árvore de soma, duplicar o nó também conta o saldo duas vezes. Como isso aumenta o passivo, o ganho para o operador é menos óbvio que no Bitcoin; o dano certo é a ambiguidade para quem audita.

### Sem separação entre folha e nó interno

- As RFCs usam prefixos `0x00` (folha) e `0x01` (nó interno) e dizem que a separação é necessária para resistência à segunda pré-imagem ([RFC 6962, §2.1][6962]; [RFC 9162, §2.1.1][9162]).
- **Efeito aqui [análise]:** um verificador que aceita apenas "hash + caminho" aceita um nó interno como se fosse folha, com caminho mais curto. Um teste local ilustra isso numa árvore de 12 folhas do repositório.
- O risco cai se o cliente sempre recalcula a folha a partir dos campos e confere o tamanho da árvore. Nesse caso a separação é uma segunda barreira, não a única.

### Outras

- **Truncar o hash.** O resumo de [Broken Proofs of Solvency][broken] (visto só em trecho do resumo) lista hash truncado a 8 bytes, entradas erradas na árvore e falta de unicidade do id do usuário entre as falhas em produção. A [Kraken][kraken] documenta a folha como os 16 primeiros caracteres hexadecimais do SHA-256, ou seja, 8 bytes.
- **Dois clientes com a mesma folha.** Se a folha não inclui um id único, o operador pode dar a mesma folha a dois clientes de saldo igual ([DAPOL+, §4.1][gpol]).

## 4. Privacidade entre clientes

| Vazamento | Mitigação | Custo |
|---|---|---|
| Saldo exato do vizinho e somas de subárvores, em árvore de soma ([Provisions, §2.2][prov]) | Dividir saldos em partes e embaralhar ([BitMEX][bitmex]; "Maxwell++" em [DAPOL+, §2][gpol]) | Mais folhas; privacidade parcial; total continua público |
| O mesmo | Compromissos de Pedersen com prova de intervalo ([DAPOL+, §4.1][gpol]; [Provisions][prov]) | Criptografia mais pesada e biblioteca especializada |
| Número de clientes, pela altura e posição ([DAPOL+, §2][gpol]) | Árvore esparsa com nós de preenchimento indistinguíveis ([DAPOL+, §4.1][gpol]) | Caminhos mais longos |
| Identidade ou saldo por força bruta na folha | Nonce secreto de alta entropia ([DAPOL+, §4.1][gpol]) | Guardar ou derivar o segredo |
| Evolução do mesmo cliente entre capturas | Nonce por captura ([BitMEX][bitmex]; [DAPOL+, §4.4.1][gpol]) | Derivação ou armazenamento por captura |
| Operador aprende quem nunca confere ([DAPOL+, §4.4.3][gpol]) | Publicar a árvore inteira, auditor intermediário ou PIR | Exposição maior, confiança extra ou custo alto |

Trade-off central **[análise]**: a árvore comum protege melhor os saldos, mas não prova o total; a de soma prova o total, mas mostra somas aos vizinhos; esconder os dois exige provas de intervalo ou de conhecimento zero.

## 5. O que nenhuma prova de passivos garante sozinha

| Limite | O que o lado dos ativos, ou outro controle, precisa acrescentar |
|---|---|
| Não prova que há ativos | Prova de controle: mover um valor de desafio ou assinar uma mensagem com a chave de cada endereço ([Provisions, §2.3][prov]). O [BIP-127][bip127] padroniza isso no Bitcoin, com mensagem que impede reúso por outra empresa. A [OKX][okx] publica endereço, mensagem e assinatura |
| Controle não é propriedade | Um terceiro pode emprestar os ativos ou as chaves; o Provisions trata o problema como fundamental ([§2.3.1][prov]). A [Kraken][kraken] declara que não identifica ônus ocultos nem prova que os fundos não foram emprestados |
| Mesmos ativos em duas exchanges | Provas públicas e simultâneas revelam endereços repetidos ([Provisions, §2.3.2][prov]) |
| Instantes diferentes | A prova vale para um bloco específico, já confirmado ([Provisions, §2][prov]). Passivos e ativos precisam do mesmo corte **[análise]** |
| Passivo fora do livro | A árvore só contém o que o operador incluiu. Dívidas com bancos ou credores não têm cliente que confira a folha **[análise]**; exige auditoria |
| Disputa sobre o saldo | A prova não decide quem tem razão; ajuda ter recibos ou saldo assinado pelo operador ([DAPOL+, §4.2][gpol]; [Provisions, §9.2][prov]) |
| Futuro | Fundos podem sumir no dia seguinte ([Provisions, §1][prov]) |

## 6. Lacunas do repositório atual

Leitura de `sql/01-ddl.sql`, `parte2/02-melhorias.sql` e `parte2/gerar-dados.py`. A `parte2/` é trabalho entregue: a tabela descreve o que faltaria a uma v2, sem propor mudança naquela pasta. O script consolidado da `parte3/` repete essas duas tabelas com a M1 e não acrescenta colunas de prova.

| Necessidade | O que existe | O que falta |
|---|---|---|
| Campos da folha | `saldo_devido`, `id_cliente`, `id_snapshot`. O gerador faz hash de `id_snapshot`, `documento`, saldo com 8 casas e nonce | A regra não está no esquema nem nos documentos Markdown. `id_ativo` e `capturado_em` só entram de forma indireta, por `id_snapshot` |
| Nonce | 64 bits sorteados por folha | Nenhuma coluna o guarda. E não é secreto: vem de `random.Random(2026)`, com semente no código |
| Dado pessoal na folha | `documento` entra no hash | Sem nonce secreto, um documento pode ser testado por tentativa |
| Caminho e posições | Todos os `hash_folha` do snapshot, que bastam para refazer os níveis | Índice explícito. A ordem só aparece em `id_folha`, por convenção do gerador |
| Tamanho e versão | Tamanho obtido por `COUNT(*)` | Tamanho publicado junto da raiz; identificação do algoritmo |
| Raiz publicada | `merkle_root` e `status = 'PUBLICADO'` | Onde e quando foi publicada; assinatura ou âncora externa; proteção contra troca posterior |
| Total comprometido | `total_devido_clientes` | Vínculo com a raiz. A validação V09 compara a soma com as folhas, mas só quem lê o banco pode rodá-la |
| Nível ímpar | `merkle_root()` duplica o último nó | Regra sem ambiguidade ou detecção de duplicatas |
| Separação de domínio | SHA-256 sem prefixo em folhas e nós | Prefixos distintos |
| Um ativo por árvore | Sim, após a melhoria M1. No DDL da Parte 1 o snapshot é global e soma unidades diferentes | Em v2, depende de partir do modelo com ou sem M1 |
| Não negatividade | `CHECK (saldo_devido > 0)` e filtro `> 0` no gerador | Garantia visível ao cliente. Quem tem saldo zero não recebe folha nem prova disso |
| Dividir saldo em várias folhas | `UNIQUE (id_snapshot, id_cliente)` | Essa unicidade impede a mitigação usada pela BitMEX |
| Mesmo instante | Um `capturado_em` para os dois totais | Altura ou hash do bloco. O cliente não sabe qual estado on-chain foi medido |
| Controle de endereços | `EnderecoCarteira` guarda endereços das contas operacionais | Ligação entre snapshot e endereços, saldo por endereço e assinatura |
| `total_on_chain` | Valor gravado | No gerador é o saldo contábil de custódia vezes um fator sorteado, não uma leitura da rede |
| Operações em trânsito | Depósitos pendentes não têm lançamento; saques só são debitados na confirmação | Regra de corte. Em 2026-10-11 havia 4 depósitos e 5 saques pendentes sem lançamento |

**Conferência das duas hipóteses iniciais:**

1. "O nonce é sorteado e nunca guardado": **confirmado, com ressalva.** Ele não está no banco, mas rodar o gerador numa cópia reproduziu `03-dados.sql` byte a byte, e os nonces regenerados abriram 162 de 162 folhas. Com dados reais e fonte de aleatoriedade segura, seria irrecuperável.
2. "`merkle_root()` duplica o último nó em nível ímpar": **confirmado.** Das 40 árvores, 10 têm algum nível ímpar. Nas 10, uma lista maior, com folhas repetidas, gera a mesma raiz.

**Outros números medidos:** as 40 raízes batem quando recalculadas na ordem de `id_folha`. E 30 das 40 árvores têm só 2 folhas: numa árvore de soma com valores visíveis, cada cliente dessas árvores veria o saldo exato do outro.

**Afirmação a revisar:** `docs/01-minimundo.md` diz que o cliente consegue verificar a própria inclusão. Com o que o esquema guarda hoje, ele confere um hash, mas não que esse hash representa o seu saldo.

### Perguntas que ficam para a decisão

- A prova deve cobrir só a inclusão ou também o total?
- Os clientes podem ver somas parciais de vizinhos? Com árvores de 2 folhas, isso pesa.
- O nonce será armazenado por folha ou derivado de um segredo fora do banco?
- Onde a raiz será publicada, de forma que todos vejam a mesma?
- O lado dos ativos entra no escopo ou fica declarado como limite?

## O que não foi verificado

- **Hu, Zhang e Guo (ePrint 2018/1139)** e **Broken Proofs of Solvency (ePrint 2022/043)**: o site recusou a ferramenta de leitura usada (erro 403), e a pesquisa não insistiu. O link responde. Só trechos dos resumos foram vistos, em resultados de busca. A falha da árvore original foi lida no artigo do DAPOL+.
- **Texto original de Maxwell:** não foi aberto; a descrição vem do Provisions e do DAPOL+.
- **Código das exchanges:** foram lidos READMEs e um documento de desenho, não o código, e nenhuma ferramenta delas foi executada.
- **Página da Kraken:** lida em 2026-12-15; pode mudar.
- **Provisions, DAPOL+ e arXiv 2603.12990:** lidas as seções citadas, não as provas formais. O último é preprint.
- **MySQL:** os scripts não foram executados num servidor. Os testes leram o arquivo de carga e uma cópia do gerador.
- **Desempenho e bibliotecas:** não foram avaliados.

[prov]: http://www.jbonneau.com/doc/DBBCB15-CCS-provisions.pdf
[gpol]: https://www.yji.me/publication/gpol/gpol.pdf
[hu]: https://eprint.iacr.org/2018/1139
[broken]: https://eprint.iacr.org/2022/043
[collusion]: https://arxiv.org/abs/2603.12990
[6962]: https://www.rfc-editor.org/rfc/rfc6962.html#section-2.1
[9162]: https://www.rfc-editor.org/rfc/rfc9162.html#section-2.1
[core]: https://github.com/bitcoin/bitcoin/blob/f1a8c07a0728a37819f29d5d2fd3d856e948f981/src/consensus/merkle.cpp
[cve]: https://www.cve.org/CVERecord?id=CVE-2012-2459
[bip127]: https://github.com/bitcoin/bips/blob/c383715916d7c25d3840c9689b9c03eb00cfbfe4/bip-0127.mediawiki
[bitmex]: https://github.com/BitMEX/proof-of-reserves-liabilities/blob/c0c9c71745e2ec5abb06ce942fd458f773995c22/README.md
[okx]: https://github.com/okx/proof-of-reserves/blob/1a09566a97ba0ec160111c517ea667e97cfc7e8d/README.md
[binance]: https://github.com/binance/zkmerkle-proof-of-solvency/blob/37aa191eaf2da7814433c906475ad87e9d05f684/docs/updated_proof_of_solvency_to_mitigate_dummy_user_attack.md
[kraken]: https://www.kraken.com/en-us/proof-of-reserves
