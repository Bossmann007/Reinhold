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
