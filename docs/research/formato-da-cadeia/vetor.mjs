// Gera vetor.json: cinco elos encadeados, só com dados sintéticos.
import fs from 'node:fs'; import { bytesDoElo, sha256, hex } from './formato.mjs';
const A = 'rhsim:1/slip44:0', seq = (a) => Array.from({ length: 32 }, (_, i) => (a + i).toString(16).padStart(2, '0')).join('');
const elos = [
  { tipo: 'genese', quando: '1700000000000', operador: 'op-1', chave: null, identificador: '00112233445566778899aabbccddeeff' },
  { tipo: 'ativo', quando: '1700000000001', operador: 'op-1', chave: null, ativo: A, casas: '8', teto: '21000000', registro: { nome: 'ativo', campos: [['confirmacoes', '6']] } },
  { tipo: 'conta', quando: '1700000000002', operador: 'op-1', chave: null, conta: '1', ativo: A, nunca_negativa: '0', registro: { nome: 'conta', campos: [['papel', 'carteira']] } },
  { tipo: 'conta', quando: '1700000000003', operador: 'op-1', chave: null, conta: '2', ativo: A, nunca_negativa: '1', registro: { nome: 'conta', campos: [['papel', 'disponivel'], ['cliente', 'c-1']] } },
  { tipo: 'transacao', quando: '1700000000004', operador: 'op-1', chave: 'ped-1', lancamentos: [{ conta: '2', valor: '1.5' }, { conta: '1', valor: '-1.5' }],
    registro: { nome: 'deposito', campos: [['cliente', 'c-1'], ['ativo', A], ['saida_txid', seq(0)], ['saida_pos', '0'], ['valor', '1.5']] } }];
let ant = new Uint8Array(0); const saida = [];
for (const [i, e] of elos.entries()) { const b = bytesDoElo({ ...e, posicao: String(i), anterior: ant }); ant = await sha256(b); saida.push({ ...e, posicao: String(i), bytes: hex(b), hash: hex(ant) }); }
fs.writeFileSync(new URL('./vetor.json', import.meta.url), JSON.stringify(saida, null, 1) + '\n'); for (const s of saida) console.log(s.posicao, s.tipo.padEnd(10), s.bytes.length / 2, 'bytes', s.hash);
