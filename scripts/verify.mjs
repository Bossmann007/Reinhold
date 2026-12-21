// Confere as regras do repositório que antes dependiam de atenção (issue #41).
//
//   scripts/verify [base]
//
// Uma linha por regra: passou, pulado ou falhou. Sai com 0 só se nada falhou.
// Commits, nomes de arquivo e conteúdo são dados: nada daqui passa por um shell.
import { execFileSync } from 'node:child_process';

const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 2 ** 30, stdio: ['ignore', 'pipe', 'pipe'] });

// ---------------------------------------------------------------- dco
// Commit novo é o que está no HEAD e não está na base, sem contar merges:
// - no PR, a base é a origin/main;
// - no push na main, é a ponta que a main tinha antes do push;
// - localmente, é a origin/main.
// O que já está na base não é cobrado, então o histórico anterior à regra fica de fora.

function dco(base) {
  const conserto = 'quem fez o commit assina com git commit --amend -s, ou vários com git rebase --signoff <base>';
  if (git('rev-parse', '--is-shallow-repository').trim() === 'true') {
    return { problemas: ['o clone é raso e esconde commits'], conserto: 'git fetch --unshallow' };
  }
  let inicio;
  try {
    inicio = git('rev-parse', '--verify', '--quiet', '--end-of-options', `${base}^{commit}`).trim();
  } catch {
    return { problemas: [`a base "${base}" não existe aqui`], conserto: 'git fetch origin main, ou scripts/verify <base>' };
  }
  const campos = git(
    '-c', 'log.showSignature=false', 'log', '--no-merges',
    '--format=%H%x00%(trailers:key=Signed-off-by,valueonly,unfold)%x00', `${inicio}..HEAD`, '--',
  ).split('\0');
  const problemas = [];
  let total = 0;
  for (let i = 0; i + 1 < campos.length; i += 2, total++) {
    const assinado = campos[i + 1].split('\n').some((linha) => /^[^<>]*[^<>\s][^<>]*<[^<>\s]+@[^<>\s]+>$/.test(linha.trim()));
    // Só o hash: o texto do commit não vai para a saída.
    if (!assinado) problemas.push(`commit ${campos[i].trim().slice(0, 12)} sem Signed-off-by no fim da mensagem`);
  }
  if (total === 0) return { pulado: `nenhum commit novo desde ${base}` };
  return { problemas, conserto, resumo: `${total} commit(s) novo(s) desde ${base}` };
}

// ---------------------------------------------------------------- saída

const REGRAS = { dco };

// Nome de arquivo pode ter quebra de linha ou se passar por comando do Actions
// ("::error::" no começo da linha, "##[error]" em qualquer lugar).
const limpa = (texto) =>
  texto
    .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, (c) => `\\u{${c.codePointAt(0).toString(16)}}`)
    .replaceAll('##[', '## [');

const MOSTRA = 5;

function linha(regra, base) {
  let r;
  try {
    r = REGRAS[regra](base);
  } catch (erro) {
    r = { problemas: [`não deu para conferir (${erro.message})`], conserto: 'resolva o erro e rode de novo' };
  }
  if (r.pulado) return `pulado: ${r.pulado}`;
  const n = r.problemas.length;
  if (n === 0) return `passou: ${r.resumo}`;
  process.exitCode = 1;
  const resto = n > MOSTRA ? `; e mais ${n - MOSTRA}` : '';
  return `falhou: ${n} problema${n > 1 ? 's' : ''}: ${r.problemas.slice(0, MOSTRA).join('; ')}${resto}. Conserte: ${r.conserto}`;
}

const base = process.argv[2] ?? 'origin/main';
process.chdir(git('rev-parse', '--show-toplevel').replace(/\n$/, ''));
for (const regra of Object.keys(REGRAS)) console.log(limpa(`${regra}: ${linha(regra, base)}`));
