// Confere as regras do repositório que antes dependiam de atenção (issue #41).
//
//   scripts/verify [base]
//
// Uma linha por regra: passou, pulado ou falhou. Sai com 0 só se nada falhou.
// Commits, nomes de arquivo e conteúdo são dados: nada daqui passa por um shell.
import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';

const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 2 ** 30, stdio: ['ignore', 'pipe', 'pipe'] });

// Arquivos versionados que existem na pasta de trabalho. Devolve nome → é arquivo comum?
// (atalho e submódulo contam como destino de link, mas nunca são lidos).
function versionados() {
  const arquivos = new Map();
  for (const nome of git('ls-files', '-z').split('\0').filter(Boolean)) {
    if (nome.includes('\uFFFD')) throw new Error(`nome de arquivo fora de UTF-8: ${nome}`);
    const info = lstatSync(nome, { throwIfNoEntry: false });
    if (info) arquivos.set(nome, info.isFile());
  }
  return arquivos;
}

const le = (nome) => readFileSync(nome, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
const linhaEm = (texto, posicao) => texto.slice(0, posicao).split('\n').length;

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

// ---------------------------------------------------------------- links
// Leitura simplificada de Markdown. Na dúvida, reprova: cerca que nunca fecha e "](" que
// não dá para ler viram problema. Texto que só parece link vai entre crases.

const espacos = (trecho) => trecho.replace(/[^\n]/g, ' ');
const CRASES = /(?<![`\\])(`+)(?!`)[\s\S]*?(?<!`)\1(?!`)/g;
const MARCADOR = /(?:(?:[-*+]|\d+[.)])[ \t]+)/.source; // item de lista
const CERCA = new RegExp(`^([ \\t>]*${MARCADOR}*)(\`{3,}(?=[^\`]*$)|~{3,})`);
const EM_ITEM = new RegExp(`^[ \\t>]*${MARCADOR}+`);
const INICIA_BLOCO = new RegExp(`^[ \\t>]*(?:$|${MARCADOR}|#{1,6}(?:\\s|$)|\\||(?:=+|-+|\\*{3,}|_{3,})\\s*$)`);
const LINHA_SO = /^[ \t>]*(?:#{1,6}(?:\s|$)|\|)/; // título e linha de tabela não continuam na seguinte

// Apaga comentários, blocos cercados e código entre crases, sem mudar a posição do resto.
// Devolve também a linha da cerca que ficou aberta até o fim do arquivo, se houver.
function semCodigo(md) {
  const linhas = md.split('\n');
  const conta = (texto, sinal) => texto.split(sinal).length - 1;
  // Coluna em que começa o texto da linha (tab vai até o próximo múltiplo de 4).
  const coluna = (prefixo) => [...prefixo].reduce((c, sinal) => (sinal === '\t' ? c + 4 - (c % 4) : c + 1), 0);
  const recuoDe = (texto) => /^(?:[ \t]*>)*[ \t]*/.exec(texto)[0];
  let item = 0; // coluna do conteúdo do item de lista aberto; 0 fora de lista
  let cerca = null;
  let bloco = []; // linhas seguidas em que uma crase pode fechar a outra
  const fechaBloco = () => {
    if (bloco.length === 0) return;
    const inteiro = bloco.map((i) => linhas[i]).join('\n');
    // Em tabela, a crase não passa de uma célula para outra.
    const partes = /^[ \t>]*\|/.test(inteiro) ? inteiro.split(/(?<!\\)(\|)/) : [inteiro];
    partes.map((p) => p.replace(CRASES, espacos)).join('').split('\n').forEach((l, n) => { linhas[bloco[n]] = l; });
    bloco = [];
  };

  for (let i = 0; i < linhas.length; i++) {
    if (cerca) {
      const prefixo = recuoDe(linhas[i]);
      const vazia = prefixo === linhas[i];
      const recuo = cerca.citacoes ? prefixo : /^[ \t]*/.exec(linhas[i])[0];
      // A cerca acaba junto com o item de lista ou a citação em que foi aberta.
      const saiu = conta(prefixo, '>') < cerca.citacoes || (!vazia && coluna(recuo) < cerca.recuo);
      if (!saiu) {
        const resto = linhas[i].slice(recuo.length).trimEnd();
        const fecha = resto.length >= cerca.sinal.length && resto === cerca.sinal[0].repeat(resto.length);
        linhas[i] = espacos(linhas[i]);
        if (fecha) cerca = null;
        continue;
      }
      cerca = null;
    }
    // Comentário, desde que o "<!--" não esteja entre crases.
    for (let c; (c = linhas[i].replace(CRASES, espacos).indexOf('<!--')) >= 0;) {
      let fim = i;
      let coluna = linhas[i].indexOf('-->', c + 2);
      while (coluna < 0 && ++fim < linhas.length) coluna = linhas[fim].indexOf('-->');
      if (coluna < 0) break; // não fecha: o texto continua sendo conferido
      for (let j = i; j <= fim; j++) {
        const de = j === i ? c : 0;
        const ate = j === fim ? coluna + 3 : linhas[j].length;
        linhas[j] = linhas[j].slice(0, de) + espacos(linhas[j].slice(de, ate)) + linhas[j].slice(ate);
      }
    }
    const comMarcador = EM_ITEM.exec(linhas[i])?.[0];
    const inicio = coluna(recuoDe(linhas[i]));
    if (comMarcador) item = coluna(comMarcador);
    else if (linhas[i].trim() && inicio < item && !(linhas[i - 1] ?? '').trim()) item = 0;
    let m = CERCA.exec(linhas[i]);
    if (m && !comMarcador) {
      if (inicio < item) item = 0;
      if (inicio - item - 2 * conta(m[1], '>') >= 4) m = null; // recuo de código, não de cerca
    }
    const entraEmCitacao = conta(recuoDe(linhas[i]), '>') > conta(recuoDe(linhas[i - 1] ?? ''), '>');
    if (m || entraEmCitacao || INICIA_BLOCO.test(linhas[i])) fechaBloco();
    if (m) {
      cerca = { linha: i + 1, sinal: m[2], recuo: item, citacoes: conta(m[1], '>') };
      linhas[i] = espacos(linhas[i]);
      continue;
    }
    bloco.push(i);
    if (LINHA_SO.test(linhas[i])) fechaBloco();
  }
  fechaBloco();
  return { texto: linhas.join('\n'), aberta: cerca?.linha };
}

const PARENTESES = /\((?:\\.|[^\s()\\]|\((?:\\.|[^\s()\\])*\))*\)/.source;
const ENDERECO = `(?:<((?:\\\\.|[^<>\\\\\\n])*)>|((?:\\\\.|[^\\s()<\\\\]|${PARENTESES})*))`;
const TITULO = /(?:\s+(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\((?:\\.|[^()\\])*\)))?/.source;
const DESTINO = new RegExp(`\\(\\s*${ENDERECO}${TITULO}\\s*\\)`, 'y');
const REFERENCIA = new RegExp(`^[ \\t>]*${MARCADOR}*\\[(?!\\^)[^\\]\\n]+\\]:[ \\t]*\\n?[ \\t]*(?=\\S)${ENDERECO}${TITULO}[ \\t]*$`, 'gm');

// Devolve [posição, destino] de cada link; destino undefined é link que não deu para ler.
function links(texto) {
  const achados = [];
  const destino = (m) => (m?.[1] ?? m?.[2])?.replace(/\\([!-/:-@[-`{-~])/g, '$1');
  for (const m of texto.matchAll(/(?<!(?<!\\)(?:\\\\)*\\)\]\(/g)) {
    DESTINO.lastIndex = m.index + 1;
    achados.push([m.index, destino(DESTINO.exec(texto))]);
  }
  for (const m of texto.matchAll(REFERENCIA)) achados.push([m.index + m[0].indexOf('['), destino(m)]);
  for (const tag of texto.matchAll(/<[a-z](?:[^<>"']|"[^"]*"|'[^']*')*>/gi)) {
    for (const m of tag[0].matchAll(/\s(href|src|srcset)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
      const valor = m[2] ?? m[3] ?? m[4];
      const enderecos = m[1].toLowerCase() === 'srcset' ? valor.split(',').map((v) => v.trim().split(/\s/)[0]) : [valor];
      for (const endereco of enderecos) achados.push([tag.index + m.index, endereco]);
    }
  }
  return achados.sort((a, b) => a[0] - b[0]);
}

// Âncora que o GitHub dá a um título.
const ancora = (titulo) =>
  titulo
    .split(/(`+[^`]*`+)/)
    .map((parte, i) =>
      i % 2 ? parte : parte
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[([^\]]*)\](?:\([^)]*\)|\[[^\]]*\])/g, '$1')
        .replace(/<[^<>]+>|&#?\w+;/g, '')
        .replace(/(?<![\p{L}\p{N}_])_+(?=\S)(.*?\S)_+(?![\p{L}\p{N}_])/gu, '$1'))
    .join('')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{Nd}\p{Pc}\- ]/gu, '')
    .replaceAll(' ', '-');

function ancoras(md) {
  const nomes = new Set();
  const limpo = semCodigo(md).texto;
  const linhas = md.split('\n');
  limpo.split('\n').forEach((texto, i, limpas) => {
    let titulo;
    if (/^(?: {0,3}>)* {0,3}#{1,6}(?=\s|$)/.test(texto)) titulo = linhas[i].replace(/^[ >]*#+/, '').replace(/\s#+\s*$/, '');
    else if (/^ {0,3}(=+|-+)\s*$/.test(limpas[i + 1] ?? '') && /^\s*(?![-*+>#|]|\d+\.)\S/.test(linhas[i])) titulo = linhas[i];
    else return;
    const nome = ancora(titulo);
    let unico = nome;
    for (let n = 1; nomes.has(unico); n++) unico = `${nome}-${n}`;
    nomes.add(unico);
  });
  for (const m of limpo.matchAll(/<[a-z][^<>]*?\s(?:id|name)\s*=\s*["']?([^\s"'<>]+)/gi)) nomes.add(m[1]);
  for (const m of limpo.matchAll(/<h([1-6])\b[^<>]*>([\s\S]*?)<\/h\1>/gi)) nomes.add(ancora(m[2]));
  return nomes;
}

function linksLocais() {
  const arquivos = versionados();
  const destinos = new Set(['.']);
  for (const nome of arquivos.keys()) {
    for (let p = nome; p !== '.'; p = posix.dirname(p)) destinos.add(p);
  }
  const ehMd = (nome) => /\.md$/i.test(nome) && arquivos.get(nome) === true;
  const paginas = [...arquivos.keys()].filter(ehMd);
  if (paginas.length === 0) return { pulado: 'sem arquivo .md versionado' };

  const cache = new Map();
  const ancorasDe = (nome) => cache.get(nome) ?? cache.set(nome, ancoras(le(nome))).get(nome);

  function defeito(pagina, destino) {
    if (destino === undefined) return 'link que não dá para ler (espaço no caminho pede %20 ou < >; o que não é link vai entre crases)';
    if (/^(?!file:)[a-z][a-z0-9+.-]*:|^\/\//i.test(destino)) return null;
    if (destino === '') return 'link vazio';
    let caminho, fragmento;
    const [, antes, consulta, depois] = /^([^?#]*)(\?[^#]*)?(?:#(.*))?$/s.exec(destino);
    try {
      caminho = decodeURIComponent(antes);
      fragmento = decodeURIComponent(depois ?? '');
    } catch {
      return `"${destino}" tem % inválido`;
    }
    const alvo = caminho === '' ? pagina
      : posix.normalize(caminho.startsWith('/') ? `.${caminho}` : posix.join(posix.dirname(pagina), caminho));
    const semBarra = alvo.replace(/\/$/, '') || '.';
    if (!destinos.has(semBarra) || (alvo.endsWith('/') && arquivos.has(semBarra))) return `"${caminho}" não existe entre os arquivos versionados`;
    if (fragmento && fragmento !== 'top' && !consulta && ehMd(alvo) && !ancorasDe(alvo).has(fragmento)) return `"${destino}" aponta para uma âncora que não existe`;
    return null;
  }

  const problemas = [];
  let total = 0;
  for (const pagina of paginas) {
    const { texto, aberta } = semCodigo(le(pagina));
    if (aberta) problemas.push(`${pagina}:${aberta}: bloco de código que nunca fecha esconde o resto do arquivo`);
    for (const [posicao, destino] of links(texto)) {
      total++;
      const erro = defeito(pagina, destino);
      if (erro) problemas.push(`${pagina}:${linhaEm(texto, posicao)}: ${erro}`);
    }
  }
  return {
    problemas,
    conserto: 'corrija o caminho ou a âncora (maiúsculas e acentos contam) e versione o destino',
    resumo: `${total} link(s) em ${paginas.length} arquivo(s) .md`,
  };
}

// ---------------------------------------------------------------- licenças
// A licença lida é a que cada pacote declara, copiada pelo npm para o package-lock.json.

const ACEITAS = new Set(['MIT', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', 'Apache-2.0', 'PostgreSQL']); // ADR 0023

// Aceita uma licença, "A OR B" (basta uma) ou "A AND B" (todas). Misturar os dois reprova.
function licencaAceita(licenca) {
  if (typeof licenca !== 'string') return false;
  const expressao = licenca.replace(/^\((.*)\)$/, '$1');
  return expressao.split(' OR ').some((l) => ACEITAS.has(l)) && !expressao.includes(' AND ')
    || expressao.split(' AND ').every((l) => ACEITAS.has(l));
}

function licencas() {
  const arquivos = versionados();
  const travas = [...arquivos.keys()].filter((nome) => posix.basename(nome) === 'package-lock.json');
  if (travas.length === 0) return { pulado: 'sem package-lock.json' };
  const problemas = [];
  let total = 0;
  for (const trava of travas) {
    let texto, pacotes;
    try {
      texto = arquivos.get(trava) ? le(trava) : '';
      pacotes = JSON.parse(texto).packages;
    } catch { /* cai no aviso abaixo */ }
    if (!pacotes?.['']) { // todo package-lock.json atual tem a entrada do próprio projeto
      problemas.push(`${trava}:1: não dá para ler a lista "packages" (refaça com npm install --package-lock-only)`);
      continue;
    }
    for (const [nome, pacote] of Object.entries(pacotes)) {
      if (nome === '') continue; // o próprio projeto
      if (pacote.link && Object.hasOwn(pacotes, pacote.resolved)) continue; // o alvo do link é conferido na entrada dele
      total++;
      if (licencaAceita(pacote.license)) continue;
      const onde = `${trava}:${linhaEm(texto, texto.indexOf(`${JSON.stringify(nome)}:`))}`;
      problemas.push(`${onde}: ${nome} ${pacote.license ? `tem licença ${JSON.stringify(pacote.license)}` : 'não declara licença'}`);
    }
  }
  return {
    problemas,
    conserto: 'troque a dependência (ou declare a licença, se o pacote é daqui); licença fora da lista exige ADR (docs/adr/0023-codigo-de-terceiros.md)',
    resumo: `${total} dependência(s) com licença aceita`,
  };
}

// ---------------------------------------------------------------- actions
// Lê linha a linha, sem interpretar YAML: só vale "uses: dono/repo@hash" numa linha.
// Qualquer outra forma de escrever a chave uses reprova, em vez de passar calada.

const USES = /^\s*(?:-\s+)?uses:\s+(["']?)([^\s"']+)\1\s*(?:#.*)?$/;
const PARECE_USES = /(?:^|[\s[{,"'])uses["']?\s*(?::|$)|"[^"]*\\[xuU][^"]*"\s*:|\?\s+"[^"]*\\/;

function actions() {
  const arquivos = versionados();
  const fluxos = [...arquivos.keys()].filter((nome) => /^\.github\/workflows\/[^/]+\.ya?ml$|(?:^|\/)action\.ya?ml$/.test(nome));
  if (fluxos.length === 0) return { pulado: 'sem workflow em .github/workflows' };

  // Linhas da tabela: | [dono/repo](endereço) ... | versão | `hash` | ...
  const registradas = new Set();
  for (const linha of arquivos.get('docs/third-party.md') ? le('docs/third-party.md').split('\n') : []) {
    const m = /^\| *\[([^\]]+)\]\([^)]*\)[^|]*\|[^|]*\| *`([0-9a-f]{40})` *\|/.exec(linha);
    if (m) registradas.add(`${m[1].toLowerCase()}@${m[2]}`);
  }

  const problemas = [];
  let total = 0;
  for (const fluxo of fluxos) {
    if (!arquivos.get(fluxo)) {
      problemas.push(`${fluxo}:1: não é um arquivo comum`);
      continue;
    }
    le(fluxo).split('\n').forEach((linha, i) => {
      if (/^\s*#/.test(linha) || !PARECE_USES.test(linha)) return;
      const onde = `${fluxo}:${i + 1}`;
      const alvo = USES.exec(linha)?.[2];
      total++;
      if (alvo?.startsWith('./')) {
        // Do próprio repositório: o arquivo dela precisa estar versionado, e então também é conferido.
        const local = posix.normalize(alvo).replace(/\/$/, '');
        const candidatos = [local, posix.join(local, 'action.yml'), posix.join(local, 'action.yaml')];
        if (!candidatos.some((nome) => fluxos.includes(nome))) problemas.push(`${onde}: ${alvo} não é action nem workflow versionado aqui`);
        return;
      }
      const m = /^([\w.-]+\/[\w.-]+)(?:\/[^@]+)?@([0-9a-f]{40})$/.exec(alvo ?? '');
      if (!alvo) problemas.push(`${onde}: uses fora da forma "uses: dono/repo@hash" numa linha só`);
      else if (!m) problemas.push(`${onde}: ${alvo} não está fixada por hash completo de commit`);
      else if (!registradas.has(`${m[1].toLowerCase()}@${m[2]}`)) problemas.push(`${onde}: ${alvo} não está em docs/third-party.md com esse hash`);
    });
  }
  return {
    problemas,
    conserto: 'fixe pelo hash de 40 dígitos e registre action, versão, commit e licença em docs/third-party.md',
    resumo: `${total} uso(s) de action em ${fluxos.length} arquivo(s)`,
  };
}

// ---------------------------------------------------------------- saída

const REGRAS = { dco, links: linksLocais, 'licenças': licencas, actions };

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
