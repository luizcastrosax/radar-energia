import assert from 'node:assert/strict';
import * as C from '../trafego/js/calculos.js';
import { ETAPAS_METODO, mensagem, calendario, roteiro, AREAS } from '../trafego/js/conhecimento.js';
import { MODELOS } from '../trafego/js/modelos.js';
assert.deepEqual(C.periodo('mes', '2027-03-31'), ['2027-03-01', '2027-03-31', '2027-02-01', '2027-02-28']);
assert.deepEqual(C.periodo('7', '2026-12-26'), ['2026-12-20', '2026-12-26', '2026-12-13', '2026-12-19']);
const i = C.indicadores([{ gasto: 100, impressoes: 10000, cliques: 200, contatos: 20 }], 5, [{ contato_id: 1, valor: 300 }, { contato_id: 1, valor: 100 }, { contato_id: 2, valor: 200 }], 50);
assert.equal(i.ctr, 2); assert.equal(i.cpc, .5); assert.equal(i.cpm, 10); assert.equal(i.cpl, 5); assert.equal(i.cac, 50); assert.equal(i.conversao, 10); assert.equal(i.roas, 6); assert.equal(i.roi, 200); assert.equal(i.ticket, 200); assert.equal(i.ltv, 150); assert.equal(i.recompra, 50);
const v = C.indicadores([], 0, [], null); for (const k of ['ctr', 'cpl', 'cac', 'roas', 'roi', 'ticket', 'ltv', 'conversao']) assert.equal(v[k], null, k);
assert.deepEqual(C.planoMeta(10000, { ticket: 200, margem: 30, fechamento: 10 }, 4), { vendas: 50, contatos: 500, porDia: 17, verba: 2000, verbaDia: 66.67, lucro: 3000, sobra: 1000 });
assert.equal(C.planoMeta(10000, { ticket: 200 }, 4), null);
let t = C.testeAB({ a_vistos: 1000, a_acoes: 50, b_vistos: 1000, b_acoes: 80, b_nome: 'B' }); assert.equal(t.venceu, 'b'); assert(Math.abs(t.conf - 99.35) < .1, t.conf);
assert.equal(C.testeAB({ a_vistos: 1000, a_acoes: 50, b_vistos: 1000, b_acoes: 55 }).venceu, null); assert.equal(C.testeAB({ a_vistos: 50, a_acoes: 1, b_vistos: 50, b_acoes: 20 }).venceu, null); assert(C.testeAB({ a_vistos: 1, a_acoes: 2, b_vistos: 1, b_acoes: 0 }).erro);
assert.equal(C.notaDiagnostico({}, ETAPAS_METODO).gargalo.id, 'monetizacao'); const cheio = Object.fromEntries(ETAPAS_METODO.flatMap(e => e.itens.map(q => [q.id, 2]))); assert.equal(C.notaDiagnostico(cheio, ETAPAS_METODO).total, 100); assert.equal(C.notaDiagnostico({ ...cheio, r1: 0 }, ETAPAS_METODO).gargalo.id, 'retencao');
assert.equal(C.proximoToque('proposta', 0, '2026-12-31'), '2027-01-01'); assert.equal(C.proximoToque('proposta', 4, '2026-12-31'), null);
assert.deepEqual(C.paraHoje([{ id: 1, etapa: 'novo', toques: 0 }, { id: 2, etapa: 'proposta', proximo_em: '2026-12-25' }, { id: 3, etapa: 'perdido', proximo_em: '2026-12-01' }, { id: 4, etapa: 'chamado', proximo_em: '2026-12-30' }], '2026-12-26').map(x => x.id), [1, 2]);
for (const k of Object.keys(MODELOS)) { const n = { nome: 'Negócio', modelo: k, cidade: 'Maceió', oferta: 'Oferta' }; const c = calendario(n, MODELOS[k], '2026-12-28', C.addDias); assert.equal(c.length, 12); assert(!/\{(cidade|oferta|nome)|undefined/.test(JSON.stringify(c)), k); for (const e of ['novo', 'chamado', 'conversando', 'proposta', 'fechado']) for (let q = 0; q < 5; q++) assert(!/undefined|\{/.test(mensagem({ nome: 'ANA MARIA', etapa: e, toques: q }, n))); assert(roteiro(n).perguntas.length === 4); }
assert.equal(AREAS.length, 12); console.log('PASS cálculos');
