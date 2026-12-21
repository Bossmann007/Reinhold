// Verificador: recebe as tabelas exportadas (tudo texto) e TODAS as pontas da série de provas, da mais antiga à mais nova.
import { bytesDoElo, sha256, hex } from './formato.mjs';
const casas = (v) => (v.split('.')[1] || '').length;
const menor = (v, k) => BigInt(v.replace('.', '') + '0'.repeat(k - casas(v)));
const pares = (o) => Object.entries(o).filter(([, v]) => v !== null);
export const registroDe = {
  ativo: (a) => ({ nome: 'ativo', campos: pares({ confirmacoes: a.confirmacoes }) }),
  conta: (c) => ({ nome: 'conta', campos: pares({ papel: c.papel, cliente: c.cliente }) }),
  deposito: (d) => ({ nome: 'deposito', campos: pares({ cliente: d.cliente, ativo: d.ativo, saida_txid: d.saida_txid, saida_pos: d.saida_pos, valor: d.valor }) }),
  retencao: (s) => ({ nome: 'retencao', campos: pares({ saque: s.id, cliente: s.cliente, ativo: s.ativo, retido: s.retido }) }),
  confirmacao: (s) => ({ nome: 'confirmacao', campos: pares({ saque: s.id, enviado: s.enviado, saida_txid: s.saida_txid, saida_pos: s.saida_pos }) }),
  liberacao: (s) => ({ nome: 'liberacao', campos: pares({ saque: s.id, entrada_txid: s.entrada_txid, entrada_pos: s.entrada_pos, gasta_por: s.gasta_por }) }),
};
export async function verifica(d, pontas) {
  if (!Array.isArray(pontas) || !pontas.length) throw new Error('falta a série de pontas assinadas');
  const falha = (m) => { throw new Error(m); };
  const por = (lista, campo) => { const m = new Map(); for (const x of lista) { const k = x[campo]; if (k === null) continue; if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; };
  const usos = { cadeia: por(d.cadeia, 'elo'), ativo: por(d.ativo, 'elo'), conta: por(d.conta, 'elo'), lanc: por(d.lanc, 'tx'), deposito: por(d.deposito, 'tx'), retencao: por(d.saque, 'tx_retencao'), encerra: por(d.saque, 'tx_encerramento') };
  let usadas = 0; const pega = (t, k) => { const r = usos[t].get(k) || []; usadas += r.length; return r; };
  const ativos = new Map(), contas = new Map(), saldo = new Map();
  // O dono pode acrescentar elos falsos bem calculados: o que o banco declara é conferido de novo aqui.
  const unico = (nome, lista) => { const v = new Set(); for (const k of lista) { if (v.has(k)) falha(`${nome} repetida: ${k}`); v.add(k); } };
  unico('chave do pedido', d.elo.map((e) => e.chave).filter((k) => k !== null)); unico('saída creditada', d.deposito.map((x) => [x.ativo, x.saida_txid, x.saida_pos].join(' ')));
  unico('saída de saque', d.saque.filter((s) => s.saida_txid !== null).map((s) => [s.ativo, s.saida_txid, s.saida_pos].join(' '))); unico('saque', d.saque.map((s) => s.id)); unico('conta do papel', d.conta.filter((c) => c.cliente !== null).map((c) => [c.cliente, c.ativo, c.papel].join(' ')));
  for (const c of d.conta) if ((c.papel === 'carteira') !== (c.cliente === null) || (c.papel !== 'carteira' && c.nunca_negativa !== '1')) falha(`conta ${c.id}: papel, cliente e nunca negativa não combinam`);
  const forma = (tx, a) => { const D = usos.deposito.get(tx)?.[0], R = usos.retencao.get(tx)?.[0], F = usos.encerra.get(tx)?.[0], x = D || R || F, q = Number(a.casas), m = (v) => menor(v, q); if (!x || x.ativo !== a.id) return null;
    if (D) return [['disponivel', D.cliente, m(D.valor)], ['carteira', null, -m(D.valor)]]; if (R) return [['disponivel', R.cliente, -m(R.retido)], ['em_saque', R.cliente, m(R.retido)]];
    const e = F.enviado === null ? 0n : m(F.enviado), r = m(F.retido); if (e > r || BigInt(F.tx_encerramento) <= BigInt(F.tx_retencao)) return null; return [['em_saque', F.cliente, -r], ['disponivel', F.cliente, r - e], ['carteira', null, e]].filter((l) => l[2] !== 0n); };
  let ant = new Uint8Array(0), quando = 0n, i = 0, achadas = 0;
  for (const e of [...d.elo].sort((a, b) => (BigInt(a.posicao) < BigInt(b.posicao) ? -1 : 1))) {
    if (e.posicao !== String(i)) falha(`posição ${i} faltando ou repetida`);
    if (e.versao !== '1' || e.algoritmo !== 'sha-256') falha(`elo ${i}: formato desconhecido`);
    if (e.anterior !== hex(ant)) falha(`elo ${i}: hash anterior não bate`);
    if (BigInt(e.quando) < quando) falha(`elo ${i}: quando diminuiu`); quando = BigInt(e.quando);
    const c = { tipo: e.tipo, posicao: e.posicao, anterior: ant, quando: e.quando, operador: e.operador, chave: e.chave };
    const um = (r) => (r.length === 1 ? r[0] : falha(`elo ${i}: ${r.length} registros de ${e.tipo}`));
    if (e.tipo === 'genese') c.identificador = um(pega('cadeia', e.posicao)).identificador;
    if (e.tipo === 'ativo') { const a = um(pega('ativo', e.posicao)); if (ativos.has(a.id)) falha('ativo repetido'); ativos.set(a.id, a); Object.assign(c, { ativo: a.id, casas: a.casas, teto: a.teto, registro: registroDe.ativo(a) }); }
    if (e.tipo === 'conta') { const a = um(pega('conta', e.posicao)); if (contas.has(a.id) || !ativos.has(a.ativo)) falha('conta repetida ou sem ativo'); contas.set(a.id, a); saldo.set(a.id, 0n); Object.assign(c, { conta: a.id, ativo: a.ativo, nunca_negativa: a.nunca_negativa, registro: registroDe.conta(a) }); }
    if (e.tipo === 'transacao') {
      const ls = pega('lanc', e.posicao).sort((a, b) => a.linha - b.linha), soma = new Map();
      if (ls.length < 2) falha(`elo ${i}: menos de dois lançamentos`);
      ls.forEach((l, j) => {
        const k = contas.get(l.conta); if (l.linha !== String(j + 1) || !k || k.ativo !== l.ativo) falha(`elo ${i}: lançamento fora do lugar`);
        const a = ativos.get(k.ativo), q = Number(a.casas); if (l.valor === '0' || casas(l.valor) > q) falha(`elo ${i}: R0008/R0009 no valor`);
        const v = menor(l.valor, q), T = menor(a.teto, q); if (v > T || -v > T) falha(`elo ${i}: acima do teto`);
        soma.set(k.ativo, (soma.get(k.ativo) || 0n) + v); saldo.set(l.conta, saldo.get(l.conta) + v);
      });
      for (const v of soma.values()) if (v !== 0n) falha(`elo ${i}: desbalanceado`);
      for (const l of ls) if (contas.get(l.conta).nunca_negativa === '1' && saldo.get(l.conta) < 0n) falha(`elo ${i}: conta negativa`);
      const deCliente = ls.some((l) => contas.get(l.conta).cliente !== null), a1 = ativos.get(ls[0].ativo), chave = (l) => l.join(' ');
      if (deCliente || usos.deposito.has(e.posicao) || usos.retencao.has(e.posicao) || usos.encerra.has(e.posicao)) { const real = ls.map((l) => { const k = contas.get(l.conta); return chave([k.papel, k.cliente, menor(l.valor, Number(a1.casas))]); }).sort().join(';'), quer = forma(e.posicao, a1)?.map(chave).sort().join(';'); if (ls.some((l) => l.ativo !== a1.id) || real !== quer) falha(`elo ${i}: fora da forma`); }
      const r = [...pega('deposito', e.posicao).map(registroDe.deposito), ...pega('retencao', e.posicao).map(registroDe.retencao), ...pega('encerra', e.posicao).map((s) => registroDe[s.enviado === null ? 'liberacao' : 'confirmacao'](s))];
      if (r.length > 1) falha(`elo ${i}: mais de um registro`);
      Object.assign(c, { lancamentos: ls, registro: r[0] });
    }
    ant = await sha256(bytesDoElo(c)); if (hex(ant) !== e.hash) falha(`elo ${i} (${e.tipo}): o hash não bate com os dados`);
    while (achadas < pontas.length && e.hash === pontas[achadas]) achadas++; // duas provas seguidas podem ter a mesma ponta
    i++;
  }
  const linhas = d.cadeia.length + d.ativo.length + d.conta.length + d.lanc.length + d.deposito.length + d.saque.length + d.saque.filter((s) => s.tx_encerramento !== null).length;
  if (usadas !== linhas) falha(`${linhas - usadas} linha(s) sem elo`);
  for (const c of d.conta) if (menor(c.saldo, Number(ativos.get(c.ativo).casas)) !== saldo.get(c.id)) falha(`conta ${c.id}: saldo guardado diverge`);
  if (achadas < pontas.length) falha(`a ponta assinada ${achadas + 1} de ${pontas.length} não aparece na ordem da série`);
  return i;
}
