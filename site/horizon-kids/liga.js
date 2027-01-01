// Liga Horizontal: soma as cinco provas em um placar só. O aparelho manda os resultados; quem vale é a conta feita no servidor,
// com as mesmas regras daqui (hk_liga_partes). Só conta o melhor de cada praia, fase, ilha e pista.
{
  const { min, max, floor, ceil, sqrt, round } = Math, C = HK.CFG, mil = n => Number(n).toLocaleString('pt-BR');
  const PROVAS = [{ k: 'c', nome: 'Corrida' }, { k: 'v', nome: 'Viagem', n: 14, modo: 14 }, { k: 'a', nome: 'Aventura', n: 3, modo: 3 }, { k: 'j', nome: 'Jet ski', n: 27, modo: 9 }, { k: 'k', nome: 'Kart', n: 12, modo: 4 }], MODO = ['Fácil', 'Intermediário', 'Difícil'];
  const svg = (p, c) => `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="${c}"/>${p}</svg>`;
  const PATENTES = [
    { nome: 'Estreante', de: 0, i: svg('<path d="M14 12h7v9h6v-9h7v24h-7v-9h-6v9h-7z" fill="#fff"/>', '#7d8db8') },
    { nome: 'Siri', de: 50, item: 'chapeusiri', i: svg('<path d="M13 27c-6-1-8-6-6-12l3 4 3-4c2 4 1 7-1 9zM35 27c6-1 8-6 6-12l-3 4-3-4c-2 4-1 7 1 9z" fill="#fff"/><ellipse cx="24" cy="29" rx="13" ry="9" fill="#fff"/><circle cx="19" cy="27" r="2.300" fill="#d9261c"/><circle cx="29" cy="27" r="2.300" fill="#d9261c"/><path d="M12 35l-4 4M17 38l-2 4M36 35l4 4M31 38l2 4" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/>', '#e8452f') },
    { nome: 'Golfinho', de: 600, item: 'chapeugolfinho', i: svg('<path d="M7 27C11 15 22 10 31 15l6-4-2 8c3 4 5 7 6 12-3-2-6-3-9-3 1 4 0 7-3 10-1-4-3-7-7-8-6-1-10 0-15-3z" fill="#fff"/><circle cx="17" cy="23" r="1.700" fill="#0a2a8a"/>', '#12a5d8') },
    { nome: 'Tubarão', de: 1800, item: 'chapeutubarao', i: svg('<path d="M12 33C15 20 22 11 33 8c-3 9 0 17 5 25z" fill="#fff"/><path d="M6 35q4.500-5 9 0t9 0 9 0 9 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>', '#14305e') },
    { nome: 'Lenda Horizontal', de: 3500, item: 'capalenda', i: svg('<path d="M9 16l8 8 7-13 7 13 8-8-3 20H12z" fill="#0046dc"/><path d="M20 24h3v4h2v-4h3v10h-3v-4h-2v4h-3z" fill="#fff"/>', '#ffce34') }
  ], patenteDe = t => { let i = 0; PATENTES.forEach((p, j) => { if (t >= p.de) i = j; }); return i; };

  const partes = r => PROVAS.map(p => { if (p.k === 'c') return min(1000, round(1000 * sqrt(r.c / 20000))); let s = 0, t = 0; for (let i = 0; i < p.n; i++) { const w = 1 + floor(i / p.modo); t += w; if (r[p.k][i]) s += (2 + r[p.k][i]) * w; } return round(200 * s / t); });
  const soma = l => l.reduce((a, b) => a + b, 0), vazio = () => ({ c: 0, v: Array(14).fill(0), a: [0, 0, 0], j: Array(27).fill(0), k: Array(12).fill(0) });
  // Semana de segunda a domingo no horário de Maceió (UTC-3), igual à do servidor
  const semana = () => floor((Date.now() / 1000 - 10800 - 345600) / 604800);

  HK.marca = () => 0;
  HK.criaLiga = ({ salvo, grava, corrida, pode, ir, aviso }) => {
    const ver = (o, n) => Array.from({ length: n }, (_, i) => max(0, min(3, floor(((o || {})[i] || {}).e || 0)))), L = () => salvo.liga = salvo.liga || { tot: 0 };
    const geral = () => ({ c: max(0, min(200000, floor(corrida() || 0))), v: ver(salvo.etapas, 14), a: ver(salvo.fases, 3), j: ver((salvo.jet || {}).f, 27), k: ver((salvo.kart || {}).f, 12) });
    const daSemana = () => { const s = semana(); if (!salvo.semana || salvo.semana.id !== s) salvo.semana = { id: s, ...vazio() }; return salvo.semana; };
    // Cada módulo avisa o resultado do dia; repetir uma praia antiga vale na liga da semana
    HK.marca = (k, i, v) => { const s = daSemana(); if (k === 'c') s.c = max(s.c, min(200000, floor(v))); else if (v > 0) s[k][i] = max(s[k][i] || 0, min(3, v)); };
    let espera, indo = false, recado = null;
    const pacote = () => { const s = daSemana(); return { g: geral(), w: { c: s.c, v: s.v, a: s.a, j: s.j, k: s.k }, s: s.id }; };
    async function envia() {
      clearTimeout(espera); if (!pode || indo) return; const p = pacote(), q = JSON.stringify(p); if (!soma(partes(p.g)) || L().env === q) return; indo = true;
      try { const r = await HK.ranking.chama('hk_liga_enviar', { p_chave: salvo.id, p_geral: p.g, p_semana: p.w, p_sem: p.s }); if (r.status === 'ok') { L().env = q; grava(); } else espera = setTimeout(envia, 90000); } catch (e) { espera = setTimeout(envia, 30000); } finally { indo = false; }
    }
    // Chamado a cada gravação: vê se a pontuação subiu, entrega a patente e guarda o recado para a próxima tela
    function confere() {
      const l = L(), t = soma(partes(geral())), antes = l.tot || 0, pa = patenteDe(t), novos = [];
      for (let i = 1; i <= pa; i++) if (!salvo.itens.includes(PATENTES[i].item)) { salvo.itens.push(PATENTES[i].item); novos.push(PATENTES[i]); }
      if (t > antes) recado = { ganho: (recado ? recado.ganho : 0) + t - antes, total: t, patente: novos.length ? novos[novos.length - 1] : recado && recado.patente, primeira: !antes && l.env === undefined && t > 400 };
      l.tot = max(t, antes); if (pode) { clearTimeout(espera); espera = setTimeout(envia, 1200); }
    }
    const selo = document.createElement('button'); selo.id = 'selo-liga'; selo.onclick = () => ir('liga');
    function mostra(m) { // recado dentro da tela de resultado (ou da inicial)
      if (!/(fim|inicio)$/.test(m)) { if (!/^(pausa|ranking|conta)$/.test(m)) selo.remove(); return; } const b = document.querySelector(`#t-${m} .baixo`); if (!b || !recado) { if (b && !b.contains(selo)) selo.remove(); return; }
      const r = recado, p = PATENTES[patenteDe(r.total)]; recado = null; selo.innerHTML = `${(r.patente || p).i}<span>${r.patente ? `Patente nova: ${r.patente.nome}!<small>${HK.item(r.patente.item).nome} no seu armário · ${mil(r.total)} pontos</small>` : r.primeira ? `Você já tem ${mil(r.total)} pontos<small>na Liga Horizontal</small>` : `+${mil(r.ganho)} na Liga<small>${p.nome} · ${mil(r.total)} pontos</small>`}</span>`; selo.className = r.patente ? 'nova' : ''; b.prepend(selo); if (r.patente) HK.som.heroi();
    }
    const nomeDe = (k, i) => k === 'v' ? C.cenarios[i].nome : k === 'a' ? HK.FASES[i].nome : k === 'j' ? HK.JET.ILHAS[i % 9] : HK.KART.PISTAS[i % 4].nome;
    // O próximo passo de cada prova e quanto ele vale
    function proximo(p, r) {
      const agora = partes(r), x = PROVAS.indexOf(p), q = JSON.parse(JSON.stringify(r)); let txt;
      if (p.k === 'c') { if (r.c >= 20000) return null; q.c = min(20000, (floor(r.c / 500) + 1) * 500); txt = `Corra até ${mil(q.c)} m`; }
      else { let i = r[p.k].findIndex(e => !e), falta = i >= 0; if (!falta) i = r[p.k].findIndex(e => e < 3); if (i < 0) return null; q[p.k][i]++; const n = nomeDe(p.k, i), m = p.n > p.modo ? ` (${MODO[floor(i / p.modo)]})` : ''; txt = falta ? { v: 'Chegue em ', a: 'Conclua ', j: 'Vença ', k: 'Pódio em ' }[p.k] + n + m : p.k === 'k' ? `Chegue em ${q.k[i] === 3 ? '1º' : '2º'} em ${n}${m}` : `Mais uma estrela em ${n}${m}`; }
      return { txt, vale: partes(q)[x] - agora[x] };
    }
    function resumo() { const r = geral(), l = partes(r), t = soma(l), i = patenteDe(t), a = PATENTES[i], b = PATENTES[i + 1]; return { r, partes: l, total: t, patente: a, prox: b, falta: b ? b.de - t : 0, anda: b ? (t - a.de) / (b.de - a.de) : 1 }; }
    function painel() {
      const s = resumo(); return `<div class="lp">${s.patente.i}<div><b>${s.patente.nome}</b><span>${mil(s.total)} de 5.000 pontos</span><i class="tri"><u style="width:${s.anda * 100}%"></u></i><small>${s.prox ? `Faltam ${mil(s.falta)} para ${s.prox.nome}: ganha ${HK.item(s.prox.item).nome}` : 'Você chegou à patente máxima'}</small></div></div>` +
        PROVAS.map((p, i) => { const q = proximo(p, s.r); return `<button data-p="${p.k}"><span><b>${p.nome}</b><small>${q ? q.txt : 'Completa!'}</small></span>${q && q.vale ? `<em>+${q.vale}</em>` : ''}<strong>${mil(s.partes[i])}</strong><i class="tri"><u style="width:${s.partes[i] / 10}%"></u></i></button>`; }).join('');
    }
    const prazo = s => { const d = floor(s / 86400), h = floor(s % 86400 / 3600); return d ? `${d} ${d > 1 ? 'dias' : 'dia'}${h ? ` e ${h} h` : ''}` : h ? `${h} h` : 'menos de 1 hora'; };
    return { confere, envia, mostra, resumo, painel, prazo, PATENTES, partes, geral, get recado() { return recado; }, semanaPontos: () => { const s = daSemana(); return soma(partes(s)); }, async ver() { await envia(); return HK.ranking.chama('hk_liga_ver', { p_chave: salvo.id }); } };
  };
  HK.LIGA = { PATENTES, partes, semana };
}
