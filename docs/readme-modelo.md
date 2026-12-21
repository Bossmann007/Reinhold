# Modelo do README da v2 (#11)

O README final segue este modelo quando a demonstração existir. Até lá, o README da main continua dizendo que o projeto está em planejamento. O Enzo decidiu em 18/12/2026, a partir do protótipo (commit `f64a11c`): **o topo da versão B (demonstração) com a tabela da versão A (problema primeiro)**.

Regras do modelo:
- **Primeira tela:** gancho, aviso de que a custodiante é demonstração, terminal com um golpe real sendo recusado e tabela de casos reais. Instalação e arquitetura vêm depois.
- **O que o leitor lembra:** "tentei quebrar e ele recusou; cada caso real é um teste que só passa se o golpe for recusado".
- **Idioma:** `README.md` em português, com link no topo para um `README.en.md` com o mesmo conteúdo em inglês.
- **Origem acadêmica:** num bloco recolhido no fim, junto com o uso declarado de IA.
- **Antes de publicar:**
  - a saída do terminal é copiada de uma execução real;
  - cada caso da tabela tem a fonte conferida (ADR 0013), e números só entram depois disso;
  - a coluna "Teste" vira link para o teste de cada caso, com o selo do CI (ADR 0014).
- **Comando do exemplo:** `atacar` foi decidido no ADR 0019. A corrida da Flexcoin usa duas conexões, então só roda com um PostgreSQL configurado; sem ele, o comando roda os dois saques em sequência e diz isso na saída. A saída mostra a camada que de fato recusou.
- **Caminhos:** os links abaixo são relativos a `docs/` e mudam quando o texto for para a raiz.
- **Teste dos 2 minutos:** alguém de fora lê por 2 minutos e depois explica, sem olhar:
  - o que o Reinhold é;
  - por que ele é diferente de um ledger comum;
  - como confirmaria que funciona.

---

# Reinhold

**Tente roubar a sua própria custodiante.** 🇬🇧 English: `README.en.md`

> A custodiante é uma demonstração: clientes, chaves e blockchain são simulados. Não é custódia real nem serviço financeiro.

```console
$ npm run atacar -- flexcoin      # ilustrativo; com REINHOLD_PG_URL apontando para um PostgreSQL

  Caso: dois saques ao mesmo tempo contra o mesmo saldo (Flexcoin, 2014)

  cliente c-7f3a          saldo disponível   1,00000000 BTC
  saque 1 (conexão 1)     0,60000000 BTC + taxa 0,00010000   → aceito
  saque 2 (conexão 2)     0,60000000 BTC + taxa 0,00010000   → passou pelo motor: leu o saldo antes do saque 1 gravar
                                                             → RECUSADO pelo banco ao gravar: conta nunca negativa (R0001)

  ✔ O golpe não passou: o motor foi enganado pela corrida, e o banco recusou.
```

O Reinhold é um ledger que **recusa** o que está errado, **confere de novo** no banco e **expõe** adulteração, até a feita pelo dono do banco, com as pontas da cadeia de hashes assinadas fora dele, uma a cada prova de reservas, e conferidas em série. Cada caso abaixo aconteceu de verdade (colapsos de custodiante e uma falha do próprio Bitcoin) e virou um teste de ataque. Ele roda a cada push e PR e só passa se o Reinhold recusar o golpe.

| Caso real | O que falhou | O que o Reinhold faz | Teste |
|---|---|---|---|
| FTX | Uma conta marcada para poder ficar negativa | A regra "nunca negativa" não muda depois que a conta é criada | (link) |
| Flexcoin | Dois saques ao mesmo tempo contra o mesmo saldo | O banco trava a conta e recusa o segundo, mesmo quando o motor deixa passar | (link) |
| QuadrigaCX | Saldo sem dinheiro de verdade por trás | Cada depósito fica ligado a uma saída on-chain, creditada uma vez só | (link) |
| Mt. Gox | Saque dado como "perdido" e pago de novo (explicação alegada pela Mt. Gox) | O saque é reconhecido pelas moedas que gasta, não pelo identificador; a prova de reservas mostraria a falta | (link) |
| Bitcoin, 2010 | Um valor grande demais criou moedas do nada | Cada ativo tem um teto | (link) |

- **Roda na sua máquina:** `npm ci && npm test`, sem servidor e sem Docker.
- **Desempenho medido, sem promessa:** tabela com as medições e as condições de cada uma (link; ADR 0021).
- **Prova de reservas que o cliente confere sozinho,** assinada com criptografia pós-quântica (ML-DSA e SLH-DSA).
- **Testado por ataque no CI:**
  - selo dos testes;
  - [modelo de ameaça](../THREAT_MODEL.md). Outro programa na mesma máquina escrevendo no banco fica fora do escopo;
  - [![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/Bossmann007/Reinhold/badge)](https://scorecard.dev/viewer/?uri=github.com/Bossmann007/Reinhold). O Scorecard pode contar a revisão por agente como revisão, mas ela não é revisão humana independente.

<details>
<summary>O que a prova de reservas não garante</summary>

Dívidas fora do ledger, ativos emprestados ou com ônus, que o dinheiro continue lá amanhã, a segurança de chaves reais (a demonstração não tem nenhuma) e a inclusão de quem não confere.
</details>

<details>
<summary>De onde veio</summary>

Nasceu de um trabalho de faculdade ([Sledger](https://github.com/Bossmann007/Sledger/tree/d6cbe82)) e foi reescrito do zero. Escrito com ajuda de IA, de forma declarada; cada decisão está em [docs/adr/](adr/).
</details>
