// Formato 1 da cadeia (ADR 0027). Sem importação nenhuma: roda igual no Node e no navegador.
export const PREFIXO = 'reinhold/cadeia/1/sha-256\n';
export const TIPOS = ['genese', 'ativo', 'conta', 'transacao'];
const TEXTO = /^[\x21-\x7e]{1,300}$/, INTEIRO = /^(0|[1-9][0-9]{0,18})$/;
const VALOR = /^(0|-?[1-9][0-9]*|-?(0|[1-9][0-9]*)\.[0-9]*[1-9])$/;
const recusa = (m) => { throw new Error('R0009 ' + m); };
const exige = (re, v, nome) => (typeof v === 'string' && re.test(v) ? v : recusa(nome + ' fora da forma canônica: ' + JSON.stringify(v)));
export const texto = (v, n = 'texto') => exige(TEXTO, v, n), inteiro = (v, n = 'inteiro') => (BigInt(exige(INTEIRO, v, n)) < 2n ** 63n ? v : recusa(n + ' grande demais'));
export const valor = (v) => exige(VALOR, v, 'valor');
// Entrada do motor: aceita 1.50 e guarda 1.5; não aceita número do JavaScript, expoente nem sinal de mais.
export const normaliza = (v) => {
  if (typeof v !== 'string' || !/^-?[0-9]+(\.[0-9]+)?$/.test(v)) recusa('valor ' + JSON.stringify(v));
  let [i, f = ''] = v.replace('-', '').split('.'); i = i.replace(/^0+(?=.)/, ''); f = f.replace(/0+$/, '');
  const s = f ? i + '.' + f : i; return s === '0' ? s : (v[0] === '-' ? '-' : '') + s;
};
export function bytesDoElo(e) {
  let s = new Uint8Array(1024), i = 0;
  const cabe = (k) => { if (i + k > s.length) { const m = new Uint8Array(2 * (i + k)); m.set(s); s = m; } };
  const n = (k) => { cabe(4); s[i++] = k >>> 24; s[i++] = k >>> 16; s[i++] = k >>> 8; s[i++] = k; };
  const puro = (x) => { cabe(x.length); for (let j = 0; j < x.length; j++) s[i++] = x.charCodeAt(j); }; // todo texto já foi conferido como ASCII
  const b = (x) => { n(x.length); cabe(x.length); s.set(x, i); i += x.length; }, t = (x) => { n(x.length); puro(x); };
  puro(PREFIXO);
  const opcional = (x) => { if (x === null) n(0); else { n(1); t(texto(x)); } };
  if (!TIPOS.includes(e.tipo)) recusa('tipo ' + e.tipo);
  const genese = e.tipo === 'genese';
  if (genese !== (e.posicao === '0') || (genese && e.chave !== null) || e.anterior.length !== (genese ? 0 : 32)) recusa('primeiro elo');
  t(e.tipo); t(inteiro(e.posicao)); b(e.anterior); t(inteiro(e.quando)); t(texto(e.operador)); opcional(e.chave);
  if (genese) t(exige(/^[0-9a-f]{32}$/, e.identificador, 'identificador'));
  if (e.tipo === 'ativo') { t(texto(e.ativo)); t(inteiro(e.casas)); t(valor(e.teto)); if (e.teto === '0' || e.teto[0] === '-') recusa('teto'); }
  if (e.tipo === 'conta') { t(inteiro(e.conta)); t(texto(e.ativo)); t(exige(/^[01]$/, e.nunca_negativa, 'nunca_negativa')); }
  if (e.tipo === 'transacao') { n(e.lancamentos.length); for (const l of e.lancamentos) { t(inteiro(l.conta)); t(valor(l.valor)); if (l.valor === '0') throw new Error('R0008 valor zero'); } }
  if (!genese) {
    if (!e.registro) n(0);
    else { n(1); t(texto(e.registro.nome)); n(e.registro.campos.length); for (const [k, v] of e.registro.campos) { t(texto(k)); t(texto(v)); } }
  }
  return s.slice(0, i);
}
export const hex = (u) => Array.from(u, (x) => x.toString(16).padStart(2, '0')).join('');
export const sha256 = async (u) => new Uint8Array(await crypto.subtle.digest('SHA-256', u));
