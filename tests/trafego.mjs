// node tests/trafego.mjs
import assert from 'node:assert/strict';
import { MODELOS } from '../trafego/js/modelos.js';
import { montarPlano, dividirVerba, custoAlvo, semaforo, alertas } from '../trafego/js/motor.js';
for (const [k, M] of Object.entries(MODELOS)) for (const cidade of ['Maceió', 'Brasil', 'Alagoas e Pernambuco', 'São José do Rio Preto']) {
  assert.equal(Object.values(M.pesos).reduce((a, b) => a + b), 100, k);
  const p = montarPlano({ nome: 'Pizzaria', modelo: k, cidade, oferta: 'Oferta boa', destino: 'https://x.y/?c=1' }, { verba: 1500, dias: 7, redes: ['google', 'meta', 'youtube', 'tiktok'] }, 5.66);
  const txt = JSON.stringify(p); assert(!/[{](cidade|oferta|servico)[}]/.test(txt), k + ' variável solta'); assert(!/ (em|de)[."?,]/.test(txt.replace(/utm_[^"]*/g, '')), k + '/' + cidade + ': ' + txt.match(/.{25} (em|de)[."?,]/));
  const g = p.redes.find(r => r.rede === 'google'); assert(g.titulos.length >= 3 && g.descricoes.length >= 2, k + cidade + g.titulos.length + g.descricoes.length);
  assert.equal(Math.round(p.redes.reduce((a, r) => a + r.dia, 0) * 100), 150000);
  if (cidade === 'Brasil' && process.argv[2] === k) console.log(JSON.stringify(p.redes, null, 1));
}
let d = dividirVerba(33, MODELOS.energia.pesos, ['google', 'meta', 'youtube', 'tiktok'], 5.66);
assert.deepEqual(d.partes.map(x => x.rede), ['google', 'meta']); assert.equal(d.fora.length, 2);
assert.equal(dividirVerba(3, MODELOS.energia.pesos, ['google', 'meta'], 5.66).partes.length, 0);
assert.deepEqual(custoAlvo({ ticket: 200, margem: 50, fechamento: 10 }), { alvo: 5, limite: 10, origem: 'calculado pelo seu lucro' });
assert.equal(custoAlvo({}), null);
const c = { status: 'ativa', inicio: '2026-12-25' }, x = (gasto, impressoes, cliques, contatos) => [{ gasto, impressoes, cliques, contatos }];
assert.equal(semaforo(c, x(7, 200, 3, 1), {}, '2026-12-26').titulo, 'Aprendendo');
const n = { custo_alvo: 5 };
assert.equal(semaforo(c, x(20, 900, 30, 5), n, '2027-01-02').titulo, 'Aumentar');
assert.equal(semaforo(c, x(20, 900, 30, 3), n, '2027-01-02').titulo, 'Melhorar');
assert.equal(semaforo(c, x(20, 900, 30, 0), n, '2027-01-02').titulo, 'Pausar');
assert.equal(semaforo(c, x(0, 4, 0, 0), n, '2027-01-02').titulo, 'Sem entrega');
assert.deepEqual(alertas('Renda extra garantida'), ['promessa de garantia', 'promessa de ganho']); assert.deepEqual(alertas('Oi! Análise grátis'), []);
console.log('PASS motor');
