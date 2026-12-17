// Entrada, navegação, início e ajustes.
import { sb, q, eu, $, $$, app, esc, ic, topo, vazio, campo, ligarForm, formulario, fechar, aviso, linkConvite, compartilhar, foto, opcoes } from './nucleo.js?v=202612170132';
import { telaLista, telaPerfil } from './lutadores.js?v=202612170132';
import { telaLutas, itemLuta, novaLuta } from './lutas.js?v=202612170132';
import { telaAnalise } from './analise.js?v=202612170132';
import { telaDuelo } from './confronto.js?v=202612170132';
import { telaRelatorio } from './relatorio.js?v=202612170132';
import { portal } from './portal.js?v=202612170132';
const par = new URLSearchParams(location.search), marca = '<div class="marca"><img src="icone.svg" alt=""><span>BlackBelt <span class="nq">The mayors</span></span></div>';
const ABAS = [['', 'Início', 'casa'], ['adversarios', 'Adversários', 'alvo'], ['atletas', 'Atletas', 'gente'], ['lutas', 'Lutas', 'video'], ['ajustes', 'Ajustes', 'engr']];
let sair = null, vez = 0;

async function rota() {
  if (!eu.perfil) return;
  const n = ++vez, [a = '', b, d] = location.hash.replace(/^#\/?/, '').split('/'); sair?.(); sair = null; fechar();
  const ativa = { l: '', luta: 'lutas', relatorio: 'lutas', duelo: 'adversarios' }[a] ?? a;
  let nav = $('nav.base'); if (!nav) { nav = document.createElement('nav'); nav.className = 'base'; nav.setAttribute('aria-label', 'Principal'); document.body.append(nav); }
  nav.innerHTML = ABAS.map(([k, r, i]) => `<a href="#/${k}" ${k === ativa && a !== 'l' ? 'aria-current="page"' : ''}>${ic(i)}${r}</a>`).join('');
  app.innerHTML = '<p class="carregando">Carregando…</p>'; window.scrollTo(0, 0);
  const T = { '': inicio, adversarios: () => telaLista('adversario'), atletas: () => telaLista('meu'), l: () => telaPerfil(b, d), lutas: telaLutas, luta: () => telaAnalise(b, f => { if (n === vez) sair = f; else f(); }), duelo: () => telaDuelo(b, d), relatorio: () => telaRelatorio(b), ajustes };
  try { await (T[a] || inicio)(); } catch (e) { console.error(e); if (n === vez) { app.innerHTML = `${topo('Não abriu')}<p>${esc(e.message)}</p><button class="bt pri" style="margin-top:16px">Tentar de novo</button>`; $('button', app).onclick = rota; } }
}

async function inicio() {
  const [ls, lutas] = await Promise.all([q(sb.from('tk_lutadores').select('id,tipo,nome,foto,equipe,categoria').order('criado_em', { ascending: false })), q(sb.from('tk_lutas').select('id,titulo,data,status,origem,lutador:tk_lutadores!tk_lutas_lutador_id_fkey(nome)').neq('status', 'concluida').order('criado_em', { ascending: false }).limit(8))]);
  const adv = ls.filter(l => l.tipo === 'adversario'), meus = ls.filter(l => l.tipo === 'meu');
  const faixa = (t, xs, r) => xs.length ? `<section class="secao"><div class="linha"><h2>${t}</h2><a class="bt tx" href="#/${r}">Ver todos</a></div><ul class="lista">${xs.slice(0, 4).map(l => `<li><a class="item" href="#/l/${l.id}">${foto(l)}<span class="cresce"><b>${esc(l.nome)}</b><span class="fraco peq">${esc([l.equipe, l.categoria].filter(Boolean).join(', '))}</span></span></a></li>`).join('')}</ul></section>` : '';
  app.innerHTML = `<header class="topo">${marca}</header>${ls.length ? `<button class="bt pri cheio" id="nl">Analisar uma luta</button><section class="secao"><h2 style="margin-bottom:8px">Esperando análise</h2>${lutas.length ? `<ul class="lista">${lutas.map(itemLuta).join('')}</ul>` : '<p class="fraco">Nenhuma luta pendente.</p>'}</section>${faixa('Adversários', adv, 'adversarios')}${faixa('Meus atletas', meus, 'atletas')}`
    : vazio('Comece pelos lutadores', 'Cadastre seus atletas e quem eles podem enfrentar. Depois é só adicionar o vídeo e marcar os lances.', '<span class="linha quebra"><a class="bt pri" href="#/atletas">Cadastrar atleta</a><a class="bt" href="#/adversarios">Cadastrar adversário</a></span>')}`;
  $('#nl')?.addEventListener('click', () => novaLuta());
}

async function ajustes() {
  const adm = eu.perfil.papel === 'admin', [cfg, eq] = await Promise.all([q(sb.from('tk_config').select('*').eq('id', 1).single()), adm ? q(sb.from('tk_perfis').select('*').order('criado_em')) : []]);
  app.innerHTML = `${topo('Ajustes')}<p><b>${esc(eu.perfil.nome)}</b><br><span class="fraco">${esc(eu.perfil.email)}, ${adm ? 'administrador' : 'professor'}</span></p>
    ${adm ? `<section class="secao"><h2>Duração dos vídeos dos atletas</h2><form novalidate><div class="duas">${campo('Mínimo (minutos)', 'min', cfg.min_seg / 60, { tipo: 'number', req: 1, attr: 'min="0" max="60" step="0.5" inputmode="decimal"' })}${campo('Máximo (minutos)', 'max', cfg.max_seg / 60, { tipo: 'number', req: 1, attr: 'min="1" max="120" step="0.5" inputmode="decimal"' })}</div><p class="erro" role="alert" hidden></p><button class="bt" style="margin-top:14px">Salvar duração</button></form></section>
    <section class="secao"><div class="linha"><h2>Professores</h2><button class="bt" id="cv">Convidar</button></div><ul class="lista">${eq.map(p => `<li class="item"><span class="cresce"><b>${esc(p.nome)}</b><span class="fraco peq">${esc(p.email)}</span></span>${p.id === eu.perfil.id ? '<span class="selo">Você</span>' : `<label class="filtro"><select data-p="${p.id}" aria-label="Acesso de ${esc(p.nome)}">${opcoes([['pendente', 'Pendente'], ['professor', 'Professor'], ['admin', 'Administrador'], ['bloqueado', 'Bloqueado']], p.papel)}</select></label>`}</li>`).join('')}</ul></section>` : ''}
    <section class="secao"><button class="bt perigo" id="sai">Sair da conta</button></section>`;
  $('#sai').onclick = async () => { await sb.auth.signOut({ scope: 'local' }); eu.perfil = null; $('nav.base')?.remove(); location.hash = ''; entrada(); };
  if (!adm) return;
  ligarForm($('form', app), async d => { const a = Math.round(+d.min * 60), b = Math.round(+d.max * 60); if (!(a >= 0 && b > a)) throw new Error('O máximo precisa ser maior que o mínimo.'); await q(sb.from('tk_config').update({ min_seg: a, max_seg: b }).eq('id', 1)); aviso('Duração salva'); });
  $('#cv').onclick = async e => { e.target.disabled = true; try { const c = await q(sb.from('tk_convites').insert({ criado_por: eu.perfil.id }).select().single()); await compartilhar('Convite', 'Você foi convidado para a equipe técnica no BlackBelt The mayors. O convite vale por 7 dias e serve para uma pessoa:', linkConvite(c.codigo)); } catch (x) { aviso(x.message); } e.target.disabled = false; };
  $$('[data-p]').forEach(s => { let antes = s.value; s.onchange = async () => { try { await q(sb.from('tk_perfis').update({ papel: s.value }).eq('id', s.dataset.p)); antes = s.value; aviso('Acesso atualizado'); } catch (x) { s.value = antes; aviso(x.message); } }; });
}

function entrada(modo = par.get('convite') ? 'criar' : 'entrar') {
  const criar = modo === 'criar';
  app.innerHTML = `<div class="entrada">${marca}<p class="fraco">Estude o adversário, marque cada lance e monte o plano de luta.</p><form novalidate>${criar ? campo('Seu nome', 'nome', '', { req: 1, max: 80, attr: 'autocomplete="name"' }) : ''}${campo('E-mail', 'email', '', { tipo: 'email', req: 1, attr: 'autocomplete="username"' })}${campo('Senha', 'senha', '', { tipo: 'password', req: 1, attr: `autocomplete="${criar ? 'new' : 'current'}-password"`, dica: criar ? 'Pelo menos 8 caracteres.' : '' })}<p class="erro" role="alert" hidden></p><button class="bt pri cheio" style="margin-top:20px">${criar ? 'Criar conta' : 'Entrar'}</button></form>${par.get('convite') ? `<button class="bt tx cheio" id="tr" style="margin-top:10px">${criar ? 'Já tenho conta' : 'Criar conta com o convite'}</button>` : '<p class="fraco peq" style="margin-top:18px">O acesso de professor é por convite do administrador. Atletas entram pelo link que receberam.</p>'}</div>`;
  $('#tr')?.addEventListener('click', () => entrada(criar ? 'entrar' : 'criar'));
  ligarForm($('form', app), async d => {
    if (criar) { const { data, error } = await sb.functions.invoke('tk-cadastro', { body: { convite: par.get('convite'), nome: d.nome, email: d.email, senha: d.senha } }); if (error) throw new Error('Sem conexão. Tente de novo.'); if (!data.ok) throw new Error(data.erro); }
    const { error } = await sb.auth.signInWithPassword({ email: d.email.trim(), password: d.senha }); if (error) throw new Error(/invalid/i.test(error.message) ? 'E-mail ou senha incorretos.' : 'Não foi possível entrar. Tente de novo.');
    await abrir();
  });
}
async function abrir() {
  const p = await q(sb.rpc('tk_entrar', { p_convite: par.get('convite') })); if (par.get('convite')) history.replaceState(null, '', location.pathname + location.hash);
  if (!['admin', 'professor'].includes(p.papel)) { app.innerHTML = `<div class="entrada pilha">${marca}<h2>${p.papel === 'bloqueado' ? 'Acesso bloqueado' : 'Aguardando liberação'}</h2><p class="fraco">Fale com o administrador para liberar ${esc(p.email)}.</p><button class="bt" id="o">Entrar com outra conta</button></div>`; $('#o').onclick = async () => { await sb.auth.signOut({ scope: 'local' }); entrada('entrar'); }; return; }
  eu.perfil = p; await rota();
}
window.addEventListener('hashchange', rota);
(async () => {
  try {
    if (par.get('atleta')) return await portal(par.get('atleta'));
    const { data: { session } } = await sb.auth.getSession(); session ? await abrir() : entrada();
  } catch (e) { app.innerHTML = `<div class="entrada"><h1>Não abriu</h1><p style="margin:10px 0 18px">${esc(e.message)}</p><button class="bt pri" onclick="location.reload()">Tentar de novo</button></div>`; }
})();
