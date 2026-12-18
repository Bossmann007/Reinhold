> **PROTÓTIPO A, descartável.** Descreve a v2 pronta; nada disso roda ainda.

# Reinhold

[![testes de ataque](https://img.shields.io/badge/testes_de_ataque-passando-brightgreen)](#) [![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/Bossmann007/Reinhold/badge)](https://scorecard.dev/viewer/?uri=github.com/Bossmann007/Reinhold) ![licença](https://img.shields.io/badge/licen%C3%A7a-Apache--2.0-blue)

**🇧🇷 Custodiantes de cripto quebraram por regras que o próprio sistema deixou passar. O Reinhold transforma cada um desses colapsos num teste que falha se ele aceitar o golpe.**
**🇬🇧 Crypto custodians collapsed because their own systems let a broken rule through. Reinhold turns each of those collapses into a test that fails if it accepts the attack.**

| Colapso real / Real collapse | O que deixaram passar / What got through | O que o Reinhold faz / What Reinhold does | Teste / Test |
|---|---|---|---|
| FTX | Uma conta marcada para poder ficar negativa | A regra "nunca negativa" não muda depois de criada / The "never negative" rule cannot be changed after creation | ✅ |
| Flexcoin | Dois saques ao mesmo tempo contra o mesmo saldo / Two concurrent withdrawals on one balance | O banco recusa o segundo / The database refuses the second | ✅ |
| QuadrigaCX | Saldo sem dinheiro de verdade por trás / Balances with no real funds behind them | Depósito só existe ligado a uma saída on-chain / A deposit only exists if tied to an on-chain output | ✅ |
| Mt. Gox | Saque "perdido" e pago de novo / A "lost" withdrawal paid twice | Saque reconhecido pelas moedas que gasta, não pelo id / A withdrawal is matched by the coins it spends, not its id | ✅ |
| Bitcoin, 2010 | Um valor grande demais criou moedas do nada / An oversized value created coins from nothing | Cada ativo tem um teto / Every asset has a ceiling | ✅ |

```bash
npm ci && npm test
```

🇧🇷 Roda na sua máquina, sem servidor e sem Docker. / 🇬🇧 Runs on your machine, no server, no Docker.

---

## O que é / What it is

🇧🇷 Um motor de partida dobrada que impõe as próprias regras, expõe adulteração e publica prova de reservas assinada com criptografia pós-quântica. A primeira demonstração é uma custodiante fictícia.
🇬🇧 A double-entry engine that enforces its own rules, exposes tampering and publishes post-quantum-signed proof of reserves. It is first demonstrated with a fictional custodian.

## O que a prova não garante / What the proof does not guarantee

- 🇧🇷 dívidas fora do ledger · ativos emprestados · que o dinheiro continue lá amanhã · quem não confere a própria inclusão
- 🇬🇧 debts off the ledger · lent assets · that the funds are still there tomorrow · anyone who doesn't check their own inclusion

## Aviso / Notice

🇧🇷 A custodiante é uma demonstração com clientes, chaves e blockchain simulados. Não é custódia real nem serviço financeiro.
🇬🇧 The custodian is a demo with simulated clients, keys and blockchain. It is not real custody or a financial service.

## Origem / Origin

🇧🇷 Nasceu de um trabalho de faculdade ([Sledger](https://github.com/Bossmann007/Sledger)) e foi reescrito do zero. Feito com IA, declarada; cada decisão está em [docs/adr/](../docs/adr/).
🇬🇧 Started as a university project and was rewritten from scratch. Built with declared AI assistance; every decision is in [docs/adr/](../docs/adr/).
