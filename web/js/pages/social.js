/* Criar, Descobrir, Lives, Notificações, Perfil */
(function (NK) {
  const h = NK.h, f = NK.fmt;

  /* Publicar em segundo plano. Uma publicação de cada vez; os ficheiros ficam em memória, por isso fechar a app a meio
     interrompe (o browser avisa antes de sair). Se falhar, a barra fica com "Tentar de novo" — o que já foi enviado
     não volta a ser enviado, e os vídeos retomam do ponto onde ficaram. */
  NK.bgPublish = function (payload, meta) {
    const txt = h('span', { class: 'pbt' }), line = NK.bar(0), acts = h('span', { class: 'pba' });
    const bar = h('div', { class: 'pubbar', role: 'status', 'aria-live': 'polite' }, h('div', { class: 'row between', style: 'gap:10px' }, txt, acts), line);
    document.body.appendChild(bar); NK.publishing = true;
    const warn = e => { e.preventDefault(); e.returnValue = ''; }; window.addEventListener('beforeunload', warn);
    const end = () => { NK.publishing = false; window.removeEventListener('beforeunload', warn); };
    const close = () => { bar.classList.add('out'); setTimeout(() => bar.remove(), 250); };
    const set = fr => { line.firstChild.style.width = Math.round(fr * 100) + '%'; };
    async function run() {
      NK.publishing = true; acts.textContent = ''; bar.classList.remove('bad', 'ok'); set(0);
      txt.textContent = meta.hasFile ? 'A enviar ' + (meta.label === 'publicação' ? 'a publicação' : 'o ' + meta.label) + '… 0%' : 'A publicar…';
      try {
        const r = await NK.api.createPost(payload, fr => { const pc = Math.round(fr * 100); set(fr); txt.textContent = pc < 100 ? 'A enviar ' + (meta.many ? 'as fotografias' : meta.label === 'publicação' ? 'a publicação' : 'o ' + meta.label) + '… ' + pc + '%' : 'Enviado. A guardar…'; });
        end(); set(1); bar.classList.add('ok'); NK.apiCacheClear && NK.apiCacheClear(); NK.state.profile = null; NK.tick && NK.tick(); window.dispatchEvent(new Event('nk:published'));
        txt.textContent = r && r.processing ? 'Vídeo enviado. Fica público quando acabar de ser processado.' : 'Publicado.';
        acts.appendChild(h('button', { type: 'button', class: 'pbb', onclick: () => { close(); if (meta.story) { if (!/^#?(feed)?$/.test(location.hash)) NK.go('feed'); window.scrollTo({ top: 0, behavior: 'smooth' }); } else { NK.go('perfil'); if (location.hash === '#perfil') NK.render(); } } }, 'Ver'));
        setTimeout(close, 7000);
      } catch (x) {
        end(); bar.classList.add('bad'); txt.textContent = 'Não foi publicado: ' + x.message;
        acts.appendChild(h('button', { type: 'button', class: 'pbb', onclick: run }, 'Tentar de novo'));
        acts.appendChild(h('button', { type: 'button', class: 'pbb dim', 'aria-label': 'Desistir desta publicação', onclick: close }, NK.icon('x', 16)));
      }
    }
    run();
  };

  NK.pages.criar = function (root) {
    root.classList.add('narrow');
    const d = { type: NK.state.newType || 'post', file: null, files: [], original: false, style: { bg: '', align: 'center', size: 'm' }, ref: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10), done: {} }; NK.state.newType = null;
    if (d.type === 'text' || d.type === 'image' || d.type === 'video') d.type = 'post';      // o vídeo normal publica-se dentro da Postagem (decisão do dono)
    const TYPES = [['post', 'Postagem', 'pen', 'Texto, texto com fundo, fotografias ou vídeo.'], ['live', 'Live', 'live', 'Em directo, com reacções e convidados.'], ['reel', 'Reels', 'reels', 'Vídeos curtos, em ecrã inteiro.'], ['story', 'Story', 'clock', 'Desaparece ao fim de 24 horas.']];
    const isPost = () => d.type === 'post', postVideo = () => isPost() && d.files.length === 1 && /^video\//.test(d.files[0].type || ''), earns = () => !isPost() || postVideo(), TL = { video: 'Vídeo', reel: 'Reels', story: 'Story', post: 'Postagem' };
    const title = h('input', { class: 'in', maxlength: 120, placeholder: 'Dá um título ao teu conteúdo' });
    const text = NK.mentions(h('textarea', { class: 'in', maxlength: 2000, placeholder: 'Escreve a descrição… (@ para mencionar, # para hashtags)' }));
    const cat = h('select', { class: 'in' }, h('option', { value: '' }, 'Escolhe uma categoria'), NK.api.cats.map(c => h('option', { value: c }, c)));
    const fileIn = h('input', { type: 'file', accept: 'video/*,image/*', style: 'display:none', onchange: () => { d.file = fileIn.files[0] || null; d.files = d.file ? [d.file] : []; d.filter = ''; drop.textContent = ''; drop.appendChild(d.file ? h('span', null, NK.icon('check', 18), ' ' + d.file.name + ' · ' + (d.file.size / 1048576).toFixed(1) + ' MB') : dropTxt()); drawPreview(); drawStep(); } });
    /* Pré-visualização com filtros: o efeito vê-se logo e fica guardado com a publicação (o ficheiro original não muda). */
    const prevBox = h('div', { class: 'col', style: 'display:none;gap:10px' }); let prevUrl = null;
    function drawPreview() {
      if (prevUrl) { URL.revokeObjectURL(prevUrl); prevUrl = null; } prevBox.textContent = '';
      if (!d.file || !/^(image|video)\//.test(d.file.type)) { prevBox.style.display = 'none'; return; }
      prevUrl = URL.createObjectURL(d.file); prevBox.style.display = ''; const vid = d.file.type.startsWith('video/');
      const big = vid ? h('video', { src: prevUrl, muted: true, loop: true, playsinline: true, autoplay: true, class: 'fprev' }) : h('img', { src: prevUrl, alt: 'Pré-visualização', class: 'fprev' }); if (vid) big.muted = true;
      const strip = h('div', { class: 'fstrip', role: 'radiogroup', 'aria-label': 'Filtro' });
      const paint = () => { big.style.filter = NK.filterCss(d.filter); strip.querySelectorAll('button').forEach(b => { const on = b.getAttribute('data-f') === (d.filter || ''); b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); }); };
      NK.FILTERS.forEach(([k, label, css]) => strip.appendChild(h('button', { type: 'button', role: 'radio', 'data-f': k, class: 'fopt', onclick: () => { d.filter = k; paint(); } }, vid ? h('span', { class: 'fth', style: 'background:linear-gradient(135deg,#ff8a1f,#ff3d6e 55%,#6a35ff);filter:' + (css || 'none') }) : h('img', { class: 'fth', src: prevUrl, alt: '', style: 'filter:' + (css || 'none') }), h('span', { class: 'xs' }, label))));
      prevBox.appendChild(big); prevBox.appendChild(h('div', { class: 'b sm' }, 'Filtro')); prevBox.appendChild(strip); paint();
    }
    /* Som para acompanhar a publicação: uma faixa da Nikayia ou um áudio da própria pessoa. */
    const soundBox = h('div', { class: 'col', style: 'gap:8px' }), soundIn = h('input', { type: 'file', accept: 'audio/*,.mp3,.m4a,.aac,.ogg,.wav', style: 'display:none' }); let lib = [], art = [], test = null;
    const stopTest = () => { if (test) { test.pause(); test = null; } };
    function drawSound() {
      soundBox.textContent = ''; const cur = d.sound;
      soundBox.appendChild(h('div', { class: 'row between wrap' }, h('div', { class: 'b sm' }, 'Som (opcional)'), cur ? h('button', { class: 'xs', type: 'button', style: 'text-decoration:underline', onclick: () => { d.sound = null; stopTest(); drawSound(); } }, 'Sem som') : null));
      const chips = h('div', { class: 'chips' });
      lib.forEach(sd => chips.appendChild(h('button', { type: 'button', class: 'chip' + (cur && cur.id === sd.id ? ' on' : ''), 'aria-pressed': String(!!(cur && cur.id === sd.id)), onclick: () => { stopTest(); if (cur && cur.id === sd.id) { d.sound = null; drawSound(); return; } d.sound = { id: sd.id, name: sd.name }; test = new Audio(sd.url); test.play().catch(() => {}); drawSound(); } }, NK.icon('note', 15), sd.name)));
      chips.appendChild(h('button', { type: 'button', class: 'chip' + (cur && cur.file ? ' on' : ''), onclick: () => soundIn.click() }, NK.icon('plus', 15), cur && cur.file ? cur.name : 'O meu som'));
      soundBox.appendChild(chips);
      if (art.length) { const ac = h('div', { class: 'chips' }); art.forEach(sd => { const on = !!(cur && cur.trackId === sd.trackId); ac.appendChild(h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => { stopTest(); if (on) { d.sound = null; drawSound(); return; } d.sound = { trackId: sd.trackId, name: sd.name + ' · ' + sd.artist }; test = new Audio((NK.config.API_URL || '') + sd.url); test.play().catch(() => {}); drawSound(); } }, NK.icon('music', 15), sd.name + ' · ' + sd.artist)); }); soundBox.appendChild(h('div', { class: 'xs mut' }, 'Músicas de artistas da Nikayia')); soundBox.appendChild(ac); }
      soundBox.appendChild(h('p', { class: 'xs dim' }, cur ? (cur.file ? 'Usa só sons teus ou que tens autorização para usar. Músicas de outros artistas podem levar à remoção da publicação.' : 'A tocar uma amostra. Toca outra vez na faixa para a retirar.') : 'Escolhe uma faixa da Nikayia ou envia um áudio teu (MP3, M4A, até 15 MB). Num vídeo, o som escolhido substitui o som original.'));
    }
    soundIn.addEventListener('change', () => { const fl = soundIn.files[0]; soundIn.value = ''; if (!fl) return; if (!fl.type.startsWith('audio/')) return NK.toast('Escolhe um ficheiro de áudio.', 'bad'); if (fl.size > 15 * 1048576) return NK.toast('O som é demasiado grande (máximo 15 MB).', 'bad'); stopTest(); d.sound = { file: fl, name: fl.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 60) }; test = new Audio(URL.createObjectURL(fl)); test.play().catch(() => {}); drawSound(); });
    NK.api.sounds().then(l => { lib = Array.isArray(l) ? l : []; drawSound(); }).catch(() => {}); NK.api.artistSounds().then(l => { art = Array.isArray(l) ? l.slice(0, 12) : []; drawSound(); }).catch(() => {}); drawSound();
    window.addEventListener('hashchange', function off() { stopTest(); if (prevUrl) URL.revokeObjectURL(prevUrl); thumbUrls.forEach(u => URL.revokeObjectURL(u)); window.removeEventListener('hashchange', off); });
    const dropTxt = () => h('span', { class: 'mut' }, d.type === 'story' ? 'Escolher vídeo ou imagem' : 'Escolher o vídeo');
    /* Postagem: escrever, escolher um fundo (alinhamento e tamanho), ou juntar fotografias ou um vídeo. Tudo no mesmo sítio, com pré-visualização. */
    const ptext = NK.mentions(h('textarea', { class: 'in ptext', maxlength: 2000, placeholder: 'O que queres partilhar? Usa @ para mencionar pessoas e # para hashtags.', 'aria-label': 'Texto da postagem' }));
    const picIn = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/gif', multiple: true, style: 'display:none' }), vidIn = h('input', { type: 'file', accept: 'video/*', style: 'display:none' });
    const mediaBox = h('div', { class: 'pthumbs' }), styleBox = h('div', { class: 'col', style: 'gap:12px' }), pPrev = h('div', { class: 'pprev' }), pCount = h('div', { class: 'xs dim', style: 'text-align:right' });
    const setFiles = list => { d.files = list; d.file = list[0] || null; d.filter = ''; if (list.length) d.style.bg = ''; drawMedia(); drawStyle(); drawPreview(); drawStep(); };      // drawStep volta a esconder os passos que não estão abertos (o filtro aparece como passo seguinte)
    picIn.addEventListener('change', () => { const add = [...picIn.files].filter(x => /^image\/(jpeg|png|webp|gif)$/.test(x.type)); picIn.value = ''; if (!add.length) return NK.toast('Escolhe fotografias JPG, PNG, WEBP ou GIF.', 'bad'); const cur = d.files.filter(x => x.type.startsWith('image/')); const all = cur.concat(add); if (all.length > 10) NK.toast('Podes juntar até 10 fotografias. Ficaram as primeiras 10.'); setFiles(all.slice(0, 10)); });
    vidIn.addEventListener('change', () => { const v = vidIn.files[0]; vidIn.value = ''; if (!v) return; if (!v.type.startsWith('video/')) return NK.toast('Escolhe um ficheiro de vídeo.', 'bad'); setFiles([v]); });
    const thumbUrls = new Map(), tUrl = fl => { if (!thumbUrls.has(fl)) thumbUrls.set(fl, URL.createObjectURL(fl)); return thumbUrls.get(fl); };
    function drawMedia() {
      mediaBox.textContent = ''; if (!d.files.length || !isPost()) return;
      d.files.forEach((fl, i) => mediaBox.appendChild(h('div', { class: 'pthumb' }, fl.type.startsWith('video/') ? h('video', { src: tUrl(fl), muted: true, playsinline: true }) : h('img', { src: tUrl(fl), alt: 'Fotografia ' + (i + 1) }), h('button', { type: 'button', class: 'px', 'aria-label': 'Retirar', onclick: () => setFiles(d.files.filter(x => x !== fl)) }, NK.icon('x', 14)), i === 0 && d.files.length > 1 ? h('span', { class: 'p1' }, 'Capa') : null)));
      if (d.files[0].type.startsWith('image/') && d.files.length < 10) mediaBox.appendChild(h('button', { type: 'button', class: 'pthumb padd', 'aria-label': 'Juntar mais fotografias', onclick: () => picIn.click() }, NK.icon('plus', 22)));
    }
    function drawStyle() {
      styleBox.textContent = ''; styleBox.style.display = d.files.length || d.poll ? 'none' : '';
      const sw = h('div', { class: 'bgpick', role: 'radiogroup', 'aria-label': 'Fundo' });
      sw.appendChild(h('button', { type: 'button', class: 'bgsw none' + (!d.style.bg ? ' on' : ''), role: 'radio', 'aria-checked': String(!d.style.bg), title: 'Sem fundo', 'aria-label': 'Sem fundo', onclick: () => { d.style.bg = ''; drawStyle(); } }, NK.icon('x', 14)));
      NK.BGS.forEach(([k, l, css]) => sw.appendChild(h('button', { type: 'button', class: 'bgsw' + (d.style.bg === k ? ' on' : ''), role: 'radio', 'aria-checked': String(d.style.bg === k), title: l, 'aria-label': 'Fundo ' + l, style: 'background:' + css, onclick: () => { d.style.bg = k; drawStyle(); } })));
      styleBox.appendChild(h('div', { class: 'col', style: 'gap:6px' }, h('div', { class: 'b sm' }, 'Fundo'), sw));
      if (d.style.bg) {
        const seg = (label, key, opts) => h('div', { class: 'col', style: 'gap:6px' }, h('div', { class: 'b sm' }, label), h('div', { class: 'seg', role: 'radiogroup', 'aria-label': label }, opts.map(([v, l, ic]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(d.style[key] === v), class: d.style[key] === v ? 'on' : '', 'aria-label': l, title: l, onclick: () => { d.style[key] = v; drawStyle(); } }, ic ? NK.icon(ic, 18) : l))));
        styleBox.appendChild(h('div', { class: 'row wrap', style: 'gap:16px' }, seg('Alinhamento', 'align', [['left', 'À esquerda', 'alignl'], ['center', 'Ao centro', 'alignc'], ['right', 'À direita', 'alignr']]), seg('Tamanho do texto', 'size', [['s', 'Pequeno'], ['m', 'Médio'], ['l', 'Grande']])));
      }
      paintPrev();
    }
    function paintPrev() { pPrev.textContent = ''; const n = ptext.value.length; pCount.textContent = d.style.bg && !d.files.length ? n + ' / 400' : ''; pCount.style.color = d.style.bg && n > 400 ? 'var(--bad)' : ''; if (!d.style.bg || d.files.length) { pPrev.style.display = 'none'; return; } pPrev.style.display = ''; pPrev.appendChild(h('div', { class: 'xs mut', style: 'margin-bottom:6px' }, 'Pré-visualização')); pPrev.appendChild(NK.textCard(ptext.value.trim() || 'Escreve o teu texto…', d.style)); }
    ptext.addEventListener('input', paintPrev);
    /* Sondagem na postagem: pergunta e opções; as pessoas votam no feed e vêem as percentagens. */
    const pollBox = h('div', { style: 'display:none' }); const drawPoll = () => { pollBox.textContent = ''; pollBox.style.display = d.poll ? '' : 'none'; if (!d.poll) return; pollBox.appendChild(h('div', { class: 'pollprev' }, NK.pollView({ question: d.poll.question, multi: d.poll.multi, total: 0, mine: [], options: d.poll.options.map(t => ({ text: t, votes: 0, pct: 0 })) }, null), h('div', { class: 'row', style: 'gap:8px;margin-top:8px' }, NK.btn('Editar sondagem', 'sm', () => NK.pollMaker(async pl => { d.poll = pl; drawPoll(); }, { label: 'Guardar', poll: d.poll }), 'pen'), NK.btn('Retirar', 'sm ghost', () => { d.poll = null; drawPoll(); }, 'x')))); };
    const composer = h('div', { class: 'col', style: 'gap:14px' }, NK.withEmoji(ptext), pCount, h('div', { class: 'row wrap', style: 'gap:8px' }, NK.btn('Fotografias', 'sm', () => picIn.click(), 'img'), NK.btn('Vídeo', 'sm', () => vidIn.click(), 'play'), NK.btn('Sondagem', 'sm', () => NK.pollMaker(async pl => { d.poll = pl; d.style.bg = ''; drawPoll(); drawStyle(); drawPreview(); }, { label: 'Juntar à postagem', poll: d.poll }), 'chart'), picIn, vidIn), pollBox, mediaBox, styleBox, pPrev);
    const drop = h('button', { class: 'opt', type: 'button', style: 'justify-content:center;min-height:96px;border-style:dashed', onclick: () => fileIn.click() }, dropTxt());
    /* Câmara com efeitos ao vivo (Story e Reels): o ficheiro já sai com o efeito, por isso entra como qualquer outro. */
    const takeFile = f => { d.file = f || null; d.files = f ? [f] : []; d.filter = ''; drop.textContent = ''; drop.appendChild(f ? h('span', null, NK.icon('check', 18), ' ' + (f.type.startsWith('video/') ? 'Vídeo gravado' : 'Fotografia tirada') + ' · ' + (f.size / 1048576).toFixed(1) + ' MB') : dropTxt()); drawPreview(); drawStep(); };
    const openCam = () => { if (NK.storyCam) NK.storyCam({ maxSeconds: d.type === 'reel' ? 60 : 30, onGallery: () => fileIn.click(), onDone: f => { if (d.type === 'reel' && !f.type.startsWith('video/')) { NK.toast('Para um Reel, mantém carregado para gravar vídeo.', 'bad'); return; } takeFile(f); if (step === 0) { step = 1; drawStep(); } } }); };
    const camBtn = h('button', { class: 'cambtn', type: 'button', onclick: openCam }, h('span', { class: 'cambi' }, NK.icon('cam', 22)), h('span', { class: 'col', style: 'gap:1px;text-align:left' }, h('span', { class: 'b' }, 'Abrir câmara com efeitos'), h('span', { class: 'xs' }, 'Glitch, filme, borboletas, coroa, óculos e mais')));
    const drawCam = () => { camBtn.style.display = (d.type === 'story' || d.type === 'reel') && NK.storyCam && navigator.mediaDevices ? '' : 'none'; };
    const info = h('div', { class: 'card sm', style: 'background:var(--s2)' });
    const types = h('div', { class: 'tpicks', role: 'radiogroup', 'aria-label': 'O que queres criar' });
    const money = h('div', { class: 'col', style: 'gap:8px' });
    function drawMoney() {
      money.textContent = ''; if (!earns()) return;      // numa postagem só o vídeo pode gerar receita
      if (!NK.config.DEMO && NK.user.monetization !== 'approved') {      // sem monetização aprovada, nada do que se publica gera receita
        d.original = false; d.picked = true; const st = NK.user.monetization;
        money.appendChild(h('div', { class: 'card', style: 'background:var(--s2);display:flex;gap:12px;align-items:flex-start' }, NK.icon('coin', 20), h('div', { class: 'grow' }, h('div', { class: 'b sm' }, st === 'pending' ? 'O teu pedido de monetização está em análise' : 'A monetização ainda não está activa na tua conta'), h('div', { class: 'xs mut' }, st === 'pending' ? 'Podes publicar à vontade. Este conteúdo não gera receita; os que publicares depois da aprovação já contam.' : 'Podes publicar à vontade, mas este conteúdo não gera receita. Pede a monetização para ganhares com os próximos.')), st === 'pending' ? null : h('a', { class: 'btn sm', href: '#monetizacao' }, 'Pedir')));
        return;
      }
      const win = d.type === 'story' ? '24 horas' : '30 dias';
      const pick = v => { d.original = v; d.picked = true; drawMoney(); drawInfo(); };
      money.appendChild(h('div', { class: 'b sm' }, 'Queres ganhar com este conteúdo?'));
      money.appendChild(h('div', { class: 'choice', role: 'radiogroup', 'aria-label': 'Monetização' },
        h('button', { type: 'button', class: 'opt' + (d.picked && d.original ? ' on' : ''), role: 'radio', 'aria-checked': String(!!(d.picked && d.original)), onclick: () => pick(true) }, h('span', { class: 'b' }, 'Sim, é meu'), h('span', { class: 'xs mut' }, 'Fui eu que o criei ou tenho autorização. 0,05 MZN por cada visualização válida em ' + win + '.')),
        h('button', { type: 'button', class: 'opt' + (d.picked && !d.original ? ' on' : ''), role: 'radio', 'aria-checked': String(!!(d.picked && !d.original)), onclick: () => pick(false) }, h('span', { class: 'b' }, 'Não monetizar'), h('span', { class: 'xs mut' }, 'O conteúdo é publicado na mesma, mas não gera receita.'))));
    }
    function drawInfo() {
      info.textContent = ''; info.style.display = '';
      if (d.type === 'post') info.appendChild(h('span', { class: 'mut' }, 'Na postagem escreves o que quiseres, com um fundo colorido, ou juntas fotografias (até 10) ou um vídeo. Um vídeo publicado aqui pode gerar receita por visualizações; o texto e as fotografias não, mas podem ser promovidos.'));
      else if (d.type === 'story') info.appendChild(h('span', { class: 'mut' }, 'O Story fica visível durante 24 horas e depois desaparece.'));
      else info.style.display = 'none';
    }
    function drawTypes() { types.textContent = ''; TYPES.forEach(([k, l, ic, sub]) => types.appendChild(h('button', { class: 'tpick' + (d.type === k ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(d.type === k), onclick: () => { if (k === 'live') { if (NK.liveSetup) NK.liveSetup(); return; } if (d.type !== k) { d.type = k; d.file = null; d.files = []; d.filter = ''; fileIn.value = ''; drop.textContent = ''; drop.appendChild(dropTxt()); drawMedia(); drawPreview(); } drawTypes(); drawInfo(); drawMoney(); drawCam(); drawStep(); if (window.innerWidth <= 820) setTimeout(() => { const t = isPost() ? info : drop; (t && t.offsetParent ? t : nav).scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60); } }, h('span', { class: 'tpi' }, NK.icon(ic, 22)), h('span', { class: 'b' }, l), h('span', { class: 'xs mut' }, sub), k === 'reel' ? h('span', { class: 'tboost' }, '🔥 Mais alcance') : null))); drop.style.display = isPost() ? 'none' : ''; }
    drawStyle(); drawTypes(); drawInfo(); drawMoney(); drawCam();
    const err = h('div', { class: 'err', role: 'alert' }), pub = NK.btn('Publicar', 'pri');
    const ai = NK.btn('Melhorar com IA', 'sm', async () => { if (!text.value.trim()) return NK.toast('Escreve primeiro a descrição.'); ai.disabled = true; try { const r = await NK.api.assist('descricao', text.value); text.value = r.text.replace(/^Versão melhorada:\n\n/, ''); } catch (x) { NK.toast(x.message, 'bad'); } ai.disabled = false; }, 'spark');
    const tags = NK.btn('Sugerir hashtags', 'sm', async () => { const base = title.value || cat.value || text.value; if (!base.trim()) return NK.toast('Escreve um título primeiro.'); try { const r = await NK.api.assist('hashtags', base); text.value = (text.value ? text.value + '\n\n' : '') + r.text; } catch (x) { NK.toast(x.message, 'bad'); } }, 'spark');
    const upbar = h('div', { class: 'upbar', style: 'display:none', 'aria-live': 'polite' }), upTxt = h('div', { class: 'sm mut' }), upLine = NK.bar(0); upbar.appendChild(upTxt); upbar.appendChild(upLine);
    const reset = msg => { err.textContent = msg || ''; pub.disabled = false; pub.lastChild.textContent = 'Publicar'; upbar.style.display = 'none'; };
    pub.onclick = async () => {
      err.textContent = '';
      const isVid = d.type === 'video' || d.type === 'reel';
      if (isPost() && !ptext.value.trim() && !d.files.length && !d.poll) return reset('Escreve algo, junta fotografias, um vídeo ou uma sondagem.');
      if (isVid && !d.file && !NK.config.DEMO) return reset('Escolhe um ficheiro de vídeo.');
      if (isVid && d.file && !d.file.type.startsWith('video/')) return reset('Para um ' + (d.type === 'reel' ? 'Reel' : 'vídeo') + ', escolhe um ficheiro de vídeo.');
      if (earns() && !d.picked) { money.scrollIntoView({ block: 'center' }); return reset('Escolhe se queres monetizar este conteúdo.'); }
      if (NK.publishing) return reset('Ainda há uma publicação a ser enviada. Espera que termine.');
      stopTest(); const f0 = d.files[0] || d.file, vid = !!(f0 && f0.type && f0.type.startsWith('video/'));
      const payload = { type: postVideo() ? 'video' : d.type, title: isPost() ? '' : title.value.trim(), text: isPost() ? ptext.value.trim() : text.value.trim(), category: cat.value, file: isPost() ? null : d.file, files: isPost() ? d.files.slice() : null, filter: d.filter || '', sound: d.sound || null, style: isPost() && !d.files.length && d.style.bg && !d.poll ? Object.assign({}, d.style) : null, poll: isPost() && d.poll ? d.poll : null, original: earns() && d.original, ref: d.ref, done: d.done };
      // publicar em segundo plano (como no Instagram): a pessoa volta logo ao feed e uma barra no topo mostra o envio
      NK.bgPublish(payload, { label: d.type === 'reel' ? 'Reel' : d.type === 'story' ? 'Story' : vid ? 'vídeo' : 'publicação', hasFile: !!f0, vid, many: d.files.length > 1, story: d.type === 'story' });
      NK.state.newType = null; NK.go('feed');
    };
    /* Publicar por etapas, uma coisa de cada vez: 1) o quê, 2) filtro, 3) som, 4) texto, 5) rever e publicar. */
    const sum = h('div', { class: 'card', style: 'background:var(--s2)' });
    function drawSum() {
      const fl = (NK.FILTERS.find(x => x[0] === (d.filter || '')) || [])[1] || 'Normal', bgName = (NK.BGS.find(x => x[0] === d.style.bg) || [])[1];
      const what = isPost() ? (d.files.length > 1 ? d.files.length + ' fotografias' : d.files.length ? (d.files[0].type.startsWith('video/') ? 'Vídeo: ' : 'Fotografia: ') + d.files[0].name : d.poll ? 'Sondagem: ' + d.poll.question : bgName ? 'Texto com fundo ' + bgName : 'Só texto') : d.file ? d.file.name : 'Sem ficheiro (só texto)';
      const rows = [['Tipo', postVideo() ? 'Postagem com vídeo' : TL[d.type]], [isPost() ? 'Conteúdo' : 'Ficheiro', what], d.file ? ['Filtro', fl] : null, ['Som', d.sound ? d.sound.name : 'Sem som'], title.value.trim() ? ['Título', title.value.trim()] : null, cat.value ? ['Categoria', cat.value] : null].filter(Boolean);
      sum.textContent = ''; rows.forEach(([k, v]) => sum.appendChild(h('div', { class: 'kv' }, h('span', { class: 'mut' }, k), h('span', { class: 'b trunc', style: 'text-align:right;max-width:62%' }, v))));
    }
    const isVidType = () => d.type === 'video' || d.type === 'reel';
    const titleBox = h('div', { class: 'col', style: 'gap:16px' }, NK.field('Título', title), NK.field('Descrição', NK.withEmoji(text)), h('div', { class: 'row wrap' }, ai, tags));
    const catHome = () => { const box = (isPost() ? composer.parentNode : titleBox); const fld = cat.closest('.field') || cat.parentNode; if (box && fld && fld.parentNode !== box) box.appendChild(fld); };
    const PANES = [
      { title: 'O que queres criar?', hint: 'Escolhe o formato.', el: h('div', { class: 'col', style: 'gap:16px' }, types, fileIn, camBtn, drop, info),
        check: () => (isVidType() && !d.file && !NK.config.DEMO ? 'Escolhe um ficheiro de vídeo.' : isVidType() && d.file && !d.file.type.startsWith('video/') ? 'Para um ' + (d.type === 'reel' ? 'Reel' : 'vídeo') + ', escolhe um ficheiro de vídeo.' : '') },
      { title: 'Cria a tua postagem', hint: 'Escreve, escolhe um fundo, ou junta fotografias ou um vídeo.', el: h('div', { class: 'col', style: 'gap:16px' }, composer, NK.field('Categoria', cat)), skip: () => !isPost(),
        check: () => (!ptext.value.trim() && !d.files.length && !d.poll ? 'Escreve algo, junta fotografias, um vídeo ou uma sondagem.' : d.style.bg && !d.files.length && ptext.value.length > 400 ? 'Com fundo, o texto pode ter até 400 caracteres.' : '') },
      { title: 'Escolhe um filtro', hint: d.files.length > 1 ? 'O filtro fica igual em todas as fotografias. Podes deixar em Normal.' : 'Toca num filtro para veres como fica. Podes deixar em Normal.', el: prevBox, skip: () => !d.file || !/^(image|video)\//.test(d.file.type) },
      { title: 'Queres juntar um som?', hint: 'É opcional. Podes continuar sem som.', el: h('div', { class: 'col', style: 'gap:8px' }, soundIn, soundBox) },
      { title: 'Título e descrição', hint: 'Diz às pessoas do que se trata.', el: titleBox, skip: () => isPost(),
        check: () => (!d.file && !title.value.trim() && !text.value.trim() ? 'Escreve um título ou uma descrição, ou volta atrás e escolhe um ficheiro.' : '') },
      { title: 'Rever e publicar', hint: 'Confirma se está tudo certo.', el: h('div', { class: 'col', style: 'gap:16px' }, sum, money, upbar) }
    ];
    let step = 0; const stepsEl = h('div', { class: 'steps' }), head = h('div'), body = h('div'), nav = h('div', { class: 'row between stepnav' });      // no telemóvel fica fixa no fundo do ecrã: o Continuar está sempre à vista
    const active = () => PANES.filter(x => !x.skip || !x.skip());
    function drawStep() {
      const list = active(); step = Math.max(0, Math.min(step, list.length - 1)); const cur = list[step], last = step === list.length - 1;
      stepsEl.textContent = ''; list.forEach((_, i) => stepsEl.appendChild(h('i', { class: i <= step ? 'on' : '' })));
      head.textContent = ''; head.appendChild(h('div', { class: 'xs mut' }, 'Passo ' + (step + 1) + ' de ' + list.length)); head.appendChild(h('h2', null, cur.title)); head.appendChild(h('p', { class: 'sm mut', style: 'margin-top:2px' }, cur.hint));
      PANES.forEach(x => { if (x.el.parentNode !== body) body.appendChild(x.el); x.el.style.display = x === cur ? '' : 'none'; }); catHome();
      if (cur.el === prevBox) { const v = prevBox.querySelector('video'); if (v) v.play().catch(() => {}); } else { const v = prevBox.querySelector('video'); if (v) v.pause(); }
      if (last) { drawSum(); drawMoney(); } else stopTestIfLeaving(cur);
      err.textContent = ''; nav.textContent = '';
      nav.appendChild(step === 0 ? NK.btn('Cancelar', 'ghost', () => history.back()) : NK.btn('Voltar', 'ghost', () => { step--; drawStep(); }));
      nav.appendChild(last ? pub : NK.btn('Continuar', 'pri', () => { const msg = cur.check ? cur.check() : ''; if (msg) { err.textContent = msg; return; } step++; drawStep(); window.scrollTo(0, 0); }));
    }
    function stopTestIfLeaving(cur) { if (cur.el.contains(soundBox)) return; stopTest(); }      // a amostra de som só toca enquanto se está no passo do som
    root.appendChild(h('div', { class: 'page-h' }, h('h1', null, 'Criar')));
    root.appendChild(stepsEl);
    root.appendChild(h('div', { class: 'card col', style: 'gap:16px' }, head, body, err, nav));
    drawStep();
  };

  NK.creatorRow = u => h('div', { class: 'row' }, h('button', { onclick: () => NK.openProfile(u.id), 'aria-label': 'Ver perfil' }, NK.avatar(u, 44)), h('div', { class: 'grow' }, h('div', { class: 'trunc' }, NK.name(u)), h('div', { class: 'xs mut trunc' }, '@' + u.handle + ' · ' + f.compact(u.followers) + ' seguidores')), NK.followBtn(u));

  /* Página de uma hashtag: as publicações que a usam, as mais vistas e as mais recentes primeiro. */
  NK.pages.tag = async function (root) {
    const tag = decodeURIComponent(NK.state.param || '').replace(/^#/, '').toLowerCase();
    root.appendChild(h('div', { class: 'page-h' }, h('h1', { class: 'gtx' }, '#' + tag), h('p', { class: 'mut', id: 'tagn' }, 'A procurar publicações…')));
    let d; try { d = await NK.api.tag(tag); } catch (x) { root.appendChild(NK.empty(x.message)); return; }
    root.querySelector('#tagn').textContent = d.count ? f.num(d.count) + (d.count === 1 ? ' publicação' : ' publicações') + ' nos últimos 60 dias' : 'Ainda ninguém usou esta hashtag.';
    if (!d.items.length) { root.appendChild(NK.empty('Sê o primeiro a publicar com #' + tag + '.', NK.btn('Criar publicação', 'pri', () => NK.go('criar')))); return; }
    const list = h('div', { class: 'col feedlist', style: 'gap:18px;max-width:640px' }); d.items.forEach(p => list.appendChild(NK.postCard(p))); root.appendChild(list);
    NK.pageVideos = d.items; const sw = NK.watch ? NK.watch(list) : () => {}, sa = NK.autoplay ? NK.autoplay(list) : () => {};
    return () => { sw(); sa(); };
  };
  NK.pages.descobrir = async function (root) {
    const q = h('input', { class: 'in', type: 'search', placeholder: 'Procurar pessoas, empresas, temas…', 'aria-label': 'Procurar' });
    const out = h('div', { class: 'col', style: 'gap:22px' }); let t;
    async function load() {
      const [d, tags] = await Promise.all([NK.api.discover(q.value), q.value ? Promise.resolve([]) : NK.api.tags().catch(() => [])]); out.textContent = '';
      if (tags.length) out.appendChild(h('section', { class: 'col', style: 'gap:10px' }, h('h2', null, 'Hashtags em alta'), h('div', { class: 'chips' }, tags.slice(0, 14).map(t => h('a', { class: 'chip tagchip', href: '#tag/' + encodeURIComponent(t.tag) }, '#' + t.tag, h('span', { class: 'xs dim' }, f.compact(t.count)))))));
      out.appendChild(h('div', { class: 'chips' }, d.cats.map(c => h('button', { class: 'chip' + (q.value === c ? ' on' : ''), onclick: () => { q.value = q.value === c ? '' : c; load(); } }, c))));
      if (!q.value && d.rising.length) out.appendChild(h('section', { class: 'col' }, h('h2', null, 'Criadores novos a descobrir'), h('div', { class: 'grid g3' }, d.rising.map(u => h('div', { class: 'card' }, NK.creatorRow(u), h('p', { class: 'sm mut', style: 'margin-top:10px' }, u.bio))))));
      out.appendChild(h('section', { class: 'col' }, h('h2', null, q.value ? 'Conteúdos' : 'Populares em Moçambique'), d.trending.length ? h('div', { class: 'tiles' }, d.trending.map(p => h('button', { class: 'tile', style: NK.bg(p.id + p.title), onclick: () => NK.openProfile(p.owner.id) }, h('div', { class: 'shade' }), h('span', { style: 'position:relative;text-align:left' }, p.title || (p.text || '').slice(0, 40), h('span', { class: 'xs', style: 'display:block;font-weight:400' }, f.compact(p.totalViews || p.likes) + (p.totalViews ? ' views' : ' gostos')))))) : NK.empty('Nenhum conteúdo encontrado.')));
      out.appendChild(h('section', { class: 'col' }, h('h2', null, 'Criadores'), d.creators.length ? h('div', { class: 'card list' }, d.creators.map(NK.creatorRow)) : NK.empty('Nenhum criador encontrado.')));
    }
    q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 250); });
    const pros = NK.prosBox ? NK.prosBox() : null; if (pros) q.addEventListener('input', () => { clearTimeout(pros._t); pros._t = setTimeout(() => pros.search(q.value.trim()), 300); });
    root.appendChild(h('div', { class: 'page-h' }, h('h1', null, 'Encontra novos perfis')));
    root.appendChild(h('p', { class: 'mut', style: 'margin:-6px 0 14px' }, 'Pessoas, criadores e empresas para seguires e contactares.'));
    root.appendChild(h('div', { style: 'margin-bottom:18px' }, q)); if (pros) root.appendChild(h('div', { style: 'margin-bottom:22px' }, pros)); root.appendChild(out); await load();
  };

  NK.pages.lives = async function (root) {
    // aberto a partir de um aviso (#lives/<id>): entra directamente na Live e limpa o endereço para não voltar a abrir
    const want = NK.state.param; if (want && /^[\w-]{4,80}$/.test(want)) { NK.state.param = null; try { history.replaceState(null, '', '#lives'); } catch (e) { /* ignora */ } setTimeout(() => NK.liveWatch(want), 150); }
    const list = await NK.api.lives();
    root.appendChild(h('div', { class: 'page-h' }, h('h1', null, 'Lives'), NK.btn('Iniciar Live', 'pri', () => NK.liveSetup(), 'live')));
    if (!list.length) { root.appendChild(h('div', { class: 'card empty' }, h('div', { style: 'display:inline-grid;place-items:center;width:64px;height:64px;border-radius:50%;background:var(--s2);color:var(--o);margin-bottom:14px' }, NK.icon('live', 30)), h('h2', null, 'Ninguém está em directo agora'), h('p', { style: 'margin-top:8px;max-width:420px;margin-left:auto;margin-right:auto' }, 'Começa tu uma Live e avisa quem te segue. Se precisares de ideias, o Assistente IA sugere temas.'), h('div', { class: 'row wrap', style: 'margin-top:16px;justify-content:center' }, NK.btn('Iniciar Live', 'pri', () => NK.liveSetup(), 'live'), NK.btn('Sugerir temas', '', () => NK.go('assistente'), 'spark')))); return; }
    root.appendChild(h('div', { class: 'grid g3' }, list.map(l => h('button', { class: 'card flat', style: 'text-align:left', onclick: () => (l.live ? NK.liveWatch(l.id) : NK.toast('Esta Live ainda não começou.')), 'aria-label': 'Assistir à Live ' + l.title }, h('div', { class: 'media', style: NK.bg(l.id + l.title) }, l.live ? h('span', { class: 'dur', style: 'background:var(--bad)' }, 'Ao vivo') : h('span', { class: 'dur' }, 'Agendada'), h('span', { class: 'ttl' }, l.title)),
      h('div', { class: 'row', style: 'padding:14px 16px' }, NK.avatar(l.owner, 36), h('div', { class: 'grow' }, h('div', { class: 'trunc' }, NK.name(l.owner)), h('div', { class: 'xs mut' }, l.live ? f.num(l.viewers) + ' a assistir' : 'Começa ' + f.dt(l.startsAt))), l.group ? h('span', { class: 'tag', title: 'Só para os membros do grupo' }, NK.icon('lock', 12), ' ' + l.group.title) : l.price ? h('span', { class: 'tag ' + (l.access ? 'ok' : 'warn') }, l.access ? 'Entrada paga' : f.mzn(l.price)) : null)))));
  };

  NK.pages.notificacoes = async function (root) {
    root.classList.add('narrow'); const list = await NK.api.notifications();
    const IC = { live: 'live', near: 'up', earned: 'coin', ads: 'mega', social: 'user' };
    root.appendChild(h('div', { class: 'page-h' }, h('h1', null, 'Notificações')));
    const pc = NK.pushCard(); pc.style.marginBottom = '16px'; root.appendChild(pc);
    if (NK.user && NK.user.private) root.appendChild(h('a', { class: 'card row between', href: '#pedidos', style: 'margin-bottom:16px' }, h('span', { class: 'row', style: 'gap:10px' }, NK.icon('lock', 18), h('span', { class: 'b' }, 'Pedidos para seguir')), h('span', { class: 'mut' }, '›')));
    root.appendChild(list.length ? h('div', { class: 'card list' }, list.map(x => h('a', { class: 'row', href: '#' + x.go }, x.actor ? h('span', { class: 'nav2' }, NK.avatar(x.actor, 44), h('i', null, NK.icon(/gostou|gostaram/.test(x.text) ? 'heart' : /coment|respondeu/.test(x.text) ? 'chat' : /seguir/.test(x.text) ? 'user' : IC[x.kind] || 'bell', 11))) : h('span', { class: 'av', style: 'width:44px;height:44px;background:' + (x.kind === 'earned' ? 'var(--grad)' : 'var(--s3)') }, NK.icon(IC[x.kind] || 'bell', 18)), h('div', { class: 'grow' }, h('div', { class: x.unread ? 'b' : '' }, x.text), h('div', { class: 'xs dim' }, f.ago(x.at))), x.unread ? h('span', { style: 'width:8px;height:8px;border-radius:50%;background:var(--o)' }) : null))) : NK.empty('Sem notificações por agora.'));
    NK.api.readAll(); NK.clearUnread();
  };

  /* Lista de seguidores ou de quem a conta segue: cada pessoa com o botão Seguir (ou "Seguir de volta"). */
  NK.peopleList = function (title, load, opts) {
    opts = opts || {};
    const box = h('div', { class: 'col', style: 'gap:12px;max-height:62vh;overflow:auto' }, h('p', { class: 'mut sm' }, 'A carregar…'));
    const m = NK.modal(title, box);
    // Os meus seguidores: além de seguir de volta, posso tirar alguém (a pessoa não é avisada)
    const removeBtn = (x, row) => h('button', { type: 'button', class: 'btn sm', onclick: async () => { if (!confirm('Tirar ' + x.name + ' dos teus seguidores? A pessoa não é avisada.')) return; try { await NK.api.removeFollower(x.id); row.remove(); NK.toast(x.name.split(' ')[0] + ' deixou de te seguir.', 'ok'); if (opts.onChange) opts.onChange(); } catch (e) { NK.toast(e.message, 'bad'); } } }, 'Remover');
    load().then(list => { box.textContent = ''; if (!list.length) { box.appendChild(h('p', { class: 'mut sm' }, 'Ainda ninguém.')); return; }
      list.forEach(x => { const row = h('div', { class: 'row between', style: 'gap:10px' }, h('button', { class: 'row', style: 'gap:10px;min-width:0;text-align:left', onclick: () => { m.close(); NK.openProfile(x.me ? null : x.id); } }, NK.avatar(x, 42), h('div', { style: 'min-width:0' }, h('div', { class: 'b sm trunc' }, x.name), h('div', { class: 'xs mut trunc' }, '@' + (x.handle || '') + (x.followsYou && !x.me ? ' · segue-te' : '')))));
        row.appendChild(x.me ? h('span', { class: 'xs dim' }, 'Tu') : h('div', { class: 'row', style: 'gap:6px;flex:none' }, NK.followBtn(x), opts.removable ? removeBtn(x, row) : null)); box.appendChild(row); }); })
      .catch(e => { box.textContent = ''; box.appendChild(h('p', { class: 'err' }, e.message)); });
  };
  /* Bloquear como no Instagram: a outra pessoa não é avisada, deixa de encontrar este perfil, de ver as publicações e de
     mandar mensagens; deixam de se seguir. Desbloquear volta tudo ao normal (mas não volta a seguir sozinho). */
  NK.blockUser = function (u, on, after) {
    const first = (u.name || '').split(' ')[0] || 'esta pessoa';
    const go = async () => { try { await NK.api.block(u.id, on); if (NK.apiCacheClear) NK.apiCacheClear(); NK.toast(on ? 'Bloqueaste ' + first + '.' : 'Desbloqueaste ' + first + '.', 'ok'); if (after) after(); else NK.render(); } catch (x) { NK.toast(x.message, 'bad'); } };
    if (!on) return go();
    const m = NK.modal('Bloquear ' + first + '?', h('div', { class: 'col', style: 'gap:12px' },
      h('ul', { class: 'sm', style: 'padding-left:18px;display:grid;gap:6px' }, h('li', null, first + ' deixa de te encontrar na procura e de ver o teu perfil, publicações, Stories e Lives.'), h('li', null, 'Não te pode mandar mensagens nem seguir-te. Deixam de se seguir um ao outro.'), h('li', null, first + ' não é avisado. Podes desbloquear quando quiseres, em Definições → Contas bloqueadas.')),
      h('div', { class: 'row', style: 'justify-content:flex-end' }, NK.btn('Cancelar', 'ghost', () => m.close()), NK.btn('Bloquear', 'pri', () => { m.close(); go(); }))));
  };
  NK.profileMenu = function (u) {
    const first = (u.name || '').split(' ')[0];
    const row = (ic, label, fn, danger) => h('button', { type: 'button', class: 'lprow', style: danger ? 'color:var(--bad)' : '', onclick: () => { m.close(); fn(); } }, NK.icon(ic, 20), h('span', { class: 'grow', style: 'text-align:left' }, label));
    const link = location.origin + location.pathname + '#perfil/@' + (u.handle || u.id);
    const m = NK.modal('@' + (u.handle || first), h('div', { class: 'col', style: 'gap:2px' },
      row('user', 'Criar Grupo Chat com ' + first, () => NK.newGroup([u])),
      row('share', 'Copiar ligação do perfil', async () => { try { await navigator.clipboard.writeText(link); NK.toast('Ligação copiada.', 'ok'); } catch (e) { NK.toast(link); } }),
      row('x', 'Bloquear ' + first, () => NK.blockUser(u, true), true)));
  };
  NK.pages.bloqueados = async function (root) {
    root.classList.add('narrow'); const list = await NK.api.blocks();
    root.appendChild(h('div', { class: 'page-h' }, h('h1', null, 'Contas bloqueadas')));
    root.appendChild(h('p', { class: 'mut', style: 'margin:-6px 0 16px' }, 'Estas pessoas não te encontram, não vêem o teu perfil nem te podem mandar mensagens. Não são avisadas.'));
    if (!list.length) { root.appendChild(NK.empty('Não bloqueaste ninguém.')); return; }
    const box = h('div', { class: 'card list' }); root.appendChild(box);
    list.forEach(x => { const row = h('div', { class: 'row', style: 'gap:10px' }, NK.avatar(x, 42), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'b sm trunc' }, x.name), h('div', { class: 'xs mut trunc' }, '@' + (x.handle || ''))), NK.btn('Desbloquear', 'sm', () => NK.blockUser(x, false, () => row.remove()))); box.appendChild(row); });
  };
  /* Pedidos para seguir (conta privada): aceitar ou recusar. */
  NK.pages.pedidos = async function (root) {
    root.classList.add('narrow'); const list = await NK.api.followRequests();
    root.appendChild(h('div', { class: 'page-h' }, h('h1', null, 'Pedidos para seguir')));
    root.appendChild(h('p', { class: 'mut', style: 'margin:-6px 0 16px' }, 'A tua conta é privada: só quem aceitares vê as tuas publicações, Stories e Reels.'));
    if (!list.length) { root.appendChild(NK.empty('Não tens pedidos à espera.')); return; }
    const box = h('div', { class: 'card list' }); root.appendChild(box);
    list.forEach(x => { const act = h('div', { class: 'row', style: 'gap:6px;flex:none' }); const row = h('div', { class: 'row', style: 'gap:10px' }, h('button', { class: 'row grow', style: 'gap:10px;min-width:0;text-align:left', onclick: () => NK.openProfile(x.id) }, NK.avatar(x, 44), h('div', { style: 'min-width:0' }, h('div', { class: 'b sm trunc' }, x.name), h('div', { class: 'xs mut trunc' }, '@' + (x.handle || '') + ' · ' + f.ago(x.at)))), act);
      const answer = async ok => { act.textContent = ''; act.appendChild(h('span', { class: 'xs mut' }, ok ? 'A aceitar…' : 'A recusar…')); try { await NK.api.answerRequest(x.id, ok); act.textContent = ''; act.appendChild(h('span', { class: 'xs ' + (ok ? 'ok' : 'mut') }, ok ? 'Aceite — já te segue' : 'Recusado')); if (ok && !x.following) act.appendChild(NK.followBtn(Object.assign({}, x, { followsYou: true }))); } catch (e) { NK.toast(e.message, 'bad'); draw(); } };
      const draw = () => { act.textContent = ''; act.appendChild(NK.btn('Aceitar', 'pri sm', () => answer(true))); act.appendChild(NK.btn('Recusar', 'sm', () => answer(false))); };
      draw(); box.appendChild(row); });
  };
  NK.pages.perfil = async function (root) {
    NK.state.profile = NK.state.param ? decodeURIComponent(NK.state.param) : null; NK.state.param = null;      // #perfil/<id>: o perfil dessa pessoa; #perfil: o meu
    let u; try { u = await NK.api.profile(NK.state.profile); }
    catch (x) { root.classList.add('narrow'); root.appendChild(NK.empty(/não encontrado/i.test(x.message) ? 'Este perfil não está disponível.' : x.message, NK.btn('Voltar ao início', 'pri', () => NK.go('feed')))); return; }
    const folN = h('b', null, f.compact(u.followers)), fb = !u.isMe ? NK.followBtn(u, { cls: '', onChange: st => { folN.textContent = f.compact(st.n); } }) : null;
    const edit = () => { const n = h('input', { class: 'in', value: u.name, maxlength: 60 }), b = h('textarea', { class: 'in', maxlength: 150, rows: 4, placeholder: 'Fala um pouco de ti (até 150 caracteres)' }, u.bio || ''), bc = h('div', { class: 'xs mut', style: 'text-align:right;margin-top:4px' }), bcount = () => { const n = [...b.value].length; bc.textContent = n + ' / 150'; bc.style.color = n >= 150 ? 'var(--o)' : ''; }, priv = { on: !!NK.user.private }, psw = h('button', { type: 'button', class: 'switch' + (NK.user.private ? ' on' : ''), role: 'switch', 'aria-checked': String(!!NK.user.private), 'aria-label': 'Conta privada', onclick: async () => { const on = !priv.on; if (!on && !confirm('Tornar a conta pública? Toda a gente passa a ver as tuas publicações, e os pedidos para seguir à espera são aceites.')) return; priv.on = on; psw.classList.toggle('on', on); psw.setAttribute('aria-checked', String(on)); try { await NK.api.setSettings({ private: on }); NK.user.private = on; NK.toast(on ? 'A tua conta agora é privada.' : 'A tua conta agora é pública.', 'ok'); } catch (x) { priv.on = !on; psw.classList.toggle('on', !on); psw.setAttribute('aria-checked', String(!on)); NK.toast(x.message, 'bad'); } } }), hf = NK.handleField(u.handle || ''), bf = NK.birthField(NK.user.birthDate || '', 13), gf = NK.genderField(NK.user.gender || ''); if (NK.user.birthDate) bf.lock(); const PROV = ['Maputo Cidade', 'Maputo', 'Gaza', 'Inhambane', 'Sofala', 'Manica', 'Tete', 'Zambézia', 'Nampula', 'Cabo Delgado', 'Niassa'], pv = h('select', { class: 'in', 'aria-label': 'Província' }, h('option', { value: '' }, 'Não indicar'), PROV.map(x => h('option', { value: x }, x))), ct = h('input', { class: 'in', maxlength: 60, placeholder: 'Cidade ou distrito', value: NK.user.city || '', 'aria-label': 'Cidade' }); pv.value = NK.user.province || ''; b.addEventListener('input', () => { if ([...b.value].length > 150) b.value = [...b.value].slice(0, 150).join(''); bcount(); }); bcount(); const m = NK.modal('Editar perfil', h('div', { class: 'col' }, NK.field('Nome', n), NK.field('Nome de utilizador', hf.el), NK.field('Biografia', h('div', null, b, bc)), h('button', { type: 'button', class: 'row between acctrow', onclick: () => { m.close(); NK.accountSetup(); } }, h('div', { style: 'text-align:left' }, h('div', { class: 'b sm' }, NK.icon('star', 14), ' Tipo de conta'), h('div', { class: 'xs mut' }, (u.account && u.account.type === 'business' ? 'Empresa' : u.account && u.account.type === 'creator' ? 'Criador' : 'Pessoal') + (u.account && u.account.category ? ' · ' + u.account.category : '') + ' — toca para mudar')), NK.icon('chev', 18)), h('div', { class: 'row between', style: 'gap:12px;padding:12px;border:1px solid var(--line);border-radius:14px' }, h('div', null, h('div', { class: 'b sm' }, NK.icon('lock', 14), ' Conta privada'), h('div', { class: 'xs mut' }, 'Só os seguidores que aceitares vêem as tuas publicações.')), psw), NK.field(NK.user.birthDate ? 'Data de nascimento (não pode ser alterada)' : 'Data de nascimento', bf.el), NK.field('Género', gf.el), h('p', { class: 'xs dim' }, 'A data de nascimento e o género não aparecem no teu perfil.'), NK.field('Província (opcional)', pv), NK.field('Cidade (opcional)', ct), h('p', { class: 'xs dim' }, 'O teu país' + (NK.user.country ? ' (' + NK.user.country + ')' : '') + ' é detectado automaticamente. A província e a cidade ajudam a mostrar-te conteúdos da tua zona.'), NK.btn('Guardar', 'pri', async () => { if (!n.value.trim()) return NK.toast('O nome não pode ficar vazio.', 'bad'); if (!hf.value()) return NK.toast('O nome de utilizador não pode ficar vazio.', 'bad'); if (hf.blocked()) return NK.toast('Esse nome de utilizador não está disponível.', 'bad'); try { NK.user = Object.assign(NK.user, await NK.api.updateProfile({ name: n.value.trim(), handle: hf.value(), bio: b.value.trim(), birthDate: bf.value() || undefined, gender: gf.value() || undefined, province: pv.value, city: ct.value.trim() })); } catch (x) { return NK.toast(x.message, 'bad'); } m.close(); NK.enter(NK.user); }))); };
    // Fotografias: no próprio perfil, a capa e a fotografia têm um botão para as mudar.
    const pick = kind => { const inp = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', style: 'display:none' }); inp.onchange = async () => { const fl = inp.files[0]; if (!fl) return; NK.toast('A enviar a fotografia…'); try { NK.user = Object.assign(NK.user, await NK.api.setPhoto(kind, fl)); NK.toast(kind === 'cover' ? 'Capa actualizada.' : 'Fotografia de perfil actualizada.', 'ok'); NK.enter(NK.user); } catch (x) { NK.toast(x.message, 'bad'); } }; document.body.appendChild(inp); inp.click(); setTimeout(() => inp.remove(), 60000); };
    const cover = h('div', { class: 'cover', style: u.isMe ? 'background:var(--grad)' : NK.bg(u.id + 'c') });
    if (u.cover && /^https:\/\//.test(u.cover)) { const ci = h('img', { src: u.cover, alt: '' }); ci.onerror = () => ci.remove(); cover.appendChild(ci); }
    const isPro = !!(u.account && u.account.type !== 'personal');      // conta pessoal: sem capa (como no Instagram); criador e empresa têm capa
    if (u.isMe && isPro) cover.appendChild(h('button', { class: 'editpic', type: 'button', onclick: () => pick('cover') }, NK.icon('cam', 16), 'Mudar capa'));
    if (!isPro) cover.classList.add('nocover');
    root.appendChild(cover);
    const av = h('div', { style: 'position:relative;flex:none' }, NK.avatar(u, 88, true), u.isMe ? h('button', { class: 'editpic round', type: 'button', 'aria-label': 'Mudar fotografia de perfil', onclick: () => pick('avatar') }, NK.icon('cam', 16)) : null);
    root.appendChild(h('div', { style: 'padding:0 18px 18px;position:relative;z-index:1' }, h('div', { class: 'row between wrap', style: 'align-items:flex-end' }, av, h('div', { class: 'row wrap' }, u.isMe ? [NK.btn('Editar perfil', '', edit), NK.btn('Mensagens', '', () => NK.go('mensagens'), 'send'), NK.btn('Criar Grupo Chat', '', () => NK.newGroup(), 'user'), NK.btn('Monetização', 'pri', () => NK.go('monetizacao'), 'coin'), NK.btn('Seja afiliado', '', () => NK.go('afiliados'), 'share')] : u.blockedByMe ? [NK.btn('Desbloquear', 'pri', () => NK.blockUser(u, false))] : [fb, NK.btn('Mensagem', '', () => NK.chatWith(u.id), 'send'), h('button', { type: 'button', class: 'btn', 'aria-label': 'Mais opções', title: 'Mais opções', onclick: () => NK.profileMenu(u) }, NK.icon('more', 18)), u.artist ? NK.btn('Músicas', '', () => { tab = 'musica'; drawTab(); tabs.scrollIntoView({ behavior: 'smooth' }); }, 'music') : null])),
      h('h1', { style: 'margin-top:14px' }, u.name, u.verified ? h('span', { class: 'seal' }, NK.icon('seal', 22)) : null, u.artist ? h('span', { class: 'mtag ok', style: 'vertical-align:middle;margin-left:8px;font-size:12px' }, NK.icon('music', 13), 'Artista') : null, u.followsYou ? h('span', { class: 'tagfy', style: 'vertical-align:middle;margin-left:8px;font-size:12px;font-family:var(--font)' }, 'Segue-te') : null), h('div', { class: 'mut row', style: 'gap:6px' }, '@' + u.handle + (u.city ? ' · ' + u.city : ''), u.private ? h('span', { title: 'Conta privada', 'aria-label': 'Conta privada', style: 'display:inline-flex' }, NK.icon('lock', 14)) : null), isPro ? h('div', { class: 'row wrap', style: 'gap:8px;margin-top:8px' }, NK.accountTag(u.account), u.account.address ? h('span', { class: 'sm mut', translate: 'no' }, NK.icon('pin', 14), ' ' + u.account.address) : null) : null, u.bio ? h('p', { style: 'margin-top:8px;white-space:pre-line;overflow-wrap:anywhere' }, NK.linkify ? NK.linkify(u.bio) : u.bio) : null, isPro ? NK.contactRow(u.account, u.name) : null, u.isMe && !isPro ? h('button', { class: 'mtag', type: 'button', style: 'margin-top:10px', onclick: () => NK.accountSetup() }, NK.icon('star', 13), 'Mudar para conta profissional') : null, u.isMe && !u.verified ? h('button', { class: 'mtag', type: 'button', style: 'margin-top:10px;margin-left:6px', onclick: () => NK.go('selo') }, NK.icon('seal', 13), 'Pedir selo de verificado') : null,
      h('div', { class: 'row', style: 'margin-top:12px;gap:22px' }, h('button', { class: 'cntb', type: 'button', disabled: u.locked ? '' : null, onclick: () => NK.peopleList('Seguidores', () => NK.api.followersOf(u.isMe ? 'me' : u.id), { removable: u.isMe, onChange: () => NK.apiCacheClear() }) }, folN, h('span', { class: 'mut' }, ' seguidores')), u.followingCount != null ? h('button', { class: 'cntb', type: 'button', disabled: u.locked ? '' : null, onclick: () => NK.peopleList('A seguir', () => NK.api.followingOf(u.isMe ? 'me' : u.id)) }, h('b', null, f.compact(u.followingCount)), h('span', { class: 'mut' }, ' a seguir')) : null, u.locked ? null : h('span', null, h('b', null, u.posts.length), h('span', { class: 'mut' }, ' publicações'))),
      u.isMe && u.private ? h('div', { class: 'row wrap', style: 'margin-top:12px;gap:8px' }, h('a', { class: 'mtag', href: '#definicoes', title: 'Mudar em Definições' }, NK.icon('lock', 13), 'Conta privada'), u.requests ? h('a', { class: 'btn sm pri', href: '#pedidos' }, NK.icon('user', 15), 'Pedidos para seguir (' + u.requests + ')') : h('a', { class: 'btn sm', href: '#pedidos' }, 'Pedidos para seguir')) : null));
    if (u.isMe) { const eb = NK.earnBanner('perfil'); eb.style.cssText = 'max-width:640px;margin:0 auto 16px;padding:0 4px'; root.appendChild(eb); }
    if (u.blockedByMe) {
      root.appendChild(h('div', { class: 'card empty', style: 'max-width:640px;margin:0 auto' }, h('div', { style: 'display:inline-grid;place-items:center;width:64px;height:64px;border-radius:50%;border:2px solid var(--line);margin-bottom:12px' }, NK.icon('x', 28)), h('h2', null, 'Bloqueaste esta conta'), h('p', { style: 'margin-top:8px' }, 'Não vês as publicações de ' + u.name.split(' ')[0] + ', e esta pessoa não te encontra, não vê o teu perfil nem te pode mandar mensagens.'), h('div', { style: 'margin-top:14px' }, NK.btn('Desbloquear', 'pri', () => NK.blockUser(u, false)))));
      return NK.watch(root);
    }
    // Conta privada de outra pessoa que não segues: só o cabeçalho, com o convite para pedir para seguir
    if (u.locked) {
      root.appendChild(h('div', { class: 'card empty', style: 'max-width:640px;margin:0 auto' }, h('div', { style: 'display:inline-grid;place-items:center;width:64px;height:64px;border-radius:50%;border:2px solid var(--line);margin-bottom:12px' }, NK.icon('lock', 28)), h('h2', null, 'Esta conta é privada'), h('p', { style: 'margin-top:8px' }, u.requested ? 'Enviaste um pedido para seguir. Quando ' + u.name.split(' ')[0] + ' aceitar, vais ver as publicações, os Stories e os Reels.' : 'Segue esta conta para veres as publicações, os Stories e os Reels.')));
      return NK.watch(root);
    }
    /* Separadores: as publicações da pessoa e os conteúdos que ela repostou (sempre com o criador original identificado). */
    const list = h('div', { style: 'max-width:640px;margin:0 auto' }), tabs = h('div', { class: 'ptabs', role: 'tablist' }); let tab = u.artist && NK.state.profileTab === 'musica' ? 'musica' : 'posts', au = () => {}, reps = null, mus = null; NK.state.profileTab = null;
    const drawTab = async () => {
      tabs.textContent = ''; [['posts', 'Publicações']].concat(u.artist ? [['musica', 'Músicas']] : [], [['reposts', 'Reposts']]).forEach(([k, l]) => tabs.appendChild(h('button', { type: 'button', role: 'tab', 'aria-selected': String(tab === k), class: tab === k ? 'on' : '', onclick: () => { if (tab !== k) { tab = k; drawTab(); } } }, k === 'reposts' ? NK.icon('repost', 16) : k === 'musica' ? NK.icon('music', 16) : NK.icon('img', 16), l)));
      au(); list.textContent = '';
      if (tab === 'musica') { if (!mus) { list.appendChild(h('p', { class: 'mut', style: 'text-align:center;padding:20px' }, 'A carregar…')); try { mus = await NK.api.tracks(u.isMe ? 'me' : u.id); } catch (x) { mus = { tracks: [], membership: null }; NK.toast(x.message, 'bad'); } if (tab !== 'musica') return; list.textContent = ''; }
        const again = () => { mus = null; drawTab(); }, mc = NK.memberCard(mus.membership, u, again); if (mc) list.appendChild(mc);
        list.appendChild(NK.trackList(mus.tracks, { empty: u.isMe ? 'Ainda não lançaste músicas.' : 'Este artista ainda não lançou músicas.', emptyAction: u.isMe ? NK.btn('Ir a Música', 'pri', () => NK.go('musica')) : null, onChange: again })); return; }
      if (tab === 'reposts') { if (!reps) { list.appendChild(h('p', { class: 'mut', style: 'text-align:center;padding:20px' }, 'A carregar…')); try { reps = await NK.api.profileReposts(u.isMe ? 'me' : u.id); } catch (x) { reps = []; NK.toast(x.message, 'bad'); } if (tab !== 'reposts') return; list.textContent = ''; }
        if (!reps.length) list.appendChild(NK.empty(u.isMe ? 'Ainda não repostaste nada. Toca em ' + '"Repostar" numa publicação de que gostes.' : 'Ainda não há reposts.')); reps.forEach(p => list.appendChild(NK.postCard(p))); NK.pageVideos = reps; au = NK.autoplay(list); return; }
      if (!u.posts.length) list.appendChild(NK.empty(u.isMe ? 'Ainda não publicaste nada.' : 'Este criador ainda não publicou.', u.isMe ? NK.btn('Criar a primeira publicação', 'pri', () => NK.go('criar')) : null));
      u.posts.forEach(p => list.appendChild(NK.postCard(p))); NK.pageVideos = u.posts; au = NK.autoplay(list);
    };
    root.appendChild(tabs); root.appendChild(list); drawTab();
    const w = NK.watch(root); return () => { w(); au(); };
  };
})(window.NK);
