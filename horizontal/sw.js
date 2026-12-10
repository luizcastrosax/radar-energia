// Radar Horizontal · service worker mínimo: permite instalar o app no celular.
// Não guarda cache (os dados mudam o tempo todo); tudo vai direto para a rede.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
