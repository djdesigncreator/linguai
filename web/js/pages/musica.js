/* Nikayia — música: leitor no fundo do ecrã, conta de artista, lançar músicas, músicas premium e membros. */
(function (NK) {
  const h = NK.h, f = NK.fmt;
  const abs = u => (u && u.startsWith('/v1/') ? (NK.config.API_URL || '') + u : u);
  const mmss = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const GENRES = ['Marrabenta', 'Pandza', 'Afro House', 'Amapiano', 'Kizomba', 'Zouk', 'Hip Hop', 'Rap', 'R&B', 'Gospel', 'Pop', 'Reggae', 'Dancehall', 'Tradicional', 'Outro'];
  const coverEl = (t, size) => { const box = h('span', { class: 'mcov', style: 'width:' + size + 'px;height:' + size + 'px' }, NK.icon('music', Math.round(size * 0.42))); if (t && t.cover) { const i = h('img', { src: abs(t.cover), alt: '', loading: 'lazy' }); i.onerror = () => i.remove(); box.appendChild(i); } return box; };

  /* ── Leitor: continua a tocar ao mudar de página; nas premium sem subscrição pára no fim da prévia ── */
  const a = new Audio(); a.preload = 'auto'; a.dataset.nkMusic = '1';      // a música é parada por outro som, mas não se pára a si própria
  const P = { q: [], i: -1, preview: false, previewSec: 30, el: null, ui: null, busy: false };
  function bar() {
    if (P.el) return P.el;
    const cov = h('span'), title = h('div', { class: 'b sm trunc' }), who = h('div', { class: 'xs mut trunc' }), tag = h('span', { class: 'mtag', style: 'display:none' }, NK.icon('lock', 12), 'Prévia');
    const play = h('button', { class: 'mbtn big', type: 'button', 'aria-label': 'Tocar', onclick: () => NK.music.toggle() }, NK.icon('play', 22));
    const prev = h('button', { class: 'mbtn', type: 'button', 'aria-label': 'Música anterior', onclick: () => go(P.i - 1) }, NK.icon('prev', 18)), next = h('button', { class: 'mbtn', type: 'button', 'aria-label': 'Música seguinte', onclick: () => go(P.i + 1) }, NK.icon('next', 18));
    const close = h('button', { class: 'mbtn', type: 'button', 'aria-label': 'Fechar o leitor', onclick: () => NK.music.close() }, NK.icon('x', 18));
    const seek = h('input', { type: 'range', class: 'mseek', min: 0, max: 1000, value: 0, 'aria-label': 'Posição na música', oninput: () => { const lim = P.preview ? P.previewSec : a.duration; if (lim > 0) a.currentTime = Math.min(lim - 0.2, seek.value / 1000 * lim); } });
    const time = h('span', { class: 'xs dim', style: 'min-width:74px;text-align:right' }, '0:00');
    const end = h('div', { class: 'mend', style: 'display:none' });
    const info = h('button', { class: 'row grow', type: 'button', style: 'gap:10px;min-width:0;text-align:left', onclick: () => { const t = P.q[P.i]; if (t && t.owner) NK.openProfile(t.owner.id); } }, cov, h('div', { style: 'min-width:0' }, h('div', { class: 'row', style: 'gap:6px' }, title, tag), who));
    P.el = h('div', { class: 'mplayer', role: 'region', 'aria-label': 'Leitor de música' }, h('div', { class: 'row', style: 'gap:8px' }, info, prev, play, next, close), h('div', { class: 'row', style: 'gap:10px' }, seek, time), end);
    P.ui = { cov, title, who, tag, play, seek, time, end };
    document.body.appendChild(P.el); return P.el;
  }
  function paint() {
    const t = P.q[P.i], u = P.ui; if (!t || !u) return;
    u.cov.replaceWith(u.cov = coverEl(t, 44)); u.title.textContent = t.title; u.who.textContent = t.owner ? t.owner.name : ''; u.tag.style.display = P.preview ? '' : 'none';
    u.play.textContent = ''; u.play.appendChild(NK.icon(a.paused ? 'play' : 'pause', 22)); u.play.setAttribute('aria-label', a.paused ? 'Tocar' : 'Pausa');
    if ('mediaSession' in navigator) { try { navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.owner ? t.owner.name : 'Nikayia', artwork: t.cover ? [{ src: abs(t.cover), sizes: '512x512' }] : [] }); } catch (e) { /* o browser não suporta */ } }
  }
  function endOfPreview() {
    const t = P.q[P.i], u = P.ui; a.pause(); if (!t || !u) return;
    u.end.textContent = ''; u.end.style.display = '';
    u.end.appendChild(h('div', { class: 'row between wrap', style: 'gap:8px' }, h('span', { class: 'sm' }, NK.icon('lock', 15), ' Fim da prévia de ' + P.previewSec + ' segundos. Esta música é só para membros.'), NK.btn('Tornar-me membro', 'pri sm', () => { if (t.owner) { NK.state.profileTab = 'musica'; NK.openProfile(t.owner.id); } }, 'crown')));
  }
  async function go(i) {
    if (P.busy || i < 0 || i >= P.q.length) return; P.busy = true; P.again = false; P.i = i; bar(); document.body.classList.add('hasplayer'); P.ui.end.style.display = 'none';
    const t = P.q[i]; paint();
    try { const r = await NK.api.playTrack(t.id); P.preview = !!r.preview; P.previewSec = r.previewSec || 30; P.tok = r.heard || null; P.acc = 0; P.lt = 0; P.sent = false; a.src = abs(r.url); if (NK.soloMedia) NK.soloMedia(a); else if (NK.stopSounds) NK.stopSounds(); await a.play(); }
    catch (x) { NK.toast(x.message || 'Não foi possível tocar esta música.', 'bad'); }
    P.busy = false; paint();
  }
  a.addEventListener('timeupdate', () => {
    /* Fundo de música: soma só o tempo realmente ouvido (avançar na música não conta) e, chegando aos segundos pedidos, confirma a reprodução. */
    const dt = a.currentTime - (P.lt || 0); if (!a.paused && dt > 0 && dt < 1.5) P.acc = (P.acc || 0) + dt; P.lt = a.currentTime;
    if (P.tok && !P.sent && !P.preview && P.acc >= P.tok.sec) { P.sent = true; const cur = P.q[P.i]; if (cur) NK.api.heard(cur.id, P.tok).catch(() => {}); }
    if (!P.ui) return; const lim = P.preview ? Math.min(P.previewSec, a.duration || P.previewSec) : a.duration;
    if (lim > 0) P.ui.seek.value = Math.round(a.currentTime / lim * 1000);
    P.ui.time.textContent = mmss(a.currentTime) + ' / ' + mmss(lim || (P.q[P.i] || {}).duration);
    if (P.preview && a.currentTime >= P.previewSec) endOfPreview();
  });
  a.addEventListener('ended', () => { if (P.preview) return endOfPreview(); if (P.i + 1 < P.q.length) go(P.i + 1); else { P.again = true; paint(); } });
  a.addEventListener('error', () => { if (P.preview && a.currentTime > 5) return endOfPreview(); });      // a prévia termina onde o ficheiro acaba
  ['play', 'pause'].forEach(ev => a.addEventListener(ev, paint));
  // ouvir outra vez a mesma música depois de acabar: pede uma senha nova, para a repetição também poder contar
  a.addEventListener('play', () => { if (!P.again) return; P.again = false; const cur = P.q[P.i]; if (cur) NK.api.playTrack(cur.id).then(r => { P.tok = r.heard || null; P.acc = 0; P.lt = 0; P.sent = false; }).catch(() => {}); });
  if ('mediaSession' in navigator) { try { navigator.mediaSession.setActionHandler('previoustrack', () => go(P.i - 1)); navigator.mediaSession.setActionHandler('nexttrack', () => go(P.i + 1)); } catch (e) { /* ignora */ } }
  NK.music = {
    play(list, i) { P.q = list.slice(); go(i || 0); },
    toggle() { if (P.preview && a.currentTime >= P.previewSec) { a.currentTime = 0; P.ui.end.style.display = 'none'; } if (a.paused) { if (NK.soloMedia) NK.soloMedia(a); else if (NK.stopSounds) NK.stopSounds(); a.play().catch(() => {}); } else a.pause(); },
    pause() { if (!a.paused) a.pause(); },
    close() { a.pause(); a.removeAttribute('src'); P.q = []; P.i = -1; if (P.el) { P.el.remove(); P.el = null; P.ui = null; } document.body.classList.remove('hasplayer'); },
    current: () => P.q[P.i] || null
  };

  /* ── Lista de músicas ── */
  function reportTrack(t) {
    let why = 'direitos'; const chips = h('div', { class: 'chips' }), draw = () => { chips.textContent = ''; [['direitos', 'Usa música de outra pessoa'], ['improprio', 'Conteúdo impróprio'], ['outro', 'Outro motivo']].forEach(([k, l]) => chips.appendChild(h('button', { type: 'button', class: 'chip' + (k === why ? ' on' : ''), onclick: () => { why = k; draw(); } }, l))); }; draw();
    const m = NK.modal('Denunciar "' + t.title + '"', h('div', { class: 'col' }, chips, NK.btn('Enviar denúncia', 'pri', async () => { try { await NK.api.reportTrack(t.id, why); m.close(); NK.toast('Obrigado. A equipa da Nikayia vai analisar.', 'ok'); } catch (x) { NK.toast(x.message, 'bad'); } })));
  }
  NK.trackList = function (tracks, opts) {
    opts = opts || {}; const box = h('div', { class: 'mlist' });
    if (!tracks.length) { box.appendChild(NK.empty(opts.empty || 'Ainda não há músicas.', opts.emptyAction)); return box; }
    tracks.forEach((t, i) => {
      const lock = t.locked ? h('span', { class: 'mtag' }, NK.icon('lock', 12), 'Membros') : t.premium ? h('span', { class: 'mtag ok' }, NK.icon('crown', 12), 'Premium') : null, rt = t.mine && t.rights === 'pending' ? h('span', { class: 'mtag' }, NK.icon('clock', 12), 'Em análise') : null;
      const more = h('button', { class: 'mbtn', type: 'button', 'aria-label': 'Mais opções', onclick: e => { e.stopPropagation();
        const m = NK.modal(t.title, h('div', { class: 'col' }, t.lyrics ? h('div', { class: 'col', style: 'gap:6px' }, h('div', { class: 'b sm' }, 'Letra'), h('p', { class: 'sm', style: 'white-space:pre-wrap;max-height:40vh;overflow:auto' }, t.lyrics)) : null,
          h('div', { class: 'xs mut' }, (t.genre || '') + ' · ' + mmss(t.duration) + ' · ' + f.num(t.plays || 0) + ' escutas' + (t.uses ? ' · usada em ' + f.num(t.uses) + ' publicações' : '')),
          t.mine ? NK.btn('Apagar música', '', async () => { if (!confirm('Apagar "' + t.title + '"? Deixa de se poder ouvir.')) return; try { await NK.api.deleteTrack(t.id); m.close(); NK.toast('Música apagada.'); if (opts.onChange) opts.onChange(); } catch (x) { NK.toast(x.message, 'bad'); } }, 'trash') : NK.btn('Denunciar', '', () => { m.close(); reportTrack(t); }, 'info'))); } }, NK.icon('more', 18));
      box.appendChild(h('div', { class: 'mrow', role: 'button', tabindex: 0, onclick: () => NK.music.play(tracks, i), onkeydown: e => { if (e.key === 'Enter') NK.music.play(tracks, i); } },
        h('span', { class: 'mnum xs dim' }, String(i + 1)), coverEl(t, 48),
        h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'row', style: 'gap:6px' }, h('span', { class: 'b sm trunc' }, t.title), lock, rt), h('div', { class: 'xs mut trunc' }, (opts.showOwner && t.owner ? t.owner.name + ' · ' : '') + (t.genre || '') + ' · ' + mmss(t.duration) + (t.plays ? ' · ' + f.compact(t.plays) + ' escutas' : ''))),
        h('span', { class: 'mbtn', 'aria-hidden': 'true' }, NK.icon('play', 18)), opts.noMenu ? null : more));
    });
    return box;
  };

  /* ── Subscrição de membros de um artista ── */
  NK.memberCard = function (ms, artist, onChange) {
    if (!ms) return null;
    if (ms.mine) return h('div', { class: 'card row between wrap', style: 'gap:10px;margin-bottom:14px' }, h('div', null, h('div', { class: 'b' }, 'Subscrição de membros'), h('div', { class: 'sm mut' }, ms.enabled ? f.mzn(ms.price) + ' por 30 dias. As músicas premium só se ouvem inteiras com subscrição.' : 'Desligada. Liga-a e define o preço para venderes as tuas músicas premium.')), NK.btn(ms.enabled ? 'Mudar preço' : 'Definir preço', '', () => NK.go('membros'), 'crown'));
    if (!ms.enabled) return null;
    const box = h('div', { class: 'card col mmember', style: 'gap:10px;margin-bottom:14px' });
    if (ms.member) { box.appendChild(h('div', { class: 'row', style: 'gap:10px' }, NK.icon('crown', 22), h('div', null, h('div', { class: 'b' }, 'És membro de ' + artist.name), h('div', { class: 'sm mut' }, 'Acesso a todas as músicas premium até ' + new Date(ms.until).toLocaleDateString('pt-PT') + '.')))); }
    else box.appendChild(h('div', { class: 'row', style: 'gap:10px' }, NK.icon('crown', 22), h('div', null, h('div', { class: 'b' }, 'Torna-te membro de ' + artist.name), h('div', { class: 'sm mut' }, 'Ouve todas as músicas premium, inteiras. ', h('b', null, f.mzn(ms.price)), ' por 30 dias. Sem renovação automática: avisamos-te 3 dias antes de acabar.'))));
    const pay = () => {
      const pm = NK.payMethods(), err = h('div', { class: 'err', role: 'alert' });
      const go = NK.btn('Pagar ' + f.mzn(ms.price), 'pri block', async () => { err.textContent = ''; go.disabled = true;
        try { const p = await NK.api.subscribe(artist.id, pm.get(), pm.payer()); m.close(); if (await NK.checkout(p, { title: 'Membro de ' + artist.name, what: '30 dias de acesso às músicas premium', done: 'Pagamento confirmado. Já és membro de ' + artist.name + '.' })) { if (onChange) onChange(); } return; } catch (x) { err.textContent = x.message; }
        go.disabled = false; });
      const m = NK.modal(ms.member ? 'Renovar subscrição' : 'Tornar-me membro', h('div', { class: 'col' }, h('div', { class: 'row between' }, h('span', { class: 'sm mut' }, 'Membro de ' + artist.name + ' · 30 dias'), h('b', null, f.mzn(ms.price))), NK.field('Método de pagamento', pm.el), go, err, h('p', { class: 'xs dim' }, 'Pagas uma vez e ficas 30 dias com acesso. Não há renovação automática.')));
    };
    box.appendChild(NK.btn(ms.member ? 'Renovar por mais 30 dias' : 'Tornar-me membro · ' + f.mzn(ms.price), ms.member ? '' : 'pri', pay, 'crown'));
    return box;
  };

  /* ── Lançar uma música ── */
  function newTrack(onDone) {
    const audioIn = h('input', { type: 'file', accept: 'audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/ogg,.mp3,.m4a,.aac,.wav,.ogg', style: 'display:none' }), coverIn = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', style: 'display:none' });
    const title = h('input', { class: 'in', maxlength: 80, placeholder: 'Nome da música' }), genre = h('select', { class: 'in', 'aria-label': 'Género' }, GENRES.map(g => h('option', { value: g }, g)));
    const lyrics = h('textarea', { class: 'in', maxlength: 4000, placeholder: 'Letra (opcional)', style: 'min-height:90px' }), rights = h('input', { type: 'checkbox', id: 'mrights' });
    let file = null, cover = null, duration = 0, premium = false; const st = { audio: null, cover: null };
    const aSt = h('span', { class: 'xs mut' }, 'MP3, M4A, AAC, WAV ou OGG, até 30 MB.'), cSt = h('span', { class: 'xs mut' }, 'Quadrada, JPG ou PNG (opcional).'), cPrev = h('span', { class: 'mcov', style: 'width:64px;height:64px' }, NK.icon('img', 24));
    const barA = h('div', { class: 'upbar', style: 'display:none' }, h('i')), barC = h('div', { class: 'upbar', style: 'display:none' }, h('i'));
    const tier = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'Quem pode ouvir' }), tierNote = h('p', { class: 'xs mut' });
    const drawTier = () => { tier.textContent = ''; [[false, 'Grátis'], [true, 'Só para membros']].forEach(([v, l]) => tier.appendChild(h('button', { type: 'button', role: 'radio', 'aria-checked': String(premium === v), class: 'chip' + (premium === v ? ' on' : ''), onclick: () => { premium = v; drawTier(); } }, v ? NK.icon('crown', 15) : NK.icon('music', 15), l))); tierNote.textContent = premium ? 'Quem não é teu membro ouve uma prévia de 30 segundos. Define o preço da subscrição em Membros e selos.' : 'Toda a gente ouve a música inteira, e pode usá-la como som nos Reels e Stories (com o teu nome).'; }; drawTier();
    audioIn.onchange = () => { const fl = audioIn.files[0]; audioIn.value = ''; if (!fl) return; if (fl.size > 30 * 1048576) return NK.toast('A música é demasiado grande (máximo 30 MB).', 'bad');
      const probe = new Audio(), url = URL.createObjectURL(fl); probe.preload = 'metadata';
      probe.onloadedmetadata = () => { duration = Math.round(probe.duration || 0); URL.revokeObjectURL(url); if (!(duration >= 5)) { aSt.textContent = 'Não foi possível ler este ficheiro. Experimenta um MP3.'; aSt.className = 'xs bad'; return; } file = fl; st.audio = null; aSt.textContent = fl.name + ' · ' + mmss(duration); aSt.className = 'xs ok'; if (!title.value) title.value = fl.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').slice(0, 80); };
      probe.onerror = () => { URL.revokeObjectURL(url); aSt.textContent = 'Este ficheiro de áudio não abre no teu aparelho. Experimenta um MP3.'; aSt.className = 'xs bad'; }; probe.src = url; };
    coverIn.onchange = () => { const fl = coverIn.files[0]; coverIn.value = ''; if (!fl) return; if (fl.size > 8 * 1048576) return NK.toast('A capa é demasiado grande (máximo 8 MB).', 'bad'); cover = fl; st.cover = null; cPrev.textContent = ''; cPrev.appendChild(h('img', { src: URL.createObjectURL(fl), alt: '' })); cSt.textContent = 'Capa escolhida.'; cSt.className = 'xs ok'; };
    const err = h('div', { class: 'err', role: 'alert' });
    const go = NK.btn('Lançar música', 'pri block', async () => {
      err.textContent = ''; if (!file) { err.textContent = 'Escolhe o ficheiro da música.'; return; } if (title.value.trim().length < 2) { err.textContent = 'Escreve o nome da música.'; return; } if (!rights.checked) { err.textContent = 'Confirma que a música é tua ou que tens autorização.'; return; }
      go.disabled = true;
      try {
        if (!st.audio) { barA.style.display = ''; st.audio = await NK.api.musicFile('audio', file, p => { barA.firstChild.style.width = Math.round(p * 100) + '%'; }); }
        if (cover && !st.cover) { barC.style.display = ''; st.cover = await NK.api.musicFile('cover', cover, p => { barC.firstChild.style.width = Math.round(p * 100) + '%'; }); }
        await NK.api.createTrack({ title: title.value.trim(), genre: genre.value, lyrics: lyrics.value.trim(), premium, duration, rights: true, audio: st.audio, cover: st.cover || undefined });
        m.close(); NK.toast('Música lançada. Fica com os direitos em análise até a equipa da Nikayia confirmar.', 'ok'); if (onDone) onDone();
      } catch (x) { err.textContent = x.message; go.disabled = false; }
    });
    const m = NK.modal('Lançar música', h('div', { class: 'col', style: 'gap:14px' },
      h('div', { class: 'col', style: 'gap:6px' }, h('div', { class: 'row' }, h('span', { class: 'mcov', style: 'width:64px;height:64px' }, NK.icon('music', 26)), h('div', { class: 'grow' }, h('div', { class: 'b sm' }, 'Ficheiro da música'), aSt), NK.btn('Escolher', 'sm', () => audioIn.click()), audioIn), barA),
      h('div', { class: 'col', style: 'gap:6px' }, h('div', { class: 'row' }, cPrev, h('div', { class: 'grow' }, h('div', { class: 'b sm' }, 'Capa'), cSt), NK.btn('Escolher', 'sm', () => coverIn.click()), coverIn), barC),
      NK.field('Nome', title), NK.field('Género', genre), NK.field('Quem pode ouvir', h('div', { class: 'col', style: 'gap:6px' }, tier, tierNote)), lyrics,
      h('label', { class: 'row sm', for: 'mrights', style: 'align-items:flex-start;gap:8px' }, rights, h('span', null, 'Esta música é minha, ou tenho autorização de todos os autores para a publicar.')), NK.rightsNote(true), err, go));
  }

  /* ── Fundo de música: a monetização dos artistas ── */
  const dia = t => new Date(t).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' });
  const v4 = n => String(Math.round(n * 10000) / 10000).replace('.', ',') + ' MZN';
  NK.rightsNote = function (short) {
    return h('div', { class: 'rnote' }, NK.icon('shield', 18), h('div', null, h('div', { class: 'b sm' }, 'Só contam músicas com os direitos de autor confirmados'),
      h('p', { class: 'xs' }, short ? 'A equipa da Nikayia ouve cada música antes de ela contar para o Fundo de música. Música de outras pessoas é chumbada e retirada, e quem tentar ganhar dinheiro com ela pode perder a conta de artista e os ganhos, e responder em tribunal perante os autores.'
        : 'A equipa da Nikayia ouve cada música antes de ela entrar no Fundo. Se a música não for tua, ou não tiveres autorização de todos os autores, é chumbada e retirada. Quem tentar ganhar dinheiro com música de outras pessoas pode perder a conta de artista e os ganhos, e responder em tribunal perante os verdadeiros autores.')));
  };
  function fundRules(fd) {
    return h('ul', { class: 'sm', style: 'margin:0;padding-left:20px;display:grid;gap:6px' },
      h('li', null, 'A Nikayia põe ', h('b', null, f.mzn(fd.fund)), ' por mês no Fundo de música. Esse valor é o total, a dividir por todos os artistas.'),
      h('li', null, 'Cada artista recebe conforme a sua parte das reproduções válidas. Quanto mais ouvem as tuas músicas, maior a tua parte.'),
      h('li', null, 'Cada reprodução válida vale no máximo ', h('b', null, v4(fd.maxPerPlay)), '. Com muitas reproduções no mês, o valor de cada uma desce, porque o fundo é fixo.'),
      h('li', null, 'Reprodução válida: a pessoa ouviu pelo menos ' + fd.seconds + ' segundos. A mesma pessoa conta até ' + fd.perSong + ' vezes por música por dia, e até ' + fd.perDay + ' reproduções por dia no total.'),
      h('li', null, 'Tu a ouvires as tuas próprias músicas não conta. Nas músicas só para membros contam apenas os membros.'),
      h('li', null, 'O período fecha a ' + dia(fd.closesAt) + '. O valor entra logo no teu saldo disponível e podes levantar nos últimos dias do mês.'));
  }
  function fundCard(fd) {
    if (!fd || !fd.on || !fd.mine) return null; const m = fd.mine, cell = (l, v, sub) => h('div', { class: 'fcell' }, h('div', { class: 'xs mut' }, l), h('div', { class: 'b', style: 'font-size:20px' }, v), sub ? h('div', { class: 'xs dim' }, sub) : null);
    const det = h('details', { class: 'sm' }, h('summary', { class: 'b sm', style: 'cursor:pointer' }, 'Como funciona o Fundo de música'), h('div', { style: 'margin-top:10px' }, fundRules(fd)));
    const pend = m.tracks.filter(x => x.rights !== 'ok').length;
    return h('section', { class: 'card col fundcard', style: 'gap:14px;margin-bottom:18px' },
      h('div', { class: 'row between wrap', style: 'gap:8px' }, h('div', { class: 'row', style: 'gap:10px' }, h('span', { class: 'mcov', style: 'width:44px;height:44px;background:var(--grad);color:#fff' }, NK.icon('coin', 22)), h('div', null, h('h2', null, 'Fundo de música'), h('div', { class: 'xs mut' }, fd.label + ' · fecha a ' + dia(fd.closesAt)))), h('span', { class: 'tag ok' }, f.mzn(fd.fund) + ' para todos os artistas')),
      h('div', { class: 'fgrid' }, cell('As tuas reproduções válidas', f.num(m.plays), 'neste período'), cell('Estimativa deste período', f.mzn2(m.estimate), 'o valor certo sai no fecho'), cell('Cada reprodução vale agora', v4(fd.perPlay), 'máximo ' + v4(fd.maxPerPlay))),
      m.tracks.length ? h('div', { class: 'col', style: 'gap:6px' }, m.tracks.map(x => h('div', { class: 'row between sm', style: 'gap:8px' }, h('span', { class: 'trunc' }, x.title), x.rights === 'ok' ? h('span', { class: 'mut', style: 'white-space:nowrap' }, f.num(x.plays) + ' válidas · ' + f.mzn2(x.estimate)) : h('span', { class: 'mtag' }, NK.icon('clock', 12), 'Direitos em análise')))) : h('p', { class: 'sm mut' }, 'Lança a tua primeira música para entrares no Fundo.'),
      pend ? h('p', { class: 'xs warn' }, pend === 1 ? 'Tens 1 música com os direitos em análise. Só começa a contar depois de confirmada.' : 'Tens ' + pend + ' músicas com os direitos em análise. Só começam a contar depois de confirmadas.') : null,
      det, NK.rightsNote(true));
  }

  /* ── Página Música ── */
  function programCard(ap, reload, fd) {
    const box = h('section', { class: 'card col', style: 'gap:12px;margin-bottom:18px;border-color:var(--o)' });
    if (ap.status === 'awaiting_payment') {
      const pm = NK.payMethods('artist'), err = h('div', { class: 'err', role: 'alert' });
      const go = NK.btn('Pagar ' + f.mzn(ap.fee) + ' e activar', 'pri', async () => { err.textContent = ''; go.disabled = true; try { const p = await NK.api.artistPay(pm.get(), pm.payer()); if (await NK.checkout(p, { title: 'Activar a conta de artista', what: 'Taxa única de artista', done: 'Pagamento confirmado. A tua conta de artista está activa.' })) { NK.user.artist = 'approved'; reload(); return; } } catch (x) { err.textContent = x.message; } go.disabled = false; });
      box.appendChild(h('div', { class: 'row' }, NK.icon('shield', 22), h('div', null, h('h2', null, 'Documentos aprovados'), h('p', { class: 'sm mut' }, 'Confirmámos a tua identidade. Para lançares músicas falta pagar a taxa única de ', h('b', null, f.mzn(ap.fee)), '. Paga-se uma só vez.'))));
      if (ap.payments === false) box.appendChild(h('p', { class: 'sm warn' }, 'O pagamento ainda não está disponível. Avisamos-te assim que puderes pagar.')); else { box.appendChild(NK.field('Método de pagamento', pm.el)); box.appendChild(go); } box.appendChild(err);
      return box;
    }
    if (ap.status === 'pending') { box.appendChild(h('div', { class: 'row' }, NK.icon('clock', 22), h('div', null, h('h2', null, 'Pedido de artista em análise'), h('p', { class: 'sm mut' }, 'Recebemos os teus documentos. Avisamos-te por notificação e email. Só pagas a taxa de ' + f.mzn(ap.fee) + ' se forem aprovados.')))); return box; }
    box.appendChild(h('div', { class: 'row', style: 'align-items:flex-start' }, h('span', { class: 'mcov', style: 'width:52px;height:52px;background:var(--grad);color:#fff' }, NK.icon('music', 24)), h('div', null, h('h2', null, ap.status === 'rejected' ? 'O teu pedido de artista não foi aprovado' : 'Lança a tua música na Nikayia'), h('p', { class: 'sm mut', style: 'margin-top:4px' }, ap.status === 'rejected' ? 'Motivo: ' + (ap.note || 'sem detalhe') + ' Podes corrigir e enviar um pedido novo.' : 'Só artistas verificados lançam músicas. Assim protegemos os direitos de autor e quem ouve sabe que a música é mesmo tua.'))));
    box.appendChild(h('ol', { class: 'sm', style: 'margin:0;padding-left:20px;display:grid;gap:6px' }, h('li', null, 'No telemóvel, fotografa o teu BI (frente e verso) e tira uma selfie na hora, com a câmara.'), h('li', null, 'A equipa da Nikayia confirma a tua identidade.'), h('li', null, 'Pagas a taxa única de ', h('b', null, f.mzn(ap.fee)), ' e a conta fica activa para sempre.'), h('li', null, 'Lanças músicas grátis ou só para membros, com o preço de subscrição que escolheres.')));
    if (fd && fd.on) { box.appendChild(h('div', { class: 'col', style: 'gap:8px' }, h('div', { class: 'b' }, 'Ganha com cada vez que ouvem a tua música'), fundRules(fd))); }
    box.appendChild(NK.rightsNote(false));
    const agree = h('input', { type: 'checkbox', id: 'martagree' }), aerr = h('div', { class: 'err', role: 'alert' });
    box.appendChild(h('label', { class: 'row sm', for: 'martagree', style: 'align-items:flex-start;gap:8px' }, agree, h('span', null, 'Declaro que só vou lançar músicas minhas, ou com autorização de todos os autores, e aceito que as outras sejam chumbadas e retiradas.')));
    box.appendChild(ap.available === false ? h('p', { class: 'sm warn' }, 'Os pedidos de artista ainda não estão disponíveis. Volta mais tarde.') : NK.btn(ap.status === 'rejected' ? 'Enviar pedido novo' : 'Pedir conta de artista', 'pri', () => { if (!agree.checked) { aerr.textContent = 'Marca a declaração sobre os direitos de autor para continuares.'; return; } aerr.textContent = ''; NK.kycWizard(ap, 'artist'); }, 'shield'));
    box.appendChild(aerr);
    box.appendChild(h('p', { class: 'xs dim' }, 'As fotografias dos documentos ficam guardadas em privado e só são vistas pela equipa de administração. A Nikayia fica com 20% das subscrições de membros.'));
    return box;
  }
  NK.pages.musica = async function (root) {
    const reload = () => NK.render();
    root.appendChild(h('div', { class: 'page-h' }, h('h1', null, 'Música'), h('p', { class: 'mut' }, 'Ouve artistas moçambicanos e lança a tua música.')));
    const [ap, hot, fd] = await Promise.all([NK.api.artist().catch(() => ({ status: NK.user.artist || 'none', fee: 500 })), NK.api.artistSounds().catch(() => []), NK.api.musicFund().catch(() => null)]);
    if (ap.status === 'approved') {
      const mine = await NK.api.tracks('me').catch(() => ({ tracks: [], membership: null }));
      const fc = fundCard(fd); if (fc) root.appendChild(fc);
      root.appendChild(h('div', { class: 'row between wrap', style: 'margin-bottom:14px' }, h('h2', null, 'As minhas músicas'), NK.btn('Lançar música', 'pri', () => newTrack(reload), 'plus')));
      const ms = NK.memberCard(mine.membership, NK.user); if (ms) root.appendChild(ms);
      root.appendChild(NK.trackList(mine.tracks, { empty: 'Ainda não lançaste músicas.', emptyAction: NK.btn('Lançar a primeira música', 'pri', () => newTrack(reload)), onChange: reload }));
    } else root.appendChild(programCard(ap, reload, fd));
    root.appendChild(h('h2', { style: 'margin:24px 0 12px' }, 'Em alta na Nikayia'));
    const list = hot.map(x => ({ id: x.trackId, title: x.name, genre: x.genre, cover: x.cover, owner: { id: x.artistId, name: x.artist }, premium: false, duration: x.duration || 0, plays: x.plays || 0 }));
    root.appendChild(NK.trackList(list, { showOwner: true, noMenu: true, empty: 'Ainda não há músicas lançadas. Os primeiros artistas aparecem aqui.' }));
  };
})(window.NK);
