// Custo da trava na ponta, com as mesmas linhas gravadas em três modos:
// fila = proposta; carteira = sem ponta, só a trava das contas do ADR 0016 (todo depósito trava a carteira); livre = sem ponta e sem carteira.
// "carteira" e "livre" são controles: a cadeia deles não encadeia.
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'; import { createHash } from 'node:crypto';
import { con, criaBanco, semeia, grava, deposito, exporta, ponta, BTC, L } from './motor.mjs'; import { verifica } from './verificador.mjs';
if (!isMainThread) {
  const { k, modo, ms } = workerData, c = await con('reinhold_motor', 'fc_' + modo); let n = 0; const ruim = {};
  const fim = performance.now() + ms; while (performance.now() < fim) { const r = await grava(c, deposito(1 + (k * 100 + (n % 100)), `${workerData.r}-${k}-${n}`, '1')); if (r === 'aceito') n++; else { ruim[r] = 1; break; } }
  await c.end(); parentPort.postMessage({ n, ruim });
} else if (process.argv[2] === 'verificar') {
  const { bytesDoElo, sha256, hex } = await import('./formato.mjs'); const { registroDe } = await import('./verificador.mjs');
  const T = 100000, CL = 10000, d = { elo: [], cadeia: [{ elo: '0', identificador: '0'.repeat(32) }], ativo: [{ id: BTC, casas: '8', teto: '21000000', confirmacoes: '6', elo: '1' }], conta: [], lanc: [], deposito: [], saque: [] }; let ant = new Uint8Array(0), pos = 0;
  const poe = (tipo, x) => { const e = { tipo, posicao: String(pos), anterior: ant, quando: '1700000000000', operador: 'op-1', chave: null, ...x }; const h = new Uint8Array(createHash('sha256').update(bytesDoElo(e)).digest()); d.elo.push({ posicao: e.posicao, versao: '1', algoritmo: 'sha-256', tipo, anterior: hex(ant), quando: e.quando, operador: 'op-1', chave: e.chave, hash: hex(h) }); ant = h; pos++; };
  poe('genese', d.cadeia[0]); poe('ativo', { ativo: BTC, casas: '8', teto: '21000000', registro: registroDe.ativo(d.ativo[0]) });
  const conta = (id, papel, cliente, nn) => { const c = { id: String(id), ativo: BTC, nunca_negativa: nn, papel, cliente, saldo: '0', elo: String(pos) }; d.conta.push(c); poe('conta', { conta: c.id, ativo: BTC, nunca_negativa: nn, registro: registroDe.conta(c) }); return c; };
  const w = conta(1, 'carteira', null, '0'), cs = [null]; for (let i = 1; i <= CL; i++) { cs.push(conta(2 * i, 'disponivel', 'c-' + i, '1')); conta(2 * i + 1, 'em_saque', 'c-' + i, '1'); }
  for (let t = 0; t < T; t++) { const i = 1 + (t % CL), p = deposito(i, t, '1'), D = { tx: String(pos), ...p.registro.linha }; p.lancamentos.forEach((l, j) => d.lanc.push({ tx: String(pos), linha: String(j + 1), ...l })); d.deposito.push(D); cs[i].saldo = String(+cs[i].saldo + 1); w.saldo = String(+w.saldo - 1); poe('transacao', { chave: p.chave, lancamentos: p.lancamentos, registro: registroDe.deposito(D) }); }
  for (let r = 0; r < Number(process.argv[3] ?? 3); r++) { const t = performance.now(); const n = await verifica(d, [hex(ant)]); console.log(`verificar ${n} elos (${T} transações, ${CL} clientes): ${((performance.now() - t) / 1000).toFixed(1)} s`); }
} else {
  const su = await con('postgres', 'postgres'); console.log((await su.query('select version()')).rows[0].version.slice(0, 18), 'soquete local; node', process.version);
  for (const b of ['fc_fila', 'fc_carteira', 'fc_livre']) { const d = await criaBanco(b), m = await con('reinhold_motor', b); await semeia(m, 800);
    const sem = b === 'fc_livre'; if (b !== 'fc_fila') await d.query(`create sequence s start 100000; grant usage on s to reinhold_motor; alter table elo disable trigger elo_na_ponta; alter table deposito disable trigger ponta_antes; alter table saque disable trigger ponta_antes;
      create or replace function tranca_ponta(out posicao bigint, out hash bytea, out quando bigint) language sql security definer set search_path=public,pg_temp as $$ select nextval('s'), sha256(currval('s')::text::bytea), 0::bigint $$;
      create or replace function aplica_saldo() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$ begin perform 1 from conta where id in (select conta from novos) ${sem ? "and papel <> 'carteira'" : ''} order by id for no key update; perform set_config('reinhold.aplicando','sim',true);
        update conta c set saldo = trim_scale(c.saldo+s.total) from (select conta, sum(v) total from novos group by conta) s where c.id=s.conta ${sem ? "and c.papel <> 'carteira'" : ''}; perform set_config('reinhold.aplicando','',true); return null; end $$;`);
    await m.end(); await d.end(); }
  const ms = 1500; for (const fsync of ['on', 'off']) { await su.query(`alter system set fsync=${fsync}`); await su.query('select pg_reload_conf()'); await new Promise((r) => setTimeout(r, 200));
    for (const modo of ['fila', 'carteira', 'livre']) for (const N of [1, 8]) { const v = []; for (let r = 0; r < 3; r++) { const x = await Promise.all(Array.from({ length: N }, (_, k) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { k, modo, ms, r: `${fsync}${N}${r}` } }); w.on('message', ok); w.on('error', no); }))); const ruim = Object.assign({}, ...x.map((y) => y.ruim)); if (Object.keys(ruim).length) console.log('ERRO', ruim); v.push(Math.round(x.reduce((a, y) => a + y.n, 0) / (ms / 1000))); } v.sort((a, b) => a - b); console.log(`fsync ${fsync.padEnd(3)} ${modo.padEnd(8)} ${N} conexões: ${v[0]} a ${v[2]} transações/s`); } }
  await su.query('alter system reset fsync'); await su.query('select pg_reload_conf()');
  const d = await con('reinhold_dono', 'fc_fila'); console.log('cadeia gravada pela medição:', await verifica(await exporta(d), [await ponta(d)]), 'elos conferem'); await d.end(); await su.end();
}
