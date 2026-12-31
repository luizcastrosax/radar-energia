// Ranking: cada jogador tem um apelido e guarda só o melhor resultado. Sem nome completo, telefone ou e-mail.
{
  const FEIAS = /(porra|caralh|merd|put[ao]|bucet|fod[ae]|cuz[aã]o|viad|arromb|piroc|cacete|vagab|desgra)/;
  const limpo = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4|@/g, 'a').replace(/[^a-z]/g, '');
  const prazo = (p, ms) => Promise.race([p, new Promise((_, n) => setTimeout(() => n(new Error('demorou')), ms))]);
  let banco; const abre = () => banco = banco || (window.claude && claude.use ? claude.use('db').catch(() => null) : Promise.resolve(null));
  // No site, o ranking é público e fica no Supabase; dentro do Claude, no banco do próprio artefato.
  const site = !window.claude, R = HK.CFG.ranking;
  const chama = async (f, corpo) => { const r = await prazo(fetch(R.url + f, { method: 'POST', headers: { apikey: R.chave, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }), 10000); if (!r.ok) throw new Error('sem ranking'); const t = await r.text(); return t ? JSON.parse(t) : null; };
  HK.ranking = {
    chama,
    abre,
    confere(txt) {
      const n = txt.replace(/\s+/g, ' ').trim();
      if (n.length < 2 || n.length > 14) return { erro: 'Use de 2 a 14 letras.' };
      if (!/^[\p{L}\p{N} _.-]+$/u.test(n)) return { erro: 'Use só letras e números.' };
      if (n.replace(/\D/g, '').length > 4) return { erro: 'Não coloque telefone no apelido.' };
      if (FEIAS.test(limpo(n))) return { erro: 'Escolha outro apelido.' };
      return { nome: n };
    },
    async envia(eu) { if (site) { const r = await chama('hk_enviar', { p_chave: eu.id, p_nome: eu.nome, p_recorde: eu.recorde, p_km: eu.km }); if (r !== 'ok') throw new Error(r); return; } const db = await prazo(abre(), 10000); if (!db) throw new Error('sem ranking'); await prazo(db.doc('placar/' + eu.id).set({ nome: eu.nome, recorde: eu.recorde, km: eu.km, em: Date.now() }), 10000); },
    // Corrida da Maré: vai sozinho a cada corrida; o servidor só muda a linha quando a pessoa bate o próprio recorde
    async mareEnvia(id, dist) { if (!site) throw new Error('sem ranking'); const r = await chama('hk_mare_enviar', { p_chave: id, p_dist: dist }); if (r.status !== 'ok') throw new Error(r.status); return r.pos; },
    async mareLista(id) { if (!site) throw new Error('sem ranking'); return (await chama('hk_mare_lista', { p_chave: id })).map(p => ({ ...p, id: p.eu ? id : 'p' + p.pos })); },
    async lista(eu) { if (site) return (await chama('hk_lista', { p_chave: eu || null })).map(p => ({ ...p, id: p.eu ? eu : 'p' + p.pos })); const db = await prazo(abre(), 10000); if (!db) throw new Error('sem ranking'); const s = await prazo(db.collection('placar').orderBy('recorde', 'desc').limit(50).get(), 10000); return s.docs.map(d => ({ id: d.id, ...d.data() })); }
  };
}
