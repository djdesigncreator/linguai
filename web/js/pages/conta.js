/* Assistente de Criador IA, Personalizar o meu feed, Membros e selos, Definições */
(function (NK) {
  const h = NK.h, f = NK.fmt;
  const TOOLS = [['ideias', 'Ideias de publicações', 'Tema'], ['titulos', 'Títulos', 'Tema do conteúdo'], ['descricao', 'Melhorar descrição', 'Cola aqui a tua descrição'], ['hashtags', 'Hashtags', 'Tema'], ['legenda', 'Legendas', 'Sobre o quê?'], ['roteiro', 'Roteiro de vídeo', 'Tema do vídeo'], ['promo', 'Texto promocional', 'Produto ou serviço'], ['story', 'Descrição para Story', 'Sobre o quê?'], ['lives', 'Temas para Lives', 'Área'], ['desempenho', 'Analisar desempenho', null], ['horarios', 'Melhores horários', null], ['tendencias', 'Conteúdos populares', null]];

  NK.pages.assistente = function (root) {
    root.classList.add('narrow'); let tool = TOOLS[0];
    const chips = h('div', { class: 'chips' }), log = h('div', { class: 'col', 'aria-live': 'polite' }), input = h('textarea', { class: 'in', style: 'min-height:70px' }), send = NK.btn('Gerar', 'pri', run, 'spark'), inWrap = h('div', { class: 'col' });
    function drawChips() { chips.textContent = ''; TOOLS.forEach(t => chips.appendChild(h('button', { class: 'chip' + (t === tool ? ' on' : ''), onclick: () => { tool = t; drawChips(); } }, t[1]))); inWrap.textContent = ''; if (tool[2]) { input.placeholder = tool[2]; inWrap.appendChild(input); } inWrap.appendChild(h('div', { class: 'row', style: 'justify-content:flex-end' }, send)); send.lastChild.textContent = tool[2] ? 'Gerar' : 'Analisar'; }
    async function run() {
      const q = tool[2] ? input.value.trim() : ''; send.disabled = true;
      log.appendChild(h('div', { class: 'bubble me' }, tool[1] + (q ? ': ' + q : '')));
      const wait = h('div', { class: 'bubble ai mut' }, 'A pensar…'); log.appendChild(wait);
      try { const r = await NK.api.assist(tool[0], q); wait.remove(); const copy = NK.btn('Copiar', 'sm ghost', async () => { try { await navigator.clipboard.writeText(r.text); NK.toast('Copiado.'); } catch (e) { NK.toast('Seleciona o texto para copiar.'); } }); log.appendChild(h('div', { class: 'bubble ai' }, r.text, h('div', { style: 'margin-top:8px' }, copy), r.demo ? h('div', { class: 'xs dim' }, 'Resposta de exemplo do modo demonstração.') : null)); }
      catch (x) { wait.remove(); log.appendChild(h('div', { class: 'bubble ai bad' }, x.message)); }
      send.disabled = false; log.lastChild.scrollIntoView({ block: 'nearest' });
    }
    root.appendChild(h('div', { class: 'page-h' }, h('div', null, h('h1', null, 'Assistente de Criador IA'), h('p', { class: 'mut sm' }, 'Sugestões para criares melhor. Tu decides sempre o que publicar.'))));
    root.appendChild(h('div', { class: 'card col', style: 'gap:16px' }, chips, inWrap)); root.appendChild(h('div', { style: 'height:16px' })); root.appendChild(log); drawChips();
  };

  /* Boas-vindas (23 Nov): quem entra sem interesses escolhidos vê, uma vez, dois passos rápidos — escolher temas e
     seguir algumas pessoas — para o feed não começar vazio. Pode saltar. Fica marcado neste aparelho (nk_wel_<id>). */
  NK.welcome = async function () {
    const me = NK.user; if (!me || NK.config.DEMO) return; const key = 'nk_wel_' + me.id;
    try { if (localStorage.getItem(key)) return; } catch (e) { return; }
    let d; try { d = await NK.api.interests(); } catch (e) { return; }
    const mark = () => { try { localStorage.setItem(key, '1'); } catch (e) { /* nada */ } };
    if ((d.mine || []).length) return mark();
    if (document.querySelector('.welc, .rvw, .lv')) return;
    let finish = () => {};
    const EMO = { Tecnologia: '💻', Negócios: '💼', Música: '🎵', Futebol: '⚽', Humor: '😂', Moda: '👗', Culinária: '🍲', Educação: '📚', Notícias: '📰', Viagens: '✈️', Saúde: '💪', Arte: '🎨' };
    const sel = [], body = h('div', { class: 'welb' }), dots = h('div', { class: 'weld' }, h('i', { class: 'on' }), h('i'));
    const ov = h('div', { class: 'welc', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Boas-vindas à Nikayia' }, h('div', { class: 'welbox' }, dots, body));
    const done = () => { finish(); mark(); NK.lockPage(false); ov.classList.add('out'); setTimeout(() => ov.remove(), 250); NK.apiCacheClear && NK.apiCacheClear(); if (/^#?(feed)?$/.test(location.hash)) NK.render(); };
    const skip = label => h('button', { type: 'button', class: 'welskip', onclick: done }, label || 'Saltar');
    function step1() {
      const go = NK.btn('Continuar', 'pri', async () => { go.disabled = true; try { await NK.api.setInterests(sel); } catch (x) { NK.toast(x.message, 'bad'); go.disabled = false; return; } step2(); }); go.disabled = true;
      const count = h('span', { class: 'xs mut' }, 'Escolhe pelo menos 3');
      const chips = h('div', { class: 'chips welchips' }); d.all.forEach(c => chips.appendChild(h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', onclick: e => { const i = sel.indexOf(c); i < 0 ? sel.push(c) : sel.splice(i, 1); const on = sel.includes(c); e.currentTarget.classList.toggle('on', on); e.currentTarget.setAttribute('aria-pressed', String(on)); NK.tick && NK.tick(); go.disabled = sel.length < 3; count.textContent = sel.length < 3 ? 'Escolhe pelo menos 3 (' + sel.length + ' de 3)' : sel.length + ' escolhidos'; } }, (EMO[c] ? EMO[c] + ' ' : '') + c)));
      body.textContent = ''; [h('h2', null, 'Bem-vindo à Nikayia, ', h('span', { translate: 'no' }, (me.name || '').split(' ')[0]), '! 👋'), h('p', { class: 'mut' }, 'De que gostas? O teu feed começa por aqui.'), chips, h('div', { class: 'row between welf' }, count, h('div', { class: 'row', style: 'gap:6px' }, skip(), go))].forEach(x => body.appendChild(x));
    }
    async function step2() {
      dots.firstChild.classList.remove('on'); dots.lastChild.classList.add('on');
      let n = 0; const fin = NK.btn('Entrar no feed', 'pri', done), list = h('div', { class: 'wellist' }, h('p', { class: 'sm mut' }, 'A carregar…'));
      body.textContent = ''; [h('h2', null, 'Segue algumas pessoas'), h('p', { class: 'mut' }, 'Vês as publicações delas no teu feed. Podes deixar de seguir quando quiseres.'), list, h('div', { class: 'row between welf' }, skip('Agora não'), fin)].forEach(x => body.appendChild(x));
      let people = []; try { NK.apiCacheClear && NK.apiCacheClear(); people = (await NK.api.suggestions()) || []; } catch (e) { people = []; }
      list.textContent = ''; if (!people.length) { list.appendChild(h('p', { class: 'sm mut' }, 'Ainda há poucas contas para sugerir. No Descobrir encontras mais.')); return; }
      people.slice(0, 12).forEach(u => { const b = NK.btn('Seguir', 'sm pri', async () => { const on = !b.classList.contains('ghost'); b.disabled = true; try { await NK.api.follow(u.id, on); if (NK.markKnown) NK.markKnown('fol:' + u.id, on); b.classList.toggle('ghost', on); b.classList.toggle('pri', !on); b.lastChild.textContent = on ? 'A seguir' : 'Seguir'; n += on ? 1 : -1; fin.lastChild.textContent = n > 0 ? 'Entrar no feed (' + n + ')' : 'Entrar no feed'; NK.tick && NK.tick(); } catch (x) { NK.toast(x.message, 'bad'); } b.disabled = false; });
        list.appendChild(h('div', { class: 'welrow' }, NK.avatar(u, 44), h('div', { class: 'grow', style: 'min-width:0' }, NK.name(u), h('div', { class: 'xs mut trunc' }, '@' + (u.handle || '') + (u.cat ? ' · ' + u.cat : ''))), b)); });
    }
    step1(); document.body.appendChild(ov); NK.lockPage(true);
    return new Promise(r => { finish = r; });      // resolve quando a pessoa termina ou salta
  };

  NK.pages.interesses = async function (root) {
    root.classList.add('narrow'); const d = await NK.api.interests(), sel = d.mine.slice();
    const chips = h('div', { class: 'chips' }); d.all.forEach(c => chips.appendChild(h('button', { class: 'chip' + (sel.includes(c) ? ' on' : ''), 'aria-pressed': String(sel.includes(c)), onclick: e => { const i = sel.indexOf(c); i < 0 ? sel.push(c) : sel.splice(i, 1); e.currentTarget.classList.toggle('on'); } }, c)));
    root.appendChild(h('div', { class: 'page-h' }, h('h1', null, 'Personalizar o meu feed')));
    root.appendChild(h('div', { class: 'card col', style: 'gap:16px' }, h('p', { class: 'mut' }, 'Escolhe os temas de que gostas. O feed mostra mais destes conteúdos, mas continua a sugerir categorias novas para descobrires.'), chips, h('div', { class: 'row', style: 'justify-content:flex-end' }, NK.btn('Guardar interesses', 'pri', async () => { await NK.api.setInterests(sel); NK.toast('Interesses guardados.', 'ok'); NK.go('feed'); }))));
    root.appendChild(h('div', { class: 'card col', style: 'margin-top:16px' }, h('h3', null, 'O que o feed tem em conta'), h('ul', { class: 'sm mut', style: 'margin:0;padding-left:18px;line-height:1.9' }, ['Quem segues e os teus criadores favoritos', 'O que gostas, comentas, partilhas e guardas', 'Os vídeos que vês até ao fim', 'As categorias que escolheste aqui', 'Conteúdos populares em Moçambique', 'Criadores novos e pequenos com conteúdos de qualidade', 'Localização aproximada, só se autorizares'].map(t => h('li', null, t)))));
  };

  NK.pages.membros = async function (root) {
    root.classList.add('narrow'); const s = await NK.api.settings(), m = s.members;
    const price = h('input', { class: 'in', type: 'number', min: 50, step: 10, value: m.price });
    const sw = h('button', { class: 'switch' + (m.enabled ? ' on' : ''), role: 'switch', 'aria-checked': String(m.enabled), 'aria-label': 'Ativar página de membros', onclick: async () => { m.enabled = !m.enabled; sw.classList.toggle('on', m.enabled); sw.setAttribute('aria-checked', String(m.enabled)); await NK.api.setSettings({ members: { enabled: m.enabled } }); } });
    root.appendChild(h('div', { class: 'page-h' }, h('h1', null, 'Membros e selos')));
    root.appendChild(h('div', { class: 'card col', style: 'gap:16px' }, h('div', { class: 'row between' }, h('div', null, h('h2', null, 'Página de membros'), h('p', { class: 'sm mut' }, 'Os teus fãs pagam o preço que escolheres por 30 dias de acesso às tuas músicas premium. Recebes 80%; a Nikayia fica com 20%.')), sw), NK.field('Preço mensal (MZN)', price), h('div', { class: 'row between' }, h('span', { class: 'mut sm' }, 'Membros ativos: ', h('b', null, m.subs)), NK.btn('Guardar preço', '', async () => { if (!(+price.value >= 50)) return NK.toast('O preço mínimo é de 50 MZN.', 'bad'); await NK.api.setSettings({ members: { price: +price.value } }); NK.toast('Preço guardado.', 'ok'); }))));
    root.appendChild(NK.badgeCard());      // selo de verificado por mensalidade (js/selo.js); antes o botão "Pedir selo" não enviava nada
  };

  NK.pages.selo = (...a) => NK.pages.membros(...a);      // os avisos do selo abrem #selo

  NK.pages.definicoes = async function (root) {
    root.classList.add('narrow'); const s = await NK.api.settings(), arch = await NK.api.archive();
    const sw = h('button', { class: 'switch' + (s.archiveStories ? ' on' : ''), role: 'switch', 'aria-checked': String(s.archiveStories), 'aria-label': 'Guardar Stories no arquivo', onclick: async () => { s.archiveStories = !s.archiveStories; sw.classList.toggle('on', s.archiveStories); sw.setAttribute('aria-checked', String(s.archiveStories)); await NK.api.setSettings({ archiveStories: s.archiveStories }); } });
    root.appendChild(h('div', { class: 'page-h' }, h('h1', null, 'Definições')));
    const ap = NK.autoplayOn(), asw = h('button', { class: 'switch' + (ap ? ' on' : ''), role: 'switch', 'aria-checked': String(ap), 'aria-label': 'Reproduzir vídeos automaticamente', onclick: () => { const on = !asw.classList.contains('on'); asw.classList.toggle('on', on); asw.setAttribute('aria-checked', String(on)); try { localStorage.setItem('nk_autoplay', on ? 'on' : 'off'); } catch (e) { /* ignora */ } NK.toast(on ? 'Os vídeos tocam sozinhos no feed.' : 'Os vídeos só tocam quando tocares neles.'); } });
    const tseg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Aparência' }), tpaint = () => { const cur = window.NKTheme ? window.NKTheme.get() : 'dark'; [...tseg.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cur))); };
    [['dark', 'Escuro'], ['light', 'Claro'], ['auto', 'Automático']].forEach(([v, l]) => tseg.appendChild(h('button', { type: 'button', 'data-v': v, onclick: () => { if (window.NKTheme) window.NKTheme.set(v); tpaint(); } }, l))); tpaint();
    const lseg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Língua / Language', translate: 'no' }); [['pt', 'Português'], ['en', 'English']].forEach(([v, l]) => lseg.appendChild(h('button', { type: 'button', 'aria-pressed': String((NK.lang || 'pt') === v), onclick: () => { if ((NK.lang || 'pt') !== v) NK.setLang(v); } }, l)));
    root.appendChild(h('div', { class: 'card row between wrap', style: 'margin-bottom:16px' }, h('div', null, h('h3', null, 'Língua'), h('p', { class: 'sm mut' }, NK.lang === 'en' ? 'A app fica em inglês neste aparelho. As publicações e as mensagens das pessoas ficam como foram escritas.' : 'A língua da app neste aparelho.')), lseg));
    root.appendChild(h('div', { class: 'card row between wrap', style: 'margin-bottom:16px' }, h('div', null, h('h3', null, 'Aparência'), h('p', { class: 'sm mut' }, 'Escuro, claro, ou automático para seguir a definição do teu telemóvel.')), tseg));
    // Conta privada: só os seguidores aceites vêem as publicações; quem quiser seguir envia um pedido
    const psw = h('button', { class: 'switch' + (s.private ? ' on' : ''), role: 'switch', 'aria-checked': String(!!s.private), 'aria-label': 'Conta privada', onclick: async () => {
      const on = !s.private; if (!on && !confirm('Tornar a conta pública? Toda a gente passa a ver as tuas publicações, e os pedidos para seguir à espera são aceites.')) return;
      s.private = on; psw.classList.toggle('on', on); psw.setAttribute('aria-checked', String(on));
      try { await NK.api.setSettings({ private: on }); NK.user.private = on; NK.toast(on ? 'A tua conta agora é privada. Quem quiser seguir-te envia um pedido.' : 'A tua conta agora é pública.', 'ok'); }
      catch (x) { s.private = !on; psw.classList.toggle('on', !on); psw.setAttribute('aria-checked', String(!on)); NK.toast(x.message, 'bad'); } } });
    root.appendChild(h('div', { class: 'card col', style: 'margin-bottom:16px;gap:10px' }, h('div', { class: 'row between' }, h('div', null, h('h3', null, NK.icon('lock', 16), ' Conta privada'), h('p', { class: 'sm mut' }, 'Só os seguidores que aceitares vêem as tuas publicações, Stories, Reels e Lives. O teu nome, fotografia e biografia continuam visíveis.')), psw), h('div', { class: 'row wrap', style: 'gap:16px' }, h('a', { href: '#pedidos', class: 'sm', style: 'color:var(--o)' }, 'Ver pedidos para seguir →'), h('a', { href: '#bloqueados', class: 'sm', style: 'color:var(--o)' }, 'Contas bloqueadas →'))));
    const pc = NK.pushCard(); pc.style.marginBottom = '16px'; root.appendChild(pc);
    root.appendChild(h('div', { class: 'card row between', style: 'margin-bottom:16px' }, h('div', null, h('h3', null, 'Reproduzir vídeos automaticamente'), h('p', { class: 'sm mut' }, 'No feed, os vídeos começam sozinhos e sem som. Desliga para poupar dados móveis.')), asw));
    root.appendChild(h('div', { class: 'card col', style: 'gap:16px' }, h('div', { class: 'row between' }, h('div', null, h('h3', null, 'Guardar Stories expirados no arquivo privado'), h('p', { class: 'sm mut' }, 'Os Stories desaparecem do público ao fim de 24 horas. As estatísticas e os ganhos ficam sempre guardados.')), sw),
      arch.length ? h('div', { class: 'list' }, arch.map(c => h('div', { class: 'row' }, h('span', { class: 'av', style: 'width:40px;height:40px;border-radius:10px;' + NK.bg(c.id + c.title) }), h('div', { class: 'grow' }, h('div', { class: 'b trunc' }, c.title), h('div', { class: 'xs mut' }, f.num(c.views) + ' views válidas · ' + (c.windowOpen ? f.left(c.msLeft) : 'expirado'))), h('span', { class: 'b' }, f.mzn(c.earned))))) : null));
    root.appendChild(h('div', { class: 'card nav', style: 'margin-top:16px' }, h('a', { href: '#interesses' }, NK.icon('sliders'), 'Personalizar o meu feed'), h('a', { href: '#membros' }, NK.icon('crown'), 'Membros e selos'), h('a', { href: '#monetizacao' }, NK.icon('shield'), 'Regras de monetização'), h('a', { href: 'privacidade.html', target: '_blank', rel: 'noopener' }, NK.icon('shield'), 'Política de Privacidade'), h('a', { href: 'cookies.html', target: '_blank', rel: 'noopener' }, NK.icon('gear'), 'Política de Cookies'), h('a', { href: '#definicoes', onclick: e => { e.preventDefault(); if (NK.consent) NK.consent.open(); } }, NK.icon('sliders'), 'Escolha de cookies')));
    root.appendChild(h('div', { style: 'margin-top:16px' }, NK.btn('Terminar sessão', 'block', NK.exit, 'out')));
  };
})(window.NK);
