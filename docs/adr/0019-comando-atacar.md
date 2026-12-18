# Comando de demonstração: `reinhold atacar <caso>`

O README abre com um golpe real sendo recusado (docs/readme-modelo.md). Quem clona precisa conseguir reproduzir esse terminal, e ele não pode ser uma encenação separada dos testes.

- **Nome:** `reinhold atacar <caso>`, com o apelido `attack`, e o atalho `npm run atacar -- <caso>` (ADR 0018).
  - Os casos são as pastas do museu dos colapsos (ADR 0014): `ftx`, `flexcoin`, `quadrigacx`, `mt-gox` e `bitcoin-2010`.
  - Com `--todos` (`--all`), roda todos.
- **Mesma fonte que os testes:**
  - Cada caso é um módulo na pasta do museu. Ele roda a tentativa e devolve um resultado estruturado: cada passo, se foi aceito ou recusado, a camada que recusou, o código do catálogo (ADR 0018) e o nome da restrição ou do trigger.
  - O teste de ataque confere esse resultado, e o `atacar` só o imprime no idioma escolhido. Se o teste passa, a demonstração mostra o que o teste viu.
- **O que mostra:**
  - Primeiro, as camadas que se aplicam ao caso (ADR 0009). A corrida da Flexcoin passa pelo motor e pelo banco; a falta de reservas da Mt. Gox só aparece no verificador.
  - Depois, cada tentativa com a camada que **de fato** recusou. O texto nunca diz que uma camada recusou se não foi ela.
  - Nos casos da prova de reservas, mostra o verificador acusando.
- **Sem PostgreSQL (padrão):**
  - Roda num PGlite em memória, que é apagado no fim.
  - O caso Flexcoin roda os dois saques em sequência. O motor recusa o segundo, porque já vê o saldo gravado, e a mesma tentativa direto no banco é recusada pelo `CHECK` da conta.
  - A saída diz que não houve corrida e aponta para a variante com PostgreSQL. Essa variante sequencial também é um teste, que roda em qualquer máquina.
- **Com PostgreSQL:**
  - Recebe o endereço pela mesma variável dos testes (ADR 0014), que este ADR chama de `REINHOLD_PG_URL`. O endereço nunca é impresso.
  - Cria um banco temporário com o prefixo `reinhold_atacar_` e dois papéis como os do ADR 0020, com o mesmo prefixo e um sufixo aleatório. Os papéis valem para o servidor inteiro, não só para um banco, e o sufixo evita colidir com um Reinhold instalado ou com outra execução em paralelo.
  - O endereço precisa ter os direitos CREATEDB e CREATEROLE.
  - No fim apaga o banco e depois os papéis, mesmo se der erro.
  - Na Flexcoin, as duas conexões esperam numa barreira até ambas terem lido o saldo, e só então gravam. Assim a corrida acontece sempre, não por sorte.
  - Nessa corrida o motor não recusa: as duas conexões leram o saldo antes de qualquer gravação. Quem recusa é o banco, já na gravação do segundo saque, no `CHECK` da conta, depois de esperar a trava da conta (ADR 0016). A saída mostra exatamente isso.
- **Não publica no npm:** roda a partir do repositório clonado. Publicar o pacote fica para depois da v2.

Rejeitados:
- Gravar a demonstração como GIF ou vídeo, porque ninguém consegue reproduzir e o conteúdo envelhece longe do código.
- Simular a corrida no PGlite com espera artificial, porque mostraria uma concorrência que não existe.
- Um roteiro de demonstração separado dos testes, porque os dois iam divergir.
- Mostrar "o motor e o banco recusaram" em todo caso, porque na corrida real o motor não recusa e a frase seria falsa.

Consequências:
- A saída do terminal no README é copiada de uma execução real do `atacar`, no PostgreSQL.
- O docs/readme-modelo.md muda junto com este ADR:
  - o comando deixa de ser proposta;
  - o exemplo da Flexcoin passa a mostrar o motor deixando passar e o banco recusando na gravação, não "no COMMIT";
  - a linha da Flexcoin na tabela passa a dizer que o banco recusa o segundo saque, mesmo quando o motor deixa passar.
- O `README.en.md` segue as mesmas mudanças quando existir.
