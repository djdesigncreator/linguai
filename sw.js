/* Lingu.AI — service worker (v3)
   Guarda a casca da app, para abrir depressa e funcionar offline.
   Mudar o nome do CACHE obriga todos os telemóveis a largar a versão antiga. */
const CACHE = 'linguai-v3';
const ESSENCIAIS = ['./', './index.html', './manifest.json'];

self.addEventListener('install', ev => {
  self.skipWaiting();
  ev.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ESSENCIAIS).catch(() => {}))
  );
});

self.addEventListener('activate', ev => {
  ev.waitUntil(
    caches.keys().then(nomes =>
      Promise.all(nomes.filter(n => n !== CACHE).map(n => caches.delete(n)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', ev => {
  const pedido = ev.request;

  // Só tratamos de leituras simples
  if (pedido.method !== 'GET') return;

  const url = new URL(pedido.url);

  // Só ficheiros da própria app. O servidor (Supabase), os pagamentos
  // e as notificações passam sempre directos, sem tocar na cache.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/push/')) return;

  // As imagens do vocabulário nunca mudam: guardam-se e reaproveitam-se
  if (url.pathname.includes('/vocabulario/')) {
    ev.respondWith(
      caches.match(pedido).then(guardado =>
        guardado || fetch(pedido).then(r => {
          if (r && r.status === 200) {
            const copia = r.clone();
            caches.open(CACHE).then(c => c.put(pedido, copia));
          }
          return r;
        })
      )
    );
    return;
  }

  // Resto (incluindo o index.html e a lista de palavras):
  // tenta a rede primeiro, cai no guardado só se não houver rede
  ev.respondWith(
    fetch(pedido, { cache: 'no-cache' }).then(r => {
      if (r && r.status === 200 && r.type === 'basic') {
        const copia = r.clone();
        caches.open(CACHE).then(c => c.put(pedido, copia));
      }
      return r;
    }).catch(() => caches.match(pedido))
  );
});
