// Contas do Gestor. Funções puras, conferidas em tests/calculos.mjs.
const r2 = (n) => Math.round(n * 100) / 100, div = (a, b) => b > 0 ? a / b : null;
export const addDias = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const diaLocal = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/Maceio' });
export function periodo(tipo, hoje) { // [início, fim, início anterior, fim anterior]
  if (tipo === 'tudo') return ['2000-01-01', hoje, null, null];
  if (tipo === 'mes') { const i = hoje.slice(0, 8) + '01', fa = addDias(i, -1), ia = fa.slice(0, 8) + '01', n = Number(hoje.slice(8)) - 1, f = addDias(ia, n); return [i, hoje, ia, f < fa ? f : fa]; }
  const n = Number(tipo); return [addDias(hoje, 1 - n), hoje, addDias(hoje, 1 - 2 * n), addDias(hoje, -n)];
}
// Indicadores de um conjunto de campanhas e vendas. margem em %.
export function indicadores(mets, contatos, vendas, margem) {
  const s = mets.reduce((a, m) => ({ g: a.g + Number(m.gasto), i: a.i + m.impressoes, k: a.k + m.cliques, c: a.c + m.contatos }), { g: 0, i: 0, k: 0, c: 0 });
  const receita = vendas.reduce((a, v) => a + Number(v.valor), 0), n = vendas.length, lead = Math.max(s.c, contatos), cli = new Set(vendas.map(v => v.contato_id)).size, lucro = margem > 0 ? receita * margem / 100 : null;
  return { gasto: r2(s.g), impressoes: s.i, cliques: s.k, contatos: lead, vendas: n, clientes: cli, receita: r2(receita),
    ctr: s.i ? s.k / s.i * 100 : null, cpc: div(s.g, s.k), cpm: s.i ? s.g / s.i * 1000 : null, cpl: s.g ? div(s.g, lead) : null, conversao: lead ? cli / lead * 100 : null, cac: s.g ? div(s.g, cli) : null, ticket: div(receita, n),
    roas: n ? div(receita, s.g) : null, roi: lucro != null && n && s.g ? (lucro - s.g) / s.g * 100 : null, ltv: lucro != null ? div(lucro, cli) : null, recompra: cli ? [...vendas.reduce((m, v) => m.set(v.contato_id, (m.get(v.contato_id) || 0) + 1), new Map()).values()].filter(x => x > 1).length / cli * 100 : null };
}
// Do faturamento desejado até o anúncio: quantas vendas, contatos e verba.
export function planoMeta(fat, neg, custoContato) {
  const t = Number(neg.ticket), m = Number(neg.margem), f = Number(neg.fechamento); if (!(fat > 0 && t > 0 && f > 0)) return null;
  const vendas = Math.ceil(fat / t), contatos = Math.ceil(vendas * 100 / f), verba = custoContato > 0 ? r2(contatos * custoContato) : null, lucro = m > 0 ? r2(fat * m / 100) : null;
  return { vendas, contatos, porDia: Math.ceil(contatos / 30), verba, verbaDia: verba && r2(verba / 30), lucro, sobra: verba != null && lucro != null ? r2(lucro - verba) : null };
}
// Teste A/B: compara as duas taxas (teste z de duas proporções) e só dá vencedor com 95% de confiança.
export function testeAB(t) {
  const { a_vistos: na, a_acoes: xa, b_vistos: nb, b_acoes: xb } = t; if (xa > na || xb > nb) return { erro: 'As ações não podem passar das exibições.' };
  if (!na || !nb) return { ta: null, tb: null, texto: 'Preencha os números dos dois lados.' };
  const ta = xa / na, tb = xb / nb, p = (xa + xb) / (na + nb), ep = Math.sqrt(p * (1 - p) * (1 / na + 1 / nb)), z = ep ? (tb - ta) / ep : 0;
  const erf = (x) => { const k = 1 / (1 + .3275911 * x); return 1 - (((((1.061405429 * k - 1.453152027) * k) + 1.421413741) * k - .284496736) * k + .254829592) * k * Math.exp(-x * x); };
  const conf = erf(Math.abs(z) / Math.SQRT2) * 100, pouco = Math.min(na, nb) < 100 || xa + xb < 20, venceu = !pouco && conf >= 95 ? (z > 0 ? 'b' : 'a') : null;
  return { ta: ta * 100, tb: tb * 100, conf, venceu, texto: pouco ? 'Poucos dados. Espere pelo menos 100 exibições em cada lado e 20 ações no total.' : venceu ? `Venceu ${t[venceu + '_nome']}, com ${Math.min(conf, 99.9).toFixed(1).replace('.', ',')}% de confiança.` : `Ainda pode ser sorte (${conf.toFixed(0)}% de confiança). Continue até 95%.` };
}
// Diagnóstico: nota por etapa e o gargalo. No empate, primeiro o que perde venda já paga.
export function notaDiagnostico(resp, etapas) {
  const n = etapas.map(e => ({ id: e.id, nome: e.nome, nota: Math.round(e.itens.reduce((a, i) => a + (resp[i.id] ?? 0), 0) / (e.itens.length * 2) * 100) }));
  const ordem = ['monetizacao', 'engajamento', 'aquisicao', 'retencao'], pior = [...n].sort((a, b) => a.nota - b.nota || ordem.indexOf(a.id) - ordem.indexOf(b.id))[0];
  return { etapas: n, total: Math.round(n.reduce((a, e) => a + e.nota, 0) / n.length), gargalo: pior.nota < 100 ? pior : null };
}
// Quantos dias esperar para o próximo toque, em cada etapa.
export const CADENCIA = { novo: [0, 1, 3], chamado: [1, 2, 4], conversando: [1, 3, 7], proposta: [1, 3, 7, 15], fechado: [7, 30, 90], perdido: [] };
export const proximoToque = (etapa, toques, hoje) => { const c = CADENCIA[etapa] || []; return toques < c.length ? addDias(hoje, c[toques]) : null; };
export const paraHoje = (l, hoje) => l.filter(x => x.etapa !== 'perdido' && ((x.proximo_em && x.proximo_em <= hoje) || (x.etapa === 'novo' && !x.proximo_em && !x.toques))).sort((a, b) => (a.etapa === 'novo' ? 0 : 1) - (b.etapa === 'novo' ? 0 : 1) || String(a.proximo_em).localeCompare(String(b.proximo_em)));
