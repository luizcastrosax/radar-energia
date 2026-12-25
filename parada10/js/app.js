// Moldura do app: login, navegação e ligação dos botões.
import * as B from './base.js';
import { S, sessao, admin, ganchos, api, atualizar, aviso, folha, fecharFolha, instalado, adiado, campo } from './nucleo.js';
import * as P from './patio.js';
import * as G from './gestao.js';
const raiz = document.getElementById('app');
const TELAS = { patio: P.telaPatio, caixa: G.telaCaixa, mensalistas: G.telaMensalistas, mais: G.telaMais, historico: P.telaHistorico, painel: G.telaPainel, precos: G.telaPrecos, equipe: G.telaEquipe, ajustes: G.telaAjustes, testar: G.telaTestar };
const ICO = { patio: 'M5 3v18M19 3v18M12 5v4M12 13v4', caixa: 'M3 7h18v11H3zM3 11h18M7 15h3', mensalistas: 'M4 5h16v16H4zM4 10h16M8 2v5M16 2v5', mais: 'M4 7h16M4 12h16M4 17h16', painel: 'M4 20h16M7 16V9M12 16V5M17 16v-4', historico: 'M12 7v5l3 2M12 3a9 9 0 1 0 9 9', precos: 'M4 12V4h8l9 9-8 8zM8 8h.01', equipe: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M2 20c0-4 2-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M17 14c3 0 5 2 5 6', ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', testar: 'M9 3h6M10 3v6l-6 11h16L14 9V3' };
const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}"/></svg>`;
function moldura() {
  const t = [['patio', 'Pátio'], ['caixa', 'Caixa'], ['mensalistas', 'Mensalistas'], ['mais', 'Mais']], a = admin(), extra = [['historico', 'Histórico'], ...(a ? [['painel', 'Painel'], ['equipe', 'Equipe']] : []), ...(a && !S.teste ? [['precos', 'Preços'], ['ajustes', 'Ajustes'], ['testar', 'Área de teste']] : [])];
  const b = ([k, n], c = '') => `<button class="${c}" data-a="ir" data-tela="${k}" ${S.tela === k || (k === 'mais' && extra.some(x => x[0] === S.tela)) ? 'aria-current="page"' : ''}>${ico(k)}<span>${n}</span></button>`;
  return `<nav class="nav"><div class="marca-app"><img src="icone.svg" alt="" width="40" height="40"><strong>Parada 10</strong></div>${b(t[0])}${b(t[1])}${b(t[2])}${extra.map(x => b(x, 'so-pc')).join('')}${b(t[3], S.tela !== 'mais' ? 'dentro' : '')}${instalado() ? '' : '<button class="so-pc baixar-pc" data-a="instalar"><span>Baixar aplicativo</span></button>'}</nav>
  <main>${S.dados.usuario.teste ? '<div class="faixa-teste"><span><strong>Acesso de teste.</strong> Nada aqui vale de verdade.</span></div>' : ''}${S.teste ? `<div class="faixa-teste"><span><strong>Modo teste</strong>${S.comoOperador ? ' como funcionário' : ''}. Nada aqui vale de verdade.</span><button data-a="sair-teste">Sair do teste</button></div>` : ''}<div id="tela">${TELAS[S.tela]()}</div></main>`;
}
let pintado = '';
function desenhar(forca) {
  if (!S.dados) return;
  if (forca !== true && !['patio', 'caixa'].includes(S.tela)) return;
  const foco = document.activeElement, busca = foco?.id === 'busca' ? foco.selectionStart : null;
  if (forca !== true && busca == null && foco?.matches?.('main input, main select, main textarea')) return;
  const h = moldura(); if (h === pintado && raiz.childElementCount > 1) return; pintado = h; raiz.innerHTML = h;
  if (busca != null) { const i = document.getElementById('busca'); i?.focus(); i?.setSelectionRange(busca, busca); }
}
ganchos.desenhar = () => desenhar();
ganchos.sair = () => { sessao.define(null); S.dados = null; S.teste = S.comoOperador = false; S.cache = {}; S.tela = 'patio'; fecharFolha(); telaLogin(); };
const baixar = () => instalado() ? '' : '<button class="bt claro largo" type="button" data-a="instalar">Baixar aplicativo</button>';
const conviteNoLink = () => /^#convite=([a-f0-9]+)$/.exec(location.hash)?.[1];
const marca = '<div class="entrada-marca"><img src="icone.svg" alt="" width="88" height="88"><h1>Estacionamento<br>Parada 10</h1></div>';
function telaConvite() {
  pintado = ''; raiz.innerHTML = `<div class="entrada">${marca}<form class="cartao" data-f="cadastrar"><h2>Crie o seu acesso</h2><p>O administrador convidou você para usar o app do estacionamento.</p>${campo('Seu nome', 'nome', '', 'autocomplete="name" maxlength="60" required')}${campo('Usuário', 'login', '', 'autocapitalize="none" autocomplete="username" maxlength="80" required', 'Um nome curto, como jose. Você usa para entrar.')}${campo('PIN de 6 números', 'senha', '', 'type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" required')}${campo('Repita o PIN', 'senha2', '', 'type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" required')}<button class="bt largo">Enviar cadastro</button></form></div>`;
}
function telaEsperando(r) {
  const visita = sessao.tem();
  raiz.innerHTML = `<div class="entrada">${marca}<div class="cartao"><h2>Cadastro enviado</h2><p>${B.esc(r.nome)}, seu usuário é <strong>${B.esc(r.login)}</strong>. Avise o administrador: assim que ele liberar, você entra com o PIN que criou.</p>${instalado() ? '' : '<button class="bt largo" type="button" data-a="instalar">Baixar aplicativo</button>'}${visita ? '' : '<button class="bt claro largo" data-a="ir-login">Já fui liberado, entrar</button>'}</div></div>`;
}
function telaLogin() {
  pintado = ''; const cod = /^#ativar=(.+)$/.exec(location.hash)?.[1];
  raiz.innerHTML = `<div class="entrada">${marca}
  <form class="cartao" data-f="${cod ? 'ativar' : 'entrar'}">${cod ? `<h2>Crie o seu acesso de administrador</h2>${campo('Seu nome', 'nome', '', 'autocomplete="name" maxlength="60" required')}${campo('Usuário', 'login', '', 'autocapitalize="none" autocomplete="username" maxlength="80" required', 'Pode ser o seu e-mail.')}${campo('Senha', 'senha', '', 'type="password" autocomplete="new-password" minlength="8" required', '8 caracteres ou mais.')}<button class="bt largo">Criar acesso e entrar</button>`
    : `${campo('Usuário', 'login', sessao.login(), 'autocapitalize="none" autocomplete="username" required')}${campo('PIN ou senha', 'senha', '', 'type="password" autocomplete="current-password" required')}<button class="bt largo">Entrar</button><p class="nota">Esqueceu? Peça ao administrador para criar um novo PIN.</p>${baixar()}`}</form></div>`;
}
async function ir(tela) {
  if (!TELAS[tela]) tela = 'patio'; S.tela = tela; fecharFolha();
  if (tela === 'mensalistas') S.cache.mens = await api('mensalistas');
  if (tela === 'historico') await P.carregaHistorico(S.cache.hp);
  if (tela === 'equipe') await G.carregaEquipe();
  if (tela === 'painel') { const p = S.cache.per || {}; const [a, b] = p.de ? [p.de, p.ate] : G.periodos().hoje; await G.carregaPainel(a, b); }
  if (S.tela !== tela) return; desenhar(true); scrollTo(0, 0);
}
async function modoTeste(func) { S.teste = true; S.comoOperador = func; S.cache = {}; S.dados = { ...S.dados, patio: [], caixa: null }; S.tela = 'patio'; await atualizar(); desenhar(true); }
let convitePwa; addEventListener('beforeinstallprompt', e => { e.preventDefault(); convitePwa = e; });
addEventListener('appinstalled', () => { convitePwa = null; adiado.adia(); fecharFolha(); aviso('Parada 10 instalado. Procure o ícone no aparelho.'); if (S.dados) desenhar(true); });
ganchos.equipe = async () => { if (S.tela !== 'equipe') return; try { await G.carregaEquipe(); if (S.tela === 'equipe') desenhar(true); } catch { /* tenta na próxima rodada */ } };
function comoInstalar() {
  const ua = navigator.userAgent, ios = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1), android = /android/i.test(ua);
  folha('Baixar aplicativo', ios ? '<ol class="passos"><li>Abra esta página no <strong>Safari</strong>.</li><li>Toque em <strong>Compartilhar</strong>, o quadrado com a seta para cima.</li><li>Toque em <strong>Adicionar à Tela de Início</strong> e depois em <strong>Adicionar</strong>.</li></ol>'
    : android ? '<ol class="passos"><li>Abra esta página no <strong>Chrome</strong>.</li><li>Toque nos <strong>três pontinhos</strong>, no alto da tela.</li><li>Toque em <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.</li></ol>'
    : '<ol class="passos"><li>No Chrome, clique nos <strong>três pontinhos</strong>, no canto de cima.</li><li>Clique em <strong>Transmitir, salvar e compartilhar</strong>.</li><li>Clique em <strong>Instalar página como app</strong> e confirme.</li></ol>');
}

const CLIQUE = {
  fechar: fecharFolha, ir: d => ir(d.tela), nova: d => P.nova(d), ficha: d => P.ficha(d.id), zap: d => P.zap(d.id), 'ver-ticket': d => P.verTicket(d.id), editar: d => P.editar(d.id), corrigir: d => P.corrigir(d.id), saida: d => P.saida(d.id),
  'tirar-servico': async d => { await api('servico', { id: +d.id, remover: +d.s }); await atualizar(); P.ficha(d.id); },
  'mov-caixa': d => G.movCaixa(d.tipo), 'fechar-caixa': G.fecharCaixa,
  mensalista: d => G.formMensalista(d.id), 'ver-mensalista': d => G.verMensalista(d.id), cobrar: d => G.cobrar(d.id), encerrar: d => G.encerrar(d.id),
  'encerrar-ok': async d => { S.cache.mens = await api('mensalista_salvar', { id: d.id, desativar: true }); fecharFolha(); desenhar(true); aviso('Plano encerrado.'); },
  periodo: async d => { await G.carregaPainel(...G.periodos()[d.p]); desenhar(true); },
  'form-servico': d => G.formServico(d.id), 'excluir-servico': async d => { S.dados = await api('ajustes', { servico: { id: d.id, excluir: true } }); fecharFolha(); desenhar(true); aviso('Serviço retirado da lista.'); },
  'form-equipe': G.formEquipe, 'ver-equipe': d => G.verEquipe(d.id),
  ativo: async d => { S.cache.equipe = await api('equipe_salvar', { id: d.id, ativo: d.v }); fecharFolha(); await atualizar(); desenhar(true); aviso(d.v === 'true' ? 'Acesso liberado.' : 'Acesso bloqueado.'); },
  convidar: async d => { const t = G.convite(d.id); if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e.name === 'AbortError') return; } } if (await B.copiar(t)) aviso('Mensagem copiada. Cole no WhatsApp.'); else folha('Copie a mensagem', `<textarea rows="8" readonly>${B.esc(t)}</textarea>`); },
  senha: G.formSenha, sair: async () => { try { await api('sair'); } catch { /* sai mesmo sem internet */ } ganchos.sair(); },
  instalar: async () => { if (!convitePwa) return comoInstalar(); const c = convitePwa; convitePwa = null; await c.prompt(); },
  adiar: () => { adiado.adia(); desenhar(true); }, 'ir-login': () => { history.replaceState(null, '', location.pathname); telaLogin(); },
  convite: async d => { S.cache.convite = await api('convite', { tipo: d.tipo }); desenhar(true); aviso(d.tipo === 'gerar' ? 'Link pronto para enviar.' : 'Link cancelado. Ninguém mais se cadastra por ele.'); },
  'zap-convite': G.zapConvite, 'ver-convite': G.verConvite, 'copiar-convite': async () => { if (await B.copiar(B.linkConvite(S.cache.convite.codigo))) aviso('Link copiado.'); else throw new Error('Não consegui copiar. Selecione o link na tela.'); },
  'teste-convite': async () => { await modoTeste(false); await ir('equipe'); if (!S.cache.convite.codigo) { S.cache.convite = await api('convite', { tipo: 'gerar' }); desenhar(true); } G.verConvite(); },
  'teste-func': () => modoTeste(true), 'teste-adm': () => modoTeste(false),
  'sair-teste': async () => { S.teste = S.comoOperador = false; S.cache = {}; await atualizar(); await ir('testar'); },
  'limpar-teste': async () => { await api('limpar_teste'); aviso('Registros de teste apagados.'); }
};
const ENVIO = {
  entrar: async p => { const r = await api('entrar', p); if (r.erro) throw new Error(r.erro); sessao.lembra(p.login.trim().toLowerCase()); sessao.define(r.token); await comeca(); },
  ativar: async p => { const r = await api('ativar', { ...p, codigo: /^#ativar=(.+)$/.exec(location.hash)[1] }); if (r.erro) throw new Error(r.erro); history.replaceState(null, '', location.pathname); sessao.lembra(p.login.trim().toLowerCase()); sessao.define(r.token); await comeca(); },
  cadastrar: async p => { if (!/^\d{6}$/.test(p.senha)) throw new Error('O PIN precisa ter 6 números.'); if (p.senha !== p.senha2) throw new Error('Os dois PINs estão diferentes.'); const r = await B.rpc('p10_api', { acao: 'cadastrar', p: { codigo: conviteNoLink(), nome: p.nome, login: p.login, senha: p.senha } }); if (r.erro) throw new Error(r.erro); if (!sessao.tem()) sessao.lembra(r.login); telaEsperando(r); },
  entrada: p => P.salvarEntrada(p),
  editar: async (p, d) => { await api('editar', { ...p, id: +d.id }); await atualizar(); P.ficha(d.id); aviso('Dados atualizados.'); },
  servico: async (p, d) => { await api('servico', { id: +d.id, servico: p.servico, preco: B.numero(p.preco) }); await atualizar(); P.ficha(d.id); },
  corrigir: async (p, d) => { await api('corrigir', { id: +d.id, tipo: d.tipo, motivo: p.motivo }); fecharFolha(); await atualizar(); if (S.tela !== 'patio') await ir(S.tela); aviso(d.tipo === 'cancelar' ? 'Entrada cancelada.' : 'Saída desfeita. O veículo voltou ao pátio.'); },
  saida: (p, d) => P.salvarSaida(d.id, p),
  historico: async p => { await P.carregaHistorico(p); desenhar(true); },
  'abrir-caixa': async p => { await api('caixa', { tipo: 'abrir', valor: B.numero(p.valor) }); const v = S.cache.voltar; S.cache.voltar = null; await atualizar(); desenhar(true); aviso('Caixa aberto.'); if (v && document.getElementById('folha').open) await P.saida(v); },
  'mov-caixa': async (p, d) => { await api('caixa', { tipo: d.tipo, valor: B.numero(p.valor), descricao: p.descricao }); fecharFolha(); await atualizar(); aviso('Registrado no caixa.'); },
  'fechar-caixa': async p => { const c = await api('caixa', { tipo: 'fechar', valor: B.numero(p.valor), descricao: p.descricao }); G.resumoCaixa(c); await atualizar(); },
  mensalista: async (p, d) => { S.cache.mens = await api('mensalista_salvar', { ...p, id: d.id, valor: B.numero(p.valor) }); fecharFolha(); desenhar(true); aviso('Mensalista salvo.'); },
  mensalidade: async (p, d) => { if (!S.dados.caixa) throw new Error('Abra o seu caixa antes de receber.'); S.cache.mens = await api('mensalidade', { ...p, id: d.id }); await atualizar(); fecharFolha(); desenhar(true); aviso('Mensalidade recebida.'); },
  periodo: async p => { if (p.de > p.ate) throw new Error('A data inicial vem depois da final.'); await G.carregaPainel(p.de, p.ate); desenhar(true); },
  precos: async p => { const t = {}; for (const [k, v] of Object.entries(p)) if (k.includes('.')) { const [c, n] = k.split('.'); (t[c] ||= { categoria: c })[n] = B.numero(v); } S.dados = await api('ajustes', { tolerancia: p.tolerancia, tarifas: Object.values(t) }); desenhar(true); aviso('Preços salvos.'); },
  'servico-salvar': async (p, d) => { S.dados = await api('ajustes', { servico: { id: d.id, nome: p.nome, preco: B.numero(p.preco) } }); fecharFolha(); desenhar(true); aviso('Serviço salvo.'); },
  equipe: async p => { S.cache.equipe = await api('equipe_salvar', p); desenhar(true); G.verEquipe(S.cache.equipe.find(e => e.nome === p.nome.trim() && e.login === p.login.toLowerCase().replace(/[^a-z0-9._@+-]/g, '')).id); aviso('Acesso criado.'); },
  'equipe-senha': async (p, d) => { S.cache.equipe = await api('equipe_salvar', { id: d.id, senha: p.senha }); fecharFolha(); aviso('Senha trocada. A pessoa precisa entrar de novo.'); },
  config: async p => { S.dados = await api('ajustes', { config: { ...p, desconto_operador: !!p.desconto_operador } }); desenhar(true); aviso('Ajustes salvos.'); },
  senha: async p => { await api('trocar_senha', p); fecharFolha(); aviso('Senha trocada.'); },
  'ticket-teste': async p => { await modoTeste(false); const n = 'TST' + String(Math.floor(Math.random() * 1e4)).padStart(4, '0'); const m = await api('entrada', { placa: n, modelo: 'Carro de exemplo', whatsapp: p.whatsapp, categoria: 'carro', modalidade: 'hora' }); P.guarda(m); await atualizar(); if (m.whatsapp) P.ficha(m.id); else P.verTicket(m.id); }
};
const roda = async (f, bt) => { if (bt?.disabled) return; if (bt) bt.disabled = true; try { await f(); } catch (e) { if (S.dados || !sessao.tem() || conviteNoLink()) aviso(e.message, true); } finally { if (bt?.isConnected) bt.disabled = false; } };
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && CLIQUE[b.dataset.a]) roda(() => CLIQUE[b.dataset.a]({ ...b.dataset }), b); else if (e.target.id === 'folha' && !e.target.querySelector('form')) fecharFolha(); });
document.addEventListener('submit', e => { const f = e.target.closest('[data-f]'); if (!f) return; e.preventDefault(); const p = Object.fromEntries(new FormData(f)); roda(() => ENVIO[f.dataset.f](p, { ...f.dataset }), f.querySelector('button:not([type=button]):not([data-a])')); });
document.addEventListener('input', e => { const i = e.target; if (i.id === 'busca') { S.busca = i.value; document.getElementById('lista').innerHTML = P.lista(); } else if (i.name === 'placa' && i.form?.id === 'f-entrada') P.placaDigitada(i); else if ('placa' in i.dataset) i.value = B.limpaPlaca(i.value); else if (i.form?.id === 'f-entrada') P.resumoPreco(); else if (i.form?.id === 'f-saida') P.conta(); else if (i.name === 'servico') { const v = i.selectedOptions[0].dataset.preco, c = i.form.preco; c.disabled = v !== ''; c.value = ''; } });
async function comeca() { S.tela = 'patio'; await atualizar(); desenhar(true); }
addEventListener('hashchange', () => { if (!S.dados && location.hash.startsWith('#ativar=')) telaLogin(); else if (conviteNoLink()) location.reload(); });
let puxando = false;
async function puxa() { if (puxando || document.hidden || !S.dados) return; puxando = true; try { await atualizar(); } catch { /* tenta na próxima rodada */ } finally { puxando = false; } }
setInterval(puxa, 10000); document.addEventListener('visibilitychange', puxa);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
if (conviteNoLink()) telaConvite();
else if (location.hash.startsWith('#ativar=') || !sessao.tem()) telaLogin();
else comeca().catch(e => { if (sessao.tem()) { raiz.innerHTML = `<div class="entrada"><div class="cartao"><h2>${B.esc(e.message)}</h2><button class="bt largo" onclick="location.reload()">Tentar de novo</button></div></div>`; } });
