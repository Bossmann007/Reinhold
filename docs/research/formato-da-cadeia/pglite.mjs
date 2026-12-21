// O mesmo esquema e o mesmo motor no PGlite: uma conexão só, sem papéis.
import fs from 'node:fs'; import { PGlite } from '@electric-sql/pglite'; import { semeia, grava, deposito, exporta, ponta, tenta, L, BTC } from './motor.mjs'; import { verifica } from './verificador.mjs';
const db = new PGlite(); await db.exec(fs.readFileSync(new URL('./esquema.sql', import.meta.url), 'utf8')); console.log((await db.query('select version()')).rows[0].version.slice(0, 16), 'em memória; node', process.version);
let falhas = 0; const diz = (n, v, esp) => { if (!v.includes(esp)) falhas++; console.log((v.includes(esp) ? 'ok    ' : 'FALHA ') + n.padEnd(52) + v); };
await semeia(db, 1000); const t = performance.now(), N = 3000; for (let i = 0; i < N; i++) { const r = await grava(db, deposito(1 + (i % 1000), i, '1')); if (r !== 'aceito') { diz('depósito', r, 'aceito'); break; } }
console.log(`${N} depósitos, esquema completo: ${Math.round(N / ((performance.now() - t) / 1000))} transações/s`); const p = await ponta(db);
const c = async () => { try { return `confere, ${await verifica(await exporta(db), [p])} elos`; } catch (e) { return 'acusado: ' + e.message; } };
diz('verificador', await c(), 'confere'); diz('motor: valor zero', await grava(db, { tipo: 'transacao', lancamentos: [L(1, '0'), L(1, '0')] }), 'R0008');
diz('elo fora da ponta', await tenta(db, `insert into elo select 9999,versao,algoritmo,tipo,sha256('n'),quando,operador,null,sha256('x') from elo where posicao=5`), 'RH006');
diz('troca de cliente, trigger ligado', await tenta(db, "update conta set cliente='c-9' where id=2"), 'RH007');
await db.exec("alter table conta disable trigger user; update conta set cliente='x-9' where id=2"); diz('troca de cliente, trigger desligado', await c(), 'acusado'); await db.close(); process.exit(falhas ? 1 : 0);
