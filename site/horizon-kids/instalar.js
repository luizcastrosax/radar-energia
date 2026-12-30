// Instalação do jogo com ícone próprio. Cobre o site (celular e computador) e a janela de aplicativo do Claude.
{
  const b = document.getElementById('instalar'), dica = document.getElementById('i-dica'); let pedido;
  const noClaude = !!window.claude, local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (noClaude) (async () => {
    const d = await claude.use('desktop').catch(() => null); if (!d) return;
    if (d.app && d.app.dock) try { const i = await createImageBitmap(await (await fetch('icones/icone-256.png')).blob()), c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(i, 0, 0, 256, 256); await d.app.dock.setIcon(c.toDataURL('image/png')); } catch (e) { console.warn(e); }
    if (d.fs || !d.install) return;
    const mostra = s => { b.hidden = s !== 'available'; }; mostra(await d.install.state());
    b.onclick = () => d.install.request().then(s => { if (s !== 'cancelled') mostra(s); }, () => { });
  })();
  else if (location.protocol === 'https:' || local) {
    document.head.insertAdjacentHTML('beforeend', '<link rel="manifest" href="manifest.webmanifest">');
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn(e));
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedido = e; b.hidden = false; });
    addEventListener('appinstalled', () => b.hidden = true);
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !navigator.standalone; if (ios) b.hidden = false;
    b.onclick = () => { if (pedido) { pedido.prompt(); pedido.userChoice.then(() => { pedido = null; b.hidden = true; }); } else { dica.textContent = 'No iPhone: toque em Compartilhar e depois em "Adicionar à Tela de Início".'; dica.hidden = false; } };
  }
}
