// Números tirados das marcações. Nada é estimado: só conta o que o professor marcou.
import { sb, q, esc } from './nucleo.js?v=202612170200';
import { SIT } from './catalogo.js?v=202612170200';
export const outro = l => l === 'foco' ? 'outro' : 'foco';
export const pontos = (ms, lado) => ms.reduce((s, m) => s + (m.quem === lado && m.certo ? m.pontos : 0) + (m.situacao === 'falta' && m.quem !== lado ? 1 : 0), 0);
export function resumo(ms) {   // ms já filtradas para um único lutador
  const g = ms.filter(m => m.situacao !== 'falta'), por = new Map();
  for (const m of g) { const k = m.situacao + '|' + m.acao, r = por.get(k) || { sit: m.situacao, acao: m.acao, ok: 0, no: 0, pts: 0 }; m.certo ? (r.ok++, r.pts += m.pontos) : r.no++; por.set(k, r); }
  const pt = a => g.filter(m => m.certo && m.alvo === a).reduce((s, m) => s + m.pontos, 0);
  return { total: g.length, ok: g.filter(m => m.certo).length, no: g.filter(m => !m.certo).length, meio: pt('meio'), cabeca: pt('cabeca'), faltas: ms.length - g.length, linhas: [...por.values()].sort((a, b) => b.ok + b.no - a.ok - a.no) };
}
// Todas as marcações de um lutador, esteja ele como estudado ou como oponente.
export async function marcasDe(id) {
  const lutas = await q(sb.from('tk_lutas').select('id,lutador_id,oponente_id').or(`lutador_id.eq.${id},oponente_id.eq.${id}`));
  if (!lutas.length) return { lutas, dele: [], contra: [] };
  const ms = await q(sb.from('tk_marcacoes').select('*').in('luta_id', lutas.map(l => l.id)).limit(5000)), lado = Object.fromEntries(lutas.map(l => [l.id, l.lutador_id === id ? 'foco' : 'outro']));
  return { lutas, dele: ms.filter(m => m.quem === lado[m.luta_id]), contra: ms.filter(m => m.quem !== lado[m.luta_id]) };
}
// Boneco com capacete e colete: quanto mais pontos na região, mais forte a cor.
export function boneco(r, cor) {
  const t = r.meio + r.cabeca || 1, o = v => v ? (.3 + .7 * v / t).toFixed(2) : .08;
  return `<svg viewBox="0 0 132 170" role="img" aria-label="Pontos: ${r.cabeca} na cabeça e ${r.meio} no meio"><g fill="none" stroke="#5a6678" stroke-width="2.500" stroke-linecap="round"><path d="M34 78 14 112l12 20M98 78l20 34-12 20"/><path d="M48 142l-6 26M84 142l6 26"/></g>
  <path d="M42 34a24 24 0 0 1 48 0v10c0 10-10 18-24 18S42 54 42 44z" fill="${cor}" fill-opacity="${o(r.cabeca)}" stroke="${cor}" stroke-width="2"/><path d="M36 70h16c4 6 24 6 28 0h16l6 14-6 10v46c-18 8-42 8-60 0V94l-6-10z" fill="${cor}" fill-opacity="${o(r.meio)}" stroke="${cor}" stroke-width="2"/>
  <g fill="#fff" font-family="Saira Condensed,Arial Narrow,sans-serif" font-weight="700" text-anchor="middle"><text x="66" y="47" font-size="24">${r.cabeca}</text><text x="66" y="120" font-size="32">${r.meio}</text></g></svg>`;
}
export const linhasTec = (ls, n = 8) => ls.slice(0, n).map(l => { const t = l.ok + l.no; return `<div class="tec"><span>${esc(l.acao)} <span class="fraco peq">${SIT[l.sit].toLowerCase()}</span></span><span><b class="txtok">${l.ok}</b> de ${t}</span><div class="barra"><i style="width:${Math.round(l.ok / t * 100)}%"></i></div></div>`; }).join('');
