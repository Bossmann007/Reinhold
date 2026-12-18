> **PROTÓTIPO B, descartável.** Descreve a v2 pronta; nada disso roda ainda. A saída abaixo é inventada.

# Reinhold

**Tente roubar a sua própria custodiante.** 🇬🇧 [English](#)

```console
$ npx reinhold atacar flexcoin

  Golpe: dois saques ao mesmo tempo contra o mesmo saldo (Flexcoin, 2014)

  cliente c-7f3a   saldo disponível   1,00000000 BTC
  saque 1          1,00000000 BTC     → aceito
  saque 2          1,00000000 BTC     → RECUSADO pelo motor: conta nunca negativa
  saque 2 direto no banco             → RECUSADO pelo PostgreSQL no COMMIT

  ✔ O golpe não passou. 2 de 2 camadas recusaram.

$ npx reinhold atacar --todos
  ✔ ftx  ✔ flexcoin  ✔ quadrigacx  ✔ mt-gox  ✔ bitcoin-2010
```

O Reinhold é um ledger que **recusa** o que está errado, **confere de novo** no banco e **expõe** quem mexe por fora. Cada golpe acima aconteceu de verdade e virou um teste que roda a cada commit.

- **Roda na sua máquina.** `npm ci && npm test`, sem servidor e sem Docker.
- **Prova de reservas que o cliente confere sozinho,** assinada com criptografia pós-quântica (ML-DSA e SLH-DSA).
- **Testado por ataque no CI:** [ver os testes ✅](#) · [modelo de ameaça](../THREAT_MODEL.md) · [![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/Bossmann007/Reinhold/badge)](https://scorecard.dev/viewer/?uri=github.com/Bossmann007/Reinhold)

> A custodiante é uma demonstração: clientes, chaves e blockchain são simulados. Não é custódia real nem serviço financeiro.

<details>
<summary>O que a prova de reservas não garante</summary>

Dívidas fora do ledger, ativos emprestados, que o dinheiro continue lá amanhã, e a inclusão de quem não confere.
</details>

<details>
<summary>De onde veio</summary>

Nasceu de um trabalho de faculdade ([Sledger](https://github.com/Bossmann007/Sledger)) e foi reescrito do zero. Feito com IA, declarada; cada decisão está em [docs/adr/](../docs/adr/).
</details>
