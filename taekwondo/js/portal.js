// Link do atleta: autorização, envio da luta, relatório e evolução. Não usa senha.
import { sb, q, $, $$, app, esc, foto, mmss, lerTempo, campo, ligarForm, formulario, fechar, aviso, dataBR, vazio, selo, confirmar } from './nucleo.js?v=202612201700';
import { abrirVideo, lerLink } from './video.js?v=202612201700';
import { MODOS, fmtHora, fimDe, diaHtml } from './aulas.js?v=202612201700';
const min = s => String(+(s / 60).toFixed(1)).replace('.', ',');
export async function portal(token) {
  const P = await q(sb.rpc('tk_portal', { p_token: token }));
  if (!P) { app.innerHTML = '<div class="entrada"><h1>Este link não funciona mais</h1><p class="fraco" style="margin-top:10px">Peça um novo link ao seu professor.</p></div>'; return; }
  const { atleta: a, config: cfg, lutas, aulas = [], videos = [] } = P; let c = null;
  if (!a.consentiu) return autorizar();
  inicio();

  function autorizar() {
    app.innerHTML = `<div class="entrada pilha"><div class="marca"><img src="icone.svg" alt=""><span>BlackBelt <span class="nq">The mayors</span></span></div><h2>Olá, ${esc(a.nome.split(' ')[0])}</h2><p>Antes da primeira luta, precisamos da autorização para usar os seus vídeos.</p>
      <div class="placa pilha"><p>Os vídeos, a foto e as anotações servem só para a análise técnica feita pela comissão da sua equipe.</p><p>Eles não são publicados nem repassados. Você pode pedir a exclusão ao professor quando quiser.</p><p>O vídeo é enviado por link: quem tiver o link do vídeo também consegue abrir.</p></div>
      <form novalidate><fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:600">Quem está autorizando?</legend><label class="marcar"><input type="radio" name="quem" value="eu"><span>Sou o atleta e tenho 18 anos ou mais</span></label><label class="marcar"><input type="radio" name="quem" value="resp"><span>Sou responsável por um atleta menor de 18 anos</span></label></fieldset>
      <div id="rs" hidden>${campo('Nome completo do responsável', 'responsavel', '', { max: 120 })}${campo('Parentesco', 'parentesco', '', { ph: 'Mãe, pai, tutor', max: 40 })}</div><p class="erro" role="alert" hidden></p><button class="bt pri cheio" style="margin-top:20px">Autorizar e continuar</button></form></div>`;
    const f = $('form'); $$('[name=quem]').forEach(r => r.onchange = () => { $('#rs').hidden = f.elements.quem.value !== 'resp'; });
    ligarForm(f, async d => { if (!d.quem) throw new Error('Marque quem está autorizando.'); await q(sb.rpc('tk_portal_consentir', { p_token: token, p_maior: d.quem === 'eu', p_responsavel: d.responsavel || null, p_parentesco: d.parentesco || null })); a.consentiu = true; inicio(); });
  }
  function inicio() {
    try { c?.fim(); } catch {} c = null; const rel = lutas.filter(l => l.relatorio).sort((x, y) => new Date(x.enviado_em) - new Date(y.enviado_em)), ev = rel.filter(l => l.relatorio.acertos + l.relatorio.falhas > 0).slice(-8);
    app.innerHTML = `<div class="perfil meu" style="padding-top:6px">${foto(a)}<div class="cresce"><h1>${esc(a.nome)}</h1><p class="fraco">${esc([a.equipe, a.classe, a.categoria].filter(Boolean).join(', '))}</p></div></div>
      <button class="bt pri cheio" id="env" style="margin-top:20px">Enviar luta</button>${blocoAulas()}${frequencia()}${videos.length ? `<section class="secao"><h2>Vídeos de ensino</h2><ul class="lista">${videos.map((v, i) => `<li><button class="item" data-vi="${i}"><span class="foto" aria-hidden="true">▶</span><span class="cresce"><b>${esc(v.titulo)}</b><span class="fraco peq">${esc([v.tema, v.duracao ? mmss(v.duracao) : ''].filter(Boolean).join(', '))}</span></span></button></li>`).join('')}</ul></section>` : ''}
      ${ev.length > 1 ? `<section class="secao"><h2>Sua evolução</h2><p class="fraco peq">Aproveitamento dos seus golpes em cada luta analisada</p>${ev.map(l => { const r = l.relatorio, p = Math.round(r.acertos / (r.acertos + r.falhas) * 100); return `<div class="tec"><span>${esc(l.titulo)}</span><b>${p}%</b><div class="barra"><i style="width:${p}%"></i></div></div>`; }).join('')}</section>` : ''}
      <section class="secao"><h2>Minhas lutas</h2>${lutas.length ? `<ul class="lista">${lutas.map(l => `<li><button class="item" data-l="${l.id}"><span class="cresce"><b>${esc(l.titulo)}</b><span class="fraco peq">${l.relatorio ? 'Toque para ver o relatório' : 'O professor ainda está analisando'}${l.data ? `, ${dataBR(l.data)}` : ''}</span></span>${l.relatorio ? `<span class="selo ${l.lido_em ? 'ok' : 'novo'}">${l.lido_em ? 'Relatório' : 'Relatório novo'}</span>` : selo(l.status)}</button></li>`).join('')}</ul>` : `<div style="margin-top:12px">${vazio('Nenhuma luta enviada', 'Envie a primeira para receber a análise do professor.')}</div>`}</section>`;
    $('#env').onclick = enviar; $$('[data-l]').forEach(b => b.onclick = () => ver(lutas.find(l => l.id === b.dataset.l)));
    $$('[data-vi]').forEach(b => b.onclick = () => verVideo(videos[+b.dataset.vi]));
    $$('[data-au]').forEach(b => b.onclick = () => entrarAula(aulas.find(x => x.id === b.dataset.au), b));
  }
  // Próximas aulas da turma: presencial mostra o local; com Meet, o botão registra a presença e abre a sala.
  function blocoAulas() {
    const agora = Date.now(), prox = aulas.filter(x => fimDe(x) >= agora).slice(0, 5); if (!prox.length) return '';
    const botao = x => { const cedo = new Date(x.inicio) - agora > 15 * 60000; return `<button class="bt azul" data-au="${x.id}" style="margin-top:8px">${x.situacao === 'presente' ? 'Voltar para a aula' : cedo ? `Sala abre às ${fmtHora(new Date(x.inicio) - 15 * 60000)}` : 'Entrar na aula'}</button>`; };
    return `<section class="secao"><h2>Próximas aulas</h2><ul class="lista">${prox.map(x => `<li class="item">${diaHtml(x.inicio)}<span class="cresce"><b>${esc(x.titulo)}</b><span class="fraco peq">${fmtHora(x.inicio)} às ${fmtHora(fimDe(x))}, ${MODOS[x.modo]}${x.local ? `, ${esc(x.local)}` : ''}</span>${x.conteudo ? `<span class="peq" style="display:block;margin-top:3px;white-space:pre-wrap">${esc(x.conteudo)}</span>` : ''}${!x.cancelada && x.tem_meet ? botao(x) : ''}</span>${x.cancelada ? '<span class="selo">Cancelada</span>' : x.situacao === 'presente' ? '<span class="selo ok">Presente</span>' : ''}</li>`).join('')}</ul></section>`;
  }
  function frequencia() {
    const feitas = aulas.filter(x => !x.cancelada && fimDe(x) < Date.now()), pr = feitas.filter(x => x.situacao === 'presente').length, j = feitas.filter(x => x.situacao === 'justificada').length, base = feitas.length - j;
    if (base <= 0) return ''; const p = Math.round(pr / base * 100);
    return `<section class="secao"><h2>Sua frequência</h2><div class="tec"><span>Últimos 60 dias</span><b>${p}%</b><div class="barra"><i style="width:${p}%"></i></div></div><p class="fraco peq" style="margin-top:6px">${pr} de ${feitas.length} aula${feitas.length === 1 ? '' : 's'}${j ? `, ${j} com falta justificada` : ''}</p></section>`;
  }
  async function entrarAula(x, b) {
    const w = window.open('', '_blank'); b.disabled = true;
    try {
      const url = await q(sb.rpc('tk_portal_entrar_aula', { p_token: token, p_aula: x.id }));
      if (w) { w.opener = null; w.location.href = url; } else location.href = url;
      if (x.situacao !== 'presente') { x.situacao = 'presente'; aviso('Presença marcada'); inicio(); }
    } catch (e) { w?.close(); aviso(e.message); } finally { b.disabled = false; }
  }
  function verVideo(v) {
    try { c?.fim(); } catch {} c = null; window.scrollTo(0, 0);
    app.innerHTML = `<header class="topo"><button class="bt" id="vt">Voltar</button><h2 class="cresce">${esc(v.titulo)}</h2></header><div class="palco"><div class="tela"><div class="escolher"><p class="fraco">Abrindo o vídeo…</p></div></div></div><p class="fraco" style="margin-top:12px">${esc([v.tema, v.duracao ? mmss(v.duracao) : ''].filter(Boolean).join(', '))}</p>${v.descricao ? `<p style="white-space:pre-wrap;margin-top:10px">${esc(v.descricao)}</p>` : ''}`;
    $('#vt').onclick = inicio; const tela = $('.tela');
    abrirVideo(tela, v, x => { if (!tela.isConnected) { x.fim(); return; } c = x; }).catch(e => { tela.innerHTML = `<div class="escolher"><p>${esc(e.message)}</p></div>`; });
  }
  function enviar() {
    const f = formulario('Enviar luta', `${campo('Link do vídeo', 'url', '', { tipo: 'url', req: 1, max: 500, ph: 'Google Drive ou YouTube', dica: 'No Drive: abra o vídeo, toque em Compartilhar, libere para “qualquer pessoa com o link” e copie.' })}
      ${campo('Duração do vídeo', 'dur', '', { req: 1, max: 6, ph: '6:30', dica: `De ${min(cfg.min_seg)} a ${min(cfg.max_seg)} minutos. No YouTube eu preencho sozinho.` })}${campo('Contra quem você lutou', 'titulo', '', { req: 1 })}<div class="duas">${campo('Campeonato', 'evento')}${campo('Data', 'data', '', { tipo: 'date' })}</div>${campo('Recado para o professor', 'obs', '', { area: 1, ph: 'O que você sentiu dificuldade?' })}<div id="prev" style="position:absolute;width:200px;height:113px;left:-9999px" aria-hidden="true"></div>`, 'Enviar luta', async d => {
      const k = lerLink(d.url), s = lerTempo(d.dur); if (!k) throw new Error('Este link não é de um vídeo do Google Drive ou do YouTube.'); if (s == null) throw new Error('Escreva a duração como 6:30.');
      if (s < cfg.min_seg || s > cfg.max_seg) throw new Error(`O vídeo tem ${mmss(s)}. Ele precisa ter de ${min(cfg.min_seg)} a ${min(cfg.max_seg)} minutos.`);
      await q(sb.rpc('tk_portal_enviar', { p_token: token, p_titulo: `${a.nome} x ${d.titulo.trim()}`, p_evento: d.evento || null, p_data: d.data || null, p_fonte: k.fonte, p_url: k.url, p_duracao: s, p_obs: d.obs || null }));
      fechar(); aviso('Luta enviada'); await portal(token);
    });
    f.elements.url.onchange = async e => { const k = lerLink(e.target.value); if (k?.fonte !== 'youtube') return; try { const p = await abrirVideo($('#prev', f), { id: 'previa', fonte: 'youtube', url: k.url }), s = Math.round(p.dur()); p.fim(); if (s) { f.elements.dur.value = mmss(s); f.elements.dur.readOnly = true; } } catch (x) { const er = $('.erro', f); er.textContent = x.message; er.hidden = false; } };
    f.elements.url.oninput = () => { f.elements.dur.readOnly = false; };
  }
  function ver(l) {
    const r = l.relatorio; window.scrollTo(0, 0);
    app.innerHTML = `<header class="topo"><button class="bt" id="vt">Voltar</button><h2 class="cresce">${esc(l.titulo)}</h2></header>${l.url ? '<div class="palco"><div class="tela"><div class="escolher"><p class="fraco">Abrindo o vídeo…</p></div></div></div>' : ''}
      ${r ? `<div class="pilha"><p style="white-space:pre-wrap">${esc(r.resumo)}</p></div>${r.lances?.length ? `<section class="secao"><h2>Lances para rever</h2>${r.lances.map((x, i) => `<div class="lance ${x.tipo === 'acerto' ? 'azul' : 'hong'}"><button class="t" data-i="${i}" aria-label="Ver lance em ${mmss(x.t)}">${mmss(x.t)}</button><span class="cresce">${esc(x.texto)} <span class="peq ${x.tipo === 'acerto' ? 'txtok' : 'txtno'}">${x.tipo}</span></span></div>`).join('')}</section>` : ''}${r.ajustes ? `<section class="secao"><h2>Ajustes</h2><p style="white-space:pre-wrap;margin-top:6px">${esc(r.ajustes)}</p></section>` : ''}${r.exercicios?.length ? `<section class="secao"><h2>Exercícios</h2>${r.exercicios.map(e => `<div class="exer"><b>${esc(e.nome)}</b><p>${esc(e.dose)}</p><p class="fraco">${esc(e.como)}</p></div>`).join('')}</section>` : ''}` : '<p>O professor ainda está analisando esta luta. O relatório aparece aqui.</p>'}
      ${l.origem === 'atleta' && l.status === 'recebida' ? '<button class="bt perigo cheio" id="ex" style="margin-top:24px">Cancelar envio</button>' : ''}`;
    $('#vt').onclick = inicio;
    $('#ex')?.addEventListener('click', async () => { if (await confirmar('Cancelar este envio?', 'A luta sai da lista do professor. O vídeo continua no seu Drive ou YouTube.', 'Cancelar envio')) { try { await q(sb.rpc('tk_portal_excluir', { p_token: token, p_luta: l.id })); await portal(token); } catch (e) { aviso(e.message); } } });
    if (l.url) { const tela = $('.tela'); abrirVideo(tela, l, x => { if (!tela.isConnected) { x.fim(); return; } c = x; }).catch(e => { tela.innerHTML = `<div class="escolher"><p>${esc(e.message)}</p></div>`; }); }
    $$('[data-i]').forEach(b => b.onclick = () => { const t = r.lances[+b.dataset.i].t; if (c?.sincroniza) { c.ir(t); c.tocar(); } else aviso(`Leve o vídeo até ${mmss(t)}`); });
    if (r && !l.lido_em) { l.lido_em = new Date().toISOString(); sb.rpc('tk_portal_lido', { p_token: token, p_luta: l.id }).then(() => {}); }
  }
}
