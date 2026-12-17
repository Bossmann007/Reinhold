# Reinhold

Showcase de segurança de código aberto sobre custódia de cripto: o ledger da custodiante, a prova de reservas e o rastreio de fundos na blockchain. Glossário da v2. O curso é só fonte de regras (ADR 0006); nada dele é copiado.

## Language

### Motor

**Motor**:
O ledger de partida dobrada com as suas garantias, sem assumir quem é o dono das contas.
_Avoid_: core, engine, sistema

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

### Autocustódia

**Autocustódia**:
O próprio cliente guarda as chaves do seu cripto, sem custodiante.
_Avoid_: self-custody, carteira própria

**Frase-semente**:
Sequência de palavras (BIP39) da qual saem todas as chaves de uma carteira.
_Avoid_: seed, mnemônico, palavras de recuperação

### Forense

**Rastreio**:
Seguir fundos pela blockchain pública, de endereço em endereço, para descobrir para onde foram.
_Avoid_: tracking, monitoramento

**Etiqueta**:
Atribuição de um endereço a um dono ou categoria conhecida (corretora, golpe, mixer).
_Avoid_: tag, label, rótulo

**Análise de meme coin**:
Busca de sinais de golpe num token (rug pull, honeypot, concentração de carteiras) como ponto de partida de um rastreio.
_Avoid_: lançamento de token
