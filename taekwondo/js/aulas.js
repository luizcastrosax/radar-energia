// Aulas: agenda (presencial e Google Meet), chamada, frequência e vídeos de ensino.
import { sb, q, eu, $, $$, app, esc, ic, topo, vazio, campo, opcoes, formulario, fechar, aviso, folha, tituloFolha, confirmar, compartilhar, zap, foto, mmss, lerTempo } from './nucleo.js?v=202612201700';
import { CLASSES } from './catalogo.js?v=202612201700';
import { abrirVideo, lerLink } from './video.js?v=202612201700';

export const MODOS = { presencial: 'Presencial', online: 'Google Meet', hibrida: 'Presencial e Meet' };
export const TEMAS = ['Técnica', 'Tática', 'Preparo físico', 'Poomsae', 'Regras', 'Mental', 'Outro'];
const SIT = { presente: ['P', 'Presente'], falta: ['F', 'Falta'], justificada: ['J', 'Justificada'] };
const pad = n => String(n).padStart(2, '0');
export const fmtData = d => new Date(d).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.', '');
export const fmtHora = d => new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
export const fimDe = a => new Date(new Date(a.inicio).getTime() + a.duracao_min * 60000);
export const diaHtml = d => { const x = new Date(d); return `<span class="dia" aria-hidden="true">${x.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}<b>${pad(x.getDate())}</b>${x.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span>`; };
const turma = c => c || 'Todas as turmas';
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const ate = d => new Date(Date.now() + d * 864e5).toISOString();

// Aceita o link completo do Meet ou só o código (abc-defg-hij).
export function lerMeet(txt) {
  const t = String(txt || '').trim(); if (!t) return null;
  if (/^[a-z]{3}-[a-z]{4}-[a-z]{3}$/i.test(t)) return 'https://meet.google.com/' + t.toLowerCase();
  try { const u = new URL(t); const m = /^\/([A-Za-z0-9_-]{3,60})\/?$/.exec(u.pathname); if (u.hostname === 'meet.google.com' && m) return 'https://meet.google.com/' + m[1]; } catch {}
  return undefined;
}

// ============ TELA PRINCIPAL ============
export async function telaAulas(parte = 'agenda') {
  const P = [['agenda', 'Agenda'], ['frequencia', 'Frequência'], ['ensino', 'Vídeos de ensino']];
  app.innerHTML = topo('Aulas', '', parte === 'ensino' ? `<button class="bt pri" id="novo">${ic('mais').replace('class="i"', 'class="i" width="18"')}Vídeo</button>` : parte === 'agenda' ? `<button class="bt pri" id="novo">${ic('mais').replace('class="i"', 'class="i" width="18"')}Aula</button>` : '')
    + `<div class="seg" id="pt">${P.map(([k, r]) => `<button data-p="${k}" aria-pressed="${k === parte}">${r}</button>`).join('')}</div><div id="res"><p class="carregando">Carregando…</p></div>`;
  $$('#pt button').forEach(b => b.onclick = () => { location.hash = '#/aulas/' + b.dataset.p; });
  if (parte === 'ensino') return ensino();
  if (parte === 'frequencia') return frequencia();
  return agenda();
}

async function agenda() {
  const aulas = await q(sb.from('tk_aulas').select('*').gte('inicio', ate(-60)).lte('inicio', ate(90)).order('inicio'));
  const pres = aulas.length ? await q(sb.from('tk_presencas').select('aula_id,situacao').in('aula_id', aulas.map(a => a.id))) : [];
  const agora = new Date(), prox = aulas.filter(a => fimDe(a) >= agora), ant = aulas.filter(a => fimDe(a) < agora).reverse();
  const conta = a => pres.filter(p => p.aula_id === a.id && p.situacao === 'presente').length;
  const item = (a, passada) => `<li><a class="item" href="#/aula/${a.id}">${diaHtml(a.inicio)}<span class="cresce"><b>${esc(a.titulo)}</b><span class="fraco peq">${fmtHora(a.inicio)}, ${MODOS[a.modo]}, ${esc(turma(a.classe))}</span></span>${a.cancelada ? '<span class="selo">Cancelada</span>' : passada ? `<span class="selo ok">${conta(a)} presente${conta(a) === 1 ? '' : 's'}</span>` : new Date(a.inicio) <= agora ? '<span class="selo and">Agora</span>' : ''}</a></li>`;
  $('#res').innerHTML = aulas.length ? `<section class="secao" style="margin-top:8px"><h2>Próximas</h2>${prox.length ? `<ul class="lista">${prox.map(a => item(a)).join('')}</ul>` : '<p class="fraco">Nenhuma aula marcada.</p>'}</section>${ant.length ? `<section class="secao"><h2>Anteriores</h2><ul class="lista">${ant.map(a => item(a, 1)).join('')}</ul></section>` : ''}`
    : vazio('Nenhuma aula marcada', 'Crie a primeira aula. Pode ser presencial, pelo Google Meet ou as duas coisas, e repetir toda semana.');
  $('#novo').onclick = () => editarAula();
}

function editarAula(a) {
  const ed = !!a; a = a || {}; const ini = a.inicio ? new Date(a.inicio) : (() => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(19, 0, 0, 0); return d; })();
  const f = formulario(ed ? 'Editar aula' : 'Nova aula', `
    ${campo('Nome da aula', 'titulo', a.titulo || 'Treino', { req: 1, max: 120 })}
    ${campo('Como vai ser', 'modo', a.modo || 'presencial', { ops: Object.entries(MODOS) })}
    <div class="duas">${campo('Data', 'data', ymd(ini), { tipo: 'date', req: 1 })}${campo('Hora', 'hora', hm(ini), { tipo: 'time', req: 1 })}</div>
    <div class="duas">${campo('Duração (minutos)', 'dur', a.duracao_min || 60, { tipo: 'number', req: 1, attr: 'min="15" max="300" step="5" inputmode="numeric"' })}${campo('Turma', 'classe', a.classe || '', { ops: [['', 'Todas'], ...CLASSES] })}</div>
    <div id="lc">${campo('Local', 'local', a.local, { max: 160, ph: 'Academia, ginásio' })}</div>
    <div id="mt">${campo('Link do Google Meet', 'meet', a.meet_url, { max: 300, ph: 'https://meet.google.com/abc-defg-hij', dica: 'No Google Agenda, crie o evento e toque em “Adicionar videoconferência do Google Meet”. Uma sala fixa serve para todas as aulas.' })}</div>
    ${campo('O que vai ser treinado', 'conteudo', a.conteudo, { area: 1, ph: 'Os atletas veem isto no link deles' })}
    ${ed ? '' : campo('Repetir', 'rep', '1', { ops: [['1', 'Só esta aula'], ['4', 'Toda semana, por 4 semanas'], ['8', 'Toda semana, por 8 semanas'], ['12', 'Toda semana, por 12 semanas']] })}`, ed ? 'Salvar aula' : 'Criar aula', async d => {
    const quando = new Date(`${d.data}T${d.hora}`); if (isNaN(quando)) throw new Error('Confira a data e a hora.');
    const dur = Math.round(+d.dur); if (!(dur >= 15 && dur <= 300)) throw new Error('A duração vai de 15 a 300 minutos.');
    const meet = d.modo === 'presencial' ? null : lerMeet(d.meet);
    if (d.modo !== 'presencial' && !meet) throw new Error(meet === undefined ? 'Este link não é do Google Meet.' : 'Cole o link do Google Meet.');
    const r = { titulo: d.titulo.trim(), modo: d.modo, duracao_min: dur, classe: d.classe || null, local: d.modo === 'online' ? null : d.local.trim() || null, meet_url: meet, conteudo: d.conteudo.trim() || null };
    if (ed) { await q(sb.from('tk_aulas').update({ ...r, inicio: quando.toISOString() }).eq('id', a.id)); fechar(); aviso('Aula salva'); window.dispatchEvent(new Event('hashchange')); return; }
    const n = +d.rep || 1, serie = n > 1 ? crypto.randomUUID() : null;
    const linhas = Array.from({ length: n }, (_, i) => { const x = new Date(quando); x.setDate(x.getDate() + 7 * i); return { ...r, inicio: x.toISOString(), serie, criado_por: eu.perfil.id }; });
    const s = await q(sb.from('tk_aulas').insert(linhas).select('id').order('inicio'));
    fechar(); aviso(n > 1 ? `${n} aulas criadas` : 'Aula criada'); location.hash = '#/aula/' + s[0].id;
  });
  const v = () => { const m = f.elements.modo.value; $('#lc', f).hidden = m === 'online'; $('#mt', f).hidden = m === 'presencial'; };
  f.elements.modo.onchange = v; v();
}

// ============ UMA AULA: dados e chamada ============
export async function telaAula(id) {
  const [a, pres] = await Promise.all([q(sb.from('tk_aulas').select('*').eq('id', id).maybeSingle()), q(sb.from('tk_presencas').select('*').eq('aula_id', id))]);
  if (!a) { app.innerHTML = topo('Aula não encontrada', '#/aulas') + '<p class="fraco">Ela pode ter sido excluída.</p>'; return; }
  let atl = await q(sb.from('tk_lutadores').select('id,nome,foto,classe,categoria').eq('tipo', 'meu').order('nome'));
  const daTurma = l => !a.classe || l.classe === a.classe;
  atl = atl.filter(l => daTurma(l) || pres.some(p => p.lutador_id === l.id));
  const P = new Map(pres.map(p => [p.lutador_id, p])), agora = new Date(), acabou = fimDe(a) < agora, comecou = new Date(a.inicio) <= agora;

  const pinta = () => {
    const n = s => [...P.values()].filter(p => p.situacao === s).length, sem = atl.filter(l => !P.has(l.id)).length;
    app.innerHTML = `<header class="topo"><a class="ic" href="#/aulas" aria-label="Voltar">${ic('volta')}</a><h1 class="cresce">${esc(a.titulo)}</h1><button class="ic" id="ed" aria-label="Editar aula">${ic('lapis')}</button><button class="ic" id="ex" aria-label="Excluir aula">${ic('lixo')}</button></header>
      <div class="placa pilha">${a.cancelada ? '<p><span class="selo">Aula cancelada</span></p>' : ''}<p><b>${fmtData(a.inicio)}, ${fmtHora(a.inicio)} às ${fmtHora(fimDe(a))}</b></p><p class="fraco">${MODOS[a.modo]}, ${esc(turma(a.classe))}${a.local ? `<br>${esc(a.local)}` : ''}</p>${a.conteudo ? `<p style="white-space:pre-wrap">${esc(a.conteudo)}</p>` : ''}</div>
      <div class="pilha" style="margin-top:14px">${a.meet_url ? `<a class="bt azul cheio" href="${esc(a.meet_url)}" target="_blank" rel="noopener">Abrir o Google Meet</a>` : ''}<button class="bt cheio" id="av">Avisar os atletas pelo WhatsApp</button><button class="bt tx cheio" id="cn">${a.cancelada ? 'Reativar aula' : 'Cancelar aula'}</button></div>
      <section class="secao"><div class="linha"><h2 class="cresce">Chamada</h2></div>
        <div class="contas"><span class="selo ok">${n('presente')} presente${n('presente') === 1 ? '' : 's'}</span><span class="selo hong">${n('falta')} falta${n('falta') === 1 ? '' : 's'}</span><span class="selo novo">${n('justificada')} justificada${n('justificada') === 1 ? '' : 's'}</span>${sem ? `<span class="selo">${sem} sem marcação</span>` : ''}</div>
        ${a.meet_url ? '<p class="fraco peq" style="margin-bottom:10px">Quem entra pelo link do BlackBelt já aparece como presente online. Você pode corrigir qualquer marcação.</p>' : ''}
        ${atl.length ? `<ul class="lista">${atl.map(l => { const p = P.get(l.id); return `<li class="item chamada">${foto(l)}<span class="cresce"><b>${esc(l.nome)}</b><span class="fraco peq">${p ? (p.modo === 'online' ? `Online${p.origem === 'atleta' ? `, entrou às ${fmtHora(p.marcado_em)}` : ''}` : p.situacao === 'presente' ? 'Presencial' : SIT[p.situacao][1]) : esc(l.categoria)}</span></span><span class="pf" role="group" aria-label="Presença de ${esc(l.nome)}">${Object.entries(SIT).map(([s, [k, r]]) => `<button data-l="${l.id}" data-s="${s}" aria-pressed="${p?.situacao === s}" aria-label="${r}">${k}</button>`).join('')}</span></li>`; }).join('')}</ul>
          ${sem ? `<button class="bt cheio" id="tp" style="margin-top:14px">${acabou ? `Lançar falta para os ${sem} sem marcação` : `Marcar os ${sem} sem marcação como presentes`}</button>` : ''}`
        : vazio('Nenhum atleta nesta turma', `Cadastre os atletas${a.classe ? ` da turma ${esc(a.classe)}` : ''} na aba Atletas.`)}</section>`;
    $('#ed').onclick = () => editarAula(a);
    $('#ex').onclick = () => excluir(a);
    $('#cn').onclick = async () => { if (!a.cancelada && !await confirmar('Cancelar esta aula?', 'Os atletas veem a aula como cancelada no link deles. Você pode reativar depois.', 'Cancelar aula')) return; try { await q(sb.from('tk_aulas').update({ cancelada: !a.cancelada }).eq('id', a.id)); a.cancelada = !a.cancelada; aviso(a.cancelada ? 'Aula cancelada' : 'Aula reativada'); pinta(); } catch (e) { aviso(e.message); } };
    $('#av').onclick = () => {
      const txt = a.cancelada ? `Aviso: a aula "${a.titulo}" de ${fmtData(a.inicio)}, ${fmtHora(a.inicio)}, foi cancelada.`
        : `Aula de Taekwondo: ${a.titulo}\n${fmtData(a.inicio)}, ${fmtHora(a.inicio)} às ${fmtHora(fimDe(a))}\n${a.modo === 'online' ? 'Online, pelo Google Meet' : a.local || 'Presencial'}${a.modo === 'hibrida' ? ' ou online, pelo Google Meet' : ''}${a.conteudo ? `\nTreino: ${a.conteudo}` : ''}${a.meet_url ? '\n\nPara a presença online contar, entre na aula pelo seu link do BlackBelt.' : ''}`;
      const d = folha(`${tituloFolha('Avisar os atletas')}<p style="white-space:pre-wrap;margin:10px 0 16px" class="placa">${esc(txt)}</p><div class="pilha"><a class="bt azul cheio" target="_blank" rel="noopener" href="${esc(zap(txt))}">Enviar pelo WhatsApp</a><button class="bt cheio" id="cp">Copiar ou compartilhar</button></div>`);
      $('#cp', d).onclick = () => compartilhar('Aula', txt, '');
    };
    $$('[data-s]').forEach(b => b.onclick = () => marcar(b.dataset.l, b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.s));
    $('#tp')?.addEventListener('click', async e => { e.target.disabled = true; const s = acabou ? 'falta' : 'presente'; try { await gravar(atl.filter(l => !P.has(l.id)).map(l => linha(l.id, s))); aviso('Chamada atualizada'); } catch (x) { aviso(x.message); } pinta(); });
  };
  const linha = (lid, s) => ({ aula_id: a.id, lutador_id: lid, situacao: s, modo: s !== 'presente' ? null : P.get(lid)?.modo || (a.modo === 'online' ? 'online' : 'presencial'), origem: 'professor', marcado_em: new Date().toISOString() });
  async function gravar(ls) { if (!ls.length) return; const r = await q(sb.from('tk_presencas').upsert(ls).select()); r.forEach(p => P.set(p.lutador_id, p)); }
  async function marcar(lid, s) {
    try { if (s) await gravar([linha(lid, s)]); else { await q(sb.from('tk_presencas').delete().eq('aula_id', a.id).eq('lutador_id', lid)); P.delete(lid); } } catch (x) { aviso(x.message); }
    const y = window.scrollY; pinta(); window.scrollTo(0, y);
  }
  pinta();
}

function excluir(a) {
  const d = folha(`<h2>Excluir esta aula?</h2><p class="fraco" style="margin:8px 0 18px">A chamada desta aula também é apagada. Não dá para desfazer.</p><div class="pilha"><button class="bt pri cheio" data-x="1">Excluir só esta aula</button>${a.serie ? '<button class="bt perigo cheio" data-x="serie">Excluir esta e as próximas da repetição</button>' : ''}<button class="bt cheio" data-fecha>Voltar</button></div>`);
  $$('[data-x]', d).forEach(b => b.onclick = async () => {
    b.disabled = true;
    try { await q(b.dataset.x === 'serie' ? sb.from('tk_aulas').delete().eq('serie', a.serie).gte('inicio', a.inicio) : sb.from('tk_aulas').delete().eq('id', a.id)); fechar(); aviso('Aula excluída'); location.hash = '#/aulas'; } catch (e) { b.disabled = false; aviso(e.message); }
  });
}

// ============ FREQUÊNCIA (últimos 60 dias) ============
async function frequencia() {
  const [aulas, atl] = await Promise.all([q(sb.from('tk_aulas').select('id,classe,inicio,duracao_min').eq('cancelada', false).gte('inicio', ate(-60)).lte('inicio', new Date().toISOString())), q(sb.from('tk_lutadores').select('id,nome,foto,classe,categoria').eq('tipo', 'meu').order('nome'))]);
  const feitas = aulas.filter(a => fimDe(a) < new Date());
  const pres = feitas.length ? await q(sb.from('tk_presencas').select('aula_id,lutador_id,situacao').in('aula_id', feitas.map(a => a.id))) : [];
  const linhas = atl.map(l => {
    const dele = feitas.filter(a => !a.classe || a.classe === l.classe), ps = pres.filter(p => p.lutador_id === l.id && dele.some(a => a.id === p.aula_id));
    const pr = ps.filter(p => p.situacao === 'presente').length, j = ps.filter(p => p.situacao === 'justificada').length, base = dele.length - j;
    return { l, pr, j, total: dele.length, pct: base > 0 ? Math.round(pr / base * 100) : null };
  }).sort((x, y) => (y.pct ?? -1) - (x.pct ?? -1));
  $('#res').innerHTML = !atl.length ? vazio('Nenhum atleta cadastrado', 'Cadastre os atletas na aba Atletas.') : !feitas.length ? vazio('Ainda não há aulas encerradas', 'A frequência aparece aqui depois das primeiras chamadas.')
    : `<p class="fraco peq" style="margin:4px 0 12px">Últimos 60 dias. Falta justificada não conta contra o atleta.</p>${linhas.map(({ l, pr, j, total, pct }) => `<a class="item" href="#/l/${l.id}" style="display:flex">${foto(l)}<span class="cresce"><span class="tec" style="padding:0 0 4px;border:0"><span>${esc(l.nome)}</span><b>${pct == null ? '–' : pct + '%'}</b><div class="barra"><i style="width:${pct || 0}%"></i></div></span><span class="fraco peq">${pr} de ${total} aula${total === 1 ? '' : 's'}${j ? `, ${j} justificada${j > 1 ? 's' : ''}` : ''}</span></span></a>`).join('')}`;
}

// ============ VÍDEOS DE ENSINO ============
async function ensino() {
  const vs = await q(sb.from('tk_videos_ensino').select('*').order('tema').order('criado_em', { ascending: false }));
  let t = 'Todos'; const temas = ['Todos', ...TEMAS.filter(x => vs.some(v => v.tema === x)), ...new Set(vs.map(v => v.tema).filter(x => !TEMAS.includes(x)))];
  const pinta = () => {
    const ls = vs.filter(v => t === 'Todos' || v.tema === t);
    $('#res').innerHTML = vs.length ? `${temas.length > 2 ? `<div class="seg" id="tm">${temas.map(x => `<button data-t="${esc(x)}" aria-pressed="${x === t}">${esc(x)}</button>`).join('')}</div>` : ''}<ul class="lista">${ls.map(v => `<li><a class="item" href="#/ensino/${v.id}"><span class="foto" aria-hidden="true">${ic('video')}</span><span class="cresce"><b>${esc(v.titulo)}</b><span class="fraco peq">${esc([v.tema, v.duracao ? mmss(v.duracao) : '', turma(v.classe)].filter(Boolean).join(', '))}</span></span>${v.visivel ? '' : '<span class="selo">Oculto</span>'}</a></li>`).join('')}</ul>`
      : vazio('Nenhum vídeo de ensino', 'Adicione aulas gravadas, técnicas e exercícios. Os atletas assistem pelo link deles.');
    $$('#tm button').forEach(b => b.onclick = () => { t = b.dataset.t; pinta(); });
  };
  pinta(); $('#novo').onclick = () => editarVideo();
}

function editarVideo(v) {
  const ed = !!v; v = v || { visivel: true };
  const f = formulario(ed ? 'Editar vídeo' : 'Adicionar vídeo de ensino', `
    ${campo('Link do vídeo', 'url', v.url, { tipo: 'url', req: 1, max: 500, ph: 'YouTube ou Google Drive', dica: 'No YouTube, use “Não listado” para só quem tem o link assistir. No Drive, libere para “qualquer pessoa com o link”.' })}
    ${campo('Título', 'titulo', v.titulo, { req: 1, max: 120, ph: 'Bandal com troca de base' })}
    <div class="duas">${campo('Tema', 'tema', v.tema || 'Técnica', { ops: [...new Set([...TEMAS, v.tema].filter(Boolean))] })}${campo('Duração', 'dur', v.duracao ? mmss(v.duracao) : '', { max: 6, ph: '6:30', dica: 'No YouTube eu preencho.' })}</div>
    ${campo('Turma', 'classe', v.classe || '', { ops: [['', 'Todas'], ...CLASSES] })}
    ${campo('Explicação', 'descricao', v.descricao, { area: 1, ph: 'O que observar, como treinar depois' })}
    <label class="marcar"><input type="checkbox" name="visivel" ${v.visivel ? 'checked' : ''}><span>Os atletas podem ver no link deles</span></label>
    <div id="prev" style="position:absolute;width:200px;height:113px;left:-9999px" aria-hidden="true"></div>`, ed ? 'Salvar vídeo' : 'Adicionar vídeo', async d => {
    const k = lerLink(d.url); if (!k) throw new Error('Este link não é de um vídeo do YouTube ou do Google Drive.');
    const s = d.dur.trim() ? lerTempo(d.dur) : null; if (d.dur.trim() && s == null) throw new Error('Escreva a duração como 6:30.');
    const r = { titulo: d.titulo.trim(), tema: d.tema, fonte: k.fonte, url: k.url, duracao: s, classe: d.classe || null, descricao: d.descricao.trim() || null, visivel: !!d.visivel };
    const x = ed ? await q(sb.from('tk_videos_ensino').update(r).eq('id', v.id).select().single()) : await q(sb.from('tk_videos_ensino').insert({ ...r, criado_por: eu.perfil.id }).select().single());
    fechar(); aviso(ed ? 'Vídeo salvo' : 'Vídeo adicionado'); if (ed) window.dispatchEvent(new Event('hashchange')); else location.hash = '#/ensino/' + x.id;
  });
  f.elements.url.onchange = async e => { const k = lerLink(e.target.value); if (k?.fonte !== 'youtube') return; try { const p = await abrirVideo($('#prev', f), { id: 'previa', fonte: 'youtube', url: k.url }), s = Math.round(p.dur()); p.fim(); if (s) f.elements.dur.value = mmss(s); } catch {} };
}

export async function telaEnsino(id, aoSair) {
  const v = await q(sb.from('tk_videos_ensino').select('*').eq('id', id).maybeSingle());
  if (!v) { app.innerHTML = topo('Vídeo não encontrado', '#/aulas/ensino') + '<p class="fraco">Ele pode ter sido excluído.</p>'; return; }
  app.innerHTML = `<header class="topo"><a class="ic" href="#/aulas/ensino" aria-label="Voltar">${ic('volta')}</a><h1 class="cresce">${esc(v.titulo)}</h1><button class="ic" id="ed" aria-label="Editar vídeo">${ic('lapis')}</button><button class="ic" id="ex" aria-label="Excluir vídeo">${ic('lixo')}</button></header>
    <div class="palco"><div class="tela"><div class="escolher"><p class="fraco">Abrindo o vídeo…</p></div></div></div>
    <p class="fraco" style="margin-top:12px">${esc([v.tema, v.duracao ? mmss(v.duracao) : '', turma(v.classe)].filter(Boolean).join(', '))}${v.visivel ? '' : ', oculto para os atletas'}</p>
    ${v.descricao ? `<p style="white-space:pre-wrap;margin-top:12px">${esc(v.descricao)}</p>` : ''}
    <button class="bt cheio" id="vs" style="margin-top:20px">${v.visivel ? 'Ocultar dos atletas' : 'Mostrar para os atletas'}</button>`;
  const tela = $('.tela');
  abrirVideo(tela, v, x => { if (!tela.isConnected) { x.fim(); return; } aoSair(() => { try { x.fim(); } catch {} }); }).catch(e => { tela.innerHTML = `<div class="escolher"><p>${esc(e.message)}</p></div>`; });
  $('#ed').onclick = () => editarVideo(v);
  $('#vs').onclick = async () => { try { await q(sb.from('tk_videos_ensino').update({ visivel: !v.visivel }).eq('id', v.id)); aviso(v.visivel ? 'Vídeo oculto' : 'Vídeo visível para os atletas'); window.dispatchEvent(new Event('hashchange')); } catch (e) { aviso(e.message); } };
  $('#ex').onclick = async () => { if (await confirmar('Excluir este vídeo?', 'Ele sai do app. O vídeo continua no YouTube ou no Drive.', 'Excluir')) { try { await q(sb.from('tk_videos_ensino').delete().eq('id', v.id)); aviso('Vídeo excluído'); location.hash = '#/aulas/ensino'; } catch (e) { aviso(e.message); } } };
}
