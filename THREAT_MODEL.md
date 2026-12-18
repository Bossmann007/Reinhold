# Modelo de ameaça / Threat model

🇬🇧 English summary at the end.

Uma página, a partir das fronteiras do [ADR 0009](docs/adr/0009-garantias-em-tres-camadas.md), passada pelas seis perguntas do STRIDE: falsificação (S), adulteração (T), repúdio (R), vazamento (I), negação de serviço (D) e elevação de privilégio (E). Cada linha aponta a regra que cobre a ameaça e o teste de ataque que a prova ([ADR 0014](docs/adr/0014-testes-de-ataque-e-comando-unico.md)), ou diz que a ameaça fica fora. O Reinhold ainda não tem código: as linhas descrevem o que foi decidido, não o que já roda.

## Fronteiras

1. **Pessoa → motor:** a chamada que grava uma transação.
2. **Motor → banco:** PGlite ou PostgreSQL ([ADR 0005](docs/adr/0005-pglite-e-postgresql.md)).
3. **Dono da máquina → arquivo do banco:** quem tem o arquivo é administrador dele.
4. **Custodiante → cliente:** a ponta da cadeia e o pacote da prova de reservas, publicados e conferidos pelo verificador ([ADR 0012](docs/adr/0012-prova-de-reservas.md)).
5. **Repositório e CI → quem clona:** a cadeia de suprimentos ([ADR 0015](docs/adr/0015-praticas-de-seguranca-do-repositorio.md)).

## Ameaças

| # | STRIDE | Fronteira | Ameaça | Coberta por | Prova ou declaração |
|---|---|---|---|---|---|
| 1 | T | 1, 2 | Transação desbalanceada, ou com menos de dois lançamentos | O motor recusa as duas; o trigger adiado confere a soma de novo no COMMIT (ADR 0009) | Teste de ataque pelo motor e direto no banco |
| 2 | T | 2 | Alterar ou apagar um lançamento | O motor não tem essa operação; trigger bloqueia UPDATE, DELETE e TRUNCATE (ADR 0009) | Teste de ataque direto no banco |
| 3 | T | 1, 2 | Valor com casas a mais, NaN, infinito ou acima do teto do ativo | Motor e `CHECK` (ADR 0010, regra C do ADR 0013) | Teste de ataque; caso Bitcoin 2010 no museu |
| 4 | E | 2 | Desligar "nunca negativa" de uma conta | Propriedade imutável; o banco bloqueia UPDATE (regra A do ADR 0013) | Teste de ataque; caso FTX no museu |
| 5 | T | 1 | Dois saques concorrentes deixando a conta negativa | Conta nunca negativa no motor e no banco (ADR 0011) | Teste com duas conexões no PostgreSQL; caso Flexcoin |
| 6 | S | 1 | Depósito creditado duas vezes, ou sem saída on-chain | Uma saída on-chain é creditada uma vez só (ADR 0011) | Teste de ataque; caso QuadrigaCX |
| 7 | S | 1 | Saque reapresentado com outro txid | O saque é reconhecido pelas entradas que gasta (regra B do ADR 0013) | Teste de ataque; caso Mt. Gox |
| 8 | R | 1 | Pedido repetido gerando dois efeitos | Chave única por pedido (regra D do ADR 0013) | Teste de ataque |
| 9 | T, R | 3, 4 | O dono reescreve a cadeia inteira no próprio banco e nega a versão anterior | A ponta é assinada fora do banco, e a série de provas liga cada pacote ao anterior (ADR 0009, ADR 0012) | O verificador acusa no CI |
| 10 | S, T | 4 | Prova com total diminuído, nó duplicado, nó interno como folha ou cliente fictício negativo | Árvore de soma com prefixos e sem nó duplicado (ADR 0012) | Testes de ataque da prova |
| 11 | S | 4 | Pacote de prova falsificado em nome da custodiante | Assinatura dupla ML-DSA-65 e SLH-DSA; as duas precisam valer (ADR 0012) | O verificador recusa assinatura inválida |
| 12 | I | 4 | A folha revela o saldo ou a identidade de outro cliente | Nonce por cliente e por captura, saldo dividido em várias folhas, identificador opaco (ADR 0011, ADR 0012) | Declarado; o formato da folha é revisável |
| 13 | I | 1, 2 | Frase-semente, chave privada ou passphrase gravada em banco ou log | A v2 não recebe nenhuma delas: autocustódia fica fora da v2 (ADR 0002, CLAUDE.md) | Declarado |
| 14 | T, E | 5 | Action ou pacote comprometido executando código no CI | Actions fixadas por hash, `npm ci` com lockfile, permissões mínimas, Dependabot, CodeQL (ADR 0015) | OpenSSF Scorecard |
| 15 | S | 5 | Artefato de release trocado | Atestado de build SLSA L2 na primeira release (ADR 0015) | Verificável com `gh attestation verify` |
| 16 | D | 1, 2 | Volume que trava o motor ou o banco | Fora da v2 por enquanto ("Volume", no mapa #1) | Declarado |
| 17 | T, E | 3 | Outro programa na máquina escrevendo no arquivo do banco | Fora do escopo: é papel do sistema operacional (ADR 0009) | Declarado no README |

## O que a prova de reservas não garante

Dívidas fora do ledger, ativos emprestados ou com ônus, que os fundos continuem lá no dia seguinte, a segurança de chaves reais (a demonstração não tem nenhuma) e a inclusão de quem não confere ([ADR 0012](docs/adr/0012-prova-de-reservas.md)).

## English summary

Threats are taken from the trust boundaries in ADR 0009 and run through STRIDE. Every tampering or spoofing threat on the engine and the database has a rule enforced by the engine and re-checked by the database, plus an attack test that must see the refusal (ADR 0014). Rewriting the whole chain inside one's own database is exposed by a tip signed outside it and by the chained series of proofs. Forged or doctored proofs of reserves are caught by the verifier: a sum tree with domain-separated hashes, and dual post-quantum signatures (ML-DSA-65 and SLH-DSA). Supply-chain threats are handled by hash-pinned actions, a lockfile, least-privilege tokens, Dependabot, CodeQL and, at the first release, SLSA L2 provenance. The following are out of scope and stated openly:
- another program on the same machine;
- denial of service through volume;
- seed phrases, which v2 never handles.

The project has no code yet, so this describes decisions, not running software.
