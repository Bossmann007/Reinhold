import pg from 'pg'; import fs from 'node:fs';
const cfg = { host: '/tmp', port: 5433, user: 'postgres' };
const novo = async () => { const c = new pg.Client(cfg); await c.connect(); return c; };
const admin = await novo(); const contagem = {};
for (let i = 0; i < 30; i++) {
  await admin.query(fs.readFileSync('esquema.sql', 'utf8'));
  const cs = await Promise.all(Array.from({ length: 8 }, novo));
  const r = await Promise.all(cs.map(async (c, k) => { await c.query('begin');
    try { await c.query('insert into lanc values ($1,1,-0.2),($1,2,0.2)', [k]); await c.query('commit'); return 1; }
    catch (e) { await c.query('rollback'); return e.code === '23514' ? 0 : e.code; } }));
  const ok = r.filter(x => x === 1).length; contagem[ok] = (contagem[ok] || 0) + 1;
  const outros = r.filter(x => x !== 0 && x !== 1); if (outros.length) console.log('erro inesperado', outros);
  await Promise.all(cs.map(c => c.end()));
}
console.log('8 saques de 0,2 contra 1,0, 30 rodadas -> {aceitos: rodadas}', JSON.stringify(contagem));
console.log('saldo final', (await admin.query('select saldo from conta where id=1')).rows[0].saldo);
await admin.end();
