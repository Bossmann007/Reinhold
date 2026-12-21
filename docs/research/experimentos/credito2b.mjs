import { PGlite } from '@electric-sql/pglite';
const db = new PGlite();
await db.exec(`
create table conta (id int primary key, cliente text, ativo text not null, papel text not null check (papel in ('disponivel','em_saque','carteira')),
  check ((papel = 'carteira') = (cliente is null)));
create table lanc (tx int not null, conta int not null references conta, v numeric not null);
create table deposito (tx int unique not null, cliente text not null, ativo text not null, saida_txid text not null, saida_pos int not null, valor numeric not null check (valor > 0), unique (ativo, saida_txid, saida_pos));
create table saque (id int primary key, cliente text not null, ativo text not null, retido numeric not null check (retido > 0),
  tx_retencao int unique not null, tx_fechamento int unique, enviado numeric check (enviado >= 0), check (tx_fechamento is distinct from tx_retencao), check (enviado <= retido));
-- forma esperada de cada transação, como multiconjunto (papel, cliente, valor)
create function forma_ok(t int) returns boolean language sql as $$
  with real as (select c.papel, c.cliente, c.ativo, l.v from lanc l join conta c on c.id = l.conta where l.tx = t),
  esperado as (
    select 'disponivel' papel, d.cliente, d.ativo, d.valor v from deposito d where d.tx = t
    union all select 'carteira', null, d.ativo, -d.valor from deposito d where d.tx = t
    union all select 'disponivel', s.cliente, s.ativo, -s.retido from saque s where s.tx_retencao = t
    union all select 'em_saque', s.cliente, s.ativo, s.retido from saque s where s.tx_retencao = t
    union all select 'em_saque', s.cliente, s.ativo, -s.retido from saque s where s.tx_fechamento = t
    union all select 'disponivel', s.cliente, s.ativo, s.retido - coalesce(s.enviado,0) from saque s where s.tx_fechamento = t and s.retido - coalesce(s.enviado,0) > 0
    union all select 'carteira', null, s.ativo, s.enviado from saque s where s.tx_fechamento = t and s.enviado > 0)
  select (select count(*) from (select 1 from deposito where tx = t union all select 1 from saque where tx_retencao = t union all select 1 from saque where tx_fechamento = t) r) = 1
     and (select count(*) from esperado) > 0
     and not exists (select papel, cliente, ativo, v from real except all select papel, cliente, ativo, v from esperado)
     and not exists (select papel, cliente, ativo, v from esperado except all select papel, cliente, ativo, v from real) $$;
create function confere_forma() returns trigger language plpgsql as $$
begin
  if exists (select 1 from lanc l join conta c on c.id = l.conta where l.tx = new.tx and c.cliente is not null)
     and not forma_ok(new.tx) then
    raise exception 'transacao de cliente fora da forma' using errcode = 'RH002';
  end if; return null;
end $$;
create constraint trigger forma after insert on lanc deferrable initially deferred for each row execute function confere_forma();
create function confere_deposito() returns trigger language plpgsql as $$
begin
  if not forma_ok(new.tx) then raise exception 'registro sem transacao na forma' using errcode = 'RH002'; end if;
  return null;
end $$;
create function confere_saque() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and old.tx_fechamento is not null then
    raise exception 'saque ja fechado' using errcode = 'RH003';
  end if;
  if not forma_ok(new.tx_retencao) or (new.tx_fechamento is not null and not forma_ok(new.tx_fechamento)) then
    raise exception 'registro sem transacao na forma' using errcode = 'RH002';
  end if;
  return null;
end $$;
create constraint trigger reg_dep after insert or update on deposito deferrable initially deferred for each row execute function confere_deposito();
create constraint trigger reg_saq after insert or update on saque deferrable initially deferred for each row execute function confere_saque();
create function registro_imutavel() returns trigger language plpgsql as $$
begin raise exception 'registro do cenario nao muda' using errcode = 'RH003'; end $$;
create function saque_so_encerra() returns trigger language plpgsql as $$
begin
  if old.tx_fechamento is null and old.enviado is null and new.tx_fechamento is not null
     and (new.id, new.cliente, new.ativo, new.retido, new.tx_retencao) is not distinct from (old.id, old.cliente, old.ativo, old.retido, old.tx_retencao) then
    return new;
  end if;
  raise exception 'registro do cenario nao muda' using errcode = 'RH003';
end $$;
create trigger imut_dep before update or delete on deposito for each row execute function registro_imutavel();
create trigger imut_saq before update on saque for each row execute function saque_so_encerra();
create trigger del_saq before delete on saque for each row execute function registro_imutavel();
create trigger trunc_dep before truncate on deposito for each statement execute function registro_imutavel();
create trigger trunc_saq before truncate on saque for each statement execute function registro_imutavel();
insert into conta values (1,'c-1','BTC','disponivel'),(2,'c-1','BTC','em_saque'),(3,null,'BTC','carteira'),(4,'c-2','BTC','disponivel'),(5,'c-2','BTC','em_saque');`);
const tenta = async (sql) => { try { await db.exec('begin;' + sql + 'commit;'); return 'aceito'; } catch (e) { await db.exec('rollback').catch(()=>{}); return 'recusado ' + (e.code||e.message); } };
const casos = [
 ['depósito certo', `insert into deposito values (1,'c-1','BTC','aa',0,5); insert into lanc values (1,1,5),(1,3,-5);`],
 ['crédito sem depósito (QuadrigaCX)', `insert into lanc values (2,4,100),(2,3,-100);`],
 ['mesma saída de novo', `insert into deposito values (3,'c-2','BTC','aa',0,5); insert into lanc values (3,4,5),(3,3,-5);`],
 ['depósito com valor maior que o registro', `insert into deposito values (4,'c-2','BTC','bb',0,1); insert into lanc values (4,4,1000000),(4,3,-1000000);`],
 ['depósito com contrapartida em outro cliente', `insert into deposito values (5,'c-2','BTC','cc',0,1); insert into lanc values (5,4,1),(5,1,-1);`],
 ['saque falso sem retenção real', `insert into saque values (99,'c-1','BTC',100,999,1000,0); insert into lanc values (1000,1,100),(1000,3,-100);`],
 ['retenção certa', `insert into saque values (1,'c-1','BTC',2,10,null,null); insert into lanc values (10,1,-2),(10,2,2);`],
 ['liberação maior que a retenção', `update saque set tx_fechamento = 11 where id = 1; insert into lanc values (11,2,-50),(11,1,50);`],
 ['retenção apontando para o depósito', `insert into saque values (2,'c-1','BTC',5,1,null,null);`],
 ['confirmação certa: envia 1,5 com taxa, sobra 0,5', `update saque set tx_fechamento = 12, enviado = 1.5 where id = 1; insert into lanc values (12,2,-2),(12,1,0.5),(12,3,1.5);`],
 ['fechar o mesmo saque de novo', `update saque set tx_fechamento = 14 where id = 1; insert into lanc values (14,2,-2),(14,1,2);`],
 ['enviado maior que o retido', `insert into saque values (3,'c-2','BTC',1,20,null,null); insert into lanc values (20,4,-1),(20,5,1); update saque set tx_fechamento = 21, enviado = 3 where id = 3; insert into lanc values (21,5,-1),(21,3,3);`],
 ['transferência entre clientes', `insert into lanc values (13,1,-0.1),(13,4,0.1);`],
];
for (const [n, s] of casos) console.log(n.padEnd(48), await tenta(s));
console.log('saldos', (await db.query('select conta, sum(v)::text s from lanc group by conta order by conta')).rows.map(r=>r.conta+':'+r.s).join(' '));
