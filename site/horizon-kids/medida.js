// Medição anônima: quantas partidas, em que praia param. Sem nome, localização ou dados do aparelho.
{
  let fila = [], relogio; const vale = !window.claude && /(^|\.)horizontalmodapraia\.com$/.test(location.hostname);
  HK.mede = (chave, t, p, v) => { if (!vale) return; const e = { t }; if (p !== undefined) e.p = p; if (v !== undefined) e.v = Math.max(0, Math.floor(v)); fila.push(e); clearTimeout(relogio); relogio = setTimeout(() => HK.medeJa(chave), 6000); };
  HK.medeJa = chave => { if (!fila.length) return; const R = HK.CFG.ranking, l = fila.splice(0, 30); fetch(R.url + 'hk_evento', { method: 'POST', keepalive: true, headers: { apikey: R.chave, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_chave: chave, p_eventos: l }) }).catch(() => { }); };
}
