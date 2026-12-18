# Política de segurança / Security policy

🇧🇷 [Português](#português) · 🇬🇧 [English](#english)

## Português

### Situação

O Reinhold está em planejamento e ainda não tem código nem release. Esta política vale para o que existe no repositório: documentos, configuração e workflows de CI. Ela passa a cobrir o código quando ele existir.

### Como reportar

Use o reporte privado de vulnerabilidade do GitHub: aba **Security**, botão **Report a vulnerability** em <https://github.com/Bossmann007/Reinhold/security/advisories/new>. Não abra issue pública para falha de segurança.

Inclua o que for possível:
- o que acontece e o que deveria acontecer;
- passos ou dados sintéticos para reproduzir;
- versão ou commit afetado;
- impacto que você enxerga.

Nunca envie frase-semente, chave privada, passphrase ou dado de cliente real, nem mesmo como exemplo.

### Prazos

- Confirmação de recebimento: até 7 dias.
- Avaliação inicial: até 14 dias.
- Divulgação coordenada: até 90 dias após o reporte, ou antes, se a correção sair e quem reportou concordar.
- Crédito público para quem reportou, se essa pessoa quiser.

### O que conta como falha

- O motor, o banco ou o cenário aceitarem algo que uma regra dos ADRs manda recusar.
- O verificador não acusar uma cadeia de hashes ou uma prova de reservas adulterada.
- Um workflow de CI com permissão a mais, dependência não fixada ou caminho para executar código de terceiros.
- Qualquer caminho que leve uma frase-semente, chave privada ou passphrase para servidor, log ou banco.

### O que não é falha do Reinhold

- Outro programa na mesma máquina escrevendo no arquivo do banco. Isso é papel do sistema operacional (ADR 0009).
- A custodiante da demonstração não ser custódia real. Ela usa clientes fictícios, chaves geradas na hora e cadeia simulada (ADR 0012).
- A nota do check Code-Review do OpenSSF Scorecard. O repositório tem uma só pessoa mantenedora, e a revisão é feita por agente, não por outra pessoa (ADR 0015).

O modelo de ameaça completo está em [THREAT_MODEL.md](THREAT_MODEL.md).

## English

### Status

Reinhold is in the planning stage and has no code or release yet. This policy covers what the repository holds today: documents, configuration and CI workflows. It will cover the code once there is code.

### How to report

Use GitHub private vulnerability reporting: the **Security** tab, **Report a vulnerability**, at <https://github.com/Bossmann007/Reinhold/security/advisories/new>. Do not open a public issue for a security flaw.

Include what you can:
- what happens and what should happen;
- steps or synthetic data to reproduce it;
- the affected version or commit;
- the impact you see.

Never send a seed phrase, private key, passphrase or real customer data, not even as an example.

### Timelines

- Acknowledgement: within 7 days.
- Initial assessment: within 14 days.
- Coordinated disclosure: within 90 days of the report, or earlier if a fix ships and the reporter agrees.
- Public credit for the reporter, if they want it.

### In scope

- The engine, the database or the scenario accepting something an ADR rule says must be refused.
- The verifier failing to flag a tampered hash chain or proof of reserves.
- A CI workflow with excess permissions, an unpinned dependency or a path to run third-party code.
- Any path that takes a seed phrase, private key or passphrase to a server, log or database.

### Out of scope

- Another program on the same machine writing to the database file. That is the operating system's job (ADR 0009).
- The demo custodian not being real custody. It uses fictional clients, keys generated on the fly and a simulated chain (ADR 0012).
- The OpenSSF Scorecard Code-Review score. The repository has a single maintainer, and reviews are done by an agent, not by another person (ADR 0015).

The full threat model is in [THREAT_MODEL.md](THREAT_MODEL.md).
