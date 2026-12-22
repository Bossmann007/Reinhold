# Local por padrão, com uma API opcional que não registra consultas

Decidido pelo Enzo no grilling da #35. Escrito para o produto depois da vitrine (ADR 0024); a consulta local vale também para a v2 (ADR 0030). A v2 continua sem servidor (ADR 0003, ADR 0018).

**Entrega das etiquetas (ADR 0025):**
- **Arquivos versionados e assinados** são a fonte única. Cada versão sai numa release com a dupla assinatura ML-DSA-65 e SLH-DSA do pacote da prova de reservas (ADR 0012). A chave do projeto tem rotação e revogação publicadas.
- **App** (nativo, arquitetura na #36): baixa os arquivos e consulta tudo na máquina da pessoa. O projeto não fica sabendo o que ela pesquisou nas etiquetas.
- **Página e extensão do navegador:** leem os mesmos arquivos e mostram as etiquetas, por exemplo num explorador de blocos.
- **API pública de consulta,** opcional.

Todas leem dos mesmos arquivos, então uma etiqueta é igual em todo lugar.

**Regras da API:**
- Só serve o que já está nos arquivos públicos.
- Não registra quem consultou o quê. Não há conta de pessoa usuária, anúncio nem coleta de dados de uso.
- O código é aberto, então qualquer pessoa pode rodar a própria API.
- O app funciona sem ela. Se a API cair, ninguém para.
- Os alertas (por exemplo, "esta carteira se mexeu") e o diagnóstico quântico rodam no app, e não num servidor do projeto.
- **Limite declarado:** sem nó próprio, o app consulta a blockchain por um provedor escolhido pela pessoa (o nó dela ou um explorador), e esse provedor vê os endereços consultados. O app diz isso na tela. O provedor padrão fica para a #36.
- **API paga para empresas (ADR 0024):** tem conta só da empresa contratante, sem registro de quais endereços ela consulta. O único dado guardado é o de cobrança, com base legal no contrato (LGPD, art. 7º, V).

**Mudanças em ADRs anteriores:**
- **ADR 0003:** "cada pessoa roda o seu" continua valendo, com uma exceção: um serviço só de leitura de dados públicos, nas regras acima. Conta e dado de pessoa usuária continuam fora; a única conta é a da empresa que contrata a API paga.
- **ADR 0002:** no produto, passa a valer como "a chave nunca sai da máquina da pessoa", porque haverá app nativo além do navegador. Frase-semente, passphrase e chave privada nunca chegam a servidor, log ou banco de dados do projeto.
  - Fica em aberto, para o Enzo decidir junto com a #36, uma regra mais forte: nenhuma parte do Reinhold recebe chave; toda assinatura acontece na carteira da pessoa (PSBT, BIP-174).
  - Na v2 nada muda: a v2 não toca em chave, e o CLAUDE.md e o THREAT_MODEL.md continuam com "nunca sai do navegador" até o produto começar.

Rejeitados:
- Tudo local, sem API, porque parte do público prefere consultar por API, e a API hospedada é uma fonte de ganho com serviço (ADR 0024).
- Serviço como centro, com contas, alertas no servidor e histórico de consultas, porque guardaria dado de usuário (LGPD), vigiaria quem consulta e contradiz o projeto aberto.

Consequências:
- O modelo de ameaça do produto, quando existir, inclui a API: vazamento de consultas pelo provedor de hospedagem, negação de serviço, arquivos de etiquetas trocados no caminho (por isso a assinatura) e a extensão: permissões nas páginas dos exploradores, atualização maliciosa pela loja e a regra de que a extensão não envia nada, só baixa os arquivos.
- A pergunta "API hospedada para empresas" vira serviço pago, separado da API pública e gratuita.

Emendado pelo [ADR 0030](0030-etiquetas-e-mapa-antes-do-ledger.md) (21/12/2026): na v2, as etiquetas vêm das listas que cada pessoa baixa da origem, com endereço, data e SHA-256 de cada arquivo, e a consulta é feita pela linha de comando. Os arquivos assinados pelo projeto como fonte única valem quando ele publicar etiquetas próprias. App, página, extensão e API continuam para depois.
