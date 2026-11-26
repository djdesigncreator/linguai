/* Nikayia — service worker. Recebe as notificações push (com a app aberta, fechada ou em segundo plano) e abre a
   app no sítio certo ao tocar nelas.
   Velocidade: guarda no aparelho a estrutura da app. Os ficheiros com versão (?v=…) vêm logo do aparelho, porque
   cada versão nova tem outro endereço. A página principal vem SEMPRE da rede (enquanto espera, aparece o ecrã de
   arranque); a guardada só abre sem internet. Antes havia um limite de 3 s: com rede móvel lenta abria sempre a
   página antiga e a pessoa ficava presa numa versão velha (23 Nov). Ícones, sons e letras também ficam guardados.
   Os pedidos à API (/v1/) nunca são guardados aqui. Mudar o nome das caches (v2) apaga tudo o que estava guardado. */
const STATIC = 'nk-static-v2', PAGES = 'nk-pages-v2', KEEP = [STATIC, PAGES];
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('nk-') && !KEEP.includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const trim = async (name, max) => { const c = await caches.open(name), ks = await c.keys(); for (let i = 0; i < ks.length - max; i++) await c.delete(ks[i]); };
const put = (name, req, res, max) => { if (!res || !res.ok || (res.type !== 'basic' && res.type !== 'cors')) return; const copy = res.clone(); caches.open(name).then(c => c.put(req, copy)).then(() => trim(name, max)).catch(() => {}); };
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url), same = u.origin === self.location.origin;
  if (same && (u.pathname.startsWith('/v1/') || u.pathname.startsWith('/push/') || u.pathname === '/sw.js' || u.pathname === '/js/config.js')) return;      // API, push e configuração: sempre da rede
  if (r.mode === 'navigate' && same && (u.pathname === '/' || u.pathname === '/index.html')) {      // página principal: rede primeiro, a guardada se a rede falhar ou demorar
    e.respondWith(fetch(r, { cache: 'no-store' }).then(res => { if (res.ok) put(PAGES, '/', res, 3); return res; })
      .catch(() => caches.match('/', { cacheName: PAGES }).then(c => c || Response.error()))); return;
  }
  const versioned = same && u.searchParams.has('v'), font = u.host === 'fonts.gstatic.com' || u.host === 'fonts.googleapis.com', asset = same && /\.(png|svg|ico|webp|mp3|webmanifest)$/.test(u.pathname);
  if (!versioned && !font && !asset) return;      // fotografias e vídeos do CDN: ficam na cache normal do browser
  e.respondWith(caches.match(r, { cacheName: STATIC }).then(hit => {
    const net = fetch(r).then(res => { put(STATIC, r, res, 160); return res; });
    if (hit) { if (!versioned) net.catch(() => {}); return hit; }      // com versão nunca muda; ícones e letras actualizam-se em segundo plano
    return net;
  }).catch(() => fetch(r)));
});
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  const show = self.registration.showNotification(d.title || 'Nikayia', {
    body: d.body || 'Tens novidades na Nikayia.', icon: d.icon || 'app-192.png', image: d.image || undefined, badge: 'badge-96.png',      // fotografia de quem fez a acção e miniatura da publicação, quando o servidor as envia
    tag: d.tag || undefined, renotify: !!d.tag,          // cada aviso volta a tocar, mesmo que substitua outro
    requireInteraction: true,                             // no computador fica no ecrã até a pessoa o ver
    vibrate: [180, 90, 180, 90, 260], timestamp: Date.now(), data: { url: d.url || '/' }
  });
  // número de avisos por ler no ícone da app (telemóvel e computador, quando instalada)
  const mark = d.n > 0 && self.navigator && self.navigator.setAppBadge ? self.navigator.setAppBadge(d.n).catch(() => {}) : Promise.resolve();
  e.waitUntil(Promise.all([show, mark]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin).href;
  if (self.navigator && self.navigator.clearAppBadge) self.navigator.clearAppBadge().catch(() => {});
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => { for (const c of list) if (new URL(c.url).origin === self.location.origin) { c.navigate(url).catch(() => {}); return c.focus(); } return self.clients.openWindow(url); }));
});
