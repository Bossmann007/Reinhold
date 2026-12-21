# Desempenho: medir e publicar, sem prometer alvo

A v2 é uma demonstração local, não um serviço de produção. Ela mostra números medidos de forma reproduzível, mas não promete um alvo de transações por segundo. Negação de serviço por volume continua fora do escopo (THREAT_MODEL.md).

- **Comando `reinhold medir`** (atalho `npm run medir`, ADR 0018): com semente fixa (ADR 0014), mede no PGlite e no PostgreSQL:
  - transações gravadas por segundo, com o esquema completo: travas, triggers e cadeia de hashes;
  - tempo para o verificador recalcular a cadeia e conferir os saldos;
  - tempo para gerar e assinar a prova de reservas.
- **Escala de referência:** 100 mil transações e 10 mil clientes. Isso cobre a demonstração com folga e cabe num notebook. Ainda não foi medida: a medição inicial abaixo usa 10 mil transações e cerca de 1.000 contas.
- **Condições declaradas em cada número:** PGlite em memória ou com pasta de dados, PostgreSQL com ou sem `fsync`, máquina, sistema operacional, versões e data. Sem isso, os números dos dois bancos não se comparam.
- **Onde publicar:** uma tabela em `docs/`, com várias execuções e a faixa entre elas, não um número só. O README liga para ela numa linha da lista abaixo da tabela de casos, fora da primeira tela.
- **No CI:** roda uma versão pequena do `medir`, só para garantir que ele funciona. Não há limite de tempo que reprove o CI, porque a máquina do Actions varia e o teste ficaria instável.

Medição inicial (teste descartável; 4 núcleos Xeon a 2,3 GHz, Node 22, PGlite 0.6.3, PostgreSQL 16.15; 4 execuções no total, duas do autor e duas da revisão):
- **Mede menos que o esquema completo:** só o esquema do ADR 0016, sem a cadeia de hashes e sem os triggers do ADR 0009 e do ADR 0017; uma transação de 2 lançamentos por vez; PGlite em memória; PostgreSQL com `fsync` ligado e como superusuário. O esquema completo vai ser mais lento.
- PGlite: de 3.300 a 4.600 transações por segundo.
- PostgreSQL: de 3.900 a 5.700 transações por segundo.
- A variação entre execuções na mesma máquina chegou a cerca de 30%.
- Uma consulta SQL que compara saldo guardado e soma dos lançamentos em cerca de 1.000 contas levou de 4 a 8 ms. Recalcular a cadeia ainda não foi medido.
- Assinaturas da prova (medidas na pesquisa da #9, `@noble/post-quantum` 0.8.0): ML-DSA-65 em cerca de 1,3 ms e SLH-DSA-SHA2-128s em cerca de 600 ms, uma vez por prova (`docs/research/proof-of-reserves-publication.md`).

Rejeitados:
- Um alvo como "10 mil transações por segundo", porque viraria otimização sem função na demonstração.
- Limite de tempo no CI, porque o resultado dependeria da máquina.
- Não medir nada, porque um recrutador pergunta "aguenta quanto?", e a resposta precisa ser um número reproduzível.

Consequências:
- A escala de referência vira um caso no gerador de dados por semente.
- Se um número piorar muito entre medições publicadas, isso aparece na tabela, não no CI.
- A linha "volume" do THREAT_MODEL.md passa a citar este ADR.
- Entra no glossário "Escala de referência".

Emendado pelo [ADR 0027](0027-formato-da-cadeia.md) (21/12/2026): a trava na ponta põe as gravações em fila, com o custo medido lá.
