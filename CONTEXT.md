# Reinhold

Showcase de segurança de código aberto sobre custódia de cripto: o ledger da custodiante, a prova de reservas e o rastreio de fundos na blockchain. Glossário da v2. O curso é só fonte de regras (ADR 0006); nada dele é copiado.

## Language

### Motor

**Motor**:
O ledger de partida dobrada com as suas garantias, sem assumir quem é o dono das contas.
_Avoid_: core, engine, sistema

**Ativo**:
Uma moeda ou token que o motor registra (por exemplo BTC ou USDC), com as suas casas decimais.
_Avoid_: asset, criptomoeda

**Casas decimais**:
Quantas casas depois da vírgula um ativo admite. Um valor com mais casas é recusado, nunca arredondado.
_Avoid_: precisão, decimals, escala

**Transação**:
Um fato contábil gravado de uma vez, com pelo menos dois lançamentos que somam zero em cada ativo.
_Avoid_: operação, movimento

**Lançamento**:
Uma linha de uma transação: uma conta, um ativo e um valor. Nunca é alterado nem apagado.
_Avoid_: entrada, item

**Estorno**:
Uma transação nova que anula outra. É a única forma de corrigir um lançamento.
_Avoid_: correção, ajuste, rollback

**Cadeia de hashes**:
Sequência de elos em que o hash de cada um inclui o hash anterior e o algoritmo usado, calculada pelo motor.
_Avoid_: blockchain, log

**Ponta da cadeia**:
O último hash da cadeia. Só expõe adulteração se ficar assinada fora do banco.
_Avoid_: cabeça, head, topo

**Elo**:
Uma posição da cadeia de hashes: o primeiro elo, um cadastro de ativo, um cadastro de conta, uma transação ou uma anotação.
_Avoid_: bloco, nó, registro da cadeia

**Primeiro elo**:
O elo que abre a cadeia de um ledger e carrega o identificador sorteado dela. Não tem hash anterior.
_Avoid_: bloco gênese, elo zero

**Anotação**:
Elo que registra um fato do cenário sem mover valor, como a montagem de um saque. Não tem lançamentos.
_Avoid_: evento, log, transação vazia

**Registro do cenário**:
Os dados que dizem o que uma conta, um ativo, uma transação ou uma anotação significa no cenário, como o cliente da conta ou a saída on-chain do depósito. Entra no elo, e o motor não o interpreta.
_Avoid_: metadados, anexo, payload

**Forma canônica**:
A única escrita aceita de um valor, texto ou data. Outra escrita do mesmo dado é recusada, para que o mesmo fato dê sempre o mesmo hash.
_Avoid_: normalização, formato padrão

**Verificador**:
Programa independente do motor que recalcula a cadeia a partir dos dados e diz se ela bate com as pontas assinadas de toda a série de provas.
_Avoid_: auditor, validador

**Verificador do cliente**:
Página estática, separada do motor e do cenário, em que o cliente confere sozinho a prova de reservas e a própria inclusão. Nada do que ele escolhe sai do navegador.
_Avoid_: auditor, app do cliente

**Catálogo de recusas**:
Lista que liga cada recusa a um código estável (como `R0002`), ao erro do motor e ao erro do banco, com o nome da restrição ou do trigger.
_Avoid_: lista de erros, error codes

**Saldo**:
A soma dos lançamentos de uma conta.
_Avoid_: balanço, total da conta

**Conta nunca negativa**:
Conta cujo saldo o motor não deixa ficar abaixo de zero, como o saldo disponível de um cliente.
_Avoid_: conta com limite, saldo protegido

**Teste de ataque**:
Teste que tenta quebrar uma regra e só passa se o Reinhold recusar ou acusar a tentativa com o erro esperado.
_Avoid_: teste negativo, pentest

**Semente de dados**:
Número que gera sempre os mesmos dados sintéticos, para que uma falha se reproduza em qualquer máquina. Não tem relação com a frase-semente.
_Avoid_: seed, semente aleatória

**Fronteira de confiança**:
Ponto em que dados ou comandos passam de quem controla um lado para quem controla o outro, como do motor para o banco.
_Avoid_: perímetro, borda

**Modelo de ameaça**:
Lista das ameaças em cada fronteira de confiança, com a regra que cobre cada uma, o teste que a prova ou a declaração de que fica fora.
_Avoid_: análise de risco, threat model

**Papel do banco**:
Identidade de conexão do PostgreSQL com direitos definidos: `reinhold_dono` cria e migra o esquema; `reinhold_motor` é com quem o motor se conecta, sem poder alterar lançamentos nem desligar triggers.
_Avoid_: perfil, login, role

**Operador**:
Quem roda o Reinhold e registra transações. Aparece na cadeia só como um pseudônimo configurado na instalação.
_Avoid_: admin, responsável

**Trilha de auditoria**:
O registro de quando, por quem e a partir de qual pedido cada transação foi gravada. Na v2 é a própria cadeia de hashes, sem registro separado.
_Avoid_: log de auditoria, audit log

**Escala de referência**:
O volume em que o desempenho é medido e publicado: 100 mil transações e 10 mil clientes. Não é um alvo.
_Avoid_: meta, benchmark, carga

**Cenário**:
Uma forma de usar o motor: o da custodiante (contas de clientes, prova de reservas) ou o pessoal (as carteiras da própria pessoa).
_Avoid_: modo, versão

### Custódia

**Ledger**:
Os registros da própria custodiante sobre quanto deve a cada cliente, em partida dobrada.
_Avoid_: carteira, banco de dados

**Prova de reservas**:
Comparação publicada entre o que a custodiante deve aos clientes e o que ela controla on-chain.
_Avoid_: auditoria

**Cliente**:
Quem tem cripto guardado pela custodiante, conhecido só por um identificador opaco, sem nome nem documento.
_Avoid_: usuário, titular, correntista

**Captura**:
O estado das dívidas e do saldo on-chain numa mesma altura de bloco, que dá origem a uma prova de reservas.
_Avoid_: snapshot, foto, fechamento

**Folha**:
A parte da árvore da prova que representa um pedaço do saldo de um cliente numa captura, protegida por um nonce secreto.
_Avoid_: leaf, registro do cliente

**Prova de inclusão**:
O que um cliente recebe para conferir sozinho que o seu saldo entrou na raiz publicada e que o total não foi diminuído.
_Avoid_: comprovante, recibo

**Prova de controle**:
Mensagem assinada com a chave de cada endereço da carteira, mostrando que a custodiante controla aquele saldo on-chain.
_Avoid_: prova de posse, prova de propriedade

**Série de provas**:
A sequência de provas de reservas publicadas, em que cada uma contém o hash da anterior.
_Avoid_: histórico, arquivo

**Teto do ativo**:
O maior valor que um ativo admite num lançamento; acima dele, o valor é recusado.
_Avoid_: limite, máximo

**Divisão do saldo**:
O corte do saldo de um cliente em até 8 folhas, em pontos sorteados por igual, para que o vizinho na árvore aprenda menos sobre o total. Não esconde tudo.
_Avoid_: fatiamento, split

**Carimbo**:
Prova, ancorada no Bitcoin, de que o pacote da prova de reservas existia até uma data. Não prova que todos viram o mesmo pacote.
_Avoid_: assinatura, timestamp

**Saída**:
Arquivo que o Reinhold gera a partir do ledger da custodiante para um órgão ou para o contador. A pessoa revisa e envia; o Reinhold não transmite.
_Avoid_: relatório, exportação, envio

**Complemento**:
Arquivo separado do ledger com o que só a saída pede, como nome, CPF e valor em reais. Pode ser corrigido ou apagado.
_Avoid_: cadastro, dados do cliente

**Museu dos colapsos**:
Conjunto de testes de ataque, um por caso real de perda de fundos (colapso de custodiante ou falha de protocolo), cada um com a fonte e as regras que o impedem.
_Avoid_: hall da vergonha, casos famosos

**Depósito**:
Entrada on-chain de um ativo para um cliente. Vira saldo disponível só depois das confirmações exigidas para o ativo.
_Avoid_: aporte, recarga

**Saque**:
Saída on-chain de um ativo a pedido de um cliente, em duas etapas: retenção e depois confirmação ou liberação.
_Avoid_: retirada, resgate

**Retenção**:
Transação que move o valor do saque e a taxa de rede estimada do saldo disponível do cliente para o saldo em saque, enquanto o saque não termina.
_Avoid_: reserva, bloqueio, hold

**Montagem**:
O registro de que a saída de um saque foi montada, com as entradas on-chain que ela gasta, feito antes de transmitir. Um saque pode ter mais de uma, sempre com uma entrada comum a todas.
_Avoid_: envio, transmissão, broadcast

**Endereço de destino**:
O endereço on-chain para onde a custodiante registrou que pagaria um saque. Não prova que a saída pagou esse endereço.
_Avoid_: endereço do cliente, carteira do cliente

**Valor pedido**:
Quanto o cliente deve receber no endereço de destino, sem taxa. É gravado na retenção, e a saída que confirma o saque precisa valer exatamente isso.
_Avoid_: valor do saque, valor enviado, valor retido

**Pagamento solto**:
Saída da carteira que paga o destino de um saque, no ativo dele, e não é a confirmação conferida de outro saque.
_Avoid_: pagamento perdido, pagamento órfão

**Registro atrasado**:
Montagem gravada depois que a transação já confirmou, só para confirmar um saque pago sem registro.
_Avoid_: montagem retroativa, correção

**Confirmação do saque**:
Transação que encerra um saque enviado: tira a retenção do saldo em saque, desconta da carteira o valor enviado com a taxa real e devolve a sobra ao saldo disponível.
_Avoid_: liquidação, baixa

**Liberação**:
Transação que devolve ao saldo disponível a retenção de um saque que não foi concluído. Se houve montagem, só vale quando nenhuma delas pode mais confirmar.
_Avoid_: cancelamento, estorno

### Autocustódia

**Autocustódia**:
O próprio cliente guarda as chaves do seu cripto, sem custodiante.
_Avoid_: self-custody, carteira própria

**Frase-semente**:
Sequência de palavras (BIP39) da qual saem todas as chaves de uma carteira.
_Avoid_: seed, mnemônico, palavras de recuperação

**Registro**:
O programa local que guarda as operações das carteiras da pessoa, lidas da blockchain, e o que ela explica sobre cada uma. Aceita chave pública estendida, nunca chave privada nem frase-semente.
_Avoid_: ledger, extrato, carteira

**Operação da declaração**:
Uma entrada, uma saída ou uma transferência entre carteiras próprias, como a DeCripto a conta. Uma transação da blockchain pode ter várias. "Operação" sozinha não é sinônimo de Transação.
_Avoid_: transação, lançamento

**Declaração**:
O arquivo da DeCripto e o resumo que o Reinhold monta com as operações do mês. A pessoa decide se envia.
_Avoid_: imposto, envio

**Aviso**:
Lembrete de conferir o mês e o prazo. Fala só da soma que o Reinhold vê; quem decide se declara é a pessoa.
_Avoid_: alerta, cobrança

### Forense

**Rastreio**:
Seguir fundos pela blockchain pública, de endereço em endereço, para descobrir para onde foram.
_Avoid_: tracking, monitoramento

**Etiqueta**:
Atribuição de um endereço ou de uma transação a um dono ou categoria conhecida (corretora, golpe, mixer).
_Avoid_: tag, label, rótulo

**Prova da etiqueta**:
O link, o trecho e a data que sustentam uma etiqueta, para qualquer pessoa conferir. Etiqueta sem prova não entra.
_Avoid_: fonte, referência, evidência

**Base de etiquetas**:
O conjunto aberto de etiquetas, publicado em arquivos versionados e assinados, sob a ODbL.
_Avoid_: banco de labels, dataset

**Análise de meme coin**:
Busca de sinais de golpe num token (rug pull, honeypot, concentração de carteiras) como ponto de partida de um rastreio.
_Avoid_: lançamento de token
