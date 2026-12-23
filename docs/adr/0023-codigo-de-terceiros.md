# Código de terceiros: dependências e ideias, sem copiar trechos

A v2 usa trabalho de terceiros de três formas, cada uma com uma regra. Aqui, "núcleo" é tudo que o repositório publica sob Apache-2.0 (ADR 0007).

1. **Dependência:** um pacote instalado pelo npm ou uma action do CI, com versão fixada.
   - **Alcance:** vale para dependências de execução, de desenvolvimento (como `typescript`, ADR 0018) e transitivas, como aparecem no `package-lock.json`.
   - Cada dependência direta entra com origem, versão e licença em `docs/third-party.md` (ADR 0015). As transitivas são conferidas por um comando que lista as licenças do `package-lock.json` no CI.
   - **Licenças aceitas no núcleo:** MIT, BSD-2-Clause, BSD-3-Clause, ISC, Apache-2.0 e a licença do PostgreSQL.
   - CC0 só para dados, especificações e vetores de teste, não para código, porque o CC0 não concede patente, e a concessão de patente foi um dos motivos da Apache-2.0 (ADR 0007).
   - GPL e AGPL não entram (ADR 0007). Este ADR acrescenta a LGPL à lista.
   - Uma licença fora da lista exige ADR.
   - **Ferramenta só do CI, que nunca é distribuída** (como o pacote do CodeQL, baixado pela action sob os termos do GitHub): entra na tabela com a licença, mas não precisa estar na lista, porque nada dela vai no que é publicado.
2. **Ideia ou desenho:** um método lido num projeto ou artigo, como a árvore de soma, as folhas divididas da BitMEX ou as duas fases do TigerBeetle.
   - No Brasil, ideias e métodos não são protegidos por direito autoral (Lei 9.610, art. 8º, I e II; `docs/research/legal.md`). Por isso, podem vir de qualquer projeto, inclusive copyleft.
   - O código é escrito do zero, e o ADR cita a origem.
   - Patentes (Lei 9.279) podem proteger métodos e não foram pesquisadas. Isso fica declarado, e nada aqui é aconselhamento jurídico.
3. **Trecho de código copiado:** a v2 não copia trechos de código de terceiros.
   - A exceção são vetores de teste e dados de referência. Eles entram como arquivos de dados, com a origem no cabeçalho, numa seção nova "Dados de terceiros" em `docs/third-party.md`.
   - Exemplos: vetores de RFC, sob a licença do IETF Trust (componentes de código sob BSD), e vetores do NIST, obra do governo dos EUA.

**O que vai junto numa release ou página publicada:**
- O que é distribuído leva o texto da licença de cada dependência que vai junto. A página do verificador do cliente (ADR 0018), por exemplo, leva `@noble/post-quantum` (MIT).
- Leva também o conteúdo do `NOTICE` de cada dependência Apache-2.0 que tiver um (seção 4(d) da Apache-2.0).
- O `NOTICE` do próprio Reinhold fica atualizado, e o cabeçalho de cada arquivo não repete a licença: o `LICENSE` e o `NOTICE` na raiz bastam.

**Repositórios lidos e o que vale para cada um:**
- **Só ideia, nunca código:** BitMEX/proof-of-reserves-liabilities (MPL-2.0, copyleft por arquivo), beancount/beancount (GPLv2) e rotki/rotki (AGPL-3.0).
- **Só ideia, por decisão nossa, embora a licença permita copiar:** os de licença permissiva da tabela de `docs/research/legal.md` (TigerBeetle, Formance, Blnk, pgledger, izi-ledger, ledger, OKX e outros). A regra 3 vale para todos, para manter a autoria clara (ADR 0006).
- **Padrão para qualquer outro:** repositório citado no projeto que não está na tabela de `docs/research/legal.md`, ou cuja licença não foi conferida (por exemplo, mempool, umbrel e pg-ledger), é só ideia.
- **Dependências previstas** em `docs/third-party.md`: `@electric-sql/pglite`, `@noble/post-quantum`, `fast-check` e, pelo ADR 0018, `typescript` e `@types/node`. As actions do CI já estão registradas.

**Ferramentas do Ian Coleman:** o ADR 0002 diz que a v2 adaptaria essas ferramentas, mas elas ficaram fora da v2 (CLAUDE.md). Trazê-las depois exige um ADR sobre incluir código MIT de terceiros, porque isso contraria a regra 3.

Origens públicas: os termos de MIT, Apache-2.0 (seção 4) e MPL-2.0 (1.10, 3.1 a 3.3) e a Lei 9.610, art. 8º, em `docs/research/legal.md`; o texto do CC0 sobre patentes, na [licença dos CAIPs](https://github.com/ChainAgnostic/CAIPs/blob/main/LICENSE).

Rejeitados:
- Copiar trechos permissivos com aviso, porque mistura autorias e enfraquece o "reescrito do zero" (ADR 0006), e porque cada trecho vira obrigação de aviso para sempre.
- Proibir ler projetos copyleft, porque ideias são livres e a prova de reservas da BitMEX é a referência do desenho.
- Aceitar CC0 para código, pelo motivo de patente acima.

Consequências:
- Todo PR que acrescenta dependência atualiza `docs/third-party.md`.
- Quem revisa o PR confere se algum código está parecido demais com um projeto lido, comparando com o repositório citado no ADR.
- Vetores de teste ficam numa pasta própria de dados.

Emendado pelo [ADR 0033](0033-ferramentas-do-ian-coleman.md) (23/12/2026), que é o ADR pedido no trecho sobre as ferramentas do Ian Coleman: as funções entram, refeitas com bibliotecas atuais, e o código original não é copiado. A regra 3 continua valendo.
