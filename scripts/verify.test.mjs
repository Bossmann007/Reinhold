// Testes do scripts/verify. Rode com: node --test scripts/verify.test.mjs
// Cada teste monta um repositório temporário e olha só a saída e o código de saída.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERIFY = fileURLToPath(new URL('./verify', import.meta.url));

// O git dos testes não herda nada da máquina de quem roda.
const env = {
  ...Object.fromEntries(Object.entries(process.env).filter(([nome]) => !nome.startsWith('GIT_'))),
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_SYSTEM: '/dev/null',
  GIT_AUTHOR_NAME: 'Teste',
  GIT_AUTHOR_EMAIL: 'teste@example.com',
  GIT_COMMITTER_NAME: 'Teste',
  GIT_COMMITTER_EMAIL: 'teste@example.com',
};

const ASSINADO = 'Muda algo\n\nSigned-off-by: Teste <teste@example.com>';

// Repositório com um commit antigo sem assinatura (a base) e nada de novo.
function repositorio(t) {
  const pasta = mkdtempSync(join(tmpdir(), 'verify teste ção '));
  t.after(() => rmSync(pasta, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: pasta, env, encoding: 'utf8' }).trim();
  const r = {
    pasta,
    git,
    escreve(arquivos) {
      for (const [nome, texto] of Object.entries(arquivos)) {
        mkdirSync(dirname(join(pasta, nome)), { recursive: true });
        writeFileSync(join(pasta, nome), texto);
      }
      git('add', '-A');
      return r;
    },
    commit(mensagem) {
      git('commit', '-q', '--allow-empty', '-m', mensagem);
      return r;
    },
    verify(...args) {
      const { status, stdout, stderr } = spawnSync(VERIFY, args, { cwd: pasta, env, encoding: 'utf8' });
      assert.equal(stderr, '');
      return { status, saida: stdout, linhas: stdout.trimEnd().split('\n') };
    },
  };
  git('init', '-q', '-b', 'main');
  r.commit('Commit antigo, sem assinatura');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  return r;
}

const linhaDa = (resultado, regra) => resultado.linhas.find((l) => l.startsWith(`${regra}: `)) ?? '';

// A regra barra: saída 1, só ela falha, e a linha dela diz o que se espera.
function barra(resultado, regra, ...trechos) {
  assert.equal(resultado.status, 1, resultado.saida);
  const falhas = resultado.linhas.filter((l) => /^[^:]+: falhou: /.test(l));
  assert.deepEqual(falhas, [linhaDa(resultado, regra)], resultado.saida);
  for (const trecho of trechos) assert.ok(falhas[0].includes(trecho), `falta "${trecho}" em: ${falhas[0]}`);
}

function deixaPassar(resultado, regra, estado = 'passou') {
  assert.equal(resultado.status, 0, resultado.saida);
  assert.ok(linhaDa(resultado, regra).startsWith(`${regra}: ${estado}: `), resultado.saida);
}

// ---------------------------------------------------------------- dco

const HOSTIL = '$(touch INVADIU) `touch INVADIU`; touch INVADIU\n\n::error::falso\n##[error]falso\n--output=INVADIU';

test('dco: barra commit novo sem Signed-off-by, e o texto do commit não vira comando', (t) => {
  const r = repositorio(t).commit(HOSTIL);
  const resultado = r.verify();
  barra(resultado, 'dco', r.git('rev-parse', '--short=12', 'HEAD'), 'git rebase --signoff');
  assert.ok(!/::error|##\[|INVADIU/.test(resultado.saida), resultado.saida);
  assert.ok(!existsSync(join(r.pasta, 'INVADIU')));
});

test('dco: deixa passar commit assinado, mesmo com texto hostil, e o histórico anterior à base', (t) => {
  const r = repositorio(t).commit(`${HOSTIL}\n\nSigned-off-by: Teste <teste@example.com>\nCo-Authored-By: Outro <outro@example.com>`);
  deixaPassar(r.verify(), 'dco');
  assert.ok(!existsSync(join(r.pasta, 'INVADIU')));
});

test('dco: acha o commit sem assinatura no meio de outros assinados', (t) => {
  const r = repositorio(t).commit(ASSINADO).commit('Sem assinatura');
  const culpado = r.git('rev-parse', '--short=12', 'HEAD');
  barra(r.commit(ASSINADO).verify(), 'dco', '1 problema', culpado);
});

for (const [caso, mensagem] of [
  ['só citado no meio do texto', 'Título\n\nSigned-off-by: Teste <teste@example.com>\n\nO parágrafo final não tem assinatura.'],
  ['vazio', 'Título\n\nSigned-off-by:'],
  ['sem e-mail', 'Título\n\nSigned-off-by: Teste'],
]) {
  test(`dco: barra Signed-off-by ${caso}`, (t) => barra(repositorio(t).commit(mensagem).verify(), 'dco'));
}

test('dco: não cobra o merge, mas cobra o que veio por ele', (t) => {
  const r = repositorio(t);
  r.git('checkout', '-q', '-b', 'lado');
  r.commit(ASSINADO);
  r.git('checkout', '-q', 'main');
  r.git('merge', '-q', '--no-ff', '-m', 'Merge sem assinatura', 'lado');
  deixaPassar(r.verify(), 'dco');
  r.git('checkout', '-q', 'lado');
  r.commit('Sem assinatura');
  r.git('checkout', '-q', 'main');
  r.git('merge', '-q', '--no-ff', '-m', 'Merge sem assinatura', 'lado');
  barra(r.verify(), 'dco', '1 problema');
});

test('dco: a base pode vir como argumento', (t) => {
  const r = repositorio(t).commit('Sem assinatura');
  const base = r.git('rev-parse', 'HEAD');
  deixaPassar(r.commit(ASSINADO).verify(base), 'dco');
  barra(r.verify('origin/main'), 'dco');
});

test('dco: sem commit novo diz pulado, nunca passou', (t) => {
  deixaPassar(repositorio(t).verify(), 'dco', 'pulado');
});

test('dco: base que não existe reprova, e base com cara de opção não vira opção', (t) => {
  const r = repositorio(t).commit(ASSINADO);
  for (const base of ['0'.repeat(40), '--output=INVADIU', '--all', '']) barra(r.verify(base), 'dco', 'base');
  assert.ok(!existsSync(join(r.pasta, 'INVADIU')));
});

test('dco: clone raso reprova, porque esconderia commits', (t) => {
  const r = repositorio(t).commit(ASSINADO).commit(ASSINADO);
  const raso = join(r.pasta, 'raso');
  r.git('clone', '-q', '--depth=1', `file://${r.pasta}`, raso);
  const { status, stdout } = spawnSync(VERIFY, [], { cwd: raso, env, encoding: 'utf8' });
  assert.equal(status, 1);
  assert.match(stdout, /^dco: falhou: .*git fetch --unshallow/m);
});

// ---------------------------------------------------------------- links

const PAGINA = 'docs/Decisão nº 1 (rascunho).md';

test('links: barra link local para arquivo que não existe, com arquivo e linha', (t) => {
  const r = repositorio(t).escreve({ [PAGINA]: '# Título\n\ntexto [some](não existe.md "título")\n[some](n%C3%A3o%20existe.md)\n' });
  barra(r.verify(), 'links', `${PAGINA}:4: "não existe.md" não existe`, `${PAGINA}:3: `);
});

test('links: deixa passar arquivo, pasta, âncora, espaço, acento e endereço externo', (t) => {
  const r = repositorio(t).escreve({
    'README.md': [
      '# Início',
      '[a](docs/Decis%C3%A3o%20n%C2%BA%201%20(rascunho).md) [b](<docs/Decisão nº 1 (rascunho).md#visão-geral> "título")',
      '[pasta](docs/) [pasta](docs) [raiz](/docs/imagem.svg) [aqui](#início) [topo](#) [eu](./README.md)',
      '[![selo](docs/imagem.svg)](https://example.com/x) [fora](//example.com/y) [e-mail](mailto:a@example.com)',
      '<img alt="x" src="docs/imagem.svg"> [ref][r]',
      '',
      '[r]: docs/imagem.svg "título"',
      '[^1]: nota de rodapé',
    ].join('\n'),
    [PAGINA]: '## Visão geral\n\n[volta](../README.md#início)\n',
    'docs/imagem.svg': '<svg/>',
  });
  deixaPassar(r.verify(), 'links');
});

for (const [caso, texto] of [
  ['link', '[x](some.md)'],
  ['imagem', '![x](some.png)'],
  ['imagem dentro de link', '[![x](some.png)](https://example.com)'],
  ['link em volta de imagem', '[![x](https://example.com/x.png)](some.md)'],
  ['link com < >', '[x](<some aqui.md>)'],
  ['referência', '[x][r]\n\n[r]: some.md'],
  ['href em HTML', '<a href="some.md">x</a>'],
  ['srcset em HTML', '<source media="(x)" srcset="some.svg">'],
  ['maiúscula trocada', '[x](readme.md)'],
  ['caminho para fora do repositório', '[x](../README.md)'],
  ['file:', '[x](file:///README.md)'],
  ['% inválido', '[x](%E0%A4%A.md)'],
  ['espaço sem %20', '[x](README copia.md)'],
  ['link vazio', '[x]()'],
  ['link depois de bloco de código', '```\ncódigo\n```\n[x](some.md)'],
  ['link depois de crase solta', 'uma ` solta\n\n[x](some.md) e outra `'],
  ['link depois de cerca aberta em item de lista', '* ```\n  x\n\n[x](some.md)'],
  ['link depois de cerca aberta em lista numerada', '1. passo\n\n   ```sh\n   x\n\n2. passo [x](some.md)'],
  ['link depois de cerca em citação', '> ```\n> x\n\n[x](some.md)\n\n```\ncódigo\n```'],
  ['link depois de cerca em código recuado', 'texto\n\n    ```\n    x\n\nfim\n\n[x](some.md)'],
  ['cerca que nunca fecha', '```\n[x](some.md)'],
  ['link entre crases de itens diferentes', '* uma ` crase\n* [x](some.md) e ` outra'],
  ['link entre crases de títulos', '# Um ` título\n[x](some.md)\n## outro ` título'],
  ['link entre crases dentro e fora de citação', 'uma ` crase\n> [x](some.md) e ` outra'],
  ['link entre crases separadas por ***', 'uma ` crase\n***\n[x](some.md) e ` outra'],
  ['link entre crases de células', '| a | b | c |\n|---|---|---|\n| ` | [x](some.md) | ` |'],
  ['link depois de comentário com cerca dentro', '<!--\n```\n-->\n[x](some.md)'],
  ['link depois de <!-- entre crases', '`<!--` e [x](some.md) -->'],
  ['parêntese escapado', '[x](a\\(b.md)'],
  ['parêntese solto em < >', '[x](<a (b.md>)'],
  ['parênteses aninhados', '[x](a(b(c)).md)'],
  ['parêntese que não fecha', '[x](some.md'],
  ['barra escapada antes de ]', '[x\\\\](some.md)'],
  ['referência com destino na linha de baixo', '[x][r]\n\n[r]:\n  some.md'],
  ['referência em lista', '* [r]: some.md'],
  ['link com título que tem parêntese', '[x](some.md "a) b")'],
  ['âncora de título em código recuado', '[x](#falso)\n\n    # falso'],
  ['barra depois de arquivo', '[x](README.md/)'],
  ['link em lista recuada', '- a\n\n    [x](some.md)'],
]) {
  test(`links: barra ${caso}`, (t) => barra(repositorio(t).escreve({ 'README.md': `${texto}\n` }).verify(), 'links', '1 problema:', 'README.md:'));
}

// Outra cerca vem depois do link: se a primeira não acabar onde deve, ela engole o link.
for (const [caso, texto] of [
  ['em item de lista', '* ```\n  x\n\n[x](some.md)'],
  ['em item de lista com tab', '*\t```\n\tx\n\n[x](some.md)'],
  ['em lista numerada', '1. passo\n\n   ```sh\n   x\n\n2. passo [x](some.md)'],
  ['em citação', '> ```\n> x\n\n[x](some.md)'],
  ['em código recuado', 'texto\n\n    ```\n    x\n\nfim\n\n[x](some.md)'],
  ['recuada fora de lista e fechada na coluna 0', 'Rode:\n\n  ```sh\n  npm test\n```\n\n[x](some.md)'],
  ['recuada depois que a lista acabou', '- a\n\nfim\n\n  ```sh\nnpm test\n```\n\n[x](some.md)'],
]) {
  test(`links: a cerca ${caso} acaba onde o GitHub acaba`, (t) => {
    const r = repositorio(t).escreve({ 'README.md': `${texto}\n\n\`\`\`\ncódigo\n\`\`\`\n` });
    barra(r.verify(), 'links', '1 problema:', '"some.md" não existe');
  });
}

test('links: ignora o que está em cerca de lista com tab e em cerca com conteúdo à esquerda', (t) => {
  const r = repositorio(t).escreve({ 'README.md': '*\t```\n\t[x](some.md)\n\t```\n\nfim\n\n  ```\n[x](some.md)\n  ```\n' });
  deixaPassar(r.verify(), 'links');
});

test('links: ignora o que está em código ou comentário', (t) => {
  const r = repositorio(t).escreve({
    'README.md': '`[x](some.md)` ``a ` [x](some.md)``\n\n```md\n[x](some.md)\n```\n\n- ~~~\n  [x](some.md)\n  ~~~\n\n<!-- [x](some.md)\n[x](some.md) -->\n',
  });
  deixaPassar(r.verify(), 'links');
});

test('links: lê arquivo com CRLF e BOM', (t) => {
  const r = repositorio(t).escreve({ 'README.md': '\uFEFF# Início\r\n\r\n```\r\n[x](some.md)\r\n```\r\n[x](#início) \\[y\\](some.md)\r\n' });
  deixaPassar(r.verify(), 'links');
  barra(r.escreve({ 'README.md': '# Um\r\n\r\n[x](some.md)\r\n' }).verify(), 'links', 'README.md:3: ');
});

test('links: barra âncora que não existe', (t) => {
  const r = repositorio(t).escreve({ 'README.md': '# Um\n[x](#dois)\n[x](<docs/a b.md#três>)\n```\n# Dois\n```\n', 'docs/a b.md': '# Tres\n' });
  barra(r.verify(), 'links', '2 problemas', 'README.md:2: ', '"#dois"', 'README.md:3: ', '#três');
});

test('links: calcula as âncoras como o GitHub', (t) => {
  const r = repositorio(t).escreve({
    'README.md': [
      '# 1. O que é `verify_tudo`, afinal?', '## Igual', '## Igual', '## [Link](https://example.com) e **negrito** _aqui_ ##',
      '## `Map<K>` & cia', 'Sublinhado', '===', '<a name="manual"></a>', '> ## Citado', '<h1 align="center">Em HTML</h1>', '',
      '[1](#1-o-que-é-verify_tudo-afinal) [2](#igual) [3](#igual-1) [4](#link-e-negrito-aqui) [5](#mapk--cia)',
      '[6](#sublinhado) [7](#manual) [8](#citado) [9](#1-o-que-%C3%A9-verify_tudo-afinal) [10](#em-html)',
    ].join('\n'),
  });
  deixaPassar(r.verify(), 'links');
  r.escreve({ 'README.md': '## Igual\n## Igual\n[x](#igual-2)\n' });
  barra(r.verify(), 'links', '#igual-2');
});

test('links: arquivo que existe mas não está versionado não vale como destino', (t) => {
  const r = repositorio(t).escreve({ 'README.md': '[x](novo.md)\n' });
  writeFileSync(join(r.pasta, 'novo.md'), '# Novo\n');
  barra(r.verify(), 'links', 'novo.md');
  r.git('add', '-A');
  deixaPassar(r.verify(), 'links');
});

test('links: nome de arquivo e link hostis não viram comando nem linha nova', (t) => {
  const r = repositorio(t).escreve({ 'a\n::error::x ##[error]y $(touch INVADIU).md': '[x](##[error]z.md)\n' });
  const resultado = r.verify();
  barra(resultado, 'links');
  assert.ok(!/^\s*::|##\[/m.test(resultado.saida), resultado.saida);
  assert.ok(!existsSync(join(r.pasta, 'INVADIU')));
});

test('links: não segue atalho (symlink) para fora do repositório', (t) => {
  const r = repositorio(t);
  symlinkSync('/dev/zero', join(r.pasta, 'atalho.md'));
  deixaPassar(r.escreve({ 'README.md': '[x](atalho.md)\n' }).verify(), 'links');
});

test('links: sem arquivo .md diz pulado', (t) => deixaPassar(repositorio(t).verify(), 'links', 'pulado'));

test('saída: uma linha por regra, mesmo com muitos problemas', (t) => {
  const r = repositorio(t).escreve({ 'README.md': '[x](some.md)\n'.repeat(9) });
  const resultado = r.verify();
  barra(resultado, 'links', '9 problemas', 'e mais 4');
  assert.deepEqual(resultado.linhas.map((l) => l.split(':')[0]), ['dco', 'links', 'licenças', 'actions']);
});

// ---------------------------------------------------------------- licenças

const trava = (pacotes, resto = { lockfileVersion: 3 }) =>
  JSON.stringify({ name: 'x', ...resto, packages: { '': { name: 'x' }, ...pacotes } }, null, 2);

test('licenças: sem package-lock.json diz pulado, nunca passou', (t) => {
  const resultado = repositorio(t).escreve({ 'package.json': '{}' }).verify();
  deixaPassar(resultado, 'licenças', 'pulado');
  assert.equal(linhaDa(resultado, 'licenças'), 'licenças: pulado: sem package-lock.json');
});

test('licenças: deixa passar as licenças do ADR 0023, inclusive à escolha', (t) => {
  const lista = ['MIT', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', 'Apache-2.0', 'PostgreSQL', '(Apache-2.0 OR PostgreSQL)', 'MIT OR GPL-3.0-only', '(MIT AND ISC)'];
  const pacotes = Object.fromEntries(lista.map((license, i) => [`node_modules/p${i}`, { version: '1.0.0', license }]));
  const resultado = repositorio(t).escreve({ 'package-lock.json': trava(pacotes) }).verify();
  deixaPassar(resultado, 'licenças');
  assert.match(linhaDa(resultado, 'licenças'), /9 dependência/);
});

for (const [caso, pacote] of [
  ['licença fora da lista', { license: 'GPL-3.0-only' }],
  ['licença ausente', {}],
  ['dependência de desenvolvimento', { license: 'LGPL-3.0-only', dev: true }],
  ['dependência opcional', { license: 'AGPL-3.0-only', optional: true }],
  ['dependência peer', { license: 'GPL-3.0-only', peer: true }],
  ['CC0, que só vale para dados', { license: 'CC0-1.0' }],
  ['AND com uma fora da lista', { license: '(MIT AND GPL-3.0-only)' }],
  ['expressão misturada', { license: 'MIT OR ISC AND GPL-3.0-only' }],
  ['exceção com WITH', { license: 'Apache-2.0 WITH LLVM-exception' }],
  ['SEE LICENSE IN', { license: 'SEE LICENSE IN LICENSE' }],
  ['licença que não é texto', { license: { type: 'MIT' } }],
  ['link para pasta que não está na lista', { link: true, resolved: 'pacotes/some' }],
]) {
  test(`licenças: barra ${caso}`, (t) => {
    const r = repositorio(t).escreve({ 'package-lock.json': trava({ 'node_modules/ok': { license: 'MIT' }, 'node_modules/ok/node_modules/ruim': pacote }) });
    barra(r.verify(), 'licenças', '1 problema:', 'package-lock.json:11: ', 'node_modules/ok/node_modules/ruim', 'docs/adr/0023');
  });
}

test('licenças: confere package-lock.json em subpasta e pacote local', (t) => {
  const r = repositorio(t).escreve({ 'página nova/package-lock.json': trava({ 'node_modules/a': { link: true, resolved: 'pacotes/a' }, 'pacotes/a': {} }) });
  barra(r.verify(), 'licenças', '1 problema:', 'página nova/package-lock.json:', 'pacotes/a');
});

test('licenças: package-lock.json ilegível, antigo ou atalho reprova', (t) => {
  const r = repositorio(t);
  for (const texto of ['{', 'null', '{"packages": []}', '{"lockfileVersion": 1, "dependencies": {"a": {"version": "1.0.0"}}}']) {
    barra(r.escreve({ 'package-lock.json': texto }).verify(), 'licenças', 'package-lock.json');
  }
  rmSync(join(r.pasta, 'package-lock.json'));
  symlinkSync('/dev/zero', join(r.pasta, 'package-lock.json'));
  r.git('add', '-A');
  barra(r.verify(), 'licenças', 'package-lock.json');
});

// ---------------------------------------------------------------- actions

const HASH = '3d3c42e5aac5ba805825da76410c181273ba90b1';
const OUTRO = '23f22cd43608bae7a1f1fa2603d7314dee9538a5';
const TABELA = `| Action | Versão | Commit |\n|---|---|---|\n| [actions/checkout](https://github.com/actions/checkout) | v7.0.1 | \`${HASH}\` |\n| [dono/varias](https://github.com/dono/varias) (\`a\`) | v1 | \`${OUTRO}\` |\n`;
const workflow = (...passos) => `on: push\njobs:\n  x:\n    steps:\n${passos.map((p) => `      ${p}\n`).join('')}`;
const comWorkflow = (t, ...passos) =>
  repositorio(t).escreve({ 'docs/third-party.md': TABELA, '.github/workflows/a.yml': workflow(...passos) });

test('actions: deixa passar action com hash completo e na tabela, e action do próprio repositório', (t) => {
  const resultado = comWorkflow(
    t,
    `- uses: actions/checkout@${HASH} # v7.0.1`,
    `- name: x`,
    `  uses: "dono/varias/a@${OUTRO}"`,
    '- uses: ./.github/actions/minha',
    '# - uses: actions/checkout@v7',
    '- run: echo "causes: nada"',
  ).escreve({ '.github/actions/minha/action.yml': 'runs:\n  using: composite\n' }).verify();
  deixaPassar(resultado, 'actions');
  assert.match(linhaDa(resultado, 'actions'), /3 uso/);
});

for (const [caso, passo] of [
  ['tag', '- uses: actions/checkout@v7'],
  ['branch', '- uses: actions/checkout@main # ' + HASH],
  ['hash curto', `- uses: actions/checkout@${HASH.slice(0, 12)}`],
  ['action sem versão', '- uses: actions/checkout'],
  ['action fora da tabela', `- uses: dono/nova@${HASH}`],
  ['hash diferente do da tabela', `- uses: actions/checkout@${OUTRO}`],
  ['imagem do Docker', '- uses: docker://alpine:3'],
  ['uses entre aspas', '- "uses": actions/checkout@v7'],
  ['uses em mapa de uma linha', '- { name: x, uses: actions/checkout@v7 }'],
  ['uses em sequência de uma linha', '- steps: [uses: actions/checkout@v7]'],
  ['uses com chave explícita escapada', '- ? "\\x75ses"\n        : actions/checkout@v7'],
  ['action local que não está versionada', '- uses: ./ext'],
  ['action local fora do repositório', '- uses: ./../fora'],
  ['caminho com ../', '- uses: ../fora'],
  ['uses com espaço antes dos dois-pontos', '- uses : actions/checkout@v7'],
  ['uses com valor na linha de baixo', '- uses: >-\n          actions/checkout@v7'],
  ['uses com chave escapada', '- "\\u0075ses": actions/checkout@v7'],
  ['uses com chave explícita', '- ? uses\n        : actions/checkout@v7'],
]) {
  test(`actions: barra ${caso}`, (t) => {
    barra(comWorkflow(t, `- uses: actions/checkout@${HASH}`, passo).verify(), 'actions', '1 problema:', '.github/workflows/a.yml:6: ', 'docs/third-party.md');
  });
}

test('actions: sem docs/third-party.md reprova', (t) => {
  const r = repositorio(t).escreve({ '.github/workflows/a.yml': workflow(`- uses: actions/checkout@${HASH}`) });
  barra(r.verify(), 'actions');
});

test('actions: confere também workflow .yaml com nome estranho e action.yml do repositório', (t) => {
  for (const nome of ['.github/workflows/verificação $(touch INVADIU).yaml', 'uma pasta/action.yml', 'action.yaml']) {
    const r = repositorio(t).escreve({ 'docs/third-party.md': TABELA, [nome]: workflow('- uses: actions/checkout@v7') });
    barra(r.verify(), 'actions', `${nome}:5: `);
    assert.ok(!existsSync(join(r.pasta, 'INVADIU')));
  }
});

test('actions: workflow que é atalho reprova', (t) => {
  const r = comWorkflow(t, `- uses: actions/checkout@${HASH}`);
  symlinkSync('a.yml', join(r.pasta, '.github/workflows/b.yml'));
  r.git('add', '-A');
  barra(r.verify(), 'actions', '.github/workflows/b.yml');
});

test('actions: sem workflow diz pulado', (t) => deixaPassar(repositorio(t).verify(), 'actions', 'pulado'));

// ---------------------------------------------------------------- erro interno

test('saída: regra que não consegue conferir reprova, não pula', (t) => {
  const r = repositorio(t);
  const objeto = execFileSync('git', ['hash-object', '-w', '--stdin'], { cwd: r.pasta, env, input: '', encoding: 'utf8' }).trim();
  // Nome fora de UTF-8 (byte 0xE9), posto direto no índice.
  const entrada = Buffer.concat([Buffer.from(`100644 ${objeto}\tcaf`), Buffer.from([0xe9]), Buffer.from('.md\0')]);
  execFileSync('git', ['update-index', '-z', '--index-info'], { cwd: r.pasta, env, input: entrada });
  const resultado = r.verify();
  assert.equal(resultado.status, 1);
  for (const regra of ['links', 'licenças', 'actions']) assert.match(linhaDa(resultado, regra), /falhou: .*fora de UTF-8/);
});
