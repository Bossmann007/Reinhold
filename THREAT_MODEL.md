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
| 1 | T | 1, 2 | Transação desbalanceada | O motor recusa; o trigger adiado confere a soma de novo no COMMIT (ADR 0009) | Teste de ataque pelo motor e direto no banco |
| 2 | T | 1 | Transação com menos de dois lançamentos | O motor recusa, pelo formato da chamada (ADR 0009); o banco recusa elo sem lançamento, e um lançamento só não soma zero (ADR 0027) | Teste de ataque pelo motor e direto no banco |
| 3 | T | 2 | Alterar ou apagar um lançamento | O motor não tem essa operação; trigger bloqueia UPDATE, DELETE e TRUNCATE (ADR 0009); no PostgreSQL, o papel do motor nem tem esses direitos (ADR 0020) | Teste de ataque direto no banco |
| 4 | T | 1, 2 | Valor com casas a mais, NaN, infinito ou acima do teto do ativo; lançamento de valor zero | Motor e `CHECK` (ADR 0010, regra C do ADR 0013, ADR 0027) | Teste de ataque; caso Bitcoin 2010 no museu |
| 5 | E | 2 | Desligar "nunca negativa" de uma conta | Propriedade imutável; o banco bloqueia UPDATE (regra A do ADR 0013) | Teste de ataque; caso FTX no museu |
| 6 | T | 1 | Dois saques concorrentes deixando a conta negativa | Conta nunca negativa no motor e no banco; na corrida real quem recusa é o `CHECK` da conta, depois da trava (ADR 0011, ADR 0016) | Teste com duas conexões no PostgreSQL; caso Flexcoin |
| 7 | S | 1 | Depósito creditado duas vezes, ou sem saída on-chain | Uma saída on-chain é creditada uma vez só (ADR 0011), com uma escrita só aceita para ela (ADR 0027) | Teste de ataque; caso QuadrigaCX. Limite declarado: a unicidade vale dentro do mesmo ativo; a mesma saída registrada em dois ativos é creditada nos dois (ADR 0027) |
| 8 | S | 1 | Saque reapresentado com outro txid | O saque é reconhecido pelas entradas que gasta (regra B do ADR 0013). Cada montagem é registrada, e o banco e o verificador só aceitam a liberação com uma entrada comum a todas (ADR 0029) | Teste de ataque; caso Mt. Gox. Limite declarado: se a entrada foi mesmo gasta, e se o saque já não foi pago com outro txid, só o código do cenário confere. Montagem transmitida sem registro não é vista pelo banco nem pelo verificador (ADR 0029) |
| 9 | T | 1 | Pedido repetido gerando dois efeitos | Chave única por pedido (regra D do ADR 0013) | Teste de ataque |
| 10 | T, R | 3, 4 | O dono reescreve a cadeia inteira no próprio banco e nega a versão anterior | A ponta é assinada fora do banco, e a série de provas liga cada pacote ao anterior (ADR 0009, ADR 0012); o verificador recebe a união dos pacotes publicados com os recebidos ou guardados, recusa pacote faltando ou sobrando e exige todas as pontas na cadeia (ADR 0027) | Teste "reescreve e assina de novo" (ADR 0014). Limite declarado: quem confere menos que todos os publicados não tem essa garantia; e se o dono apagou um pacote ou nunca o publicou, só percebe quem o guardou, ou quem tem um registro dele fora do controle do dono |
| 11 | S, T | 4 | Prova com total diminuído, nó duplicado, nó interno como folha ou cliente fictício negativo | Árvore de soma com prefixos, sem nó duplicado e com folha só de saldo positivo (ADR 0012) | Testes de ataque da prova |
| 12 | S | 4 | Pacote de prova falsificado em nome da custodiante | Assinatura dupla ML-DSA-65 e SLH-DSA; as duas precisam valer (ADR 0012) | O verificador recusa assinatura inválida |
| 13 | S | 4 | Custodiante declarando endereços que não controla | Prova de controle de cada endereço, com mensagem assinada pela chave dele (BIP-127, ADR 0012) | O verificador confere a assinatura |
| 14 | S, R | 4 | Raízes ou pacotes diferentes mostrados a clientes diferentes | Publicação num lugar único, público e imutável; o verificador compara com a raiz publicada (ADR 0012) | Limite declarado: quem não confere não é protegido, e "imutável" não impede o dono de apagar a release inteira |
| 15 | S | 4 | Verificador confiando numa chave pública ou raiz errada | A chave e a raiz vêm só do lugar de publicação (ADR 0012) | Declarado |
| 16 | I | 4 | A folha revela o saldo ou a identidade de outro cliente | Nonce por cliente e por captura, saldo dividido em várias folhas, identificador opaco (ADR 0011, ADR 0012) | Declarado; o formato da folha é revisável |
| 17 | I | 1, 2 | Frase-semente, chave privada ou passphrase gravada em banco ou log | A v2 não recebe nenhuma delas: autocustódia fica fora da v2 (#2, CLAUDE.md). Se voltar, vale a regra de nunca sair do navegador (ADR 0002) | Declarado |
| 18 | T, E | 5 | Action ou pacote comprometido executando código no CI | Actions fixadas por hash, `npm ci` com lockfile, permissões mínimas e Dependabot; CodeQL procura injeção nos workflows (ADR 0015) | OpenSSF Scorecard |
| 19 | T, E | 5 | Conta do mantenedor comprometida, ou push direto na main | Ruleset da main: só por PR, CI verde, sem push forçado (ADR 0015) | OpenSSF Scorecard (Branch-Protection) |
| 20 | S | 5 | Artefato de release trocado | Atestado de build SLSA L2 na primeira release (ADR 0015) | Verificável com `gh attestation verify` |
| 21 | D | 1, 2 | Volume que trava o motor ou o banco | Fora da v2: não há alvo de desempenho, só números medidos e publicados (ADR 0021) | Declarado |
| 22 | T, E | 3 | Outro programa na máquina escrevendo no arquivo do banco | Fora do escopo: é papel do sistema operacional (ADR 0009) | Declarado no README e no ADR 0009 |
| 23 | E | 1, 2 | Bug no motor usando direitos de dono, ou uma tabela temporária com o nome de uma do esquema enganando um trigger | Papéis `reinhold_dono` e `reinhold_motor`, dono sem superusuário, `search_path` fixo com `pg_temp` por último e sem tabela temporária para o motor (ADR 0020) | Teste de ataque no PostgreSQL; no PGlite, declarado |
| 24 | R | 1, 3 | Negar quando ou por quem uma transação foi registrada | Quando, operador e chave do pedido entram no hash da cadeia (ADR 0020) | Limite declarado: o dono controla o relógio e o identificador até a ponta ser publicada |
| 25 | T | 1, 2 | Duas gravações ao mesmo tempo bifurcando a cadeia, ou elo e lançamento gravados fora da ponta | A ponta é travada antes das contas; o banco recusa com `RH006`, e o hash anterior é único (ADR 0027) | Teste com várias conexões no PostgreSQL; teste de ataque direto no banco |
| 26 | T, R | 3 | O dono altera o cliente de uma conta, o cadastro de um ativo ou um registro de depósito ou de saque | Tudo que não é derivado entra no hash (ADR 0027) | Teste "reescreve e assina de novo": o verificador acusa, com a união dos pacotes publicados e dos recebidos ou guardados (ADR 0014). Limite declarado: só até a última ponta assinada, e com os limites da linha 10 |
| 27 | T | 1, 4 | Reorganização da blockchain desfaz um depósito já creditado | A v2 não corrige: a dívida continua, e a prova de reservas mostra a falta (ADR 0028) | Limite declarado: a falta só aparece se for maior que a sobra on-chain (ADR 0017), e um saque desfeito junto a esconde (ADR 0028) |
| 28 | T, R | 3, 4 | O dono paga outro endereço e troca o destino registrado do saque | O destino entra no hash da retenção (ADR 0029) | Teste de ataque: o banco recusa a mudança, e o verificador acusa, com os limites da linha 10. Limite declarado: o ledger não sabe se a saída pagou o destino, nem se o cliente pediu aquele endereço |
| 29 | I | 3 | O destino do saque liga um cliente a um endereço, e a cadeia não deixa apagá-lo | Fica com o dono e com o auditor; não vai para a página do cliente nem para o pacote da prova (ADR 0029). Só dados fictícios | Limite declarado: o conflito com o direito de eliminação está em aberto e precisa ser decidido antes de qualquer dado real |

## O que a prova de reservas não garante

Dívidas fora do ledger, ativos emprestados ou com ônus, que os fundos continuem lá no dia seguinte, a segurança de chaves reais (a demonstração não tem nenhuma) e a inclusão de quem não confere ([ADR 0012](docs/adr/0012-prova-de-reservas.md)).

## English summary

Threats are taken from the trust boundaries in ADR 0009 and run through STRIDE. Every tampering or spoofing threat on the engine and the database has a rule enforced by the engine and re-checked by the database where the database can (ADR 0009), plus an attack test that must see the refusal (ADR 0014). Rewriting the whole chain inside one's own database is exposed by a tip signed outside it and by the chained series of proofs. The hash covers account and asset registrations and the deposit and withdrawal records, not only the entries, so changing any of them is exposed too, up to the last signed tip (ADR 0027). This holds only for a verifier that is given the union of all published packages and the ones the person received or kept: the owner has the keys and can sign another history, but in the union the two histories conflict and are refused. Whoever checks fewer packages than were published does not get this guarantee. If the owner deleted a package from the publication, or never published it, only someone who kept it, or who has a record of it outside the owner's control, will notice. A blockchain reorganization that undoes an already credited deposit is not corrected in v2: the debt stays, and the proof of reserves shows the shortfall only if it exceeds the on-chain surplus (ADR 0028). Each time a withdrawal's outgoing transaction is built, its inputs are recorded before broadcast, and the database and the verifier refuse a release unless the spent input is common to every recorded build. They cannot see the blockchain, so they do not know whether that input was really spent, whether the withdrawal itself spent it under another txid, or whether an unrecorded transaction was sent. The destination address is covered by the hash, is never published in the proof package, and cannot be erased, so only fictitious data may be used (ADR 0029). Forged or doctored proofs of reserves are caught by the verifier: a sum tree with domain-separated hashes, dual post-quantum signatures (ML-DSA-65 and SLH-DSA) and proof of control of each address. Showing different roots to different clients is limited by a single public, immutable publication, but clients who never check are not protected, and the owner can still delete a whole release. In PostgreSQL the engine connects with a role that cannot alter entries, disable triggers or create temporary tables, and the database owner is not a superuser (ADR 0020). Supply-chain threats are handled by hash-pinned actions, a lockfile, least-privilege tokens, Dependabot, CodeQL for workflow injection, a ruleset on main and, at the first release, SLSA L2 provenance. The following are out of scope and stated openly:
- another program on the same machine;
- denial of service through volume;
- seed phrases, which v2 never handles.

The project has no code yet, so this describes decisions, not running software.
