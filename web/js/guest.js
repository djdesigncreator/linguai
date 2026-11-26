/* Nikayia — ver antes de entrar (sugestão de um utilizador, 25 Nov 2026).
   Quem abre a Nikayia sem conta vê primeiro uma amostra: os Reels e as publicações públicas mais vistas. Pode ver fotografias e
   vídeos; ao tentar gostar, comentar, seguir, votar ou abrir um perfil, aparece o convite para criar conta.
   Uma ligação partilhada (#p/<id>) abre logo essa publicação no topo, sem pedir login primeiro.
   A amostra vem de /v1/public/showcase (igual para todos, 5 minutos em memória no servidor). */
(function (NK) {
  const h = NK.h, f = NK.fmt;
  const gate = why => {
    const m = NK.modal('Entra na Nikayia', h('div', { class: 'col', style: 'gap:14px' }, h('p', null, why || 'Cria a tua conta para gostar, comentar, seguir e publicar.'), h('p', { class: 'sm mut' }, 'É grátis e demora menos de um minuto. E podes ganhar 0,05 MZN por cada visualização válida.'),
      NK.btn('Criar conta', 'pri block', () => { m.close(); NK.pages.auth('signup'); }), NK.btn('Já tenho conta', 'block', () => { m.close(); NK.pages.auth('login'); })));
    m.el.style.zIndex = 95; return m;
  };
  NK.guestGate = gate;
  function media(p) {
    if (p.style && p.style.bg && !p.mediaUrl && NK.textCard) return NK.textCard(p.text, p.style);
    if (!p.mediaUrl) return null;
    if (p.mediaKind === 'video') { const pl = NK.player(p, {}), box = h('div', { class: 'media gmedia' }, pl.video, pl.msg); let on = false; const io = new IntersectionObserver(es => { if (es[0].isIntersecting && !on) { on = true; if (pl.attach) pl.attach(); io.disconnect(); } }, { rootMargin: '300px' }); io.observe(box); return box; }
    const list = p.gallery && p.gallery.length > 1 ? p.gallery : [p.mediaUrl], img = h('img', { src: list[0], alt: 'Imagem da publicação', loading: 'lazy' }); if (NK.filterCss && p.filter) img.style.filter = NK.filterCss(p.filter) || '';
    return h('button', { class: 'media gmedia', type: 'button', 'data-open': '', 'aria-label': 'Abrir fotografia', onclick: () => NK.lightbox(list, 0, { alt: 'Fotografia' }) }, img, list.length > 1 ? h('span', { class: 'gcount' }, '1/' + list.length) : null);
  }
  function card(p) {
    const o = p.owner, ask = t => () => gate(t);
    const act = (ic, n, label, why) => h('button', { class: 'act', type: 'button', 'aria-label': label, onclick: ask(why) }, NK.icon(ic), n != null ? h('span', null, f.compact(n)) : null);
    /* a mesma organização do feed de quem tem conta (pedido do dono, 26 Nov 2026): com fotografia ou vídeo, o autor fica por cima da imagem,
       os botões a seguir e a descrição por baixo, numa linha, com "ver mais". */
    const md = media(p), imm = !!(md && md.classList);
    const who = h('button', { type: 'button', class: 'capwho', translate: 'no', onclick: e => { e.stopPropagation(); gate('Cria a tua conta para veres o perfil de ' + o.name + ' e seguires.'); } }, o.handle || o.name);
    const tx = imm && p.mediaUrl ? (p.title || p.text ? h('div', { class: 'tx cap' }, NK.richText(p.text || '', { lines: 1, pre: [who, p.title ? h('b', { translate: 'no' }, p.title + (p.text ? ' ·' : '')) : null] })) : null)
      : p.title || (p.text && !(p.style && p.style.bg && !p.mediaUrl)) ? h('div', { class: 'tx' }, p.title ? h('div', { class: 'b', style: 'margin-bottom:4px' }, p.title) : null, p.text && !(p.style && p.style.bg && !p.mediaUrl) ? NK.richText(p.text, { lines: 5 }) : null) : null;
    if (imm) md.classList.add('immm');
    const el = h('article', { class: 'card post gpost' + (imm ? ' imm' : '') },
      h('div', { class: 'hd' }, h('button', { type: 'button', onclick: ask('Cria a tua conta para veres o perfil de ' + o.name + ' e seguires.'), 'aria-label': 'Ver perfil de ' + o.name }, NK.avatar(o, 42)),
        h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'trunc' }, NK.name(o)), h('div', { class: 'xs mut' }, (o.handle ? '@' + o.handle + ' · ' : '') + f.ago(p.publishedAt))), NK.btn('Seguir', 'sm pri fol', ask('Cria a tua conta para seguires ' + o.name + '.'))),
      tx, p.poll ? h('div', { class: 'postpoll' }, NK.pollView(p.poll, async () => { gate('Cria a tua conta para votares nesta sondagem.'); throw new Error('Cria a tua conta para votar.'); })) : null, md,
      h('div', { class: 'acts' }, act('heart', p.likes, 'Gostar', 'Cria a tua conta para gostares desta publicação.'), act('chat', p.commentsCount, 'Comentários', 'Cria a tua conta para leres e escreveres comentários.'), act('repost', p.reposts, 'Repostar', 'Cria a tua conta para repostares.'), act('send', null, 'Partilhar', 'Cria a tua conta para partilhares com os teus amigos.')));
    // ligações dentro do texto (hashtags, menções) também pedem conta
    el.addEventListener('click', e => { const a = e.target.closest && e.target.closest('.tx a[href^="#"], .tx button.tagl, .tx button.mnt'); if (a) { e.preventDefault(); e.stopPropagation(); gate(); } }, true);
    return el;
  }
  function reelCard(p) {
    const isHls = /\.m3u8(\?|$)/.test(p.mediaUrl || ''), thumb = isHls ? p.mediaUrl.replace(/playlist\.m3u8.*$/, 'thumbnail.jpg') : null;
    return h('button', { class: 'rsc greel', type: 'button', 'aria-label': 'Reel de ' + p.owner.name, onclick: () => gate('Cria a tua conta para veres os Reels em ecrã inteiro.') }, thumb ? h('img', { src: thumb, alt: '', loading: 'lazy' }) : h('video', { src: p.mediaUrl + '#t=0.3', muted: '', playsinline: '', preload: 'metadata' }), h('span', { class: 'greelp' }, NK.icon('play', 22)), h('span', { class: 'greelb' }, h('b', { class: 'trunc', translate: 'no' }, p.owner.name), h('span', null, NK.icon('eye', 12), ' ' + f.compact(p.totalViews || 0))));
  }
  NK.guest = async function () {
    const app = document.getElementById('app'); app.className = 'guest'; app.textContent = ''; NK.user = null;
    const logo = h('div', { class: 'logo', style: 'padding:0' }); logo.innerHTML = NK.logoSvg + '<span>nikayia</span>';
    const top = h('header', { class: 'gtop' }, logo, h('div', { class: 'row', style: 'gap:8px' }, NK.btn('Entrar', 'sm', () => NK.pages.auth('login')), NK.btn('Criar conta', 'sm pri', () => NK.pages.auth('signup'))));
    const col = h('main', { class: 'gcol' }), bottom = h('div', { class: 'gbar' }, h('span', { class: 'sm' }, h('b', null, 'Gostas do que vês?'), ' Cria a tua conta e participa.'), NK.btn('Criar conta', 'pri sm', () => NK.pages.auth('signup')));
    app.appendChild(top); app.appendChild(col); app.appendChild(bottom);
    col.appendChild(h('section', { class: 'ghero' }, h('h1', null, 'A rede social ', h('span', { class: 'gtx' }, 'moçambicana.')), h('p', { class: 'mut' }, 'Vê o que se publica na Nikayia. Para gostar, comentar e ganhar com os teus conteúdos, cria a tua conta.'),
      h('div', { class: 'row wrap', style: 'gap:8px;margin-top:12px' }, h('span', { class: 'pill' }, NK.icon('coin', 16), h('span', { id: 'gpay' }, '0,05 MZN por cada visualização')), h('span', { class: 'pill' }, NK.icon('reels', 16), 'Reels, Stories e Lives'))));
    const sk = h('div', { 'aria-hidden': 'true' }, h('div', { class: 'sk', style: 'height:300px;margin-bottom:14px' }), h('div', { class: 'sk', style: 'height:220px' })); col.appendChild(sk);
    // ligação partilhada: essa publicação vem primeiro
    const m = /^#p\/([\w-]+)/.exec(location.hash || ''); let shared = null;
    const [one, show] = await Promise.all([m ? NK.api.publicPost(m[1]).catch(() => null) : null, NK.api.showcase().catch(() => null)]); shared = one; { const gp = document.getElementById('gpay'); if (gp && show && show.payout) gp.textContent = show.perView ? f.mzn2(show.perView) + ' por cada visualização' : f.num(show.payout) + ' MZN por ' + f.num(show.block) + ' visualizações'; }
    if (app.className !== 'guest' || !col.isConnected) return;      // entretanto a pessoa abriu o login
    sk.remove();
    if (m && !shared) col.appendChild(h('div', { class: 'note', style: 'margin-bottom:14px' }, h('p', { class: 'sm' }, 'Esta publicação só pode ser vista com conta. ', h('button', { class: 'gtx b', type: 'button', onclick: () => NK.pages.auth('signup') }, 'Criar conta'))));
    if (shared) col.appendChild(card(shared));
    if (!show || (!show.posts.length && !show.reels.length)) { if (!shared) col.appendChild(NK.empty('Sê dos primeiros a publicar na Nikayia.', NK.btn('Criar conta', 'pri', () => NK.pages.auth('signup')))); return; }
    if (show.reels.length) col.appendChild(h('section', { class: 'card gshelf' }, h('div', { class: 'row between', style: 'margin-bottom:10px' }, h('h3', null, 'Reels'), h('button', { class: 'gtx b sm', type: 'button', onclick: () => gate('Cria a tua conta para veres todos os Reels.') }, 'Ver todos')), h('div', { class: 'rsrow' }, show.reels.map(reelCard))));
    show.posts.filter(p => !shared || p.id !== shared.id).forEach((p, i) => { col.appendChild(card(p)); if (i === 3) col.appendChild(h('section', { class: 'card gcta' }, h('h3', null, 'Publica e ganha com isso'), h('p', { class: 'mut sm' }, 'Na Nikayia recebes ' + (show.perView || !show.payout ? f.mzn2(show.perView || 0.05) + ' por cada visualização válida' : f.num(show.payout) + ' MZN por cada ' + f.num(show.block) + ' visualizações válidas') + ' dos teus vídeos, Reels e Stories.'), NK.btn('Criar a minha conta', 'pri', () => NK.pages.auth('signup')))); });
    col.appendChild(h('section', { class: 'card gcta gend' }, h('h3', null, 'Há muito mais lá dentro'), h('p', { class: 'mut sm' }, 'Segue criadores, comenta, vê Lives e Stories, cria o teu canal e publica os teus conteúdos.'), h('div', { class: 'row wrap', style: 'gap:8px;justify-content:center' }, NK.btn('Criar conta', 'pri', () => NK.pages.auth('signup')), NK.btn('Entrar', '', () => NK.pages.auth('login')))));
  };
})(window.NK);
