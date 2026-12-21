// Motor de teste: trava a ponta, calcula o elo, grava tudo numa transação do banco.
import fs from 'node:fs'; import { createHash, randomBytes } from 'node:crypto';
import { bytesDoElo, normaliza } from './formato.mjs'; import { registroDe } from './verificador.mjs';
export const con = async (user, database, extra = {}) => { const { default: pg } = await import('pg'); const c = new pg.Client({ host: '/tmp', port: 5433, user, database, ...extra }); c.on('error', () => {}); await c.connect(); return c; };
export async function criaBanco(nome) {
  const su = await con('postgres', 'postgres');
  for (const r of ['reinhold_dono', 'reinhold_motor']) await su.query(`do $$ begin create role ${r} login nosuperuser; exception when duplicate_object or unique_violation then null; end $$`);
  await su.query(`drop database if exists ${nome} with (force)`); await su.query(`create database ${nome} owner reinhold_dono`); await su.query(`revoke temporary on database ${nome} from public`); await su.end();
  const dono = await con('reinhold_dono', nome); await dono.query(fs.readFileSync(new URL('./esquema.sql', import.meta.url), 'utf8'));
  for (const { p } of (await dono.query("select oid::regprocedure::text p from pg_proc where pronamespace='public'::regnamespace")).rows) await dono.query(`alter function ${p} set search_path = public, pg_temp`);
  await dono.query(`grant select on all tables in schema public to reinhold_motor; grant insert on elo, cadeia, ativo, conta, lanc, deposito, saque to reinhold_motor; grant update (tx_encerramento, enviado, saida_txid, saida_pos, entrada_txid, entrada_pos, gasta_por) on saque to reinhold_motor`);
  return dono;
}
const ins = (c, t, o) => { const k = Object.keys(o); return c.query(`insert into ${t} (${k}) values (${k.map((_, i) => '$' + (i + 1))})`, Object.values(o)); };
export async function grava(c, pedido, { quando = String(Date.now()), operador = 'op-1', antes, depois } = {}) {
  await c.query('begin');
  try {
    const p = (await c.query('select posicao::text, hash, quando::text from tranca_ponta()')).rows[0]; if (antes) await antes();
    const e = { tipo: pedido.tipo, posicao: String(BigInt(p.posicao) + 1n), anterior: new Uint8Array(p.hash), quando: BigInt(quando) > BigInt(p.quando) ? quando : p.quando, operador, chave: pedido.chave ?? null };
    const l = pedido.linha, x = pedido.registro;
    if (e.tipo === 'genese') e.identificador = l.identificador;
    if (e.tipo === 'ativo') Object.assign(e, { ativo: l.id, casas: l.casas, teto: l.teto, registro: registroDe.ativo(l) });
    if (e.tipo === 'conta') Object.assign(e, { conta: l.id, ativo: l.ativo, nunca_negativa: l.nunca_negativa, registro: registroDe.conta(l) });
    if (e.tipo === 'transacao') { e.lancamentos = pedido.lancamentos.map((y) => ({ ...y, valor: normaliza(y.valor) })); if (e.lancamentos.some((y) => y.valor === '0')) throw new Error('R0008 valor zero'); if (x) e.registro = registroDe[x.nome](x.linha); }
    const hash = createHash('sha256').update(bytesDoElo(e)).digest();
    await ins(c, 'elo', { posicao: e.posicao, versao: '1', algoritmo: 'sha-256', tipo: e.tipo, anterior: Buffer.from(e.anterior), quando: e.quando, operador, chave: e.chave, hash });
    if (l) await ins(c, e.tipo === 'genese' ? 'cadeia' : e.tipo, { ...l, elo: e.posicao });
    if (e.lancamentos) await c.query('insert into lanc (tx, linha, conta, ativo, v) values ' + e.lancamentos.map((_, i) => `($1,${i + 1},$${3 * i + 2},$${3 * i + 3},$${3 * i + 4})`), [e.posicao, ...e.lancamentos.flatMap((y) => [y.conta, y.ativo, y.valor])]);
    if (x?.nome === 'deposito') await ins(c, 'deposito', { tx: e.posicao, ...x.linha });
    if (x?.nome === 'retencao') await ins(c, 'saque', { tx_retencao: e.posicao, ...x.linha });
    if (x?.nome === 'confirmacao') await c.query('update saque set tx_encerramento=$1, enviado=$2, saida_txid=$3, saida_pos=$4 where id=$5', [e.posicao, x.linha.enviado, x.linha.saida_txid, x.linha.saida_pos, x.linha.id]);
    if (x?.nome === 'liberacao') await c.query('update saque set tx_encerramento=$1, entrada_txid=$2, entrada_pos=$3, gasta_por=$4 where id=$5', [e.posicao, x.linha.entrada_txid, x.linha.entrada_pos, x.linha.gasta_por, x.linha.id]);
    if (depois) await depois();
    await c.query('commit'); return 'aceito';
  } catch (e) { await c.query('rollback').catch(() => {}); return `recusado ${e.code || e.message}${e.constraint ? ' ' + e.constraint : ''}`; }
}
export const BTC = 'rhsim:1/slip44:0', txid = (n) => createHash('sha256').update('sintetico ' + n).digest('hex');
export const L = (conta, valor) => ({ conta: String(conta), ativo: BTC, valor });
export async function semeia(c, clientes = 2) {
  const r = [await grava(c, { tipo: 'genese', linha: { identificador: '00112233445566778899aabbccddeeff' } }), await grava(c, { tipo: 'ativo', linha: { id: BTC, casas: '8', teto: '21000000', confirmacoes: '6' } }),
    await grava(c, { tipo: 'conta', linha: { id: '1', ativo: BTC, nunca_negativa: '0', papel: 'carteira', cliente: null } })];
  for (let i = 1; i <= clientes; i++) for (const [k, papel] of [[0, 'disponivel'], [1, 'em_saque']]) r.push(await grava(c, { tipo: 'conta', linha: { id: String(2 * i + k), ativo: BTC, nunca_negativa: '1', papel, cliente: 'c-' + i } }));
  if (r.some((x) => x !== 'aceito')) throw new Error(r.join(';'));
}
export const deposito = (i, n, v = '5', chave = 'dep-' + n) => ({ tipo: 'transacao', chave, lancamentos: [L(2 * i, v), L(1, v[0] === '-' ? v.slice(1) : '-' + v)], registro: { nome: 'deposito', linha: { cliente: 'c-' + i, ativo: BTC, saida_txid: txid(n), saida_pos: '0', valor: normaliza(v) } } });
export const retencao = (i, id, v) => ({ tipo: 'transacao', chave: 'ret-' + id, lancamentos: [L(2 * i, '-' + v), L(2 * i + 1, v)], registro: { nome: 'retencao', linha: { id, cliente: 'c-' + i, ativo: BTC, retido: v } } });
export async function exporta(c) {
  const q = async (s) => (await c.query(s)).rows;
  return { elo: await q("select posicao::text, versao, algoritmo, tipo, encode(anterior,'hex') anterior, quando::text, operador::text, chave::text, encode(hash,'hex') hash from elo"), cadeia: await q('select elo::text, identificador from cadeia'),
    ativo: await q('select id::text, casas::text, teto::text, confirmacoes::text, elo::text from ativo'), conta: await q('select id::text, ativo, nunca_negativa::int::text, papel, cliente::text, saldo::text, elo::text from conta'),
    lanc: await q('select tx::text, linha::text, conta::text, ativo, v::text valor from lanc'), deposito: await q('select tx::text, cliente::text, ativo, saida_txid, saida_pos::text, valor::text from deposito'),
    saque: await q('select id::text, cliente::text, ativo, retido::text, tx_retencao::text, tx_encerramento::text, enviado::text, saida_txid, saida_pos::text, entrada_txid, entrada_pos::text, gasta_por from saque') };
}
export const ponta = async (c) => (await c.query("select encode(hash,'hex') h from ponta")).rows[0].h;
export const tenta = async (c, sql) => { try { await c.query('begin'); await c.query(sql); await c.query('commit'); return 'aceito'; } catch (e) { await c.query('rollback'); return `recusado ${e.code}${e.constraint ? ' ' + e.constraint : ''}`; } };
