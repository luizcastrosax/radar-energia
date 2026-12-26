// Aba Criativos: monta uma vez e gera arte e vídeo na medida de cada rede.
import { FORMATOS, ESTILOS, desenhar, desenharLogo, gerarImagem, cenas, quadro } from './arte.js';
import { textosCriativo, alertas } from './motor.js';
import { REDES } from './modelos.js';
const abrirImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Não consegui abrir a imagem.')); i.src = src; });
const media = (f) => `${f.w} x ${f.h}`;
const idYT = (u) => { const m = String(u || '').trim().match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})/); return m ? m[1] : null; };
export function telasCriativos({ $, app, sb, esc, avisar, ck, rede, abrirFolha, folha, recarregar, dados, neg }) {
  const memoria = new Map(); let anim = 0, vez = 0, ocupado = false;
  const sair = () => { cancelAnimationFrame(anim); vez++; };
  const cartao = (c) => { const im = c.arquivos.find(a => a.tipo === 'imagem'), v = c.arquivos.filter(a => a.tipo === 'video').length, i = c.arquivos.filter(a => a.tipo !== 'video').length; return `<a class="cx criativo" href="#criativo/${c.id}">${im ? `<img src="${esc(im.url)}" alt="" loading="lazy">` : ''}<span><b>${esc(c.nome)}</b><small>${esc(neg(c.negocio_id)?.nome)}</small><small>${i} imagens${v ? ` e ${v} ${v === 1 ? 'vídeo' : 'vídeos'}` : ''}</small></span></a>`; };
  function lista() {
    const D = dados();
    app.innerHTML = `<div class="lado"><h1>Criativos</h1><a class="bt" style="background:var(--faixa);border-color:var(--faixa);color:#161513" href="#criar">Criar</a></div><p class="mudo">Você monta uma vez. Sai na medida certa para cada rede.</p>${D.cria.map(cartao).join('') || '<p class="vazio">Nenhum criativo ainda. Separe de 1 a 4 fotos e toque em Criar.</p>'}`;
  }
  async function criar(negId, planoId) {
    const D = dados(), minha = ++vez, plano = D.plano.find(p => p.id === Number(planoId)), n0 = neg(Number(negId)) || D.neg[0];
    const o = { estilo: 'foto', fotos: [], logo: null, voz: null, trilha: true, cor: '#20262b', cor2: '#f6c915' }; let n = n0, ver = 'meta-feed', logoUrl = null;
    app.innerHTML = `<h1>Criar criativo</h1><form id="f"><label>Negócio<select name="negocio">${D.neg.map(x => `<option value="${x.id}" ${x.id === n0.id ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select></label>
    <label>Fotos <small>(de 1 a 4, reais e nítidas)</small><input type="file" id="fotos" accept="image/*" multiple></label><p class="mudo" id="dica"></p><div class="fotos" id="mini"></div>
    <label>Estilo</label><div class="rolo" id="est">${Object.entries(ESTILOS).map(([k, t]) => `<button type="button" data-k="${k}">${t}</button>`).join('')}</div>
    <div class="palco"><canvas id="tela"></canvas></div><div class="rolo" id="ver">${FORMATOS.filter(f => f.tipo !== 'logo').map(f => `<button type="button" data-k="${f.id}">${esc(f.redes.length > 1 ? 'TikTok, Shorts e Reels' : REDES[f.redes[0]].curto + ': ' + f.nome)}</button>`).join('')}</div><p class="mudo" id="med"></p>
    <label>Título<input name="titulo" maxlength="60" required></label><label>Apoio<input name="apoio" maxlength="90"></label><label>Botão<input name="botao" maxlength="24"></label>
    <div class="tres"><label>Cor de fundo<input name="cor" type="color"></label><label>Cor do botão<input name="cor2" type="color"></label><label>Logo<input type="file" id="logo" accept="image/*"></label></div>
    <h2>Vídeo</h2><label>Primeira frase <small>(segura a atenção)</small><input name="gancho" maxlength="90"></label>${[1, 2, 3].map(i => `<label>Frase ${i}<input name="f${i}" maxlength="60"></label>`).join('')}
    <label>Sua narração <small>(opcional, até 1 minuto)</small><input type="file" id="voz" accept="audio/*"></label><div class="marcar" style="margin-top:12px"><label><input type="checkbox" name="trilha" checked>Música de fundo</label></div>
    <h2>Para quais redes</h2><div class="marcar">${Object.entries(REDES).map(([k, x]) => `<label><input type="checkbox" name="r_${k}" checked>${x.curto}</label>`).join('')}</div><p class="mudo" id="conta" style="margin-top:10px"></p>
    <div id="al"></div><div class="acoes"><button class="am" type="submit" style="width:100%">Criar em todas as medidas</button></div></form><div id="prog" hidden class="cx"><b id="pt"></b><progress id="pb" max="1" value="0"></progress><p class="mudo" style="margin:6px 0 0">Deixe esta tela aberta até terminar.</p></div>`;
    const f = $('#f'), tela = $('#tela'), x = tela.getContext('2d');
    try { await document.fonts.load('800 40px Overpass'); await document.fonts.load('600 40px Overpass'); } catch {} if (minha !== vez) return;
    const escolha = () => { const rs = Object.keys(REDES).filter(k => f['r_' + k].checked); return FORMATOS.filter(q => q.redes.some(r => rs.includes(r))); };
    const ler = () => { for (const k of ['titulo', 'apoio', 'botao', 'gancho', 'cor', 'cor2']) o[k] = f[k].value.trim(); o.frases = [1, 2, 3].map(i => f['f' + i].value.trim()); o.trilha = f.trilha.checked; o.foto = o.fotos[0] || null; o.negocio = n.nome; };
    const pintar = () => {
      cancelAnimationFrame(anim); ler(); const q = FORMATOS.find(z => z.id === ver), e = Math.min(720 / q.w, 900 / q.h); tela.width = q.w * e; tela.height = q.h * e;
      const base = () => x.setTransform(e, 0, 0, e, 0, 0);
      if (q.tipo === 'video') { const l = cenas(o), d = l.reduce((a, c) => a + c.d, 0), t0 = performance.now(); const passo = (t) => { if (minha !== vez) return; base(); quadro(x, q, o, l, ((t - t0) / 1000) % d); anim = requestAnimationFrame(passo); }; passo(t0); } else { base(); desenhar(x, q, o); }
      $('#med').textContent = `${media(q)} pixels${q.tipo === 'video' ? ', vídeo MP4 com som' : ''}`;
      app.querySelectorAll('#est button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === o.estilo)); app.querySelectorAll('#ver button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === ver));
      const s = escolha(), al = [...new Set([o.titulo, o.apoio, o.gancho, ...o.frases].flatMap(alertas))]; $('#conta').textContent = `Vão sair ${s.filter(q => q.tipo !== 'video').length} imagens e ${s.filter(q => q.tipo === 'video').length} vídeos.`;
      $('#al').innerHTML = al.length ? `<div class="aviso">O texto tem <b>${al.map(esc).join(' e ')}</b>. As redes costumam reprovar.</div>` : '';
    };
    const minis = () => { $('#mini').innerHTML = o.fotos.map((p, i) => `<button type="button" data-i="${i}" aria-label="Marcar o ponto principal da foto ${i + 1}"><img src="${p.src}" alt=""><i style="left:${p.fx * 100}%;top:${p.fy * 100}%"></i></button>`).join(''); $('#dica').textContent = o.fotos.length ? 'Toque na parte mais importante de cada foto. Ela não será cortada.' : 'Ideia para a foto: ' + textosCriativo(n).cena; };
    const enche = async () => {
      const t = textosCriativo(n, plano?.negocio_id === n.id ? plano.entrada : {}), m = n.marca || {}; for (const k of ['titulo', 'apoio', 'botao', 'gancho']) f[k].value = t[k]; [1, 2, 3].forEach(i => f['f' + i].value = t.frases[i - 1] || '');
      f.cor.value = m.cor || '#20262b'; f.cor2.value = m.cor2 || '#f6c915'; o.logo = null; logoUrl = m.logo || null; minis(); pintar();
      if (m.logo) { const quem = n.id; try { const b = await (await fetch(m.logo)).blob(), i = await abrirImg(URL.createObjectURL(b)); if (n.id === quem && minha === vez) { o.logo = i; pintar(); } } catch {} }
    };
    f.negocio.onchange = () => { n = neg(Number(f.negocio.value)); enche(); }; f.oninput = (e) => { if (e.target.type !== 'file' && e.target.name !== 'negocio') pintar(); };
    $('#est').onclick = (e) => { const b = e.target.closest('button'); if (b) { o.estilo = b.dataset.k; pintar(); } }; $('#ver').onclick = (e) => { const b = e.target.closest('button'); if (b) { ver = b.dataset.k; pintar(); } };
    $('#fotos').onchange = async (e) => {
      try { const novas = []; for (const a of [...e.target.files].slice(0, 4)) { const u = URL.createObjectURL(a), i = await abrirImg(u), k = Math.min(1, 2600 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = i.naturalWidth * k; c.height = i.naturalHeight * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); novas.push({ img: c, src: c.toDataURL('image/jpeg', .5), fx: .5, fy: .4 }); }
        if (minha !== vez) return; o.fotos = novas; minis(); pintar(); if (e.target.files.length > 4) avisar('Usei as 4 primeiras fotos.'); if (novas.some(p => Math.max(p.img.width, p.img.height) < 1000)) avisar('Há foto pequena: pode ficar borrada.'); } catch (er) { avisar(er.message); }
    };
    $('#mini').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const r = $('img', b).getBoundingClientRect(), p = o.fotos[b.dataset.i]; if (e.clientX) { p.fx = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1); p.fy = Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1); } minis(); pintar(); };
    let logoArq = null; $('#logo').onchange = async (e) => { const a = e.target.files[0]; if (!a) return; try { const i = await abrirImg(URL.createObjectURL(a)), k = Math.min(1, 800 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = i.naturalWidth * k; c.height = i.naturalHeight * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); o.logo = c; logoArq = await new Promise(r => c.toBlob(r, 'image/png')); pintar(); } catch (er) { avisar(er.message); } };
    $('#voz').onchange = async (e) => { const a = e.target.files[0]; o.voz = null; if (!a) return; try { o.voz = await (await import('./video.js')).lerVoz(a); avisar('Narração pronta'); } catch (er) { avisar(er.message); e.target.value = ''; } };
    f.onsubmit = async (e) => {
      e.preventDefault(); if (ocupado) return; ler(); const s = escolha(); if (!s.length) return avisar('Escolha pelo menos uma rede.');
      if ([o.titulo, o.apoio, o.gancho, ...o.frases].some(t => alertas(t).length)) return avisar('Ajuste o texto que as redes reprovam.');
      ocupado = true; cancelAnimationFrame(anim); $('[type=submit]', f).disabled = true; const pr = $('#prog'); pr.hidden = false; pr.scrollIntoView({ block: 'center' }); const diz = (t, v) => { const a = $('#pt'); if (a) { a.textContent = t; $('#pb').value = v; } };
      const pasta = `trafego/${n.id}/${Date.now()}`, arquivos = [], falhas = []; let tranca; const oo = { ...o, fotos: [...o.fotos] }, nn = n;
      try {
        try { tranca = await navigator.wakeLock?.request('screen'); } catch {}
        for (const [i, q] of s.entries()) {
          diz(`${i + 1} de ${s.length}: ${q.nome}`, i / s.length); let blob, extra = {};
          try { if (q.tipo === 'video') { const v = await (await import('./video.js')).gerarVideo(q, oo, p => diz(`${i + 1} de ${s.length}: ${q.nome}, ${Math.round(p * 100)}%`, (i + p) / s.length)); blob = v.blob; extra = { dur: Math.round(v.dur * 10) / 10, w: v.w, h: v.h }; } else blob = await gerarImagem(q, oo); }
          catch (er) { if (q.tipo !== 'video') throw er; falhas.push(er.message); continue; }
          const nome = `${pasta}/${q.id}.${q.tipo === 'video' ? 'mp4' : 'jpg'}`; ck(await sb.storage.from('criativos').upload(nome, blob, { contentType: blob.type, cacheControl: '31536000' }));
          const url = sb.storage.from('criativos').getPublicUrl(nome).data.publicUrl; memoria.set(url, blob); arquivos.push({ formato: q.id, tipo: q.tipo, redes: q.redes, nome: q.nome, w: q.w, h: q.h, url, caminho: nome, kb: Math.round(blob.size / 1024), ...extra });
        }
        const marca = { ...(nn.marca || {}), cor: oo.cor, cor2: oo.cor2 }; if (logoArq) { const c = `${pasta}/marca.png`; ck(await sb.storage.from('criativos').upload(c, logoArq, { contentType: 'image/png' })); marca.logo = sb.storage.from('criativos').getPublicUrl(c).data.publicUrl; } else if (logoUrl) marca.logo = logoUrl;
        ck(await sb.from('gt_negocios').update({ marca }).eq('id', nn.id));
        const { titulo, apoio, botao, gancho, frases, estilo } = oo, d = ck(await sb.from('gt_criativos').insert({ negocio_id: nn.id, plano_id: plano?.negocio_id === nn.id ? plano.id : null, nome: titulo, textos: { titulo, apoio, botao, gancho, frases, estilo }, arquivos }).select('id').single());
        await recarregar(); avisar(falhas.length ? 'Imagens prontas. ' + falhas[0] : 'Criativos prontos'); if (minha === vez) location.hash = 'criativo/' + d.id;
      } catch (er) { avisar(er.message); if (minha === vez) { $('[type=submit]', f).disabled = false; $('#prog').hidden = true; pintar(); } } finally { ocupado = false; tranca?.release?.(); }
    };
    enche();
  }
  const arquivo = async (a) => { let b = memoria.get(a.url); if (!b) { const r = await fetch(a.url); if (!r.ok) throw new Error('Não consegui baixar o arquivo.'); b = await r.blob(); memoria.set(a.url, b); } return new File([b], `${a.formato}-${a.w}x${a.h}.${a.tipo === 'video' ? 'mp4' : 'jpg'}`, { type: a.tipo === 'video' ? 'video/mp4' : 'image/jpeg' }); };
  function abrir(id) {
    const c = dados().cria.find(q => q.id === id); if (!c) return lista();
    app.innerHTML = `<h1>${esc(c.nome)}</h1><p class="mudo">${esc(neg(c.negocio_id)?.nome)}. Para publicar, abra o Claude e diga: <b>“usa o criativo ${c.id}”</b>.</p>${Object.keys(REDES).map(r => { const l = c.arquivos.filter(a => a.redes.includes(r)); return l.length ? `<h2>${rede(r)}</h2><div class="galeria">${l.map(a => `<figure class="cx">${a.tipo === 'video' ? `<video src="${esc(a.url)}" controls playsinline preload="metadata"></video>` : `<img src="${esc(a.url)}" alt="" loading="lazy">`}<figcaption><b>${esc(a.nome)}</b><br><span class="mudo">${a.w} x ${a.h}${a.dur ? `, ${String(a.dur).replace('.', ',')} s` : ''}</span></figcaption><div class="acoes"><button class="sec" data-env="${c.arquivos.indexOf(a)}">Enviar</button><button class="sec" data-bx="${c.arquivos.indexOf(a)}">Baixar</button></div></figure>`).join('')}</div>${r === 'youtube' ? `<form class="cx" id="yt"><label style="margin-top:0">Link do vídeo no YouTube<input name="u" inputmode="url" placeholder="https://youtu.be/..." value="${esc(c.youtube)}"></label><p class="mudo">Mande o vídeo ao app do YouTube, copie o link e cole aqui. O anúncio usa esse link.</p><button type="submit">Salvar link</button></form>` : ''}` : ''; }).join('')}
    <div class="acoes"><button class="perigo" id="ex">Excluir este criativo</button></div>`;
    app.querySelectorAll('[data-bx]').forEach(b => b.onclick = async () => { try { const a = await arquivo(c.arquivos[b.dataset.bx]), l = document.createElement('a'); l.href = URL.createObjectURL(a); l.download = a.name; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 9000); } catch (e) { avisar(e.message); } });
    app.querySelectorAll('[data-env]').forEach(b => b.onclick = async () => { b.disabled = true; try { const a = await arquivo(c.arquivos[b.dataset.env]); if (!navigator.canShare?.({ files: [a] })) return avisar('Aqui não dá para enviar direto. Use Baixar.'); await navigator.share({ files: [a] }); } catch (e) { if (e.name === 'NotAllowedError') avisar('Arquivo pronto. Toque em Enviar de novo.'); else if (e.name !== 'AbortError') avisar(e.message); } finally { b.disabled = false; } });
    if ($('#yt')) $('#yt').onsubmit = async (e) => { e.preventDefault(); const u = e.target.u.value.trim(), y = idYT(u); if (u && !y) return avisar('Este link não é de um vídeo do YouTube.'); try { ck(await sb.from('gt_criativos').update({ youtube: y ? 'https://youtu.be/' + y : null }).eq('id', c.id)); await recarregar(); avisar('Link salvo'); } catch (er) { avisar(er.message); } };
    $('#ex').onclick = () => { abrirFolha(`<h2>Excluir este criativo?</h2><p>Os ${c.arquivos.length} arquivos serão apagados e não voltam. Se algum anúncio usa este criativo, ele não é alterado.</p><div class="acoes"><button class="perigo" id="sim">Excluir</button><button class="sec" data-fechar>Cancelar</button></div>`); $('#sim').onclick = async () => { try { ck(await sb.storage.from('criativos').remove(c.arquivos.map(a => a.caminho))); ck(await sb.from('gt_criativos').delete().eq('id', c.id)); folha.close(); await recarregar(); location.hash = 'criativos'; avisar('Excluído'); } catch (e) { avisar(e.message); } }; };
  }
  return { lista, criar, abrir, cartao, sair };
}
