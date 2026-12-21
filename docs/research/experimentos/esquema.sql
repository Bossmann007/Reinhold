drop table if exists lanc, conta cascade;
create table conta (
  id int primary key,
  nunca_negativa boolean not null,
  saldo numeric not null default 0,
  check (not nunca_negativa or saldo >= 0),
  check (saldo not in ('NaN','Infinity','-Infinity'))
);
create table lanc (tx int not null, conta int not null references conta, v numeric not null);

-- saldo só muda por lançamento
create or replace function saldo_so_por_lancamento() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' and new.saldo <> 0 then
    raise exception 'conta nasce com saldo zero' using errcode = 'RH001';
  end if;
  if tg_op = 'UPDATE' and new.saldo is distinct from old.saldo
     and coalesce(current_setting('reinhold.aplicando', true), '') <> 'sim' then
    raise exception 'saldo so muda por lancamento' using errcode = 'RH001';
  end if;
  return new;
end $$;
create trigger saldo_guard before insert or update on conta for each row execute function saldo_so_por_lancamento();

-- aplica os lançamentos da instrução: trava as contas em ordem de id, depois soma
create or replace function aplica_saldo() returns trigger language plpgsql as $$
begin
  perform 1 from conta where id in (select conta from novos) order by id for no key update;
  perform set_config('reinhold.aplicando', 'sim', true);
  update conta c set saldo = c.saldo + s.total
    from (select conta, sum(v) total from novos group by conta) s where c.id = s.conta;
  perform set_config('reinhold.aplicando', '', true);
  return null;
end $$;
create trigger aplica after insert on lanc referencing new table as novos
  for each statement execute function aplica_saldo();

insert into conta values (1, true, 0), (2, false, 0), (3, true, 0), (4, true, 0);
insert into lanc values (0,1,1.0),(0,2,-1.0);       -- cliente 1 recebe 1,0
insert into lanc values (0,3,5),(0,4,5),(0,2,-10);   -- contas 3 e 4 com 5
