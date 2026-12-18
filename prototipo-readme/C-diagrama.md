> **PROTÓTIPO C, descartável.** Descreve a v2 pronta; nada disso roda ainda.

# Reinhold

A crypto security kit you run on your own machine. Started as a university project, rewritten from scratch. 🇧🇷 [Português](#)

```mermaid
flowchart LR
    U([Transaction]) --> M{{"1 · Engine<br/>refuses"}}
    M -->|valid| D[("2 · Database<br/>re-checks")]
    M -.->|"unbalanced, negative,<br/>replayed: refused"| X((✗))
    D --> H["3 · Hash chain<br/>exposes tampering"]
    H --> P["Proof of reserves<br/>ML-DSA + SLH-DSA"]
    P --> C([Each client verifies<br/>their own balance])
```

| Layer | Stops | Proven by |
|---|---|---|
| 1. Engine refuses | Unbalanced transactions, overdrafts, replays, values over an asset's cap | Attack tests on every commit |
| 2. Database re-checks | A bug in the engine, a bad migration | The same attacks sent straight to PGlite and PostgreSQL |
| 3. Hash chain exposes | The operator rewriting history to lie to clients | An independent verifier and a tip signed outside the database |

**Five real collapses (FTX, Flexcoin, QuadrigaCX, Mt. Gox, Bitcoin 2010) are replayed as tests. Each one must fail.** [See them →](#)

```bash
npm ci && npm test   # no server, no Docker
```

[![attack tests](https://img.shields.io/badge/attack_tests-passing-brightgreen)](#) [![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/Bossmann007/Reinhold/badge)](https://scorecard.dev/viewer/?uri=github.com/Bossmann007/Reinhold) · [Threat model](../THREAT_MODEL.md) · [Security](../SECURITY.md) · Apache-2.0

> The custodian is a demo: clients, keys and blockchain are simulated. It is not real custody or a financial service. The proof does not cover off-ledger debts, lent assets, or clients who never check.
