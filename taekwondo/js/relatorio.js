// Relatório do atleta: lances escolhidos, ajustes e exercícios.
import { sb, q, $, $$, app, esc, ic, topo, campo, aviso, mmss, zap, linkAtleta, ligarForm, folha, fechar, tituloFolha } from './nucleo.js?v=202612170132';
import { SIT, EXERCICIOS } from './catalogo.js?v=202612170132';
import { resumo } from './estatistica.js?v=202612170132';
export async function telaRelatorio(id) {
  const [luta, ms, rel] = await Promise.all([q(sb.from('tk_lutas').select('id,titulo,lutador:tk_lutadores!tk_lutas_lutador_id_fkey(id,nome,tipo,token)').eq('id', id).maybeSingle()), q(sb.from('tk_marcacoes').select('*').eq('luta_id', id).order('t')), q(sb.from('tk_relatorios').select('*').eq('luta_id', id).maybeSingle())]);
  if (!luta || luta.lutador.tipo !== 'meu') { app.innerHTML = topo('Relatório indisponível', '#/lutas') + '<p class="fraco">O relatório é feito para lutas dos seus atletas.</p>'; return; }
  const dele = ms.filter(m => m.quem === 'foco'), r = resumo(dele), c = rel?.corpo || {}, ja = new Set((c.lances || []).map(l => l.id)), ex = structuredClone(c.exercicios || []);
  const texto = m => `${m.acao} (${SIT[m.situacao].toLowerCase()})${m.nota ? ': ' + m.nota : ''}`;
  app.innerHTML = `${topo('Relatório', `#/luta/${id}`)}<p><b>${esc(luta.titulo)}</b></p><p class="fraco">Marcados: ${r.ok} ${r.ok === 1 ? 'acerto' : 'acertos'} e ${r.no} ${r.no === 1 ? 'falha' : 'falhas'}.${rel?.enviado_em ? ` Enviado em ${new Date(rel.enviado_em).toLocaleDateString('pt-BR')}${rel.lido_em ? ', já lido pelo atleta' : ', ainda não lido'}.` : ''}</p>
  <form novalidate>${campo('Resumo da luta', 'resumo', c.resumo, { area: 1, req: 1, ph: 'O que funcionou e o que decidiu a luta' })}
    <section class="secao"><h2>Lances que o atleta vai ver</h2>${dele.length ? dele.map(m => `<label class="marcar"><input type="checkbox" name="lance" value="${m.id}" ${rel ? (ja.has(m.id) ? 'checked' : '') : (!m.certo || m.nota ? 'checked' : '')}><span><b>${mmss(m.t)}</b> ${esc(texto(m))} <span class="${m.certo ? 'txtok' : 'txtno'}">${m.situacao === 'falta' ? 'falta' : m.certo ? 'acerto' : 'falha'}</span></span></label>`).join('') : `<p class="fraco">Nenhum lance marcado. <a href="#/luta/${id}" style="color:var(--chung-t)">Marcar no vídeo</a></p>`}</section>
    <section class="secao">${campo('Ajustes necessários', 'ajustes', c.ajustes, { area: 1, ph: 'O que mudar na próxima luta' })}</section>
    <section class="secao"><div class="linha"><h2>Exercícios</h2><button type="button" class="bt" id="ne">Adicionar</button></div><div id="exs"></div></section>
    <p class="erro" role="alert" hidden></p><button class="bt pri cheio" style="margin-top:20px">${rel?.enviado_em ? 'Atualizar relatório' : 'Enviar para o atleta'}</button></form>`;
  const pinta = () => { $('#exs').innerHTML = ex.map((e, i) => `<div class="exer"><div class="linha"><b class="cresce">${esc(e.nome)}</b><button type="button" class="ic" data-x="${i}" aria-label="Remover exercício">${ic('lixo')}</button></div><p>${esc(e.dose)}</p><p class="fraco">${esc(e.como)}</p></div>`).join('') || '<p class="fraco">Escolha na lista de sugestões ou crie o seu.</p>'; $$('[data-x]').forEach(b => b.onclick = () => { ex.splice(+b.dataset.x, 1); pinta(); }); };
  $('#ne').onclick = () => {
    const d = folha(`${tituloFolha('Adicionar exercício')}<form novalidate>${campo('Nome', 'nome', '', { req: 1 })}${campo('Séries e tempo', 'dose', '', { ph: '4 x 1 min' })}${campo('Como fazer', 'como', '', { area: 1 })}<p class="erro" hidden></p><button class="bt pri cheio" style="margin-top:14px">Adicionar</button></form><h2 style="margin-top:24px">Sugestões para editar</h2><ul class="lista">${EXERCICIOS.map((e, i) => `<li><button class="item" data-i="${i}"><span class="cresce"><b>${e.nome}</b><span class="fraco peq">${e.dose}</span></span></button></li>`).join('')}</ul>`), f = $('form', d);
    $$('[data-i]', d).forEach(b => b.onclick = () => { const e = EXERCICIOS[+b.dataset.i]; for (const k in e) f.elements[k].value = e[k]; d.scrollTo({ top: 0 }); f.elements.nome.focus({ preventScroll: true }); });
    ligarForm(f, async v => { ex.push(v); fechar(); pinta(); });
  };
  pinta();
  ligarForm($('form', app), async (d, f) => {
    const sel = new Set($$('[name=lance]:checked', f).map(i => i.value));
    const corpo = { resumo: d.resumo.trim(), ajustes: d.ajustes.trim(), exercicios: ex, acertos: r.ok, falhas: r.no, lances: dele.filter(m => sel.has(m.id)).map(m => ({ id: m.id, t: +m.t, tipo: m.situacao === 'falta' ? 'falta' : m.certo ? 'acerto' : 'falha', texto: texto(m) })) }, agora = new Date().toISOString();
    await q(sb.from('tk_relatorios').upsert({ luta_id: id, corpo, enviado_em: agora, lido_em: null, atualizado_em: agora }, { onConflict: 'luta_id' }));
    await q(sb.from('tk_lutas').update({ status: 'concluida' }).eq('id', id));
    const url = linkAtleta(luta.lutador.token), n = luta.lutador.nome.split(' ')[0];
    folha(`${tituloFolha('Relatório no link do atleta')}<p class="fraco" style="margin:8px 0 16px">${esc(n)} já consegue ver. Quer avisar agora?</p><div class="pilha"><a class="bt azul cheio" target="_blank" rel="noopener" href="${esc(zap(`${n}, a análise da sua luta "${luta.titulo}" está pronta. Veja aqui: ${url}`))}">Avisar pelo WhatsApp</a><a class="bt cheio" data-fecha href="#/luta/${id}">Voltar para a luta</a></div>`);
  });
}
