# Etiquetas abertas: cada uma com prova, pessoas só com prova pública, base sob ODbL

Decidido pelo Enzo no grilling da #35. Escrito para o produto depois da vitrine (ADR 0024); as regras de prova e de pessoas valem também para a v2 (ADR 0030).

Etiqueta, rastreio e análise de meme coin estão no glossário. Uma etiqueta errada pode acusar um inocente para sempre, porque a blockchain não esquece. Por isso, a regra central é a mesma das regras da v2: **cada etiqueta tem uma origem que qualquer pessoa confere.**

**De onde vêm:**
1. **Pesquisa própria**, com o raciocínio e as transações que a sustentam.
2. **Origens públicas**, como endereços que as corretoras publicam nas próprias provas de reservas, listas de sanção oficiais e processos ou investigações publicados. Uma lista importada inteira, como uma lista de sanção, é base de terceiros e segue a regra 4: a licença de cada lista é conferida e registrada antes. Cada etiqueta guarda o link, o trecho e a data em que foi conferida.
3. **Comunidade**, por PR, com a mesma prova obrigatória e revisão antes de entrar.
4. **Bases de terceiros cuja licença permite redistribuir e é compatível com a ODbL**, conferidas caso a caso e registradas como "Dados de terceiros" (ADR 0023).

Copiar etiquetas de plataformas fechadas (como Etherscan e Arkham) não entra, porque os termos de uso delas não autorizam redistribuir (a conferir e citar quando o ADR da base for escrito) e a origem de cada etiqueta seria desconhecida.

**Pessoas:**
- Entram só três tipos:
  - **entidades:** corretoras, fundos, protocolos, mixers, pontes, golpes e hacks com nome público;
  - **pessoas que declararam o próprio endereço**, com a declaração como prova;
  - **pessoas apontadas em decisão oficial publicada:** sanção, condenação ou acusação formal, com o documento como prova. A etiqueta guarda o estado (vigente, revogada, absolvido) e é revista a cada versão; uma acusação não é condenação, e a etiqueta diz qual das duas é.
- Pessoa identificada só por análise não é etiquetada. Um golpe sem dono conhecido recebe o nome do golpe, nunca o de um suspeito.
- **Correção e remoção:**
  - Qualquer titular pede, por canal privado (e-mail ou aviso privado do GitHub), nunca por issue pública, para o pedido não ligar a pessoa ao endereço. O prazo de resposta é publicado.
  - Um endereço ligado a uma pessoa identificável é dado pessoal. A LGPD dá ao titular direitos de correção e eliminação (art. 18), com exceções (art. 16; `docs/research/legal.md`).
  - A remoção vale da próxima versão em diante. Versões antigas assinadas e cópias de terceiros não são recolhidas, e isso fica declarado.
- Antes da primeira etiqueta de pessoa, uma pesquisa legal confere a base legal na LGPD e o risco de difamação. `docs/research/legal.md` ainda não cobre isso, e nada aqui é aconselhamento jurídico.

**Licença:**
- A base de etiquetas é publicada sob a ODbL 1.0, a licença do OpenStreetMap. O que ela exige:
  - uso interno numa organização não obriga a nada (seção 4.5c), então uma equipe de compliance usa a base livremente;
  - quem usa publicamente uma base derivada, ou um produto feito dela (um relatório, uma pontuação), oferece a base derivada ou as alterações (4.4c e 4.6) e dá crédito (4.3).
- A própria ODbL diz que cobre a base, e não o conteúdo de cada registro, e recomenda usar junto uma licença para o conteúdo. A escolha dessa segunda licença fica para quando a primeira base for publicada.
- Uma base de terceiros só entra se a licença dela permitir isso. Uma base CC0 entra; uma base CC BY pode precisar de autorização do autor.
- O ADR 0023 ganha a ODbL entre as licenças aceitas para dados.

Origens públicas:
- Texto da ODbL 1.0: [SPDX, ODbL-1.0](https://github.com/spdx/license-list-data/blob/main/text/ODbL-1.0.txt).
- OpenStreetMap sob a ODbL: [página de licença do openstreetmap-website](https://github.com/openstreetmap/openstreetmap-website/blob/master/config/locales/en.yml) (`licensing_1_html`).
- LGPD e dado pessoal: `docs/research/legal.md`.

Rejeitados:
- Etiquetar qualquer pessoa identificada por análise, porque contradiz a regra de só dados públicos (CLAUDE.md), entra de cheio na LGPD e arrisca difamação. O Enzo considerou essa opção e desistiu.
- CC0 e CC BY 4.0 para a base, porque deixariam plataformas fechadas absorverem as etiquetas sem devolver nada.
- CC BY-SA 4.0, porque a ODbL foi feita para bases de dados.
- Etiquetas sem prova, porque uma etiqueta errada não teria como ser defendida nem corrigida.

Consequências:
- O formato da etiqueta tem campos obrigatórios de prova (link, trecho, data) e de tipo (entidade, autodeclarada, decisão oficial).
- Algumas empresas vão evitar a base por causa do "devolve aberto" no uso público. O uso interno é livre, e o ganho vem de serviço (ADR 0024).
- Etiqueta de transação usa as mesmas regras de prova; o glossário passa a cobrir endereço e transação.

Emendado pelo [ADR 0030](0030-etiquetas-e-mapa-antes-do-ledger.md) (21/12/2026): na v2, o Reinhold não publica base de etiquetas. Ele publica importadores, e cada pessoa baixa as listas da origem. Por isso, a exigência de licença compatível com a ODbL vale para o que o projeto publicar, não para o que a pessoa baixa; os termos de cada fonte são lidos e registrados do mesmo jeito. O que vem do Etherscan continua fora, mesmo dentro de uma base aberta. O estado da decisão oficial (vigente, revogada, absolvido) fica isento na primeira fatia: ela só usa a lista de sanções em vigor, e quem sai da lista perde a etiqueta no download seguinte. **Proposta, que só vale com o `Approved:` do Enzo no `SPEC.md`:** a pesquisa legal passa a ser exigida antes da primeira etiqueta com nome de pessoa; a de sanção sem nome pode sair antes.

Nota do [ADR 0032](0032-base-autocustodia-local.md) (23/12/2026): onde este ADR e a emenda acima dizem "primeira fatia", leia fatia 6 do [`SPEC.md`](../../SPEC.md). A proposta da etiqueta de sanção sem nome também espera o `Approved:` da fatia 6; o de 23/12/2026 cobre só a fatia 1.
