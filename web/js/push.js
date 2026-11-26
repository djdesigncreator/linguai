/* Nikayia — notificações push neste aparelho. */
(function (NK) {
  const ok = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent), standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let reg = null, key = null;
  const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  async function ready() { if (NK.config.DEMO || !ok) return null; if (!reg) reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); return reg; }
  async function serverKey() { if (key !== null) return key; try { const r = await fetch((NK.config.API_URL || '') + '/v1/config'); key = (await r.json()).pushKey || ''; } catch (e) { key = ''; } return key; }
  const native = {
    /** 'on' | 'off' | 'blocked' | 'install' (iPhone: instalar primeiro) | 'unsupported' | 'unavailable' (servidor por configurar) */
    async status() {
      if (NK.config.DEMO) return 'unavailable'; if (ios && !standalone) return 'install'; if (!ok) return 'unsupported';
      if (!(await serverKey())) return 'unavailable'; if (Notification.permission === 'denied') return 'blocked';
      const r = await ready(), sub = r && await r.pushManager.getSubscription(); return sub && Notification.permission === 'granted' ? 'on' : 'off';
    },
    async enable() {
      const k = await serverKey(); if (!k) throw new Error('As notificações ainda não estão configuradas no servidor.');
      const perm = await Notification.requestPermission(); if (perm !== 'granted') throw new Error('Para receberes notificações, tens de as permitir no browser.');
      const r = await ready(); await navigator.serviceWorker.ready;
      let sub = await r.pushManager.getSubscription(); if (!sub) sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(k) });
      const j = sub.toJSON(); await NK.api.pushSubscribe({ endpoint: j.endpoint, keys: j.keys }); return true;
    },
    async disable() { const r = await ready(), sub = r && await r.pushManager.getSubscription(); if (sub) { try { await NK.api.pushUnsubscribe(sub.endpoint); } catch (e) { /* ignora */ } await sub.unsubscribe(); } },
    /** Com as notificações já permitidas, confere a subscrição deste aparelho e reenvia-a ao servidor (uma vez por dia,
        ou logo que mude: chave nova, browser que a renovou, outra conta a entrar no mesmo aparelho). */
    async sync() {
      if (NK.config.DEMO || !ok || !NK.user || Notification.permission !== 'granted') return false; const k = await serverKey(); if (!k) return false;
      const r = await ready(); await navigator.serviceWorker.ready; let sub = await r.pushManager.getSubscription();
      if (sub && sub.options && sub.options.applicationServerKey) { const cur = btoa(String.fromCharCode.apply(null, new Uint8Array(sub.options.applicationServerKey))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); if (cur !== k) { await sub.unsubscribe(); sub = null; } }
      if (!sub) sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(k) });
      const j = sub.toJSON(), mark = j.endpoint + '|' + (NK.user.realId || ''); let last = null; try { last = JSON.parse(localStorage.getItem('nk_ps') || 'null'); } catch (e) { last = null; }
      if (last && last.mark === mark && Date.now() - last.at < 24 * 3600e3) return true;
      await NK.api.pushSubscribe({ endpoint: j.endpoint, keys: j.keys }); try { localStorage.setItem('nk_ps', JSON.stringify({ mark, at: Date.now() })); } catch (e) { /* sem armazenamento */ } return true;
    }
  };
  /* OneSignal: quando o servidor o tem ligado (NK.config.ONESIGNAL), as notificações deste aparelho são tratadas por
     ele. Se o código do OneSignal não carregar (há bloqueadores de anúncios que o barram), usa-se o push próprio. */
  const OSID = NK.config.ONESIGNAL || ''; let osP = null;
  function osLoad(force) {
    if (!OSID || NK.config.DEMO) return Promise.resolve(null); if (osP) return osP;
    if (!force && NK.consent && !NK.consent.allows('notif')) return Promise.resolve(null);      // sem autorização ainda não carrega; tocar em "Activar" é a autorização      // sem autorização nos cookies, usa-se só o push próprio
    osP = new Promise(res => { let done = false; const fin = v => { if (!done) { done = true; res(v); } };
      window.OneSignalDeferred = window.OneSignalDeferred || [];
      window.OneSignalDeferred.push(async OS => { try { await OS.init({ appId: OSID, serviceWorkerPath: 'push/onesignal/OneSignalSDKWorker.js', serviceWorkerParam: { scope: '/push/onesignal/' }, autoResubscribe: true, notifyButton: { enable: false }, welcomeNotification: { disable: true } }); fin(OS); } catch (e) { fin(null); } });
      const sc = document.createElement('script'); sc.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js'; sc.defer = true; sc.onerror = () => fin(null); document.head.appendChild(sc); setTimeout(() => fin(null), 9000); });
    return osP;
  }
  const dropNative = async () => { try { if (ok && Notification.permission === 'granted') await native.disable(); } catch (e) { /* não havia subscrição própria */ } };      // um aparelho, um só canal: evita avisos a dobrar
  const osUser = async OS => { if (NK.user && NK.user.pushId) { try { await OS.login(NK.user.pushId); } catch (e) { /* tenta de novo na próxima abertura */ } } };
  const viaOS = {
    status(OS) { if (ios && !standalone) return 'install'; if (!OS.Notifications.isPushSupported()) return 'unsupported'; if (window.Notification && Notification.permission === 'denied') return 'blocked'; return OS.Notifications.permission && OS.User.PushSubscription.optedIn ? 'on' : 'off'; },
    async enable(OS) { await OS.Notifications.requestPermission(); if (!OS.Notifications.permission) throw new Error('Para receberes notificações, tens de as permitir no browser.'); await OS.User.PushSubscription.optIn(); await osUser(OS); await dropNative(); return true; },
    async disable(OS) { await OS.User.PushSubscription.optOut(); },
    async sync(OS) { try { if (OS.Notifications.permission && !OS.User.PushSubscription.optedIn) await OS.User.PushSubscription.optIn(); } catch (e) { /* tenta na próxima abertura */ } await osUser(OS); await dropNative(); return true; }
  };
  NK.push = {
    /** 'on' | 'off' | 'blocked' | 'install' (iPhone: instalar primeiro) | 'unsupported' | 'unavailable' (servidor por configurar) */
    async status() {
      if (NK.config.DEMO) return 'unavailable';
      const OS = await Promise.race([osLoad(), new Promise(r => setTimeout(() => r(null), 3500))]);      // não se espera mais de 3,5 s para decidir se se pede
      if (!OSID) return native.status();
      if (ios && !standalone) return 'install'; if (!('Notification' in window)) return 'unsupported'; if (Notification.permission === 'denied') return 'blocked';
      let off = false; try { off = localStorage.getItem('nk_poff') === '1'; } catch (e) { off = false; }
      if (Notification.permission === 'granted' && !off) return 'on';      // já permitidas neste browser: não se volta a perguntar (o OneSignal é acertado em segundo plano)
      if (OS) { try { return viaOS.status(OS); } catch (e) { /* lê do browser */ } }
      return 'off';      // OneSignal por carregar ou barrado: pede-se na mesma, e o "Activar" trata do resto
    },
    async enable() {
      try { localStorage.removeItem('nk_poff'); } catch (e) { /* ignora */ }
      if (OSID && NK.consent && NK.consent.grant) NK.consent.grant('notif');      // a pessoa pediu as notificações: fica registado como autorização do OneSignal
      const OS = await osLoad(true); if (OS) return viaOS.enable(OS);
      if (await serverKey()) return native.enable();
      if (window.Notification && Notification.permission === 'default') await Notification.requestPermission();
      throw new Error('Não foi possível ligar as notificações. Se tens um bloqueador de anúncios, desliga-o para nikayia.com e tenta de novo.');
    },
    async disable() { try { localStorage.setItem('nk_poff', '1'); } catch (e) { /* ignora */ } const OS = await osLoad(); return OS ? viaOS.disable(OS) : native.disable(); },
    async sync() { const OS = await osLoad(OSID && window.Notification && Notification.permission === 'granted'); return OS ? viaOS.sync(OS) : native.sync(); },
    /** Ao terminar a sessão, este aparelho deixa de receber os avisos da conta que saiu. */
    async signOut() { try { const OS = await osLoad(); if (OS) await OS.logout(); else await native.disable(); } catch (e) { /* sem rede: o servidor deixa de ter para onde enviar quando a subscrição expirar */ } },
    test: () => NK.api.pushTest()
  };
  /* Convite insistente: enquanto as notificações não estiverem ligadas neste aparelho, há uma faixa no topo de todas
     as páginas e, em cada abertura da app, uma janela a pedir para as activar. O browser só deixa pedir a permissão
     depois de um toque da pessoa, por isso o pedido está sempre atrás de um botão. */
  NK.pushNudge = async function () {
    const h = NK.h, old = document.getElementById('pushbar'); if (old) old.remove();
    if (NK.config.DEMO || !NK.user) return; let st; try { st = await NK.push.status(); } catch (e) { return; }
    if (st === 'on') { NK.push.sync().catch(() => {}); return; } if (st === 'unavailable' || st === 'unsupported') return;
    const view = document.getElementById('view'); if (!view || !view.parentNode) return;
    const turnOn = async e => { const b = e && e.currentTarget; if (b) b.disabled = true; try { await NK.push.enable(); NK.toast('Notificações ligadas neste aparelho.', 'ok'); try { await NK.push.test(); } catch (x) { /* o teste é só uma cortesia */ } } catch (x) { NK.toast(x.message, 'bad'); } NK.pushNudge(); };
    const T = { off: ['Activa as notificações', 'Sabe na hora quem te segue, gosta, comenta, envia mensagem ou entra em directo, e quando ganhas dinheiro.', 'Activar', turnOn],
      install: ['Instala a Nikayia para receber notificações', 'No iPhone as notificações só funcionam com a app no ecrã principal.', 'Instalar', () => NK.install()],
      blocked: ['As notificações estão bloqueadas', 'Estás a perder avisos de seguidores, mensagens, Lives e ganhos.', 'Como desbloquear', () => NK.modal('Desbloquear as notificações', h('div', { class: 'col' }, h('p', { class: 'mut' }, 'As notificações da Nikayia foram bloqueadas neste browser. Para as voltares a ligar:'), h('ol', { style: 'margin:0;padding-left:20px;display:grid;gap:8px' }, h('li', null, 'Toca no cadeado (ou no ícone à esquerda do endereço), no topo do browser.'), h('li', null, 'Abre ', h('b', null, 'Permissões'), ' ou ', h('b', null, 'Definições do site'), '.'), h('li', null, 'Em ', h('b', null, 'Notificações'), ', escolhe ', h('b', null, 'Permitir'), '.'), h('li', null, 'Volta à Nikayia e actualiza a página.')), h('p', { class: 'sm mut' }, 'Na app instalada no Android: toca e segura no ícone da Nikayia, abre "Informações da app" e liga as notificações.')))] }[st];
    if (!T) return;
    view.parentNode.insertBefore(h('div', { id: 'pushbar', class: 'card row between wrap', role: 'region', 'aria-label': 'Notificações', style: 'margin:10px 12px 0;padding:12px 14px;gap:10px;border-color:var(--o)' }, h('div', { class: 'row', style: 'min-width:0;flex:1 1 220px' }, h('span', { style: 'color:var(--o);flex:none' }, NK.icon('bell', 20)), h('div', { style: 'min-width:0' }, h('div', { class: 'b sm' }, T[0]), h('div', { class: 'xs mut' }, T[1]))), NK.btn(T[2], 'pri sm', T[3])), view);
    if (shownAt && Date.now() - shownAt < 20 * 60000) return; shownAt = Date.now();      // a janela abre sempre que a app abre, e de novo ao voltar à app depois de 20 minutos
    if (document.querySelector('.ov')) return;      // não tapa outra janela que já esteja aberta
    const big = (ic, title, lines, cta, fn, later) => { const m = NK.modal(title, h('div', { class: 'col', style: 'text-align:center;align-items:center;gap:14px' },
      h('span', { class: 'pnring' }, NK.icon(ic, 38)), ...lines.map((t, i) => h('p', { class: i ? 'sm mut' : 'b', style: i ? '' : 'font-size:17px' }, t)),
      NK.btn(cta, 'pri block', async e => { m.close(); await fn(e); }, ic), h('button', { class: 'xs dim', type: 'button', style: 'text-decoration:underline;padding:6px', onclick: () => m.close() }, later))); };
    if (st === 'off') big('bell', 'Não fiques de fora', ['Alguém pode estar a seguir-te, a comentar ou a mandar-te mensagem agora mesmo.', 'Liga as notificações e sabe na hora: novos seguidores, gostos, mensagens, Lives de quem segues e cada vez que ganhas dinheiro.', 'Um toque. Podes desligar quando quiseres.'], 'Sim, quero saber na hora', turnOn, 'Prefiro perder os avisos');
    else if (st === 'blocked') big('bell', 'Estás a perder avisos', ['As notificações da Nikayia estão bloqueadas neste browser.', 'Seguidores, mensagens, Lives e ganhos estão a passar-te ao lado.'], 'Mostrar como desbloquear', T[3], 'Agora não');
    else if (st === 'install') big('download', 'Instala para receberes avisos', ['No iPhone, as notificações só chegam com a Nikayia no ecrã principal.', 'São dois toques e não ocupa quase espaço.'], 'Instalar agora', () => NK.install(), 'Agora não');
  };
  let shownAt = 0;
  document.addEventListener('visibilitychange', () => { if (!document.hidden && NK.user && NK.pushNudge) NK.pushNudge(); });
  window.addEventListener('appinstalled', () => { setTimeout(() => NK.pushNudge && NK.pushNudge(), 1500); });
  /** Cartão para ligar/desligar as notificações (usado em Notificações e Definições). */
  NK.pushCard = function () {
    const h = NK.h, box = h('div', { class: 'card col' });
    async function draw() {
      const st = await NK.push.status(); box.textContent = ''; box.style.display = '';
      const head = (t, d) => h('div', { class: 'row' }, h('span', { class: 'av', style: 'width:44px;height:44px;background:var(--s2);color:var(--o)' }, NK.icon('bell', 20)), h('div', { class: 'grow' }, h('div', { class: 'b' }, t), h('div', { class: 'sm mut' }, d)));
      const act = fn => async e => { const b = e.currentTarget; b.disabled = true; try { await fn(); } catch (x) { NK.toast(x.message, 'bad'); } draw(); };
      if (st === 'on') { box.appendChild(head('Notificações ligadas neste aparelho', 'Avisamos-te de novos seguidores, comentários, Lives e ganhos.')); box.appendChild(h('div', { class: 'row wrap' }, NK.btn('Enviar teste', 'sm', act(async () => { const r = await NK.push.test(); NK.toast(r.sent ? 'Notificação de teste enviada.' : 'Não foi possível enviar o teste.', r.sent ? 'ok' : 'bad'); })), NK.btn('Desligar', 'sm ghost', act(() => NK.push.disable())))); }
      else if (st === 'off') { box.appendChild(head('Recebe avisos mesmo com a app fechada', 'Novos seguidores, gostos, comentários, mensagens, Lives de quem segues e os teus ganhos.')); box.appendChild(NK.btn('Ativar notificações', 'pri', act(async () => { await NK.push.enable(); NK.toast('Notificações ligadas.', 'ok'); }), 'bell')); }
      else if (st === 'install') box.appendChild(head('Instala a Nikayia para receber notificações', 'No iPhone: toca em Partilhar, escolhe "Adicionar ao ecrã principal" e abre a Nikayia a partir do ícone.'));
      else if (st === 'blocked') box.appendChild(head('As notificações estão bloqueadas', 'Abre as definições do browser para este site e permite as notificações.'));
      else box.style.display = 'none';
    }
    draw(); return box;
  };
  /* Instalar a Nikayia no ecrã do telemóvel. No Android/Chrome o browser oferece a instalação (guardamos esse
     convite e mostramos o nosso botão); no iPhone não há convite, por isso explicamos os dois toques necessários. */
  let invite = null; const waiting = new Set();
  const canInstall = () => !standalone && !NK.config.DEMO && (!!invite || ios);
  const refresh = () => waiting.forEach(fn => { try { fn(); } catch (e) { /* ignora */ } });
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; refresh(); });
  window.addEventListener('appinstalled', () => { invite = null; refresh(); NK.toast('Nikayia instalada. Abre-a a partir do ícone no ecrã.', 'ok'); });
  /* Contagem de instalações (para a administração): um código aleatório por aparelho; avisa ao instalar e, uma vez por dia, quando a app abre instalada. */
  const devId = () => { try { let d = localStorage.getItem('nk_dev'); if (!d) { d = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12); localStorage.setItem('nk_dev', d); } return d; } catch (e) { return ''; } };
  const tell = ev => { if (NK.config.DEMO || !NK.api || !NK.api.installs) return; const d = devId(); if (d) NK.api.installs(ev, d).catch(() => {}); };
  window.addEventListener('appinstalled', () => tell('install'));
  if (standalone) { try { const day = new Date().toISOString().slice(0, 10); if (localStorage.getItem('nk_open') !== day) { localStorage.setItem('nk_open', day); setTimeout(() => tell('open'), 3000); } } catch (e) { setTimeout(() => tell('open'), 3000); } }
  NK.install = async function () {
    if (invite) { const ev = invite; invite = null; ev.prompt(); try { await ev.userChoice; } catch (e) { /* ignora */ } refresh(); return; }
    const h = NK.h; NK.modal('Instalar a Nikayia', h('div', { class: 'col' }, h('p', { class: 'mut' }, 'No iPhone a instalação faz-se pelo Safari, em dois toques:'), h('ol', { style: 'margin:0;padding-left:20px;display:grid;gap:8px' }, h('li', null, 'Toca no botão ', h('b', null, 'Partilhar'), ' (o quadrado com a seta para cima).'), h('li', null, 'Escolhe ', h('b', null, 'Adicionar ao ecrã principal'), ' e confirma em ', h('b', null, 'Adicionar'), '.')), h('p', { class: 'sm mut' }, 'Depois abre a Nikayia pelo ícone novo. Só assim o iPhone deixa receber notificações.')));
  };
  /** Botão pequeno para a barra do topo (só aparece no telemóvel, quando a app ainda não está instalada). */
  NK.installBtn = function () {
    const b = NK.h('button', { class: 'ib inst', type: 'button', 'aria-label': 'Instalar a app', onclick: () => NK.install() }, NK.icon('download', 22));
    const paint = () => { if (!b.isConnected && b._seen) { waiting.delete(paint); return; } b._seen = b._seen || b.isConnected; b.style.display = canInstall() ? '' : 'none'; }; waiting.add(paint); paint(); setTimeout(paint, 50); return b;
  };
  NK.installCard = function () {
    if (standalone || NK.config.DEMO) return null; const h = NK.h;
    const box = h('div', { class: 'card row between wrap' }, h('div', { class: 'row' }, h('span', { class: 'av', style: 'width:44px;height:44px;background:var(--s2);color:var(--o)' }, NK.icon('download', 20)), h('div', null, h('div', { class: 'b' }, 'Instalar a Nikayia'), h('div', { class: 'sm mut' }, 'Fica com o ícone no ecrã, abre mais depressa e recebe notificações.'))), NK.btn('Instalar', 'pri sm', () => NK.install()));
    const paint = () => { if (!box.isConnected && box._seen) { waiting.delete(paint); return; } box._seen = box._seen || box.isConnected; box.style.display = canInstall() ? '' : 'none'; }; waiting.add(paint); paint(); setTimeout(paint, 50); return box;
  };
  /* Botão flutuante "Instalar app": fica sempre à vista, no canto do ecrã, enquanto a app não estiver instalada
     (antes e depois de entrar na conta). A cruz esconde-o até a app ser aberta de novo. */
  function installFab() {
    if (standalone || NK.config.DEMO || document.getElementById('instfab')) return; const h = NK.h; let hidden = false; try { hidden = sessionStorage.getItem('nk_fab') === '0'; } catch (e) { hidden = false; }
    const fab = h('div', { id: 'instfab', class: 'instfab', role: 'region', 'aria-label': 'Instalar a app' },
      h('button', { class: 'go', type: 'button', onclick: () => NK.install() }, NK.icon('download', 20), h('span', null, 'Instalar app')),
      h('button', { class: 'no', type: 'button', 'aria-label': 'Esconder o botão de instalar', onclick: () => { hidden = true; try { sessionStorage.setItem('nk_fab', '0'); } catch (e) { /* sem armazenamento */ } paint(); } }, NK.icon('x', 14)));
    const paint = () => { fab.style.display = !hidden && canInstall() ? '' : 'none'; }; waiting.add(paint); document.body.appendChild(fab); paint();
  }
  /* Convite para instalar a app (pedido do dono, 26 Nov 2026): de vez em quando, a quem ainda não a instalou.
     Aparece ao fim de 40 s de uso, no máximo uma vez de 2 em 2 dias (nk_instn), nunca por cima de outra janela, Live, Story ou do Criar.
     Depois de instalar, o pedido das notificações aparece sozinho (appinstalled → NK.pushNudge). */
  NK.installNudge = function (force) {
    if (!canInstall() || !NK.user) return false; const h = NK.h;
    if (!force) { try { if (Date.now() - Number(localStorage.getItem('nk_instn') || 0) < 2 * 86400000) return false; } catch (e) { return false; }
      if (document.querySelector('.ov, .rvw, .sv, .lv, .cam') || /^#(criar|lives\/|chat)/.test(location.hash) || (NK.publishing)) return false; }
    try { localStorage.setItem('nk_instn', String(Date.now())); } catch (e) { /* sem armazenamento */ }
    const li = (ic, t) => h('li', null, NK.icon(ic, 18), h('span', null, t));
    const m = NK.modal('Instala a app Nikayia', h('div', { class: 'instn' }, h('img', { class: 'applogo', src: 'app-192.png', alt: '', width: 72, height: 72 }),
      h('p', { class: 'b', style: 'font-size:17px' }, 'Tem a Nikayia no ecrã do teu telemóvel'),
      h('ul', null, li('spark', 'Abre mais rápido e em ecrã inteiro, como uma app'), li('bell', 'Recebe avisos de seguidores, mensagens, Lives e ganhos'), li('download', 'Grátis, dois toques e quase não ocupa espaço')),
      NK.btn('Instalar agora', 'pri block', async () => { m.close(); await NK.install(); }, 'download'),
      h('button', { class: 'xs dim', type: 'button', style: 'text-decoration:underline;padding:6px', onclick: () => m.close() }, 'Agora não')));
    return true;
  };
  setInterval(() => { if (!document.hidden) NK.installNudge(); }, 40000);
  window.addEventListener('load', () => { ready().catch(() => {}); installFab(); });
})(window.NK);
/* Velocidade: o service worker (sw.js) guarda a estrutura da app no aparelho; regista-se logo ao abrir, não só quando se activam as notificações. */
if ('serviceWorker' in navigator && !(window.NK && NK.config && NK.config.DEMO)) window.addEventListener('load', () => { setTimeout(() => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {}), 1500); });
