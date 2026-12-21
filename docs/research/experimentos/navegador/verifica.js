import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import { slh_dsa_sha2_128s } from '@noble/post-quantum/slh-dsa.js';
const msg = new TextEncoder().encode('raiz da prova');
const a = ml_dsa65.keygen(new Uint8Array(32).fill(7));
const sa = ml_dsa65.sign(msg, a.secretKey);
const ok1 = ml_dsa65.verify(sa, msg, a.publicKey);
const bad = ml_dsa65.verify(sa, new TextEncoder().encode('raiz falsa'), a.publicKey);
const b = slh_dsa_sha2_128s.keygen(new Uint8Array(48).fill(9));
const sb = slh_dsa_sha2_128s.sign(msg, b.secretKey);
const ok2 = slh_dsa_sha2_128s.verify(sb, msg, b.publicKey);
let rede = 'sem tentativa';
try { await fetch('https://example.com'); rede = 'fetch passou'; } catch { rede = 'fetch bloqueado'; }
document.getElementById('r').textContent = JSON.stringify({ ok1, bad, ok2, rede });
