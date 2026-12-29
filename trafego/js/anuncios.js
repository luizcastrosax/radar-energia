// Anúncios no ar: mostra como cada campanha está configurada e guarda o pedido de ajuste. Quem aplica na rede é o Claude.
import { REDES } from './modelos.js';
export const APARELHOS = { todos: 'Todos os celulares', iphone: 'Só iPhone', android: 'Só Android' };
export const ROTULOS = { situacao: 'Situação', aparelho: 'Aparelho', onde: 'Onde aparece', idade: 'Idade', verba_dia: 'Verba por dia', obs: 'Outro pedido' };
// Compara o formulário com o que está no ar e devolve só o que mudou.
export function diferencas(c, f) {
  const g = c.config || {}, m = {};
  if (f.situacao && f.situacao !== c.status) m.situacao = f.situacao;
  if (f.aparelho && f.aparelho !== (g.aparelho || 'todos')) m.aparelho = f.aparelho;
  if (f.onde && f.onde.trim() && f.onde.trim() !== (g.onde || '')) m.onde = f.onde.trim();
  const i = Number(f.imin), a = Number(f.imax);
  if (i && a && (i !== g.idade?.[0] || a !== g.idade?.[1])) m.idade = [i, a];
  if (f.verba != null && f.verba !== Number(c.verba_dia)) m.verba_dia = f.verba;
  if (f.obs?.trim()) m.obs = f.obs.trim();
  return m;
}
export const FRASE = 'aplica os ajustes do Castro Performance';
export function telaAnuncios({ $, app, sb, esc, rs, num, avisar, ck, rede, abrirFolha, folha, gravar, copiar, recarregar, rota, dados, camp }) {
  const texto = (k, v) => k === 'aparelho' ? APARELHOS[v] : k === 'idade' ? `${v[0]} a ${v[1]} anos` : k === 'verba_dia' ? rs(v) : k === 'situacao' ? { ativa: 'Ligar', pausada: 'Pausar' }[v] : v;
  const lista = (m) => Object.entries(m).map(([k, v]) => `<dt>${ROTULOS[k] || esc(k)}</dt><dd><b>${esc(texto(k, v))}</b></dd>`).join('');
  function anuncios() {
    const D = dados(), aj = D.ajustes, pend = aj.filter(a => a.status === 'pendente'), vivos = D.camp.filter(c => c.status !== 'encerrada').sort((a, b) => (a.status !== 'ativa') - (b.status !== 'ativa') || a.id - b.id);
    app.innerHTML = `<h1>Anúncios no ar</h1><p class="mudo">Veja como cada um está e peça a mudança aqui.</p>
    ${pend.length ? `<div class="aviso"><b>${pend.length === 1 ? '1 ajuste esperando' : pend.length + ' ajustes esperando'}.</b> Para valer na rede, abra o Claude e diga: <b>“${FRASE}”</b>.<div class="acoes"><button class="sec" id="cf">Copiar a frase</button></div></div>` : ''}
    ${vivos.map(c => { const g = c.config || {}, p = pend.filter(a => a.campanha_id === c.id), u = aj.find(a => a.campanha_id === c.id && ['aplicado', 'recusado'].includes(a.status)); return `<section class="cx" data-camp="${c.id}"><div class="lado"><div><h3>${esc(c.nome)}</h3><span class="mudo">${rede(c.rede)}</span></div><span class="sinal ${c.status === 'ativa' ? 'verde' : 'cinza'}">${{ ativa: 'No ar', pausada: 'Pausada', em_revisao: 'Em análise' }[c.status] || esc(c.status)}</span></div>
      <dl><dt>Aparelho</dt><dd>${c.rede === 'google' ? 'Todos (a Pesquisa não separa iPhone)' : APARELHOS[g.aparelho || 'todos']}</dd>${g.onde ? `<dt>Onde aparece</dt><dd>${esc(g.onde)}</dd>` : ''}${g.idade ? `<dt>Idade</dt><dd>${g.idade[0]} a ${g.idade[1]} anos</dd>` : ''}<dt>Verba por dia</dt><dd>${rs(c.verba_dia)}</dd>${g.anuncio ? `<dt>Anúncio</dt><dd>${esc(g.anuncio)}</dd>` : ''}</dl>
      ${p.map(a => `<div class="aviso"><b>Esperando o Claude aplicar</b><dl>${lista(a.mudancas)}</dl><button class="sec" data-can="${a.id}">Cancelar pedido</button></div>`).join('')}
      ${u?.resposta ? `<p class="mudo" style="margin:0">Último ajuste, ${new Date(u.resolvido_em || u.criado_em).toLocaleDateString('pt-BR', { timeZone: 'America/Maceio', day: '2-digit', month: '2-digit' })}: ${esc(u.resposta)}</p>` : ''}
      <div class="acoes"><button data-aj="${c.id}">Ajustar</button></div></section>`; }).join('') || '<p class="vazio">Nenhum anúncio no ar.</p>'}`;
    if ($('#cf')) $('#cf').onclick = () => copiar(FRASE);
    app.querySelectorAll('[data-aj]').forEach(b => b.onclick = () => ajustar(camp(Number(b.dataset.aj))));
    app.querySelectorAll('[data-can]').forEach(b => b.onclick = async () => { b.disabled = true; try { ck(await sb.from('gt_ajustes').update({ status: 'cancelado', resolvido_em: new Date().toISOString() }).eq('id', Number(b.dataset.can))); await recarregar(); rota(); avisar('Pedido cancelado'); } catch (e) { avisar(e.message); b.disabled = false; } });
  }
  function ajustar(c) {
    const g = c.config || {}, google = c.rede === 'google', op = (o, at) => Object.entries(o).map(([k, n]) => `<option value="${k}" ${k === at ? 'selected' : ''}>${n}</option>`).join('');
    abrirFolha(`<h2>Ajustar ${esc(c.nome)}</h2><p class="mudo">${REDES[c.rede].nome}. Mude só o que precisar.</p><form>
    <label>Situação<select name="situacao">${op({ ativa: 'No ar', pausada: 'Pausada' }, c.status === 'pausada' ? 'pausada' : 'ativa')}</select></label>
    ${google ? '<div class="aviso">Na Pesquisa do Google não dá para escolher só iPhone nem só Android.</div>' : `<label>Aparelho<select name="aparelho">${op(APARELHOS, g.aparelho || 'todos')}</select></label>`}
    <label>Onde aparece<input name="onde" maxlength="120" placeholder="Brasil, Alagoas ou a cidade" value="${esc(g.onde)}"></label>
    ${google ? '' : `<div class="dois"><label>Idade mínima<input name="imin" type="number" min="18" max="65" value="${g.idade?.[0] ?? ''}"></label><label>Idade máxima<input name="imax" type="number" min="18" max="65" value="${g.idade?.[1] ?? ''}"></label></div>`}
    <label>Verba por dia<input name="verba" inputmode="decimal" required value="${String(c.verba_dia ?? '').replace('.', ',')}"></label>
    <label>Outro pedido <small>(opcional)</small><textarea name="obs" maxlength="500"></textarea></label>
    <div class="acoes"><button type="submit">Guardar ajuste</button><button type="button" class="sec" data-fechar>Cancelar</button></div></form>`);
    $('form', folha).onsubmit = (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); gravar(e.target, async () => {
      const v = num(f.verba); if (!(v > 0)) throw new Error('Informe a verba por dia.');
      if (f.imin && f.imax && Number(f.imin) > Number(f.imax)) throw new Error('A idade mínima está maior que a máxima.');
      if (c.status !== 'ativa' && c.status !== 'pausada' && f.situacao === 'ativa') delete f.situacao;
      const m = diferencas(c, { ...f, verba: v }); if (!Object.keys(m).length) throw new Error('Nada mudou.');
      ck(await sb.from('gt_ajustes').insert({ campanha_id: c.id, mudancas: m }));
    }); };
  }
  return anuncios;
}
