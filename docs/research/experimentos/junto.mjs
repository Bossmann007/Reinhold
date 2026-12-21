// Esquema dos ADRs 0009 + 0016 + 0017 + 0020 junto, no PostgreSQL, atacado pelo papel do motor
import fs from 'node:fs'; import pg from 'pg'; import { createHash } from 'node:crypto';
const con = async (user, database) => { const c = new pg.Client({ host:'/tmp', port:5433, user, database }); await c.connect(); return c; };
const su = await con('postgres','postgres');
await su.query('drop database if exists junto');
for (const r of ['junto_motor','junto_dono']) { await su.query(`drop role if exists ${r}`); await su.query(`create role ${r} login nosuperuser`); }
await su.query('create database junto owner junto_dono'); await su.query('revoke temporary on database junto from public');
const dono = await con('junto_dono','junto');
const src = fs.readFileSync('credito3.mjs','utf8');
await dono.query(src.match(/db\.exec\(`([\s\S]*?)`\);/)[1]);
const e16 = fs.readFileSync('esquema.sql','utf8');
const fn = n => e16.match(new RegExp(`create or replace function ${n}[\\s\\S]*?end \\$\\$;`))[0];
await dono.query(`alter table conta add saldo numeric not null default 0, add nunca_negativa bool not null default true;
 alter table conta disable trigger user; update conta set nunca_negativa = (papel <> 'carteira'); alter table conta enable trigger user;
 alter table conta add check (not nunca_negativa or saldo >= 0), add check (saldo not in ('NaN','Infinity','-Infinity'));
 ${fn('saldo_so_por_lancamento')} ${fn('aplica_saldo')}
 create trigger saldo_guard before insert or update on conta for each row execute function saldo_so_por_lancamento();
 create trigger aplica after insert on lanc referencing new table as novos for each statement execute function aplica_saldo();
 create function soma_zero() returns trigger language plpgsql as $$ begin if exists (select 1 from lanc l join conta c on c.id=l.conta where l.tx=new.tx group by c.ativo having sum(v)<>0) then raise exception 'desbalanceado' using errcode='RH004'; end if; return null; end $$;
 create constraint trigger soma after insert on lanc deferrable initially deferred for each row execute function soma_zero();
 alter function aplica_saldo() security definer;
 grant select, insert on all tables in schema public to junto_motor; grant update (tx_fechamento, enviado) on saque to junto_motor;`);
for (const { p } of (await dono.query("select oid::regprocedure::text p from pg_proc where pronamespace='public'::regnamespace")).rows) await dono.query(`alter function ${p} set search_path = public, pg_temp`);
const m = await con('junto_motor','junto');
const tenta = async (c, sql) => { try { await c.query('begin'); await c.query(sql); await c.query('commit'); return 'aceito'; } catch (e) { await c.query('rollback'); return 'recusado ' + e.code; } };
const casos = eval(src.match(/const casos = (\[[\s\S]*?\n\]);/)[1]);
casos.push(['saque maior que o saldo', `insert into saque values (90,'c-1','BTC',99,90,null,null); insert into lanc values (90,1,-99),(90,2,99);`],
 ['desbalanceada só na carteira', `insert into lanc values (91,3,-1);`], ['lançamentos de valor zero na carteira', `insert into lanc values (92,3,0),(92,3,0);`],
 ['transação só na carteira: +5 e -5', `insert into lanc values (93,3,5),(93,3,-5);`]);
for (const [n, s] of casos) console.log(n.padEnd(46), await tenta(m, s));
console.log('saldo = soma:', (await dono.query('select bool_and(c.saldo = coalesce((select sum(v) from lanc where conta=c.id),0)) ok from conta c')).rows[0].ok);
const cadeia = async () => { let h='genese'; for (const r of (await dono.query("select tx, string_agg(conta||':'||trim_scale(v), ',' order by conta, v) c from lanc group by tx order by tx")).rows) h = createHash('sha256').update(h+'|'+r.tx+'|'+r.c).digest('hex'); return h; };
const antes = await cadeia();
console.log('dono troca o cliente da conta 1 por c-9:', await tenta(dono, "update conta set cliente='c-9' where id=1"));
console.log('a cadeia acusa a troca (só lançamentos no hash)?', antes !== await cadeia());
await Promise.all([m.end(), dono.end()]); await su.query('drop database junto'); await su.end();
