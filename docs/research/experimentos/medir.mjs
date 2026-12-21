import { PGlite } from '@electric-sql/pglite'; import pg from 'pg'; import fs from 'node:fs';
const esquema = fs.readFileSync('esquema.sql','utf8');
async function roda(nome, q, exec) {
  await exec(esquema);
  await exec(`insert into conta select g, true, 0 from generate_series(10, 1009) g`);
  const N = 10000; const t0 = performance.now();
  for (let i = 0; i < N; i++) { const a = 10 + (i % 1000); await q('insert into lanc values ($1,$2,1),($1,2,-1)', [i + 100, a]); }
  const dt = (performance.now() - t0) / 1000;
  const t1 = performance.now();
  const r = await q('select count(*) filter (where c.saldo <> coalesce(s.t,0)) d from conta c left join (select conta, sum(v) t from lanc group by conta) s on s.conta = c.id', []);
  console.log(`${nome}: ${N} transações em ${dt.toFixed(1)} s (${Math.round(N/dt)}/s); conferir saldos ${((performance.now()-t1)).toFixed(0)} ms, divergências ${r.rows[0].d}`);
}
const db = new PGlite();
await roda('PGlite 0.6.3', (s,p) => db.query(s,p), (s) => db.exec(s));
const c = new pg.Client({ host:'/tmp', port:5433, user:'postgres' }); await c.connect();
await roda('PostgreSQL 16 local', (s,p) => c.query(s,p), (s) => c.query(s)); await c.end();
