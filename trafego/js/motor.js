// Motor de estratégia: regras simples e abertas, sem IA paga. Funções puras, testadas em tests/trafego.mjs.
import { MODELOS, REDES } from './modelos.js';
const PISO = { google: 5, meta: 6, youtube: 20 };           // R$/dia por campanha. Meta: mínimo da conta (R$ 5,79). Google e YouTube: piso prático do app.
export const pisoRede = (r, dolar) => r === 'tiktok' ? Math.ceil(20 * dolar) + 1 : PISO[r]; // TikTok: acima de US$ 20/dia por grupo (regra oficial)
const r2 = (n) => Math.round(n * 100) / 100;
const PROIBIDAS = [[/garantid|garantimos|100%/i, 'promessa de garantia'], [/renda extra|ganhe dinheiro|fique rico|lucro certo|dinheiro fácil/i, 'promessa de ganho'], [/cura|milagr/i, 'promessa de cura'], [/clique aqui/i, '"clique aqui"'], [/\b(tim|claro|vivo|oi)\b.*(plano|operadora)|(plano|operadora).*\b(tim|claro|vivo)\b/i, 'marca de operadora']];
export const alertas = (t) => PROIBIDAS.filter(([x]) => x.test(t || '')).map(([, n]) => n);

// Quanto dá para pagar por contato sem ter prejuízo: lucro por venda x taxa de fechamento.
export function custoAlvo(n) {
  if (Number(n.custo_alvo) > 0) return { alvo: r2(Number(n.custo_alvo)), limite: r2(Number(n.custo_alvo) * 2), origem: 'definido por você' };
  const t = Number(n.ticket), m = Number(n.margem), f = Number(n.fechamento);
  if (!(t > 0 && m > 0 && f > 0)) return null;
  const limite = t * m / 100 * f / 100;
  return { alvo: r2(limite / 2), limite: r2(limite), origem: 'calculado pelo seu lucro' };
}
// Divide a verba pela força de cada rede; quem não alcança o mínimo fica de fora e o valor volta para as outras.
export function dividirVerba(verba, pesos, redes, dolar) {
  let vivas = redes.filter(r => pesos[r] > 0); const fora = redes.filter(r => !(pesos[r] > 0)).map(r => ({ rede: r, motivo: 'combina pouco com este tipo de negócio' }));
  while (vivas.length) {
    const s = vivas.reduce((a, r) => a + pesos[r], 0);
    const falta = vivas.filter(r => verba * pesos[r] / s < pisoRede(r, dolar)).sort((a, b) => pesos[a] - pesos[b] || pisoRede(b, dolar) - pisoRede(a, dolar));
    if (!falta.length) break;
    if (vivas.length === 1) { fora.push({ rede: vivas[0], motivo: `precisa de pelo menos R$ ${pisoRede(vivas[0], dolar)} por dia` }); vivas = []; break; }
    fora.push({ rede: falta[0], motivo: `precisa de pelo menos R$ ${pisoRede(falta[0], dolar)} por dia` }); vivas = vivas.filter(r => r !== falta[0]);
  }
  const s = vivas.reduce((a, r) => a + pesos[r], 0); let resto = Math.round(verba * 100);
  const partes = vivas.sort((a, b) => pesos[b] - pesos[a]).map((r, i) => { const c = i === vivas.length - 1 ? resto : Math.floor(verba * 100 * pesos[r] / s); resto -= c; return { rede: r, dia: c / 100 }; });
  return { partes, fora };
}
const ampla = (c) => !c || /brasil/i.test(c);
// Troca {cidade}, {oferta} e {servico} pelos dados do negócio, sem deixar frase quebrada quando é o Brasil todo.
export function preenchedor(neg, ent = {}) {
  const cidade = (ent.cidade || neg.cidade || '').trim(), oferta = (ent.oferta || neg.oferta || neg.nome).trim().replace(/[.!]+$/, ''), servico = (ent.servico || neg.nome).trim().toLowerCase();
  const geral = ampla(cidade), lugares = geral ? [''] : cidade.split(/\s*,\s*|\s+e\s+/).filter(Boolean);
  const p = (t, lugar = cidade) => (geral ? t.replaceAll('mora em {cidade}', 'mora perto').replace(/( (em|de))? ?\{cidade\}/g, '') : t.replaceAll('{cidade}', lugar)).replaceAll('{oferta}', oferta).replaceAll('{servico}', servico).replace(/\s{2,}/g, ' ').trim();
  return { p, geral, lugares };
}
export function textosCriativo(neg, ent) {
  const M = MODELOS[neg.modelo] || MODELOS.servico, { p } = preenchedor(neg, ent), curtos = M.titulos.map(t => p(t)).filter(t => t !== p(M.chamada));
  return { titulo: p(M.chamada), apoio: p(M.descricoes[0]), botao: 'Chame no WhatsApp', gancho: p(M.gancho), frases: curtos.slice(0, 3), cena: p(M.cena) };
}
export function montarPlano(neg, ent, dolar) {
  const M = MODELOS[neg.modelo] || MODELOS.servico;
  const cidade = (ent.cidade || neg.cidade || '').trim(), oferta = (ent.oferta || neg.oferta || neg.nome).trim().replace(/[.!]+$/, ''), servico = (ent.servico || neg.nome).trim().toLowerCase();
  const onde = ampla(cidade) ? 'Todo o Brasil' : cidade + (neg.raio ? ` e ${neg.raio} km em volta` : '');
  const { p, geral, lugares } = preenchedor(neg, ent);
  const cabe = (l, n) => [...new Set(l.map(t => p(t)))].filter(x => x && [...x].length <= n);
  const alvo = custoAlvo(neg), { partes, fora } = dividirVerba(Number(ent.verba), M.pesos, ent.redes, dolar);
  const reais = (ent.reais || []), usar = reais.filter(x => x.tipo === 'usar').sort((a, b) => (b.buscas || 0) - (a.buscas || 0)).slice(0, 8).map(x => x.termo), bloq = reais.filter(x => x.tipo === 'bloquear').map(x => x.termo);
  const chaves = [...new Set([...usar, ...M.palavras.flatMap(t => lugares.map(l => p(t, l).toLowerCase()))])].filter(Boolean).slice(0, 14);
  const roteiro = [['0 a 3 s', p(M.gancho)], ['3 a 12 s', p(M.cena)], ['12 a 20 s', `Diga a oferta em uma frase: ${oferta}.`], ['Final', p(M.acao)]];
  const link = (r) => neg.destino ? neg.destino + (neg.destino.includes('?') ? '&' : '?') + `utm_source=${r}&utm_medium=pago&utm_campaign=${encodeURIComponent(neg.nome.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))}` : null;
  const D = {
    google: () => ({ tipo: 'Campanha de Pesquisa', objetivo: 'Contato pelo WhatsApp ou formulário', publico: ['Quem digita uma destas buscas agora', geral ? 'Local: todo o Brasil' : `Local: ${onde}, só quem está na região`, 'Correspondência de frase, para não pagar por busca solta'], palavras: chaves, negativas: [...new Set([...M.negativas, ...bloq])], titulos: cabe(M.titulos, 30), descricoes: cabe(M.descricoes, 90), passos: ['Nos primeiros 3 dias, veja os termos pesquisados e negative o que não presta', 'Desligue a rede de display e os parceiros de pesquisa: a verba fica só no Google'] }),
    meta: () => ({ tipo: 'Mensagens no WhatsApp', objetivo: 'Conversas iniciadas', publico: [`Frio: ${onde}, ${M.idade} anos, público amplo com estas sugestões: ${M.interesses.join(', ')}`, 'Morno: quem interagiu com o Instagram ou a página nos últimos 90 dias', 'Quente: quem já conversou, mais um público semelhante quando houver 100 contatos'], textos: M.textos.map(t => p(t)), chamada: p(M.chamada), passos: ['Suba 3 artes diferentes no mesmo conjunto e deixe o Meta escolher', 'Troque a arte quando a mesma pessoa já tiver visto o anúncio 3 vezes'] }),
    youtube: () => ({ tipo: 'Geração de Demanda (Demand Gen)', objetivo: 'Conversões ou cliques, dentro do Google Ads', publico: [`Local: ${onde}`, `Segmento personalizado: quem pesquisou no Google ${chaves.slice(0, 3).map(c => `"${c}"`).join(', ')}`, `Segmentos de mercado: ${M.mercado.join(', ')}`, 'Remarketing: quem viu seus vídeos ou visitou a página'], roteiro, chamada: p(M.chamada), passos: ['Grave na vertical (Shorts) e na horizontal', 'Nos canais, marque só o YouTube, para não gastar no Discover e no Gmail'] }),
    tiktok: () => ({ tipo: 'Tráfego para a sua página', objetivo: 'Clique que vira contato no formulário ou no WhatsApp', publico: [ampla(cidade) ? 'Local: Brasil' : 'Local: Brasil. Aqui o TikTok não aceita cidade nem raio, então diga a região logo no começo do vídeo', `Idade a partir de 18 anos, público amplo: o vídeo é que filtra`, `Interesses de apoio: ${M.interesses.slice(0, 3).join(', ')}`], roteiro, chamada: p(M.chamada), passos: ['Vídeo vertical com cara de vídeo comum, não de comercial', 'Coloque legenda: muita gente assiste sem som', 'Suba 3 ganchos diferentes para o mesmo vídeo'] })
  };
  const redes = partes.map(x => ({ rede: x.rede, dia: x.dia, papel: REDES[x.rede].papel, link: link(x.rede), ...D[x.rede]() }));
  const dias = Number(ent.dias), total = r2(partes.reduce((a, x) => a + x.dia, 0) * dias);
  return { versao: 1, modelo: M.nome, porque: M.porque, onde, oferta, dias, verba: r2(partes.reduce((a, x) => a + x.dia, 0)), total, alvo, contatosMeta: alvo && alvo.alvo ? Math.floor(total / alvo.alvo) : null, pessoas: M.pessoas, redes, fora, cuidados: M.cuidados, alertas: alertas(oferta),
    marcos: [['Dia 1 ao 3', 'Não mexa. As redes ainda estão aprendendo quem responde.'], [`Dia 4 ao ${Math.max(5, Math.min(7, dias))}`, 'Corte termos ruins, compare as artes e responda todo contato em minutos.'], ['Depois do dia 7', 'Aumente até 20% da verba na campanha com o melhor custo e pause a que passou do limite.']] };
}
// Semáforo de cada campanha.
export function semaforo(c, mets, neg, hoje) {
  const s = mets.reduce((a, x) => ({ g: a.g + Number(x.gasto), i: a.i + x.impressoes, k: a.k + x.cliques, c: a.c + x.contatos }), { g: 0, i: 0, k: 0, c: 0 });
  const custo = s.c ? r2(s.g / s.c) : null, ctr = s.i ? s.k / s.i * 100 : null, alvo = neg && custoAlvo(neg);
  const idade = c.inicio ? Math.floor((Date.parse(hoje) - Date.parse(c.inicio)) / 864e5) : 99; // dias completos no ar
  const r = (cor, titulo, texto) => ({ ...s, custo, ctr, alvo, idade, cor, titulo, texto });
  if (c.status !== 'ativa') return r('cinza', { pausada: 'Pausada', encerrada: 'Encerrada', em_revisao: 'Em análise' }[c.status], 'Não está gastando.');
  if (idade < 3) return r('amarelo', 'Aprendendo', s.i < 20 ? 'Quase não apareceu ainda. Espere completar 3 dias.' : `Tem ${idade || 'menos de 1'} dia${idade > 1 ? 's' : ''} no ar. Decida depois do terceiro.`);
  if (s.i < 100) return r('vermelho', 'Sem entrega', 'Quase ninguém viu. Amplie as palavras ou o público, ou leve a verba para outra rede.');
  if (alvo) {
    if (!s.c) return s.g >= alvo.limite ? r('vermelho', 'Pausar', 'Já gastou o limite de um contato e não trouxe nenhum.') : r('amarelo', 'Observar', 'Ainda não gastou o bastante para condenar.');
    if (custo <= alvo.alvo) return r('verde', 'Aumentar', 'Abaixo do seu custo ideal. Suba até 20% da verba.');
    if (custo <= alvo.limite) return r('amarelo', 'Melhorar', 'Dentro do limite, acima do ideal. Teste outra arte ou texto.');
    return r('vermelho', 'Pausar', 'Cada contato custa mais do que o lucro que ele deixa.');
  }
  if (!s.c && s.k >= 30) return r('vermelho', 'Rever a página', 'As pessoas clicam e não chamam. O problema está depois do anúncio.');
  if (!s.c) return r('amarelo', 'Observar', 'Ainda sem contatos.');
  return r('amarelo', 'Falta a sua meta', 'Está trazendo contatos. Preencha o lucro deste negócio para eu dizer se vale a pena.');
}
