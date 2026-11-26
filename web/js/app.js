/* Nikayia — arranque, navegação e moldura da app. */
(function (NK) {
  const h = NK.h; NK.pages = {}; NK.state = { promote: null, profile: null };
  const NAV = [
    ['feed', 'Início', 'home'], ['reels', 'Reels', 'reels'], ['descobrir', 'Encontrar perfis', 'search'], ['lives', 'Lives', 'live'], ['mensagens', 'Mensagens', 'send'], ['grupos', 'Grupos', 'user'], ['notificacoes', 'Notificações', 'bell'], ['perfil', 'Perfil', 'user'],
    ['-', 'Criador'], ['musica', 'Música', 'music'], ['monetizacao', 'Monetização', 'coin'], ['afiliados', 'Afiliados', 'share'], ['publicidade', 'Publicidade', 'mega'], ['assistente', 'Assistente IA', 'spark'], ['membros', 'Membros e selos', 'crown'],
    ['-', 'Conta'], ['interesses', 'Personalizar feed', 'sliders'], ['definicoes', 'Definições', 'gear']
  ];
  const TAB = [['feed', 'Início', 'home'], ['reels', 'Reels', 'reels'], ['criar', 'Criar', 'plus'], ['monetizacao', 'Ganhos', 'coin'], ['mais', 'Mais', 'more']];
  const HIDDEN = ['criar', 'promover', 'mais'];
  let cleanup = null, unread = 0, chatsUnread = 0;

  /* Actualização automática: quando o servidor tem uma versão nova (depois de uma publicação), a app recarrega sozinha
     ao voltar a ser aberta (depois de pelo menos 20 s em segundo plano) ou quando a pessoa toca em "Actualizar".
     Nunca recarrega a meio de uma Live, de uma janela aberta, do Criar ou de uma mensagem por enviar. */
  (function () {
    if (/[?&]u=\d+/.test(location.search)) try { history.replaceState(history.state, '', location.pathname + location.hash); } catch (e) { /* nada */ }
    const mine = (document.querySelector('meta[name="nk-version"]') || {}).content; if (!mine) return;
    let fresh = false, hiddenAt = 0, bar = null;
    const busy = () => !!NK.publishing || !!document.querySelector('.lv, .modal, .welc') || /^#(criar|chat\/)/.test(location.hash) || [...document.querySelectorAll('textarea, input.in')].some(x => x.value && x.value.trim() && x.type !== 'search');
    const banner = () => { if (bar) return; bar = NK.h('div', { class: 'updbar', role: 'status' }, NK.h('span', null, 'Há uma versão nova da Nikayia.'), NK.h('button', { type: 'button', class: 'btn sm pri', onclick: () => reload() }, 'Actualizar')); document.body.appendChild(bar); };
    // recarregar sem cache: o endereço muda (?u=…), por isso nem o browser nem o service worker devolvem a página antiga
    const reload = () => { try { navigator.serviceWorker && navigator.serviceWorker.getRegistration && navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {}); } catch (e) { /* nada */ } location.replace(location.pathname + '?u=' + Date.now() + location.hash); };
    const check = first => fetch((NK.config.API_URL || '') + '/v1/config', { cache: 'no-store' }).then(r => r.json()).then(c => {
      if (!(c && c.version && c.version !== mine)) return; fresh = true;
      // logo ao abrir, com uma versão velha: recarrega sozinha uma vez por versão (sem perguntar), se a pessoa ainda não está a fazer nada
      let tried = ''; try { tried = sessionStorage.getItem('nk_upd') || ''; } catch (e) { tried = ''; }
      if (first && tried !== c.version && !busy()) { try { sessionStorage.setItem('nk_upd', c.version); } catch (e) { /* nada */ } return reload(); }
      banner();
    }).catch(() => {});
    document.addEventListener('visibilitychange', () => { if (document.hidden) { hiddenAt = Date.now(); return; } if (fresh && hiddenAt && Date.now() - hiddenAt > 20000 && !busy()) return reload(); check(); });
    setInterval(() => { if (!document.hidden) check(); }, 5 * 60000); setTimeout(() => check(true), 1500);
  })();
  NK.go = (route) => { if (location.hash === '#' + route) render(); else location.hash = route; };
  NK.promote = (content) => { NK.state.promote = content; NK.go('promover'); };
  NK.openProfile = (id) => { NK.state.profile = null; NK.go(id ? 'perfil/' + encodeURIComponent(id) : 'perfil'); };      // cada perfil tem o seu endereço (#perfil/<id>); #perfil é sempre o meu
  // #perfil → página "perfil"; #p/abc123 → página "p" com NK.state.param = "abc123" (link de uma publicação)
  const route = () => { const [r, ...rest] = location.hash.replace('#', '').split('/'); NK.state.param = rest.join('/') || null; return NK.pages[r] ? r : 'feed'; };

  function shell() {
    const app = document.getElementById('app'); app.className = ''; app.textContent = '';
    const nav = h('nav', { class: 'nav', 'aria-label': 'Menu principal' });
    NAV.forEach(([r, label, ic]) => nav.appendChild(r === '-' ? h('div', null, h('div', { class: 'sep' }), h('div', { class: 'lbl' }, label)) : h('a', { href: '#' + r, 'data-r': r, class: r === 'monetizacao' ? 'hl' : null }, NK.icon(ic), label, r === 'notificacoes' ? h('span', { class: 'badge', id: 'nb', style: 'display:none' }) : r === 'mensagens' ? h('span', { class: 'badge', id: 'cb', style: 'display:none' }) : null)));
    if (NK.user.isAdmin) nav.appendChild(h('a', { href: 'admin.html', class: 'adm' }, NK.icon('shield'), 'Administração'));      // só para as contas dos donos
    const logo = h('a', { class: 'logo', href: '#feed' }); logo.innerHTML = NK.logoSvg + '<span>nikayia</span>';
    const sp = NK.earnPill ? NK.earnPill() : null; if (sp) { sp.classList.add('sidepill'); sp.insertBefore(h('span', { class: 'grow sl' }, 'Monetização'), sp.lastChild); }
    app.appendChild(h('aside', { class: 'side' }, logo, NK.btn('Criar', 'pri block', () => NK.go('criar'), 'plus'), sp, h('div', { style: 'height:8px' }), nav,
      h('a', { class: 'me', href: '#perfil', onclick: () => { NK.state.profile = null; } }, NK.avatar(NK.user, 38), h('div', { class: 'grow' }, h('div', { class: 'b trunc' }, NK.user.name), h('div', { class: 'xs mut trunc' }, '@' + NK.user.handle)))));
    const tl = h('a', { class: 'logo', href: '#feed', 'aria-label': 'Nikayia, início' }); tl.innerHTML = NK.logoSvg + '<span>nikayia</span>';
    const top = h('header', { class: 'topbar' }, tl, h('div', { class: 'row', style: 'gap:0' }, NK.earnPill ? NK.earnPill() : null, h('a', { class: 'ib', href: '#descobrir', 'aria-label': 'Descobrir' }, NK.icon('search', 23)), h('a', { class: 'ib', href: '#mensagens', 'aria-label': 'Mensagens' }, NK.icon('send', 22), h('span', { class: 'dot', id: 'cd', style: 'display:none' })), h('a', { class: 'ib', href: '#notificacoes', 'aria-label': 'Notificações' }, NK.icon('bell', 23), h('span', { class: 'dot', id: 'nd', style: 'display:none' }))));
    const main = h('main', null, top, NK.config.DEMO ? h('div', { class: 'demo-bar' }, 'Dados de exemplo — a app ainda não está ligada ao servidor.') : null, h('div', { id: 'view' }));
    app.appendChild(main);
    const tb = h('nav', { class: 'tabbar', 'aria-label': 'Navegação' });
    TAB.forEach(([r, label, ic]) => tb.appendChild(h('a', { href: '#' + r, 'data-r': r, class: r === 'criar' ? 'plus' : r === 'monetizacao' ? 'earn' : '', 'aria-label': label, onclick: () => { NK.tick(); if (location.hash === '#' + r) { window.scrollTo({ top: 0, behavior: 'smooth' }); } } }, NK.icon(ic, r === 'criar' ? 24 : 22), h('span', null, label))));
    app.appendChild(tb);
    poll(true); clearInterval(pollT); pollT = setInterval(() => { if (!document.hidden) poll(); }, 15000);
    const ib = NK.installBtn && NK.installBtn(); if (ib) top.lastChild.insertBefore(ib, top.lastChild.firstChild);
  }
  /* Notificações quase em tempo real: de 15 em 15 segundos (e ao voltar à app) pergunta-se ao servidor quantas há por ler.
     Quando chega uma nova, o sino actualiza-se e aparece um aviso no ecrã. */
  let pollT = null, pollBusy = false;
  async function poll(first) {
    if (!NK.user || pollBusy) return; pollBusy = true;
    try { const r = await NK.api.unread(); if (!first && r.unread > unread && r.last) { NK.toast(r.last.text); try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch (e) { /* sem vibração neste aparelho */ } if (location.hash === '#notificacoes') render(); } unread = r.unread; const inChat = /^#(chat\/|mensagens)/.test(location.hash); if (!first && (r.chats || 0) > chatsUnread && !inChat) NK.toast('Tens uma mensagem nova.'); chatsUnread = r.chats || 0; badge(); }
    catch (e) { /* tenta de novo no próximo ciclo */ } finally { pollBusy = false; }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
  function badge() { const b = document.getElementById('nb'), d = document.getElementById('nd'); if (b) { b.textContent = unread; b.style.display = unread ? '' : 'none'; } if (d) d.style.display = unread ? '' : 'none'; const cb = document.getElementById('cb'), cd = document.getElementById('cd'); if (cb) { cb.textContent = chatsUnread; cb.style.display = chatsUnread ? '' : 'none'; } if (cd) cd.style.display = chatsUnread ? '' : 'none'; }
  NK.clearUnread = () => { unread = 0; badge(); };

  async function render() {
    if (!NK.user) return;
    const r = route(), view = document.getElementById('view');
    if (cleanup) { try { cleanup(); } catch (e) { /* ignora */ } cleanup = null; } if (NK.stopSounds) NK.stopSounds();
    document.body.classList.toggle('inchat', r === 'chat');
    document.querySelectorAll('[data-r]').forEach(a => a.classList.toggle('on', a.getAttribute('data-r') === r || (r === 'chat' && a.getAttribute('data-r') === 'mensagens') || (a.getAttribute('data-r') === 'mais' && !TAB.some(t => t[0] === r) && r !== 'mais')));
    // Como numa app nativa: ao voltar, a página volta ao sítio onde estava; ao avançar entra da direita, ao voltar da
    // esquerda, e entre os separadores de baixo só aparece (sem deslizar).
    // cada entrada do histórico leva um número (nkIdx): número menor = a pessoa voltou atrás
    const key = location.hash || '#feed', st0 = history.state || {}; let idx = st0.nkIdx;
    if (idx == null) { idx = ++nav.max; try { history.replaceState(Object.assign({}, st0, { nkIdx: idx }), ''); sessionStorage.setItem('nk_navmax', String(nav.max)); } catch (e) { /* sem histórico */ } }
    const back = nav.idx != null && idx < nav.idx;
    if (NK.lockReset && !document.querySelector('#modal-root .ov:not(.out)')) NK.lockReset();
    if (nav.idx != null) { nav.mem.set(nav.idx, window.scrollY); if (nav.mem.size > 60) nav.mem.delete(nav.mem.keys().next().value); }
    const tabSwitch = TAB.some(t => t[0] === r) && TAB.some(t => '#' + t[0] === nav.cur), anim = !nav.cur ? '' : NK.navAnim ? NK.navAnim : tabSwitch ? 'pgfade' : back ? 'pgback' : 'pgfwd'; NK.navAnim = ''; nav.cur = key; nav.idx = idx; nav.max = Math.max(nav.max, idx);
    view.querySelectorAll('video,audio').forEach(m => { try { m.pause(); } catch (e) { /* ignora */ } }); if (NK.stopSounds) NK.stopSounds();      // nada continua a tocar na página anterior
    view.textContent = ''; window.scrollTo(0, 0);
    const root = h('div', { class: 'page' + (anim && !reduced() ? ' ' + anim : '') }); view.appendChild(root);
    const restore = back ? nav.mem.get(idx) || 0 : 0;
    const sk = h('div', { class: 'page', 'aria-hidden': 'true' }, h('div', { class: 'sk', style: 'height:70px;margin-bottom:14px' }), h('div', { class: 'sk', style: 'height:280px;margin-bottom:14px' }), h('div', { class: 'sk', style: 'height:180px' })); const skT = setTimeout(() => { if (!root.childElementCount) view.appendChild(sk); }, 180);
    const mine = root;
    try { cleanup = (await NK.pages[r](root)) || null; clearTimeout(skT); sk.remove(); if (mine !== root) return; if (restore) { window.scrollTo(0, restore); setTimeout(() => { if (Math.abs(window.scrollY - restore) > 40) window.scrollTo(0, restore); }, 350); } }
    catch (e) { clearTimeout(skT); sk.remove(); root.textContent = ''; root.appendChild(NK.empty('Não foi possível carregar esta página. ' + (e.message || ''), NK.btn('Tentar de novo', '', render))); }
  }
  NK.render = render;
  const nav = { mem: new Map(), cur: '', idx: null, max: (() => { try { return +sessionStorage.getItem('nk_navmax') || 0; } catch (e) { return 0; } })() };
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = () => window.matchMedia('(max-width:820px)').matches;

  /* Gestos de app nativa no telemóvel:
     1) puxar para baixo no topo da página actualiza (feed, notificações, mensagens, perfil, Descobrir, grupos, ganhos);
     2) deslizar do bordo esquerdo para a direita volta atrás (como no iPhone), fora dos separadores de baixo;
     3) a barra de cima esconde-se ao descer e volta ao subir, para dar mais espaço ao conteúdo. */
  (function () {
    const PTR = ['feed', 'notificacoes', 'mensagens', 'perfil', 'descobrir', 'grupos', 'monetizacao', 'lives', 'pedidos'];
    const ind = h('div', { class: 'ptr', 'aria-hidden': 'true' }, h('span', { class: 'ptrs' }, NK.icon('repost', 18)));
    let t0 = null, x0 = 0, y0 = 0, mode = '', dist = 0, busy = false;
    const blocked = el => !!(el.closest && el.closest('.ov,.lbx,.pmv,.sv,.lv,.gtrack,.rv,.rl,.reels,input,textarea,select,.chatwrap .msgsbox,[data-noswipe]'));
    document.addEventListener('touchstart', e => {
      if (!mobile() || e.touches.length !== 1 || !NK.user || busy || blocked(e.target)) { t0 = null; return; }
      const p = e.touches[0]; t0 = Date.now(); x0 = p.clientX; y0 = p.clientY; dist = 0;
      mode = x0 < 24 && !TAB.some(t => t[0] === route()) && history.length > 1 ? 'edge' : window.scrollY <= 0 && PTR.includes(route()) ? 'ptr' : '';
    }, { passive: true });
    document.addEventListener('touchmove', e => {
      if (t0 == null || !mode) return; const p = e.touches[0], dx = p.clientX - x0, dy = p.clientY - y0;
      if (mode === 'edge') { if (Math.abs(dy) > Math.abs(dx) && dist < 10) { mode = ''; return; } dist = Math.max(0, dx); const v = document.getElementById('view'); if (v) { v.style.transition = 'none'; v.style.transform = 'translateX(' + Math.min(dist * .85, window.innerWidth) + 'px)'; v.style.boxShadow = '-12px 0 30px rgba(0,0,0,.35)'; } return; }
      if (mode === 'ptr') { if (dy < 0 || window.scrollY > 0 || Math.abs(dx) > Math.abs(dy)) { if (dist < 6) mode = ''; return; } dist = Math.min(110, dy * .5); if (!ind.isConnected) document.body.appendChild(ind); ind.style.transform = 'translate(-50%,' + dist + 'px)'; ind.style.opacity = String(Math.min(1, dist / 60)); ind.firstChild.style.transform = 'rotate(' + dist * 4 + 'deg)'; ind.classList.toggle('ready', dist >= 64); }
    }, { passive: true });
    document.addEventListener('touchend', () => {
      if (t0 == null || !mode) { t0 = null; return; } const m = mode; t0 = null; mode = '';
      if (m === 'edge') { const v = document.getElementById('view'); if (!v) return; v.style.transition = 'transform .22s ease'; if (dist > 90) { v.style.transform = 'translateX(100%)'; NK.tick(); setTimeout(() => { v.style.transition = ''; v.style.transform = ''; v.style.boxShadow = ''; history.back(); }, 180); } else { v.style.transform = ''; setTimeout(() => { v.style.transition = ''; v.style.boxShadow = ''; }, 230); } return; }
      if (m === 'ptr') { if (dist >= 64) { busy = true; NK.tick(12); ind.classList.add('spin'); ind.style.transform = 'translate(-50%,56px)'; if (NK.apiCacheClear) NK.apiCacheClear(); Promise.resolve(render()).finally(() => { setTimeout(() => { ind.classList.remove('spin', 'ready'); ind.style.opacity = '0'; ind.style.transform = 'translate(-50%,0)'; busy = false; }, 250); }); } else { ind.style.opacity = '0'; ind.style.transform = 'translate(-50%,0)'; } }
    }, { passive: true });
    let lastY = 0, ticking = false;
    window.addEventListener('scroll', () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; const y = window.scrollY, top = document.querySelector('.topbar'); if (!top || !mobile()) return; if (y > 80 && y > lastY + 6) top.classList.add('hid'); else if (y < lastY - 6 || y < 60) top.classList.remove('hid'); lastY = y; }); }, { passive: true });
  })();

  /* Toque imediato no telemóvel (pedido do dono: "muito sensível ao dedo, tudo muito rápido"):
     1) no instante em que o dedo toca num botão ou ligação, ele escurece (classe .tp), sem esperar pelo fim do toque;
     2) ao tocar num separador ou numa ligação do menu, os dados dessa página começam a ser pedidos logo, antes de o dedo levantar;
        quando a página abre, a resposta já vem a caminho (ou já chegou). */
  (function () {
    const WARM = { reels: () => NK.api.reels(), notificacoes: () => NK.api.notifications(), mensagens: () => NK.api.chats(), monetizacao: () => NK.api.monetization(), lives: () => NK.api.lives(), perfil: () => NK.api.profile('me'), descobrir: () => NK.api.discover('') };
    NK.warm = r => { try { const f = WARM[r]; if (f && NK.user && route() !== r) { const p = f(); if (p && p.catch) p.catch(() => {}); } } catch (e) { /* só adianta trabalho; nunca falha */ } };
    let cur = null, px = 0, py = 0; const off = () => { if (cur) { cur.classList.remove('tp'); cur = null; } };
    document.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return; off();
      const el = e.target.closest && e.target.closest('button,a,[role="button"],.act,.chip,.story,.chatrow,.lprow'); if (!el || el.disabled) return;
      const a = el.closest('a[href^="#"]'); if (a) NK.warm((a.getAttribute('href') || '').slice(1).split('/')[0]);
      if (el.offsetWidth > 260 || el.offsetHeight > 120 || el.closest('.sv,.lbx,.rv,.media')) return;      // zonas grandes (vídeo, Story) não escurecem
      cur = el; px = e.clientX; py = e.clientY; el.classList.add('tp');
    }, { passive: true, capture: true });
    document.addEventListener('pointermove', e => { if (cur && (Math.abs(e.clientX - px) > 10 || Math.abs(e.clientY - py) > 10)) off(); }, { passive: true, capture: true });
    ['pointerup', 'pointercancel', 'scroll'].forEach(ev => window.addEventListener(ev, () => { if (cur) { const c = cur; cur = null; setTimeout(() => c.classList.remove('tp'), ev === 'pointerup' ? 90 : 0); } }, { passive: true, capture: true }));
  })();

  /* Deslizar para os lados no feed, como no Instagram (pedido do dono):
     · da direita para a esquerda → Reels;
     · da esquerda para a direita → Criar (Reels, Story, Postagem, Live);
     · na página Criar, da direita para a esquerda volta ao feed.
     A página acompanha o dedo; larga-se depois de 38 px (ou com um gesto rápido de 16 px) para mudar. Não actua dentro de filas que
     deslizam para o lado (Stories, fila de Reels, galerias), nem com janelas, vídeos em ecrã inteiro ou campos de texto abertos. */
  (function () {
    const stop = el => !!(el.closest && el.closest('.ov,.lbx,.pmv,.sv,.lv,.gtrack,.rv,.rl,.reels,.fbub,.csheet,input,textarea,select,[contenteditable],[data-noswipe]'));
    const sideScroll = el => { for (let n = el; n && n !== document.body && n.id !== 'view'; n = n.parentElement) { const o = getComputedStyle(n).overflowX; if (o === 'auto' || o === 'scroll') return true; } return false; };      // qualquer fila feita para deslizar para o lado, mesmo com poucos itens
    let x0 = 0, y0 = 0, t0 = 0, on = false, dec = '', dx = 0, r0 = '';
    const view = () => document.getElementById('view');
    const reset = quick => { const v = view(); if (!v) return; v.style.transition = quick ? '' : 'transform .2s ease, opacity .2s ease'; v.style.transform = ''; v.style.opacity = ''; if (!quick) setTimeout(() => { v.style.transition = ''; }, 220); };
    document.addEventListener('touchstart', e => {
      on = false; dec = ''; dx = 0; r0 = route();
      if (!mobile() || !NK.user || e.touches.length !== 1 || (r0 !== 'feed' && r0 !== 'criar') || document.querySelector('#modal-root .ov:not(.out)') || stop(e.target) || sideScroll(e.target)) return;
      const p = e.touches[0]; if (p.clientX < 24 || p.clientX > window.innerWidth - 16) return;      // os bordos ficam para os gestos do próprio telemóvel
      x0 = p.clientX; y0 = p.clientY; t0 = Date.now(); on = true;
    }, { passive: true });
    document.addEventListener('touchmove', e => {
      if (!on) return; if (e.touches.length !== 1) { on = false; reset(true); return; }
      const p = e.touches[0], mx = p.clientX - x0, my = p.clientY - y0;
      if (!dec) { if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx) * 1.1) { on = false; return; } if (Math.abs(mx) < 7 || Math.abs(mx) < Math.abs(my) * 1.15) return; dec = 'h'; }
      if (r0 === 'criar' && mx > 0) { dx = 0; return; }
      dx = mx; const v = view(); if (v) { v.style.transition = 'none'; v.style.transform = 'translateX(' + Math.round(dx * 0.9) + 'px)'; v.style.opacity = String(Math.max(0.5, 1 - Math.abs(dx) / 520)); }
    }, { passive: true });
    const end = () => {
      if (!on) return; on = false; if (dec !== 'h') return;
      const fast = Date.now() - t0 < 320 && Math.abs(dx) > 16, go = Math.abs(dx) > 38 || fast;      // muito sensível (pedido do dono): 38 px, ou um toque rápido de 16 px
      if (!go) return reset(false);
      const to = r0 === 'criar' ? 'feed' : dx < 0 ? 'reels' : 'criar', v = view();
      NK.tick(); NK.navAnim = to === 'criar' ? 'pgback' : 'pgfwd';
      if (v) { v.style.transition = 'transform .14s ease-in, opacity .14s ease-in'; v.style.transform = 'translateX(' + (dx < 0 ? -60 : 60) + '%)'; v.style.opacity = '0'; }
      setTimeout(() => { reset(true); NK.go(to); }, 130);
    };
    document.addEventListener('touchend', end, { passive: true }); document.addEventListener('touchcancel', () => { if (on) { on = false; reset(false); } }, { passive: true });
  })();

  /* Página de uma publicação, aberta por um link partilhado (#p/<id>). */
  NK.pages.p = async function (root) {
    root.classList.add('narrow'); const id = NK.state.param;
    root.appendChild(h('div', { class: 'page-h' }, h('a', { class: 'btn ghost sm', href: '#feed' }, 'Voltar ao início')));
    if (!id) { root.appendChild(NK.empty('Esta publicação já não existe.')); return; }
    let p; try { p = await NK.api.post(id); } catch (x) { root.appendChild(NK.empty(x.message, NK.btn('Ir para o início', 'pri', () => NK.go('feed')))); return; }
    const list = h('div'); list.appendChild(NK.postCard(p)); root.appendChild(list);
    const w = NK.watch(list), a = NK.autoplay ? NK.autoplay(list) : null; return () => { if (w) w(); if (a) a(); };
  };

  NK.pages.mais = function (root) {
    root.classList.add('narrow');
    root.appendChild(h('div', { class: 'page-h' }, h('h1', null, 'Mais')));
    const list = h('div', { class: 'card nav' });
    NAV.filter(x => x[0] !== '-' && !TAB.some(t => t[0] === x[0])).forEach(([r, label, ic]) => list.appendChild(h('a', { href: '#' + r }, NK.icon(ic), label)));
    if (NK.user.isAdmin) list.appendChild(h('a', { href: 'admin.html' }, NK.icon('shield'), 'Administração'));
    root.appendChild(list);
    const ic = NK.installCard && NK.installCard(); if (ic) { ic.style.marginTop = '16px'; root.appendChild(ic); }
    if (NK.consent) root.appendChild(NK.consent.links());
  };

  NK.enter = function (user, fresh) { if (user && user.emailVerified === false && NK.pages.verify) return NK.pages.verify(user, fresh); NK.user = user; shell(); setTimeout(() => Promise.resolve(NK.welcome ? NK.welcome() : null).catch(() => {}).then(() => { if (NK.pushNudge) NK.pushNudge(); }), 400); /* primeiro as boas-vindas (contas novas), depois o pedido das notificações */ if (!location.hash || HIDDEN.includes(route()) && !NK.pages[route()]) location.hash = 'feed'; render(); };
  NK.exit = async function () { clearInterval(pollT); if (NK.push && NK.push.signOut) await Promise.race([NK.push.signOut(), new Promise(r => setTimeout(r, 2500))]); await NK.api.logout(); NK.user = null; location.hash = ''; NK.pages.auth(); };

  // "Perfil" no menu abre sempre o MEU perfil, mesmo que eu esteja a ver o perfil de outra pessoa.
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href="#perfil"]'); if (a) { e.preventDefault(); NK.openProfile(null); } });
  window.addEventListener('hashchange', render);
  window.addEventListener('DOMContentLoaded', async () => {
    let u = null;
    if (NK.hasSession()) { try { u = await NK.api.me(); } catch (e) { u = null; } }
    /* Sem conta: primeiro a montra (ver antes de entrar). Quem chega por um convite (?ref=) vai directo ao registo. */
    u ? NK.enter(u) : (NK.guest && !NK.config.DEMO && !(NK.refCode && NK.refCode()) ? NK.guest() : NK.pages.auth());
  });
})(window.NK);
