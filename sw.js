/* Linguai — service worker (v5: abre logo do telemóvel e actualiza em fundo)
   Guarda a casca da app, para abrir depressa e funcionar offline.
   Mudar o nome do CACHE obriga todos os telemóveis a largar a versão antiga. */
const CACHE = 'linguai-v5';
const ESSENCIAIS = ['./', './manifest.json', './fontes/outfit.woff2', './fontes/inter.woff2', './boneco/base.webp', './boneco/logo-b.webp', './boneco/logo-v.webp'];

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
  if (url.pathname.includes('/push/') || url.pathname.endsWith('/cartao.html')) return;

  // As imagens do vocabulário nunca mudam: guardam-se e reaproveitam-se
  if (url.pathname.includes('/vocabulario/') || url.pathname.includes('/img/') || url.pathname.includes('/voz/')) {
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

  // As letras e o boneco também não mudam (se o boneco mudar, muda-se o nome da pasta)
  if (url.pathname.includes('/fontes/') || url.pathname.includes('/boneco/')) {
    ev.respondWith(caches.match(pedido).then(g => g || fetch(pedido).then(r => {
      if (r && r.status === 200) { const c2 = r.clone(); caches.open(CACHE).then(c => c.put(pedido, c2)); }
      return r;
    })));
    return;
  }

  // A própria app: mostra-se logo a que está guardada e procura-se a nova em fundo.
  // A pessoa nunca espera pela internet para abrir.
  if (pedido.mode === 'navigate' && (url.pathname === '/' || url.pathname.endsWith('/index.html'))) {
    const casa = new Request(self.registration.scope);
    let mostrar; const vem = new Promise(x => { mostrar = x; });
    const nova = fetch(casa, { cache: 'no-cache' }).then(async r => {
      mostrar(r.clone());
      if (!r || r.status !== 200 || r.type !== 'basic') return r;
      const c = await caches.open(CACHE), antes = await c.match(casa);
      const marca = x => x && (x.headers.get('etag') || x.headers.get('last-modified'));
      await c.put(casa, r.clone());
      if (antes && marca(antes) !== marca(r)) {
        await new Promise(x => setTimeout(x, 3000));     // dá tempo à página de acabar de abrir
        const cs = await self.clients.matchAll({ type: 'window' });
        cs.forEach(x => x.postMessage('nova-versao'));
      }
      return r;
    });
    ev.respondWith(caches.open(CACHE).then(c => c.match(casa)).then(g => g || Promise.race([vem, nova])));
    ev.waitUntil(nova.catch(() => {}));
    return;
  }

  // Resto: tenta a rede primeiro, cai no guardado só se não houver rede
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
