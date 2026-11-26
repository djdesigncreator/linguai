/* Nikayia — mensagens privadas e grupos. A lista de conversas e cada conversa pedem novidades ao servidor
   de poucos em poucos segundos. Todo o texto é mostrado como texto simples (nunca como HTML). */
(function (NK) {
  /* Publicações partilhadas por Direct: a mensagem leva o link da publicação; aqui transforma-se num cartão com a imagem, o criador e o texto. */
  NK.postInText = function (text) { const m = /(https?:\/\/[^\s]+)?\/?#p\/([A-Za-z0-9_-]{4,64})\s*$/.exec(String(text).trim()); if (!m) return null; const url = m[0]; if (m[1] && !m[1].startsWith(location.origin)) return null; return { id: m[2], rest: String(text).trim().slice(0, -url.length).trim() }; };
  const chipCache = new Map();
  NK.postChip = function (id) {
    const el = NK.h('button', { type: 'button', class: 'pchip', 'aria-label': 'Abrir publicação', onclick: () => { location.hash = 'p/' + id; } }, NK.h('span', { class: 'xs mut' }, 'A carregar a publicação…'));
    const got = chipCache.get(id) || NK.api.post(id).catch(e => ({ gone: true, msg: e.message })); chipCache.set(id, got);
    got.then(p => { const h = NK.h; el.textContent = ''; if (p.gone) { el.disabled = true; el.appendChild(h('span', { class: 'xs mut' }, 'Esta publicação já não está disponível.')); return; }
      const img = (p.gallery && p.gallery[0]) || (p.mediaKind === 'video' && /\.m3u8/.test(p.mediaUrl || '') ? p.mediaUrl.replace(/playlist\.m3u8.*$/, 'thumbnail.jpg') : p.mediaKind === 'image' ? p.mediaUrl : null);
      el.appendChild(img ? h('span', { class: 'pc-img' }, h('img', { src: img, alt: '', loading: 'lazy' }), p.mediaKind === 'video' ? h('span', { class: 'pc-play' }, NK.icon('play', 22)) : null) : p.style && p.style.bg ? h('span', { class: 'pc-img pc-t', style: 'background:' + NK.bgCss(p.style.bg) + ';color:' + (NK.bgDark(p.style.bg) ? '#fff' : '#1b1a20') }, (p.text || '').slice(0, 90)) : null);
      el.appendChild(h('span', { class: 'pc-b' }, h('span', { class: 'row', style: 'gap:8px' }, NK.avatar(p.owner, 24), h('span', { class: 'b sm trunc' }, p.owner.name)), p.title || p.text ? h('span', { class: 'xs mut pc-tx' }, (p.title || p.text).slice(0, 120)) : null, h('span', { class: 'xs gtx b' }, 'Ver publicação')));
    });
    return el;
  };

  const h = NK.h, f = NK.fmt;
  const hm = t => new Date(t).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
  const day = t => { const d = new Date(t), n = new Date(); return d.toDateString() === n.toDateString() ? 'Hoje' : d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' }); };
  const groupAv = size => h('span', { class: 'av', style: 'width:' + size + 'px;height:' + size + 'px;background:var(--grad)' }, NK.icon('user', Math.round(size * .5)));

  /* Escolher pessoas: procura por nome e devolve as escolhidas (uma só, ou várias para um grupo). */
  let preKind = null;
  function picker(multi, onDone, exclude, pre) {
    const q = h('input', { class: 'in', type: 'search', placeholder: 'Procurar pessoas pelo nome', 'aria-label': 'Procurar pessoas' }), out = h('div', { class: 'list', style: 'max-height:44vh;overflow:auto' }), chips = h('div', { class: 'row wrap' }), picked = new Map((pre || []).map(u => [u.id, u]));
    const title = multi === 'group' ? h('input', { class: 'in', maxlength: 60, placeholder: 'Nome do grupo', 'aria-label': 'Nome do grupo' }) : null, err = h('div', { class: 'err', role: 'alert' });
    const desc = multi === 'group' ? h('textarea', { class: 'in', rows: 2, maxlength: 300, placeholder: 'Descrição (opcional): sobre o que é o grupo', 'aria-label': 'Descrição do grupo' }) : null;
    let visV = preKind || 'private', go = null; preKind = null; const visHint = h('p', { class: 'xs mut' }), vis = multi === 'group' ? h('div', { class: 'seg', role: 'group', 'aria-label': 'Quem pode entrar' }) : null;
    const paintVis = () => { if (!vis) return; vis.textContent = ''; [['private', 'Privado'], ['public', 'Público'], ['channel', 'Canal']].forEach(([v, l]) => vis.appendChild(h('button', { type: 'button', 'aria-pressed': String(visV === v), onclick: () => { visV = v; paintVis(); } }, NK.icon(v === 'private' ? 'lock' : v === 'channel' ? 'live' : 'user', 14), ' ' + l))); if (title) title.placeholder = visV === 'channel' ? 'Nome do canal' : 'Nome do grupo'; if (go) go.lastChild.textContent = visV === 'channel' ? 'Criar canal' : 'Criar Grupo Chat'; visHint.textContent = visV === 'channel' ? 'Canal: só tu e os administradores publicam. Quem segue lê, reage com emojis e vota nas sondagens. Qualquer pessoa pode seguir.' : visV === 'public' ? 'Aparece em Descobrir grupos e qualquer pessoa pode entrar. Podes começar sozinho.' : 'Só entra quem adicionares ou quem pedir pela ligação de convite e for aceite por um administrador.'; };
    const paintChips = () => { chips.textContent = ''; picked.forEach(u => chips.appendChild(h('button', { class: 'tag', type: 'button', 'aria-label': 'Retirar ' + u.name, onclick: () => { picked.delete(u.id); paintChips(); draw(); } }, u.name + ' ×'))); };
    let seq = 0;
    async function draw() {
      const my = ++seq; let d; try { d = await NK.api.discover(q.value.trim()); } catch (x) { return; } if (my !== seq) return;
      const seen = new Set(), list = d.creators.concat(d.rising || []).filter(u => u.id && u.id !== (NK.user.realId || NK.user.id) && !(exclude || []).includes(u.id) && !seen.has(u.id) && seen.add(u.id));
      out.textContent = ''; if (!list.length) { out.appendChild(h('p', { class: 'mut sm' }, 'Ninguém encontrado. Experimenta outro nome.')); return; }
      list.forEach(u => out.appendChild(h('button', { class: 'row', type: 'button', style: 'width:100%;text-align:left', onclick: () => { if (!multi) { m.close(); onDone([u]); return; } picked.has(u.id) ? picked.delete(u.id) : picked.set(u.id, u); paintChips(); draw(); } }, NK.avatar(u, 40), h('div', { class: 'grow' }, h('div', { class: 'trunc' }, NK.name(u)), h('div', { class: 'xs mut' }, '@' + u.handle)), multi ? h('span', { class: 'tag ' + (picked.has(u.id) ? 'ok' : '') }, picked.has(u.id) ? 'Escolhido' : 'Escolher') : null)));
    }
    let timer = null; q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(draw, 250); });
    go = multi ? NK.btn(multi === 'group' ? 'Criar Grupo Chat' : 'Adicionar', 'pri block', async () => { err.textContent = ''; if (title && !title.value.trim()) { err.textContent = visV === 'channel' ? 'Dá um nome ao canal.' : 'Dá um nome ao grupo.'; return; } if (!picked.size && !(multi === 'group' && visV !== 'private')) { err.textContent = 'Escolhe pelo menos uma pessoa.'; return; } go.disabled = true; try { await onDone([...picked.values()], title ? title.value.trim() : null, multi === 'group' ? { visibility: visV, description: desc.value.trim() } : null); m.close(); } catch (x) { err.textContent = x.message; go.disabled = false; } }) : null;
    const m = NK.modal(multi === 'group' ? 'Criar Grupo Chat' : multi ? 'Adicionar pessoas' : 'Nova mensagem', h('div', { class: 'col' }, title, desc, vis ? NK.field('Quem pode entrar', h('div', { class: 'col', style: 'gap:6px' }, vis, visHint)) : null, multi === 'group' ? h('div', { class: 'b sm' }, 'Pessoas') : null, q, multi ? chips : null, out, err, go)); m.el.style.zIndex = 90;
    paintVis(); paintChips(); draw(); (title || q).focus();
  }
  /** Criar um grupo; `pre` são pessoas já escolhidas (por exemplo, a do perfil que se está a ver). */
  NK.newChannel = () => { preKind = 'channel'; NK.newGroup(); };
  NK.newGroup = pre => picker('group', async (us, title, extra) => { const c = await NK.api.chatGroup(title, us.map(u => u.id), extra); NK.go('chat/' + c.id); }, null, pre);
  const inviteUrl = id => location.origin + location.pathname + '#grupo/' + id;
  const visTag = v => h('span', { class: 'tag' + (v !== 'private' ? ' ok' : '') }, NK.icon(v === 'public' ? 'user' : v === 'channel' ? 'live' : 'lock', 12), v === 'public' ? ' Público' : v === 'channel' ? ' Canal' : ' Privado');
  /* Cartão de um grupo (Descobrir grupos e ligação de convite): entrar, pedir para entrar ou abrir. */
  function groupCard(g, onJoined) {
    const act = h('div', { class: 'row', style: 'gap:6px;flex:none' });
    const draw = () => { act.textContent = '';
      if (g.member) act.appendChild(NK.btn('Abrir', 'sm', () => NK.go('chat/' + g.id)));
      else if (g.requested) act.appendChild(NK.btn('Pedido enviado', 'sm', async () => { try { await NK.api.joinGroup(g.id, false); g.requested = false; draw(); } catch (x) { NK.toast(x.message, 'bad'); } }));
      else act.appendChild(NK.btn(g.visibility === 'channel' ? 'Seguir' : g.visibility === 'public' ? 'Entrar' : 'Pedir para entrar', 'pri sm', async () => { try { const r = await NK.api.joinGroup(g.id, true); g.member = !!r.member; g.requested = !!r.requested; draw(); if (r.member) { NK.toast(g.visibility === 'channel' ? 'Agora segues o canal "' + g.title + '".' : 'Entraste no grupo "' + g.title + '".', 'ok'); if (onJoined) onJoined(); else NK.go('chat/' + g.id); } else NK.toast('Pedido enviado. Um administrador do grupo vai responder.', 'ok'); } catch (x) { NK.toast(x.message, 'bad'); } }));
    };
    draw();
    return h('div', { class: 'card row', style: 'gap:12px;align-items:flex-start' }, groupAv(52), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'row wrap', style: 'gap:6px' }, h('span', { class: 'b' }, g.title), visTag(g.visibility), g.live ? h('span', { class: 'tag', style: 'background:var(--bad);color:#fff' }, '● Ao vivo') : null), g.description ? h('p', { class: 'sm', style: 'margin-top:4px;overflow-wrap:anywhere' }, g.description) : null, h('div', { class: 'xs mut', style: 'margin-top:4px' }, f.num(g.members) + (g.visibility === 'channel' ? (g.members === 1 ? ' seguidor' : ' seguidores') : (g.members === 1 ? ' membro' : ' membros')) + (g.owner && g.owner.name ? ' · criado por ' + g.owner.name : ''))), act);
  }
  /* Descobrir grupos públicos (com procura pelo nome). */
  NK.pages.grupos = async function (root) {
    root.classList.add('narrow');
    let kind = NK.state.param === 'canais' ? 'channel' : 'group';
    const q = h('input', { class: 'in', type: 'search', 'aria-label': 'Procurar' }), out = h('div', { class: 'col', style: 'gap:10px;margin-top:14px' }), hd = h('div', { class: 'page-h' }), intro = h('p', { class: 'mut', style: 'margin:10px 0 14px' }), seg = h('div', { class: 'seg', role: 'tablist' });
    const paintHead = () => { const ch = kind === 'channel'; hd.textContent = ''; hd.appendChild(h('h1', null, ch ? 'Canais' : 'Grupos')); hd.appendChild(ch ? NK.btn('Criar canal', 'pri sm', () => NK.newChannel(), 'plus') : NK.btn('Criar Grupo Chat', 'pri sm', () => NK.newGroup(), 'plus'));
      seg.textContent = ''; [['group', 'Grupos'], ['channel', 'Canais']].forEach(([k, l]) => seg.appendChild(h('button', { type: 'button', role: 'tab', 'aria-pressed': String(kind === k), onclick: () => { if (kind === k) return; kind = k; q.value = ''; paintHead(); draw(); } }, l)));
      q.placeholder = ch ? 'Procurar canais pelo nome' : 'Procurar grupos pelo nome';
      intro.textContent = ch ? 'Canais: segue para receberes as novidades de criadores, marcas e comunidades. Só os administradores publicam; tu reages e votas nas sondagens.' : 'Grupos públicos: entra e conversa com pessoas com os mesmos interesses. Os grupos privados só se encontram pela ligação de convite.'; };
    root.appendChild(hd); root.appendChild(seg); root.appendChild(intro); root.appendChild(q); root.appendChild(out);
    let seq = 0; const draw = async () => { const my = ++seq, ch = kind === 'channel'; let list; try { list = await NK.api.groups(q.value.trim(), ch ? 'channel' : ''); } catch (x) { out.textContent = ''; out.appendChild(NK.empty(x.message)); return; } if (my !== seq) return; out.textContent = '';
      if (!list.length) { out.appendChild(NK.empty(ch ? (q.value.trim() ? 'Nenhum canal com esse nome.' : 'Ainda não há canais. Cria o primeiro!') : (q.value.trim() ? 'Nenhum grupo público com esse nome.' : 'Ainda não há grupos públicos. Cria o primeiro!'), ch ? NK.btn('Criar canal', 'pri', () => NK.newChannel(), 'plus') : NK.btn('Criar Grupo Chat', 'pri', () => NK.newGroup(), 'plus'))); return; }
      list.forEach(g => out.appendChild(groupCard(g))); };
    let tm = null; q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(draw, 250); }); paintHead(); await draw();
  };

  /* Ligação de convite #grupo/<id>: mostra o grupo antes de entrar (nunca as mensagens). */
  NK.pages.grupo = async function (root) {
    root.classList.add('narrow'); const id = NK.state.param;
    let g; try { g = await NK.api.group(id); } catch (x) { root.appendChild(NK.empty(x.message, NK.btn('Ver grupos', 'pri', () => NK.go('grupos')))); return; }
    if (g.member) { NK.go('chat/' + g.id); return; }
    root.appendChild(h('div', { class: 'page-h' }, h('h1', null, 'Convite para um grupo')));
    root.appendChild(groupCard(g));
    root.appendChild(h('p', { class: 'xs mut', style: 'margin-top:12px' }, g.visibility === 'public' ? 'É um grupo público: entras logo.' : 'É um grupo privado: o teu pedido vai para os administradores, e recebes um aviso quando for aceite.'));
  };
  NK.chatWith = async function (userId) { try { const c = await NK.api.chatOpen(userId); NK.go('chat/' + c.id); } catch (x) { NK.toast(x.message, 'bad'); } };

  /* ── Lista de conversas ── */
  NK.pages.mensagens = async function (root) {
    root.classList.add('narrow');
    const list = h('div', { class: 'card', style: 'padding:6px 0' });
    root.appendChild(h('div', { class: 'page-h' }, h('h1', null, 'Mensagens'), h('div', { class: 'row wrap' }, NK.btn('Grupos', 'sm', () => NK.go('grupos'), 'search'), NK.btn('Canais', 'sm', () => NK.go('grupos/canais'), 'live'), NK.btn('Criar Grupo Chat', 'sm', () => NK.newGroup(), 'user'), NK.btn('Nova mensagem', 'pri sm', () => picker(false, us => NK.chatWith(us[0].id)), 'plus'))));
    const reqBox = h('div'); root.appendChild(reqBox); const drawReqs = async () => { if (!NK.autoReqList) return; const el = await NK.autoReqList(drawReqs); reqBox.textContent = ''; if (el) reqBox.appendChild(el); }; drawReqs();      // pedidos de mensagem (respostas automáticas de contas que a pessoa não segue)
    root.appendChild(list);
    let alive = true;
    async function draw(first) {
      let chats; try { chats = await NK.api.chats(); } catch (x) { if (first) { list.textContent = ''; list.appendChild(NK.empty(x.message)); } return; } if (!alive) return;
      list.textContent = '';
      if (!chats.length) { list.appendChild(NK.empty('Ainda não tens conversas. Envia uma mensagem a alguém ou cria um Grupo Chat.')); return; }
      chats.forEach(c => list.appendChild(h('a', { class: 'chatrow' + (c.unread ? ' un' : ''), href: '#chat/' + c.id }, c.group ? groupAv(48) : h('span', { class: 'avwrap' }, NK.avatar(c.other, 48), c.other && c.other.online ? h('i', { class: 'ondot', title: 'Online' }) : null), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'row between' }, h('span', { class: 'b trunc' }, c.title), h('span', { class: 'xs mut', style: 'flex:none' }, f.ago(c.lastAt))), h('div', { class: 'sm mut trunc' }, c.live ? '🔴 Live do grupo a decorrer' : (c.lastText && NK.postInText(c.lastText) ? (NK.postInText(c.lastText).rest || '📎 Publicação partilhada') : c.lastText) || (c.group ? c.members + ' pessoas' : 'Diz olá 👋'))), c.requests ? h('span', { class: 'tag warn', title: 'Pedidos para entrar' }, c.requests + ' pedido' + (c.requests > 1 ? 's' : '')) : null, c.unread ? h('span', { class: 'undot', 'aria-label': 'Por ler' }) : null)));
    }
    await draw(true); const t = setInterval(() => { if (!document.hidden) draw(false); }, 8000);
    return () => { alive = false; clearInterval(t); };
  };

  /* ── Uma conversa ── */
  NK.pages.chat = async function (root) {
    const id = NK.state.param; root.classList.add('narrow', 'chatpage');
    if (!id) { root.appendChild(NK.empty('Conversa não encontrada.', NK.btn('Ver mensagens', 'pri', () => NK.go('mensagens')))); return; }
    let d; try { d = await NK.api.chat(id, 0); } catch (x) { root.appendChild(NK.empty(x.message, NK.btn('Ver mensagens', 'pri', () => NK.go('mensagens')))); return; }
    const chat = d.chat; let people = d.people || [], since = 0, rev = d.now || Date.now(), lastDay = '', alive = true, busy = false, replyTo = null, editing = null; const seen = new Map();
    const sub = h('div', { class: 'xs mut' }, chat.group ? chat.members + (chat.channel ? ' seguidores' : ' pessoas') : '@' + (chat.other.handle || '')), ttl = h('div', { class: 'b trunc' }, chat.title);
    const msgs = h('div', { class: 'msgsbox', 'aria-live': 'polite', 'aria-label': 'Mensagens' });
    const head = h('div', { class: 'chathead' }, h('a', { class: 'btn ghost sm', href: '#mensagens', 'aria-label': 'Voltar às mensagens' }, '‹'), chat.group ? groupAv(40) : h('button', { onclick: () => NK.openProfile(chat.other.id), 'aria-label': 'Ver perfil' }, NK.avatar(chat.other, 40)), h('div', { class: 'grow', style: 'min-width:0' }, ttl, sub), chat.group ? h('div', { class: 'row', style: 'gap:4px;flex:none' }, NK.btn(chat.channel ? 'Canal' : 'Grupo', 'sm', () => membersModal(), chat.channel ? 'live' : 'user'), h('button', { type: 'button', class: 'btn ghost sm', 'aria-label': 'Opções do grupo', onclick: () => groupMenu() }, NK.icon('more', 18))) : h('button', { type: 'button', class: 'btn ghost sm', 'aria-label': 'Mais opções', onclick: () => NK.profileMenu(chat.other) }, NK.icon('more', 18)));
    const liveBar = h('div', { class: 'glive', style: 'display:none' }); let curLive = null;
    const drawLive = lv => { if ((lv && lv.id) === (curLive && curLive.id)) return; curLive = lv || null; liveBar.textContent = ''; liveBar.style.display = curLive ? '' : 'none'; if (!curLive) return; liveBar.appendChild(h('span', { class: 'gldot' })); liveBar.appendChild(h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'b sm trunc' }, 'Live do grupo: ' + curLive.title), h('div', { class: 'xs' }, curLive.ownerId === (NK.user.realId || NK.user.id) ? 'Estás em directo' : f.num(curLive.viewers || 0) + ' a assistir · só para membros'))); if (curLive.ownerId !== (NK.user.realId || NK.user.id)) liveBar.appendChild(NK.btn('Entrar na Live', 'sm', () => NK.liveWatch(curLive.id), 'live')); };
    if (chat.group) drawLive(chat.live);

    function fill(el, m) {
      el.textContent = ''; el.className = 'msg' + (m.mine ? ' me' : '') + (m.deleted ? ' gone' : ''); el._m = m;
      if (chat.group && !m.mine) el.appendChild(h('div', { class: 'who' }, m.user.name));
      if (m.deleted) { el.appendChild(h('div', { class: 'tx' }, 'Mensagem eliminada')); el.appendChild(h('div', { class: 'at' }, hm(m.at))); return; }
      if (m.reply) el.appendChild(h('button', { class: 'quote', type: 'button', 'aria-label': 'Ir para a mensagem citada', onclick: () => { const q = seen.get(m.reply.id); if (q) { q.scrollIntoView({ block: 'center', behavior: 'smooth' }); q.classList.add('flash'); setTimeout(() => q.classList.remove('flash'), 1200); } } }, m.reply.text));
      let media = null;
      if (m.mediaUrl && m.mediaKind === 'image') media = h('button', { type: 'button', class: 'mimg', 'aria-label': 'Ver fotografia em ecrã cheio', onclick: () => NK.lightbox([m.mediaUrl], 0, { alt: 'Fotografia enviada' }) }, h('img', { src: m.mediaUrl, alt: 'Fotografia enviada', loading: 'lazy' }));
      else if (m.mediaUrl && m.mediaKind === 'video') media = h('video', { src: m.mediaUrl, controls: true, playsinline: true, preload: 'metadata' });
      else if (m.mediaUrl && m.mediaKind === 'audio') media = h('audio', { src: m.mediaUrl, controls: true, preload: 'metadata' });
      else if (m.mediaUrl) media = h('a', { class: 'filelink', href: m.mediaUrl, target: '_blank', rel: 'noopener', download: m.fileName || '' }, NK.icon('download', 18), h('span', { class: 'trunc' }, m.fileName || 'Ficheiro'));
      if (media) el.appendChild(media);
      const gf = !m.deleted && m.text && NK.gifOf ? NK.gifOf(m.text) : null;      // GIF animado escolhido na procura
      if (gf) { el.classList.add('hasgif'); el.appendChild(NK.gifView(gf)); }
      const pm = !gf && !m.deleted && m.text ? NK.postInText(m.text) : null;      // publicação enviada por Direct: vira um cartão que abre a original
      if (pm) { if (pm.rest) el.appendChild(h('div', { class: 'tx' }, NK.linkify(pm.rest))); el.appendChild(NK.postChip(pm.id)); }
      else if (m.text && !gf) el.appendChild(h('div', { class: 'tx' }, NK.linkify(m.text)));
      if (m.auto && NK.autoTag) { const tg = NK.autoTag(m); if (tg) el.insertBefore(tg, el.firstChild); }      // resposta automática a um comentário
      if (m.ask) { el.classList.add('haspoll'); el.appendChild(NK.askView(m.ask, { admin: !!(chat.channel && chat.canPost), answer: async v => { const r = await NK.api.chatAnswer(id, m.id, v); m.ask = r.ask; return r.ask; }, list: () => NK.api.chatAnswers(id, m.id) })); }      // pergunta de canal: "Responder"
      if (m.poll) { el.classList.add('haspoll'); el.appendChild(NK.pollView(m.poll, async opts => { const r = await NK.api.chatVote(id, m.id, opts); m.poll = r.poll; return r.poll; })); }
      el.appendChild(h('div', { class: 'at' }, (m.edited ? 'editada · ' : '') + hm(m.at)));
      const rc = NK.reactChips(m.reacts, reactTo(m), chat.channel);      // num canal o botão de reagir está sempre à vista
      if (rc) el.appendChild(rc);
      el.appendChild(h('button', { class: 'mact', type: 'button', 'aria-label': 'Opções da mensagem', onclick: e => { e.stopPropagation(); actions(m); } }, NK.icon('more', 18)));
    }
    const reactTo = m => async e => { try { bubble(await NK.api.chatReact(id, m.id, e)); NK.tick && NK.tick(); } catch (x) { NK.toast(x.message, 'bad'); } };
    function bubble(m) {
      const had = seen.get(m.id); if (had) { fill(had, m); return; } since = Math.max(since, m.at);
      const dd = day(m.at); if (dd !== lastDay) { lastDay = dd; msgs.appendChild(h('div', { class: 'daysep' }, dd)); }
      const el = h('div'); fill(el, m); seen.set(m.id, el); msgs.appendChild(el); drawSeen();
    }
    /* "Visto": por baixo da última mensagem minha. A dois: Enviado ou Visto. Em grupo: quantas pessoas já viram.
       E no topo, se a outra pessoa está online ou quando esteve pela última vez. */
    let reads = d.reads || {}; const seenEl = h('div', { class: 'seenmk xs' });
    function drawSeen() {
      let last = null; for (const el of seen.values()) if (el._m && el._m.mine && !el._m.deleted && (!last || el._m.at >= last._m.at)) last = el;
      if (!last) { seenEl.remove(); return; }
      const others = Object.keys(reads), n = others.filter(k => reads[k] >= last._m.at).length;
      seenEl.textContent = chat.group ? (n ? 'Visto por ' + n : 'Enviado') : (n ? 'Visto' : 'Enviado'); seenEl.classList.toggle('on', n > 0);
      if (last.nextSibling !== seenEl) last.after(seenEl);
    }
    function drawPresence(pr) {
      if (chat.group || !pr) return; sub.textContent = ''; sub.classList.remove('onl');
      if (pr.online) { sub.classList.add('onl'); sub.appendChild(h('i', { class: 'ondot sm' })); sub.appendChild(document.createTextNode('Online')); }
      else { const a = pr.lastSeen ? f.ago(pr.lastSeen) : ''; sub.textContent = a ? 'Visto ' + (a === 'agora' ? 'agora' : 'há ' + a) : '@' + (chat.other.handle || ''); }
    }
    drawPresence(d.presence);
    /* Opções de uma mensagem: responder (qualquer uma); editar e eliminar (só as minhas). */
    function actions(m) {
      const item = (ic, label, fn, cls) => h('button', { class: 'opt ' + (cls || ''), type: 'button', onclick: () => { sheet.close(); fn(); } }, NK.icon(ic, 20), h('span', { class: 'b' }, label));
      const sheet = NK.modal('Mensagem', h('div', { class: 'col', style: 'gap:8px' },
        NK.reactRow(e => { sheet.close(); reactTo(m)(e); }, m.reacts && m.reacts.mine),
        chat.channel && !chat.canPost ? null : item('reply', 'Responder', () => { editing = null; replyTo = m; drawBar(); inp.focus(); }),
        m.text && !m.poll && !m.ask && !(NK.isGifText && NK.isGifText(m.text)) ? item('save', 'Copiar texto', async () => { try { await navigator.clipboard.writeText(m.text); NK.toast('Texto copiado.', 'ok'); } catch (x) { NK.toast('Não foi possível copiar.', 'bad'); } }) : null,
        m.mine && m.canEdit ? item('pen', 'Editar', () => { replyTo = null; editing = m; inp.value = m.text; drawBar(); inp.focus(); inp.dispatchEvent(new Event('input')); }) : null,
        m.mine ? item('trash', 'Eliminar para todos', () => { const c = NK.modal('Eliminar mensagem?', h('div', { class: 'col' }, h('p', { class: 'mut' }, 'A mensagem desaparece para toda a gente nesta conversa. Não dá para voltar atrás.'), h('div', { class: 'row', style: 'justify-content:flex-end' }, NK.btn('Cancelar', 'ghost', () => c.close()), NK.btn('Eliminar', 'pri', async () => { c.close(); try { bubble(await NK.api.chatDelete(id, m.id)); if (editing && editing.id === m.id) cancelBar(); } catch (x) { NK.toast(x.message, 'bad'); } })))); c.el.style.zIndex = 95; }) : null,
        m.mine && !m.canEdit && !m.mediaUrl ? h('p', { class: 'xs dim' }, 'As mensagens só podem ser editadas nas primeiras 24 horas.') : null));
      sheet.el.style.zIndex = 90;
    }
    const bottom = () => { msgs.scrollTop = msgs.scrollHeight; };
    d.messages.forEach(bubble); if (d.now) rev = d.now; if (!d.messages.length) msgs.appendChild(h('div', { class: 'daysep', id: 'cempty' }, 'Ainda não há mensagens. Escreve a primeira.'));

    async function poll() {
      if (busy || !alive) return; busy = true;
      try { const r = await NK.api.chat(id, since, rev); if (chat.group && 'live' in r) drawLive(r.live); if (r.reads) { reads = r.reads; drawSeen(); } drawPresence(r.presence); (r.changes || []).forEach(m => { if (seen.has(m.id)) bubble(m); }); if (r.now) rev = r.now; if (r.messages.length) { const stick = msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 80; const e = document.getElementById('cempty'); if (e) e.remove(); r.messages.forEach(bubble); if (stick) bottom(); } }
      catch (x) { if (/não encontrada/i.test(x.message)) { alive = false; NK.toast('Já não fazes parte desta conversa.'); NK.go('mensagens'); } }
      finally { busy = false; }
    }

    const inp = NK.mentions(h('textarea', { class: 'in', rows: 1, maxlength: 2000, placeholder: 'Escreve uma mensagem…', 'aria-label': 'Mensagem' })), file = h('input', { type: 'file', style: 'display:none', accept: 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip' });
    const prog = h('div', { class: 'upbar', style: 'display:none' }, h('i')), sendB = h('button', { class: 'btn pri', type: 'submit', 'aria-label': 'Enviar' }, NK.icon('send', 18));
    /* Mensagem de voz: toca-se no microfone para gravar (até 3 minutos), e depois envia-se ou cancela-se. */
    const canRec = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder), micB = h('button', { class: 'btn pri', type: 'button', 'aria-label': 'Gravar mensagem de voz', onclick: () => record() }, NK.icon('mic', 18));
    const recBar = h('div', { class: 'cbar rec', style: 'display:none' }); let rec = null;
    const secs = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
    async function record() {
      if (rec) return; let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (x) { NK.toast(/NotAllowed|Permission/i.test(x.name || '') ? 'Para gravares áudio, autoriza o microfone no browser.' : 'Não encontrámos um microfone neste aparelho.', 'bad'); return; }
      const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '', mr = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 48000 } : undefined), chunks = []; let n = 0, sendIt = false;
      const time = h('span', { class: 'b', style: 'font-variant-numeric:tabular-nums' }, '0:00'), tick = setInterval(() => { n++; time.textContent = secs(n); if (n >= 180) finish(true); }, 1000);
      const finish = ok => { if (!rec) return; sendIt = ok; clearInterval(tick); try { mr.stop(); } catch (e) { /* já parado */ } };
      rec = { cancel: () => finish(false) };
      mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach(t => t.stop()); rec = null; recBar.style.display = 'none'; form.style.display = '';
        if (!sendIt || !alive) return; if (n < 1) { NK.toast('A gravação foi curta demais.'); return; }
        const base = (mr.mimeType || type || 'audio/webm').split(';')[0], ext = { 'audio/webm': 'weba', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg' }[base] || 'weba', fl = new File(chunks, 'voz-' + Date.now() + '.' + ext, { type: base });
        prog.style.display = ''; prog.firstChild.style.width = '0%';
        try { const up = await NK.api.chatUpload(fl, p => { prog.firstChild.style.width = Math.round(p * 100) + '%'; }); await send({ text: '', mediaUrl: up.mediaUrl, mediaSig: up.mediaSig, mediaKind: 'audio', fileName: 'Mensagem de voz' }); } catch (x) { NK.toast(x.message, 'bad'); }
        prog.style.display = 'none';
      };
      recBar.textContent = ''; recBar.appendChild(h('span', { class: 'recdot', 'aria-hidden': 'true' })); recBar.appendChild(h('div', { class: 'grow' }, h('span', { class: 'sm' }, 'A gravar… '), time));
      recBar.appendChild(NK.btn('Cancelar', 'ghost sm', () => finish(false))); recBar.appendChild(NK.btn('Enviar', 'pri sm', () => finish(true), 'send'));
      form.style.display = 'none'; recBar.style.display = ''; mr.start(250);
    }
    const bar = h('div', { class: 'cbar', style: 'display:none' });
    const cancelBar = () => { if (editing) { inp.value = ''; inp.style.height = ''; } replyTo = null; editing = null; drawBar(); };
    function drawBar() {
      bar.textContent = ''; const x = editing || replyTo; if (!x) { bar.style.display = 'none'; return; } bar.style.display = '';
      bar.appendChild(h('span', { style: 'color:var(--o);flex:none' }, NK.icon(editing ? 'pen' : 'reply', 18)));
      bar.appendChild(h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'xs b' }, editing ? 'A editar a mensagem' : 'A responder a ' + (x.mine ? 'ti' : x.user.name)), h('div', { class: 'xs mut trunc' }, (NK.isGifText && NK.isGifText(x.text) ? 'GIF' : x.text) || ({ image: 'Fotografia', video: 'Vídeo', audio: 'Mensagem de voz' }[x.mediaKind] || x.fileName || 'Ficheiro'))));
      bar.appendChild(h('button', { class: 'btn ghost sm', type: 'button', 'aria-label': 'Cancelar', onclick: cancelBar }, NK.icon('x', 16)));
    }
    async function send(payload) { const e = document.getElementById('cempty'); if (e) e.remove(); if (replyTo) payload.replyTo = replyTo.id; const m = await NK.api.chatSend(id, payload); replyTo = null; drawBar(); bubble(m); bottom(); }
    const form = h('form', { class: 'composer', onsubmit: async e => { e.preventDefault(); const t = inp.value.trim(); if (!t || sendB.disabled) return; sendB.disabled = true; inp.value = ''; inp.style.height = ''; try { if (editing) { const ed = editing; editing = null; drawBar(); try { bubble(await NK.api.chatEdit(id, ed.id, t)); } catch (x) { editing = ed; drawBar(); throw x; } } else await send({ text: t }); } catch (x) { inp.value = t; NK.toast(x.message, 'bad'); } sendB.disabled = false; paintSend(); inp.focus(); } },
      h('button', { class: 'btn', type: 'button', 'aria-label': 'Enviar ficheiro', onclick: () => file.click() }, NK.icon('img', 18)), file, h('button', { class: 'btn', type: 'button', 'aria-label': 'Criar sondagem', onclick: () => NK.pollMaker(p => send({ poll: p })) }, NK.icon('chart', 18)), chat.channel && chat.canPost ? h('button', { class: 'btn askb', type: 'button', 'aria-label': 'Fazer uma pergunta', title: 'Fazer uma pergunta', onclick: () => NK.askMaker(a => send({ ask: a })) }, h('b', { 'aria-hidden': 'true' }, '?')) : null, NK.gifBtn(g => send({ text: '', gif: g }).catch(x => NK.toast(x.message, 'bad')), 'btn'), h('div', { class: 'emowrap grow' }, inp, NK.emojiBtn(inp, 'corner')), micB, sendB);
    /* Com o campo vazio mostra-se o microfone; ao escrever aparece o botão de enviar. */
    function paintSend() { const has = !!inp.value.trim() || !!editing; sendB.style.display = has || !canRec ? '' : 'none'; micB.style.display = has || !canRec ? 'none' : ''; }
    inp.addEventListener('input', paintSend);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !/Mobi|Android/i.test(navigator.userAgent)) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : sendB.click(); } });
    inp.addEventListener('input', () => { inp.style.height = 'auto'; inp.style.height = Math.min(120, inp.scrollHeight) + 'px'; });
    file.addEventListener('change', async () => {
      const fl = file.files[0]; file.value = ''; if (!fl) return;
      prog.style.display = ''; prog.firstChild.style.width = '0%';
      try { const up = await NK.api.chatUpload(fl, p => { prog.firstChild.style.width = Math.round(p * 100) + '%'; }); await send({ text: inp.value.trim(), mediaUrl: up.mediaUrl, mediaSig: up.mediaSig, mediaKind: up.mediaKind, fileName: fl.name }); inp.value = ''; }
      catch (x) { NK.toast(x.message, 'bad'); }
      prog.style.display = 'none';
    });

    /* Menu do grupo: informações e "Sair do grupo" sempre à mão (qualquer membro sai quando quiser; o criador passa o
       grupo a um administrador ou a outro membro). */
    async function leaveGroup() { if (!confirm((chat.channel ? 'Deixar de seguir o canal "' : 'Sair do grupo "') + chat.title + '"?')) return; try { await NK.api.chatLeave(id); NK.toast(chat.channel ? 'Deixaste de seguir o canal.' : 'Saíste do grupo.'); NK.go('mensagens'); } catch (x) { NK.toast(x.message, 'bad'); } }
    function groupMenu() {
      const row = (ic, label, fn, danger) => h('button', { type: 'button', class: 'lprow', style: danger ? 'color:var(--bad)' : '', onclick: () => { gm.close(); fn(); } }, NK.icon(ic, 20), h('span', { class: 'grow', style: 'text-align:left' }, label));
      const gm = NK.modal(chat.title, h('div', { class: 'col', style: 'gap:2px' }, row('user', chat.channel ? 'Informações do canal' : 'Informações do grupo', () => membersModal()), chat.admin ? row('live', chat.channel ? 'Iniciar Live do canal' : 'Iniciar Live do grupo', () => NK.liveSetup({ group: { id, title: chat.title } })) : null, row('out', chat.channel ? 'Deixar de seguir' : 'Sair do grupo', leaveGroup, true)));
    }
    /* Painel do grupo: nome, descrição, público / privado, ligação de convite, Live do grupo, pedidos para entrar,
       membros com administradores, adicionar pessoas e sair. O que cada pessoa pode fazer depende do papel dela. */
    let requests = d.requests || [];
    function membersModal() {
      const box = h('div', { class: 'col', style: 'gap:14px' }), me = NK.user.realId || NK.user.id;
      const reload = async () => { try { const x = await NK.api.chat(id, 0); Object.assign(chat, x.chat); people = x.people || people; requests = x.requests || []; ttl.textContent = chat.title; sub.textContent = chat.channel ? chat.members + ' seguidores' : people.length + ' pessoas'; } catch (e) { /* mantém o que tinha */ } paint(); };
      const act = (fn, ok) => async () => { try { await fn(); if (ok) NK.toast(ok, 'ok'); await reload(); } catch (x) { NK.toast(x.message, 'bad'); } };
      const role = u => (u.owner ? 'Criador' : u.admin ? 'Administrador' : '');
      const paint = () => { box.textContent = '';
        box.appendChild(h('div', { class: 'row', style: 'gap:12px;align-items:flex-start' }, groupAv(56), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'row wrap', style: 'gap:6px' }, h('b', null, chat.title), visTag(chat.visibility)), chat.description ? h('p', { class: 'sm', style: 'margin-top:4px;overflow-wrap:anywhere' }, chat.description) : null, h('div', { class: 'xs mut', style: 'margin-top:4px' }, people.length + ' pessoas'))));
        if (chat.admin) {      // definições (administradores)
          const nm = h('input', { class: 'in', maxlength: 60, value: chat.title, 'aria-label': 'Nome do grupo' }), ds = h('textarea', { class: 'in', rows: 2, maxlength: 300, placeholder: 'Descrição do grupo', 'aria-label': 'Descrição do grupo' }, chat.description || '');
          const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Quem pode entrar' }); [['private', 'Privado'], ['public', 'Público']].forEach(([v, l]) => seg.appendChild(h('button', { type: 'button', 'aria-pressed': String(chat.visibility === v), onclick: () => { if (chat.visibility === v) return; if (v === 'public' && !confirm('Tornar o grupo público? Passa a aparecer em Descobrir grupos, qualquer pessoa pode entrar e quem pediu para entrar entra logo.')) return; act(() => NK.api.groupSettings(id, { visibility: v }), v === 'public' ? 'O grupo agora é público.' : 'O grupo agora é privado.')(); } }, NK.icon(v === 'private' ? 'lock' : 'user', 14), ' ' + l)));
          box.appendChild(h('details', { class: 'gset' }, h('summary', { class: 'b sm' }, NK.icon('gear', 15), ' Definições do grupo'), h('div', { class: 'col', style: 'gap:10px;margin-top:10px' }, NK.field('Nome', nm), NK.field('Descrição', ds), NK.field('Quem pode entrar', h('div', { class: 'col', style: 'gap:6px' }, seg, h('p', { class: 'xs mut' }, chat.visibility === 'public' ? 'Público: aparece em Descobrir grupos e qualquer pessoa entra.' : 'Privado: só entra quem for adicionado ou aceite por um administrador.'))), NK.btn('Guardar', 'pri sm', act(() => NK.api.groupSettings(id, { title: nm.value, description: ds.value }), 'Grupo actualizado.')))));
        }
        // ligação de convite
        const url = inviteUrl(id);
        box.appendChild(h('div', { class: 'col', style: 'gap:6px' }, h('div', { class: 'b sm' }, 'Ligação de convite'), h('div', { class: 'row', style: 'gap:6px' }, h('input', { class: 'in grow', readonly: '', value: url, 'aria-label': 'Ligação de convite', onfocus: e => e.target.select() }), NK.btn('Copiar', 'sm', async () => { try { await navigator.clipboard.writeText(url); NK.toast('Ligação copiada.', 'ok'); } catch (e) { NK.toast('Não foi possível copiar. Selecciona e copia à mão.', 'bad'); } }), navigator.share ? NK.btn('Partilhar', 'sm', () => navigator.share({ title: chat.title, text: 'Entra no grupo "' + chat.title + '" na Nikayia', url }).catch(() => {})) : null), h('p', { class: 'xs mut' }, chat.visibility === 'public' ? 'Quem abrir a ligação entra logo no grupo.' : 'Quem abrir a ligação pede para entrar; um administrador aceita ou recusa.')));
        // Live só para os membros
        if (chat.admin) box.appendChild(h('div', { class: 'note row between wrap', style: 'gap:10px' }, h('div', { style: 'min-width:0' }, h('div', { class: 'b sm' }, 'Live do grupo'), h('div', { class: 'xs mut' }, 'Só os membros vêem e só eles são avisados.')), NK.btn(curLive ? 'Entrar na Live' : 'Iniciar Live do grupo', 'pri sm', () => { m.close(); curLive ? NK.liveWatch(curLive.id) : NK.liveSetup({ group: { id, title: chat.title } }); }, 'live')));
        // pedidos para entrar (administradores)
        if (chat.admin && requests.length) box.appendChild(h('div', { class: 'col', style: 'gap:8px' }, h('div', { class: 'b sm' }, 'Pedidos para entrar (' + requests.length + ')'), h('div', { class: 'list' }, requests.map(u => h('div', { class: 'row', style: 'gap:10px' }, NK.avatar(u, 36), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'trunc sm b' }, u.name), h('div', { class: 'xs mut' }, '@' + (u.handle || ''))), NK.btn('Aceitar', 'pri sm', act(() => NK.api.groupRequest(id, u.id, true), u.name.split(' ')[0] + ' entrou no grupo.')), NK.btn('Recusar', 'sm', act(() => NK.api.groupRequest(id, u.id, false))))))));
        // membros
        box.appendChild(h('div', { class: 'b sm' }, 'Membros (' + people.length + ')'));
        box.appendChild(h('div', { class: 'list', style: 'max-height:40vh;overflow:auto' }, people.map(u => { const tools = h('div', { class: 'row', style: 'gap:6px;flex:none' });
          if (u.id !== me && chat.owner && !u.owner) tools.appendChild(NK.btn(u.admin ? 'Tirar admin' : 'Tornar admin', 'sm', act(() => NK.api.groupAdmin(id, u.id, !u.admin), u.admin ? u.name.split(' ')[0] + ' deixou de ser administrador.' : u.name.split(' ')[0] + ' agora é administrador.')));
          if (u.id !== me && chat.admin && !u.owner && (chat.owner || !u.admin)) tools.appendChild(NK.btn('Remover', 'sm', async () => { if (!confirm('Tirar ' + u.name + ' do grupo?')) return; await act(() => NK.api.chatMembers(id, { remove: [u.id] }))(); }));
          return h('div', { class: 'row', style: 'gap:10px' }, h('button', { class: 'row grow', style: 'gap:10px;min-width:0;text-align:left', onclick: () => { m.close(); NK.openProfile(u.id === me ? null : u.id); } }, NK.avatar(u, 38), h('div', { style: 'min-width:0' }, h('div', { class: 'trunc' }, NK.name(u)), h('div', { class: 'xs mut' }, role(u) || '@' + (u.handle || '')))), tools); })));
        box.appendChild(h('div', { class: 'row wrap' }, chat.admin ? NK.btn('Adicionar pessoas', 'pri sm', () => picker('add', async us => { await NK.api.chatMembers(id, { add: us.map(u => u.id) }); await reload(); }, people.map(u => u.id)), 'plus') : null,
          NK.btn('Sair do grupo', 'sm', () => { m.close(); leaveGroup(); }, 'out')));
      };
      const m = NK.modal(chat.channel ? 'Canal' : 'Grupo', box); paint();
    }

    // conversa com uma conta bloqueada (em qualquer sentido): lê-se o que já lá estava, mas não se escreve
    const blockNote = chat.blocked ? h('div', { class: 'note', style: 'margin:10px;text-align:center' }, h('p', { class: 'sm' }, chat.blockedByMe ? 'Bloqueaste esta conta. Para voltares a trocar mensagens, desbloqueia-a.' : 'Não é possível responder a esta conversa.'), chat.blockedByMe ? h('div', { style: 'margin-top:8px' }, NK.btn('Desbloquear', 'pri sm', () => NK.blockUser(chat.other, false))) : null) : null;
    if (blockNote) form.style.display = 'none';
    // canal: quem segue não escreve; lê, reage e vota
    const chanNote = chat.channel && !chat.canPost ? h('div', { class: 'channote' }, NK.icon('live', 16), h('span', null, 'Só os administradores publicam neste canal. Podes reagir, votar nas sondagens e responder às perguntas.')) : null;
    if (chanNote) form.style.display = 'none';
    root.appendChild(h('div', { class: 'chatwrap card' + (chat.channel ? ' chan' : '') }, head, liveBar, msgs, prog, bar, recBar, form, blockNote, chanNote)); paintSend();
    setTimeout(bottom, 0); const t = setInterval(() => { if (!document.hidden) poll(); }, 3000);
    const vis = () => { if (!document.hidden) poll(); }; document.addEventListener('visibilitychange', vis);
    return () => { alive = false; clearInterval(t); document.removeEventListener('visibilitychange', vis); if (rec) rec.cancel(); };
  };
})(window.NK);
