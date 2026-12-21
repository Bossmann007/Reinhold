// Ordem das travas: ponta antes das contas. Controles: a ordem inversa e a trava na última linha.
import { con, criaBanco, semeia, grava, deposito, retencao, L, exporta, ponta } from './motor.mjs'; import { verifica } from './verificador.mjs';
const su = await con('postgres', 'postgres'); await su.query("alter system set deadlock_timeout='50ms'"); await su.query('select pg_reload_conf()');
const dono = await criaBanco('fc_impasse'); const N = 8; const m = await Promise.all(Array.from({ length: N }, () => con('reinhold_motor', 'fc_impasse')));
await semeia(m[0], 4);
// Duas contas de carteira a mais, sem forma de cliente, para lançar em ordem cruzada.
for (const id of ['100', '101']) await grava(m[0], { tipo: 'conta', linha: { id, ativo: L(1, '1').ativo, nunca_negativa: '0', papel: 'carteira', cliente: null } });
const cont = (o, r) => { o[r] = (o[r] || 0) + 1; }; const cruza = (i) => ({ tipo: 'transacao', lancamentos: i % 2 ? [L(100, '1'), L(101, '-1')] : [L(101, '1'), L(100, '-1')] });
const barreira = (k) => { let n = 0, solta; const p = new Promise((r) => (solta = r)); return () => { if (++n === k) solta(); return p; }; };
let falhas = 0; const diz = (nome, r, ok) => { if (!ok) falhas++; console.log((ok ? 'ok    ' : 'FALHA ') + nome.padEnd(64) + JSON.stringify(r)); };
{ const r = {}; for (let k = 0; k < 100; k++) for (const x of await Promise.all([grava(m[0], cruza(0)), grava(m[1], cruza(1))])) cont(r, x); diz('proposta: 2 conexões, contas em ordem cruzada, 100 rodadas', r, r.aceito === 200); }
{ const r = {}; for (let k = 0; k < 50; k++) for (const x of await Promise.all(m.map((c, i) => grava(c, i === 7 ? { tipo: 'conta', linha: { id: String(1000 + k), ativo: L(1, '1').ativo, nunca_negativa: '0', papel: 'carteira', cliente: null } } : i > 4 ? deposito(i - 4, `i${k}-${i}`, '1') : cruza(i))))) cont(r, x); diz('proposta: 8 conexões, cruzadas, depósitos e cadastro, 50 rodadas', r, r.aceito === 400); }
{ const r = {}; await m[0].query('begin'); try { await m[0].query('select 1 from conta where id=100 for no key update'); cont(r, 'aceito'); } catch (e) { cont(r, e.code); } await m[0].query('rollback'); diz('papel do motor tentando travar uma conta antes da ponta', r, r['42501'] === 1); }
const d2 = await con('reinhold_dono', 'fc_impasse');
const roda = async (passos) => { const r = {}; for (let k = 0; k < 20; k++) { const b = barreira(2); for (const x of await Promise.all(passos.map(async ([c, um, dois]) => { await c.query('begin'); try { await c.query(um); await b(); await c.query(dois); await c.query('commit'); return 'aceito'; } catch (e) { await c.query('rollback'); return e.code; } }))) cont(r, x); } return r; };
const P = 'select 1 from ponta for no key update', C = (i) => `select 1 from conta where id=${i} for no key update`;
{ const r = await roda([[dono, P, C(100)], [d2, C(100), P]]); diz('controle: uma conexão ponta→conta, outra conta→ponta, 20 rodadas', r, r['40P01'] === 20); }
{ const s = await grava(m[0], retencao(1, '1', '1')); const S = 'select 1 from saque where id=1 for no key update', T = 'select * from tranca_ponta()';
  const r = await roda([[m[0], T, S], [m[1], S, T]]); diz('LIMITE: motor trava o saque com SELECT antes da ponta', r, s === 'aceito' && r['40P01'] === 20);
  const F = `update saque set tx_encerramento=0 where id=1`, z = {}; for (let k = 0; k < 20; k++) for (const x of await Promise.all([m[0], m[1]].map(async (c, i) => { await c.query('begin'); try { if (i) await c.query(F); else { await c.query(T); await c.query(F); } return 'aceito'; } catch (e) { return e.code; } finally { await c.query('rollback'); } }))) cont(z, x);
  diz('proposta: UPDATE no saque sem ler a ponta antes, 20 rodadas', z, z.aceito === 40); }
{ const r = await roda([[dono, C(100), C(101)], [d2, C(101), C(100)]]); diz('controle: sem ponta, contas em ordem cruzada, 20 rodadas', r, r['40P01'] === 20); }
// Controle: em vez da linha ponta, travar a última linha da cadeia. Quem espera acorda com a linha velha.
{ await dono.query('alter table elo disable trigger completo'); const r = {}; for (let k = 0; k < 20; k++) { const velha = (await dono.query('select max(posicao)::int p from elo')).rows[0].p; await dono.query('begin'); const q = 'select posicao::int p from elo order by posicao desc limit 1 for no key update'; await dono.query(q); await d2.query('begin'); const espera = d2.query(q);
    await new Promise((s) => setTimeout(s, 15)); await dono.query(`insert into elo select posicao+1,'1','sha-256','transacao',hash,quando,'op-1',null,sha256(hash) from ponta`); await dono.query('commit'); cont(r, (await espera).rows[0].p === velha ? 'leu a ponta velha' : 'leu a ponta nova'); await d2.query('rollback'); }
  await dono.query('alter table elo enable trigger completo'); diz('controle: travar o último elo com ORDER BY, 20 rodadas', r, r['leu a ponta velha'] === 20); }
// Conexão que para segurando a ponta: o limite de ociosidade solta a fila.
{ const a = await con('reinhold_motor', 'fc_impasse', { idle_in_transaction_session_timeout: 300 }); await a.query('begin'); await a.query('select * from tranca_ponta()'); const t = performance.now(); const x = await grava(m[0], cruza(0)); const dt = Math.round(performance.now() - t); diz('conexão parada com a ponta travada, limite de 300 ms', { [x]: 1, esperou_ms: dt }, x === 'aceito' && dt > 200 && dt < 2000); }
// A ponta e os saldos da prova: em READ COMMITTED, uma gravação no meio separa os dois; em REPEATABLE READ, não.
for (const [nivel, junto] of [['read committed', false], ['repeatable read', true]]) { await dono.query(`begin isolation level ${nivel} read only`); const saldo = (await dono.query("select sum(saldo)::text s from conta where cliente is not null")).rows[0].s; const g = await grava(m[0], deposito(1, 'corte-' + nivel.slice(0, 4), '1')); const p = (await dono.query('select posicao::text p from ponta')).rows[0].p; await dono.query('commit');
  const ate = (await dono.query('select sum(v)::text s from lanc l join conta c on c.id=l.conta where cliente is not null and tx <= $1', [p])).rows[0].s; diz(`${junto ? 'leitura da prova' : 'controle, leitura'} em ${nivel}, com gravação no meio`, { devido_lido: saldo, devido_ate_a_ponta: ate }, g === 'aceito' && (+saldo === +ate) === junto); }
await su.query('alter system reset deadlock_timeout'); await su.query('select pg_reload_conf()');
await Promise.all([...m.map((c) => c.end()), dono.end(), d2.end(), su.end()]); process.exit(falhas ? 1 : 0);
