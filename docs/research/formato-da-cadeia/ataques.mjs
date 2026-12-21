// Ataques da issue #38 contra o formato proposto, cada um com um controle sem a proteção.
import { createHash } from 'node:crypto';
import { con, criaBanco, semeia, grava, deposito, retencao, exporta, ponta, tenta, txid, L, BTC } from './motor.mjs';
import { verifica } from './verificador.mjs'; import { bytesDoElo } from './formato.mjs';
let erros = 0; const diz = (nome, veio, esperado) => { const ok = veio.includes(esperado); if (!ok) erros++; console.log((ok ? 'ok   ' : 'FALHA') + ' ' + nome.padEnd(66) + veio); };
const dono = await criaBanco('fc_ataques'), m = await con('reinhold_motor', 'fc_ataques'), m2 = await con('reinhold_motor', 'fc_ataques');
await semeia(m);
diz('depósito, valor escrito como 5.00', await grava(m, deposito(1, 'a', '5.00', 'ped-1')), 'aceito');
diz('retenção de 2', await grava(m, retencao(1, '1', '2')), 'aceito');
diz('confirmação enviando 1.5', await grava(m, { tipo: 'transacao', lancamentos: [L(3, '-2'), L(1, '1.5'), L(2, '0.5')], registro: { nome: 'confirmacao', linha: { id: '1', enviado: '1.5', saida_txid: txid('s'), saida_pos: '0' } } }), 'aceito');
diz('retenção de 1', await grava(m, retencao(1, '2', '1')), 'aceito');
diz('liberação, com a entrada gasta', await grava(m, { tipo: 'transacao', lancamentos: [L(3, '-1'), L(2, '1')], registro: { nome: 'liberacao', linha: { id: '2', entrada_txid: txid('e'), entrada_pos: '0', gasta_por: txid('g') } } }), 'aceito');
const assinada = await ponta(m); const confere = async (p = assinada) => { try { return `confere, ${await verifica(await exporta(dono), [p].flat())} elos`; } catch (e) { return 'acusado: ' + e.message; } };
diz('verificador com os dados intactos', await confere(), 'confere');

console.log('\n1. Bifurcação e gravação fora da ponta');
const vale = "'1','sha-256'";
const eloVelho = (pos, ant) => `insert into elo values (${pos},${vale},'transacao',(select ${ant} from elo where posicao=6),9999999999999,'op-1',null,sha256('x'))`;
diz('motor grava um segundo elo sobre um hash anterior antigo', await tenta(m, eloVelho('(select posicao+1 from ponta)', 'hash')), 'RH006');
await dono.query('alter table elo disable trigger elo_na_ponta');
diz('  o mesmo, com o trigger desligado: a restrição única segura', await tenta(dono, eloVelho('(select posicao+1 from ponta)', 'hash')), '23505 elo_anterior_unico');
await dono.query('alter table elo drop constraint elo_anterior_unico; alter table elo disable trigger completo');
diz('  controle, sem trigger e sem restrição: bifurca', await tenta(dono, eloVelho('(select posicao+1 from ponta)', 'hash')), 'aceito');
diz('  e o verificador acusa', await confere(), 'acusado');
await dono.query(`alter table elo disable trigger imutavel; delete from elo where hash = sha256('x'); alter table elo enable trigger imutavel; alter table elo add constraint elo_anterior_unico unique (anterior); alter table elo enable trigger elo_na_ponta; alter table elo enable trigger completo`);
let bif = 0; const res = {}; for (let i = 0; i < 50; i++) for (const r of await Promise.all([grava(m, deposito(1, 'b1-' + i, '1')), grava(m2, deposito(2, 'b2-' + i, '1'))])) res[r] = (res[r] || 0) + 1;
bif = (await dono.query('select count(*)::int n from (select 1 from elo group by anterior having count(*)>1) x')).rows[0].n;
diz('50 rodadas, 2 conexões gravando juntas', `bifurcações ${bif} ${JSON.stringify(res)}`, 'bifurcações 0 {"aceito":100}');
const nova = await ponta(m); diz('verificador depois da corrida', await confere(nova), 'confere');
diz('motor acrescenta lançamentos a um elo antigo', await tenta(m, `insert into lanc values (12,3,2,'${BTC}',1),(12,4,1,'${BTC}',-1)`), 'RH006');
diz('motor acrescenta lançamentos ao elo da ponta já gravado', await tenta(m, `insert into lanc values ((select posicao from ponta),3,2,'${BTC}',1),((select posicao from ponta),4,1,'${BTC}',-1)`), 'RH006');

console.log('\n2 e 3. O papel do motor é recusado; o dono passa pelo banco e o verificador acusa');
diz('motor troca o cliente da conta', await tenta(m, "update conta set cliente='c-9' where id=2"), '42501');
diz('dono troca o cliente, com o trigger ligado', await tenta(dono, "update conta set cliente='c-9' where id=2"), 'RH007');
// Controles: uma cadeia que só cobre uma parte dos dados não muda de ponta.
const soLanc = async () => { let h = 'g'; for (const r of (await dono.query("select tx, string_agg(conta||':'||v, ',' order by linha) c from lanc group by tx order by tx")).rows) h = createHash('sha256').update(h + '|' + r.tx + '|' + r.c).digest('hex'); return h; };
const adultera = async (nome, tabela, muda, volta, controle = true) => {
  const antes = await soLanc(); await dono.query(`alter table ${tabela} disable trigger user`); await dono.query(muda); await dono.query(`alter table ${tabela} enable trigger user`);
  diz(nome, await confere(nova), 'acusado'); if (controle) diz('  controle, só lançamentos no hash', antes === await soLanc() ? 'passa sem acusar' : 'acusa', 'passa sem acusar');
  await dono.query(`alter table ${tabela} disable trigger user`); await dono.query(volta); await dono.query(`alter table ${tabela} enable trigger user`);
};
const U = (t, set, back, w) => [t, `update ${t} set ${set} where ${w}`, `update ${t} set ${back} where ${w}`];
await adultera('dono troca o cliente da conta', ...U('conta', "cliente='c-9'", "cliente='c-1'", 'id=2'));
await adultera('dono desliga nunca_negativa', 'conta', 'alter table conta drop constraint cliente_nunca_negativa; update conta set nunca_negativa=false where id=2', "update conta set nunca_negativa=true where id=2; alter table conta add constraint cliente_nunca_negativa check (papel = 'carteira' or nunca_negativa)");
await adultera('dono troca a saída on-chain do depósito', ...U('deposito', `saida_txid='${txid('z')}'`, `saida_txid='${txid('a')}'`, 'tx=7'));
await adultera('dono aumenta o valor do registro de depósito', ...U('deposito', 'valor=50', 'valor=5', 'tx=7'));
await adultera('dono troca o cliente do depósito', ...U('deposito', "cliente='c-2'", "cliente='c-1'", 'tx=7'));
await adultera('dono troca o valor retido do saque', ...U('saque', 'retido=3', 'retido=2', 'id=1'));
await adultera('dono troca a saída que confirmou o saque', ...U('saque', `saida_txid='${txid('z')}'`, `saida_txid='${txid('s')}'`, 'id=1'));
await adultera('dono troca a entrada gasta que justificou a liberação', ...U('saque', `gasta_por='${txid('z')}'`, `gasta_por='${txid('g')}'`, 'id=2'));
await adultera('dono sobe o teto do ativo', ...U('ativo', 'teto=99000000', 'teto=21000000', 'true'));
await adultera('dono muda as casas do ativo', ...U('ativo', 'casas=9', 'casas=8', 'true'));
await adultera('dono muda as confirmações exigidas', ...U('ativo', 'confirmacoes=1', 'confirmacoes=6', 'true'));
await adultera('dono muda quando', ...U('elo', 'quando=quando+1', 'quando=quando-1', 'posicao=(select max(posicao) from elo)'));
await adultera('dono muda o operador', ...U('elo', "operador='op-2'", "operador='op-1'", 'posicao=7'));
await adultera('dono muda a chave do pedido', ...U('elo', "chave='ped-9'", "chave='ped-1'", 'posicao=7'));
await adultera('dono troca o identificador da cadeia', ...U('cadeia', "identificador=repeat('0',32)", "identificador='00112233445566778899aabbccddeeff'", 'true'));
await adultera('dono muda um lançamento', 'lanc', 'update lanc set v=v*2 where tx=7', 'update lanc set v=trim_scale(v/2) where tx=7', false);
await adultera('dono insere um saque que nenhum elo descreve', 'saque', `insert into saque(id,cliente,ativo,retido,tx_retencao) values (77,'c-1','${BTC}',1,7)`, 'delete from saque where id=77');
diz('verificador com tudo desfeito', await confere(nova), 'confere');
// O dono recalcula a cadeia inteira, ou corta o fim: só a ponta assinada fora do banco acusa.
const { registroDe } = await import('./verificador.mjs');
const recalcula = (d) => { let ant = Buffer.alloc(0); d.elo.sort((a, b) => a.posicao - b.posicao);
  for (const e of d.elo) { const c = { ...e, anterior: new Uint8Array(ant) }; const a = d.ativo.find((x) => x.elo === e.posicao), k = d.conta.find((x) => x.elo === e.posicao);
    if (e.tipo === 'genese') c.identificador = d.cadeia[0].identificador; if (a) Object.assign(c, { ativo: a.id, casas: a.casas, teto: a.teto, registro: registroDe.ativo(a) }); if (k) Object.assign(c, { conta: k.id, ativo: k.ativo, nunca_negativa: k.nunca_negativa, registro: registroDe.conta(k) });
    if (e.tipo === 'transacao') { c.lancamentos = d.lanc.filter((x) => x.tx === e.posicao).sort((x, y) => x.linha - y.linha); const D = d.deposito.find((x) => x.tx === e.posicao), R = d.saque.find((x) => x.tx_retencao === e.posicao), F = d.saque.find((x) => x.tx_encerramento === e.posicao); c.registro = D ? registroDe.deposito(D) : R ? registroDe.retencao(R) : registroDe[F.enviado ? 'confirmacao' : 'liberacao'](F); }
    e.anterior = ant.toString('hex'); ant = createHash('sha256').update(bytesDoElo(c)).digest(); e.hash = ant.toString('hex'); }
  return ant.toString('hex'); };
const intacto = await exporta(dono); intacto.elo.sort((a, b) => a.posicao - b.posicao); const d = structuredClone(intacto); d.deposito.find((x) => x.tx === '7').saida_txid = txid('z'); const falsa = recalcula(d);
const v = async (dados, p) => { try { return `confere, ${await verifica(dados, [p].flat())} elos`; } catch (e) { return 'acusado: ' + e.message; } };
diz('dono recalcula a cadeia inteira; ponta assinada', await v(d, nova), 'acusado: a ponta assinada');
diz('  controle: aceitando a ponta de dentro do banco', await v(d, falsa), 'confere');

console.log('\nReescreve e assina de novo: P1 e P já assinadas, o dono troca a saída de um depósito antigo, recalcula, deposita mais e assina P2');
const maisUm = (x) => { const u = String(x.elo.length), n = deposito(1, 'novo', '1'); x.elo.push({ ...x.elo.at(-1), posicao: u, tipo: 'transacao', chave: n.chave }); n.lancamentos.forEach((l, q) => { x.lanc.push({ tx: u, linha: String(q + 1), ...l }); const k = x.conta.find((y) => y.id === l.conta); k.saldo = String(+k.saldo + +l.valor); }); x.deposito.push({ tx: u, ...n.registro.linha }); return recalcula(x); };
const honesto = structuredClone(intacto), H2 = maisUm(honesto), P2 = maisUm(d);
diz('cadeia honesta que cresceu, série P1, P, P2', await v(honesto, [assinada, nova, H2]), 'confere');
diz('cadeia honesta, duas provas com a mesma ponta', await v(honesto, [nova, nova, H2]), 'confere');
diz('controle: cadeia reescrita, só a ponta mais nova (P2)', await v(d, [P2]), 'confere');
diz('cadeia reescrita, só a ponta antiga (P)', await v(d, [nova]), 'acusado: a ponta assinada 1 de 1');
diz('cadeia reescrita, série inteira P1, P, P2', await v(d, [assinada, nova, P2]), 'acusado: a ponta assinada 1 de 3');
diz('série fora de ordem', await v(honesto, [nova, assinada, H2]), 'acusado: a ponta assinada 2 de 3'); diz('série vazia', await v(honesto, []), 'acusado: falta a série');
const fim = await exporta(dono), n = fim.elo.length; diz('ponta assinada mais antiga que o fim da cadeia', await v(fim, assinada), 'confere');
const corta = (x) => { const c = structuredClone(x), u = String(n - 1), y = c.deposito.find((q) => q.tx === u); for (const l of c.lanc.filter((q) => q.tx === u)) { const k = c.conta.find((q) => q.id === l.conta); k.saldo = String(+k.saldo - +l.valor); } c.elo = c.elo.filter((q) => q.posicao !== u); c.lanc = c.lanc.filter((q) => q.tx !== u); c.deposito = c.deposito.filter((q) => q !== y); return c; };
diz('dono apaga a última transação, já assinada', await v(corta(fim), nova), 'acusado: a ponta assinada');
diz('  controle: aceitando qualquer ponta, a cadeia cortada confere', await v(corta(fim), fim.elo.find((q) => q.posicao === String(n - 2)).hash), 'confere');

console.log('\n4. Valor zero e forma canônica');
diz('motor: lançamento de valor zero', await grava(m, { tipo: 'transacao', lancamentos: [L(1, '0'), L(1, '-0.00')] }), 'R0008');
const cru = (val, k = 'null') => `do $$ declare p record; begin select * into p from tranca_ponta(); insert into elo values (p.posicao+1,${vale},'transacao',p.hash,p.quando,'op-1',${k},sha256('cru')); insert into lanc values (p.posicao+1,1,1,'${BTC}',${val}),(p.posicao+1,2,1,'${BTC}',-(${val})); end $$`;
diz('banco: lançamento de valor zero', await tenta(m, cru('0')), '23514 lanc_valor_nao_zero');
diz('banco: 1.50 guardado com zero à direita', await tenta(m, cru('1.50')), '23514 valor_canonico');
diz('banco: NaN', await tenta(m, cru("'NaN'::numeric")), '23514 valor_canonico');
diz('banco: operador ou chave com acento', await tenta(m, cru('1', "'pedido-é'")), '23514 texto_canonico');
const mai = { ...deposito(1, 'a'), registro: { nome: 'deposito', linha: { cliente: 'c-1', ativo: BTC, saida_txid: txid('a').toUpperCase(), saida_pos: '0', valor: '5' } } };
diz('motor: mesma saída on-chain em maiúsculas', await grava(m, mai), 'R0009');
const doc = (corpo) => `do $$ declare p record; begin select * into p from tranca_ponta(); ${corpo} end $$`, ELO = (t) => `insert into elo values (p.posicao+1,${vale},'${t}',p.hash,p.quando,'op-1',null,sha256('cru'));`;
diz('banco: mesma saída on-chain em maiúsculas', await tenta(m, doc(`${ELO('transacao')} insert into lanc values (p.posicao+1,1,2,'${BTC}',5),(p.posicao+1,2,1,'${BTC}',-5); insert into deposito values (p.posicao+1,'c-1','${BTC}',upper('${txid('a')}'),0,5);`)), '23514 saida_canonica');

console.log('\n5. Achados da revisão: o banco segura um bug do motor, e o verificador segura elos falsos do dono');
diz('elo de transação sem lançamento', await tenta(m, doc(ELO('transacao'))), 'RH006'); diz('elo de conta sem conta', await tenta(m, doc(ELO('conta'))), 'RH006');
const CT = (id, cli, elo) => `insert into conta values (${id},'${BTC}',true,'disponivel','${cli}',0,${elo});`;
diz('conta pendurada num elo antigo', await tenta(m, CT(70, 'c-7', 7)), 'RH006');
diz('lançamentos pendurados num elo de conta', await tenta(m, doc(`${ELO('conta')} ${CT(70, 'c-7', 'p.posicao+1')} insert into lanc values (p.posicao+1,1,70,'${BTC}',9),(p.posicao+1,2,1,'${BTC}',-9); insert into deposito values (p.posicao+1,'c-7','${BTC}','${txid('k')}',0,9);`)), 'RH006');
for (const [n, v] of [['crédito sem depósito nem contrapartida, começando na linha 2', "(p.posicao+1,2,2,'"+BTC+"',7)"], ['crédito balanceado sem depósito, linhas 2 e 3', "(p.posicao+1,2,2,'"+BTC+"',7),(p.posicao+1,3,1,'"+BTC+"',-7)"]]) diz(n, await tenta(m, doc(`${ELO('transacao')} insert into lanc values ${v};`)), 'RH006');
diz('um lançamento só', await tenta(m, doc(`${ELO('transacao')} insert into lanc values (p.posicao+1,1,1,'${BTC}',7);`)), 'RH004');
diz('motor: depósito sem chave do pedido', await grava(m, { ...deposito(1, 'sc'), chave: null }), 'R0003'); diz('motor: retenção sem chave do pedido', await grava(m, { ...retencao(1, '9', '1'), chave: null }), 'R0003');
diz('banco: depósito sem chave do pedido', await tenta(m, doc(`${ELO('transacao')} insert into lanc values (p.posicao+1,1,2,'${BTC}',5),(p.posicao+1,2,1,'${BTC}',-5); insert into deposito values (p.posicao+1,'c-1','${BTC}','${txid('sc')}',0,5);`)), 'RH002');
diz('banco: retenção sem chave do pedido', await tenta(m, doc(`${ELO('transacao')} insert into lanc values (p.posicao+1,1,2,'${BTC}',-1),(p.posicao+1,2,3,'${BTC}',1); insert into saque (id,cliente,ativo,retido,tx_retencao) values (9,'c-1','${BTC}',1,p.posicao+1);`)), 'RH002');
diz('motor: o mesmo ativo escrito slip44:00', await grava(m, { tipo: 'ativo', linha: { id: BTC + '0', casas: '8', teto: '1', confirmacoes: '6' } }), 'R0009');
diz('banco: o mesmo ativo escrito slip44:00', await tenta(m, doc(`${ELO('ativo')} insert into ativo values ('${BTC}0',8,1,6,p.posicao+1);`)), '23514 ativo_canonico');
diz('segunda conta disponível do mesmo cliente', await grava(m, { tipo: 'conta', linha: { id: '71', ativo: BTC, nunca_negativa: '1', papel: 'disponivel', cliente: 'c-1' } }), '23505 conta_uma_por_papel');
diz('dono: TRUNCATE nos elos', await tenta(dono, 'truncate elo cascade'), 'RH007');
diz('  depois de tudo, a cadeia', await confere(nova), 'confere');
await dono.query('begin'); await dono.query('delete from ponta'); diz('linha da ponta apagada pelo dono: o elo é recusado', await dono.query(`insert into elo select 9999,versao,algoritmo,tipo,sha256('n'),quando,operador,null,sha256('y') from elo where posicao=7`).then(() => 'aceito', (e) => 'recusado ' + e.code), 'RH006'); await dono.query('rollback');
for (const [n, ped] of [['dono credita a mesma saída outra vez, com elo bem calculado', deposito(1, 'a', '5')], ['dono credita outro cliente que não o do depósito', { ...deposito(1, 'x1', '1'), lancamentos: [L(4, '1'), L(1, '-1')] }]]) {
  await dono.query('alter table deposito drop constraint saida_unica; alter table lanc disable trigger forma; alter table deposito disable trigger registro');
  diz(n + ': grava sem as travas', await grava(dono, ped), 'aceito'); diz('  e o verificador acusa', await confere(await ponta(dono)), 'acusado');
  await dono.query(`create table t as select max(posicao) p from elo; alter table elo disable trigger user; alter table lanc disable trigger user; alter table deposito disable trigger user; alter table conta disable trigger user; update conta c set saldo = trim_scale(saldo - l.v) from lanc l, t where l.conta = c.id and l.tx = p; delete from deposito using t where tx = p; delete from lanc using t where tx = p; delete from elo using t where posicao = p; update ponta set (posicao, hash, quando) = (select posicao, hash, quando from elo order by posicao desc limit 1); drop table t; alter table elo enable trigger user; alter table lanc enable trigger user; alter table conta enable trigger user; alter table deposito enable trigger user; alter table deposito add constraint saida_unica unique (ativo, saida_txid, saida_pos)`); }
diz('verificador com tudo desfeito', await confere(nova), 'confere');
await Promise.all([m.end(), m2.end(), dono.end()]); console.log(erros ? `\n${erros} FALHA(S)` : '\nTODOS COMO ESPERADO'); process.exit(erros ? 1 : 0);
