// Duas conexões gravando ao mesmo tempo em contas diferentes: a cadeia bifurca?
import pg from 'pg'; import { createHash } from 'node:crypto';
const novo = async () => { const c = new pg.Client({ host:'/tmp', port:5433, user:'postgres', database:'cadeia' }); await c.connect(); return c; };
const h = (ant, corpo) => createHash('sha256').update(ant + '|' + corpo).digest('hex');
const adm = await novo();
async function monta(unico) {
  await adm.query(`drop table if exists elo, ponta; create table elo (id int generated always as identity primary key, anterior text not null ${unico ? 'unique' : ''}, hash text not null);
    create table ponta (um bool primary key default true check (um), hash text not null); insert into ponta values (true,'genese'); insert into elo (anterior,hash) values ('-','genese');`);
}
async function grava(c, corpo, modo, barreira) {
  await c.query('begin');
  try {
    const { rows } = modo === 'trava' ? await c.query('select hash from ponta for no key update') : await c.query('select hash from elo order by id desc limit 1');
    if (modo !== 'trava') await barreira();
    const x = h(rows[0].hash, corpo);
    await c.query('insert into elo (anterior,hash) values ($1,$2)', [rows[0].hash, x]);
    if (modo === 'trava') await c.query('update ponta set hash=$1', [x]);
    await c.query('commit'); return 'aceito';
  } catch (e) { await c.query('rollback'); return e.code; }
}
const a = await novo(), b = await novo(); const N = 50;
for (const [nome, unico, modo] of [['sem trava', false, 'ingenuo'], ['UNIQUE(anterior)', true, 'ingenuo'], ['trava na ponta', true, 'trava']]) {
  let bif = 0; const res = {};
  for (let i = 0; i < N; i++) {
    await monta(unico);
    let n = 0, solta; const p = new Promise(r => solta = r); const barreira = () => { if (++n === 2) solta(); return p; };
    for (const r of await Promise.all([grava(a, 'tx-a', modo, barreira), grava(b, 'tx-b', modo, barreira)])) res[r] = (res[r] || 0) + 1;
    const { rows } = await adm.query('select count(*)::int n from (select anterior from elo group by anterior having count(*) > 1) x'); if (rows[0].n) bif++;
  }
  console.log(nome.padEnd(18), 'bifurcou', bif + '/' + N, JSON.stringify(res));
}
await Promise.all([a.end(), b.end(), adm.end()]);
