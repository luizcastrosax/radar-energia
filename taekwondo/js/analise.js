// Análise de vídeo: toca no golpe, o lance entra na linha do tempo, depois diz se funcionou.
import { sb, q, $, $$, app, esc, ic, mmss, lerTempo, campo, formulario, fechar, aviso, confirmar, opcoes, eu, dataBR } from './nucleo.js?v=202612170132';
import { SITUACOES, SIT, PAINEL } from './catalogo.js?v=202612170132';
import { abrirVideo, guardarLocal, rotuloFonte } from './video.js?v=202612170132';
import { pontos, outro, resumo, linhasTec } from './estatistica.js?v=202612170132';
import { novaLuta } from './lutas.js?v=202612170132';
const RECUO = 1.5;   // o dedo chega depois do golpe: o lance é gravado um pouco antes

export async function telaAnalise(id, aoSair) {
  const [luta, ms] = await Promise.all([q(sb.from('tk_lutas').select('*,lutador:tk_lutadores!tk_lutas_lutador_id_fkey(id,nome,tipo),oponente:tk_lutadores!tk_lutas_oponente_id_fkey(id,nome,tipo)').eq('id', id).maybeSingle()), q(sb.from('tk_marcacoes').select('*').eq('luta_id', id).order('t'))]);
  if (!luta) { app.innerHTML = '<h1>Luta não encontrada</h1><p><a class="bt" href="#/lutas">Ver lutas</a></p>'; return; }
  ms.forEach(m => { m.t = +m.t; });
  const meu = luta.lutador.tipo === 'meu', nome = { foco: luta.lutador.nome, outro: luta.oponente?.nome || luta.oponente_nome || 'Oponente' };
  const cor = l => (l === 'foco') === meu ? 'azul' : 'hong';   // meu atleta é sempre azul; o adversário, vermelho
  const st = { quem: 'foco', round: 1, sit: 'ataque', ult: null, filtro: 'todos', dur: luta.duracao || 0, seq: null }; let c = null, vivo = true;
  app.classList.add('analise');
  app.innerHTML = `<header class="topo"><a class="ic" href="#/l/${luta.lutador_id}/videos" aria-label="Voltar">${ic('volta')}</a><div class="cresce"><h2>${esc(luta.titulo)}</h2><p class="fraco peq">${esc([luta.evento, dataBR(luta.data), rotuloFonte(luta)].filter(Boolean).join(', '))}</p></div><button class="ic" id="ed" aria-label="Editar dados da luta">${ic('lapis')}</button></header>
    ${luta.obs_atleta ? `<p class="dica" style="margin:0 0 14px"><b>Recado do atleta:</b> ${esc(luta.obs_atleta)}</p>` : ''}
    <div class="palco"><div class="tela"><div class="escolher"><p class="fraco">Abrindo o vídeo…</p></div></div>
      <div class="ctl"><button data-p="-5" aria-label="Voltar 5 segundos">-5</button><button data-p="-1" aria-label="Voltar 1 segundo">-1</button><button id="play">Tocar</button><button id="rel" class="relogio" aria-label="Ajustar o tempo">0:00</button><button data-p="1" aria-label="Avançar 1 segundo">+1</button><button data-p="5" aria-label="Avançar 5 segundos">+5</button><button id="vel" aria-label="Velocidade">1x</button></div>
      <div class="trilha" id="tri"><em></em></div></div>
    <p class="peq fraco" id="sinc" hidden>No Google Drive, o vídeo não obedece aos botões do app. Dê o play no vídeo e em “Tocar” juntos, e toque no relógio para acertar o tempo. <label style="color:var(--chung-t);text-decoration:underline;cursor:pointer">Se você baixou o vídeo, abra do aparelho<input type="file" accept="video/*" hidden id="loc"></label> para ter o controle completo.</p>
    <div class="placar" id="plc"></div><div class="seg" id="sit" aria-label="Situação"></div><div class="golpes" id="gol"></div><div id="ult" aria-live="polite"></div>
    <section class="secao"><div class="linha"><h2>Lances</h2><button class="bt" id="seq">Assistir lances</button></div><div class="seg" id="fil"></div><div id="lan"></div></section>
    <section class="secao" id="res"></section>
    <section class="secao pilha">${meu ? `<a class="bt pri cheio" href="#/relatorio/${id}">Montar relatório do atleta</a>` : ''}${meu && luta.oponente?.tipo === 'adversario' ? `<a class="bt cheio" href="#/duelo/${luta.lutador_id}/${luta.oponente_id}">Abrir plano contra ${esc(nome.outro)}</a>` : ''}${luta.status !== 'concluida' ? '<button class="bt cheio" id="conc">Marcar como analisada</button>' : ''}<button class="bt perigo cheio" id="del">Excluir luta</button></section>`;

  const dur = () => Math.max(c?.dur() || 0, st.dur, ...ms.map(m => m.t + 5), 60);
  const placar = () => {
    const b = l => `<button class="${cor(l)} ${l}" data-q="${l}" aria-pressed="${st.quem === l}"><b>${pontos(ms.filter(m => m.round === st.round), l)}</b><span>${esc(nome[l])}</span></button>`;
    $('#plc').innerHTML = `${b('foco')}<select aria-label="Round">${opcoes([[1, 'Round 1'], [2, 'Round 2'], [3, 'Round 3'], [4, 'Extra']], st.round)}</select>${b('outro')}`;
    $$('#plc button').forEach(x => x.onclick = () => { st.quem = x.dataset.q; placar(); }); $('#plc select').onchange = e => { st.round = +e.target.value; placar(); };
  };
  const painel = () => {
    $('#sit').innerHTML = SITUACOES.map(([k, r]) => `<button data-s="${k}" aria-pressed="${k === st.sit}">${r}</button>`).join('');
    $$('#sit button').forEach(b => b.onclick = () => { st.sit = b.dataset.s; painel(); });
    $('#gol').innerHTML = PAINEL[st.sit].map((g, i) => `<button data-i="${i}">${g.a}${g.alvo ? `<small>${g.alvo === 'meio' ? 'meio' : 'cabeça'}, ${g.p} pt${g.p > 1 ? 's' : ''}</small>` : ''}</button>`).join('');
    $$('#gol button').forEach(b => b.onclick = () => marcar(PAINEL[st.sit][+b.dataset.i]));
  };
  async function marcar(g) {
    if (!c) return aviso('Abra o vídeo antes de marcar');
    const falta = st.sit === 'falta', r = { luta_id: id, t: +Math.max(0, c.tempo() - RECUO).toFixed(2), round: st.round, quem: st.quem, situacao: st.sit, acao: g.a, alvo: g.alvo || null, certo: !falta, pontos: g.p, criado_por: eu.perfil.id };
    try {
      const s = await q(sb.from('tk_marcacoes').insert(r).select().single()); s.t = +s.t; ms.push(s); ms.sort((a, b) => a.t - b.t); st.ult = s; if (!vivo) return; tudo();
      if (luta.status === 'recebida') { luta.status = 'em_analise'; await q(sb.from('tk_lutas').update({ status: 'em_analise' }).eq('id', id)); }
    } catch (e) { aviso(e.message); }
  }
  async function mudar(m, p) { const antes = { ...m }; Object.assign(m, p); tudo(); try { await q(sb.from('tk_marcacoes').update(p).eq('id', m.id)); } catch (e) { Object.assign(m, antes); tudo(); aviso(e.message); } }
  async function apagar(m) { try { await q(sb.from('tk_marcacoes').delete().eq('id', m.id)); ms.splice(ms.indexOf(m), 1); if (st.ult === m) st.ult = null; tudo(); aviso('Lance excluído'); } catch (e) { aviso(e.message); } }
  const ultimo = () => {
    const m = st.ult; $('#ult').innerHTML = m ? `<div class="ultimo ${cor(m.quem)}"><p><b>${mmss(m.t)}</b> ${esc(m.acao)}, ${SIT[m.situacao].toLowerCase()} de ${esc(nome[m.quem])}</p><div class="linha" style="margin-top:10px">${m.situacao === 'falta' ? '' : `<button class="bt cresce" data-c="1" ${m.certo ? 'style="background:#1d6b48"' : ''} aria-pressed="${m.certo}">Acertou</button><button class="bt cresce" data-c="0" ${m.certo ? '' : 'style="background:#8d2730"'} aria-pressed="${!m.certo}">Falhou</button>`}<button class="bt" data-e>Detalhar</button></div></div>` : '<p class="peq fraco" style="margin-top:12px">Escolha de quem é o lance, a situação e toque no golpe.</p>';
    $$('#ult [data-c]').forEach(b => b.onclick = () => mudar(m, { certo: b.dataset.c === '1' })); $('#ult [data-e]')?.addEventListener('click', () => detalhar(m));
  };
  const FIL = [['todos', 'Todos', () => true], ['foco', nome.foco.split(' ')[0], m => m.quem === 'foco'], ['outro', nome.outro.split(' ')[0], m => m.quem === 'outro'], ['ok', 'Acertos', m => m.certo && m.situacao !== 'falta'], ['no', 'Falhas', m => !m.certo && m.situacao !== 'falta'], ['cab', 'Cabeça', m => m.alvo === 'cabeca'], ['mei', 'Meio', m => m.alvo === 'meio']];
  const filtrados = () => ms.filter(FIL.find(f => f[0] === st.filtro)[2]);
  const lances = () => {
    $('#fil').innerHTML = FIL.map(([k, r]) => `<button data-f="${k}" aria-pressed="${k === st.filtro}">${esc(r)}</button>`).join(''); $$('#fil button').forEach(b => b.onclick = () => { st.filtro = b.dataset.f; parar(); tudo(); });
    const v = filtrados(); $('#seq').hidden = !v.length || !c?.sincroniza;
    $('#lan').innerHTML = v.map(m => `<div class="lance ${cor(m.quem)}"><button class="t" data-t="${m.id}" aria-label="Ir para ${mmss(m.t)}">${mmss(m.t)}</button><span class="cresce"><b>${esc(m.acao)}</b> <span class="fraco peq">${SIT[m.situacao].toLowerCase()}, R${m.round}</span>${m.situacao === 'falta' ? '' : ` <span class="peq ${m.certo ? 'txtok' : 'txtno'}">${m.certo ? (m.pontos ? `+${m.pontos}` : 'acertou') : 'falhou'}</span>`}${m.nota ? `<br><span class="peq">${esc(m.nota)}</span>` : ''}</span><button class="mais" data-m="${m.id}" aria-label="Editar lance">${ic('lapis')}</button></div>`).join('') || `<p class="fraco">${ms.length ? 'Nenhum lance neste filtro.' : 'Os lances marcados aparecem aqui.'}</p>`;
    const a = i => ms.find(m => m.id === i); $$('[data-t]').forEach(b => b.onclick = () => { parar(); ir(a(b.dataset.t).t, true); }); $$('[data-m]').forEach(b => b.onclick = () => detalhar(a(b.dataset.m)));
  };
  const trilha = () => { const d = dur(), v = new Set(filtrados()); $('#tri').innerHTML = ms.filter(m => v.has(m)).map(m => `<i class="${cor(m.quem)} ${m.certo ? '' : 'nao'}" style="left:${m.t / d * 100}%"></i>`).join('') + '<em></em>'; };
  const numeros = () => { const r = resumo(ms.filter(m => m.quem === 'foco')); $('#res').innerHTML = r.total ? `<h2>Resumo de ${esc(nome.foco)}</h2><p style="margin:6px 0">${r.ok} ${r.ok === 1 ? 'acerto' : 'acertos'} e ${r.no} ${r.no === 1 ? 'falha' : 'falhas'}. ${r.cabeca} pontos na cabeça e ${r.meio} no meio.</p>${linhasTec(r.linhas)}` : ''; };
  function tudo() { if (!vivo) return; placar(); ultimo(); lances(); trilha(); numeros(); }
  function detalhar(m) {
    const f = formulario('Detalhar lance', `<div class="duas">${campo('Tempo', 't', mmss(m.t), { max: 6, attr: 'inputmode="text"' })}${campo('Round', 'round', m.round, { ops: [[1, '1'], [2, '2'], [3, '3'], [4, 'Extra']] })}</div>${campo('De quem', 'quem', m.quem, { ops: [['foco', nome.foco], ['outro', nome.outro]] })}${m.situacao === 'falta' ? '' : `<div class="duas">${campo('Resultado', 'certo', m.certo ? 1 : 0, { ops: [[1, 'Acertou'], [0, 'Falhou']] })}${campo('Pontos', 'pontos', m.pontos, { tipo: 'number', attr: 'min="0" max="10" inputmode="numeric"' })}</div>`}${campo('Observação', 'nota', m.nota, { area: 1, ph: 'Ex.: baixou a mão da frente antes de chutar' })}`, 'Salvar lance', async d => {
      const t = d.t === mmss(m.t) ? m.t : lerTempo(d.t); if (t == null) throw new Error('Escreva o tempo como 1:12.');
      const p = { t, round: +d.round, quem: d.quem, nota: d.nota.trim() || null }; if (d.certo != null) { p.certo = d.certo === '1'; p.pontos = Math.min(10, Math.max(0, +d.pontos || 0)); }
      await q(sb.from('tk_marcacoes').update(p).eq('id', m.id)); Object.assign(m, p); ms.sort((a, b) => a.t - b.t); fechar(); tudo();
    });
    f.insertAdjacentHTML('beforeend', '<button type="button" class="bt perigo cheio" style="margin-top:10px">Excluir lance</button>'); f.lastChild.onclick = () => { fechar(); apagar(m); };
  }
  // controles
  const ir = (t, toca) => { if (!c) return; c.ir(Math.max(0, t)); if (toca) c.tocar(); if (!c.sincroniza) aviso(`Leve o vídeo do Drive até ${mmss(t)}`); };
  function parar() { st.seq = null; $('#seq').textContent = 'Assistir lances'; }
  $('#play').onclick = () => { if (!c) return; parar(); c.tocando() ? c.pausar() : c.tocar(); };
  $$('[data-p]').forEach(b => b.onclick = () => { if (c) { parar(); c.ir(Math.max(0, c.tempo() + +b.dataset.p)); } });
  const VEL = [1, .5, .25]; $('#vel').onclick = e => { if (!c) return; const v = VEL[(VEL.indexOf(+e.target.dataset.v || 1) + 1) % 3]; e.target.dataset.v = v; e.target.textContent = String(v).replace('.', ',') + 'x'; c.vel(v); };
  $('#rel').onclick = () => c && formulario('Ir para o tempo', campo('Minuto e segundo', 't', mmss(c.tempo()), { max: 6, req: 1 }), 'Ir', async d => { const t = lerTempo(d.t); if (t == null) throw new Error('Escreva o tempo como 1:12.'); c.ir(t); fechar(); });
  $('#tri').onpointerdown = e => { if (!c) return; parar(); const r = e.currentTarget.getBoundingClientRect(); c.ir((e.clientX - r.left) / r.width * dur()); };
  $('#seq').onclick = () => { if (st.seq) { parar(); c.pausar(); return; } st.seq = { l: filtrados(), i: 0 }; $('#seq').textContent = 'Parar'; ir(st.seq.l[0].t, true); };
  $('#ed').onclick = () => novaLuta(null, luta);
  $('#del').onclick = async () => { if (await confirmar('Excluir esta luta?', 'As marcações e o relatório serão apagados. O vídeo original não é afetado.', 'Excluir')) { try { await q(sb.from('tk_lutas').delete().eq('id', id)); aviso('Luta excluída'); location.hash = '#/lutas'; } catch (e) { aviso(e.message); } } };
  $('#conc')?.addEventListener('click', async e => { try { await q(sb.from('tk_lutas').update({ status: 'concluida' }).eq('id', id)); luta.status = 'concluida'; e.target.remove(); aviso('Luta marcada como analisada'); } catch (x) { aviso(x.message); } });
  $('#loc').onchange = e => { if (e.target.files[0]) { guardarLocal(id, e.target.files[0]); c?.fim(); c = null; abrir(); } };
  const relogio = setInterval(() => {
    if (!c) return; const t = c.tempo(); $('#rel').textContent = mmss(t); $('#play').textContent = c.tocando() ? 'Pausar' : 'Tocar'; const em = $('#tri em'); if (em) em.style.left = Math.min(100, t / dur() * 100) + '%';
    if (st.seq && t > st.seq.l[st.seq.i].t + 5) { st.seq.i++; if (st.seq.i < st.seq.l.length) c.ir(st.seq.l[st.seq.i].t); else { parar(); c.pausar(); } }
  }, 200);
  aoSair(() => { vivo = false; clearInterval(relogio); app.classList.remove('analise'); try { c?.fim(); } catch {} });
  function abrir() {
    $('#sinc').hidden = true;
    abrirVideo($('.tela'), luta, x => { if (!vivo) { x.fim(); return; } c = x; $('#sinc').hidden = x.sincroniza; tudo(); const d = Math.round(x.dur()); if (d && !luta.duracao) { luta.duracao = d; sb.from('tk_lutas').update({ duracao: d }).eq('id', id).then(() => {}); } })
      .catch(e => { if (vivo) $('.tela').innerHTML = `<div class="escolher"><p>${esc(e.message)}</p></div>`; });
  }
  painel(); tudo(); abrir();
}
