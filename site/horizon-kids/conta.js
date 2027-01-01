// Cadastro (apelido + senha) e progresso na nuvem. Sem e-mail nem telefone.
// salvo.conta = {nome, versao, sujo}: versao = última versão da nuvem que este aparelho conhece; sujo = há algo por enviar.
{
  const FORA = ['id', 'conta', 'enviado', 'mareEnviado', 'som', 'volume', 'vibra', 'calma', 'liga']; // só deste aparelho
  const copia = o => JSON.parse(JSON.stringify(o));
  const novaChave = () => 'j' + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
  const longe = v => v ? v.volta * 1e6 + v.etapa * 1e4 + v.ponto : -1;

  // Junta dois progressos sem perder conquista nem somar moedas em dobro. "principal" decide viagem e roupa.
  function junta(principal, outro) {
    const r = { ...outro, ...principal }, melhor = (a = {}, b = {}) => { const m = { ...a }; for (const k in b) m[k] = m[k] ? { ...m[k], e: Math.max(m[k].e, b[k].e), ...(b[k].s ? { s: Math.min(m[k].s || 1e9, b[k].s) } : {}) } : b[k]; return m; };
    r.itens = [...new Set([...(principal.itens || []), ...(outro.itens || [])])];
    for (const k of ['recorde', 'moedas', 'metros', 'palavras']) r[k] = Math.max(principal[k] || 0, outro[k] || 0);
    const a = principal.mare, b = outro.mare; if (a && b) { const frente = m => m.farol * 1e9 + m.m + m.c * 10 + m.s * 100, f = frente(a) >= frente(b) ? a : b; r.mare = { ...f }; for (const k of ['dist', 'pontos', 'jogos']) r.mare[k] = Math.max(a[k] || 0, b[k] || 0); }
    { const a = principal.semana, b = outro.semana; if (a && b) { if (a.id !== b.id) r.semana = a.id > b.id ? a : b; else { r.semana = { id: a.id, c: Math.max(a.c, b.c) }; for (const k of ['v', 'a', 'j', 'k']) r.semana[k] = a[k].map((e, i) => Math.max(e, b[k][i] || 0)); } } }
    r.etapas = melhor(principal.etapas, outro.etapas); r.fases = melhor(principal.fases, outro.fases); { const a = principal.jet || {}, b = outro.jet || {}, f = { ...(b.f || {}) }; for (const k in a.f || {}) f[k] = f[k] ? { e: Math.max(f[k].e, a.f[k].e), p: Math.max(f[k].p, a.f[k].p) } : a.f[k]; if (principal.jet || outro.jet) r.jet = { ...b, ...a, f, ilha: Math.max(a.ilha || 0, b.ilha || 0) }; } { const a = principal.kart || {}, b = outro.kart || {}, f = { ...(b.f || {}) }; for (const k in a.f || {}) f[k] = f[k] ? { e: Math.max(f[k].e, a.f[k].e), p: 0, t: Math.min(f[k].t || 1e9, a.f[k].t || 1e9) } : a.f[k]; if (principal.kart || outro.kart) r.kart = { ...b, ...a, f, l: (a.l || 0) | (b.l || 0) }; } return r;
  }

  HK.criaConta = ({ salvo, grava, mudou, ocupado }) => {
    const pode = !window.claude, chama = HK.ranking.chama; let espera, indo = false;
    const pacote = () => { const p = copia(salvo); for (const k of FORA) delete p[k]; return p; };
    const veste = p => { for (const k in p) if (!FORA.includes(k)) salvo[k] = copia(p[k]); };
    async function envia() {
      clearTimeout(espera); if (!pode || !salvo.conta || !salvo.conta.sujo || indo) return; indo = true; salvo.conta.sujo = false;
      try {
        const r = await chama('hk_salvar', { p_chave: salvo.id, p_progresso: pacote(), p_versao: salvo.conta.versao });
        if (!salvo.conta) return;
        if (r.status === 'ok') salvo.conta.versao = r.versao;
        else if (r.status === 'velho') { veste(junta(pacote(), r.progresso)); salvo.conta.versao = r.versao; salvo.conta.sujo = true; }
        else if (r.status === 'fora') salvo.conta = null;
        else throw new Error(r.status);
      } catch (e) { if (salvo.conta) salvo.conta.sujo = true; } finally { indo = false; grava(); }
      if (salvo.conta && salvo.conta.sujo) espera = setTimeout(envia, 15000);
    }
    addEventListener('online', () => envia());
    return {
      pode, envia, get nome() { return salvo.conta && salvo.conta.nome; },
      suja() { if (!salvo.conta) return; salvo.conta.sujo = true; clearTimeout(espera); espera = setTimeout(envia, 1500); },
      // Ao abrir: traz da nuvem o que foi jogado em outro aparelho
      async abre() {
        if (!pode || !salvo.conta) return; if (salvo.conta.sujo) return envia();
        try { const r = await chama('hk_carregar', { p_chave: salvo.id }); if (r.status === 'fora') { salvo.conta = null; grava(); mudou(); } else if (r.nome !== salvo.conta.nome && !ocupado()) { salvo.nome = salvo.conta.nome = r.nome; grava(); mudou(); } if (r.status === 'ok' && r.versao > salvo.conta.versao && !salvo.conta.sujo && !ocupado()) { veste(r.progresso); salvo.nome = r.nome; salvo.conta.versao = r.versao; grava(); mudou(); } } catch (e) { }
      },
      async cria(nome, senha) { const r = await chama('hk_criar', { p_chave: salvo.id, p_nome: nome, p_senha: senha, p_progresso: { ...pacote(), nome } }); if (r.status === 'ok') { salvo.nome = r.nome; salvo.conta = { nome: r.nome, versao: r.versao, sujo: false }; salvo.enviado = salvo.mareEnviado = 0; grava(); mudou(); } return r.status; },
      async entra(nome, senha) {
        const r = await chama('hk_entrar', { p_chave: salvo.id, p_nome: nome, p_senha: senha });
        if (r.status === 'ok') { const aqui = pacote(), j = junta(r.progresso, aqui); if (longe(aqui.viagem) > longe(j.viagem)) j.viagem = aqui.viagem; veste(j); salvo.nome = r.nome; salvo.conta = { nome: r.nome, versao: r.versao, sujo: true }; salvo.enviado = salvo.mareEnviado = 0; grava(); mudou(); envia(); }
        return r.status;
      },
      async sai() { if (salvo.conta.sujo) { await envia(); if (salvo.conta && salvo.conta.sujo) return false; } await chama('hk_sair', { p_chave: salvo.id }).catch(() => 0); return true; },
      novaChave
    };
  };
}
