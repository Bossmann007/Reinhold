-- Esquema de teste: ADRs 0009, 0016, 0017 e 0020 juntos, com a cadeia do ADR 0027. Roda como reinhold_dono.
create domain texto_rh as text constraint texto_canonico check (value collate "C" ~ '^[\x21-\x7e]+$' and length(value) <= 300);
create domain valor_rh as numeric constraint valor_canonico check (value not in ('NaN','Infinity','-Infinity') and scale(value) = min_scale(value));
create table elo (posicao bigint primary key check (posicao >= 0), versao text not null check (versao = '1'), algoritmo text not null check (algoritmo = 'sha-256'),
  tipo text not null check (tipo in ('genese','ativo','conta','transacao')), anterior bytea not null constraint elo_anterior_unico unique, quando bigint not null check (quando >= 0),
  operador texto_rh not null, chave texto_rh unique, hash bytea not null unique check (length(hash) = 32),
  check ((posicao = 0) = (tipo = 'genese')), check (posicao <> 0 or chave is null), check (length(anterior) = case when posicao = 0 then 0 else 32 end));
create table ponta (um boolean primary key default true check (um), posicao bigint not null, hash bytea not null, quando bigint not null) with (fillfactor = 50);
insert into ponta values (true, -1, '', 0);
create table cadeia (elo bigint primary key references elo, identificador text not null check (identificador ~ '^[0-9a-f]{32}$'));
create table ativo (id texto_rh primary key constraint ativo_canonico check (id collate "C" ~ '^rhsim:(0|[1-9][0-9]{0,31})/(slip44|token):(0|[1-9][0-9]{0,127})$'), casas int not null check (casas >= 0), teto valor_rh not null check (teto > 0), confirmacoes int not null check (confirmacoes >= 0), elo bigint not null unique references elo);
create table conta (id bigint primary key check (id >= 0), ativo text not null references ativo, nunca_negativa boolean not null, papel text not null check (papel in ('disponivel','em_saque','carteira')),
  cliente texto_rh, saldo numeric not null default 0, elo bigint not null unique references elo, unique (id, ativo), constraint conta_uma_por_papel unique (cliente, ativo, papel), constraint cliente_nunca_negativa check (papel = 'carteira' or nunca_negativa), check ((papel = 'carteira') = (cliente is null)),
  constraint conta_nunca_negativa check (not nunca_negativa or saldo >= 0), check (saldo not in ('NaN','Infinity','-Infinity')));
create table lanc (tx bigint not null references elo, linha int not null check (linha > 0), conta bigint not null, ativo text not null, v valor_rh not null constraint lanc_valor_nao_zero check (v <> 0),
  primary key (tx, linha), foreign key (conta, ativo) references conta (id, ativo));
create table deposito (tx bigint primary key references elo, cliente texto_rh not null, ativo text not null references ativo, saida_txid text not null constraint saida_canonica check (saida_txid ~ '^[0-9a-f]{64}$'), saida_pos int not null check (saida_pos >= 0),
  valor valor_rh not null check (valor > 0), constraint saida_unica unique (ativo, saida_txid, saida_pos));
create table saque (id bigint primary key check (id >= 0), cliente texto_rh not null, ativo text not null references ativo, retido valor_rh not null check (retido > 0), tx_retencao bigint unique not null references elo,
  tx_encerramento bigint unique references elo, enviado valor_rh check (enviado > 0), saida_txid text check (saida_txid ~ '^[0-9a-f]{64}$'), saida_pos int check (saida_pos >= 0), entrada_txid text check (entrada_txid ~ '^[0-9a-f]{64}$'), entrada_pos int check (entrada_pos >= 0), gasta_por text check (gasta_por ~ '^[0-9a-f]{64}$'),
  check (tx_encerramento is distinct from tx_retencao), check (enviado <= retido), check (num_nulls(enviado, saida_txid, saida_pos) in (0,3)), constraint saida_do_saque_unica unique (ativo, saida_txid, saida_pos), check (num_nulls(entrada_txid, entrada_pos, gasta_por) in (0,3)),
  check (enviado is null or entrada_txid is null), check (tx_encerramento is not null or (enviado is null and entrada_txid is null)));

-- A ponta vem antes das contas. O papel do motor não tem UPDATE em ponta: só trava por aqui.
create function tranca_ponta(out posicao bigint, out hash bytea, out quando bigint) language sql security definer as $$ select posicao, hash, quando from ponta for no key update $$;
create function elo_na_ponta() returns trigger language plpgsql security definer as $$
declare p record; begin
  select * into p from ponta for no key update;
  if not found or new.posicao <> p.posicao + 1 or new.anterior <> p.hash or new.quando < p.quando then raise exception 'elo fora da ponta' using errcode = 'RH006'; end if;
  update ponta set posicao = new.posicao, hash = new.hash, quando = new.quando; return new; end $$;
create trigger elo_na_ponta before insert on elo for each row execute function elo_na_ponta();
create function aplica_saldo() returns trigger language plpgsql security definer as $$
declare p bigint; begin
  select posicao into p from ponta for no key update;
  if p is null or not exists (select 1 from elo where posicao = p and tipo = 'transacao') or exists (select 1 from novos where tx <> p) or (select count(*) from novos) <> (select count(*) from lanc where tx = p)
    or (select min(linha) <> 1 or max(linha) <> count(*) from novos) then raise exception 'lancamento fora do elo da ponta' using errcode = 'RH006'; end if;
  perform 1 from conta where id in (select conta from novos) order by id for no key update;
  perform set_config('reinhold.aplicando', 'sim', true);
  update conta c set saldo = trim_scale(c.saldo + s.total) from (select conta, sum(v) total from novos group by conta) s where c.id = s.conta;
  perform set_config('reinhold.aplicando', '', true); return null; end $$;
create trigger aplica after insert on lanc referencing new table as novos for each statement execute function aplica_saldo();

-- Cadastro só no elo da ponta e do tipo certo; todo elo termina a transação do banco com as suas linhas.
create function cadastro_na_ponta() returns trigger language plpgsql security definer as $$ declare p bigint; begin
  select posicao into p from ponta for no key update;
  if p is null or new.elo <> p or not exists (select 1 from elo where posicao = p and tipo = tg_argv[0]) then raise exception 'cadastro fora do elo da ponta' using errcode = 'RH006'; end if; return new; end $$;
create trigger na_ponta before insert on cadeia for each row execute function cadastro_na_ponta('genese');
create trigger na_ponta before insert on ativo for each row execute function cadastro_na_ponta('ativo');
create trigger na_ponta before insert on conta for each row execute function cadastro_na_ponta('conta');
create function elo_completo() returns trigger language plpgsql as $$ declare ok boolean; begin
  ok := case new.tipo when 'genese' then exists (select 1 from cadeia where elo = new.posicao) when 'ativo' then exists (select 1 from ativo where elo = new.posicao)
    when 'conta' then exists (select 1 from conta where elo = new.posicao) else exists (select 1 from lanc where tx = new.posicao) end;
  if not ok then raise exception 'elo sem conteudo' using errcode = 'RH006'; end if; return null; end $$;
create constraint trigger completo after insert on elo deferrable initially deferred for each row execute function elo_completo();
-- Registro do cenário também começa pela ponta.
create function ponta_antes() returns trigger language plpgsql security definer as $$ begin perform 1 from ponta for no key update; return null; end $$;
create trigger ponta_antes before insert on deposito for each statement execute function ponta_antes();
create trigger ponta_antes before insert or update on saque for each statement execute function ponta_antes();
create function conta_guarda() returns trigger language plpgsql as $$ begin
  if tg_op = 'INSERT' then if new.saldo <> 0 then raise exception 'conta nasce com saldo zero' using errcode = 'RH001'; end if; return new; end if;
  if (new.id, new.ativo, new.nunca_negativa, new.papel, new.cliente, new.elo) is distinct from (old.id, old.ativo, old.nunca_negativa, old.papel, old.cliente, old.elo) then raise exception 'cadastro nao muda' using errcode = 'RH007'; end if;
  if new.saldo is distinct from old.saldo and coalesce(current_setting('reinhold.aplicando', true), '') <> 'sim' then raise exception 'saldo so muda por lancamento' using errcode = 'RH001'; end if;
  return new; end $$;
create trigger conta_guarda before insert or update on conta for each row execute function conta_guarda();
create function nao_muda() returns trigger language plpgsql as $$ begin raise exception '% nao muda', tg_table_name using errcode = tg_argv[0]; end $$;
create trigger imutavel before update or delete on elo for each row execute function nao_muda('RH007');
create trigger imutavel before update or delete on cadeia for each row execute function nao_muda('RH007');
create trigger imutavel before update or delete on ativo for each row execute function nao_muda('RH007');
create trigger imutavel before delete on conta for each row execute function nao_muda('RH007');
create trigger imutavel before update or delete on lanc for each row execute function nao_muda('RH005');
create trigger imutavel before update or delete on deposito for each row execute function nao_muda('RH003');
create trigger imutavel before delete on saque for each row execute function nao_muda('RH003');

create function soma_zero() returns trigger language plpgsql as $$ begin
  if exists (select 1 from lanc where tx = new.tx group by ativo having sum(v) <> 0) then raise exception 'desbalanceado' using errcode = 'RH004'; end if; return null; end $$;
create constraint trigger soma after insert on lanc deferrable initially deferred for each row when (new.linha = 1) execute function soma_zero();
create function forma_ok(t bigint) returns boolean language plpgsql as $$ begin return (
  with real as (select c.papel, c.cliente::text, c.ativo, l.v::numeric from lanc l join conta c on c.id = l.conta where l.tx = t),
  esperado as (select 'disponivel' papel, cliente::text, ativo, valor::numeric v from deposito where tx = t
    union all select 'carteira', null, ativo, -valor from deposito where tx = t
    union all select 'disponivel', cliente, ativo, -retido from saque where tx_retencao = t
    union all select 'em_saque', cliente, ativo, retido from saque where tx_retencao = t
    union all select 'em_saque', cliente, ativo, -retido from saque where tx_encerramento = t
    union all select 'disponivel', cliente, ativo, retido - coalesce(enviado,0) from saque where tx_encerramento = t and retido > coalesce(enviado,0)
    union all select 'carteira', null, ativo, enviado from saque where tx_encerramento = t and enviado > 0)
  select (select count(*) from (select 1 from deposito where tx = t union all select 1 from saque where tx_retencao = t union all select 1 from saque where tx_encerramento = t) r) = 1
    and not exists (select * from real except all select * from esperado) and not exists (select * from esperado except all select * from real)); end $$;
create function confere_forma() returns trigger language plpgsql as $$ begin
  if exists (select 1 from lanc l join conta c on c.id = l.conta where l.tx = new.tx and c.cliente is not null) and not forma_ok(new.tx) then raise exception 'fora da forma' using errcode = 'RH002'; end if; return null; end $$;
create constraint trigger forma after insert on lanc deferrable initially deferred for each row when (new.linha = 1) execute function confere_forma();
create function confere_registro() returns trigger language plpgsql as $$ begin
  if tg_table_name = 'deposito' then if not forma_ok(new.tx) or exists (select 1 from elo where posicao = new.tx and chave is null) then raise exception 'fora da forma' using errcode = 'RH002'; end if;
  elsif exists (select 1 from elo where posicao = new.tx_retencao and chave is null) or not forma_ok(new.tx_retencao) or (new.tx_encerramento is not null and not forma_ok(new.tx_encerramento)) then raise exception 'fora da forma' using errcode = 'RH002'; end if; return null; end $$;
create constraint trigger registro after insert on deposito deferrable initially deferred for each row execute function confere_registro();
create constraint trigger registro after insert or update on saque deferrable initially deferred for each row execute function confere_registro();
create function saque_so_encerra() returns trigger language plpgsql as $$ begin
  if old.tx_encerramento is null and new.tx_encerramento is not null and (new.id, new.cliente, new.ativo, new.retido, new.tx_retencao) is not distinct from (old.id, old.cliente, old.ativo, old.retido, old.tx_retencao) then return new; end if;
  raise exception 'registro nao muda' using errcode = 'RH003'; end $$;
create trigger so_encerra before update on saque for each row execute function saque_so_encerra();
create trigger trunca before truncate on elo for each statement execute function nao_muda('RH007');
create trigger trunca before truncate on cadeia for each statement execute function nao_muda('RH007');
create trigger trunca before truncate on ativo for each statement execute function nao_muda('RH007');
create trigger trunca before truncate on conta for each statement execute function nao_muda('RH007');
create trigger trunca before truncate on lanc for each statement execute function nao_muda('RH005');
create trigger trunca before truncate on deposito for each statement execute function nao_muda('RH003');
create trigger trunca before truncate on saque for each statement execute function nao_muda('RH003');
