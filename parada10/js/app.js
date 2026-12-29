// Moldura do app: login, barra de cima, navegação e ligação dos botões.
import { EMAIL_PRONTO } from '../config.js';
import * as B from './base.js';
import * as Ap from './aparelho.js';
import { S, sessao, admin, ganchos, api, atualizar, aviso, folha, fecharFolha, instalado, adiado, campo, ops, pode, local } from './nucleo.js';
import { ligarSugestoes } from './modelos.js';
import { vigiar, marcarAcesso, soneca } from './turno.js';
import * as P from './operacao.js';
import * as G from './gestao.js';
const raiz = document.getElementById('app');
const TELAS = { inicio: ['', P.telaInicio], entrada: ['Entrada', () => P.telaEntrada()], saida: ['Saída', P.telaSaida], patio: ['Pátio', P.telaPatio], caixa: ['Caixa', G.telaCaixa], venda: ['Vendas', P.telaVenda], admin: ['Administração', G.telaAdmin], relatorios: ['Relatório', G.telaRelatorios], resultado: ['Relatório', () => G.telaResultado(P.linhaMov)], historico: ['Histórico', P.telaHistorico], movs: ['Histórico', P.telaMovs], placa: ['Histórico por placa', P.telaPlaca], precos: ['Forma de cobrança e preços', G.telaPrecos], config: ['Configurações', G.telaConfig], servicos: ['Serviços e preços', G.telaServicos], produtos: ['Produtos', G.telaProdutos], convenios: ['Convênios', G.telaConvenios], clientes: ['Clientes', G.telaClientes], avisos: ['Avisos de vencimento', G.telaAvisos], mensalistas: ['Mensalistas', G.telaMensalistas], mensalista: ['Mensalista', G.telaMensalista], despesas: ['Despesas', G.telaDespesas], equipe: ['Funcionários', G.telaEquipe], impressora: ['Configurar impressora', G.telaImpressora], testar: ['Área de teste', G.telaTestar] };
const IMPR = 'M7 9V4h10v5M6 17H4v-7h16v7h-2M7 14h10v6H7z';
function moldura() {
  const [t, f] = TELAS[S.tela], ini = S.tela === 'inicio', a = admin(), at = k => S.tela === k ? 'aria-current="page"' : '';
  const nav = [['inicio', 'Início'], ['entrada', 'Entrada'], ['saida', 'Saída'], ['patio', 'Pátio'], ['caixa', 'Caixa'], ['venda', 'Venda'], ...(a ? [['clientes', 'Clientes']] : []), ['mensalistas', 'Mensalistas'], ...(pode('func_relatorios') ? [['relatorios', 'Relatórios']] : []), ['admin', 'Administração'], ...(a && !S.teste ? [['config', 'Configurações'], ['testar', 'Área de teste']] : [])];
  return `<nav class="nav"><div class="marca-app"><img src="icone.svg" alt="" width="40" height="40"><strong>Parada 10</strong></div>${nav.map(([k, n]) => `<button data-a="ir" data-tela="${k}" ${at(k)}>${n}</button>`).join('')}${instalado() ? '' : '<button class="baixar-pc" data-a="instalar">Baixar aplicativo</button>'}</nav>
  <div class="corpo"><header class="barra">${ini ? '' : `<button data-a="voltar" aria-label="Voltar">${B.svg('M20 12H5M11 5l-7 7 7 7')}</button>`}<h1>${B.esc(S.tela === 'mensalista' ? (S.edM ? 'Atualizar mensalista' : 'Cadastrar mensalista') : t || S.dados.config.nome)}</h1>${ini ? `<button data-a="ir" data-tela="impressora" aria-label="Impressora">${B.svg(IMPR)}</button>` : ''}<button data-a="menu" aria-label="Menu">${B.svg('M12 5h.01M12 12h.01M12 19h.01', 'pontos')}</button></header>
  <main>${S.dados.usuario.teste ? '<div class="faixa-teste"><span><strong>Acesso de teste.</strong> Nada aqui vale de verdade.</span></div>' : ''}${S.teste ? `<div class="faixa-teste"><span><strong>Modo teste</strong>${S.comoOperador ? ' como funcionário' : ''}. Nada aqui vale de verdade.</span><button data-a="sair-teste">Sair do teste</button></div>` : ''}${ini && !instalado() && !adiado.sim() ? '<div class="recado baixar"><p><strong>Baixe o Parada 10 neste aparelho.</strong> Abre como aplicativo, com ícone próprio.</p><button class="bt mini" data-a="instalar">Baixar aplicativo</button><button class="bt mini fantasma" data-a="adiar">Agora não</button></div>' : ''}<div id="tela" class="t-${S.tela}">${f()}</div></main></div>`;
}
let pintado = '';
function desenhar(forca) {
  if (!S.dados) return; if (forca !== true && !['inicio', 'patio', 'caixa'].includes(S.tela)) return;
  const foco = document.activeElement, busca = foco?.id === 'busca' ? foco.selectionStart : null;
  if (forca !== true && busca == null && foco?.matches?.('main input, main select, main textarea')) return;
  const h = moldura(); if (h === pintado && raiz.childElementCount > 1) return; pintado = h; raiz.innerHTML = h;
  if (busca != null) { const i = document.getElementById('busca'); i?.focus(); i?.setSelectionRange(busca, busca); }
  if (S.tela === 'entrada') { P.resumoPreco(); } if (S.tela === 'venda') P.contaVenda(); if (S.tela === 'precos') G.previa().catch(() => {});
}
ganchos.desenhar = () => desenhar();
ganchos.sair = () => { Ap.fecharCamera(); sessao.define(null); S.dados = null; S.teste = S.comoOperador = false; S.cache = {}; S.tela = 'inicio'; fecharFolha(); telaLogin(); };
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
// Link de uso único: #ativar=codigo cria o acesso; #ativar=codigo&u=login&n=nome só troca a senha de quem já existe.
const linkAtivar = () => { const m = /^#ativar=([^&]+)(?:&(.*))?$/.exec(location.hash); if (!m) return null; const q = new URLSearchParams(m[2] || ''); return { codigo: m[1], login: q.get('u') || '', nome: q.get('n') || '' }; };
const verSenha = '<label class="ver-senha"><input type="checkbox" data-ver-senha><span>Mostrar senha</span></label>';
function telaLogin() {
  pintado = ''; const lk = linkAtivar(), cod = lk?.codigo;
  raiz.innerHTML = `<div class="entrada">${marca}
  <form class="cartao" data-f="${cod ? 'ativar' : 'entrar'}">${cod ? `${lk.login ? `<h2>Crie uma nova senha</h2><p>Para o usuário <strong>${B.esc(lk.login)}</strong>.</p><input type="hidden" name="nome" value="${B.esc(lk.nome || lk.login)}"><input class="so-leitor" name="login" value="${B.esc(lk.login)}" autocomplete="username" readonly tabindex="-1">` : `<h2>Crie o seu acesso de administrador</h2>${campo('Seu nome', 'nome', '', 'autocomplete="name" maxlength="60" required')}${campo('Usuário', 'login', '', 'autocapitalize="none" autocomplete="username" maxlength="80" required', 'Pode ser o seu e-mail.')}`}${campo('Senha', 'senha', '', 'type="password" autocomplete="new-password" minlength="8" required', '8 caracteres ou mais.')}${verSenha}<button class="bt largo">${lk.login ? 'Salvar senha e entrar' : 'Criar acesso e entrar'}</button>`
    : `${campo('Usuário', 'login', sessao.login(), 'autocapitalize="none" autocomplete="username" required')}${campo('PIN ou senha', 'senha', '', 'type="password" autocomplete="current-password" required')}${verSenha}<button class="bt largo">Entrar</button>${EMAIL_PRONTO ? '<button class="bt claro largo" type="button" data-a="esqueci">Esqueci minha senha</button>' : '<p class="nota">Esqueceu? Peça ao administrador para criar um novo PIN.</p>'}${baixar()}`}</form></div>`;
}

function telaEsqueci() {
  pintado = ''; raiz.innerHTML = `<div class="entrada">${marca}<form class="cartao" data-f="esqueci"><h2>Criar nova senha</h2><p>Vou mandar um link para o e-mail do administrador. Ele abre a tela para criar a senha nova.</p>${campo('E-mail', 'email', sessao.login().includes('@') ? sessao.login() : '', 'type="email" inputmode="email" autocapitalize="none" autocomplete="email" required')}<button class="bt largo">Enviar para o meu e-mail</button><button class="bt claro largo" type="button" data-a="ir-login">Voltar</button><p class="nota">Funcionário: peça ao administrador para criar um novo PIN.</p></form></div>`;
}
// Volta do e-mail: #access_token=... A prova fica só na memória e sai do endereço na hora.
let prova = null;
const voltouDoEmail = () => { const q = new URLSearchParams(location.hash.slice(1)); if (q.get('access_token')) { prova = q.get('access_token'); history.replaceState(null, '', location.pathname); return 'ok'; } if (q.get('error_code') || q.get('error')) { history.replaceState(null, '', location.pathname); return 'vencido'; } return ''; };
function telaNovaSenha() {
  pintado = ''; raiz.innerHTML = `<div class="entrada">${marca}<form class="cartao" data-f="nova-senha"><h2>Crie a sua nova senha</h2>${campo('Nova senha', 'senha', '', 'type="password" autocomplete="new-password" minlength="8" required', '8 caracteres ou mais. Maiúsculas e minúsculas fazem diferença.')}${verSenha}<button class="bt largo">Salvar e entrar</button></form></div>`;
}

async function ir(tela, troca) {
  if (!TELAS[tela]) tela = 'inicio'; Ap.fecharCamera(); fecharFolha();
  if (tela !== 'entrada' && tela !== 'venda') S.ent = { serv: {}, prod: {}, avarias: { itens: [], texto: '' }, fotos: [] };
  if (tela === 'avisos') S.cache.avisos = await api('avisos'); if (tela === 'clientes') S.cache.cli = await api('clientes'); if (tela === 'mensalistas') S.cache.mens = await api('mensalistas'); if (tela === 'despesas') S.cache.desp = await api('despesas'); if (tela === 'convenios') S.cache.conv = await api('convenio');
  if (tela === 'historico' || tela === 'relatorios') S.cache.caixas = await api('caixas'); if (tela === 'equipe' || (tela === 'relatorios' && S.dados.usuario.papel === 'admin')) await G.carregaEquipe();
  if (tela === 'precos') S.cache.md = S.cache.fx = S.cache.n = undefined;
  const antes = S.tela; S.tela = tela; if (troca || antes === tela) history.replaceState({ tela }, ''); else history.pushState({ tela }, '');
  desenhar(true); scrollTo(0, 0); if (tela === 'saida') P.ligarSaida(); if (tela === 'entrada' && !troca && matchMedia('(hover:hover)').matches) document.querySelector('#f-entrada [name=placa]')?.focus();
}
S.ir = (t, troca) => ir(t, troca).catch(e => aviso(e.message, true));
addEventListener('popstate', e => { if (!S.dados) return; const d = document.getElementById('folha'); if (d.open) { fecharFolha(); Ap.fecharCamera(); history.pushState({ tela: S.tela }, ''); return; } const t = e.state?.tela || 'inicio'; S.tela = t === 'mensalista' ? t : S.tela; ir(t, true).catch(x => aviso(x.message, true)); });
async function modoTeste(func) { S.teste = true; S.comoOperador = func; S.cache = {}; S.dados = { ...S.dados, patio: [], caixa: null }; await atualizar(); await ir('inicio'); }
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
  fechar: fecharFolha, voltar: () => history.length > 1 && history.state?.tela && S.tela !== 'inicio' ? history.back() : ir('inicio'), ir: d => ir(d.tela), menu: G.menu, atualizar: async () => { await atualizar(); fecharFolha(); aviso('Dados atualizados.'); }, olho: () => { local.set('p10_olho', local.get('p10_olho') === 'fechado' ? null : 'fechado'); desenhar(true); },
  'saidas-caixa': async () => { if (!S.dados.caixa) throw new Error('O caixa está fechado.'); S.cache.hist = await api('historico', { caixa: S.dados.caixa.id }); await ir('movs'); }, 'abrir-hist': async d => { S.cache.hist = await api('historico', { caixa: d.id }); await ir('movs'); },
  'sel-servicos': d => P.escolherServicos(d.id), 'sel-produtos': d => P.escolherProdutos(d.id), avarias: P.avarias, 'ler-placa': P.lerPlaca, 'capturar-placa': P.capturarPlaca, 'ler-cartao': P.lerCartao, 'entrar-vaga': d => { S.vaga = d.vaga; return ir('entrada').then(() => { S.vaga = ''; }); },
  menos: (d, b) => { const i = b.parentElement.querySelector('input'); i.value = Math.max(0, (parseInt(i.value, 10) || 0) - 1); }, 'mais-um': (d, b) => { const i = b.parentElement.querySelector('input'); i.value = (parseInt(i.value, 10) || 0) + 1; },
  saida: d => P.saida(d.id), partilhar: d => P.partilhar(d.id), cancelar: d => P.cancelar(d.id), editar: d => P.editar(d.id), fotos: d => P.fotos(d.id), zap: d => P.zap(d.id), imprimir: d => P.imprimirMov(d.id), 'ver-ticket': d => P.verTicket(d.id), 'ver-mov': d => P.verMov(d.id), 'mudar-forma': d => P.mudarForma(d.id), corrigir: d => P.corrigir(d.id, d.tipo), mapa: () => { S.mapa = !S.mapa; desenhar(true); },
  tirar: async d => { P.guarda(await api('extra', { id: +d.id, ...(d.serv ? { tirar_servico: +d.serv } : { tirar_produto: +d.prod }) })); await atualizar(); await P.saida(d.id); },
  soneca, 'abrir-caixa': G.abrirCaixa, 'fechar-caixa': G.fecharCaixa, 'mov-caixa': d => G.movCaixa(d.tipo), movimentos: G.movimentos, devedores: G.devedores, 'imprimir-caixa': async () => Ap.imprimir(await G.docCaixa()), mes: async () => { const h = S.dados.hoje; await G.gerar({ de: h.slice(0, 8) + '01', ate: h }); await ir('resultado'); },
  'cancelar-despesa': async d => { S.cache.desp = await api('despesas', { cancelar: +d.id }); await atualizar(); desenhar(true); aviso('Despesa cancelada. O dinheiro voltou ao caixa.'); },
  mensalista: d => { S.edM = d.id || null; return ir('mensalista'); }, 'ver-mensalista': d => G.verMensalista(d.id), cobrar: d => G.cobrar(d.id), encerrar: d => G.encerrar(d.id), 'encerrar-ok': async d => { S.cache.mens = await api('mensalista_salvar', { id: d.id, desativar: true }); fecharFolha(); desenhar(true); aviso('Mensalista encerrado.'); }, 'limpar-busca': () => { S.buscaM = ''; desenhar(true); },
  servico: d => G.formServico(d.id), produto: d => G.formProduto(d.id), convenio: d => G.formConvenio(d.id), 'servico-excluir': d => G.confirmaExcluir('servico', d.id, S.dados.servicos.find(x => x.id === +d.id).nome), 'produto-excluir': d => G.confirmaExcluir('produto', d.id, S.dados.produtos.find(x => x.id === +d.id).nome), 'convenio-excluir': d => G.confirmaExcluir('convenio', d.id, S.cache.conv.find(x => x.id === +d.id).nome),
  'excluir-ok': async d => { if (d.t === 'servico') S.dados = await api('ajustes', { servico: { id: d.id, excluir: true } }); if (d.t === 'produto') S.dados = await api('produto', { id: d.id, excluir: true }); if (d.t === 'convenio') S.cache.conv = await api('convenio', { tipo: 'excluir', id: d.id }); fecharFolha(); desenhar(true); aviso('Tirado da lista.'); },
  faixa: d => { const p = G.lerPrecos(Object.fromEntries(new FormData(document.getElementById('f-precos')))), l = p.regra.faixas; S.cache.fx = +d.n > 0 ? [...l, { ate: (l.at(-1)?.ate || 0) + 60 }] : l.slice(0, -1); desenhar(true); },
  'rel-imprimir': async () => Ap.imprimir(await G.docRel()), 'rel-planilha': G.planilha, 'rel-zap': G.zapRel, 'cancelar-venda': async d => { await api('venda', { cancelar: +d.id }); await atualizar(); await G.gerar(S.cache.rel.p); desenhar(true); aviso('Venda cancelada. O estoque voltou.'); },
  'tirar-logo': async () => { S.dados = await api('ajustes', { logo: '' }); desenhar(true); }, cartoes: G.formCartoes,
  parear: async () => { const n = await Ap.parear(); desenhar(true); aviso(`Conectada a ${n}.`); }, desconectar: () => { Ap.desconectar(); desenhar(true); }, 'testar-imp': async () => { aviso('Testando impressora…'); await Ap.imprimir(await Ap.docLinhas('TESTE DE IMPRESSÃO', ['Acentos: ação, pátio, saída', ['Placa', 'ABC-1D23'], ['Total', 'R$ 4,00'], 'Se você leu isto, está tudo certo.'])); },
  'form-equipe': G.formEquipe, 'ver-equipe': d => G.verEquipe(d.id),
  ativo: async d => { S.cache.equipe = await api('equipe_salvar', { id: d.id, ativo: d.v }); fecharFolha(); await atualizar(); desenhar(true); aviso(d.v === 'true' ? 'Acesso liberado.' : 'Acesso bloqueado.'); },
  convidar: async d => { const t = G.convite(d.id); if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e.name === 'AbortError') return; } } if (await B.copiar(t)) aviso('Mensagem copiada. Cole no WhatsApp.'); else folha('Copie a mensagem', `<textarea rows="8" readonly>${B.esc(t)}</textarea>`); },
  cliente: d => G.formCliente(d.placa), 'ver-cliente': d => G.verCliente(d.placa), 'zap-cliente': d => G.zapCliente(d.placa), 'planilha-cli': G.planilhaCli, 'hist-cliente': async d => { fecharFolha(); await ENVIO.placa({ placa: d.placa }); await ir('placa'); },
  'ir-pix': async () => { await ir('config'); const f = document.querySelector('[data-k="pix"]'); f?.scrollIntoView({ block: 'center' }); f?.querySelector('input')?.focus(); },
  avisar: async d => { await G.avisar(d.de, d.id); if (S.tela === 'avisos') desenhar(true); }, 'ver-avisos': G.verAvisos, 'copiar-msg': d => P.copiarMsg(d.id), 'ver-mensagem': G.verMensagem, esqueci: telaEsqueci, senha: G.formSenha, sair: async () => { try { await api('sair'); } catch { /* sai mesmo sem internet */ } ganchos.sair(); },
  instalar: async () => { if (!convitePwa) return comoInstalar(); const c = convitePwa; convitePwa = null; await c.prompt(); },
  adiar: () => { adiado.adia(); desenhar(true); }, 'ir-login': () => { history.replaceState(null, '', location.pathname); telaLogin(); },
  convite: async d => { S.cache.convite = await api('convite', { tipo: d.tipo }); desenhar(true); aviso(d.tipo === 'gerar' ? 'Link pronto para enviar.' : 'Link cancelado. Ninguém mais se cadastra por ele.'); },
  'zap-convite': G.zapConvite, 'ver-convite': G.verConvite, 'copiar-convite': async () => { if (await B.copiar(B.linkConvite(S.cache.convite.codigo))) aviso('Link copiado.'); else throw new Error('Não consegui copiar. Selecione o link na tela.'); },
  'teste-convite': async () => { await modoTeste(false); await ir('equipe'); if (!S.cache.convite.codigo) { S.cache.convite = await api('convite', { tipo: 'gerar' }); desenhar(true); } G.verConvite(); },
  'teste-func': () => modoTeste(true), 'teste-adm': () => modoTeste(false), 'sair-teste': async () => { S.teste = S.comoOperador = false; S.cache = {}; await atualizar(); await ir('testar'); }, 'limpar-teste': async () => { await api('limpar_teste'); aviso('Registros de teste apagados.'); }
};
// O preenchimento automático pode insistir numa senha antiga: depois de um erro o campo volta vazio e visível.
const limpaSenha = () => { const f = document.querySelector('[data-f=entrar]'); if (!f) return; f.senha.value = ''; f.senha.type = 'text'; f.querySelector('[data-ver-senha]').checked = true; f.senha.focus(); };
const ENVIO = {
  esqueci: async p => { const email = p.email.trim().toLowerCase(); await B.pedirEmail(email); raiz.innerHTML = `<div class="entrada">${marca}<div class="cartao"><h2>Confira o seu e-mail</h2><p>Se <strong>${B.esc(email)}</strong> for o e-mail do administrador, o link chega em instantes. Abra o mais recente e toque nele.</p><p class="nota">Não achou? Olhe também o spam. O link vale uma vez só.</p><button class="bt claro largo" type="button" data-a="ir-login">Voltar</button></div></div>`; },
  'nova-senha': async p => { const r = await B.rpc('p10_api', { acao: 'recuperar', p: { senha: p.senha } }, prova); if (r.erro) throw new Error(r.erro); prova = null; sessao.lembra(r.login); sessao.define(r.token); await comeca(); aviso('Senha nova salva.'); },
  entrar: async p => { const r = await api('entrar', p); if (r.erro) { limpaSenha(); throw new Error(r.erro === 'Usuário ou senha incorretos.' ? 'Senha não confere. Para criar outra, toque em Esqueci minha senha.' : r.erro); } sessao.lembra(p.login.trim().toLowerCase()); sessao.define(r.token); await comeca(); },
  ativar: async p => { const r = await api('ativar', { ...p, codigo: linkAtivar().codigo }); if (r.erro) throw new Error(r.erro); history.replaceState(null, '', location.pathname); sessao.lembra(p.login.trim().toLowerCase()); sessao.define(r.token); await comeca(); },
  cadastrar: async p => { if (!/^\d{6}$/.test(p.senha)) throw new Error('O PIN precisa ter 6 números.'); if (p.senha !== p.senha2) throw new Error('Os dois PINs estão diferentes.'); const r = await B.rpc('p10_api', { acao: 'cadastrar', p: { codigo: conviteNoLink(), nome: p.nome, login: p.login, senha: p.senha } }); if (r.erro) throw new Error(r.erro); if (!sessao.tem()) sessao.lembra(r.login); telaEsperando(r); },
  entrada: p => P.salvarEntrada(p), 'sel-serv': (p, d) => P.selServ(p, d.alvo), 'sel-prod': (p, d) => P.selProd(p, d.alvo), avarias: p => P.salvarAvarias(p), saida: (p, d) => P.salvarSaida(d.id, p), venda: p => P.salvarVenda(p),
  achar: p => { const m = P.porTexto(p.q); if (!m) throw new Error('Este veículo não está no pátio.'); return P.saida(m.id); },
  contato: (p, d) => P.salvarContato(d.id, p),
  editar: async (p, d) => { P.guarda(await api('editar', { ...p, id: +d.id })); await atualizar(); await P.saida(d.id); aviso('Dados atualizados.'); },
  cancelar: async (p, d) => { if (Number(B.numero(p.recebido)) > 0 && P.precisaCaixa()) return P.pedirCaixa(null); P.guarda(await api('corrigir', { id: +d.id, tipo: 'cancelar', recebido: B.numero(p.recebido), forma: p.forma })); fecharFolha(); await atualizar(); desenhar(true); aviso('Entrada cancelada.'); if (p.imprimir) await P.imprimirMov(d.id); },
  corrigir: async (p, d) => { P.guarda(await api('corrigir', { id: +d.id, tipo: d.tipo, motivo: p.motivo })); fecharFolha(); await atualizar(); desenhar(true); aviso(d.tipo === 'reabrir' ? 'Saída desfeita. O veículo voltou ao pátio.' : 'Excluído do caixa.'); },
  'mudar-forma': async (p, d) => { P.guarda(await api('corrigir', { id: +d.id, tipo: 'forma', forma: p.forma })); await atualizar(); desenhar(true); P.verMov(d.id); aviso('Pagamento corrigido.'); },
  cliente: async p => { S.cache.cli = await api('clientes', { ...p, tipo: 'salvar' }); fecharFolha(); desenhar(true); aviso('Cliente salvo.'); },
  placa: async p => { const l = await api('historico', { placa: p.placa, ano: S.dados.hoje.slice(0, 4) }); S.cache.placa = { p: p.placa, l }; S.cache.hist = l; desenhar(true); },
  'abrir-caixa': async p => { const n = B.numero(p.valor); if (n == null || !(Number(n) >= 0)) throw new Error('Digite quanto há na gaveta. Se não houver nada, digite 0.'); let ja = false; try { await api('caixa', { tipo: 'abrir', valor: n }); } catch (e) { if (!/já está aberto/.test(e.message)) throw e; ja = true; } const v = S.cache.voltar; S.cache.voltar = null; await atualizar(); if (v) await P.saida(v); else fecharFolha(); desenhar(['inicio', 'caixa', 'patio'].includes(S.tela)); aviso(ja ? 'O caixa já tinha sido aberto por outra pessoa.' : 'Caixa aberto.'); },
  'mov-caixa': async (p, d) => { await api('caixa', { tipo: d.tipo, valor: B.numero(p.valor), descricao: p.descricao }); fecharFolha(); await atualizar(); aviso('Registrado no caixa.'); },
  'fechar-caixa': async p => { const c = await api('caixa', { tipo: 'fechar', valor: B.numero(p.valor), descricao: p.descricao }); G.resumoCaixa(c); await atualizar(); },
  receber: async (p, d) => { if (P.precisaCaixa()) return P.pedirCaixa(null); await api('receber', { id: +d.id, forma: p.forma }); await atualizar(); await G.devedores(); aviso('Pagamento recebido.'); },
  despesa: async p => { if (P.precisaCaixa()) return P.pedirCaixa(null); await api('caixa', { tipo: 'despesa', valor: B.numero(p.valor), descricao: p.descricao }); await atualizar(); S.cache.desp = await api('despesas'); desenhar(true); aviso('Despesa cadastrada.'); if (p.imprimir) await Ap.imprimir(await Ap.docLinhas('DESPESA', [p.descricao, ['Valor', B.reais(B.numero(p.valor))], ['Data', B.diaHora(Date.now())], ['Por', S.dados.usuario.nome]])); },
  mensalista: async (p, d) => { S.cache.mens = await api('mensalista_salvar', { ...p, id: d.id, valor: B.numero(p.valor) }); await atualizar(); await ir('mensalistas', true); aviso('Mensalista salvo.'); },
  mensalidade: async (p, d) => { if (P.precisaCaixa()) return P.pedirCaixa(null); S.cache.mens = await api('mensalidade', { forma: p.forma, id: d.id, vence: d.vence }); await atualizar(); desenhar(true); G.verMensalista(d.id); aviso('Mensalidade recebida.'); },
  precos: async p => { S.dados = await api('ajustes', G.lerPrecos(p)); S.cache.md = S.cache.fx = S.cache.n = undefined; desenhar(true); aviso('Preços salvos.'); },
  servico: async (p, d) => { S.dados = await api('ajustes', { servico: { ...p, id: d.id, p_carro: B.numero(p.p_carro), p_moto: B.numero(p.p_moto), p_grande: B.numero(p.p_grande) } }); fecharFolha(); desenhar(true); aviso('Serviço salvo.'); },
  produto: async (p, d) => { S.dados = await api('produto', { ...p, id: d.id, valor: B.numero(p.valor), custo: B.numero(p.custo) }); fecharFolha(); desenhar(true); aviso('Produto salvo.'); },
  convenio: async (p, d) => { S.cache.conv = await api('convenio', { ...p, tipo: 'salvar', id: d.id, valor_fixo: B.numero(p.valor_fixo), pct: B.numero(p.pct), cobrar_cliente: !!p.cobrar_cliente }); fecharFolha(); await atualizar(); desenhar(true); aviso('Convênio salvo.'); },
  'convenio-receber': async (p, d) => { if (P.precisaCaixa()) return P.pedirCaixa(null); S.cache.conv = await api('convenio', { tipo: 'receber', id: d.id, forma: p.forma }); fecharFolha(); await atualizar(); desenhar(true); aviso('Recebido do convênio.'); },
  relatorio: async p => { if (p.tipo === 'mes') { [p.de, p.ate] = G.datasMes(p.mes); p.tipo = 'periodo'; } if (p.tipo === 'periodo' && p.de > p.ate) throw new Error('A data inicial vem depois da final.'); if (p.tipo !== 'periodo' && !p.caixa) throw new Error('Ainda não há caixa para mostrar.'); await G.gerar({ ...(p.tipo === 'periodo' ? { de: p.de, ate: p.ate, mes: p.mes || '' } : { caixa: p.caixa }), usuario: p.usuario, convenio: p.convenio, simples: !!p.simples }); if (p.planilha) G.planilha(); await ir('resultado'); },
  'cfg-texto': async (p, d) => { S.dados = await api('ajustes', d.tipo === 'config' ? { config: { [d.k]: p.v } } : d.tipo === 'numero' ? { numero: p.v } : { ops: { [d.k]: d.tipo === 'opsn' ? Number(p.v) || 0 : p.v } }); aviso('Atualizado.'); },
  cartoes: p => G.cartoes(Math.min(200, Math.max(1, +p.n || 1))),
  equipe: async p => { S.cache.equipe = await api('equipe_salvar', p); desenhar(true); G.verEquipe(S.cache.equipe.find(e => e.login === p.login.toLowerCase().replace(/[^a-z0-9._@+-]/g, '')).id); aviso('Acesso criado.'); },
  'equipe-senha': async (p, d) => { S.cache.equipe = await api('equipe_salvar', { id: d.id, senha: p.senha }); fecharFolha(); aviso('Senha trocada. A pessoa precisa entrar de novo.'); }, senha: async p => { await api('trocar_senha', p); fecharFolha(); aviso('Senha trocada.'); },
  'ticket-teste': async p => { await modoTeste(false); const m = await api('entrada', { placa: 'TST' + String(Math.floor(Math.random() * 1e4)).padStart(4, '0'), modelo: 'Carro de exemplo', whatsapp: p.whatsapp, categoria: 'carro' }); P.guarda(m); await atualizar(); if (m.whatsapp) P.partilhar(m.id); else P.verTicket(m.id); }
};
const roda = async (f, bt) => { if (bt?.disabled) return; if (bt) bt.disabled = true; try { await f(); } catch (e) { if (S.dados || !sessao.tem() || conviteNoLink()) aviso(e.message, true); } finally { if (bt?.isConnected) bt.disabled = false; } };
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && CLIQUE[b.dataset.a]) roda(() => CLIQUE[b.dataset.a]({ ...b.dataset }, b), b); else if (e.target.id === 'folha' && !e.target.querySelector('form')) fecharFolha(); });
document.addEventListener('change', e => { if (e.target.matches('[data-ver-senha]')) e.target.form.senha.type = e.target.checked ? 'text' : 'password'; });
document.addEventListener('submit', e => { const f = e.target.closest('[data-f]'); if (!f) return; e.preventDefault(); const p = Object.fromEntries(new FormData(f)); roda(() => ENVIO[f.dataset.f](p, { ...f.dataset }), f.querySelector('button:not([type=button]):not([data-a])')); });
ligarSugestoes(() => [...(S.dados?.patio || []), ...(S.cache.hist || [])].map(m => m.modelo));
document.addEventListener('modelo', e => { const f = e.target.form; if (!f?.categoria) return; if (e.detail.moto) f.categoria.value = 'moto'; else if (e.detail.moto === false && f.categoria.value === 'moto') f.categoria.value = 'carro'; if (f.id === 'f-entrada') P.resumoPreco(); });
let espera;
document.addEventListener('input', e => { const i = e.target, f = i.form;
  if (i.id === 'busca') { S.busca = i.value; document.getElementById('lista').innerHTML = P.lista(); } else if (i.id === 'busca-cli') { S.buscaC = i.value; document.getElementById('lista-cli').innerHTML = G.listaCli(); } else if (i.id === 'busca-mens') { S.buscaM = i.value; document.getElementById('lista-mens').innerHTML = G.listaMens(); }
  else if (i.name === 'placa' && f?.id === 'f-entrada') P.placaDigitada(i); else if ('placa' in i.dataset) i.value = B.limpaPlaca(i.value); else if (f?.id === 'f-entrada') P.resumoPreco(); else if (f?.id === 'f-saida') P.conta(); else if (f?.id === 'f-venda') P.contaVenda();
  else if (f?.id === 'f-precos' && i.name !== 'modelo') { clearTimeout(espera); espera = setTimeout(() => G.previa().catch(() => {}), 350); } });
document.addEventListener('change', e => { const i = e.target;
  if (i.type === 'file' && i.dataset.foto) return roda(async () => { if (i.dataset.foto !== 'logo') return P.juntarFoto(i); const a = i.files[0]; if (!a) return; S.dados = await api('ajustes', { logo: await Ap.reduzir(a, 360, 39000) }); S.logo = null; desenhar(true); aviso('Logotipo definido.'); });
  if ('op' in i.dataset) return roda(async () => { const on = i.checked; try { S.dados = await api('ajustes', { ops: { [i.name]: on } }); if (['cartao_qr'].includes(i.name)) desenhar(true); } catch (x) { i.checked = !on; throw x; } });
  if (i.name === 'pix_tipo') return roda(async () => { S.dados = await api('ajustes', { ops: { pix_tipo: i.value } }); aviso('Atualizado.'); });
  if (i.name === 'modelo' && i.form?.id === 'f-precos') { const v = Object.fromEntries(new FormData(i.form)), t = !!v.tol_cada; S.cache.md = i.value; desenhar(true); const f = document.getElementById('f-precos'); for (const [k, x] of Object.entries(v)) if (k !== 'modelo' && f[k] && f[k].type !== 'checkbox') f[k].value = x; if (f.tol_cada) f.tol_cada.checked = t; G.previa().catch(() => {}); }
  if (i.name === 'n' && i.form?.id === 'f-precos') { const n = Math.min(23, Math.max(1, +i.value || 1)); i.form.querySelectorAll('[name$=".hora1"]').forEach(x => { x.closest('.campo').querySelector('span').textContent = `Até ${n} hora${n > 1 ? 's' : ''}`; }); }
  if (i.name === 'atalho') { S.relP = i.value; desenhar(true); } if (S.tela === 'relatorios' && (i.name === 'de' || i.name === 'ate')) S[i.name === 'de' ? 'relDe' : 'relAte'] = i.value;
  if (i.name === 'filtro-cli') { S.filtroC = i.value; document.getElementById('lista-cli').innerHTML = G.listaCli(); } if (i.name === 'ordem') { S.ordem = i.value; document.getElementById('lista').innerHTML = P.lista(); } if (i.name === 'por') { S.buscaPor = i.value; S.busca = ''; desenhar(true); document.getElementById('busca')?.focus(); } if (i.name === 'tipo' && S.tela === 'relatorios') { S.rel = i.value; desenhar(true); }
  if (i.name === 'imp_modo') { if (i.value === 'ble') { local.set('p10_imp', 'ble'); if (!local.get('p10_impnome')) local.set('p10_impnome', 'Impressora'); } else local.set('p10_imp', i.value); desenhar(true); } if (i.name === 'imp_larg') { local.set('p10_larg', i.value); aviso('Largura salva.'); } });
document.getElementById('folha').addEventListener('close', () => { if (S.tela !== 'saida') Ap.fecharCamera(); else if (S.dados && !document.querySelector('#f-saida')?.isConnected) P.ligarSaida(); });
async function comeca() { S.tela = 'inicio'; marcarAcesso(); await atualizar(); history.replaceState({ tela: 'inicio' }, ''); desenhar(true); vigiar(); }
addEventListener('hashchange', () => { if (/access_token=|error_code=/.test(location.hash)) return location.reload(); if (!S.dados && location.hash.startsWith('#ativar=')) telaLogin(); else if (conviteNoLink()) location.reload(); });
let puxando = false;
async function puxa() { if (puxando || document.hidden || !S.dados) return; puxando = true; try { await atualizar(); vigiar(); } catch { /* tenta na próxima rodada */ } finally { puxando = false; } }
setInterval(puxa, 10000); document.addEventListener('visibilitychange', puxa);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
const volta = conviteNoLink() ? '' : voltouDoEmail();
if (conviteNoLink()) telaConvite();
else if (volta === 'ok') telaNovaSenha();
else if (volta === 'vencido') { telaEsqueci(); aviso('Este link já foi usado ou venceu. Peça outro.', true); }
else if (location.hash.startsWith('#ativar=') || !sessao.tem()) telaLogin();
else comeca().catch(e => { if (sessao.tem()) { raiz.innerHTML = `<div class="entrada"><div class="cartao"><h2>${B.esc(e.message)}</h2><button class="bt largo" onclick="location.reload()">Tentar de novo</button></div></div>`; } });
