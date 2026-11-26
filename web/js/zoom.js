/* Fotografias: janela da publicação no computador (NK.postModal), ecrã cheio com zoom (NK.lightbox) e
   gestos no feed do telemóvel (pinça por cima do ecrã, dois toques para gostar).

   Visualizador de fotografias em ecrã cheio (NK.lightbox).
   Computador: abre por clique; roda do rato ou botões +/− para ampliar; arrastar para mover; setas do teclado
   para passar; Esc fecha. Telemóvel: dois dedos para ampliar, dois toques para ampliar/reduzir, deslizar
   para o lado para passar as fotos e deslizar para baixo para fechar. O botão "voltar" do telemóvel também fecha. */
(function () {
  const h = NK.h, MAX = 5, DBL = 2.5;

  NK.lightbox = function (urls, start, opts) {
    opts = opts || {};
    urls = (urls || []).filter(Boolean); if (!urls.length || document.querySelector('.lbx')) return;
    let idx = Math.max(0, Math.min(urls.length - 1, start || 0)), s = 1, tx = 0, ty = 0, closed = false;
    const fcss = opts.filter || '', many = urls.length > 1;

    const strip = h('div', { class: 'lbs' });
    const slides = urls.map((u, i) => {
      const img = h('img', { src: i === idx ? u : '', 'data-src': u, alt: (opts.alt || 'Fotografia') + (many ? ' ' + (i + 1) + ' de ' + urls.length : ''), draggable: 'false', style: fcss ? 'filter:' + fcss : null });
      const sl = h('div', { class: 'lbi' }, img); sl._img = img; strip.appendChild(sl); return sl;
    });
    const cnt = h('span', { class: 'lbc', 'aria-live': 'polite' });
    const btn = (cls, label, icon, fn) => h('button', { type: 'button', class: 'lbb ' + cls, 'aria-label': label, title: label, onclick: e => { e.stopPropagation(); fn(); } }, icon);
    const bPrev = btn('lbp', 'Fotografia anterior', '\u2039', () => go(idx - 1)), bNext = btn('lbn', 'Fotografia seguinte', '\u203A', () => go(idx + 1));
    const bar = h('div', { class: 'lbt' }, cnt, h('span', { class: 'grow' }),
      btn('lbz', 'Reduzir', '\u2212', () => zoomTo(s / 1.6)), btn('lbz', 'Ampliar', '+', () => zoomTo(s * 1.6)),
      btn('lbx-x', 'Fechar', NK.icon('x', 22), () => close()));
    const dots = many ? h('div', { class: 'lbd', 'aria-hidden': 'true' }, urls.map(() => h('i'))) : null;
    const ov = h('div', { class: 'lbx', role: 'dialog', 'aria-modal': 'true', 'aria-label': many ? urls.length + ' fotografias' : 'Fotografia' }, strip, bar, many ? bPrev : null, many ? bNext : null, dots);

    const W = () => ov.clientWidth || window.innerWidth, H = () => ov.clientHeight || window.innerHeight;
    const cur = () => slides[idx]._img;
    function load(i) { const im = slides[i] && slides[i]._img; if (im && !im.getAttribute('src')) im.src = im.dataset.src; }
    function clamp() {
      const im = cur(), w = im.offsetWidth * s, hh = im.offsetHeight * s;
      const mx = Math.max(0, (w - W()) / 2), my = Math.max(0, (hh - H()) / 2);
      tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty));
    }
    function paintImg(anim) { const im = cur(); im.style.transition = anim ? 'transform .22s ease' : 'none'; im.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')'; ov.classList.toggle('zoomed', s > 1.01); }
    function paintStrip(dx, anim) { strip.style.transition = anim ? 'transform .28s cubic-bezier(.2,.8,.2,1)' : 'none'; strip.style.transform = 'translateX(' + (-idx * W() + (dx || 0)) + 'px)'; }
    function paintUi() {
      cnt.textContent = many ? (idx + 1) + ' / ' + urls.length : '';
      if (dots) [...dots.children].forEach((d, k) => d.classList.toggle('on', k === idx));
      bPrev.disabled = idx === 0; bNext.disabled = idx === urls.length - 1;
    }
    function reset(anim) { s = 1; tx = 0; ty = 0; paintImg(anim); }
    function go(i) {
      if (i < 0 || i >= urls.length) { paintStrip(0, true); return; }
      if (i !== idx) { reset(false); idx = i; }
      load(idx); load(idx + 1); load(idx - 1); paintStrip(0, true); paintUi();
    }
    // ampliar mantendo o ponto (px,py) — relativo ao centro do ecrã — no mesmo sítio
    function zoomAt(ns, px, py, anim) {
      ns = Math.max(1, Math.min(MAX, ns)); const k = ns / s;
      tx = px - (px - tx) * k; ty = py - (py - ty) * k; s = ns;
      if (s <= 1.01) { s = 1; tx = 0; ty = 0; } clamp(); paintImg(anim);
    }
    const zoomTo = ns => zoomAt(ns, 0, 0, true);
    const rel = (x, y) => { const r = ov.getBoundingClientRect(); return [x - r.left - r.width / 2, y - r.top - r.height / 2]; };

    /* Gestos com Pointer Events (rato, dedo e caneta) */
    const pts = new Map(); let g = null, lastTap = 0, lastTapXY = [0, 0], tapTimer = 0;
    const two = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
    ov.addEventListener('pointerdown', e => {
      if (e.target.closest('.lbb')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try { ov.setPointerCapture(e.pointerId); } catch (_) { /* nada */ }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) { const t = two(); g = { mode: 'pinch', d0: t.d, s0: s, x: t.x, y: t.y }; paintStrip(0, true); }
      else if (pts.size === 1) g = { mode: 'one', x0: e.clientX, y0: e.clientY, tx0: tx, ty0: ty, t0: Date.now(), dir: null, moved: false, onImg: !!e.target.closest('.lbi img') };
    });
    ov.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId) || !g) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (g.mode === 'pinch' && pts.size >= 2) {
        const t = two(), [px, py] = rel(t.x, t.y);
        tx += t.x - g.x; ty += t.y - g.y; g.x = t.x; g.y = t.y;           // mover com os dois dedos
        zoomAt(g.s0 * t.d / g.d0, px, py, false); return;
      }
      if (g.mode !== 'one') return;
      const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
      if (!g.moved && Math.hypot(dx, dy) > 6) g.moved = true;
      if (!g.moved) return;
      if (s > 1.01) { tx = g.tx0 + dx; ty = g.ty0 + dy; clamp(); paintImg(false); return; }   // mover a foto ampliada
      if (!g.dir) g.dir = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (g.dir === 'x') { const edge = (idx === 0 && dx > 0) || (idx === urls.length - 1 && dx < 0); paintStrip(edge ? dx / 3 : dx, false); }
      else if (dy > 0) { cur().style.transition = 'none'; cur().style.transform = 'translateY(' + dy + 'px) scale(' + Math.max(.8, 1 - dy / 1200) + ')'; ov.style.background = 'rgba(0,0,0,' + Math.max(.35, 1 - dy / 500) + ')'; }
    });
    const end = e => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
      if (!g) return;
      if (g.mode === 'pinch') { if (pts.size === 1) { const [p] = [...pts.values()]; g = { mode: 'one', x0: p.x, y0: p.y, tx0: tx, ty0: ty, t0: Date.now(), dir: null, moved: true, onImg: true }; } else { g = null; clamp(); paintImg(true); } return; }
      if (pts.size) return;
      const dx = e.clientX - g.x0, dy = e.clientY - g.y0, dt = Math.max(1, Date.now() - g.t0), was = g; g = null;
      if (!was.moved) { tap(e, was); return; }
      if (s > 1.01) return;
      if (was.dir === 'x') { const fast = Math.abs(dx) / dt > .45; if (dx < -W() * .18 || (fast && dx < -30)) go(idx + 1); else if (dx > W() * .18 || (fast && dx > 30)) go(idx - 1); else paintStrip(0, true); }
      else if (was.dir === 'y') { if (dy > 110 || (dy > 40 && dy / dt > .5)) close(); else { ov.style.background = ''; reset(true); } }
    };
    ov.addEventListener('pointerup', end); ov.addEventListener('pointercancel', end);
    function tap(e, was) {
      const now = Date.now(), near = Math.hypot(e.clientX - lastTapXY[0], e.clientY - lastTapXY[1]) < 40;
      if (now - lastTap < 300 && near) {                                     // dois toques / duplo clique
        clearTimeout(tapTimer); lastTap = 0;
        const [px, py] = rel(e.clientX, e.clientY);
        if (s > 1.01) reset(true); else zoomAt(DBL, px, py, true); return;
      }
      lastTap = now; lastTapXY = [e.clientX, e.clientY];
      // um toque fora da foto fecha (no computador); um toque na foto mostra/esconde os botões
      tapTimer = setTimeout(() => { if (closed) return; if (!was.onImg && s <= 1.01) close(); else ov.classList.toggle('bare'); }, 300);
    }
    ov.addEventListener('wheel', e => {
      e.preventDefault(); const [px, py] = rel(e.clientX, e.clientY);
      const k = Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0025));           // ctrlKey = gesto de pinça no trackpad
      zoomAt(s * k, px, py, false);
    }, { passive: false });
    ov.addEventListener('dragstart', e => e.preventDefault());

    const key = e => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      else if (e.key === 'ArrowRight') go(idx + 1); else if (e.key === 'ArrowLeft') go(idx - 1);
      else if (e.key === '+' || e.key === '=') zoomTo(s * 1.6); else if (e.key === '-') zoomTo(s / 1.6);
      else if (e.key === '0') reset(true);
    };
    const onResize = () => { reset(false); paintStrip(0, false); };
    // botão "voltar" do telemóvel fecha a foto em vez de sair da página
    let fromBack = false; const layer = NK.backLayer(() => { fromBack = true; close(); });

    function close() {
      if (closed) return; closed = true; clearTimeout(tapTimer);
      document.removeEventListener('keydown', key, true); window.removeEventListener('resize', onResize);
      ov.classList.add('out'); setTimeout(() => ov.remove(), 180);
      document.body.style.overflow = prevOverflow;
      if (!fromBack) layer.release();
      if (opts.onClose) opts.onClose(idx);
    }

    const prevOverflow = document.body.style.overflow;
    NK.stopSounds && NK.stopSounds();
    document.body.appendChild(ov); document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', key, true); window.addEventListener('resize', onResize);
    load(idx + 1); load(idx - 1); paintStrip(0, false); paintUi(); ov.focus && ov.setAttribute('tabindex', '-1'); ov.focus();
    return { close, go: i => go(i) };
  };
})();

(function () {
  const h = NK.h;
  const f = () => NK.fmt;
  /* Computador com rato e ecrã largo: janela da publicação. Telemóvel e tablet: ecrã cheio com zoom de dedos. */
  NK.isDesk = () => window.matchMedia('(hover:hover) and (pointer:fine) and (min-width: 900px)').matches;
  NK.photosOf = p => (p.gallery && p.gallery.length > 1 ? p.gallery : [p.mediaUrl]).filter(Boolean);
  NK.isPhotoPost = p => !!(p && p.mediaUrl && p.mediaKind !== 'video' && p.type !== 'video' && p.type !== 'reel' && p.type !== 'story');
  NK.openPhoto = function (p, i) {
    if (NK.isDesk()) return NK.postModal(p, i || 0);
    NK.lightbox(NK.photosOf(p), i || 0, { filter: NK.filterCss(p.filter), alt: p.title || 'Fotografia' });
  };
  NK.heartBurst = function (host) { const x = h('span', { class: 'burst' }, NK.icon('heart', 96)); host.appendChild(x); setTimeout(() => x.remove(), 750); };

  /* Um toque / dois toques no mesmo elemento: o toque simples espera 260 ms para ver se vem o segundo. */
  NK.photoTap = function (el, onSingle, onDouble) {
    let last = 0, timer = 0, x0 = 0, y0 = 0, moved = false, multi = 0;
    el.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; moved = false; if (e.isPrimary === false) multi = Date.now(); });
    el.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10) moved = true; });
    el.addEventListener('click', e => {
      if (e.target.closest('button, a, .sndpill') || moved || Date.now() - multi < 500 || el._pinched) return;
      const now = Date.now();
      if (onDouble && now - last < 280) { clearTimeout(timer); last = 0; onDouble(e); return; }
      last = now; clearTimeout(timer); timer = setTimeout(() => onSingle(e), onDouble ? 260 : 0);
    });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === el) onSingle(e); });
  };

  /* Pinça no feed do telemóvel, como no Instagram: com dois dedos a fotografia sai por cima de tudo, segue os dedos
     e, ao largar, volta ao lugar. Não muda nada na página. */
  NK.feedPinch = function (el) {
    const pts = new Map(); let st = null;
    const end = () => {
      if (!st) return; const { clone, back, img, r } = st; st = null; el._pinched = true; setTimeout(() => { el._pinched = false; }, 400);
      clone.style.transition = 'transform .25s cubic-bezier(.2,.8,.2,1)'; clone.style.transform = 'translate(0px,0px) scale(1)'; back.style.opacity = '0';
      setTimeout(() => { clone.remove(); back.remove(); img.style.visibility = ''; }, 260); void r;
    };
    el.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch') return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size !== 2 || st) return;
      const img = e.target.closest('img') || el.querySelector('img'); if (!img || !img.complete) return;
      const r = img.getBoundingClientRect(), [a, b] = [...pts.values()];
      const back = h('div', { class: 'pzb' }), clone = img.cloneNode(); clone.removeAttribute('loading'); clone.className = 'pzc';
      Object.assign(clone.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', transformOrigin: ((a.x + b.x) / 2 - r.left) + 'px ' + ((a.y + b.y) / 2 - r.top) + 'px' });
      document.body.appendChild(back); document.body.appendChild(clone); img.style.visibility = 'hidden';
      st = { clone, back, img, r, d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
    });
    el.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!st || pts.size < 2) return; e.preventDefault();
      const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), sc = Math.max(1, Math.min(4, d / st.d0));
      st.clone.style.transform = 'translate(' + ((a.x + b.x) / 2 - st.mx) + 'px,' + ((a.y + b.y) / 2 - st.my) + 'px) scale(' + sc + ')';
      st.back.style.opacity = String(Math.min(.85, (sc - 1) * .9));
    }, { passive: false });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) end(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', e => { if (e.pointerType === 'touch') up(e); });
  };

  /* Janela da publicação no computador, como no Instagram: fotografia à esquerda (com setas e pontos se houver várias),
     à direita o autor, o texto, os comentários, os botões e o campo para comentar. Setas por fora passam de publicação. */
  /* opts.all (botão de comentar no computador, 23 Nov): a janela abre para qualquer publicação — fotografia, vídeo,
     texto com fundo ou só texto — e as setas passam por todas as publicações da página. */
  NK.postModal = function (p, start, opts) {
    opts = opts || {};
    let ov = document.querySelector('.pmv'), list = [...document.querySelectorAll('article.post')].map(a => a._p).filter(x => x && (opts.all ? x.type !== 'story' : NK.isPhotoPost(x)));
    if (!list.some(x => x.id === p.id)) list = [p];
    let pi = list.findIndex(x => x.id === p.id), idx = start || 0, closed = false, cleanup = () => {};
    const first = pi;
    const prevOverflow = document.body.style.overflow;
    const bPrev = h('button', { type: 'button', class: 'pmo l', 'aria-label': 'Publicação anterior', onclick: () => show(pi - 1, 0) }, '‹');
    const bNext = h('button', { type: 'button', class: 'pmo r', 'aria-label': 'Publicação seguinte', onclick: () => show(pi + 1, 0) }, '›');
    const box = h('div', { class: 'pmd', role: 'dialog', 'aria-modal': 'true' });
    ov = h('div', { class: 'pmv', onclick: e => { if (e.target === ov) close(); } }, h('button', { type: 'button', class: 'pmx', 'aria-label': 'Fechar', onclick: () => close() }, NK.icon('x', 26)), bPrev, box, bNext);

    let go = () => {};
    function show(i, k) {
      if (i < 0 || i >= list.length) return; cleanup(); pi = i; idx = k || 0; const q = list[pi];
      bPrev.style.visibility = pi > 0 ? '' : 'hidden'; bNext.style.visibility = pi < list.length - 1 ? '' : 'hidden';
      box.textContent = ''; box.setAttribute('aria-label', 'Publicação de ' + ((q.owner && q.owner.name) || ''));
      const urls = NK.photosOf(q), fc = NK.filterCss(q.filter), o = q.owner || {};
      const photo = NK.isPhotoPost(q); let media = null;
      if (photo) {
      // fotografia
      const track = h('div', { class: 'pmt' }), dots = urls.length > 1 ? h('div', { class: 'pmdots', 'aria-hidden': 'true' }, urls.map(() => h('i'))) : null;
      urls.forEach((u, j) => track.appendChild(h('div', { class: 'pms1' }, h('img', { src: u, alt: (q.title || 'Fotografia') + (urls.length > 1 ? ' ' + (j + 1) + ' de ' + urls.length : ''), draggable: 'false', style: fc ? 'filter:' + fc : null }))));
      const iPrev = h('button', { type: 'button', class: 'pmi l', 'aria-label': 'Fotografia anterior', onclick: () => go(idx - 1) }, '‹'), iNext = h('button', { type: 'button', class: 'pmi r', 'aria-label': 'Fotografia seguinte', onclick: () => go(idx + 1) }, '›');
      media = h('div', { class: 'pmm' }, track, urls.length > 1 ? iPrev : null, urls.length > 1 ? iNext : null, dots,
        h('button', { type: 'button', class: 'pmz', title: 'Ampliar', 'aria-label': 'Ver em ecrã cheio com zoom', onclick: () => NK.lightbox(urls, idx, { filter: fc, alt: q.title || 'Fotografia', onClose: k2 => go(k2) }) }, NK.icon('search', 18)));
      go = j => { if (j < 0 || j >= urls.length) return; idx = j; track.style.transform = 'translateX(' + (-idx * 100) + '%)'; iPrev.style.visibility = idx > 0 ? '' : 'hidden'; iNext.style.visibility = idx < urls.length - 1 ? '' : 'hidden'; if (dots) [...dots.children].forEach((d, n) => d.classList.toggle('on', n === idx)); };
      go(idx);
      // largura da janela segue a forma da primeira fotografia (quadrada, vertical ou horizontal), como no Instagram
      const fit = () => { const im = track.querySelector('img'); if (!im || !im.naturalWidth) return; const H = box.clientHeight || Math.min(window.innerHeight * .92, 880), ar = im.naturalWidth / im.naturalHeight, avail = Math.min(1240, window.innerWidth - 144) - 400; box.style.width = Math.round(Math.max(360, Math.min(avail, H * ar)) + 400) + 'px'; };
      const im0 = track.querySelector('img'); if (im0.complete) fit(); else im0.addEventListener('load', fit, { once: true });
      } else {      // vídeo, Reel, texto com fundo: o mesmo leitor/cartão do feed; só texto: janela estreita sem lado esquerdo
        go = () => {}; const md = NK.media(q); if (md) { md._like = () => {}; media = h('div', { class: 'pmm pmany' }, md); }
        const H = Math.min(window.innerHeight * .92, 880), avail = Math.min(1240, window.innerWidth - 144) - 400, vert = q.type === 'reel';
        box.style.width = (md ? Math.round(Math.max(360, Math.min(avail, vert ? H * 9 / 16 : H))) + 400 : 560) + 'px';
      }
      box.classList.toggle('pmtext', !media);
      // lado direito
      const like = NK.likeBtn(q), save = NK.saveBtn(q), cmtN = h('span', null, f().compact(q.commentsCount || 0));
      const cm = NK.comments(q, n => { cmtN.textContent = f().compact(n); if (opts.onCount) opts.onCount(q, n); }), [cList, cReply, cForm] = [...cm.el.children];
      if (media && photo) media.addEventListener('dblclick', e => { if (e.target.closest('button')) return; like.like(); NK.heartBurst(media); });
      const openProf = () => { close(); NK.openProfile(q.mine ? null : o.id); };
      const follow = !q.mine && !NK.knownOn('fol:' + o.id, q.following) && !q.sponsored && o.id ? NK.followBtn(o, { camp: q.campaignId }) : null;
      const head = h('div', { class: 'pmh' }, h('button', { type: 'button', onclick: openProf, 'aria-label': 'Ver perfil de ' + (o.name || '') }, NK.avatar(q.mine ? NK.user : o, 38)),
        h('div', { class: 'grow', style: 'min-width:0' }, h('button', { type: 'button', class: 'trunc', style: 'display:block;max-width:100%;text-align:left', onclick: openProf }, NK.name(o)), q.sponsored ? h('span', { class: 'tag sp' }, 'Patrocinado') : h('div', { class: 'xs mut trunc' }, '@' + (o.handle || ''))), follow, q.mine ? NK.ownerMenu(q, false, { onDelete: () => { const a = [...document.querySelectorAll('article.post')].find(x => x._p === q); if (a) a.remove(); close(); }, onEdit: () => { capBox.textContent = ''; const c2 = capOf(); if (c2) capBox.appendChild(c2); const a = [...document.querySelectorAll('article.post')].find(x => x._p === q); if (a && a._refresh) a._refresh(); } }) : NK.reportBtn(q));
      const capOf = () => (q.title || q.text) ? h('div', { class: 'cmt pmcap' }, NK.avatar(q.mine ? NK.user : o, 30), h('div', { class: 'grow', style: 'min-width:0' },
        h('div', null, h('button', { type: 'button', class: 'b sm', onclick: openProf }, o.name || ''), ' ', h('span', { class: 'xs dim' }, f().ago(q.publishedAt) + (q.edited ? ' · editado' : ''))),
        q.title ? h('div', { class: 'b', style: 'margin:2px 0' }, q.title) : null, q.text ? h('div', { style: 'overflow-wrap:anywhere;white-space:pre-wrap' }, NK.linkify(q.text)) : null)) : null;
      const capBox = h('div', { style: 'display:contents' }, capOf());
      const body = h('div', { class: 'pmb' }, capBox, cList);
      const acts = h('div', { class: 'pma' }, like.el, h('button', { class: 'act', 'aria-label': 'Comentar', onclick: () => cm.focus() }, NK.icon('chat'), cmtN),
        q.processing || (q.owner && q.owner.private) ? null : NK.repostBtn(q), h('button', { class: 'act', 'aria-label': 'Enviar por Direct', title: 'Enviar por Direct', onclick: () => NK.sendDirect(q) }, NK.icon('send')),
        h('button', { class: 'act', 'aria-label': 'Partilhar', onclick: () => NK.share(q) }, NK.icon('share')), h('span', { class: 'grow' }), save);
      const meta = h('div', { class: 'pmmeta xs mut' }, q.totalViews ? f().compact(q.totalViews) + ' visualizações · ' : '', f().ago(q.publishedAt));
      const side = h('div', { class: 'pmr' }, head, body, h('div', { class: 'pmf' }, acts, meta, cReply, cForm));
      if (media) box.appendChild(media); box.appendChild(side);
      cm.load(); if (opts.all && pi === first) setTimeout(() => cm.focus(), 80);
      cleanup = () => { if (media) media.querySelectorAll('video').forEach(v => { try { v.pause(); } catch (e) { /* nada */ } }); };
    }

    const key = e => {
      if (document.querySelector('.lbx') || document.querySelector('.ov')) return;
      const typing = /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '');
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (typing) return;
      const n = NK.photosOf(list[pi]).length;
      if (e.key === 'ArrowRight') { if (idx < n - 1) go(idx + 1); else show(pi + 1, 0); }
      else if (e.key === 'ArrowLeft') { if (idx > 0) go(idx - 1); else if (pi > 0) show(pi - 1, NK.photosOf(list[pi - 1]).length - 1); }
    };
    let fromBack = false; const layer = NK.backLayer(() => { fromBack = true; close(); });
    function close() {
      if (closed) return; closed = true; cleanup();
      document.removeEventListener('keydown', key); window.removeEventListener('resize', onResize);
      ov.classList.add('out'); setTimeout(() => ov.remove(), 160); document.body.style.overflow = prevOverflow;
      if (!fromBack) layer.release();
    }
    NK.stopSounds && NK.stopSounds();
    const onResize = () => { const im = box.querySelector('.pms1 img'); if (im && im.naturalWidth) { box.style.width = ''; const H = box.clientHeight, ar = im.naturalWidth / im.naturalHeight, avail = Math.min(1240, window.innerWidth - 144) - 400; box.style.width = Math.round(Math.max(360, Math.min(avail, H * ar)) + 400) + 'px'; } };
    window.addEventListener('resize', onResize);
    document.body.appendChild(ov); document.body.style.overflow = 'hidden'; document.addEventListener('keydown', key);
    show(pi, idx);
    return { close };
  };
})();
