import pg from 'pg';
import fs from 'node:fs';
const cfg = { host: '/tmp', port: 5433, user: 'postgres' };
const novo = async () => { const c = new pg.Client(cfg); await c.connect(); return c; };
const admin = await novo();
const saque = async (c, tx) => { // debita 0,6 do cliente 1 e credita a conta 2
  await c.query('begin');
  try { await c.query('insert into lanc values ($1,1,-0.6),($1,2,0.6)', [tx]); await c.query('commit'); return 'ok'; }
  catch (e) { await c.query('rollback'); return e.code; }
};
let resumo = { aceitos: 0, recusados: {}, negativos: 0 };
for (let i = 0; i < 50; i++) {
  await admin.query(fs.readFileSync('esquema.sql', 'utf8'));
  const [a, b] = [await novo(), await novo()];
  const r = await Promise.all([saque(a, 1), saque(b, 2)]);
  for (const x of r) x === 'ok' ? resumo.aceitos++ : (resumo.recusados[x] = (resumo.recusados[x] || 0) + 1);
  const s = (await admin.query('select saldo from conta where id=1')).rows[0].saldo;
  if (Number(s) < 0) resumo.negativos++;
  await a.end(); await b.end();
}
console.log('saques concorrentes, 50 rodadas:', JSON.stringify(resumo));

// controle: sem a trava nem o CHECK, o motor "confere e depois grava"
let dobrados = 0;
for (let i = 0; i < 50; i++) {
  await admin.query(`drop table if exists ing; create table ing (conta int, v numeric); insert into ing values (1, 1.0);`);
  const [a, b] = [await novo(), await novo()];
  const ingenuo = async (c) => { await c.query('begin');
    const s = (await c.query('select sum(v) s from ing where conta=1')).rows[0].s;
    await new Promise(r => setTimeout(r, 5));
    if (Number(s) >= 0.6) await c.query('insert into ing values (1,-0.6)');
    await c.query('commit'); };
  await Promise.all([ingenuo(a), ingenuo(b)]);
  if (Number((await admin.query('select sum(v) s from ing')).rows[0].s) < 0) dobrados++;
  await a.end(); await b.end();
}
console.log('controle ingênuo, rodadas com saldo negativo:', dobrados, 'de 50');

// impasse: tx1 mexe em 3 e 4, tx2 em 4 e 3, na mesma hora
let impasses = 0;
for (let i = 0; i < 50; i++) {
  await admin.query(fs.readFileSync('esquema.sql', 'utf8'));
  const [a, b] = [await novo(), await novo()];
  const t = async (c, sql) => { await c.query('begin'); try { await c.query(sql); await c.query('commit'); } catch (e) { await c.query('rollback'); if (e.code === '40P01') impasses++; } };
  await Promise.all([t(a, 'insert into lanc values (5,3,-1),(5,4,1)'), t(b, 'insert into lanc values (6,4,-1),(6,3,1)')]);
  await a.end(); await b.end();
}
console.log('impasses com a ordem por id:', impasses, 'de 50');

// UPDATE direto no saldo e conferência do verificador
await admin.query(fs.readFileSync('esquema.sql', 'utf8'));
try { await admin.query('update conta set saldo = 100 where id = 1'); console.log('UPDATE direto: ACEITO (ruim)'); }
catch (e) { console.log('UPDATE direto no saldo:', e.code); }
const v = await admin.query('select c.id, c.saldo = coalesce(sum(l.v),0) bate from conta c left join lanc l on l.conta=c.id group by c.id order by c.id');
console.log('saldo = soma dos lançamentos:', v.rows.map(r => r.bate).every(Boolean));
await admin.end();
