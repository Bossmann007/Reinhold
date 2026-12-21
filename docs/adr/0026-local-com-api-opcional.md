# Local por padrão, com uma API opcional que não registra consultas

Decidido pelo Enzo no grilling da #35. Vale para o produto depois da vitrine (ADR 0024). A v2 continua sem servidor (ADR 0003, ADR 0018).

**Entrega das etiquetas (ADR 0025):**
- **Arquivos versionados e assinados** são a fonte única. Cada versão sai numa release assinada, como o pacote da prova de reservas (ADR 0012).
- **App** (nativo, arquitetura na #36): baixa os arquivos e consulta tudo na máquina da pessoa. Ninguém fica sabendo o que ela pesquisou.
- **Página e extensão do navegador:** leem os mesmos arquivos e mostram as etiquetas, por exemplo num explorador de blocos.
- **API pública de consulta,** opcional.

Todas leem dos mesmos arquivos, então uma etiqueta é igual em todo lugar.

**Regras da API:**
- Só serve o que já está nos arquivos públicos.
- Não registra quem consultou o quê. Não há conta, anúncio nem rastreamento de uso.
- O código é aberto, então qualquer pessoa pode rodar a própria API.
- O app funciona sem ela. Se a API cair, ninguém para.
- Os alertas (por exemplo, "esta carteira se mexeu") rodam no app, olhando a blockchain, e não num servidor do projeto.

**Mudanças em ADRs anteriores:**
- **ADR 0003:** "cada pessoa roda o seu" continua valendo, com uma exceção: um serviço só de leitura de dados públicos, nas regras acima. Conta de usuário e dado de usuário continuam fora.
- **ADR 0002:** passa a valer como "a chave nunca sai da máquina da pessoa". O navegador era o lugar das ferramentas do Ian Coleman, mas o produto também terá app nativo. Frase-semente, passphrase e chave privada nunca chegam a servidor, log ou banco, nem no app nem no navegador.

Rejeitados:
- Tudo local, sem API, porque compliance costuma exigir API, e a API hospedada é uma fonte de ganho com serviço (ADR 0024).
- Serviço como centro, com contas, alertas no servidor e histórico de consultas, porque guardaria dado de usuário (LGPD), vigiaria quem consulta e contradiz o projeto aberto.

Consequências:
- O modelo de ameaça do produto, quando existir, inclui a API: vazamento de consultas pelo provedor de hospedagem, negação de serviço e arquivos de etiquetas trocados no caminho (por isso a assinatura).
- A pergunta "API hospedada para empresas" vira serviço pago, separado da API pública e gratuita.
