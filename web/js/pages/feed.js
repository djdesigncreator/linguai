(function (NK) {
  const h = NK.h, f = NK.fmt;

  /* Gostar, guardar e seguir respondem no instante do toque: o ecrã muda logo e o pedido segue em segundo plano.
     Se o pedido falhar, o botão volta atrás e aparece um aviso. Todos os botões do mesmo conteúdo ou da mesma
     pessoa mudam juntos, e toques repetidos nunca enviam o mesmo pedido duas vezes. */
  const reg = new Map();
  /* O que a pessoa acabou de fazer neste aparelho (seguir, gostar, guardar) manda sobre dados mais antigos: o feed guardado no
     telemóvel, as publicações que voltam a aparecer no feed sem fim e as listas guardadas uns segundos podem ainda dizer
     "não segues". Sem isto, aparecia "Seguir" em quem a pessoa já seguia. Fica guardado 12 horas (últimas 400 acções). */
  const KN = 'nk_known', KN_MS = 12 * 3600e3; let known = {};
  try { known = JSON.parse(localStorage.getItem(KN) || '{}') || {}; } catch (e) { known = {}; }
  const uk = key => ((NK.user && NK.user.id) || '') + '|' + key;      // por conta: outra conta no mesmo aparelho não herda nada
  const knownOf = key => { const k = known[uk(key)]; return k && Date.now() - k.at < KN_MS ? k : null; };
  function mark(key, on) { known[uk(key)] = { on: !!on, at: Date.now() }; const ks = Object.keys(known); if (ks.length > 400) ks.sort((a, b) => known[a].at - known[b].at).slice(0, ks.length - 400).forEach(k => delete known[k]); try { localStorage.setItem(KN, JSON.stringify(known)); } catch (e) { /* sem armazenamento */ } }
  NK.knownOn = (key, on) => { const k = knownOf(key); return k ? k.on : !!on; };
  NK.markKnown = (key, on) => { mark(key, on); const s = reg.get(key); if (s && !s.busy) { s.on = s.want = s.okOn = !!on; paint(s, false); } };
  function shared(key, on, n) {
    let s = reg.get(key);
    if (!s) { if (reg.size > 3000) reg.forEach((v, k) => { if (!v.busy) reg.delete(k); }); reg.set(key, s = { painters: new Set(), busy: false, key }); }
    if (!s.busy) { const k = knownOf(key); n = n || 0; if (k && k.on !== !!on) { n = Math.max(0, n + (k.on ? 1 : -1)); on = k.on; } s.on = s.want = s.okOn = !!on; s.n = s.okN = n; }
    return s;
  }
  function paint(s, anim) { s.painters.forEach(p => { if (!p.el.isConnected && Date.now() - p.at > 8000) s.painters.delete(p); else p.fn(s, anim); }); }
  function bind(s, el, fn) { s.painters.add({ el, fn, at: Date.now() }); fn(s, false); }
  async function flip(s, want, send) {
    if (s.want === want) return;
    s.on = s.want = want; s.n = Math.max(0, s.n + (want ? 1 : -1)); paint(s, true);
    if (s.busy) return; s.busy = true;
    try { while (s.okOn !== s.want) { const t = s.want, r = await send(t); s.okOn = t; if (s.key) mark(s.key, t); s.okN = r && typeof r.n === 'number' ? r.n : Math.max(0, s.okN + (t ? 1 : -1)); } s.n = s.okN; paint(s, false); }
    catch (x) { s.on = s.want = s.okOn; s.n = s.okN; paint(s, false); NK.toast(x.message, 'bad'); }
    finally { s.busy = false; }
  }
  /* Lista de quem gostou: abre por baixo do número de gostos (no telemóvel, como folha no fundo do ecrã). */
  NK.likers = function (anchor, load, title) {
    const old = document.getElementById('likepop'); if (old) { const same = old._a === anchor; old._close(); if (same) return; }
    const list = h('div', { class: 'lplist' }, h('p', { class: 'xs mut', style: 'padding:10px 12px' }, 'A carregar…'));
    const pop = h('div', { id: 'likepop', class: 'likepop', role: 'dialog', 'aria-label': title || 'Gostos' }, h('div', { class: 'lphead' }, h('b', { class: 'sm' }, title || 'Gostos'), h('button', { type: 'button', 'aria-label': 'Fechar', onclick: () => close() }, NK.icon('x', 16))), list);
    pop._a = anchor; document.body.appendChild(pop);
    const place = () => { if (window.innerWidth <= 600) { pop.classList.add('sheet'); return; } const r = anchor.getBoundingClientRect(), w = pop.offsetWidth, hh = pop.offsetHeight; let x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8), y = r.bottom + 8; if (y + hh > window.innerHeight - 8) y = Math.max(8, r.top - hh - 8); pop.style.left = x + 'px'; pop.style.top = y + 'px'; };
    const outside = e => { if (!pop.contains(e.target) && !anchor.contains(e.target)) close(); }, key = e => { if (e.key === 'Escape') close(); };
    function close() { pop.remove(); document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', key); window.removeEventListener('resize', close); }
    pop._close = close; place(); setTimeout(() => { document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', key); window.addEventListener('resize', close); }, 0);
    load().then(us => {
      list.textContent = ''; if (!us.length) { list.appendChild(h('p', { class: 'xs mut', style: 'padding:10px 12px' }, 'Ainda ninguém gostou.')); return place(); }
      us.forEach(u => list.appendChild(h('button', { type: 'button', class: 'lprow', onclick: () => { close(); if (NK.openProfile) NK.openProfile(u.id); } }, NK.avatar(u, 34), h('span', { class: 'grow', style: 'min-width:0;text-align:left' }, h('span', { class: 'b sm trunc', style: 'display:block' }, u.name, u.verified ? h('span', { class: 'seal' }, NK.icon('seal', 13)) : null), h('span', { class: 'xs mut trunc', style: 'display:block' }, '@' + (u.handle || ''))), u.me ? h('span', { class: 'xs dim' }, 'Tu') : u.following ? h('span', { class: 'xs dim' }, 'Segues') : null)));
      place();
    }).catch(x => { list.textContent = ''; list.appendChild(h('p', { class: 'xs bad', style: 'padding:10px 12px' }, x.message)); });
  };
  NK.likeBtn = function (p, reel) {
    const s = shared('like:' + p.id, p.liked, p.likes), n = h('span', { class: 'lkn', role: 'button', tabindex: 0, title: 'Ver quem gostou', onclick: e => { e.stopPropagation(); if (s.n > 0 && !NK.config.DEMO) NK.likers(n, () => NK.api.postLikes(p.id)); }, onkeydown: e => { if (e.key === 'Enter') { e.stopPropagation(); n.click(); } } });
    const b = h('button', { class: reel ? '' : 'act', 'aria-label': 'Gostar', onclick: () => flip(s, !s.on, on => NK.api.like(p.id, p.campaignId, on).then(r => ({ n: r.likes }))) }, NK.icon('heart', reel ? 28 : 20), n);
    bind(s, b, (st, anim) => { p.liked = st.on; p.likes = st.n; b.classList.toggle('on', st.on); b.setAttribute('aria-pressed', String(st.on)); n.textContent = f.compact(st.n); if (anim) { b.classList.remove('pop'); if (st.on) { void b.offsetWidth; b.classList.add('pop'); } } });
    return { el: b, like: () => { if (!s.on) b.click(); } };
  };
  NK.saveBtn = function (p, reel) {
    const s = shared('save:' + p.id, p.saved, 0);
    const b = h('button', { class: reel ? '' : 'act save', 'aria-label': 'Guardar', onclick: () => { flip(s, !s.on, on => NK.api.save(p.id, p.campaignId, on).then(() => ({ n: 0 }))); NK.toast(s.on ? 'Guardado.' : 'Removido dos guardados.'); } }, NK.icon('save', reel ? 28 : 20));
    bind(s, b, st => { p.saved = st.on; b.classList.toggle('on', st.on); b.setAttribute('aria-pressed', String(st.on)); });
    return b;
  };
  /* Partilhar: cada publicação tem o seu link (nikayia.com/#p/<id>). No telemóvel abre o menu de partilha do sistema
     (WhatsApp, Facebook, SMS…); no computador o link é copiado. A partilha só conta depois de feita. */
  NK.postLink = p => location.origin + location.pathname + '#p/' + p.id;
  /* Guardar vídeo (pedido do dono, 25 Nov 2026): descarrega o vídeo em MP4 para o telemóvel, com a marca de água da Nikayia.
     A marca é posta pelo Bunny Stream quando o vídeo é processado (definições da biblioteca → Encoding → Watermark), por isso
     vai gravada na imagem e segue com o vídeo para o WhatsApp, o Facebook ou outra app. O ficheiro vem do "MP4 Fallback" do Bunny
     (720p; se não houver, 360p ou 240p). Vídeos enviados antes de essas duas opções estarem ligadas não têm MP4 nem marca.
     No telemóvel abre logo a folha de partilha do sistema; no computador guarda o ficheiro. */
  NK.canSaveVideo = p => !!(p && p.mediaKind === 'video' && p.mediaUrl && p.type !== 'story' && !p.processing && !p.sponsored && (p.mine || !(p.owner && p.owner.private)));
  let savingVid = false;
  NK.saveVideo = async function (p) {
    if (savingVid) return; savingVid = true;
    const base = p.mediaUrl.replace(/playlist\.m3u8.*$/, ''), name = 'nikayia-' + ((p.owner && p.owner.handle) || 'video') + '-' + String(p.id).slice(-6) + '.mp4';
    const tx = h('div', { class: 'pbt' }, 'A preparar o vídeo…'), fill = h('i', { style: 'display:block;height:100%;width:4%;border-radius:9px;background:var(--grad);transition:width .2s' }), bar = h('div', { class: 'pubbar savebar', role: 'status' }, tx, h('div', { class: 'bar', style: 'background:var(--s3);border-radius:9px;overflow:hidden' }, fill)); document.body.appendChild(bar);
    const set = (t, fr) => { tx.textContent = t; if (fr != null) fill.style.width = Math.max(4, Math.round(fr * 100)) + '%'; };
    const end = (msg, kind) => { bar.remove(); savingVid = false; if (msg) NK.toast(msg, kind); };
    try {
      /* 1) o servidor prepara o vídeo com a marca de água animada (o N, "nikayia" e o @ do criador), como no TikTok; a primeira
            vez demora uns segundos, depois fica guardado para toda a gente. 2) Se o servidor não tiver essa função, usa-se o MP4 do Bunny. */
      let res = null, ready = null; const t0 = Date.now();
      for (;;) { let r; try { r = await NK.api.videoDownload(p.id); } catch (x) { return end(x.message, 'bad'); } if (r.status === 'ready') { ready = r.url; break; } if (r.status !== 'working' || Date.now() - t0 > 7 * 60000) break; set(r.ahead > 0 ? 'Na fila: ' + r.ahead + ' vídeo' + (r.ahead > 1 ? 's' : '') + ' à frente…' : 'A pôr a marca da Nikayia no vídeo…', Math.min(0.9, (Date.now() - t0) / 60000)); await new Promise(z => setTimeout(z, 2000)); }
      if (ready) { set('A guardar o vídeo…', 0.04); const r = await fetch(ready).catch(() => null); if (r && r.ok) res = r; }
      if (!res && /\/playlist\.m3u8(\?|$)/.test(p.mediaUrl)) for (const q of ['720p', '360p', '240p']) { const r = await fetch(base + 'play_' + q + '.mp4').catch(() => null); if (r && r.ok) { res = r; break; } }
      if (!res) return end('Este vídeo ainda não pode ser guardado. Tenta com um vídeo mais recente.', 'bad');
      const total = +res.headers.get('content-length') || 0, parts = []; let got = 0;
      if (res.body && res.body.getReader) { const rd = res.body.getReader(); for (;;) { const x = await rd.read(); if (x.done) break; parts.push(x.value); got += x.value.length; set('A guardar o vídeo… ' + (total ? Math.round(got * 100 / total) + '%' : Math.round(got / 1048576) + ' MB'), total ? got / total : null); } }
      else parts.push(await res.arrayBuffer());
      const file = new File(parts, name, { type: 'video/mp4' }), mobile = window.matchMedia('(pointer:coarse)').matches;
      if (mobile && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Nikayia', text: (p.owner && p.owner.handle ? '@' + p.owner.handle + ' na Nikayia · ' : '') + 'nikayia.com' }); return end(); } catch (e) { if (e && e.name === 'AbortError') return end(); } }      // a folha de partilha deixa guardar ou enviar logo para outra app
      const u = URL.createObjectURL(file), a = h('a', { href: u, download: name, style: 'display:none' }); document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(u); a.remove(); }, 4000);
      end('Vídeo guardado no teu aparelho.', 'ok');
    } catch (e) { end('Não foi possível guardar o vídeo. Verifica a ligação e tenta de novo.', 'bad'); }
  };
  NK.share = async function (p, onCount) {
    const url = NK.postLink(p), title = p.title || (p.text || '').slice(0, 80) || 'Publicação na Nikayia', owner = p.owner && p.owner.name ? p.owner.name + ' na Nikayia' : 'Nikayia';
    let done = false;
    if (navigator.share) { try { await navigator.share({ title: owner, text: title, url }); done = true; } catch (e) { if (e && e.name === 'AbortError') return; } }
    if (!done) { try { await navigator.clipboard.writeText(url); done = true; NK.toast('Link copiado. Cola-o onde quiseres partilhar.', 'ok'); } catch (e) { const inp = h('input', { class: 'in', readonly: true, value: url, 'aria-label': 'Link da publicação' }); const m = NK.modal('Partilhar publicação', h('div', { class: 'col' }, h('p', { class: 'sm mut' }, 'Copia este link e envia-o a quem quiseres.'), inp)); m.el.style.zIndex = 90; inp.focus(); inp.select(); done = true; } }
    try { const r = await NK.api.share(p.id, p.campaignId); if (onCount) onCount(r.shares); } catch (e) { /* a contagem é secundária */ }
  };
  /* Repost: volta a publicar no teu perfil e no feed de quem te segue, com o criador original identificado. O número muda logo ao toque. */
  NK.repostBtn = function (p, reel) {
    if (!p.canRepost && !p.reposted) return reel ? null : h('span', { class: 'act off', title: p.mine ? 'É uma publicação tua' : 'Não pode ser repostada', 'aria-hidden': 'true' }, NK.icon('repost'), h('span', null, f.compact(p.reposts || 0)));
    const n = h('span', null, f.compact(p.reposts || 0)), b = h('button', { class: (reel ? '' : 'act') + (p.reposted ? ' on rp' : ''), 'aria-label': p.reposted ? 'Retirar repost' : 'Repostar', 'aria-pressed': String(!!p.reposted) }, NK.icon('repost', reel ? 28 : 20), n);
    const paint = () => { b.classList.toggle('on', !!p.reposted); b.classList.toggle('rp', !!p.reposted); b.setAttribute('aria-pressed', String(!!p.reposted)); b.setAttribute('aria-label', p.reposted ? 'Retirar repost' : 'Repostar'); n.textContent = f.compact(p.reposts || 0); };
    b.onclick = async () => { const want = !p.reposted; p.reposted = want; p.reposts = Math.max(0, (p.reposts || 0) + (want ? 1 : -1)); paint();
      try { const r = await NK.api.repost(p.id, want); p.reposted = r.reposted; p.reposts = r.reposts; paint(); NK.toast(want ? 'Repostado. Aparece no teu perfil e para quem te segue.' : 'Repost retirado.', 'ok'); }
      catch (x) { p.reposted = !want; p.reposts = Math.max(0, (p.reposts || 0) + (want ? -1 : 1)); paint(); NK.toast(x.message, 'bad'); } };
    return b;
  };
  /* Enviar uma publicação por Direct: escolhe-se uma ou mais pessoas (conversas recentes ou pesquisa), junta-se uma mensagem se quiser,
     e cada pessoa recebe no chat um cartão da publicação que abre a original. */
  NK.sendDirect = async function (p) {
    if (NK.config.DEMO) return NK.toast('O envio por Direct funciona quando a app está ligada ao servidor.');
    const picked = new Map(), list = h('div', { class: 'dlist', role: 'listbox', 'aria-multiselectable': 'true' }), q = h('input', { class: 'in', placeholder: 'Pesquisar pessoas…', 'aria-label': 'Pesquisar pessoas', autocomplete: 'off' });
    const note = h('input', { class: 'in', maxlength: 500, placeholder: 'Escreve uma mensagem (opcional)', 'aria-label': 'Mensagem' }), err = h('div', { class: 'err', role: 'alert' }), chosen = h('div', { class: 'chips' });
    const go = NK.btn('Enviar', 'pri block', null, 'send'); go.disabled = true;
    const draw = rows => { list.textContent = ''; if (!rows.length) list.appendChild(h('p', { class: 'sm mut', style: 'padding:10px 4px' }, q.value.trim() ? 'Ninguém encontrado.' : 'Ainda não tens conversas. Pesquisa uma pessoa.'));
      rows.forEach(r => { const on = picked.has(r.key); list.appendChild(h('button', { type: 'button', class: 'drow' + (on ? ' on' : ''), role: 'option', 'aria-selected': String(on), onclick: () => { if (picked.has(r.key)) picked.delete(r.key); else if (picked.size < 15) picked.set(r.key, r); else return NK.toast('Podes enviar para até 15 pessoas de cada vez.'); draw(rows); paint(); } },
        r.group ? h('span', { class: 'av', style: 'width:40px;height:40px;display:grid;place-items:center;background:var(--s3)' }, NK.icon('user', 18)) : NK.avatar(r.user, 40), h('span', { class: 'grow', style: 'min-width:0;text-align:left' }, h('span', { class: 'b trunc', style: 'display:block' }, r.title), h('span', { class: 'xs mut trunc', style: 'display:block' }, r.sub || '')), h('span', { class: 'dck' }, on ? NK.icon('check', 16) : null))); }); };
    const paint = () => { chosen.textContent = ''; picked.forEach(r => chosen.appendChild(h('span', { class: 'chip on' }, r.title))); go.disabled = !picked.size; go.lastChild.textContent = picked.size > 1 ? 'Enviar para ' + picked.size : 'Enviar'; };
    let recent = []; try { recent = (await NK.api.chats()).slice(0, 20).map(c => ({ key: 'c:' + c.id, chatId: c.id, title: c.title || (c.other && c.other.name) || 'Conversa', sub: c.group ? (c.members || 0) + ' pessoas' : c.other && c.other.handle ? '@' + c.other.handle : '', user: c.other || { name: c.title || '?' }, group: !!c.group })); } catch (e) { recent = []; }
    draw(recent);
    let t = null; q.addEventListener('input', () => { clearTimeout(t); const v = q.value.trim(); if (!v) return draw(recent); t = setTimeout(async () => { try { const r = await NK.api.discover(v); draw((r.creators || []).filter(u => u.id !== (NK.user && NK.user.id)).slice(0, 20).map(u => ({ key: 'u:' + u.id, userId: u.id, title: u.name, sub: u.handle ? '@' + u.handle : '', user: u }))); } catch (e) { /* mantém a lista */ } }, 300); });
    go.onclick = async () => {
      err.textContent = ''; go.disabled = true; go.lastChild.textContent = 'A enviar…'; let ok = 0, bad = '';
      const text = (note.value.trim() ? note.value.trim() + '\n' : '') + NK.postLink(p);
      for (const r of picked.values()) { try { const id = r.chatId || (await NK.api.chatOpen(r.userId)).id; await NK.api.chatSend(id, { text }); ok++; } catch (x) { bad = x.message; } }
      if (ok) { m.close(); NK.toast(ok > 1 ? 'Enviado para ' + ok + ' conversas.' : 'Enviado.', 'ok'); NK.api.share(p.id, p.campaignId).catch(() => {}); }
      if (bad) { err.textContent = ok ? 'Algumas mensagens não foram enviadas: ' + bad : bad; go.disabled = false; paint(); }
    };
    const m = NK.modal('Enviar por Direct', h('div', { class: 'col', style: 'gap:12px' }, h('div', { class: 'dprev' }, p.mediaUrl && p.mediaKind !== 'video' ? h('img', { src: (p.gallery && p.gallery[0]) || p.mediaUrl, alt: '' }) : h('span', { class: 'dpi', style: p.style && p.style.bg ? 'background:' + NK.bgCss(p.style.bg) : '' }, NK.icon(p.mediaKind === 'video' ? 'play' : 'text', 18)), h('span', { class: 'grow', style: 'min-width:0' }, h('span', { class: 'b sm trunc', style: 'display:block' }, (p.owner && p.owner.name) || ''), h('span', { class: 'xs mut trunc', style: 'display:block' }, p.title || p.text || 'Publicação'))), q, list, chosen, note, err, go));
    m.el.style.zIndex = 90; setTimeout(() => q.focus(), 50);
  };

  /* Denunciar uma publicação: escolhe-se o motivo e segue para a administração. */
  /* Bolha "quem tu segues" (como no Instagram): flutua no canto da publicação com as fotos de até 3 pessoas que segues
     que gostaram (coração) e até 4 que repostaram (setas). Se houver as duas, alterna entre elas. Tocar mostra a lista. */
  const namesOf = us => us.length === 1 ? us[0].name : us.slice(0, -1).map(u => u.name).join(', ') + ' e ' + us[us.length - 1].name;
  NK.friendBubble = function (p, opts) {
    opts = opts || {}; const fr = p.friends; if (!fr || (!(fr.liked || []).length && !(fr.reposted || []).length)) return null;
    try { if (JSON.parse(localStorage.getItem('nk_fbx') || '[]').includes(p.id)) return null; } catch (e) { /* nada */ }      // bolha já afastada pela pessoa
    const groups = [(fr.liked || []).length ? { kind: 'like', users: fr.liked.slice(0, 3), verb: fr.liked.length === 1 ? ' gostou' : ' gostaram' } : null, (fr.reposted || []).length ? { kind: 'repost', users: fr.reposted.slice(0, 4), verb: fr.reposted.length === 1 ? ' repostou' : ' repostaram' } : null].filter(Boolean);
    const el = h('button', { type: 'button', class: 'fbub' + (opts.cls ? ' ' + opts.cls : '') }); let i = 0, timer = 0;
    const draw = () => {
      const g = groups[i]; el.textContent = ''; const st = h('span', { class: 'fbs' });
      g.users.forEach((u, k) => { const a = NK.avatar(u, opts.size || 34); a.style.setProperty('--k', k); st.appendChild(a); });
      el.appendChild(st); el.appendChild(h('span', { class: 'fbk ' + g.kind, 'aria-hidden': 'true' }, NK.icon(g.kind === 'like' ? 'heart' : 'repost', 11)));
      el.setAttribute('aria-label', namesOf(g.users) + g.verb + '. Ver quem.'); el.title = namesOf(g.users) + g.verb;
      el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    };
    draw();
    if (groups.length > 1) timer = setInterval(() => { if (!el.isConnected) { clearInterval(timer); return; } if (document.hidden) return; i = (i + 1) % groups.length; draw(); }, 3600);
    /* Arrastar com o dedo (pedido do dono): dentro da fotografia ou do vídeo, a bolha segue o dedo; ao largar encosta
       ao lado esquerdo ou direito. Enquanto se arrasta aparece um X em baixo: largar em cima dele tira a bolha desta
       publicação (fica lembrado neste aparelho). */
    let drag = null, moved = false;
    const stop = e => e.stopPropagation();
    ['touchstart', 'touchend', 'mousedown', 'dblclick'].forEach(t => el.addEventListener(t, stop, { passive: true }));
    el.addEventListener('pointerdown', e => {
      e.stopPropagation(); const box = el.parentElement; moved = false; if (!box || !box.classList.contains('hasfb') || (e.button != null && e.button > 0)) return;
      const r = el.getBoundingClientRect(), b = box.getBoundingClientRect(); drag = { box, dx: e.clientX - r.left, dy: e.clientY - r.top, x0: e.clientX, y0: e.clientY, w: r.width, h: r.height, x: null };
      try { el.setPointerCapture(e.pointerId); } catch (x) { /* nada */ }
    });
    el.addEventListener('pointermove', e => {
      if (!drag) return; const b = drag.box.getBoundingClientRect();
      if (!moved) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 7) return; moved = true; el.classList.add('drag'); drag.x = h('div', { class: 'fbx', 'aria-hidden': 'true' }, NK.icon('x', 22)); drag.box.appendChild(drag.x); NK.tick && NK.tick(); }
      const x = Math.max(4, Math.min(b.width - drag.w - 4, e.clientX - b.left - drag.dx)), y = Math.max(4, Math.min(b.height - drag.h - 4, e.clientY - b.top - drag.dy));
      el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto';
      const xr = drag.x.getBoundingClientRect(), over = Math.hypot(e.clientX - (xr.left + xr.width / 2), e.clientY - (xr.top + xr.height / 2)) < 46;
      if (over !== drag.over) { drag.over = over; drag.x.classList.toggle('on', over); el.classList.toggle('bye', over); if (over) NK.tick && NK.tick(); }
    });
    const drop = () => {
      if (!drag) return; const d = drag; drag = null; el.classList.remove('drag', 'bye'); if (!moved) return;
      if (d.x) { d.x.classList.add('out'); setTimeout(() => d.x.remove(), 180); }
      if (d.over) { clearInterval(timer); el.classList.add('gone'); setTimeout(() => el.remove(), 200); try { const a = JSON.parse(localStorage.getItem('nk_fbx') || '[]').filter(i => i !== p.id); a.push(p.id); localStorage.setItem('nk_fbx', JSON.stringify(a.slice(-300))); } catch (x) { /* nada */ } return; }
      const b = d.box.getBoundingClientRect(), r = el.getBoundingClientRect(), left = (r.left + r.width / 2) < (b.left + b.width / 2);      // encosta ao lado mais próximo
      el.style.transition = 'left .22s ease, top .22s ease'; el.style.left = (left ? 12 : b.width - d.w - 12) + 'px'; setTimeout(() => { el.style.transition = ''; }, 240);
    };
    el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
    el.addEventListener('click', e => {
      e.stopPropagation(); e.preventDefault(); if (moved) { moved = false; return; }
      const row = u => h('button', { type: 'button', class: 'lprow', onclick: () => { m.close(); NK.openProfile(u.id); } }, NK.avatar(u, 36), h('span', { class: 'grow', style: 'min-width:0' }, NK.name(u), h('div', { class: 'xs mut' }, '@' + (u.handle || ''))));
      const sec = g => [h('div', { class: 'xs b mut', style: 'margin:6px 0 2px;display:flex;align-items:center;gap:6px' }, h('span', { class: 'fbk ' + g.kind + ' still' }, NK.icon(g.kind === 'like' ? 'heart' : 'repost', 11)), g.kind === 'like' ? 'Gostaram' : 'Repostaram'), ...g.users.map(row)];
      const m = NK.modal('Pessoas que segues', h('div', { class: 'col', style: 'gap:0' }, ...groups.flatMap(sec)));
      m.el.style.zIndex = 92;
    });
    return el;
  };
  /* Menu ⋯ das minhas publicações: Editar (título e texto; a fotografia e o vídeo ficam) e Apagar. */
  NK.ownerMenu = function (p, reel, cb) {
    cb = cb || {};
    const del = () => { const m = NK.modal('Apagar publicação?', h('div', { class: 'col' }, h('p', { class: 'mut' }, 'A publicação deixa de aparecer na Nikayia. Esta acção não pode ser desfeita.'), h('div', { class: 'row', style: 'justify-content:flex-end' }, NK.btn('Cancelar', 'ghost', () => m.close()), NK.btn('Apagar', 'pri', async () => { try { await NK.api.deletePost(p.id); m.close(); NK.toast('Publicação apagada.'); NK.apiCacheClear && NK.apiCacheClear(); if (cb.onDelete) cb.onDelete(); } catch (x) { NK.toast(x.message, 'bad'); } })))); m.el.style.zIndex = 92; };
    const edit = () => NK.editPost(p, cb.onEdit);
    return h('button', { class: reel ? '' : 'btn ghost sm', type: 'button', 'aria-label': 'Opções da publicação', onclick: () => {
      const item = (ic, label, fn, cls) => h('button', { class: 'lprow ' + (cls || ''), type: 'button', onclick: () => { m.close(); fn(); } }, NK.icon(ic, 20), h('span', null, label));
      const m = NK.modal('Publicação', h('div', { class: 'col', style: 'gap:0' }, p.type === 'story' ? null : item('pen', 'Editar publicação', edit), p.type === 'story' || !NK.autoDmEdit ? null : item('send', 'Resposta automática no Direct', () => NK.autoDmEdit(p, cb.onAuto)), item('trash', 'Apagar publicação', del, 'bad')));
      m.el.style.zIndex = 90;
    } }, NK.icon('more', reel ? 26 : 18));
  };
  /* Janela de edição: título (vídeos e Reels, ou se já tinha) e texto, com emojis e @menções. */
  NK.editPost = function (p, after) {
    const withTitle = p.type === 'video' || p.type === 'reel' || !!p.title, bgText = !!(p.style && p.style.bg && !p.mediaUrl), max = bgText ? 400 : 2000;
    const ti = withTitle ? h('input', { class: 'in', maxlength: 120, value: p.title || '', 'aria-label': 'Título' }) : null;
    const tx = NK.mentions(h('textarea', { class: 'in', rows: 5, maxlength: max, placeholder: 'Escreve o texto… (@ para mencionar, # para hashtags)', 'aria-label': 'Texto da publicação' }, p.text || ''));
    const cnt = h('div', { class: 'xs mut', style: 'text-align:right;margin-top:4px' }), paint = () => { cnt.textContent = [...tx.value].length + ' / ' + max; }; tx.addEventListener('input', paint); paint();
    const save = NK.btn('Guardar', 'pri', async () => {
      const d = { text: tx.value.trim() }; if (ti) d.title = ti.value.trim();
      save.disabled = true; try { const r = await NK.api.editPost(p.id, d); p.title = r.title; p.text = r.text; p.edited = true; NK.apiCacheClear && NK.apiCacheClear(); m.close(); NK.toast('Publicação editada.', 'ok'); if (after) after(p); } catch (x) { NK.toast(x.message, 'bad'); } save.disabled = false;
    });
    const m = NK.modal('Editar publicação', h('div', { class: 'col', style: 'gap:12px' },
      p.mediaUrl || (p.gallery && p.gallery.length) ? h('p', { class: 'xs mut' }, 'A fotografia ou o vídeo não mudam. Podes mudar o texto' + (ti ? ' e o título.' : '.')) : null,
      ti ? NK.field('Título', ti) : null, NK.field(ti ? 'Descrição' : 'Texto', h('div', null, NK.withEmoji(tx), cnt)),
      h('div', { class: 'row', style: 'justify-content:flex-end' }, NK.btn('Cancelar', 'ghost', () => m.close()), save)));
    m.el.style.zIndex = 94; setTimeout(() => { if (NK.isDesk && NK.isDesk()) tx.focus(); }, 60);
    return m;
  };
  NK.reportBtn = function (p, reel) {
    return h('button', { class: reel ? '' : 'btn ghost sm', 'aria-label': 'Denunciar publicação', onclick: () => {
      const m = NK.modal('Denunciar publicação', h('div', { class: 'col', style: 'gap:10px' }, h('p', { class: 'sm mut' }, 'Diz-nos o que está errado. A denúncia é anónima para quem publicou.'),
        [['nudity', 'Nudez ou conteúdo sexual'], ['violence', 'Violência'], ['hate', 'Ódio ou assédio'], ['scam', 'Burla ou spam'], ['other', 'Outro motivo']].map(([k, l]) => h('button', { class: 'opt', type: 'button', onclick: async () => { m.close(); try { await NK.api.report(p.id, k); NK.toast('Obrigado. Vamos analisar esta publicação.', 'ok'); } catch (x) { NK.toast(x.message, 'bad'); } } }, l))));
      m.el.style.zIndex = 90;
    } }, NK.icon('more', reel ? 26 : 18));
  };
  /* Botão Seguir: "Seguir" → "A seguir" no instante do toque. Para deixar de seguir pede confirmação. */
  NK.followBtn = function (u, o) {
    o = o || {};
    const s = shared('fol:' + u.id, u.following, u.followers), tx = h('span'), ck = NK.icon('check', 15);
    const send = on => NK.api.follow(u.id, on, o.camp).then(r => ({ n: typeof r.followers === 'number' ? r.followers : undefined }));
    /* Conta privada: "Seguir" envia um pedido; fica "Pedido enviado" até a pessoa aceitar; tocar outra vez cancela. */
    const askPrivate = async () => {
      const was = !!u.requested; u.requested = !was; paintReq();
      try { const r = await NK.api.follow(u.id, !was, o.camp); if (r.following) { u.requested = false; mark('fol:' + u.id, true); s.on = s.okOn = s.want = true; s.n = s.okN = r.followers; paint(s, false); return; } u.requested = !!r.requested; paintReq(); if (u.requested) NK.toast('Pedido enviado a ' + u.name.split(' ')[0] + '. Quando aceitar, vês as publicações.', 'ok'); }
      catch (x) { u.requested = was; paintReq(); NK.toast(x.message, 'bad'); }
    };
    const paintReq = () => { if (s.on || !u.private) return; b.classList.toggle('pri', !u.requested); b.classList.toggle('on', !!u.requested); b.setAttribute('aria-pressed', String(!!u.requested)); tx.textContent = u.requested ? 'Pedido enviado' : (u.followsYou ? 'Seguir de volta' : 'Seguir'); ck.style.display = 'none'; };
    const b = h('button', { class: 'btn fol ' + (o.cls == null ? 'sm' : o.cls), onclick: () => {
      if (!s.on && u.private) return askPrivate();
      if (!s.on) return flip(s, true, send);
      const m = NK.modal('Deixar de seguir?', h('div', { class: 'col' }, h('p', { class: 'mut' }, u.private ? 'Esta conta é privada: se deixares de seguir, deixas de ver as publicações de ' + u.name + ' e terás de pedir outra vez para seguir.' : 'As publicações de ' + u.name + ' deixam de ter prioridade no teu feed. Podes voltar a seguir quando quiseres.'), h('div', { class: 'row', style: 'justify-content:flex-end' }, NK.btn('Cancelar', 'ghost', () => m.close()), NK.btn('Deixar de seguir', 'pri', () => { m.close(); flip(s, false, send); }))));
      m.el.style.zIndex = 90;
    } }, ck, tx);
    bind(s, b, st => { u.following = st.on; u.followers = st.n; b.classList.toggle('pri', !st.on); b.classList.toggle('on', st.on); b.setAttribute('aria-pressed', String(st.on)); tx.textContent = st.on ? 'A seguir' : (u.followsYou ? 'Seguir de volta' : 'Seguir'); ck.style.display = st.on ? '' : 'none'; if (!st.on) paintReq(); if (o.onChange) o.onChange(st); });
    return b;
  };

  /* Conta uma visualização quando o conteúdo fica visível 3 segundos. O servidor decide se é válida. */
  NK.watch = function (root) {
    const timers = new Map(), sent = new Set();
    const send = (el, ms) => { const id = el.getAttribute('data-view'); if (sent.has(id)) return; sent.add(id); NK.api.view(id, ms, el.getAttribute('data-camp')).catch(() => {}); };
    const io = new IntersectionObserver(es => es.forEach(e => {
      const id = e.target.getAttribute('data-view');
      if (e.isIntersecting && e.intersectionRatio >= 0.6) { if (!timers.has(id)) timers.set(id, setTimeout(() => { send(e.target, 3000); io.unobserve(e.target); }, 3000)); }
      else { clearTimeout(timers.get(id)); timers.delete(id); }
    }), { threshold: [0, 0.6] });
    const hook = el => {
      const v = el.querySelector('video');
      if (v) v.addEventListener('timeupdate', () => { if (v.currentTime >= 3) send(el, Math.round(v.currentTime * 1000)); });   // vídeo real: conta após 3 s de reprodução
      else io.observe(el);                                                                                                  // sem leitor: conta após 3 s visível
    };
    root.querySelectorAll('[data-view]').forEach(hook);
    const stop = () => { io.disconnect(); timers.forEach(clearTimeout); }; stop.add = hook;      // .add: elementos que chegam depois (Reels sem fim)
    return stop;
  };

  /* Comentários: carregam ao abrir; cada pessoa apaga os seus e o dono da publicação pode moderar. */
  /* Comentários com respostas (um nível, como no Instagram). Cada pessoa apaga os seus; o dono da publicação apaga qualquer um. */
  NK.comments = function (p, onCount, opts) {
    opts = opts || {};
    const PH = opts.sheet ? 'Comenta para ' + ((p.owner && p.owner.handle) ? '@' + p.owner.handle : 'esta publicação') + '…' : 'Escreve um comentário… (@ para mencionar)', list = h('div', { class: 'col clist', style: 'gap:0' }), box = h('div', { class: opts.sheet ? 'cbox' : null }), ci = NK.mentions(h('input', { class: 'in', placeholder: PH, maxlength: 500, 'aria-label': 'Comentário' }));
    let n = p.commentsCount || 0, loaded = false, replyTo = null; const kids = new Map(), rows = new Map();
    const count = d => { n = Math.max(0, n + d); p.commentsCount = n; if (onCount) onCount(n); };
    const replyBar = h('div', { class: 'replybar', style: 'display:none' });
    const setReply = c => { replyTo = c; replyBar.textContent = ''; replyBar.style.display = c ? '' : 'none'; if (!c) { ci.placeholder = PH; return; } replyBar.appendChild(h('span', { class: 'sm' }, 'A responder a ', h('b', null, c.user.name))); replyBar.appendChild(h('button', { type: 'button', class: 'xs', 'aria-label': 'Cancelar resposta', onclick: () => setReply(null) }, NK.icon('x', 14))); ci.placeholder = 'Responde a ' + c.user.name + '…'; ci.focus(); };
    const del = c => { const m = NK.modal('Apagar comentário?', h('div', { class: 'col' }, h('p', { class: 'mut sm' }, c.replyTo ? 'A resposta deixa de aparecer para toda a gente.' : 'O comentário e as respostas a ele deixam de aparecer para toda a gente.'), h('div', { class: 'row', style: 'justify-content:flex-end' }, NK.btn('Cancelar', 'ghost', () => m.close()), NK.btn('Apagar', 'pri', async () => { m.close(); try { const r = await NK.api.deleteComment(c.id); const el = rows.get(c.id); if (el) el.remove(); rows.delete(c.id); const k = kids.get(c.id); if (k) { k.remove(); kids.delete(c.id); } count(-((r && r.removed) || 1)); if (replyTo && (replyTo.id === c.id)) setReply(null); if (!list.querySelector('.cmt')) empty(); } catch (x) { NK.toast(x.message, 'bad'); } })))); m.el.style.zIndex = 90; };
    const likeOf = c => {      // coração à direita do comentário; tocar no número mostra quem gostou
      const num = h('button', { type: 'button', class: 'clkn', 'aria-label': 'Ver quem gostou', onclick: () => { if (c.likes > 0) NK.likers(num, () => NK.api.commentLikes(c.id)); } }), btn = h('button', { type: 'button', class: 'clk', 'aria-label': 'Gostar do comentário', 'aria-pressed': String(!!c.liked) }, NK.icon('heart', 16));
      const draw = () => { btn.classList.toggle('on', !!c.liked); btn.setAttribute('aria-pressed', String(!!c.liked)); num.textContent = c.likes > 0 ? f.compact(c.likes) : ''; num.style.visibility = c.likes > 0 ? '' : 'hidden'; };
      btn.onclick = async () => { const was = c.liked; c.liked = !was; c.likes = Math.max(0, (c.likes || 0) + (was ? -1 : 1)); draw(); if (!was && btn.animate) btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 260 });
        try { const r = await NK.api.likeComment(c.id, !was); c.liked = r.liked; c.likes = r.likes; } catch (x) { c.liked = was; c.likes = Math.max(0, c.likes + (was ? 1 : -1)); NK.toast(x.message, 'bad'); } draw(); };
      draw(); return h('div', { class: 'clike' }, btn, num);
    };
    const row = c => {
      const el = h('div', { class: 'cmt' + (c.replyTo ? ' sub' : '') }, NK.avatar(c.user, c.replyTo ? 26 : 30), h('div', { class: 'grow', style: 'min-width:0' },
        h('div', null, h('span', { class: 'b sm' }, c.user.name), ' ', h('span', { class: 'xs dim' }, f.ago(c.at))), (NK.gifOf && NK.gifOf(c.text) ? NK.gifView(NK.gifOf(c.text)) : h('div', { style: 'overflow-wrap:anywhere' }, NK.linkify(c.text))),
        h('div', { class: 'cacts' }, h('button', { type: 'button', class: 'xs', onclick: () => setReply(c.replyTo ? (list.__byId[c.replyTo] || c) : c) }, 'Responder'), c.canDelete ? h('button', { type: 'button', class: 'xs', onclick: () => del(c) }, 'Apagar') : null)), likeOf(c));
      rows.set(c.id, el); return el;
    };
    list.__byId = {};
    const add = (c, atEnd) => {
      list.__byId[c.id] = c; if (list.firstChild && list.firstChild.tagName === 'P') list.textContent = '';
      if (c.replyTo && rows.has(c.replyTo)) { let k = kids.get(c.replyTo); if (!k) { k = h('div', { class: 'ckids' }); kids.set(c.replyTo, k); rows.get(c.replyTo).after(k); } k.appendChild(row(c)); return; }
      list.appendChild(row(c));
    };
    const empty = () => { list.textContent = ''; list.appendChild(h('p', { class: 'sm mut', style: 'padding-top:12px' }, 'Ainda não há comentários. Sê o primeiro a comentar.')); };
    async function load() { if (loaded) return; loaded = true; list.appendChild(h('p', { class: 'sm mut', style: 'padding-top:12px' }, 'A carregar…')); try { const cs = await NK.api.comments(p.id); list.textContent = ''; cs.length ? cs.forEach(c => add(c)) : empty(); } catch (x) { loaded = false; list.textContent = ''; list.appendChild(h('p', { class: 'sm bad', style: 'padding-top:12px' }, x.message)); } }
    const sendBtn = h('button', { class: 'btn pri sm', type: 'submit', 'aria-label': 'Enviar comentário' }, NK.icon('send', 16));
    box.appendChild(list); box.appendChild(replyBar);
    // GIF escolhido: vai logo como comentário (ou resposta), sem texto
    const sendGif = async g => { try { const c = await NK.api.comment(p.id, '', p.campaignId, replyTo && replyTo.id, g); add(c); count(1); setReply(null); const el = rows.get(c.id); if (el) el.scrollIntoView({ block: 'nearest' }); } catch (x) { NK.toast(x.message, 'bad'); } };
    // folha do telemóvel (como no Instagram): fila de emojis rápidos por cima da caixa de escrever
    if (opts.sheet) box.appendChild(h('div', { class: 'cquick', role: 'group', 'aria-label': 'Emojis rápidos' }, ...['❤️', '🙌', '🔥', '👏', '😢', '😍', '😮', '😂'].map(e => h('button', { type: 'button', 'aria-label': e, onpointerdown: ev => ev.preventDefault(), onclick: () => { const a = ci.selectionStart != null ? ci.selectionStart : ci.value.length; ci.value = ci.value.slice(0, a) + e + ci.value.slice(ci.selectionEnd != null ? ci.selectionEnd : a); ci.dispatchEvent(new Event('input', { bubbles: true })); ci.focus(); try { ci.setSelectionRange(a + e.length, a + e.length); } catch (x) { /* nada */ } NK.tick && NK.tick(); } }, e))));
    box.appendChild(h('form', { class: 'row cform', style: opts.sheet ? null : 'margin-top:12px', onsubmit: async e => { e.preventDefault(); if (!ci.value.trim()) return; sendBtn.disabled = true; try { const c = await NK.api.comment(p.id, ci.value, p.campaignId, replyTo && replyTo.id); add(c); if (c.autoSent) NK.toast('Enviámos-te a resposta no Direct. Vê as tuas mensagens.', 'ok'); else if (c.autoAsk && NK.autoAsk) NK.autoAsk(c.autoAsk); ci.value = ''; ci.dispatchEvent(new Event('input', { bubbles: true })); count(1); setReply(null); const el = rows.get(c.id); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (x) { NK.toast(x.message, 'bad'); } sendBtn.disabled = false; } }, ...(opts.sheet ? (() => {      // folha: caixa em forma de comprimido, como no Instagram — emojis e GIF lá dentro; com texto, aparece a seta de enviar
      const pill = h('div', { class: 'cpill' }, ci, NK.emojiBtn(ci), NK.gifBtn(sendGif), sendBtn);
      const sync = () => pill.classList.toggle('has', !!ci.value.trim()); ci.addEventListener('input', sync); sendBtn.innerHTML = ''; sendBtn.appendChild(NK.icon('arrowup', 18)); sendBtn.className = 'csend'; sync();
      return [NK.user ? NK.avatar(NK.user, 36) : null, pill];
    })() : [NK.gifBtn(sendGif), h('div', { class: 'emowrap grow' }, ci, NK.emojiBtn(ci, 'corner')), sendBtn])));
    return { el: box, load, focus: () => ci.focus(), input: ci, list };
  };
  /* Comentários numa folha que sobe do fundo (pedido do dono, como no Instagram): a lista desliza por cima e a caixa
     de escrever fica sempre no fundo, por cima do teclado, para se comentar a ver os outros comentários.
     No telemóvel não abre o teclado sozinho; no computador o cursor vai logo para a caixa. */
  NK.commentsModal = function (p, onCount) {
    const vv = window.visualViewport; let fit = null;
    const c = NK.comments(p, onCount, { sheet: true }), m = NK.modal('Comentários', c.el, { onclose: () => { if (vv && fit) { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); } } });
    m.el.classList.add('csheet'); c.load(); if (NK.isDesk && NK.isDesk()) c.focus();
    if (!(NK.isDesk && NK.isDesk())) {
      const full = on => m.el.classList.toggle('full', on);
      c.input.addEventListener('focus', () => full(true));
      c.input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== c.input && !c.input.value.trim() && c.list.scrollTop < 30) full(false); }, 150));
      c.list.addEventListener('scroll', () => { if (c.list.scrollTop > 40) full(true); }, { passive: true });
      const grab = m.el.querySelector('.grab'); if (grab) grab.addEventListener('click', () => full(!m.el.classList.contains('full')));
    }
    // iPhone: o teclado tapa o fundo do ecrã em vez de o encolher; a folha sobe e encolhe para a caixa ficar por cima dele
    const box = m.el.querySelector('.modal');
    if (vv && box) { fit = () => { const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)); box.style.marginBottom = kb ? kb + 'px' : ''; box.style.height = kb ? Math.max(260, Math.round(vv.height - 40)) + 'px' : ''; }; vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
    return m;
  };

  NK.hasMedia = p => !!(p.mediaUrl || p.hasImage || (p.style && p.style.bg) || (NK.config.DEMO && p.type !== 'post'));

  /* Várias fotografias numa postagem: desliza-se para o lado, com o contador "2/5" e pontos por baixo. */
  NK.gallery = function (p) {
    const fcss = NK.filterCss(p.filter), track = h('div', { class: 'gtrack' }), dots = h('div', { class: 'gdots', 'aria-hidden': 'true' }), cnt = h('span', { class: 'gcount' }, '1/' + p.gallery.length);
    // tocar numa fotografia abre-a em ecrã cheio, com zoom e deslizar entre as fotos; ao fechar, o feed fica na mesma foto
    p.gallery.forEach((u, i) => { track.appendChild(h('div', { class: 'gslide' }, h('img', { src: u, alt: (p.title || 'Fotografia') + ' ' + (i + 1) + ' de ' + p.gallery.length, loading: i ? 'lazy' : 'eager', style: fcss ? 'filter:' + fcss : null }))); dots.appendChild(h('i', { class: i ? '' : 'on' })); });
    const go = d => track.scrollBy({ left: d * track.clientWidth, behavior: 'smooth' });
    track.addEventListener('scroll', () => { const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); cnt.textContent = (i + 1) + '/' + p.gallery.length; [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i)); }, { passive: true });
    const g = h('div', { class: 'gal', role: 'region', 'aria-label': p.gallery.length + ' fotografias' }, track, cnt, h('button', { class: 'gnav l', type: 'button', 'aria-label': 'Fotografia anterior', onclick: () => go(-1) }, '‹'), h('button', { class: 'gnav r', type: 'button', 'aria-label': 'Fotografia seguinte', onclick: () => go(1) }, '›'), dots);
    g._at = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    g._goTo = k => track.scrollTo({ left: k * track.clientWidth });
    return g;
  };

  /* Leitor de vídeo. Vídeos do Bunny Stream chegam em HLS (.m3u8): o Safari toca-os sozinho; nos outros
     browsers carrega-se o hls.js só quando o primeiro vídeo vai tocar. */
  let hlsLoading = null;
  const loadHls = () => hlsLoading || (hlsLoading = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'js/vendor/hls.light.min.js'; sc.onload = () => res(window.Hls); sc.onerror = () => { hlsLoading = null; rej(new Error('leitor')); }; document.head.appendChild(sc); }));
  /* Qualquer vídeo que fique com menos de 30% à vista pára sozinho, mesmo que tenha sido posto a tocar à mão. */
  const offIO = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target; if (!v.isConnected) { offIO.unobserve(v); v.pause(); return; } if (v.paused || document.fullscreenElement === v) return;
    const vh = window.innerHeight || 800, need = Math.min(e.boundingClientRect.height || 1, vh) * 0.3;
    if (!e.isIntersecting || e.intersectionRect.height < need) v.pause();
  }), { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5] });
  /* Fecho com a marca da Nikayia no fim de cada vídeo, dentro da app (pedido do dono, 25 Nov 2026): quando o vídeo chega ao fim,
     a imagem escurece e aparecem o N, "nikayia" e o @ de quem publicou durante 1,5 segundos; depois o vídeo recomeça (Reels) ou
     fica à espera (feed). O vídeo corre sempre limpo; a marca nunca fica por cima do conteúdo.
     Só nos vídeos das publicações e dos Reels com mais de 4 segundos; não nos Stories, anúncios, Lives nem mensagens.
     Tocar no fecho, deslizar para outro vídeo ou carregar em reproduzir tira-o logo. */
  (function endMark() {
    const ok = v => { const p = v && v._nkp; return !!(p && p.type !== 'story' && !p.sponsored && v.duration > 4 && isFinite(v.duration)); };
    const drop = v => { const c = v._nkEnd; if (!c) return; v._nkEnd = null; clearTimeout(c._t); c.remove(); if (v._nkLoop) { v.loop = true; v._nkLoop = false; } };
    const onScreen = v => { if (!v.isConnected) return false; const r = v.getBoundingClientRect(), cy = r.top + r.height / 2; return r.height > 0 && cy > 0 && cy < window.innerHeight; };
    // perto do fim, o vídeo deixa de recomeçar sozinho por um instante, para o fecho caber entre o fim e o recomeço
    document.addEventListener('timeupdate', e => { const v = e.target; if (!v || v.tagName !== 'VIDEO' || !v.loop || !ok(v)) return; if (v.duration - v.currentTime < 0.6) { v.loop = false; v._nkLoop = true; } }, true);
    document.addEventListener('ended', e => {
      const v = e.target; if (!v || v.tagName !== 'VIDEO' || !ok(v) || v._nkEnd || !v.parentElement) return;
      if (!onScreen(v)) { if (v._nkLoop) { v.loop = true; v._nkLoop = false; } return; }
      const o = v._nkp.owner || {}, logo = h('span', { class: 'endlg' }); logo.innerHTML = NK.logoSvg;
      const c = h('div', { class: 'endmk', 'aria-hidden': 'true', onclick: ev => { ev.stopPropagation(); const again = v._nkLoop; drop(v); if (again) { try { v.currentTime = 0; v.play().catch(() => {}); } catch (x) { /* nada */ } } } }, h('div', { class: 'endin' }, logo, h('b', null, 'nikayia'), o.handle ? h('span', { translate: 'no' }, '@' + o.handle) : null));
      v._nkEnd = c; v.parentElement.appendChild(c);
      c._t = setTimeout(() => { const again = v._nkLoop, vis = onScreen(v) && !document.hidden; drop(v); if (again && vis) { try { v.currentTime = 0; v.play().catch(() => {}); } catch (x) { /* nada */ } } }, 1500);
    }, true);
    ['play', 'seeking', 'emptied'].forEach(n => document.addEventListener(n, e => { const v = e.target; if (v && v.tagName === 'VIDEO' && v._nkEnd && (n !== 'seeking' || v.currentTime < v.duration - 1)) drop(v); }, true));
  })();
  NK.player = function (p, opts) {
    opts = opts || {};
    const isHls = /\.m3u8(\?|$)/.test(p.mediaUrl), poster = isHls ? p.mediaUrl.replace(/playlist\.m3u8.*$/, 'thumbnail.jpg') : null;
    const v = h('video', { playsinline: true, preload: isHls ? 'none' : 'metadata', controls: !opts.bare, loop: !!opts.loop, poster });
    const fcss = NK.filterCss(p.filter); if (fcss) v.style.filter = fcss;
    v._nkp = p;      // para o fecho com a marca da Nikayia no fim do vídeo (ver endMark)
    const msg = h('div', { class: 'vmsg', style: 'display:none' }, 'O vídeo está a ser preparado. Volta daqui a um minuto.');
    let ready = false, hls = null;
    async function attach() {
      if (ready) return; ready = true;
      const native = () => { v.src = p.mediaUrl; v.addEventListener('error', () => { if (isHls) { msg.style.display = ''; ready = false; } }, { once: true }); };
      if (!isHls) return native();
      let Hls = null; try { Hls = await loadHls(); } catch (e) { Hls = null; }
      if (Hls && Hls.isSupported()) { hls = new Hls({ maxBufferLength: 20, capLevelToPlayerSize: true }); hls.on(Hls.Events.ERROR, (e, d) => { if (d.fatal) { msg.style.display = ''; hls.destroy(); hls = null; ready = false; } }); hls.on(Hls.Events.MANIFEST_PARSED, () => { msg.style.display = 'none'; }); hls.loadSource(p.mediaUrl); hls.attachMedia(v); }
      else if (v.canPlayType('application/vnd.apple.mpegurl')) native();      // iPhone e Safari antigos
      else { msg.textContent = 'Este browser não consegue reproduzir o vídeo.'; msg.style.display = ''; }
    }
    if (!isHls) attach();
    if (!opts.bare) offIO.observe(v);      // no feed e nos perfis (o ecrã inteiro e os Stories controlam-se sozinhos)
    const play = async () => { await attach(); try { await v.play(); } catch (e) { /* o browser pode exigir um toque */ } };
    return { video: v, msg, play, pause: () => v.pause(), attach, destroy: () => { if (hls) hls.destroy(); } };
  };

  /* Preferência de reprodução automática: respeita a poupança de dados do telemóvel e a escolha em Definições. */
  NK.autoplayOn = function () { let v = null; try { v = localStorage.getItem('nk_autoplay'); } catch (e) { v = null; } if (v === 'off') return false; if (v === 'on') return true; const c = navigator.connection; return !(c && c.saveData); };

  /* Fotografias no feed: um toque abre (janela da publicação no computador, ecrã cheio com zoom no telemóvel);
     dois toques gostam; dois dedos ampliam por cima do ecrã. O gosto chega pelo cartão (el._like). */
  function photoGestures(el, p) {
    el.classList.add('ph'); el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', 'Abrir fotografia');
    NK.photoTap(el, () => { const k = el._at ? el._at() : 0; if (NK.isDesk()) NK.postModal(p, k); else NK.lightbox(NK.photosOf(p), k, { filter: NK.filterCss(p.filter), alt: p.title || 'Fotografia', onClose: j => { if (el._goTo) el._goTo(j); } }); },
      () => { if (el._like) el._like(); NK.heartBurst(el); });
    NK.feedPinch(el);
  }
  const sndIO = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting && e.target._snd) e.target._snd.pause(); if (!e.target.isConnected && !e.isIntersecting) sndIO.unobserve(e.target); }));
  NK.media = function (p) {
    if (!NK.hasMedia(p)) return null;
    if (p.processing && p.mine) return h('div', { class: 'media proc' }, h('span', { class: 'spin', 'aria-hidden': 'true' }), h('b', null, 'O vídeo está a ser processado'), h('span', { class: 'sm' }, 'Só tu vês esta publicação. Fica pública assim que estiver pronta.'));
    if (p.style && p.style.bg && !p.mediaUrl) return NK.textCard(p.text, p.style);
    if (p.gallery && p.gallery.length > 1) { const g = NK.gallery(p), snd = NK.sound(p); if (snd) { snd.postEl = g; g._snd = snd; g.appendChild(NK.soundPill(snd)); sndIO.observe(g); } photoGestures(g, p); return g; }
    const isVid = p.type === 'video' || p.type === 'reel';
    const m = h('div', { class: 'media' + (p.type === 'reel' ? ' tall' : ''), style: NK.bg(p.id + p.title), 'data-view': isVid ? p.id : null, 'data-camp': p.campaignId || null });
    const open = () => NK.openViewer(p);
    if (p.mediaUrl && p.mediaKind === 'video') {
      const pl = NK.player(p, { bare: true, loop: true }); pl.video.muted = true; m._pl = pl;
      const big = h('span', { class: 'play' }, NK.icon('play', 26)), snd = h('button', { type: 'button', class: 'snd' + (NK.soundOn ? ' on' : ''), 'aria-label': 'Ligar ou desligar o som de todos os vídeos', 'aria-pressed': String(NK.soundOn), onclick: e => { e.stopPropagation(); NK.setSound(!NK.soundOn); } }, NK.icon('mega', 15));
      NK.onSound(snd, on => { snd.classList.toggle('on', on); snd.setAttribute('aria-pressed', String(on)); });
      // Reels no feed: moldura vertical (9:16) centrada, com o vídeo inteiro e fundo escuro dos lados
      if (p.type === 'reel') { const fr = h('div', { class: 'rfr' }, pl.video); m.appendChild(fr); m.style.cssText = ''; } else m.appendChild(pl.video);
      m.appendChild(pl.msg); m.appendChild(big); m.appendChild(snd);
      pl.video.addEventListener('playing', () => { big.style.display = 'none'; }); pl.video.addEventListener('pause', () => { big.style.display = ''; });
      if (p.dur) m.appendChild(h('span', { class: 'dur' }, p.dur));
      m.classList.add('tap'); m.setAttribute('role', 'button'); m.tabIndex = 0; m.setAttribute('aria-label', 'Abrir vídeo em ecrã inteiro'); m.addEventListener('click', open); m.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
    }
    else if (p.mediaUrl) {
      m.classList.add('img'); m.style.cssText = ''; const fc = NK.filterCss(p.filter);
      m.appendChild(h('img', { src: p.mediaUrl, alt: p.title || 'Imagem da publicação', loading: 'lazy', style: fc ? 'filter:' + fc : null }));
      photoGestures(m, p);
    }
    else { if (isVid) { m.appendChild(h('span', { class: 'play' }, NK.icon('play', 26))); m.classList.add('tap'); m.addEventListener('click', open); } if (p.dur) m.appendChild(h('span', { class: 'dur' }, p.dur)); if (p.title) m.appendChild(h('span', { class: 'ttl' }, p.title)); }
    // som da publicação: no feed toca quando a pessoa toca na etiqueta, e pára quando a publicação sai do ecrã
    const snd = NK.sound(p); if (snd) { snd.postEl = m; m._snd = snd; m.appendChild(NK.soundPill(snd, () => { if (m._pl) m._pl.play(); })); sndIO.observe(m); }
    return m;
  };

  /* No feed, o vídeo mais visível toca sozinho (sem som) e pára quando sai do ecrã. */
  NK.autoplay = function (root) {
    /* O que está mais à vista toca: o vídeo, e o som escolhido da publicação (também nas fotografias com som).
       Só um de cada vez. A "vista" mede-se pela parte do ecrã que ocupa (um Reel alto, maior que o ecrã, também conta).
       As publicações que vão aparecendo depois (ao descer) também entram. O som segue a escolha global (NK.soundOn). */
    const auto = NK.autoplayOn(), score = new Map(); let current = null;
    const apply = el => { if (!el || !el.isConnected) return; if (el._pl) { el._pl.video.muted = !NK.soundOn || !!el._snd; if (auto && !document.querySelector('.rvw')) el._pl.play(); } if (el._snd) { if (NK.soundOn && !document.querySelector('.rvw')) el._snd.play(); else el._snd.pause(); } };
    const stop = el => { if (!el) return; if (el._pl) el._pl.pause(); if (el._snd) el._snd.pause(); };
    const pick = () => { let best = null, br = 0.6; score.forEach((r, el) => { if (!el.isConnected) { score.delete(el); return; } if (r >= br) { br = r; best = el; } }); if (best === current) return; stop(current); current = best; apply(best); };
    const io = new IntersectionObserver(es => { const vh = window.innerHeight || 800; es.forEach(e => score.set(e.target, e.isIntersecting ? e.intersectionRect.height / Math.max(1, Math.min(e.boundingClientRect.height, vh)) : 0)); pick(); }, { threshold: [0, 0.2, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] });
    const want = el => (auto && el._pl) || el._snd, seen = new Set();
    const add = el => { if (seen.has(el) || !want(el)) return; seen.add(el); io.observe(el); };
    root.querySelectorAll('.media, .gal').forEach(add);
    const mo = new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; if (n.matches && n.matches('.media, .gal')) add(n); n.querySelectorAll && n.querySelectorAll('.media, .gal').forEach(add); })));
    mo.observe(root, { childList: true, subtree: true });
    const vis = () => { if (document.hidden) stop(current); else apply(current); }; document.addEventListener('visibilitychange', vis);
    const onS = () => { if (!root.isConnected) return; apply(current); }; document.addEventListener('nk:sound', onS);
    return () => { io.disconnect(); mo.disconnect(); document.removeEventListener('visibilitychange', vis); document.removeEventListener('nk:sound', onS); seen.forEach(el => { if (el._pl) { el._pl.pause(); el._pl.destroy(); } if (el._snd) el._snd.pause(); }); current = null; };
  };


  /* Lista vertical de vídeos em ecrã inteiro (Reels e o visualizador que abre ao tocar num vídeo):
     desliza-se para o seguinte, o que está no ecrã toca e os outros param. */
  NK.reelList = function (list, opts) {
    opts = opts || {}; const wrap = h('div', { class: 'reels' }), players = new Map(), sounds = new Map(); let muted = !NK.soundOn;      // segue o som global, como o feed
    // vídeos com som escolhido: o vídeo fica sempre calado e toca a faixa, a acompanhar o vídeo
    const setMuted = v => { if (!v !== NK.soundOn) { NK.setSound(!v); return; } muted = v; players.forEach((pl, sec) => { pl.video.muted = sounds.has(sec) ? true : muted; }); sounds.forEach((sd, sec) => { const pl = players.get(sec); if (muted) sd.pause(); else if (pl && !pl.video.paused) sd.play(); }); wrap.querySelectorAll('.mute').forEach(b => { b.classList.toggle('off', muted); b.setAttribute('aria-pressed', String(!muted)); }); };
    NK.onSound(wrap, on => setMuted(!on));
    const addOne = p => {
      const K = p.campaignId, cn = h('span', null, f.compact(p.commentsCount || 0)), sn = h('span', null, f.compact(p.shares));
      const guard = fn => async () => { try { await fn(); } catch (x) { NK.toast(x.message, 'bad'); } };
      const lk = NK.likeBtn(p, true), lb = lk.el;
      const sec = h('section', { class: 'reel' + (p.type === 'video' ? ' wide' : ''), style: p.mediaUrl ? null : NK.bg(p.id + p.title), 'data-view': p.id, 'data-camp': K || null });
      if (p.mediaUrl && p.mediaKind === 'video') {
        const pl = NK.player(p, { loop: true, bare: true }), sd = NK.sound(p); pl.video.muted = sd ? true : muted; players.set(sec, pl);
        if (sd) { sounds.set(sec, sd); pl.video.addEventListener('playing', () => { if (!muted) sd.play(); }); pl.video.addEventListener('pause', () => sd.pause()); }
        const pp = h('span', { class: 'play', style: 'display:none' }, NK.icon('play', 26)), line = h('i');
        pl.video.addEventListener('click', () => { pl.video.paused ? pl.play() : pl.pause(); }); pl.video.addEventListener('pause', () => { pp.style.display = ''; }); pl.video.addEventListener('playing', () => { pp.style.display = 'none'; });
        pl.video.addEventListener('timeupdate', () => { if (pl.video.duration) line.style.width = (pl.video.currentTime / pl.video.duration * 100) + '%'; });
        let last = 0; pl.video.addEventListener('pointerup', () => { const t = Date.now(); if (t - last < 300) { lk.like(); const x = h('span', { class: 'burst' }, NK.icon('heart', 96)); sec.appendChild(x); setTimeout(() => x.remove(), 750); } last = t; });      // dois toques = gostar
        [pl.video, pl.msg, pp, h('button', { class: 'mute' + (muted ? ' off' : ''), 'aria-label': 'Som', 'aria-pressed': String(!muted), onclick: () => setMuted(!muted) }, NK.icon('mega', 20)), h('div', { class: 'rprog' }, line)].forEach(x => sec.appendChild(x));
      }
      sec.appendChild(h('div', { class: 'shade', style: 'pointer-events:none' }));
      sec.appendChild(h('div', { class: 'meta col', style: 'gap:8px' }, NK.friendBubble(p, { cls: 'inreel', size: 28 }), h('div', { class: 'row' }, h('button', { class: 'row', onclick: () => { if (opts.onLeave) opts.onLeave(); NK.openProfile(p.mine ? null : p.owner.id); } }, NK.avatar(p.owner, 36), NK.name(p.owner)), p.sponsored ? h('span', { class: 'tag sp' }, 'Patrocinado') : null, !p.mine && !NK.knownOn('fol:' + p.owner.id, p.following) && !p.sponsored && p.owner.id ? NK.followBtn(p.owner, { camp: K }) : null), p.title ? h('div', { class: 'b', style: 'font-size:17px' }, p.title) : null, p.text ? NK.richText(p.text, { lines: 2, cls: 'sm onvid' }) : null, p.soundUrl ? h('div', { class: 'xs row', style: 'gap:6px' }, NK.icon('note', 14), h('span', { class: 'trunc' }, p.soundName || 'Som')) : null, h('div', { class: 'xs' }, (p.category ? p.category + ' · ' : '') + f.compact(p.totalViews || 0) + ' views')));
      sec.appendChild(h('div', { class: 'rs' }, lb, h('button', { 'aria-label': 'Comentários', onclick: () => NK.commentsModal(p, n => { cn.textContent = f.compact(n); }) }, NK.icon('chat', 28), cn),
        p.owner && p.owner.private ? null : NK.repostBtn(p, true), h('button', { 'aria-label': 'Enviar por Direct', onclick: () => NK.sendDirect(p) }, NK.icon('send', 26), h('span', null, 'Enviar')),
        h('button', { 'aria-label': 'Partilhar', onclick: () => NK.share(p, n => { sn.textContent = f.compact(n); }) }, NK.icon('share', 28), sn),
        NK.canSaveVideo(p) ? h('button', { 'aria-label': 'Guardar vídeo', onclick: () => NK.saveVideo(p) }, NK.icon('download', 28), h('span', null, 'Guardar')) : null,
        NK.saveBtn(p, true), p.mine ? NK.ownerMenu(p, true, { onDelete: () => { if (opts.onLeave) opts.onLeave(); NK.render(); }, onEdit: () => NK.toast('Publicação editada.', 'ok') }) : NK.reportBtn(p, true)));
      wrap.appendChild(sec); return sec;
    };
    list.forEach(addOne);
    /* Reels sem fim (23 Nov): a 3 do fim pedem-se mais (opts.more); quando o servidor não tem mais, recomeçam os já
       carregados, baralhados. O Reel seguinte fica a carregar enquanto se vê o actual, para começar sem espera. */
    const known = new Map(list.map(x => [x.id, x])); let moreBusy = false, noMore = !opts.more, total = list.length;
    const grow = async () => {
      if (moreBusy || !opts.more || total > 400) return; moreBusy = true;
      try {
        let fresh = []; if (!noMore) { fresh = ((await opts.more()) || []).filter(x => x && x.id && !known.has(x.id) && (x.type === 'reel' || x.type === 'video')); if (!fresh.length) noMore = true; }
        if (!fresh.length && known.size >= 2) { fresh = [...known.values()].filter(x => !x.sponsored); for (let i = fresh.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [fresh[i], fresh[j]] = [fresh[j], fresh[i]]; } const lastId = wrap.lastChild && wrap.lastChild.dataset.view; if (fresh[0] && fresh[0].id === lastId) fresh.push(fresh.shift()); }
        fresh.forEach(x => { known.set(x.id, x); const sec = addOne(x); io.observe(sec); if (stopWatch.add) stopWatch.add(sec); total++; });
      } catch (e) { /* tenta de novo no próximo Reel */ } moreBusy = false;
    };
    const warm = sec => { const nx = sec && sec.nextElementSibling, pl = nx && players.get(nx); if (pl) { pl.video.preload = 'auto'; pl.attach(); } };
    let current = null;
    const io = new IntersectionObserver(es => es.forEach(e => { const pl = players.get(e.target); if (e.isIntersecting && e.intersectionRatio >= 0.7) { if (current && current !== pl) current.pause(); current = pl || null; if (pl) pl.play(); if (e.target.dataset.view) NK.reelSeen(e.target.dataset.view); warm(e.target); if (opts.more) { let left = 0, n = e.target; while ((n = n.nextElementSibling) && left < 4) left++; if (left < 3) grow(); } } else if (pl) { pl.pause(); if (current === pl) current = null; } }), { root: opts.root || null, threshold: [0, 0.7] });
    wrap.querySelectorAll('.reel').forEach(el => io.observe(el));
    const vis = () => { if (document.hidden && current) current.pause(); }; document.addEventListener('visibilitychange', vis);
    const stopWatch = NK.watch(wrap);
    return { wrap, setMuted, scrollTo: i => { const el = wrap.children[i]; if (el) el.scrollIntoView({ block: 'center' }); }, cleanup: () => { stopWatch(); io.disconnect(); document.removeEventListener('visibilitychange', vis); players.forEach(pl => { pl.pause(); pl.destroy(); }); sounds.forEach(sd => sd.destroy()); } };
  };

  /* Abre um vídeo em ecrã inteiro, com som; deslizar leva aos outros vídeos da página. */
  NK.pageVideos = [];
  NK.openViewer = function (p, only) {
    if (document.querySelector('.rvw')) return; NK.stopSounds();
    const isV = x => x.type === 'video' || x.type === 'reel';
    let list = (only || NK.pageVideos).filter(isV); if (!list.some(x => x.id === p.id)) list = [p].concat(list);
    const start = list.findIndex(x => x.id === p.id), rl = NK.reelList(list, { muted: false, onLeave: () => close(), more: only ? NK.moreReels() : null });
    const ov = h('div', { class: 'rvw', role: 'dialog', 'aria-label': 'Vídeos' }, rl.wrap, h('button', { class: 'rvx', 'aria-label': 'Fechar', onclick: () => close() }, NK.icon('x', 22)));
    const key = e => { if (e.key === 'Escape' && !document.querySelector('.ov')) close(); if (e.key === 'ArrowDown') rl.wrap.scrollBy({ top: rl.wrap.clientHeight, behavior: 'smooth' }); if (e.key === 'ArrowUp') rl.wrap.scrollBy({ top: -rl.wrap.clientHeight, behavior: 'smooth' }); };
    function close() { rl.cleanup(); ov.remove(); document.removeEventListener('keydown', key); document.body.style.overflow = ''; }
    document.querySelectorAll('.media').forEach(el => { if (el._pl) el._pl.pause(); });
    document.body.appendChild(ov); document.body.style.overflow = 'hidden'; document.addEventListener('keydown', key); rl.scrollTo(start);
  };

  /* Faixa de ganhos, visível só ao dono do conteúdo. */
  NK.earnStrip = function (p) {
    const e = p.earn; if (!e) return null;
    if (e.locked) return h('a', { class: 'earn off', href: '#monetizacao' }, NK.icon('coin', 18), h('span', null, 'Este conteúdo não está a gerar receita. ', h('b', null, 'Pede a monetização'), ' para começares a ganhar.'));
    if (!e.eligible && e.flag) return h('div', { class: 'earn off' }, NK.icon('shield', 18), h('span', null, 'Sem monetização: ', h('b', null, e.flag), '. ', e.flagState === 'pending' ? 'A equipa da Nikayia vai rever o caso.' : 'Só os conteúdos originais são pagos.'));      // conteúdo sinalizado como não original (26 Nov 2026)
    if (!e.eligible) return h('div', { class: 'earn off' }, NK.icon('coin', 18), h('span', null, 'Sem monetização: não foi marcado como conteúdo original.'));
    const got = e.earned ? h('span', { class: 'got' }, '+' + f.mzn2(e.earned)) : null;
    if (!e.open) return h('div', { class: 'earn off' }, NK.icon('clock', 18), h('span', null, 'Período de monetização terminado · ', h('b', null, f.num(e.views)), ' visualizações válidas'), got);
    if (e.perView) return h('a', { class: 'earn', href: '#monetizacao' }, NK.icon('coin', 18), h('span', { class: 'grow' }, h('b', { class: 'onway' }, f.mzn2(e.earned)), ' ganhos · ', h('b', null, f.num(e.views)), e.views === 1 ? ' visualização válida' : ' visualizações válidas', h('span', { class: 'dim' }, ' · ' + f.left(e.msLeft))));      // a conta (visualizações × valor) só aparece na página Monetização      // regra de 26 Nov 2026: cada visualização conta
    const ring = h('span', { class: 'ring', role: 'img', 'aria-label': Math.round(e.pct) + '% do próximo bloco' }); ring.style.setProperty('--v', e.pct);
    return h('a', { class: 'earn', href: '#monetizacao' }, ring, h('span', { class: 'grow' }, h('b', null, f.num(e.into) + ' / ' + f.num(e.block)), ' válidas', e.onWay ? [' · ', h('b', { class: 'onway' }, f.mzn2(e.onWay)), ' a caminho'] : null, ' · faltam ', h('b', null, f.num(e.toNext)), ' para +' + f.mzn(e.payout), h('span', { class: 'dim' }, ' · ' + f.left(e.msLeft))), got);
  };

  NK.postCard = function (p) {
    const K = p.campaignId, cmtN = h('span', null, f.compact(p.commentsCount || 0)), shN = h('span', null, f.compact(p.shares));
    const guard = fn => async e => { const b = e.currentTarget; try { await fn(b); } catch (x) { NK.toast(x.message, 'bad'); } };
    const likeO = NK.likeBtn(p), like = likeO.el, save = NK.saveBtn(p);
    const cm = NK.comments(p, n => { cmtN.textContent = f.compact(n); }), cl = h('div', { class: 'cmts', style: 'display:none' }, cm.el);
    const o = p.owner, card = h('article', { class: 'card flat post' + (p.processing ? ' proc' : '') }); card._p = p;
    if (p.processing && p.mine && !NK.config.DEMO) {      // o dono vê o vídeo a ser processado; quando fica pronto, a página actualiza-se sozinha
      const poll = async () => { if (!card.isConnected) return; try { const r = await NK.api.postStatus(p.id); if (!r.processing) { NK.toast(r.removed ? 'Não foi possível processar o vídeo. Tenta publicá-lo de novo.' : 'O teu vídeo já está publicado.', r.removed ? 'bad' : 'ok'); NK.state.profile = null; return NK.render(); } const pr = card.querySelector('.proc .sm'); if (pr && r.progress) pr.textContent = 'A processar… ' + r.progress + '%. Só tu vês esta publicação.'; } catch (e) { /* tenta de novo */ } setTimeout(poll, 12000); };
      setTimeout(poll, 6000);
    }
    if (p.repostBy) card.appendChild(h('button', { class: 'rpby xs', type: 'button', onclick: () => NK.openProfile(p.repostBy.id === (NK.user && NK.user.id) ? null : p.repostBy.id) }, NK.icon('repost', 14), h('span', null, (p.repostBy.id === (NK.user && NK.user.id) ? 'Repostaste' : p.repostBy.name + ' repostou'))));
    const follow = !p.mine && !NK.knownOn('fol:' + o.id, p.following) && !p.sponsored && o.id ? NK.followBtn(o, { camp: K }) : null;
    // as minhas publicações têm o botão ⋯ com Editar e Apagar
    const edWrap = h('span', null, p.edited ? ' · editado' : '');
    /* Legenda como no Instagram (pedido do dono, 26 Nov 2026): nas publicações com fotografia ou vídeo, uma só linha, letra mais pequena,
       com o nome de quem publicou a negrito e "ver mais" no fim da linha; tocar abre o texto todo. */
    const capOf = () => { if (!p.title && !p.text) return null; const who = h('button', { type: 'button', class: 'capwho', translate: 'no', onclick: e => { e.stopPropagation(); NK.openProfile(p.mine ? null : o.id); } }, o.handle || o.name);
      return h('div', { class: 'tx cap' }, NK.richText(p.text || '', { lines: 1, pre: [who, p.title ? h('b', { translate: 'no' }, p.title + (p.text ? ' ·' : '')) : null] })); };
    const txOf = () => p.mediaUrl && !p.processing ? capOf() : (p.title && (p.mediaUrl || !NK.hasMedia(p))) || (p.text && !(p.style && p.style.bg && !p.mediaUrl)) ? h('div', { class: 'tx' }, p.title && (p.mediaUrl || !NK.hasMedia(p)) ? h('div', { class: 'b', style: 'margin-bottom:4px' }, p.title) : null, p.style && p.style.bg && !p.mediaUrl ? null : (p.text ? NK.richText(p.text, { lines: 5 }) : null)) : null;
    const hintOf = () => (NK.autoHint ? NK.autoHint(p, () => { const b = card.querySelector('.act[aria-label="Comentários"]'); if (b) b.click(); }) : null);      // "Comenta QUERO e recebe a resposta no Direct"
    const txBox = h('div', { style: 'display:contents' }, txOf(), hintOf());
    const pollEl = p.poll ? h('div', { class: 'postpoll' }, NK.pollView(p.poll, async opts => { const r = await NK.api.postVote(p.id, opts); p.poll = r; return r; })) : null;      // sondagem: votar e ver as percentagens
    const reHint = () => { txBox.querySelectorAll('.adhint').forEach(x => x.remove()); const hn = hintOf(); if (hn) txBox.appendChild(hn); };
    const refresh = () => { txBox.textContent = ''; const t = txOf(); if (t) txBox.appendChild(t); reHint(); edWrap.textContent = ' · editado'; if (p.style && p.style.bg && !p.mediaUrl) { const md = card.querySelector('.media, .tcard'); const nw = NK.media(p); if (md && nw) { md.replaceWith(nw); if (card.classList.contains('imm')) nw.classList.add('immm'); } } };
    card._refresh = refresh;      // a janela da publicação (computador) actualiza também este cartão depois de editar
    const del = p.mine ? NK.ownerMenu(p, false, { onDelete: () => card.remove(), onEdit: refresh, onAuto: reHint }) : null;
    [h('div', { class: 'hd' }, h('button', { onclick: () => NK.openProfile(p.mine ? null : o.id), 'aria-label': 'Ver perfil de ' + o.name }, NK.avatar(p.mine ? NK.user : o, 42)),
        h('div', { class: 'grow', style: 'min-width:0' }, h('button', { class: 'trunc', style: 'display:block;max-width:100%;text-align:left', onclick: () => NK.openProfile(p.mine ? null : o.id), 'aria-label': 'Ver perfil de ' + o.name }, NK.name(o)), h('div', { class: 'xs mut' }, p.sponsored ? h('span', { class: 'tag sp' }, 'Patrocinado') : ['@' + o.handle + ' · ' + f.ago(p.publishedAt), edWrap, p.category ? ' · ' + p.category : ''])), follow, del, p.mine ? null : NK.reportBtn(p)),
      txBox, pollEl,
      (() => { const md = NK.media(p); if (md) md._like = likeO.like; if (md && md.classList && !p.processing && ((md.classList.contains('media') && (p.mediaKind === 'image' || p.mediaKind === 'video')) || md.classList.contains('gal') || md.classList.contains('tcard'))) { card.classList.add('imm'); md.classList.add('immm'); }      /* também galerias de várias fotografias e textos com fundo (pedido do dono: aplicar a tudo) */      /* telemóvel: fotografia ou vídeo a toda a largura, com o autor por cima e a descrição por baixo (ver CSS .post.imm) */ const fb = NK.friendBubble(p, { cls: md && md.querySelector('.snd, .sndpill') ? 'up' : '' }); if (fb) { if (md) { md.classList.add('hasfb'); md.appendChild(fb); } else return h('div', null, md, h('div', { class: 'fbline' }, fb)); } return md; })(), NK.earnStrip(p),
      p.sponsored && p.cta ? h('div', { style: 'padding:12px 16px 0' }, NK.btn(p.cta, 'block', () => { NK.api.adClick(K).catch(() => {}); NK.openProfile(o.id); })) : null,
      h('div', { class: 'acts' }, like, h('button', { class: 'act', 'aria-label': 'Comentários', 'aria-expanded': 'false', onclick: e => { if (!(NK.isDesk && NK.isDesk())) { NK.commentsModal(p, n => { cmtN.textContent = f.compact(n); }); return; } if (NK.postModal) { card.querySelectorAll('video').forEach(v => v.pause()); NK.postModal(p, 0, { all: true, onCount: (q, n) => { const a = [...document.querySelectorAll('article.post')].find(x => x._p === q), b = a && a.querySelector('.acts button[aria-label="Comentários"] span'); if (b) b.textContent = f.compact(n); } }); return; } const open = cl.style.display === 'none'; cl.style.display = open ? '' : 'none'; e.currentTarget.setAttribute('aria-expanded', String(open)); if (open) { cm.load(); cm.focus(); } } }, NK.icon('chat'), cmtN),
        p.processing || (p.owner && p.owner.private) ? null : NK.repostBtn(p), p.processing ? null : h('button', { class: 'act', 'aria-label': 'Enviar por Direct', title: 'Enviar por Direct', onclick: () => NK.sendDirect(p) }, NK.icon('send')),
        h('button', { class: 'act', 'aria-label': 'Partilhar', onclick: () => NK.share(p, n => { shN.textContent = f.compact(n); }) }, NK.icon('share'), shN), NK.canSaveVideo(p) ? h('button', { class: 'act', 'aria-label': 'Guardar vídeo', title: 'Guardar vídeo', onclick: () => NK.saveVideo(p) }, NK.icon('download')) : null, save,
        p.totalViews ? h('span', { class: 'act', style: 'cursor:default' }, NK.icon('eye'), f.compact(p.totalViews)) : null,
        p.mine && p.type !== 'story' ? h('button', { class: 'act promo', onclick: () => NK.promote({ id: p.id, title: p.title || p.text, type: p.type }) }, NK.icon('mega'), h('span', null, 'Promover publicação')) : null), cl].forEach(x => x && card.appendChild(x));
    return card;
  };

  NK.nearItem = function (c) {
    return h('div', { class: 'near' }, h('div', { class: 'row between' }, h('span', { class: 'sm b trunc' }, c.title), h('span', { class: 'tag' }, NK.typeLabel(c.type))),
      NK.bar(c.pct), h('div', { class: 'row between xs mut' }, h('span', null, f.num(c.views) + ' / ' + f.num(c.nextTarget) + ' views'), h('span', { class: c.msLeft < 6 * 36e5 ? 'warn' : '' }, f.left(c.msLeft))));
  };

  /* Stories agrupados por pessoa, como no Instagram e no WhatsApp: uma bolha por pessoa, com todos os Stories dela
     em sequência (do mais antigo para o mais recente). O anel fica apagado quando já viste todos. */
  function groupStories(list) {
    const by = new Map();
    list.forEach(s => { const k = s.owner.id || s.id; let g = by.get(k); if (!g) by.set(k, g = { owner: s.owner, mine: !!s.mine, items: [] }); g.items.push(s); });
    const groups = [...by.values()]; groups.forEach(g => { g.items.sort((a, b) => a.publishedAt - b.publishedAt); g.seen = g.items.every(x => x.seen); g.last = g.items[g.items.length - 1].publishedAt; });
    return groups.sort((a, b) => (b.mine - a.mine) || (a.seen - b.seen) || b.last - a.last);      // os meus, depois os que ainda não vi, depois os já vistos
  }
  function storyViewer(groups, gStart) {
    let gi = gStart, i = Math.max(0, groups[gi].items.findIndex(x => !x.seen)), timer = null, player = null, snd = null;
    const frame = h('div', { class: 'frame' }), ov = h('div', { class: 'sv', role: 'dialog', 'aria-label': 'Stories', onclick: e => { if (e.target === ov) close(); } }, frame);
    // tempo de cada Story com pausa: pára enquanto a pessoa escreve uma resposta ou vê quem viu
    const DUR = 5000; let left = DUR, startedAt = 0, curBar = null, paused = false;
    const run = () => { if (!curBar) return; startedAt = Date.now(); curBar.style.transition = 'width ' + left + 'ms linear'; curBar.style.width = '100%'; timer = setTimeout(next, left); };
    const pause = () => { if (paused || !curBar) return; paused = true; clearTimeout(timer); left = Math.max(300, left - (Date.now() - startedAt)); const w = curBar.getBoundingClientRect().width, pw = curBar.parentNode.getBoundingClientRect().width; curBar.style.transition = 'none'; curBar.style.width = (pw ? (w / pw * 100) : 0) + '%'; };
    const resume = () => { if (!paused) return; paused = false; requestAnimationFrame(run); };
    const stop = () => { clearTimeout(timer); paused = false; if (player) { try { player.pause(); player.destroy(); } catch (e) { /* ignora */ } player = null; } if (snd) { snd.destroy(); snd = null; } };
    let svLayer = null; const close = (fromBack) => { if (!ov.isConnected) return; stop(); ov.remove(); document.removeEventListener('keydown', key); if (svLayer && fromBack !== true) svLayer.release(); NK.render(); };
    const key = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev(); };
    const next = () => { if (i + 1 < groups[gi].items.length) { i++; show(); } else if (gi + 1 < groups.length) { gi++; i = Math.max(0, groups[gi].items.findIndex(x => !x.seen)); show(); } else close(); };
    const prev = () => { if (i > 0) { i--; show(); } else if (gi > 0) { gi--; i = groups[gi].items.length - 1; show(); } else show(); };
    function show() {
      stop(); const g = groups[gi], s = g.items[i], fc = NK.filterCss(s.filter) ? ';filter:' + NK.filterCss(s.filter) : ''; frame.textContent = ''; frame.style.cssText = NK.bg(s.id + s.text);
      if (s.mediaUrl && s.mediaKind === 'video') { player = NK.player(s, { bare: true, loop: true }); player.video.muted = true; player.video.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0' + fc; frame.appendChild(player.video); player.play(); }
      else if (s.mediaUrl) {      // fotografia inteira, sem cortes: por trás fica a mesma imagem desfocada a encher o ecrã
        frame.appendChild(h('img', { src: s.mediaUrl, alt: '', 'aria-hidden': 'true', style: 'position:absolute;inset:-30px;width:calc(100% + 60px);height:calc(100% + 60px);object-fit:cover;z-index:0;filter:blur(26px) brightness(.55)' }));
        frame.appendChild(h('img', { src: s.mediaUrl, alt: '', style: 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;z-index:0' + fc }));
      }
      snd = NK.sound(s); if (snd) { snd.play(); frame.appendChild(h('div', { class: 'xs row', style: 'position:absolute;left:16px;bottom:calc(76px + var(--safe-b));z-index:2;gap:6px;background:rgba(0,0,0,.45);padding:6px 12px;border-radius:99px;max-width:70%' }, NK.icon('note', 14), h('span', { class: 'trunc' }, snd.name))); }
      const bars = g.items.map((x, k) => { const b = h('i'); if (k < i) b.style.width = '100%'; return h('div', { class: 'prog' }, b); });
      if (!s.seen) { s.seen = true; NK.api.seeStory(s.id); } g.seen = g.items.every(x => x.seen);
      frame.appendChild(h('div', { class: 'col', style: 'position:relative;z-index:2' }, h('div', { class: 'progs' }, bars), h('div', { class: 'row' }, NK.avatar(g.owner, 36), h('div', { class: 'grow' }, h('div', { class: 'b' }, g.mine ? 'O teu story' : g.owner.name), h('div', { class: 'xs' }, f.ago(s.publishedAt) + ' · ' + f.left(s.publishedAt + 864e5 - Date.now()).replace('faltam', 'expira em'))), h('button', { 'aria-label': 'Fechar', onclick: close }, NK.icon('x', 24)))));
      /* Texto do Story (24 Nov, pedido do dono): nunca aparece todo de uma vez. Com fotografia ou vídeo é uma legenda
         pequena em baixo, numa só linha, com "ver mais" ao lado; sem imagem, o texto curto fica grande ao centro e o longo fica
         mais pequeno, com 7 linhas e "ver mais". Abrir o texto pára o tempo do Story; "ver menos" retoma. */
      const txt = String(s.text || '').replace(/\*\*(.+?)\*\*/g, '$1').trim();
      if (txt && !s.mediaUrl && txt.length <= 140 && txt.split('\n').length <= 4) frame.appendChild(h('div', { class: 'cap', style: 'position:relative;z-index:1;text-align:left;flex:1;display:flex;align-items:center;pointer-events:none;white-space:pre-wrap' }, txt));
      else if (txt) {
        const rt = NK.richText(txt, { lines: s.mediaUrl ? 1 : 4 }), cap = h('div', { class: 'scap' + (s.mediaUrl ? ' low' : ' mid') + (snd ? ' snd' : '') }, rt);
        cap.addEventListener('click', e => { if (e.target.closest('.rtmore')) setTimeout(() => { const on = rt.classList.contains('open'); cap.classList.toggle('open', on); on ? pause() : resume(); }, 0); }, true);      // na fase de captura: o botão "ver mais" trava o clique
        cap.addEventListener('click', e => e.stopPropagation());
        frame.appendChild(cap);
      }
      frame.appendChild(h('button', { class: 'svz l', 'aria-label': 'Story anterior', onclick: prev })); frame.appendChild(h('button', { class: 'svz r', 'aria-label': 'Story seguinte', onclick: next }));
      // Story dos outros: responder ou gostar; tudo segue para o Direct de quem publicou, com a ligação do Story
      if (!g.mine && !NK.config.DEMO) {
        const toDm = async (text, like) => { try { const c = await NK.api.chatOpen(g.owner.id); await NK.api.chatSend(c.id, { text: text + '\n' + NK.postLink(s) }); if (like) NK.api.storyReact(s.id).catch(() => {}); return true; } catch (x) { NK.toast(x.message, 'bad'); return false; } };
        const inp = h('input', { class: 'in', maxlength: 500, placeholder: 'Responder a ' + g.owner.name.split(' ')[0] + '…', 'aria-label': 'Responder ao Story', onfocus: pause, onblur: () => { if (!inp.value.trim()) resume(); } });
        /* Gostar do Story: o coração fica vermelho e cheio, aparece um coração grande no meio do Story e o gosto chega
           ao Direct de quem publicou. Tocar outra vez tira o gosto (a mensagem já enviada fica no Direct). */
        const heart = h('button', { type: 'button', class: 'svh', 'aria-label': 'Gostar do Story' }, NK.icon('heart', 26));
        const paintH = () => { heart.classList.toggle('on', !!s.liked); heart.setAttribute('aria-pressed', String(!!s.liked)); heart.setAttribute('aria-label', s.liked ? 'Tirar o gosto do Story' : 'Gostar do Story'); };
        let busy = false;
        heart.onclick = async e => { e.stopPropagation(); if (busy) return; busy = true;
          if (!s.liked) {
            s.liked = true; paintH(); if (heart.animate) heart.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.3,1.6,.5,1)' });
            NK.heartBurst(frame);
            if (await toDm('❤️ Gostou do teu Story', true)) NK.toast('❤️ Gosto enviado para o Direct de ' + g.owner.name.split(' ')[0] + '.', 'ok'); else { s.liked = false; paintH(); }
          } else { s.liked = false; paintH(); NK.api.storyReact(s.id, false).catch(() => {}); }
          busy = false; };
        paintH();
        frame.appendChild(h('form', { class: 'svreply', onclick: e => e.stopPropagation(), onsubmit: async e => { e.preventDefault(); const t = inp.value.trim(); if (!t) return; inp.value = ''; inp.blur(); if (await toDm('💬 Respondeu ao teu Story: ' + t)) NK.toast('Resposta enviada por mensagem.', 'ok'); resume(); } }, inp, h('button', { type: 'submit', class: 'svsend', 'aria-label': 'Enviar resposta' }, NK.icon('send', 18)), heart));
      }
      // O meu Story: quantas pessoas viram e quem (com o coração de quem gostou)
      if (g.mine && !NK.config.DEMO) {
        const cnt = h('span', null, '…'), btn = h('button', { type: 'button', class: 'svviews', onclick: async e => { e.stopPropagation(); pause();
          const box = h('div', { class: 'col', style: 'gap:12px;max-height:60vh;overflow:auto' }, h('p', { class: 'mut sm' }, 'A carregar…'));
          const m = NK.modal('Quem viu', box, { onclose: resume }); m.el.style.zIndex = 95;
          try { const d = await NK.api.storyViewers(s.id); box.textContent = ''; if (!d.viewers.length) box.appendChild(h('p', { class: 'mut sm' }, 'Ainda ninguém viu este Story.'));
            d.viewers.forEach(v => box.appendChild(h('div', { class: 'row between', style: 'gap:10px' }, h('button', { class: 'row', style: 'gap:10px;min-width:0;text-align:left', onclick: () => { m.close(); close(); NK.openProfile(v.id); } }, NK.avatar(v, 40), h('div', { style: 'min-width:0' }, h('div', { class: 'b sm trunc' }, v.name), h('div', { class: 'xs mut' }, f.ago(v.at)))), v.liked ? h('span', { class: 'svlk', title: 'Gostou' }, NK.icon('heart', 20)) : null))); }
          catch (x) { box.textContent = ''; box.appendChild(h('p', { class: 'err' }, x.message)); } } }, NK.icon('eye', 18), cnt, ' visualizações');
        frame.appendChild(h('div', { class: 'svreply mine', onclick: e => e.stopPropagation() }, btn));
        NK.api.storyViewers(s.id).then(d => { cnt.textContent = f.num(d.count || 0); }).catch(() => { cnt.textContent = '0'; });
      }
      curBar = bars[i].firstChild; left = DUR; requestAnimationFrame(run);
    }
    document.body.appendChild(ov); document.addEventListener('keydown', key); svLayer = NK.backLayer(() => close(true)); show();
  }

  /* Fila de Reels no meio do feed (pedido do dono): cartões verticais que mexem (pré-visualização animada do Bunny
     quando o cartão está à vista); tocar abre o ecrã inteiro nesse Reel e deslizar continua pelos outros.
     O primeiro cartão convida a criar um Reel. */
  /* Ordem aleatória dos Reels (pedido do dono): a cada abertura vêm baralhados; os que já foram vistos neste
     aparelho vão para o fim, para aparecerem primeiro os novos. */
  const RS_KEY = 'nk_rseen';
  const rseen = () => { try { return new Set(JSON.parse(localStorage.getItem(RS_KEY) || '[]')); } catch (e) { return new Set(); } };
  NK.reelSeen = id => { try { const a = JSON.parse(localStorage.getItem(RS_KEY) || '[]').filter(x => x !== id); a.push(id); localStorage.setItem(RS_KEY, JSON.stringify(a.slice(-400))); } catch (e) { /* sem armazenamento */ } };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  NK.shuffleReels = list => { const sn = rseen(), ads = list.filter(r => r.sponsored), rest = list.filter(r => !r.sponsored); const out = shuffle(rest.filter(r => !sn.has(r.id))).concat(shuffle(rest.filter(r => sn.has(r.id)))); ads.forEach(a => out.splice(Math.min(out.length, 2 + Math.floor(Math.random() * 4)), 0, a)); return out; };
  NK.moreReels = () => { let page = 0; return () => NK.api.reels(++page).then(r => NK.shuffleReels(r || [])); };      // páginas seguintes dos Reels
  NK.reelShelf = function (reels, opts) {
    opts = opts || {};
    const vids = (reels || []).filter(r => r.mediaUrl && r.mediaKind === 'video' && !r.processing && r.type === 'reel');
    const all = opts.all || vids, row = h('div', { class: 'rsrow' });
    row.appendChild(h('button', { type: 'button', class: 'rsc rsnew', onclick: () => { NK.state.newType = 'reel'; NK.go('criar'); } },
      h('span', { class: 'rsplus' }, NK.icon('plus', 26)), h('b', null, 'Criar Reel'), h('span', { class: 'xs' }, vids.length ? 'Chegam a mais pessoas. Cada visualização vale 0,05 MZN.' : 'Ainda há poucos Reels. Sê dos primeiros e chega a mais pessoas.')));
    const cards = [];
    vids.forEach(r => {
      const hls = /\.m3u8(\?|$)/.test(r.mediaUrl), base = hls ? r.mediaUrl.replace(/playlist\.m3u8.*$/, '') : '', fcss = NK.filterCss ? NK.filterCss(r.filter) : '';
      const vis = hls ? h('img', { src: base + 'thumbnail.jpg', alt: '', loading: 'lazy', decoding: 'async', style: fcss ? 'filter:' + fcss : null }) : h('video', { src: r.mediaUrl + '#t=0.5', muted: true, playsinline: true, loop: true, preload: 'metadata', style: fcss ? 'filter:' + fcss : null });
      if (!hls) vis.muted = true;
      const c = h('button', { type: 'button', class: 'rsc', 'aria-label': 'Ver o Reel de ' + r.owner.name, onclick: () => NK.openViewer(r, all) }, vis, h('span', { class: 'rsshade', 'aria-hidden': 'true' }),
        h('span', { class: 'rsv' }, NK.icon('play', 13), f.compact(r.totalViews || 0)), h('span', { class: 'rsown' }, NK.avatar(r.owner, 22), h('span', { class: 'trunc' }, (r.owner.name || '').split(' ')[0])));
      c._vis = vis; c._anim = hls ? base + 'preview.webp' : null; cards.push(c); row.appendChild(c);
    });
    // movimento: à vista, o cartão passa a mostrar a pré-visualização animada (ou o próprio vídeo, sem som)
    if ('IntersectionObserver' in window && cards.length) {
      const io = new IntersectionObserver(es => es.forEach(e => { const c = e.target, v = c._vis;
        if (!c.isConnected) { io.unobserve(c); return; }
        if (c._anim) { if (e.isIntersecting && !c._animOk) { c._animOk = 1; const im = new Image(); im.onload = () => { v.src = c._anim; c.classList.add('anim'); }; im.src = c._anim; } }
        else if (v.tagName === 'VIDEO') { if (e.isIntersecting && e.intersectionRatio > 0.6) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); } else v.pause(); }
      }), { threshold: [0, 0.6] });
      cards.forEach(c => io.observe(c));
    }
    return h('section', { class: 'card rshelf', 'aria-label': 'Reels' }, h('div', { class: 'row between', style: 'margin-bottom:12px' }, h('h3', { class: 'row', style: 'gap:8px' }, h('span', { class: 'rsic' }, NK.icon('reels', 18)), 'Reels'), vids.length ? h('a', { href: '#reels', class: 'xs gtx b' }, 'Ver todos') : null), row);
  };

  /** Cartão "Sugestões para ti": fila horizontal de pessoas para seguir, no meio do feed. */
  NK.suggestCard = function (list) {
    const row = h('div', { class: 'sgrow' });
    list.forEach(u => { const c = h('div', { class: 'sgc' }, h('button', { class: 'sgx', type: 'button', 'aria-label': 'Esconder ' + u.name, onclick: () => { c.remove(); if (!row.children.length) box.remove(); } }, NK.icon('x', 14)),
      h('button', { type: 'button', class: 'sgav', onclick: () => NK.openProfile(u.id), 'aria-label': 'Ver o perfil de ' + u.name }, NK.avatar(u, 72)),
      h('div', { class: 'b trunc', style: 'max-width:100%' }, u.name), h('div', { class: 'xs mut trunc', style: 'max-width:100%' }, u.handle ? '@' + u.handle : ''), h('div', { class: 'xs dim' }, u.reason || (f.compact(u.followers || 0) + ' seguidores')), NK.followBtn(u, { cls: 'sm block' })); row.appendChild(c); });
    const box = h('section', { class: 'card sgcard', 'aria-label': 'Sugestões para ti' }, h('div', { class: 'row between', style: 'margin-bottom:12px' }, h('h3', null, 'Sugestões para ti'), h('a', { href: '#descobrir', class: 'xs gtx b' }, 'Ver mais')), row);
    return box;
  };

  /* Feed rápido: abre logo com o que foi visto da última vez (guardado neste aparelho) ou com esqueletos,
     e cada parte (publicações, Stories, coluna da direita) aparece assim que chega, sem esperar pelas outras.
     Quando chegam publicações novas e a pessoa já desceu na página, aparece o botão "Novas publicações" em vez de saltar o ecrã. */
  const fkey = () => 'nk_feed_' + (NK.user && NK.user.id);
  const readCache = () => { try { const c = JSON.parse(localStorage.getItem(fkey()) || 'null'); return c && Date.now() - c.at < 2 * 864e5 ? c : null; } catch (e) { return null; } };
  const writeCache = patch => { try { const c = Object.assign(readCache() || {}, patch, { at: Date.now() }); if (c.feed) c.feed = c.feed.slice(0, 30); localStorage.setItem(fkey(), JSON.stringify(c)); } catch (e) { /* aparelho sem espaço: segue sem cache */ } };
  NK.clearFeedCache = () => { try { Object.keys(localStorage).filter(k => k.startsWith('nk_feed_')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* ignora */ } };
  const skelPost = () => h('div', { class: 'card flat post skel', 'aria-hidden': 'true' }, h('div', { class: 'hd' }, h('i', { class: 'sk-c' }), h('div', { class: 'grow col', style: 'gap:6px' }, h('i', { class: 'sk-l', style: 'width:40%' }), h('i', { class: 'sk-l', style: 'width:25%' }))), h('i', { class: 'sk-m' }), h('div', { class: 'acts' }, h('i', { class: 'sk-l', style: 'width:60%' })));

  NK.pages.feed = async function (root) {
    root.classList.remove('page'); root.className = 'page';
    let alive = true, stopW = () => {}, stopA = () => {}, sug = null, drawn = null, pill = null, rls = null;
    const cache = readCache() || {};
    const col = h('div'), rail = h('aside', { class: 'rail' }), list = h('div', { 'aria-live': 'polite' });
    const st = h('div', { class: 'stories', 'aria-label': 'Stories' });
    col.appendChild(st);
    col.appendChild(NK.earnBanner('feed'));      // monetização sempre à vista: convite para quem ainda não ganha, saldo para quem já ganha
    col.appendChild(h('button', { class: 'card row', style: 'width:100%;margin-bottom:16px;text-align:left', onclick: () => NK.go('criar') }, NK.avatar(NK.user, 40), h('span', { class: 'mut grow' }, 'O que queres partilhar hoje?'), NK.icon('img')));
    col.appendChild(list);
    root.appendChild(h('div', { class: 'with-rail' }, col, rail));

    // ── Stories (com contas sugeridas para quem segue pouca gente) ──
    /* Quem está em directo aparece logo a seguir a "Novo story", com o anel a piscar e "AO VIVO"; tocar entra na Live.
       Quem a pessoa segue vem primeiro. A lista actualiza-se de 30 em 30 segundos enquanto o feed está aberto. */
    const liveBox = h('div', { class: 'livebox', style: 'display:contents' }); let liveIds = new Set();
    function drawLives(lv) {
      liveBox.textContent = ''; const shown = (lv || []).filter(l => !l.mine); liveIds = new Set(shown.map(l => l.owner.id)); st.querySelectorAll('.story.sug[data-uid]').forEach(e => { if (liveIds.has(e.dataset.uid)) e.remove(); }); shown.sort((a, b) => (b.following - a.following) || (b.viewers - a.viewers)).slice(0, 12).forEach(l => liveBox.appendChild(h('button', { class: 'story live', type: 'button', 'aria-label': l.owner.name + ' está em directo: ' + l.title, onclick: () => NK.liveWatch(l.id) },
        h('span', { class: 'lring' }, NK.avatar(l.owner, 56), h('span', { class: 'lbadge' }, 'AO VIVO')), h('span', { class: 'trunc', style: 'max-width:68px' }, l.owner.name.split(' ')[0]))));
    }
    function drawStories(stories, sg) {
      st.textContent = ''; st.appendChild(h('button', { class: 'story add', onclick: () => { NK.state.newType = 'story'; NK.go('criar'); } }, h('span', { class: 'av' }, NK.icon('plus', 24)), 'Novo story')); st.appendChild(liveBox);
      if (!stories) { for (let k = 0; k < 6; k++) st.appendChild(h('div', { class: 'story skel', 'aria-hidden': 'true' }, h('i', { class: 'sk-c', style: 'width:60px;height:60px' }), h('i', { class: 'sk-l', style: 'width:44px' }))); return; }
      const groups = groupStories(stories);
      groups.forEach((g, i) => st.appendChild(h('button', { class: 'story' + (g.seen ? ' seen' : ''), 'aria-label': (g.mine ? 'O teu story' : 'Stories de ' + g.owner.name) + ' (' + g.items.length + ')', onclick: () => storyViewer(groups, i) }, NK.avatar(g.owner, 60, true), h('span', { class: 'trunc', style: 'max-width:68px' }, g.mine ? 'O teu' : g.owner.name.split(' ')[0]))));
      const others = groups.filter(g => !g.mine).length, few = !(NK.user.followingCount > 0) || others < 4;
      (few && sg ? sg.filter(u => !liveIds.has(u.id)).slice(0, 10) : []).forEach(u => {
        const pl = h('button', { class: 'sgf', type: 'button', onclick: async e => { e.stopPropagation(); if (pl.disabled) return; pl.disabled = true; pl.textContent = 'A seguir'; pl.classList.add('on'); NK.tick(); try { await NK.api.follow(u.id, true); u.following = true; NK.markKnown('fol:' + u.id, true); NK.toast('Agora segues ' + u.name + '.', 'ok'); } catch (x) { pl.disabled = false; pl.textContent = 'Seguir'; pl.classList.remove('on'); NK.toast(x.message, 'bad'); } } }, 'Seguir');
        st.appendChild(h('div', { class: 'story sug', 'data-uid': u.id, role: 'group', 'aria-label': 'Sugestão: ' + u.name }, h('button', { type: 'button', class: 'sgav', 'aria-label': 'Ver o perfil de ' + u.name, onclick: () => NK.openProfile(u.id) }, NK.avatar(u, 60), h('span', { class: 'sgplus' }, NK.icon('plus', 13))), h('span', { class: 'trunc', style: 'max-width:68px' }, u.name.split(' ')[0]), pl));
      });
    }

    // ── Publicações (com cartões "Sugestões para ti" em sítios diferentes a cada abertura) ──
    function drawFeed(feed) {
      stopW(); stopA(); list.textContent = ''; drawn = feed; if (pill) { pill.remove(); pill = null; }
      if (!feed.length) { list.appendChild(NK.empty('Ainda não há publicações. Segue criadores ou personaliza o teu feed.', NK.btn('Personalizar o meu feed', 'pri', () => NK.go('interesses')))); if (sug && sug.length) list.appendChild(NK.suggestCard(sug.slice(0, 6))); return; }
      const sg = sug || [], chunk = []; for (let i = 0; i < sg.length; i += 6) chunk.push(sg.slice(i, i + 6));
      let nextAt = 2 + Math.floor(Math.random() * 3), ci = 0;
      // filas de Reels: a primeira entre a 2.ª e a 4.ª publicação, depois de 6 a 8 em 6 a 8 (antes 9 a 12), cada uma com Reels diferentes
      let reelAt = rls ? 2 + Math.floor(Math.random() * 3) : -1, ri = 0;
      const reelVids = NK.shuffleReels((rls || []).filter(r => r.mediaUrl && r.mediaKind === 'video' && !r.processing && r.type === 'reel'));
      feed.forEach((p, i) => { list.appendChild(NK.postCard(p));
        if (i + 1 === nextAt && ci < chunk.length) { list.appendChild(NK.suggestCard(chunk[ci++])); nextAt += 5 + Math.floor(Math.random() * 6); if (nextAt === reelAt) nextAt++; }
        if (i + 1 === reelAt && (ri === 0 || ri * 8 < reelVids.length)) { const part = reelVids.slice(ri * 8).concat(reelVids.slice(0, ri * 8)); list.appendChild(NK.reelShelf(part.slice(0, 12), { all: part })); ri++; reelAt += 6 + Math.floor(Math.random() * 3); } });
      NK.pageVideos = feed.slice(); stopW = NK.watch(list); stopA = NK.autoplay(list);
      endless(feed, reelVids, ri);
    }
    /* Feed sem fim (24 Nov): perto do fim pedem-se mais 40 (/v1/feed?page=N). Primeiro chegam todas as publicações de
       quem a pessoa segue, depois o resto. Quando o servidor não tem mais, as já vistas voltam, baralhadas, para o
       feed nunca parar. No ecrã ficam no máximo 600 publicações (depois disso pára de crescer). */
    let endIO = null, endRun = 0;
    function endless(feed, reelVids, ri) {
      if (endIO) endIO.disconnect(); const run = ++endRun; let page = 0, busy = false, done = false, total = feed.length, since = 0;
      const known = new Map(feed.map(x => [x.id, x])), tail = h('div', { class: 'feedend', 'aria-hidden': 'true' }, h('span', { class: 'spin' })); list.appendChild(tail);
      const put = p => { const c = NK.postCard(p); list.insertBefore(c, tail); if (stopW.add) c.querySelectorAll('[data-view]').forEach(stopW.add); if (c.matches && c.matches('[data-view]') && stopW.add) stopW.add(c); NK.pageVideos.push(p); total++; since++;
        if (since >= 7 && reelVids.length > 1) { since = 0; const part = reelVids.slice((ri * 8) % reelVids.length).concat(reelVids.slice(0, (ri * 8) % reelVids.length)); list.insertBefore(NK.reelShelf(part.slice(0, 12), { all: part }), tail); ri++; } };
      async function more() {
        if (busy || !alive || run !== endRun || total >= 600) return; busy = true;
        try {
          let fresh = [];
          for (let k = 0; k < 3 && !done && !fresh.length; k++) { const r = (await NK.api.feed(++page)) || []; if (!r.length) { done = true; break; } fresh = r.filter(x => x && x.id && !known.has(x.id)); }
          if (!alive || run !== endRun) return;
          if (!fresh.length) {      // o servidor não tem mais: recomeça com as já vistas, noutra ordem
            done = true; fresh = [...known.values()].filter(x => !x.sponsored && !x.mine); if (fresh.length < 3) { tail.remove(); if (endIO) endIO.disconnect(); return; }
            for (let i = fresh.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [fresh[i], fresh[j]] = [fresh[j], fresh[i]]; }
            if (!list.querySelector('.feedsep')) list.insertBefore(h('div', { class: 'feedsep' }, h('span', null, 'Já viste tudo o que há de novo'), h('small', null, 'A mostrar de novo publicações que talvez te tenham escapado')), tail); fresh = fresh.slice(0, 30);
          }
          fresh.forEach(x => { known.set(x.id, x); put(x); });
          if (total >= 600) tail.remove();
        } catch (e) { page--; }
        busy = false;
        if (tail.isConnected && tail.getBoundingClientRect().top < window.innerHeight + 900) setTimeout(more, 300);      // ainda à vista: continua
      }
      if ('IntersectionObserver' in window) { endIO = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) more(); }, { rootMargin: '1200px 0px' }); endIO.observe(tail); }
    }
    const newPill = feed => { if (pill) pill.remove(); pill = h('button', { class: 'newpill', type: 'button', onclick: () => { drawFeed(feed); window.scrollTo({ top: 0, behavior: 'smooth' }); } }, NK.icon('arrowup', 16), 'Novas publicações'); document.body.appendChild(pill); };

    // ── Coluna da direita ──
    function drawRail(mon, disc) {
      rail.textContent = '';
      if (mon && mon.near && mon.near.length) rail.appendChild(h('div', { class: 'card col' }, h('div', { class: 'row between' }, h('h3', null, 'Conteúdos perto de monetizar'), h('a', { href: '#monetizacao', class: 'xs gtx b' }, 'Ver tudo')), mon.near.slice(0, 3).map(NK.nearItem)));
      if (disc) rail.appendChild(h('div', { class: 'card col' }, h('h3', null, 'Criadores em ascensão'), disc.rising.filter((u, i, a) => a.findIndex(x => x.id === u.id) === i).slice(0, 4).map(u => h('div', { class: 'row' }, NK.avatar(u, 38), h('div', { class: 'grow' }, h('div', { class: 'trunc' }, NK.name(u)), h('div', { class: 'xs mut' }, u.cat + ' · ' + f.compact(u.followers) + ' seguidores')), NK.followBtn(u)))));
      rail.appendChild(h('p', { class: 'xs dim' }, 'O feed junta quem segues, os teus interesses e conteúdos novos de criadores pequenos. ', h('a', { href: '#interesses', class: 'gtx' }, 'Personalizar o meu feed')));
    }

    // 1) mostra já o que há
    sug = cache.sug || null; rls = cache.reels || null;
    drawStories(cache.stories || null, sug);
    if (cache.feed) drawFeed(cache.feed); else for (let k = 0; k < 3; k++) list.appendChild(skelPost());
    drawRail(cache.mon || null, cache.disc || null);

    // 2) cada parte actualiza-se quando chega, sem esperar pelas outras
    NK.api.feed().then(feed => {
      writeCache({ feed }); if (!alive) return;
      if (!drawn || window.scrollY < 300 || !feed.length) drawFeed(feed); else if (feed[0] && feed[0].id !== drawn[0].id) newPill(feed); else drawFeed(feed);
    }).catch(x => { if (!alive || drawn) return; list.textContent = ''; list.appendChild(NK.empty('Não foi possível carregar o feed. ' + x.message, NK.btn('Tentar de novo', 'pri', () => NK.render()))); });
    Promise.all([NK.api.stories().catch(() => []), NK.api.suggestions ? NK.api.suggestions().catch(() => []) : []]).then(([stories, sg]) => { writeCache({ stories, sug: sg }); if (!alive) return; const had = !!sug; sug = sg; drawStories(stories, sg); if (!had && drawn && drawn.length && sg.length && !list.querySelector('.sgcard')) { const at = list.children[Math.min(list.children.length - 1, 2)]; if (at) at.after(NK.suggestCard(sg.slice(0, 6))); } });
    // Reels para as filas do feed: chegam à parte; se o feed já está desenhado, a fila entra depois da 3.ª publicação
    NK.api.reels().then(r => { r = r || []; writeCache({ reels: r.slice(0, 16) }); if (!alive) return; rls = r; if (drawn && drawn.length) { const vids = NK.shuffleReels(r.filter(x => x.mediaUrl && x.mediaKind === 'video' && !x.processing && x.type === 'reel')), old = list.querySelector('.rshelf'); if (!old) { const posts = list.querySelectorAll('article.post'), at = posts[Math.min(posts.length - 1, 2)]; if (at) at.after(NK.reelShelf(vids.slice(0, 12), { all: vids })); } else if (old.getBoundingClientRect().top > window.innerHeight) old.replaceWith(NK.reelShelf(vids.slice(0, 12), { all: vids })); } }).catch(() => {});
    Promise.all([NK.api.monetization().catch(() => null), NK.api.discover('').catch(() => null)]).then(([mon, disc]) => { if (mon || disc) writeCache({ mon, disc }); if (alive) drawRail(mon, disc); });

    const pollLives = () => { if (!alive || NK.config.DEMO || !NK.api.lives) return; NK.api.lives().then(l => { if (alive) drawLives(l); }).catch(() => {}); };
    pollLives(); const livesT = setInterval(pollLives, 30000);
    /* Acabou uma publicação enviada em segundo plano (24 Nov: o dono publicava um Story e não o via): os Stories
       actualizam-se logo; o feed também, se a pessoa está no topo, senão aparece "Novas publicações". */
    const onPub = () => { if (!alive) return; NK.apiCacheClear && NK.apiCacheClear();
      NK.api.stories().then(stories => { if (!alive) return; writeCache({ stories }); drawStories(stories, sug); }).catch(() => {});
      NK.api.feed().then(feed => { if (!alive) return; writeCache({ feed }); if (window.scrollY < 300) drawFeed(feed); else newPill(feed); }).catch(() => {}); };
    window.addEventListener('nk:published', onPub);
    return () => { alive = false; window.removeEventListener('nk:published', onPub); clearInterval(livesT); stopW(); stopA(); if (endIO) endIO.disconnect(); if (pill) pill.remove(); };
  };


  NK.pages.reels = async function (root) {
    root.className = ''; const list = await NK.api.reels();
    if (!list.length) { root.className = 'page'; root.appendChild(NK.empty('Ainda não há Reels. Sê o primeiro a publicar.', NK.btn('Criar Reel', 'pri', () => { NK.state.newType = 'reel'; NK.go('criar'); }))); return; }
    const rl = NK.reelList(NK.shuffleReels(list), { muted: true, more: NK.moreReels() }); root.appendChild(rl.wrap);
    return rl.cleanup;
  };
})(window.NK);
