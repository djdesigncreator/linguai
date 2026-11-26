/* Nikayia — Lives (Agora.io). O criador transmite câmara e microfone; quem assiste recebe o vídeo com
   poucos segundos de atraso. A biblioteca da Agora só é carregada quando alguém abre uma Live.
   Reacções: cada coração ou emoji sobe no ecrã de toda a gente. Palco: o criador pode pôr até 3 pessoas
   na Live com ele (convidar quem assiste ou aceitar pedidos) e tirá-las quando quiser. */
(function (NK) {
  const h = NK.h, f = NK.fmt;
  let sdk = null;
  const loadSdk = () => sdk || (sdk = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'js/vendor/agora-rtc.min.js'; s.onload = () => { try { window.AgoraRTC.setLogLevel(3); } catch (e) { /* ignora */ } res(window.AgoraRTC); }; s.onerror = () => { sdk = null; rej(new Error('Não foi possível carregar o leitor de Lives. Verifica a ligação.')); }; document.head.appendChild(s); }));
  const camErr = e => { const n = (e && (e.code || e.name)) || ''; if (/PERMISSION|NotAllowed/i.test(n)) return 'A Nikayia precisa de acesso à câmara e ao microfone. Autoriza no browser e tenta de novo.'; if (/NOT_FOUND|DEVICE|NotFound/i.test(n)) return 'Não encontrámos câmara ou microfone neste aparelho.'; if (/NOT_READABLE|NotReadable/i.test(n)) return 'A câmara está a ser usada por outra aplicação.'; return 'Não foi possível iniciar a câmara. ' + ((e && e.message) || ''); };
  const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(s / 60); return (m >= 60 ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  const RX = { heart: '❤️', fire: '🔥', laugh: '😂', clap: '👏', wow: '😮' };
  const HEARTS = ['#ff3d6e', '#ff5a45', '#ff8a1f', '#ff4fa3', '#ffd23f', '#b061ff', '#ff2d55'];
  const heartSvg = c => '<svg viewBox="0 0 24 24" width="100%" height="100%"><path fill="' + c + '" stroke="rgba(255,255,255,.85)" stroke-width="1.2" d="M12 21s-7.8-4.7-9.6-9.4C1.1 8 3.2 4.5 6.8 4.5c2.1 0 3.6 1.1 4.4 2.5h1.6c.8-1.4 2.3-2.5 4.4-2.5 3.6 0 5.7 3.5 4.4 7.1C19.8 16.3 12 21 12 21z"/></svg>';

  /* Moldura comum: palco (vários quadros de vídeo), topo com contadores, corações a subir e conversa em directo. */
  function shell(info, isHost) {
    const tiles = h('div', { class: 'tiles', 'data-n': '1' }), wait = h('div', { class: 'wait' }, isHost ? 'A ligar a câmara…' : 'A entrar na Live…'), fly = h('div', { class: 'hearts', 'aria-hidden': 'true' });
    const cnt = h('span', null, '0'), likes = h('span', null, f.compact(info.hearts || 0)), time = h('span', { class: 'cnt' }, '0:00'), ctl = h('div', { class: 'ctl' });
    const msgs = h('div', { class: 'msgs', 'aria-live': 'polite', 'aria-label': 'Conversa da Live' }), inp = NK.mentions(h('input', { class: 'in', placeholder: 'Comenta…', maxlength: 200, 'aria-label': 'Mensagem' }));
    const closeBtn = h('button', { class: 'rb', style: 'width:42px;height:42px;margin-left:auto', 'aria-label': isHost ? 'Terminar Live' : 'Sair da Live' }, NK.icon('x', 20));
    const stage = h('div', { class: 'stage' }, tiles, wait, fly, h('div', { class: 'lvtop' }, info.owner ? h('button', { class: 'lvhost', type: 'button', 'aria-label': 'Perfil de ' + info.owner.name, onclick: () => { if (!isHost && NK.profileCard) NK.profileCard(info.owner); } }, NK.avatar(info.owner, 34), h('span', { class: 'lvhn' }, h('span', { class: 'lvnm trunc' }, NK.name ? NK.name(info.owner) : info.owner.name), h('span', { class: 'lvtt trunc' }, info.title || ''))) : null, h('span', { class: 'livepill' }, 'Ao vivo'), h('span', { class: 'cnt' }, NK.icon('eye', 15), cnt), h('span', { class: 'cnt likes' }, h('span', { class: 'lh' }, '❤'), likes), time, h('span', { class: 'b trunc lvtitle', style: 'max-width:36vw;text-shadow:0 1px 6px rgba(0,0,0,.7)' }, info.title), closeBtn), ctl);

    // ── Reacções: os toques juntam-se e seguem de segundo a segundo; os da própria pessoa sobem logo ──
    let pend = {}, sendT = null, total = info.hearts || 0, live = 0;
    const flush = () => { sendT = null; const p = pend; pend = {}; Object.keys(p).forEach(k => NK.api.liveReact(info.id, k, p[k]).then(r => { if (r && r.hearts > total) { total = r.hearts; likes.textContent = f.compact(total); } }).catch(() => {})); };
    /* Cada reacção sobe numa curva suave: o invólucro sobe e desvanece; o interior estoira ao nascer e balança de um
       lado para o outro. Usa animações do próprio browser (fluidas, sem pesar no telemóvel). */
    function float(k, x, y, big) {
      if (live > 50 || document.hidden) return; live++;      // tecto de reacções no ecrã: com milhares de pessoas a reagir, o telemóvel continua leve
      const sz = (big ? 44 : 30) + Math.random() * 14, dur = 2200 + Math.random() * 1100, dir = Math.random() < 0.5 ? -1 : 1, amp = 16 + Math.random() * 30;
      const outer = h('span', { class: 'fh' }), inner = h('span', { class: 'fi' });
      if (k === 'heart') inner.innerHTML = heartSvg(HEARTS[Math.floor(Math.random() * HEARTS.length)]); else inner.textContent = RX[k] || '❤️';
      outer.style.cssText = 'width:' + sz + 'px;height:' + sz + 'px;font-size:' + Math.round(sz * 0.86) + 'px;' + (x != null ? 'left:' + x + 'px;right:auto;top:' + y + 'px;bottom:auto;' : 'right:' + (18 + Math.random() * 22) + 'px;');
      outer.appendChild(inner); fly.appendChild(outer);
      const rise = Math.max(110, Math.min(fly.clientHeight * (0.36 + Math.random() * 0.18), outer.offsetTop - 140)), done = () => { outer.remove(); live--; };      // sobe até meio do ecrã, sem tapar o topo
      if (!outer.animate) { outer.classList.add('css'); setTimeout(done, 3200); return; }
      outer.animate([{ transform: 'translate3d(0,0,0)', opacity: 0 }, { opacity: 0.72, offset: 0.06 }, { opacity: 0.72, offset: 0.6 }, { transform: 'translate3d(' + (dir * amp * 0.5) + 'px,' + (-rise) + 'px,0)', opacity: 0 }], { duration: dur, easing: 'cubic-bezier(.25,.65,.35,1)', fill: 'forwards' }).onfinish = done;
      inner.animate([{ transform: 'translateX(0) scale(.2) rotate(0deg)' }, { transform: 'translateX(0) scale(1.28) rotate(' + (-dir * 10) + 'deg)', offset: 0.07 }, { transform: 'translateX(0) scale(1) rotate(0deg)', offset: 0.15 },
        { transform: 'translateX(' + (dir * amp) + 'px) scale(1) rotate(' + (dir * 12) + 'deg)', offset: 0.4 }, { transform: 'translateX(' + (-dir * amp * 0.7) + 'px) scale(.95) rotate(' + (-dir * 9) + 'deg)', offset: 0.7 }, { transform: 'translateX(' + (dir * amp * 0.3) + 'px) scale(.8) rotate(0deg)' }],
        { duration: dur, easing: 'ease-in-out', fill: 'forwards' });
    }
    function react(k, x, y) {
      float(k, x, y, true); if (Math.random() < 0.5) setTimeout(() => float(k), 120);      // um toque solta às vezes um segundo mais pequeno: fica mais vivo
      total++; likes.textContent = f.compact(total); pend[k] = (pend[k] || 0) + 1; if (!sendT) sendT = setTimeout(flush, 900);
      if (heartBtn.animate) heartBtn.animate([{ transform: 'scale(1)' }, { transform: 'scale(.82)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
      if (navigator.vibrate) try { navigator.vibrate(10); } catch (e) { /* ignora */ }
    }
    // as reacções dos outros chegam de 2,5 em 2,5 s: espalham-se por esse intervalo para subirem como um fio contínuo
    let incoming = 0; const burst = (k, n) => { const c = Math.min(n, 14); for (let i = 0; i < c; i++) { if (++incoming > 30) { incoming--; break; } setTimeout(() => { incoming--; float(k); }, Math.random() * 2400); } };
    // tocar duas vezes no vídeo = coração no sítio do toque
    let lastTap = 0; stage.addEventListener('pointerup', e => { if (e.target.closest('button,input,form,.tile .tx')) return; const t = Date.now(); if (t - lastTap < 320) { const b = stage.getBoundingClientRect(); react('heart', e.clientX - b.left - 24, e.clientY - b.top - 24); lastTap = 0; } else lastTap = t; });
    const heartBtn = h('button', { class: 'hbtn', type: 'button', 'aria-label': 'Enviar coração', onclick: () => react('heart') }, h('span'));
    heartBtn.querySelector('span').innerHTML = heartSvg('#ff3d6e');
    const emo = h('div', { class: 'emo', style: 'display:none' }, Object.keys(RX).map(k => h('button', { type: 'button', 'aria-label': 'Reagir ' + RX[k], onclick: () => react(k) }, RX[k])));
    const emoBtn = h('button', { class: 'hbtn ghost', type: 'button', 'aria-label': 'Mais reacções', onclick: () => { emo.style.display = emo.style.display === 'none' ? '' : 'none'; } }, '😊');

    let replyTo = null; const rbar = h('div', { class: 'lrbar', style: 'display:none' });
    const setReply = m => { replyTo = m; rbar.textContent = ''; rbar.style.display = m ? '' : 'none'; if (!m) { inp.placeholder = 'Comenta…'; return; } rbar.appendChild(h('span', { class: 'trunc' }, 'A responder a ', h('b', null, m.user.name), ': ' + m.text)); rbar.appendChild(h('button', { type: 'button', 'aria-label': 'Cancelar resposta', onclick: () => setReply(null) }, NK.icon('x', 14))); inp.placeholder = 'Responde a ' + m.user.name + '…'; inp.focus(); };
    const form = h('form', { onsubmit: async e => { e.preventDefault(); const t = inp.value.trim(); if (!t) return; inp.value = ''; const rt = replyTo; setReply(null); try { await NK.api.liveChat(info.id, t, rt && rt.seq); poll(); } catch (x) { NK.toast(x.message, 'bad'); } } }, inp, NK.emojiBtn(inp, 'lvemo'), h('button', { class: 'btn pri sm', type: 'submit', 'aria-label': 'Enviar' }, NK.icon('send', 16)), emoBtn, heartBtn);
    const hasTx = () => form.classList.toggle('has', !!inp.value.trim()); inp.addEventListener('input', hasTx); form.addEventListener('submit', () => setTimeout(hasTx, 0));
    const el = h('div', { class: 'lv' + (isHost ? ' host' : ''), role: 'dialog', 'aria-label': 'Live: ' + info.title }, stage, h('div', { class: 'chat' }, msgs, emo, rbar, form));

    // ── Quadros de vídeo: o criador e os convidados ──
    const T = new Map();
    function tile(key, user, opts) {
      opts = opts || {}; let t = T.get(key); if (t) return t;
      const box = h('div', { class: 'vbox' }), ph = h('div', { class: 'ph' }, NK.avatar(user || {}, 64), h('span', { class: 'xs' }, opts.waitText || 'A ligar…'));
      const tag = h('div', { class: 'tx' }, h('span', { class: 'trunc' }, (user && user.name) || ''), opts.badge ? h('span', { class: 'tb' }, opts.badge) : null, opts.onRemove ? h('button', { class: 'tr', type: 'button', 'aria-label': 'Tirar ' + ((user && user.name) || '') + ' da Live', onclick: e => { e.stopPropagation(); opts.onRemove(); } }, NK.icon('x', 14)) : null);
      const tEl = h('div', { class: 'tile' + (key === 'h' ? ' main' : '') }, ph, box, tag); t = { el: tEl, box, ph, user }; T.set(key, t);
      if (key === 'h') tiles.prepend(tEl); else tiles.appendChild(tEl); tiles.setAttribute('data-n', String(T.size)); el.classList.toggle('multi', T.size > 1); return t;
    }
    const dropTile = key => { const t = T.get(key); if (!t) return; t.el.remove(); T.delete(key); tiles.setAttribute('data-n', String(Math.max(1, T.size))); el.classList.toggle('multi', T.size > 1); };
    const showVideo = (key, on) => { const t = T.get(key); if (t) t.ph.style.display = on ? 'none' : ''; };

    let since = 0, rs = null, timer = null, onEnded = null, onState = null, busy = false, warned = false;
    let skew = info.now ? info.now - Date.now() : 0, started = Date.now() + skew, endsAt = info.endsAt || 0;      // relógio do servidor, para o tempo bater certo em todos os aparelhos
    async function poll() {
      if (busy) return; busy = true;
      try { const s = await NK.api.liveState(info.id, since, rs); if (s.ended) { if (onEnded) onEnded(s.reason); return; }
        cnt.textContent = f.compact(s.viewers); if (s.startedAt) started = s.startedAt; if (s.now) skew = s.now - Date.now(); endsAt = s.endsAt || 0;
        if (s.hearts > total) { total = s.hearts; likes.textContent = f.compact(total); }
        if (rs != null) (s.rx || []).forEach(x => Object.keys(x.c || {}).forEach(k => { const n = x.c[k] - ((x.mine && x.mine[k]) || 0); if (n > 0) burst(k, n); }));      // contagens por segundo; as próprias já subiram no momento do toque
        if (s.rseq != null) rs = Math.max(rs || 0, s.rseq);      // o primeiro pedido só traz o total; a partir daí chegam as novas
        const stick = msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 80, fresh = [];
        (s.chat || []).forEach(m => { since = Math.max(since, m.seq);
          if (m.del) { const x = msgs.querySelector('[data-seq="' + m.del + '"]'); if (x) x.remove(); return; }
          if (m.sys) { msgs.appendChild(h('div', { class: 'sysmsg' }, m.text)); return; }
          const can = isHost || (m.user && m.user.id === NK.user.realId);      // cada um apaga as suas; o criador apaga qualquer uma
          const row = h('div', { class: 'lmsg' + (m.host ? ' hostmsg' : '') + (can ? ' candel' : ''), 'data-seq': m.seq, title: 'Toca para responder', onclick: () => setReply(m) }, h('span', { class: 'lav' }, NK.avatar(m.user, 30)), h('div', { class: 'lmb' }, m.reply ? h('div', { class: 'mq trunc' }, '↪ ' + m.reply.name + ': ' + m.reply.text) : null, h('b', null, m.user.name), NK.linkify(m.text)), can ? h('button', { type: 'button', class: 'mdel', 'aria-label': 'Apagar mensagem', onclick: async e => { e.stopPropagation(); try { await NK.api.liveDelMsg(info.id, m.seq); row.remove(); } catch (x) { NK.toast(x.message, 'bad'); } } }, NK.icon('trash', 14)) : null);
          msgs.appendChild(row); fresh.push(row); });
        while (msgs.childElementCount > 120) msgs.firstChild.remove();
        // as mensagens novas entram por baixo, uma a uma, e a conversa sobe suavemente (como no TikTok)
        fresh.forEach((r, i) => { if (r.animate) r.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: i * 70, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' }); });
        if (stick && fresh.length) requestAnimationFrame(() => msgs.scrollTo({ top: msgs.scrollHeight, behavior: 'smooth' }));
        if (onState) onState(s);
      } catch (e) { /* tenta de novo no próximo ciclo */ } finally { busy = false; }
    }
    const tick = setInterval(() => {
      const t = Date.now() + skew;
      if (!isHost || !endsAt) { time.textContent = clock(t - started); return; }
      const left = endsAt - t; time.textContent = 'Restam ' + clock(left); time.classList.add('left'); time.classList.toggle('soon', left <= 60000);
      if (left <= 60000 && !warned) { warned = true; NK.toast('Falta 1 minuto para a Live terminar.'); }
    }, 1000);
    return { el, wait, ctl, closeBtn, tile, dropTile, showVideo, T, poll, react,
      start: (endFn, stateFn) => { onEnded = endFn; onState = stateFn; poll(); timer = setInterval(poll, 2500); },
      stop: () => { clearInterval(timer); clearInterval(tick); if (sendT) { clearTimeout(sendT); flush(); } el.remove(); document.body.style.overflow = ''; },
      mount: () => { document.body.appendChild(el); document.body.style.overflow = 'hidden'; } };
  }

  /* Vídeo de outras pessoas: só se mostra quem o servidor diz que está no palco (o criador e os convidados). */
  function remote(client, ui, allowed) {
    const keyOf = uid => (uid === 1 ? 'h' : 'g' + uid);
    const play = async (user, type) => {
      if (!allowed().has(user.uid)) return;
      try { await client.subscribe(user, type); } catch (e) { return; }
      if (type === 'video') { const t = T(user.uid); if (t) { t.box.textContent = ''; user.videoTrack.play(t.box, { fit: ui.T.size > 1 ? 'cover' : 'contain' }); ui.showVideo(keyOf(user.uid), true); ui.wait.style.display = 'none'; } }
      else user.audioTrack.play();
    };
    const T = uid => ui.T.get(keyOf(uid));
    client.on('user-published', play);
    client.on('user-unpublished', (user, type) => { if (type === 'video') ui.showVideo(keyOf(user.uid), false); });
    client.on('user-left', user => ui.showVideo(keyOf(user.uid), false));
    return {
      /** Volta a ver quem está publicado: para os convidados que acabaram de entrar e para tirar quem saiu. */
      sync: () => { (client.remoteUsers || []).forEach(u => { const ok = allowed().has(u.uid); if (!ok) { if (u.videoTrack || u.audioTrack) client.unsubscribe(u).catch(() => {}); return; } if (u.hasVideo && T(u.uid) && T(u.uid).ph.style.display !== 'none') play(u, 'video'); if (u.hasAudio && !u.audioTrack) play(u, 'audio'); }); }
    };
  }
  /* Actualiza os quadros dos convidados conforme a lista do servidor. */
  function syncGuests(ui, guests, self, onRemove) {
    const want = new Set(guests.map(g => 'g' + g.uid));
    [...ui.T.keys()].forEach(k => { if (k !== 'h' && k !== 'me' && !want.has(k)) ui.dropTile(k); });
    guests.forEach(g => { if (self && g.uid === self) return; ui.tile('g' + g.uid, g.user, { onRemove: onRemove ? () => onRemove(g) : null }); });
  }

  /* Formulário antes de transmitir. */
  NK.liveSetup = function (opt) {
    opt = opt || {}; const grp = opt.group || null;      // Live só para os membros de um grupo
    const title = h('input', { class: 'in', maxlength: 80, placeholder: 'Sobre o que vais falar?' }), cat = h('select', { class: 'in' }, h('option', { value: '' }, 'Escolhe uma categoria'), NK.api.cats.map(c => h('option', { value: c }, c))), err = h('div', { class: 'err', role: 'alert' });
    // Lives pagas: contas com o selo de verificado ou com a monetização aprovada
    const canPaid = !grp && NK.user && (NK.user.monetization === 'approved' || NK.user.verified) && !NK.config.DEMO; let paid = false, minP = 50, maxP = 5000;
    const price = h('input', { class: 'in', type: 'number', min: 50, step: 10, inputmode: 'numeric', placeholder: 'Preço da entrada, em MZN', 'aria-label': 'Preço da entrada em MZN' }), priceBox = h('div', { class: 'col', style: 'display:none;gap:6px' }, price, h('span', { class: 'xs mut' }, 'Quem quiser assistir paga este valor antes de entrar. A tua parte entra no teu saldo.'));
    const tog = h('div', { class: 'chips' }), drawT = () => { tog.textContent = ''; [[false, 'Gratuita'], [true, 'Paga']].forEach(([v, l]) => tog.appendChild(h('button', { type: 'button', class: 'chip' + (paid === v ? ' on' : ''), onclick: () => { paid = v; priceBox.style.display = v ? '' : 'none'; drawT(); if (v) price.focus(); } }, l))); }; drawT();
    const paidRow = grp ? null : canPaid ? h('div', { class: 'col', style: 'gap:8px' }, NK.field('Entrada', tog), priceBox) : (NK.config.DEMO ? null : h('p', { class: 'xs mut' }, 'As Lives pagas ficam disponíveis para contas com o selo de verificado ou com a monetização activa.'));
    if (canPaid) NK.api.serverConfig().then(c => { if (c.payments === false) { paidRow.textContent = ''; paidRow.appendChild(h('p', { class: 'xs mut' }, 'As Lives pagas ficam disponíveis quando o pagamento por cartão estiver ligado.')); paid = false; return; } minP = c.liveMinPrice || 50; maxP = c.liveMaxPrice || 5000; price.min = minP; price.placeholder = 'Preço da entrada, em MZN (mínimo ' + minP + ')'; }).catch(() => {});
    const go = NK.btn('Entrar em directo', 'pri block', async () => {
      if (!title.value.trim()) { err.textContent = 'Dá um título à tua Live.'; return; }
      const pv = paid ? Math.round(+price.value) : 0; if (paid && !(pv >= minP && pv <= maxP)) { err.textContent = 'O preço da entrada tem de ficar entre ' + f.mzn(minP) + ' e ' + f.mzn(maxP) + '.'; return; }
      err.textContent = ''; go.disabled = true; go.lastChild.textContent = 'A preparar…';
      try { const info = await NK.api.liveStart({ title: title.value.trim(), category: cat.value, price: pv || undefined, groupId: grp ? grp.id : undefined }); m.close(); host(info); }
      catch (x) { err.textContent = x.message; go.disabled = false; go.lastChild.textContent = 'Entrar em directo'; }
    }, 'live');
    const cap = NK.user && NK.user.verified ? null : h('p', { class: 'sm', style: 'display:flex;gap:8px;align-items:flex-start' }, NK.icon('clock', 16), h('span', null, 'Sem selo de verificado, cada Live dura até 15 minutos. Com o selo transmites sem limite.'));
    if (cap && !NK.config.DEMO) fetch((NK.config.API_URL || '') + '/v1/config').then(r => r.json()).then(c => { if (c.liveFreeMinutes) cap.lastChild.textContent = 'Sem selo de verificado, cada Live dura até ' + c.liveFreeMinutes + ' minutos. Com o selo transmites sem limite.'; }).catch(() => {});
    const m = NK.modal(grp ? 'Live do grupo' : 'Iniciar Live', h('div', { class: 'col' }, grp ? h('div', { class: 'note row', style: 'gap:10px' }, NK.icon('lock', 18), h('span', { class: 'sm' }, 'Só os membros do grupo "' + grp.title + '" vêem e entram nesta Live, e só eles recebem o aviso.')) : null, NK.field('Título', title), NK.field('Categoria', cat), paidRow, h('p', { class: 'sm mut' }, grp ? 'Vamos pedir acesso à câmara e ao microfone. Fica também uma mensagem na conversa do grupo.' : 'Vamos pedir acesso à câmara e ao microfone. Quem te segue recebe uma notificação quando começares. Podes convidar até 3 pessoas para a Live contigo.'), cap, err, go));
    title.focus();
  };

  /* Painel do criador: pedidos para entrar, quem está no palco e quem está a assistir. */
  async function peoplePanel(info, onChange) {
    const box = h('div', { class: 'col', style: 'gap:14px' }, h('p', { class: 'mut sm' }, 'A carregar…'));
    const m = NK.modal('Pessoas na Live', box); m.el.style.zIndex = 80;
    const row = (u, right, sub) => h('div', { class: 'row between', style: 'gap:10px' }, h('div', { class: 'row', style: 'gap:10px;min-width:0' }, NK.avatar(u, 40), h('div', { style: 'min-width:0' }, h('div', { class: 'b sm trunc' }, u.name), h('div', { class: 'xs mut trunc' }, sub || '@' + (u.handle || '')))), h('div', { class: 'row', style: 'gap:6px;flex:none' }, right));
    const act = (label, cls, fn) => NK.btn(label, 'sm ' + (cls || ''), async e => { const b = e.currentTarget; b.disabled = true; try { await fn(); await draw(); if (onChange) onChange(); } catch (x) { NK.toast(x.message, 'bad'); b.disabled = false; } });
    async function draw() {
      let d; try { d = await NK.api.livePeople(info.id); } catch (x) { box.textContent = ''; box.appendChild(h('p', { class: 'err' }, x.message)); return; }
      box.textContent = ''; const full = d.guests.length >= d.max, reqs = d.viewers.filter(v => v.requested && !v.guest);
      box.appendChild(h('div', { class: 'b sm' }, 'Na Live contigo (' + d.guests.length + ' de ' + d.max + ')'));
      box.appendChild(d.guests.length ? h('div', { class: 'col', style: 'gap:10px' }, d.guests.map(g => row(g.user, act('Tirar', '', () => NK.api.liveRemove(info.id, g.user.id)), 'No palco'))) : h('p', { class: 'xs mut' }, 'Ainda ninguém. Convida alguém de quem está a assistir.'));
      if (reqs.length) { box.appendChild(h('div', { class: 'b sm' }, 'Pedidos para entrar (' + reqs.length + ')')); box.appendChild(h('div', { class: 'col', style: 'gap:10px' }, reqs.map(v => row(v.user, [act('Aceitar', 'pri', () => NK.api.liveInvite(info.id, v.user.id)), act('Recusar', 'ghost', () => NK.api.liveRemove(info.id, v.user.id))], 'Quer entrar na Live')))); }
      const rest = d.viewers.filter(v => !v.guest && !v.requested);
      box.appendChild(h('div', { class: 'b sm' }, 'A assistir (' + rest.length + ')'));
      box.appendChild(rest.length ? h('div', { class: 'col', style: 'gap:10px;max-height:42vh;overflow:auto' }, rest.map(v => row(v.user, v.invited ? h('span', { class: 'xs mut' }, 'Convidado…') : full ? h('span', { class: 'xs dim' }, 'Palco cheio') : act('Convidar', '', () => NK.api.liveInvite(info.id, v.user.id))))) : h('p', { class: 'xs mut' }, 'Ainda ninguém está a assistir.'));
    }
    draw(); return m;
  }

  async function host(info) {
    const ui = shell(info, true); ui.mount();
    let client = null, mic = null, cam = null, facing = 'user', done = false, guests = [];
    const allowed = () => new Set(guests.map(g => g.uid));
    const me = ui.tile('h', NK.user, { badge: 'Tu' });
    const cleanup = async (tell) => { if (done) return; done = true; try { if (mic) mic.close(); if (cam) cam.close(); if (client) await client.leave(); } catch (e) { /* ignora */ } if (tell) { try { const r = await NK.api.liveEnd(info.id); NK.toast('Live terminada.' + (r.peak ? ' Máximo de ' + f.num(r.peak) + ' a assistir.' : ''), 'ok'); } catch (e) { /* ignora */ } } ui.stop(); window.removeEventListener('pagehide', bye); NK.render(); };
    const bye = () => { try { fetch((NK.config.API_URL || '') + '/v1/lives/' + info.id + '/end', { method: 'POST', keepalive: true, headers: { Authorization: 'Bearer ' + NK.sessionToken() } }); } catch (e) { /* ignora */ } };   // fechar o separador termina a Live
    const confirmEnd = () => { const m = NK.modal('Terminar a Live?', h('div', { class: 'col' }, h('p', { class: 'mut' }, 'A transmissão acaba para toda a gente.'), h('div', { class: 'row', style: 'justify-content:flex-end' }, NK.btn('Continuar em directo', 'ghost', () => m.close()), NK.btn('Terminar', 'pri', () => { m.close(); cleanup(true); })))); m.el.style.zIndex = 80; };
    ui.closeBtn.onclick = confirmEnd; window.addEventListener('pagehide', bye);
    let rem = null;
    try {
      const A = await loadSdk();
      client = A.createClient({ mode: 'live', codec: 'vp8' }); await client.setClientRole('host');
      client.on('token-privilege-will-expire', async () => { try { const t = await NK.api.liveToken(info.id); await client.renewToken(t.token); } catch (e) { /* ignora */ } });
      client.on('connection-state-change', st => { if (st === 'RECONNECTING') NK.toast('Ligação fraca. A tentar recuperar…'); });
      rem = remote(client, ui, allowed);
      [mic, cam] = await A.createMicrophoneAndCameraTracks({ AEC: true, ANS: true }, { encoderConfig: '480p_1', facingMode: facing, optimizationMode: 'motion' });
      cam.play(me.box, { mirror: true, fit: 'cover' }); ui.showVideo('h', true); ui.wait.textContent = 'A entrar em directo…';      // a pessoa vê-se logo, antes de a ligação ficar pronta
      await client.join(info.appId, info.channel, info.token, info.uid);
      await client.publish([mic, cam]); ui.wait.remove();
    } catch (e) { NK.toast(e && (e.code || e.name) ? camErr(e) : ((e && e.message) || 'Não foi possível iniciar a Live.'), 'bad'); return cleanup(true); }
    const micB = h('button', { class: 'rb', 'aria-label': 'Ligar ou desligar o microfone', 'aria-pressed': 'false', onclick: async () => { const on = micB.classList.toggle('off'); micB.setAttribute('aria-pressed', String(on)); await mic.setMuted(on); NK.toast(on ? 'Microfone desligado.' : 'Microfone ligado.'); } }, NK.icon('mic', 22));
    const camB = h('button', { class: 'rb', 'aria-label': 'Ligar ou desligar a câmara', 'aria-pressed': 'false', onclick: async () => { const on = camB.classList.toggle('off'); camB.setAttribute('aria-pressed', String(on)); await cam.setMuted(on); NK.toast(on ? 'Câmara desligada.' : 'Câmara ligada.'); } }, NK.icon('cam', 22));
    const flipB = h('button', { class: 'rb', 'aria-label': 'Trocar de câmara', onclick: async () => { facing = facing === 'user' ? 'environment' : 'user'; try { await cam.setDevice({ facingMode: facing }); } catch (e) { NK.toast('Este aparelho só tem uma câmara.'); facing = 'user'; } } }, NK.icon('flip', 22));
    const badge = h('i', { class: 'nb', style: 'display:none' }), pplB = h('button', { class: 'rb', 'aria-label': 'Pessoas: convidar ou tirar da Live', onclick: () => peoplePanel(info, () => ui.poll()) }, NK.icon('user', 22), badge);
    ui.ctl.appendChild(pplB); ui.ctl.appendChild(micB); ui.ctl.appendChild(camB); ui.ctl.appendChild(flipB); ui.ctl.appendChild(h('button', { class: 'rb end', onclick: confirmEnd }, 'Terminar'));
    let seenReq = new Set();
    ui.start(why => { if (done) return; NK.toast(why === 'time_limit' ? 'A tua Live chegou ao limite de ' + (info.limitMin || 15) + ' minutos. Com o selo de verificado transmites sem limite.' : 'A Live terminou.'); cleanup(false); },
      s => {
        guests = s.guests || []; syncGuests(ui, guests, null, g => { const m = NK.modal('Tirar ' + g.user.name + '?', h('div', { class: 'col' }, h('p', { class: 'mut' }, 'Sai do palco e volta a assistir como as outras pessoas.'), h('div', { class: 'row', style: 'justify-content:flex-end' }, NK.btn('Cancelar', 'ghost', () => m.close()), NK.btn('Tirar', 'pri', async () => { m.close(); try { await NK.api.liveRemove(info.id, g.user.id); ui.poll(); } catch (x) { NK.toast(x.message, 'bad'); } })))); m.el.style.zIndex = 80; }); rem.sync();
        const reqs = s.requests || []; badge.textContent = reqs.length; badge.style.display = reqs.length ? '' : 'none';
        reqs.forEach(q => { if (seenReq.has(q.user.id)) return; seenReq.add(q.user.id); NK.toast(q.user.name + ' quer entrar na Live. Toca em Pessoas para aceitar.'); });
      });
  }

  NK.liveWatch = async function (id) {
    let info; try { info = await NK.api.liveToken(id); } catch (x) { NK.toast(x.message, 'bad'); NK.render(); return; }
    if (info.payRequired) {      // Live paga: primeiro o pagamento da entrada, confirmado pelo servidor; só depois o vídeo
      const err = h('div', { class: 'err', role: 'alert' }), pm = NK.payMethods();
      const go = NK.btn('Pagar ' + f.mzn(info.price), 'pri block', async () => { err.textContent = ''; go.disabled = true; try { const p = await NK.api.livePay(id, pm.get(), pm.payer()); m.close(); if (await NK.checkout(p, { title: 'Entrada na Live', what: info.title, done: 'Pagamento confirmado. A entrar na Live…' })) NK.liveWatch(id); } catch (x) { err.textContent = x.message; go.disabled = false; } }, 'wallet');
      const m = NK.modal('Live paga', h('div', { class: 'col' }, h('div', null, h('div', { class: 'b' }, info.title), h('div', { class: 'sm mut' }, 'de ' + info.owner.name)), h('div', { class: 'card stat hero' }, h('div', { class: 'sm mut' }, 'Entrada'), h('div', { class: 'v' }, f.mzn(info.price))), info.payments === false ? h('p', { class: 'sm warn' }, 'O pagamento ainda não está disponível.') : [NK.field('Método de pagamento', pm.el), go], err, h('p', { class: 'xs dim' }, 'Pagas uma vez e podes entrar e sair desta Live enquanto ela durar.')));
      return;
    }
    const ui = shell(info, false); ui.mount();
    let A = null, client = null, done = false, guests = info.guests || [], stage = null, asking = false, rem = null;      // stage: { uid, mic, cam } quando a pessoa está no palco
    const allowed = () => { const s = new Set([info.hostUid]); guests.forEach(g => { if (!stage || g.uid !== stage.uid) s.add(g.uid); }); return s; };
    ui.tile('h', info.owner, { waitText: 'À espera do vídeo…' }); syncGuests(ui, guests, null, null);
    const leaveStage = async (msg) => {
      if (!stage) return; const st = stage; stage = null;
      try { await client.unpublish(); } catch (e) { /* ignora */ } try { st.mic.close(); st.cam.close(); } catch (e) { /* ignora */ }
      ui.dropTile('me'); drawCtl();
      try { await client.leave(); const t = await NK.api.liveToken(id); client = newClient(); await client.setClientRole('audience', { level: 1 }); await client.join(t.appId, t.channel, t.token, null); } catch (e) { /* tenta seguir só com o estado */ }
      if (msg) NK.toast(msg);
    };
    const cleanup = async (msg) => { if (done) return; done = true; if (stage) { try { await NK.api.liveRemove(id); } catch (e) { /* ignora */ } try { stage.mic.close(); stage.cam.close(); } catch (e) { /* ignora */ } } try { if (client) await client.leave(); } catch (e) { /* ignora */ } ui.stop(); if (msg) NK.toast(msg); NK.render(); };
    function newClient() {
      const c = A.createClient({ mode: 'live', codec: 'vp8' });
      c.on('token-privilege-will-expire', async () => { try { const t = stage ? await NK.api.liveJoin(id) : await NK.api.liveToken(id); await c.renewToken(t.token); } catch (e) { if (stage) leaveStage('Saíste do palco.'); } });
      rem = remote(c, ui, allowed); return c;
    }
    async function goOnStage() {
      if (stage || asking) return; asking = true;
      let j, mic, cam;
      try {
        j = await NK.api.liveJoin(id);
        [mic, cam] = await A.createMicrophoneAndCameraTracks({ AEC: true, ANS: true }, { encoderConfig: '480p_1', facingMode: 'user', optimizationMode: 'motion' });
        await client.leave(); client = newClient(); await client.setClientRole('host');
        await client.join(j.appId, j.channel, j.token, j.uid); await client.publish([mic, cam]);
        stage = { uid: j.uid, mic, cam, facing: 'user' }; const t = ui.tile('me', NK.user, { badge: 'Tu', onRemove: () => NK.api.liveRemove(id).then(() => leaveStage('Saíste do palco.')).catch(x => NK.toast(x.message, 'bad')) }); cam.play(t.box, { mirror: true, fit: 'cover' }); ui.showVideo('me', true);
        drawCtl(); NK.toast('Estás em directo com ' + info.owner.name + '.', 'ok');
      } catch (e) {
        if (mic) mic.close(); if (cam) cam.close(); NK.toast(e && (e.code || e.name) ? camErr(e) : ((e && e.message) || 'Não foi possível entrar no palco.'), 'bad');
        if (j) { NK.api.liveRemove(id).catch(() => {}); } if (!client || client.connectionState === 'DISCONNECTED') { try { const t = await NK.api.liveToken(id); client = newClient(); await client.setClientRole('audience', { level: 1 }); await client.join(t.appId, t.channel, t.token, null); } catch (x) { /* ignora */ } }
      }
      asking = false;
    }
    // Botões de quem assiste: pedir para entrar; no palco: microfone, câmara, trocar de câmara e sair do palco
    let requested = false;
    function drawCtl() {
      ui.ctl.textContent = '';
      if (stage) {
        const micB = h('button', { class: 'rb', 'aria-label': 'Ligar ou desligar o microfone', onclick: async () => { const on = micB.classList.toggle('off'); await stage.mic.setMuted(on); } }, NK.icon('mic', 22));
        const camB = h('button', { class: 'rb', 'aria-label': 'Ligar ou desligar a câmara', onclick: async () => { const on = camB.classList.toggle('off'); await stage.cam.setMuted(on); } }, NK.icon('cam', 22));
        const flipB = h('button', { class: 'rb', 'aria-label': 'Trocar de câmara', onclick: async () => { stage.facing = stage.facing === 'user' ? 'environment' : 'user'; try { await stage.cam.setDevice({ facingMode: stage.facing }); } catch (e) { NK.toast('Este aparelho só tem uma câmara.'); stage.facing = 'user'; } } }, NK.icon('flip', 22));
        [micB, camB, flipB].forEach(b => ui.ctl.appendChild(b)); ui.ctl.appendChild(h('button', { class: 'rb end', onclick: () => NK.api.liveRemove(id).then(() => leaveStage('Saíste do palco.')).catch(x => NK.toast(x.message, 'bad')) }, 'Sair do palco'));
      } else {
        ui.ctl.appendChild(h('button', { class: 'rb join' + (requested ? ' on' : ''), 'aria-pressed': String(requested), onclick: async () => { try { const r = await NK.api.liveRequest(id, !requested); requested = r.requested; drawCtl(); NK.toast(requested ? 'Pedido enviado. Se ' + info.owner.name + ' aceitar, entras na Live.' : 'Pedido cancelado.'); } catch (x) { NK.toast(x.message, 'bad'); } } }, NK.icon('user', 18), requested ? 'Pedido enviado' : 'Pedir para entrar'));
      }
    }
    ui.closeBtn.onclick = () => cleanup();
    try {
      A = await loadSdk();
      A.onAutoplayFailed = () => { const b = h('button', { class: 'btn pri', style: 'position:absolute;z-index:4;left:50%;top:50%;transform:translate(-50%,-50%)', onclick: () => b.remove() }, 'Toca para ouvir'); ui.el.querySelector('.stage').appendChild(b); };
      client = newClient(); await client.setClientRole('audience', { level: 1 });
      await client.join(info.appId, info.channel, info.token, null);
      ui.wait.textContent = 'À espera do vídeo de ' + info.owner.name + '…';
    } catch (e) { return cleanup('Não foi possível entrar na Live. ' + ((e && e.message) || '')); }
    drawCtl();
    let invShown = false;
    ui.start(() => cleanup('A Live terminou.'), s => {
      guests = s.guests || []; syncGuests(ui, guests, stage && stage.uid, null); rem.sync();
      const me = s.me || {};
      if (stage && !me.guest) { leaveStage(info.owner.name + ' tirou-te do palco.'); return; }
      if (requested !== !!me.requested && !me.invited) { requested = !!me.requested; drawCtl(); }
      if (me.invited && !stage && !asking) {
        if (me.auto) { requested = false; goOnStage(); return; }      // tinha pedido e foi aceite: entra logo
        if (invShown) return; invShown = true;
        const m = NK.modal('Convite para a Live', h('div', { class: 'col' }, h('div', { class: 'row', style: 'gap:12px' }, NK.avatar(info.owner, 52), h('div', null, h('div', { class: 'b' }, info.owner.name + ' convidou-te para entrares na Live'), h('div', { class: 'sm mut' }, 'A tua câmara e o teu microfone vão aparecer para toda a gente. Podes sair quando quiseres.'))),
          h('div', { class: 'row', style: 'justify-content:flex-end' }, NK.btn('Agora não', 'ghost', () => { m.close(); NK.api.liveDecline(id).catch(() => {}); }), NK.btn('Entrar na Live', 'pri', () => { m.close(); goOnStage(); }, 'cam'))), { onclose: () => { setTimeout(() => { invShown = false; }, 130000); } });
        m.el.style.zIndex = 80;
      }
    });
  };
})(window.NK);
