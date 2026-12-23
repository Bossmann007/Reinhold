# Práticas de segurança do repositório: configuração completa desde já

Um kit de segurança precisa ter o próprio repositório protegido, e isso deve ser verificável de fora. O Reinhold adota as práticas baratas que o OpenSSF Scorecard mede, e o Enzo pediu a configuração completa agora, antes do código (18/12/2026). Configurar o repositório não é escrever o kit, então não contraria o modo "só planejamento". Hoje os workflows analisam o que existe: documentos e os próprios workflows.

Em arquivos do repositório (entram por PR):
- **`SECURITY.md`** bilíngue. Diz o que conta como falha e como reportar sem expor, pelo reporte privado de vulnerabilidade do GitHub. Prazos: confirmação em até 7 dias e divulgação coordenada em até 90 dias. Não traz e-mail pessoal. Diz o que não é falha do Reinhold: outro programa na máquina (ADR 0009) e a demonstração não ser custódia real (ADR 0012).
- **`THREAT_MODEL.md`** de uma página. Passa as fronteiras do ADR 0009 pelas seis perguntas do STRIDE e liga cada ameaça à regra, ao teste de ataque (ADR 0014) ou à declaração de que fica fora.
- **Workflows com permissões mínimas:** `permissions: read-all` no topo e escrita só no job que precisa. O checkout é feito sem guardar a credencial.
- **Dependências fixadas:** actions por hash de commit, com a versão em comentário. Os pacotes npm vão pelo `package-lock.json` com `npm ci` quando houver código (ADR 0014). Origem, versão e licença de cada uma ficam em `docs/third-party.md` (CLAUDE.md).
- **Dependabot** para as actions agora, e para o npm quando houver `package.json`.
- **CodeQL** como análise estática. Hoje com a linguagem `actions`, que analisa os workflows; `javascript-typescript` entra com o código.
- **OpenSSF Scorecard** semanal e a cada push na main, com o resultado publicado e o selo no README.

Nas configurações do repositório (só o dono consegue; a sessão do agente não tem essa permissão):
- ligar o reporte privado de vulnerabilidade, os alertas e as atualizações de segurança do Dependabot e a proteção contra push de segredo;
- criar uma regra de repositório (ruleset) para a main: só entra por PR, o CI precisa estar verde, sem push forçado e sem apagar a branch. O Scorecard lê rulesets com o token padrão, mas a proteção de branch clássica, não;
- apagar a branch depois do merge;
- em Actions, deixar as permissões do token só de leitura por padrão e não deixar as Actions criarem nem aprovarem PRs;
- deixar desligada a configuração padrão do CodeQL, porque ela rejeita o envio do workflow avançado `codeql.yml`.

No ruleset, o check obrigatório é só `Analyze (actions)`: o Scorecard não roda em PR e travaria todos os merges.

Na primeira release: **atestado de build** com `actions/attest-build-provenance` (MIT), que gera proveniência SLSA Build L2 assinada pelo Sigstore, inclusive para o pacote da prova de reservas da demonstração (ADR 0012). Essa assinatura é clássica e só diz de onde o arquivo saiu. O conteúdo é provado pela assinatura pós-quântica do próprio pacote, e uma não substitui a outra.

Declarado como limite, não escondido:
- **Revisão de código:** o check Code-Review do Scorecard conta aprovação de outra pessoa, ou merge feito por quem não fez o commit. Como os commits são do agente e o merge sai pela conta do Enzo, o check pode contar isso como revisão implícita e dar nota alta. Não é revisão humana independente: a revisão é de um agente em contexto limpo, registrada no PR. O README declara isso ao lado do selo.
- **Fica para depois da v2:** builds reprodutíveis, SLSA Build L3, OSS-Fuzz (exige aceitação no programa), o selo OpenSSF Best Practices (formulário fora do GitHub) e a assinatura de release separada com cosign.

Origens públicas:
- critérios de cada check do Scorecard (Security-Policy, Token-Permissions, Pinned-Dependencies, Dependency-Update-Tool, SAST, Code-Review, Branch-Protection, Signed-Releases): [checks.md](https://github.com/ossf/scorecard/blob/main/docs/checks.md);
- workflow, restrições para publicar o resultado e recomendação de rulesets: [README do scorecard-action v2.6.0](https://github.com/ossf/scorecard-action/blob/v2.6.0/README.md);
- STRIDE: [OWASP Threat Modeling Cheat Sheet](https://github.com/OWASP/CheatSheetSeries/blob/master/cheatsheets/Threat_Modeling_Cheat_Sheet.md);
- níveis SLSA: [build-track-basics.md](https://github.com/slsa-framework/slsa/blob/main/spec/build-track-basics.md);
- custo de cada prática: `docs/research/custody-failures-and-method.md`, seção 3.

Rejeitados:
- Em etapas, cada prática só quando tivesse o que proteger, porque o histórico de commits e de PRs entra na nota e o Enzo quer o repositório completo desde já.
- Proteção de branch clássica, porque o Scorecard não a lê sem um token de administrador; o ruleset faz o mesmo e é legível.
- E-mail pessoal no `SECURITY.md`, porque o repositório é público (CLAUDE.md); o reporte privado do GitHub dá o mesmo canal sem expor ninguém.
- Actions fixadas por tag, porque a tag pode mudar de commit; o hash, não.
- Ferramenta de diagrama de ameaças (Threat Dragon), porque uma tabela em Markdown basta.

Consequências: cada PR de versão do Dependabot exige atualizar `docs/third-party.md`. A nota do Scorecard não mede revisão humana independente, e o README não esconde isso. Enquanto o dono não ligar as configurações acima, o link de reporte do `SECURITY.md` não funciona.

Emendado pelo [ADR 0032](0032-base-autocustodia-local.md) (23/12/2026): a primeira release passa a ser a da autocustódia local. O atestado de build continua nela; o pacote da prova de reservas entra na release da fatia 14.
