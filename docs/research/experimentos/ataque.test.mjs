import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { PGlite } from '@electric-sql/pglite';

async function banco() {
  const db = new PGlite();
  await db.exec(`
    create table lanc (tx int not null, conta text not null, v numeric not null check (v <> 0 and v = v and v not in ('Infinity','-Infinity')));
    create function soma_zero() returns trigger language plpgsql as $$
    begin
      if (select coalesce(sum(v),0) from lanc where tx = new.tx) <> 0 then
        raise exception 'desbalanceado' using errcode = 'P0001';
      end if; return null;
    end $$;
    create constraint trigger soma after insert on lanc deferrable initially deferred
      for each row execute function soma_zero();
    create function imutavel() returns trigger language plpgsql as $$
    begin raise exception 'lancamento imutavel' using errcode = 'P0002'; end $$;
    create trigger imut before update or delete on lanc for each row execute function imutavel();`);
  return db;
}

test('ataque: transação desbalanceada direto no banco é recusada no COMMIT', async () => {
  const db = await banco();
  await assert.rejects(
    db.transaction(async (t) => { await t.query(`insert into lanc values (1,'a',10),(1,'b',-9)`); }),
    (e) => e.code === 'P0001');
});

test('ataque: UPDATE num lançamento é recusado', async () => {
  const db = await banco();
  await db.transaction(async (t) => { await t.query(`insert into lanc values (1,'a',10),(1,'b',-10)`); });
  await assert.rejects(db.query(`update lanc set v = 1`), (e) => e.code === 'P0002');
});

test('propriedade: transações balanceadas geradas por semente sempre somam zero', async () => {
  const db = await banco();
  let n = 0;
  await fc.assert(fc.asyncProperty(
    fc.array(fc.bigInt({ min: 1n, max: 10n ** 30n }), { minLength: 1, maxLength: 5 }),
    async (vs) => {
      n++;
      const total = vs.reduce((a, b) => a + b, 0n);
      await db.transaction(async (t) => {
        for (const v of vs) await t.query(`insert into lanc values ($1,'c',$2)`, [n, v.toString()]);
        await t.query(`insert into lanc values ($1,'d',$2)`, [n, (-total).toString()]);
      });
      const r = await db.query(`select sum(v)::text s from lanc where tx=$1`, [n]);
      assert.equal(r.rows[0].s, '0');
    }), { seed: 42, numRuns: 200 });
});

test('controle: um teste que espera erro falha se o erro não vier', async () => {
  const db = await banco();
  await assert.rejects(
    assert.rejects(db.transaction(async (t) => { await t.query(`insert into lanc values (9,'a',5),(9,'b',-5)`); }), (e) => e.code === 'P0001')
  );
});
