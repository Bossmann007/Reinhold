// Formas ingênuas de juntar campos colidem; o formato proposto não.
import { bytesDoElo, hex, normaliza, valor, texto } from './formato.mjs';
const e = (chave, operador = 'op') => ({ tipo: 'transacao', posicao: '1', anterior: new Uint8Array(32), quando: '0', operador, chave, lancamentos: [] });
const junta = (x) => [x.operador, x.chave ?? ''].join('|');
const difere = (a, b) => hex(bytesDoElo(a)) !== hex(bytesDoElo(b)); let falhas = 0; const diz = (n, v, esp) => { if (v !== esp) falhas++; console.log((v === esp ? 'ok    ' : 'FALHA ') + n.padEnd(58), v); };
diz('separador "|": ("a|b","c") e ("a","b|c") dão os mesmos bytes', junta(e('c', 'a|b')) === junta(e('b|c', 'a')), true);
diz('formato: os mesmos dois elos dão bytes diferentes', difere(e('c', 'a|b'), e('b|c', 'a')), true);
diz('separador: chave ausente e chave vazia dão os mesmos bytes', junta(e(null)) === junta(e('')), true);
const R = (f) => { try { return f(); } catch (x) { return x.message.slice(0, 5); } };
diz('formato: chave vazia é recusada', R(() => bytesDoElo(e(''))), 'R0009');
diz('TextEncoder: dois textos JS inválidos viram os mesmos bytes', hex(new TextEncoder().encode('\ud800')) === hex(new TextEncoder().encode('\udfff')), true);
diz('formato: texto fora do ASCII visível é recusado', R(() => texto('\ud800')), 'R0009');
for (const [a, b] of [['1.50', '1.5'], ['1.5', '1.5'], ['-0.00', '0'], ['007', '7'], ['100', '100'], ['0.000000000000000000000001', '0.000000000000000000000001']]) diz(`normaliza ${a}`, normaliza(a), b);
for (const a of ['1e3', '+1', '', '.5', '1.', 'NaN', ' 1', 1.5]) diz(`normaliza recusa ${JSON.stringify(a)}`, R(() => normaliza(a)), 'R0009');
for (const a of ['1.50', '-0', '01', '1e3', '0.0']) diz(`forma canônica recusa ${a}`, R(() => valor(a)), 'R0009');
diz('primeiro byte do elo não é 0x00 nem 0x01 (prefixos da RFC 6962)', bytesDoElo(e(null))[0], 0x72);
diz('registro com nome novo cabe no formato 1, sem mudar a gramática', bytesDoElo({ ...e(null), registro: { nome: 'forma-nova', campos: [['deposito', '4']] } }).length > 0, true);
process.exit(falhas ? 1 : 0);
