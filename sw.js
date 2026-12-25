/* Linguai — service worker (v4: já mostra os avisos)
   Guarda a casca da app, para abrir depressa e funcionar offline.
   Mudar o nome do CACHE obriga todos os telemóveis a largar a versão antiga. */
const CACHE = 'linguai-v4';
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

/* ── Avisos (Web Push, enviados pela função linguai-avisos) ── */
self.addEventListener('push', ev => {
  let d = {};
  try { d = ev.data ? ev.data.json() : {}; } catch (e) { d = { c: ev.data ? ev.data.text() : '' }; }
  ev.waitUntil(self.registration.showNotification(d.t || 'Linguai', {
    body: d.c || '',
    icon: './icone-192.png',
    badge: './icone-aviso.png',
    tag: 'linguai',            // um aviso novo substitui o anterior
    renotify: true,
    data: { u: d.u || '/' }
  }));
});

self.addEventListener('notificationclick', ev => {
  ev.notification.close();
  const destino = new URL((ev.notification.data && ev.notification.data.u) || '/', self.location.origin);
  const url = destino.origin === self.location.origin ? destino.href : self.location.origin + '/';
  ev.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(js => {
      const aberta = js.find(j => new URL(j.url).pathname !== '/admin.html');
      return aberta ? aberta.focus() : self.clients.openWindow(url);
    })
  );
});
