// Horizontal Fábrica · service worker só para permitir instalar o app (sem cache: dados sempre atuais).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
