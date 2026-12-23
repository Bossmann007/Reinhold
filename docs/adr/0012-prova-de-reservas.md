# Prova de reservas: a base consagrada, com cinco melhorias

A prova de reservas do Reinhold segue o que as provas abertas e a literatura já fazem, e melhora onde nenhuma delas chega. O cliente confere sozinho a própria inclusão e o total devido, sem confiar na custodiante.

Base, sem reinventar:

- **Uma árvore de soma por ativo, com o valor de cada filho no hash** do nó ("Maxwell+"), para o total não poder ser diminuído. A versão original, sem essa correção, aceitou um total fraudado em 4 de 4 clientes (`docs/research/proof-of-liabilities.md`).
- **Folha com nonce secreto por cliente e por captura**, e o saldo dividido em várias folhas embaralhadas, como a BitMEX, para esconder o valor dos vizinhos. A folha tem o identificador opaco do cliente (ADR 0011), nunca nome ou documento.
- **Prefixos diferentes para folha e nó interno** (RFC 6962), nenhum nó duplicado em nível ímpar (CVE-2012-2459) e hash inteiro, sem truncar.
- **Folha só com saldo positivo**, coerente com a conta nunca negativa.
- **Prova de controle de cada endereço da carteira**, com mensagem assinada pela chave dele (BIP-127). Essa assinatura é clássica, porque a blockchain é.
- **Verificador do cliente separado do código da custodiante**, e a lista do que a prova não garante (abaixo).

Melhorias do Reinhold:

1. **Dupla assinatura pós-quântica** do pacote da prova: ML-DSA-65 (FIPS 204, reticulado) e SLH-DSA-SHA2-128s (FIPS 205, só hash). As duas precisam valer, então a prova resiste se uma das duas famílias cair. Cada assinatura grava o identificador do algoritmo. Nenhuma das provas abertas lidas assina com algoritmo pós-quântico.
2. **Prova ligada ao ledger:** o pacote assinado contém a raiz de cada ativo, o total, a altura de bloco e a ponta da cadeia de hashes (ADR 0009). A prova é consequência de um ledger que expõe adulteração, não um arquivo solto.
3. **Série de provas:** cada pacote contém o hash do pacote anterior. Trocar ou apagar uma prova antiga quebra a série para quem guardou qualquer uma delas.
4. **As fraudes conhecidas viram testes de ataque no CI:** total diminuído, nó duplicado, nó interno aceito como folha e cliente fictício com saldo negativo.
5. **Roda na máquina de qualquer pessoa,** com o verificador incluso, em português e inglês, e mostra o saque em trânsito como dívida (ADR 0011).

Detalhes:

- **Hash:** SHA-256 com o identificador gravado, para poder trocar depois (`docs/research/post-quantum-2026.md`).
- **Corte:** dívidas e saldo on-chain na mesma altura de bloco. Um depósito ainda sem as confirmações exigidas está no lado on-chain e não no das dívidas, o que deixa a prova do lado conservador.
- **On-chain da demonstração:** uma cadeia simulada, gerada por semente, com saídas por endereço e altura de bloco, e chaves geradas na hora. Não há nó próprio nem fundo real; a demonstração prova o formato e a verificação, não custódia de verdade.
- **Publicação:** o pacote é um arquivo estático, publicado num lugar único e público. Na demonstração, uma release imutável do GitHub. O verificador compara a raiz recebida com a publicada. Carimbo de tempo no Bitcoin (OpenTimestamps) fica para depois: as bibliotecas oficiais são LGPL-3.0 e ele não impede mostrar raízes diferentes ao mesmo tempo.
- **Frequência:** a demonstração gera a prova quando pedida. Para referência, a Res. BCB 520/2025 exige, como regra de transição, prova mensal de quem já operava (art. 88, III, d; `docs/research/legal.md`).
- **Biblioteca:** `@noble/post-quantum` (MIT) faz as duas assinaturas, e a `cryptography` do Python verificou de forma independente a ML-DSA-65 gerada por ela. Ela não tem auditoria independente nem é de tempo constante; com chaves sintéticas isso é aceitável e fica declarado.

O que a prova não garante, e o README declara: dívidas fora do ledger, ativos emprestados ou com ônus, que os fundos continuem lá no dia seguinte, a segurança das chaves reais (a demonstração não tem nenhuma) e a inclusão de quem não confere.

Origens públicas: `docs/research/proof-of-liabilities.md` (Provisions, DAPOL+, BitMEX, OKX, RFC 6962, BIP-127, CVE-2012-2459), `docs/research/proof-of-reserves-publication.md` (publicação, frequência, bibliotecas e testes de assinatura) e `docs/research/legal.md` (Res. BCB 520/2025).

Rejeitados:

- Relatório sem prova de inclusão, porque não cobre a custodiante mentindo (ADR 0009).
- Árvore comum com total ao lado, porque o total não fica preso à raiz.
- Prova de conhecimento zero, por peso; fica como evolução.
- Assinatura só clássica, porque contradiz a frase de destino (ADR 0001), e só uma família pós-quântica, porque os reticulados foram enfraquecidos em teoria no fim de 2026 (`docs/research/post-quantum-2026.md`).

Consequências: a demonstração não é custódia real e não usa o nome reservado às prestadoras de serviços de ativos virtuais. O carimbo de tempo e a prova de conhecimento zero ficam como evolução. A troca de algoritmo é possível porque cada assinatura e cada hash dizem qual algoritmo usaram.

Emendado pelos ADRs [0027](0027-formato-da-cadeia.md) e [0028](0028-deposito-desfeito-pela-blockchain.md) (21/12/2026): depósito ainda sem confirmações não deixa a prova do lado conservador: ele aumenta a sobra on-chain e pode esconder uma falta. A ponta e os saldos do pacote são lidos no mesmo instante, numa transação só de leitura em `REPEATABLE READ`. Quem confere a cadeia usa as pontas da união de todos os pacotes publicados com os que recebeu ou guardou (ADR 0027, item 3).

Sobre a série, a mesma emenda acrescenta:
- O primeiro pacote declara que não tem anterior. Isso mostra o corte feito por um terceiro. Contra o dono não basta: com as chaves, ele pode assinar um segundo primeiro pacote (ADR 0027, item 3).
- A melhoria 3 promete demais. Trocar uma prova antiga só aparece se a original, ou uma posterior que aponte para ela, estiver na união. Se o dono a apagar da publicação, só percebe quem a guardou ou guardou uma posterior.
- O hash de um pacote cobre todos os campos do conteúdo, inclusive a ponta e o "hash do anterior"; os passos do ADR 0027 dependem disso. Só fica em aberto se as assinaturas entram. O argumento contra: assinar de novo o mesmo conteúdo daria outro hash e pareceria uma troca.

Emendado pelo [ADR 0031](0031-divisao-do-saldo-e-saidas.md) (23/12/2026): o saldo é dividido em até 8 folhas, por cortes sorteados por igual; o carimbo do pacote deixa de ser "para depois"; e a frequência citada como referência passa a ser a da Res. BCB 629/2026. A demonstração continua gerando a prova quando pedida.
