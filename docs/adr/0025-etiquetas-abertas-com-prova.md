# Etiquetas abertas: cada uma com prova, pessoas só com prova pública, base sob ODbL

Decidido pelo Enzo no grilling da #35. Vale para o produto depois da vitrine (ADR 0024), não para a v2.

Etiqueta, rastreio e análise de meme coin estão no glossário. Uma etiqueta errada pode acusar um inocente para sempre, porque a blockchain não esquece. Por isso, a regra central é a mesma das regras da v2: **cada etiqueta tem uma origem que qualquer pessoa confere.**

**De onde vêm:**
1. **Pesquisa própria**, com o raciocínio e as transações que a sustentam.
2. **Fontes públicas**, como endereços que as corretoras publicam nas próprias provas de reservas, listas de sanção oficiais e processos ou investigações publicados. Cada etiqueta guarda o link, o trecho e a data em que foi conferida.
3. **Comunidade**, por PR, com a mesma prova obrigatória e revisão antes de entrar.
4. **Bases de terceiros cuja licença permite redistribuir e é compatível com a ODbL**, conferidas caso a caso e registradas como "Dados de terceiros" (ADR 0023).

Copiar etiquetas de plataformas fechadas (como Etherscan e Arkham) não entra, porque os termos delas proíbem redistribuir e a origem de cada etiqueta seria desconhecida.

**Pessoas:**
- Entram só três tipos:
  - **entidades:** corretoras, fundos, protocolos, mixers, pontes, golpes e hacks com nome público;
  - **pessoas que declararam o próprio endereço**, com a declaração como prova;
  - **pessoas apontadas em decisão oficial publicada:** sanção, condenação ou acusação formal, com o documento como prova.
- Pessoa identificada só por análise não é etiquetada. Um golpe sem dono conhecido recebe o nome do golpe, nunca o de um suspeito.
- **Correção e remoção:** qualquer titular pede, com prazo de resposta publicado. Um endereço ligado a uma pessoa identificável é dado pessoal (LGPD), e a LGPD dá esse direito ao titular.
- Antes da primeira etiqueta de pessoa, uma pesquisa legal confere a base legal na LGPD e o risco de difamação. `docs/research/legal.md` ainda não cobre isso, e nada aqui é aconselhamento jurídico.

**Licença:**
- A base de etiquetas é publicada sob a ODbL 1.0: quem melhora a base e a publica devolve as melhorias também abertas. É a licença do OpenStreetMap.
- A própria ODbL diz que cobre a base, e não o conteúdo de cada registro, e recomenda usar junto uma licença para o conteúdo. A escolha dessa segunda licença fica para quando a primeira base for publicada.
- Uma base de terceiros só entra se a licença dela permitir isso. Uma base CC0 entra; uma base CC BY pode precisar de autorização do autor.
- Isso abre uma exceção no ADR 0023, que só previa CC0 para dados.

Origens públicas:
- Texto da ODbL 1.0: [SPDX, ODbL-1.0](https://github.com/spdx/license-list-data/blob/main/text/ODbL-1.0.txt).
- OpenStreetMap sob a ODbL: [página de licença do openstreetmap-website](https://github.com/openstreetmap/openstreetmap-website/blob/master/config/locales/en.yml) (`licensing_1_html`).
- LGPD e dado pessoal: `docs/research/legal.md`.

Rejeitados:
- Etiquetar qualquer pessoa, como o Arkham, porque contradiz a regra de só dados públicos (CLAUDE.md), entra de cheio na LGPD e arrisca difamação. O Enzo considerou essa opção e desistiu.
- CC0 e CC BY 4.0 para a base, porque deixariam plataformas fechadas absorverem as etiquetas sem devolver nada.
- CC BY-SA 4.0, porque a ODbL foi feita para bases de dados.
- Etiquetas sem prova, porque uma etiqueta errada não teria como ser defendida nem corrigida.

Consequências:
- O formato da etiqueta tem campos obrigatórios de prova (link, trecho, data) e de tipo (entidade, autodeclarada, decisão oficial).
- O ADR 0023 ganha a ODbL como licença aceita para a base de etiquetas.
- Algumas empresas de compliance vão evitar a base por causa do "devolve aberto". Isso pesa pouco, porque o ganho vem de serviço (ADR 0024).
