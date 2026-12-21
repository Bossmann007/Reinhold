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
// Registros do cenário: tipo do elo e campos em ordem. O motor recebe esta tabela do cenário e continua neutro.
const POS = (v) => (valor(v) === '0' || v[0] === '-' ? recusa('valor não positivo') : v), ATIVO = (v) => exige(/^rhsim:(0|[1-9][0-9]{0,31})\/(slip44|token):(0|[1-9][0-9]{0,127})$/, v, 'ativo'), TXID = (v) => exige(/^[0-9a-f]{64}$/, v, 'txid'), PAPEL = (v) => exige(/^(disponivel|em_saque|carteira)$/, v, 'papel');
export const REGISTROS = {
  ativo: ['ativo', { confirmacoes: inteiro }], conta: ['conta', { papel: PAPEL, cliente: texto }],
  deposito: ['transacao', { cliente: texto, ativo: ATIVO, saida_txid: TXID, saida_pos: inteiro, valor: POS }], retencao: ['transacao', { saque: inteiro, cliente: texto, ativo: ATIVO, retido: POS }],
  confirmacao: ['transacao', { saque: inteiro, enviado: POS, saida_txid: TXID, saida_pos: inteiro }], liberacao: ['transacao', { saque: inteiro, entrada_txid: TXID, entrada_pos: inteiro, gasta_por: TXID }],
};
function confereRegistro(tipo, r, chave) {
  if (!r) { if (tipo !== 'transacao') recusa('elo sem registro'); return; }
  const [t, campos] = Object.hasOwn(REGISTROS, r.nome) ? REGISTROS[r.nome] : recusa('registro ' + r.nome); if (t !== tipo) recusa('registro no tipo errado');
  if (chave === null && (r.nome === 'deposito' || r.nome === 'retencao')) throw new Error('R0003 pedido sem chave');
  let nomes = Object.keys(campos); if (r.nome === 'conta' && r.campos[0]?.[1] === 'carteira') nomes = ['papel']; if (r.nome === 'liberacao' && r.campos.length === 1) nomes = ['saque'];
  if (nomes.join() !== r.campos.map(([k]) => k).join()) recusa('campos do registro ' + r.nome); for (const [k, v] of r.campos) campos[k](v);
}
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
  if (e.tipo === 'ativo') { t(ATIVO(e.ativo)); t(inteiro(e.casas)); t(valor(e.teto)); if (e.teto === '0' || e.teto[0] === '-') recusa('teto'); }
  if (e.tipo === 'conta') { t(inteiro(e.conta)); t(ATIVO(e.ativo)); t(exige(/^[01]$/, e.nunca_negativa, 'nunca_negativa')); }
  if (e.tipo === 'transacao') { n(e.lancamentos.length); for (const l of e.lancamentos) { t(inteiro(l.conta)); t(valor(l.valor)); if (l.valor === '0') throw new Error('R0008 valor zero'); } }
  if (!genese) {
    confereRegistro(e.tipo, e.registro, e.chave);
    if (!e.registro) n(0);
    else { n(1); t(texto(e.registro.nome)); n(e.registro.campos.length); for (const [k, v] of e.registro.campos) { t(texto(k)); t(texto(v)); } }
  }
  return s.slice(0, i);
}
export const hex = (u) => Array.from(u, (x) => x.toString(16).padStart(2, '0')).join('');
export const sha256 = async (u) => new Uint8Array(await crypto.subtle.digest('SHA-256', u));
