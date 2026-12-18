# Modelo do README da v2 (#11)

O README final segue este modelo quando a demonstração existir. Até lá, o README da main continua dizendo que o projeto está em planejamento: o terminal abaixo é ilustrativo, e o comando `atacar` ainda não existe. Decidido pelo Enzo em 18/12/2026, a partir do protótipo: **o topo da versão B (demonstração) com a tabela da versão A (problema primeiro)**.

Regras do modelo:
- **Primeira tela:** o gancho, o terminal com um golpe real sendo recusado e a tabela de colapsos. Nada de instalação ou arquitetura antes disso.
- **O que o leitor lembra:** "tentei quebrar e ele recusou; cada colapso real é um teste que precisa falhar".
- **Idioma:** o `README.md` em português, com link no topo para um `README.en.md` com o mesmo conteúdo em inglês.
- **Origem acadêmica:** num bloco recolhido no fim, junto com o uso declarado de IA.
- **Antes de publicar:** a saída do terminal precisa ser copiada de uma execução real, e cada caso da tabela precisa ter a fonte conferida (ADR 0013). Os números só entram depois de conferidos.
- **Teste dos 2 minutos:** alguém de fora lê por 2 minutos e depois explica, sem olhar, o que o Reinhold é, por que é diferente de um ledger comum e como confirmaria que funciona.

---

# Reinhold

**Tente roubar a sua própria custodiante.** 🇬🇧 English: `README.en.md`

```console
$ npx reinhold atacar flexcoin

  Golpe: dois saques ao mesmo tempo contra o mesmo saldo (Flexcoin, 2014)

  cliente c-7f3a   saldo disponível   1,00000000 BTC
  saque 1          1,00000000 BTC     → aceito
  saque 2          1,00000000 BTC     → RECUSADO pelo motor: conta nunca negativa
  saque 2 direto no banco             → RECUSADO pelo banco no COMMIT

  ✔ O golpe não passou. 2 de 2 camadas recusaram.
```

O Reinhold é um ledger que **recusa** o que está errado, **confere de novo** no banco e **expõe** quem mexe por fora. Cada golpe abaixo aconteceu de verdade e virou um teste que roda a cada commit e precisa falhar.

| Colapso real | O que o sistema deixou passar | O que o Reinhold faz | Teste |
|---|---|---|---|
| FTX | Uma conta marcada para poder ficar negativa | A regra "nunca negativa" não muda depois que a conta é criada | ✅ |
| Flexcoin | Dois saques ao mesmo tempo contra o mesmo saldo | O banco recusa o segundo | ✅ |
| QuadrigaCX | Saldo sem dinheiro de verdade por trás | Depósito só existe ligado a uma saída on-chain | ✅ |
| Mt. Gox | Saque "perdido" e pago de novo | Saque reconhecido pelas moedas que gasta, não pelo identificador | ✅ |
| Bitcoin, 2010 | Um valor grande demais criou moedas do nada | Cada ativo tem um teto | ✅ |

- **Roda na sua máquina:** `npm ci && npm test`, sem servidor e sem Docker.
- **Prova de reservas que o cliente confere sozinho,** assinada com criptografia pós-quântica (ML-DSA e SLH-DSA).
- **Testado por ataque no CI:** selo dos testes · [modelo de ameaça](../THREAT_MODEL.md) · [![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/Bossmann007/Reinhold/badge)](https://scorecard.dev/viewer/?uri=github.com/Bossmann007/Reinhold)

> A custodiante é uma demonstração: clientes, chaves e blockchain são simulados. Não é custódia real nem serviço financeiro.

<details>
<summary>O que a prova de reservas não garante</summary>

Dívidas fora do ledger, ativos emprestados ou com ônus, que o dinheiro continue lá amanhã, e a inclusão de quem não confere.
</details>

<details>
<summary>De onde veio</summary>

Nasceu de um trabalho de faculdade ([Sledger](https://github.com/Bossmann007/Sledger)) e foi reescrito do zero. Feito com IA, declarada; cada decisão está em [docs/adr/](adr/).
</details>
