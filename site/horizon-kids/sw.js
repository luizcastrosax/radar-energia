// Guarda o jogo no aparelho para abrir rápido e funcionar sem internet. Rede primeiro: atualizações chegam sozinhas.
const CACHE = 'horizonkids-v32';
const ARQ = ['./', 'index.html', 'config.js', 'mascote-glb.js', 'gestos.js', 'mascote.js', 'mundo.js', 'cenarios.js', 'chefes.js', 'medida.js', 'itens.js', 'som.js', 'ranking.js', 'conta.js', 'fases.js', 'aventura.js', 'temas.js', 'pontos.js', 'poderes.js', 'roupas.js', 'truques.js', 'extras.js', 'jetmodelos.js', 'jetchefes.js', 'jet.js', 'kartvisual.js', 'kartpistas.js', 'kart.js', 'liga.js', 'mare.js', 'jogo.js', 'instalar.js', 'manifest.webmanifest', 'lib/three.min.js', 'lib/GLTFLoader.js', 'lib/lilita-one-latin-400-normal.woff2', 'lib/nunito-latin-700-normal.woff2', 'lib/nunito-latin-900-normal.woff2', 'icones/icone-192.png', 'icones/icone-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQ.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('horizonkids-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // a página é sempre conferida no site; os scripts levam ?v= e nunca misturam versões
  e.respondWith(fetch(e.request, e.request.mode === 'navigate' ? { cache: 'no-cache' } : {}).then(r => { if (r.ok && !e.request.url.includes('agora=')) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
