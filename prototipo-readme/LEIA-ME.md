# Protótipo do README (#11): descartável, não vai para a main

Três versões bem diferentes da primeira tela do README. Cada uma descreve a v2 **pronta**, como se o código já existisse. Hoje nada disso roda; os comandos, a saída de terminal e os selos de teste são de mentira, só para dar a forma. Os casos reais aparecem sem números, porque as cifras ainda não foram conferidas na fonte.

| Versão | Ângulo | Primeira tela | O que o leitor lembra | Idioma | Origem acadêmica |
|---|---|---|---|---|---|
| [A](A-problema-primeiro.md) | Começa pelo problema | Colapsos reais e uma tabela "golpe → teste" com status do CI | "Cada colapso real vira um teste que falha se o Reinhold aceitar" | PT e EN lado a lado, frase a frase | Seção no fim |
| [B](B-demonstracao.md) | Começa por uma demonstração | Um terminal tentando o golpe da Flexcoin e o banco recusando | "Tentei quebrar e ele recusou" | Português; inglês em outro arquivo | Dentro de um bloco recolhido |
| [C](C-diagrama.md) | Começa pelo diagrama | Fluxo das três camadas (motor, banco, cadeia), a prova assinada e o cliente conferindo | "Três camadas: recusa, confere, expõe" | Inglês primeiro; português em outro arquivo | Uma linha logo abaixo do título |

## Como julgar (o teste dos 2 minutos)

Mostre uma versão por 2 minutos a alguém que não conhece o projeto, de preferência alguém de cibersegurança ou da sua rede de cripto. Depois peça para essa pessoa explicar, sem olhar:

1. o que o Reinhold é;
2. por que ele é diferente de um ledger comum;
3. como ela confirmaria que funciona.

A versão vencedora é a que gera as três respostas certas. A resposta mais útil costuma ser "quero o topo da B com a tabela da A".
