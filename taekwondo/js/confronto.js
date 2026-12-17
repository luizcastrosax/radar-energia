// Plano: meu lutador em cima do adversário.
import { sb, q, $, $$, app, esc, foto, topo, campo, aviso, ligarForm } from './nucleo.js?v=202612170132';
import { PLANO, FICHA } from './catalogo.js?v=202612170132';
import { resumo, marcasDe } from './estatistica.js?v=202612170132';
export async function telaDuelo(meuId, advId) {
  const [ls, conf, mk, adv] = await Promise.all([q(sb.from('tk_lutadores').select('id,nome,equipe,foto,categoria,ficha').in('id', [meuId, advId])), q(sb.from('tk_confrontos').select('*').eq('meu_id', meuId).eq('adversario_id', advId).maybeSingle()), marcasDe(meuId), marcasDe(advId)]);
  const eu_ = ls.find(l => l.id === meuId), ele = ls.find(l => l.id === advId); if (!eu_ || !ele) { app.innerHTML = topo('Plano não encontrado', '#/adversarios'); return; }
  const juntas = new Set(mk.lutas.filter(l => l.lutador_id === advId || l.oponente_id === advId).map(l => l.id)), dir = resumo(mk.dele.filter(m => juntas.has(m.luta_id)));
  const p = { pontos_meio: 0, pontos_cabeca: 0, ...conf?.plano }, falhas = resumo(adv.dele).linhas.filter(x => x.no).sort((a, b) => b.no - a.no).slice(0, 4);
  const cont = (k, r, auto) => `<div style="margin-top:16px"><span style="font-weight:500">${r}</span><div class="contador" style="margin-top:6px"><button type="button" data-k="${k}" data-d="-1" aria-label="Diminuir">-</button><output id="${k}">${p[k]}</output><button type="button" data-k="${k}" data-d="1" aria-label="Aumentar">+</button>${juntas.size ? `<span class="fraco peq">${auto} nos vídeos entre os dois</span>` : ''}</div></div>`;
  app.innerHTML = `${topo('Plano de luta', `#/l/${advId}/planos`)}<div class="duelo"><div>${foto(eu_)}${esc(eu_.nome)}</div><b>contra</b><div>${foto(ele)}${esc(ele.nome)}</div></div>
    ${FICHA.filter(([k]) => ['fracos', 'fortes'].includes(k) && ele.ficha[k]).map(([k, r]) => `<div class="dica"><b>${r} dele</b><br>${esc(ele.ficha[k])}</div>`).join('')}
    ${falhas.length ? `<div class="dica"><b>Onde ele mais falhou nos vídeos</b><br>${falhas.map(x => `${esc(x.acao)}: ${x.no}`).join('<br>')}</div>` : ''}
    <form novalidate>${PLANO.slice(0, 4).map(([k, r, ph]) => campo(r, k, p[k], { area: 1, ph })).join('')}${cont('pontos_meio', 'Pontos feitos no meio', dir.meio)}${cont('pontos_cabeca', 'Pontos feitos na cabeça', dir.cabeca)}${campo('Anotação', 'notas', p.notas, { area: 1 })}<p class="erro" role="alert" hidden></p><button class="bt pri cheio" style="margin-top:18px">Salvar plano</button></form>`;
  $$('.contador button').forEach(b => b.onclick = () => { const k = b.dataset.k; p[k] = Math.max(0, p[k] + +b.dataset.d); $('#' + k).textContent = p[k]; });
  ligarForm($('form', app), async d => { await q(sb.from('tk_confrontos').upsert({ meu_id: meuId, adversario_id: advId, plano: { ...d, pontos_meio: p.pontos_meio, pontos_cabeca: p.pontos_cabeca }, atualizado_em: new Date().toISOString() }, { onConflict: 'meu_id,adversario_id' })); aviso('Plano salvo'); });
}
