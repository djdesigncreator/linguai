/* Nikayia — utilitários de interface. Nunca usa innerHTML com texto de utilizadores. */
(function (NK) {
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    reels: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="m10 9 5 3-5 3z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    live: '<circle cx="12" cy="12" r="2.5"/><path d="M7.5 7.5a6.4 6.4 0 0 0 0 9M16.5 7.5a6.4 6.4 0 0 1 0 9M4.5 4.5a10.6 10.6 0 0 0 0 15M19.5 4.5a10.6 10.6 0 0 1 0 15"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    bell: '<path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9M10 20a2 2 0 0 0 4 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    phone: '<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1"/><path d="M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
    pin: '<path d="M12 21s-6.500-5.600-6.500-10.500a6.500 6.500 0 0 1 13 0C18.500 15.400 12 21 12 21z"/><circle cx="12" cy="10.500" r="2.300"/>',
    star: '<path d="m12 3 2.700 5.600 6.100.900-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.900z"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M14.8 9.2c-.5-.9-1.5-1.4-2.8-1.4-1.7 0-3 .9-3 2.2 0 3 6 1.400 6 4.2 0 1.300-1.300 2.200-3 2.200-1.400 0-2.500-.600-3-1.500M12 6v1.800M12 16.400V18"/>',
    mega: '<path d="M3 10v4a1 1 0 0 0 1 1h2l5 4V5L6 9H4a1 1 0 0 0-1 1zM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>',
    spark: '<path d="M12 3l1.9 5.1L19 10l-5.100 1.900L12 17l-1.900-5.100L5 10l5.100-1.900zM19 15l.8 2.200L22 18l-2.200.800L19 21l-.800-2.200L16 18l2.200-.800z"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    crown: '<path d="M3 8l4.500 4L12 5l4.500 7L21 8l-2 11H5z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.400 15a1.700 1.700 0 0 0 .300 1.800l.100.100a2 2 0 1 1-2.800 2.800l-.100-.100a1.700 1.700 0 0 0-2.800 1.200V21a2 2 0 0 1-4 0v-.100a1.700 1.700 0 0 0-2.900-1.200l-.100.100a2 2 0 1 1-2.800-2.800l.100-.100A1.700 1.700 0 0 0 3.100 14H3a2 2 0 0 1 0-4h.100a1.700 1.700 0 0 0 1.200-2.900l-.100-.100a2 2 0 1 1 2.800-2.800l.100.100A1.700 1.700 0 0 0 10 3.100V3a2 2 0 0 1 4 0v.100a1.700 1.700 0 0 0 2.900 1.200l.100-.100a2 2 0 1 1 2.800 2.800l-.100.100a1.700 1.700 0 0 0 1.200 2.900H21a2 2 0 0 1 0 4h-.100a1.700 1.700 0 0 0-1.500 1z"/>',
    heart: '<path d="M12 20.500s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.700a4.300 4.300 0 0 1 7.500 2.800c0 5.400-7.500 10-7.500 10z"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.800 7L4 20l1.100-4.700A8 8 0 1 1 21 12z"/>',
    share: '<path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 15V3M8 7l4-4 4 4"/>',
    save: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.500L5 21V4a1 1 0 0 1 1-1z"/>',
    eye: '<path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    play: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
    check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
    download: '<path d="M12 4v11"/><path d="m7.500 11 4.500 4.500 4.500-4.500"/><path d="M5 19.500h14"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    note: '<path d="M9 18V5l11-2v13"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>',
    pause: '<rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/>',
    prev: '<path d="M18 6v12L9 12z" fill="currentColor"/><path d="M6 6v12"/>', next: '<path d="M6 6v12l9-6z" fill="currentColor"/><path d="M18 6v12"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    reply: '<path d="M9 14 4 9l5-5"/><path d="M4 9h9a7 7 0 0 1 7 7v3"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.500 6.500 4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    more: '<circle cx="5" cy="12" r="1.500" fill="currentColor"/><circle cx="12" cy="12" r="1.500" fill="currentColor"/><circle cx="19" cy="12" r="1.500" fill="currentColor"/>',
    stop: '<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    seal: '<path d="M12 2l2.400 2.100 3.200-.300.900 3.100 2.800 1.600-1.200 3 1.200 3-2.800 1.600-.900 3.100-3.200-.300L12 22l-2.400-2.100-3.200.300-.900-3.100-2.800-1.600 1.200-3-1.200-3 2.800-1.600.900-3.100 3.200.300z" fill="currentColor" stroke="none"/><path d="m8.500 12 2.500 2.500 4.500-5" stroke="#fff"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4M3 7v10a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1V10a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2zM17 14h.01"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    up: '<path d="M4 16l6-6 4 4 6-7M15 7h5v5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500v.010"/>',
    out: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l4-4-4-4M14 12H3"/>',
    img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    more: '<circle cx="5" cy="12" r="1.500" fill="currentColor"/><circle cx="12" cy="12" r="1.500" fill="currentColor"/><circle cx="19" cy="12" r="1.500" fill="currentColor"/>',
    send: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8.500 21h7"/>',
    cam: '<rect x="3" y="6" width="13" height="12" rx="2.500"/><path d="m16 10.500 5-3v9l-5-3z"/>',
    flip: '<path d="M4 9a8 8 0 0 1 14-3.500L20 7.500M20 3.500v4h-4M20 15a8 8 0 0 1-14 3.500L4 16.500M4 20.500v-4h4"/>',
    shield: '<path d="M12 3l8 3v6c0 4.500-3.400 8-8 9-4.600-1-8-4.500-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    repost: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
    alignl: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>', alignc: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>', alignr: '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',
    text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
    arrowup: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8.500 14.500c.900 1.200 2.100 1.800 3.500 1.800s2.600-.600 3.500-1.800"/><path d="M9 9.500v.010M15 9.500v.010" stroke-width="2.400"/>',
    gif: '<rect x="2.500" y="5" width="19" height="14" rx="3"/><path d="M9.500 10H7.800c-.700 0-1.200.600-1.200 1.200v1.600c0 .700.500 1.200 1.200 1.200h1.700v-2H8.400M12.500 9.800v4.400M15.500 14.200V9.800h2.300M15.500 12h1.800"/>'
  };
  NK.icon = function (name, size) {
    const s = document.createElement('span'); s.className = 'ic'; size = size || 20;
    s.innerHTML = '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
    return s;
  };
  let logoN = 0;      // cada logótipo precisa do seu próprio gradiente: um gradiente definido num elemento escondido não é desenhado
  NK.logoMark = function () { const id = 'nkg' + (++logoN); return '<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8a1f"/><stop offset="1" stop-color="#ff3d6e"/></linearGradient></defs><path d="M6 40V18a10 10 0 0 1 18.200-5.700L33 25V8h9v22a10 10 0 0 1-18.200 5.700L15 23v17z" fill="url(#' + id + ')"/></svg>'; };
  Object.defineProperty(NK, 'logoSvg', { get: NK.logoMark });

  /** h('div', {class:'x', onclick:fn}, filhos…) — cria elementos de forma segura. */
  NK.h = function (tag, attrs) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k]; if (v == null || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (k === 'value') e.value = v; else if (k === 'checked' || k === 'disabled' || k === 'selected') e[k] = !!v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (let i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  };
  function add(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(x => add(e, x)); else e.appendChild(c.nodeType ? c : document.createTextNode(String(c))); }
  const h = NK.h;

  NK.fmt = {
    num: n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'),
    mzn: n => NK.fmt.num(n) + ' ' + NK.config.CURRENCY,
    mzn2: n => { n = Math.round((Number(n) || 0) * 100) / 100; return (n % 1 ? NK.fmt.num(Math.trunc(n)) + ',' + n.toFixed(2).split('.')[1] : NK.fmt.num(n)) + ' ' + NK.config.CURRENCY; },      // com centavos: saldo "a caminho" (0,10 MZN por visualização)
    compact: n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '').replace('.', ',') + 'M' : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1).replace('.0', '').replace('.', ',') + 'K' : String(n || 0),
    left: ms => { if (ms <= 0) return 'terminado'; const hh = ms / 36e5; if (hh < 1) return 'faltam ' + Math.max(1, Math.round(ms / 6e4)) + ' min'; if (hh < 48) return 'faltam ' + Math.round(hh) + (Math.round(hh) === 1 ? ' hora' : ' horas'); return 'faltam ' + Math.round(hh / 24) + ' dias'; },
    ago: t => { const m = (Date.now() - t) / 6e4; if (m < 1) return 'agora'; if (m < 60) return Math.round(m) + ' min'; if (m < 1440) return Math.round(m / 60) + ' h'; if (m < 43200) return Math.round(m / 1440) + ' d'; return new Date(t).toLocaleDateString('pt-PT'); },
    date: t => new Date(t).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' }),
    dt: t => new Date(t).toLocaleString('pt-PT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
  };

  function hue(seed) { let x = 7; seed = String(seed); for (let i = 0; i < seed.length; i++) x = (x * 31 + seed.charCodeAt(i)) >>> 0; return (x * 137) % 360; }
  NK.bg = seed => { const a = hue(seed), b = (a + 48) % 360; return 'background:linear-gradient(140deg,hsl(' + a + ' 62% 34%),hsl(' + b + ' 70% 20%))'; };
  NK.avatar = function (u, size, ring) {
    size = size || 40; u = u || {};
    const ini = (u.name || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
    const el = h('span', { class: 'av' + (ring ? ' ring' : ''), style: 'width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.38) + 'px;' + (u.id === 'me' ? 'background:var(--grad)' : NK.bg(u.id || u.name)) }, ini);
    if (u.avatar && /^https:\/\//.test(u.avatar)) { const img = h('img', { src: u.avatar, alt: '', loading: 'lazy', decoding: 'async' }); img.onerror = () => img.remove(); el.appendChild(img); }      // se a fotografia falhar, ficam as iniciais
    return el;
  };
  NK.name = u => h('span', { class: 'b' }, h('span', { translate: 'no' }, u.name), u.verified ? h('span', { class: 'seal', title: 'Selo verificado' }, NK.icon('seal', 16)) : null);
  NK.bar = pct => h('div', { class: 'bar', role: 'progressbar', 'aria-valuenow': Math.round(pct), 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: 'width:' + Math.max(0, Math.min(100, pct)) + '%' }));
  NK.btn = (label, cls, onclick, ic) => h('button', { class: 'btn ' + (cls || ''), type: 'button', onclick }, ic ? NK.icon(ic, 18) : null, label);
  NK.field = (label, input) => h('div', { class: 'field' }, h('label', null, label), input);
  NK.stat = (label, value, cls, sub) => h('div', { class: 'card stat ' + (cls || '') }, h('div', { class: 'sm mut' }, label), h('div', { class: 'v' }, value), sub ? h('div', { class: 'xs dim' }, sub) : null);
  NK.empty = (text, action) => h('div', { class: 'empty' }, h('p', null, text), action ? h('div', { style: 'margin-top:14px' }, action) : null);
  NK.typeLabel = t => ({ video: 'Vídeo', reel: 'Reel', story: 'Story', post: 'Publicação', live: 'Live' })[t] || t;

  /** Campo "nome de utilizador" (@), único como no Instagram: confere com o servidor enquanto a pessoa escreve e sugere alternativas. */
  NK.handleField = function (initial) {
    const inp = h('input', { class: 'in', autocomplete: 'username', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', maxlength: 24, placeholder: 'ex.: ana.macuacua', value: initial || '', 'aria-label': 'Nome de utilizador' });
    const st = h('div', { class: 'xs mut', role: 'status' }, 'É o teu @ na Nikayia. Só um por pessoa: letras minúsculas, números, ponto e sublinhado.'), sug = h('div', { class: 'chips' });
    let timer = null, seq = 0, state = initial ? 'ok' : 'empty';
    const set = (text, cls) => { st.textContent = text; st.className = 'xs ' + cls; };
    async function check() {
      const v = inp.value.trim().replace(/^@+/, '').toLowerCase(), my = ++seq; sug.textContent = '';
      if (!v) { state = 'empty'; return set('É o teu @ na Nikayia. Só um por pessoa: letras minúsculas, números, ponto e sublinhado.', 'mut'); }
      if (initial && v === initial) { state = 'ok'; return set('É o teu nome de utilizador actual.', 'mut'); }
      state = 'checking'; set('A verificar…', 'mut');
      try { const r = await NK.api.handleCheck(v); if (my !== seq) return;
        if (r.available) { state = 'ok'; set('@' + r.handle + ' está disponível.', 'ok'); }
        else { state = 'bad'; set(r.reason || 'Não disponível.', 'bad'); (r.suggestions || []).forEach(x => sug.appendChild(h('button', { type: 'button', class: 'chip', onclick: () => { inp.value = x; check(); } }, '@' + x))); } }
      catch (e) { if (my === seq) { state = 'unknown'; set('Não foi possível verificar agora. Confirmamos quando guardares.', 'mut'); } }
    }
    inp.addEventListener('input', () => { const c = inp.value.toLowerCase().replace(/\s+/g, '').replace(/^@+/, ''); if (c !== inp.value) inp.value = c; clearTimeout(timer); timer = setTimeout(check, 350); });
    return { el: h('div', { class: 'col', style: 'gap:6px' }, inp, st, sug), input: inp, value: () => inp.value.trim().replace(/^@+/, '').toLowerCase(), blocked: () => state === 'bad', suggest: v => { if (!inp.value && v) { inp.value = v; check(); } } };
  };
  NK.genders = [['female', 'Feminino'], ['male', 'Masculino'], ['other', 'Outro'], ['undisclosed', 'Prefiro não dizer']];
  /** Campos "data de nascimento" (dia, mês e ano) e "género", usados ao criar conta e em Editar perfil. */
  NK.birthField = function (initial, minAge) {
    const M = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'], yNow = new Date().getFullYear(), p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(initial || '');
    const sel = (label, first, opts) => h('select', { class: 'in', 'aria-label': label }, h('option', { value: '' }, first), opts.map(([v, t]) => h('option', { value: v }, t)));
    const d = sel('Dia de nascimento', 'Dia', Array.from({ length: 31 }, (_, i) => [String(i + 1).padStart(2, '0'), String(i + 1)])), m = sel('Mês de nascimento', 'Mês', M.map((t, i) => [String(i + 1).padStart(2, '0'), t])), y = sel('Ano de nascimento', 'Ano', Array.from({ length: 100 }, (_, i) => [String(yNow - (minAge || 0) - i), String(yNow - (minAge || 0) - i)]));
    if (p) { y.value = p[1]; m.value = p[2]; d.value = p[3]; }
    return { el: h('div', { style: 'display:grid;grid-template-columns:1fr 1.6fr 1.2fr;gap:8px' }, d, m, y), value: () => (d.value && m.value && y.value ? y.value + '-' + m.value + '-' + d.value : ''), lock: () => { [d, m, y].forEach(x => { x.disabled = true; }); } };
  };
  NK.genderField = function (initial) {
    let v = initial || ''; const el = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'Género' });
    const draw = () => { el.textContent = ''; NK.genders.forEach(([k, l]) => el.appendChild(h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === v), class: 'chip' + (k === v ? ' on' : ''), onclick: () => { v = k; draw(); } }, l))); }; draw();
    return { el, value: () => v };
  };
  /* Filtros de fotografia e vídeo. Guarda-se só o nome do filtro na publicação; o efeito é aplicado ao mostrar. */
  NK.FILTERS = [['', 'Normal', ''], ['vivo', 'Vivo', 'saturate(1.45) contrast(1.08)'], ['quente', 'Quente', 'sepia(.28) saturate(1.35) hue-rotate(-8deg) brightness(1.04)'], ['frio', 'Frio', 'saturate(1.1) hue-rotate(14deg) brightness(1.03) contrast(1.05)'], ['pb', 'P&B', 'grayscale(1) contrast(1.12)'], ['sepia', 'Sépia', 'sepia(.75) contrast(1.05)'], ['vintage', 'Vintage', 'sepia(.4) contrast(.92) brightness(1.08) saturate(.85)'], ['dramatico', 'Dramático', 'contrast(1.35) saturate(1.15) brightness(.94)'], ['claro', 'Claro', 'brightness(1.14) contrast(.96) saturate(1.08)']];
  NK.filterCss = k => { const x = NK.FILTERS.find(y => y[0] === (k || '')); return x ? x[2] : ''; };
  /* ── Só um som de cada vez (pedido do dono: no feed havia vídeos com áudio sobrepostos) ──
     Quando um vídeo ou áudio começa a tocar com som, todos os outros vídeos e áudios da página param, e também o som
     das fotografias e a música, excepto os que pertencem à mesma publicação (um vídeo calado com o som escolhido).
     As Lives (.lv) e o que tiver data-nk-keep não são tocados. */
  const keep = el => !!(el && el.closest && el.closest('.lv,[data-nk-keep]'));
  const postOf = el => { const c = el && el.closest && el.closest('[data-view],.media,.gal,.rvslide,.sv'); return c || el; };
  NK.soloMedia = function (el) {
    if (!el || keep(el)) return; const mine = postOf(el), pid = mine && mine.getAttribute && mine.getAttribute('data-view');
    document.querySelectorAll('video,audio').forEach(o => { if (o !== el && !o.paused && !keep(o) && postOf(o) !== mine) { try { o.pause(); } catch (e) { /* ignora */ } } });
    if (curSound && curSound.postEl !== mine && !(pid && curSound.postId === pid)) NK.stopSounds();
    if (NK.music && NK.music.pause && !(el.dataset && el.dataset.nkMusic)) NK.music.pause();
  };
  const audible = v => !v.muted && v.volume > 0;
  document.addEventListener('play', e => { const v = e.target; if (v instanceof HTMLMediaElement && audible(v)) NK.soloMedia(v); }, true);
  document.addEventListener('volumechange', e => { const v = e.target; if (v instanceof HTMLMediaElement && !v.paused && audible(v)) NK.soloMedia(v); }, true);
  /* Som que acompanha uma publicação. Só toca um de cada vez; pára ao mudar de página ou ao sair do ecrã. */
  let curSound = null;
  NK.stopSounds = () => { if (curSound) { try { curSound.pause(); } catch (e) { /* ignora */ } curSound = null; } };
  NK.sound = function (p) {
    if (!p || !p.soundUrl || !/^(\/sounds\/[a-z0-9-]+\.mp3$|\/v1\/music\/free\/[\w-]+$|https:\/\/)/.test(p.soundUrl)) return null;
    const a = new Audio(); a.preload = 'none'; a.loop = true; a.src = (p.soundUrl.startsWith('/v1/') ? NK.config.API_URL || '' : '') + p.soundUrl;
    const api = { audio: a, name: p.soundName || 'Som', postId: p.id || '', postEl: null, playing: () => !a.paused,
      play: async () => {      // ao tocar o som de uma publicação, param os vídeos com som de outras publicações
        if (curSound && curSound !== api) curSound.pause(); curSound = api; if (NK.music) NK.music.pause();
        document.querySelectorAll('video').forEach(v => { if (!v.paused && audible(v) && !keep(v) && postOf(v) !== api.postEl && !(api.postId && postOf(v).getAttribute && postOf(v).getAttribute('data-view') === api.postId)) v.pause(); });
        try { await a.play(); return true; } catch (e) { return false; } },      // o browser pode exigir um toque antes de tocar som
      pause: () => { a.pause(); }, destroy: () => { a.pause(); a.removeAttribute('src'); if (curSound === api) curSound = null; } };
    return api;
  };
  /** Etiqueta "♪ nome do som": tocar nela liga ou desliga o som. */
  /* Som global (pedido do dono): tirar o som num vídeo tira-o em todos; pôr em silêncio silencia todos, até a pessoa
     mudar outra vez. Fica guardado no aparelho. O browser só deixa tocar som depois de um toque na página: até lá os
     vídeos tocam calados e, ao primeiro toque, o som volta sozinho. */
  NK.soundOn = (() => { try { return localStorage.getItem('nk_sound') === '1'; } catch (e) { return false; } })();
  NK.setSound = on => { NK.soundOn = !!on; try { localStorage.setItem('nk_sound', on ? '1' : '0'); } catch (e) { /* ignora */ } document.dispatchEvent(new CustomEvent('nk:sound', { detail: NK.soundOn })); };
  NK.onSound = (el, fn) => { let seen = false; const f = e => { if (el.isConnected) seen = true; else if (seen) { document.removeEventListener('nk:sound', f); return; } else return; fn(e.detail); }; document.addEventListener('nk:sound', f); };      // deixa de ouvir quando o elemento sai do ecrã
  const firstTap = () => { document.removeEventListener('pointerdown', firstTap, true); if (NK.soundOn) setTimeout(() => NK.setSound(true), 0); };
  document.addEventListener('pointerdown', firstTap, true);
  NK.soundPill = function (snd, onPlay) {
    const b = h('button', { class: 'sndpill', type: 'button', 'aria-pressed': 'false', 'aria-label': 'Som: ' + snd.name + '. Ligar ou desligar o som.', onclick: async e => { e.stopPropagation();
      if (snd.playing()) { NK.setSound(false); return; }      // desligar aqui desliga o som em todo o lado
      NK.setSound(true); if (!await snd.play()) NK.toast('Não foi possível tocar o som.', 'bad'); else if (onPlay) onPlay(); } }, NK.icon('note', 14), h('span', { class: 'trunc' }, snd.name));
    snd.audio.addEventListener('play', () => { b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); }); snd.audio.addEventListener('pause', () => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); });
    return b;
  };
  NK.toast = function (msg, kind) {
    const t = h('div', { class: 'toast ' + (kind || ''), role: 'status' }, msg);
    document.getElementById('toasts').appendChild(t); setTimeout(() => t.remove(), 3800);
  };
  /* Como numa app nativa: o botão "voltar" do telemóvel (ou do browser) fecha primeiro a janela, a fotografia ou o
     Story que estiver aberto, em vez de sair da página. Cada camada aberta junta uma entrada ao histórico; se for
     fechada pelo X, essa entrada fica "gasta" e o próximo "voltar" salta-a, para nunca ser preciso carregar duas vezes. */
  const layers = [], staleIds = new Set(); let ignore = 0, seq = 0;
  NK.backLayer = function (onBack) {
    const id = (++seq) + ':' + Date.now(), L = { id, onBack, done: false }; let pushed = false;
    try { history.pushState({ nkLayer: id }, ''); pushed = true; } catch (e) { pushed = false; }
    layers.push(L);
    return { release() {
      if (L.done) return; L.done = true; const i = layers.indexOf(L); if (i >= 0) layers.splice(i, 1); if (!pushed) return;
      // fechada pelo X: se ainda estamos na entrada desta camada, recua-se uma (sem efeitos); se entretanto se mudou
      // de página, a entrada fica marcada e é saltada quando se voltar a ela
      setTimeout(() => { if (history.state && history.state.nkLayer === id) { ignore++; history.back(); } else { staleIds.add(id); if (staleIds.size > 200) staleIds.delete(staleIds.values().next().value); } }, 0);
    } };
  };
  window.addEventListener('popstate', e => {
    if (ignore > 0) { ignore--; return; }
    while (layers.length) { const L = layers.pop(); if (L.done) continue; L.done = true; try { L.onBack(); } catch (x) { /* ignora */ } return; }
    if (e.state && staleIds.has(e.state.nkLayer)) { staleIds.delete(e.state.nkLayer); ignore++; history.back(); }
  });
  /** Pequena vibração ao tocar (só em telemóveis que a suportam), como nas apps nativas. */
  NK.tick = ms => { try { if (navigator.vibrate && window.matchMedia('(pointer:coarse)').matches) navigator.vibrate(ms || 8); } catch (e) { /* sem vibração */ } };
  /* Janelas: no computador ao centro; no telemóvel sobem do fundo do ecrã (folha) e fecham ao arrastar para baixo,
     ao tocar fora ou com o botão "voltar". */
  /* Enquanto há uma janela ou folha aberta, a página por trás fica presa no mesmo sítio (pedido do dono, como no
     Instagram): ao abrir o teclado ou ao escrever, a publicação não sobe nem mexe; ao fechar, o feed está onde estava. */
  let lockN = 0, lockY = 0;
  NK.lockPage = function (on) {
    const b = document.body;
    if (on) { if (lockN++ > 0) return; lockY = window.scrollY; b.style.position = 'fixed'; b.style.top = -lockY + 'px'; b.style.left = '0'; b.style.right = '0'; b.style.width = '100%'; b.classList.add('locked'); return; }
    if (lockN === 0 || --lockN > 0) return;
    b.style.position = ''; b.style.top = ''; b.style.left = ''; b.style.right = ''; b.style.width = ''; b.classList.remove('locked');
    const html = document.documentElement, sb = html.style.scrollBehavior; html.style.scrollBehavior = 'auto'; window.scrollTo(0, lockY); html.style.scrollBehavior = sb;
  };
  /* Link de convite (afiliados): nikayia.com/?ref=<nome>. O código fica guardado 30 dias neste aparelho e segue no registo. */
  (function () { try { const m = /[?&]ref=([a-z0-9._@-]{3,41})/i.exec(location.search); if (m) { localStorage.setItem('nk_ref', JSON.stringify({ c: m[1].replace(/^@/, '').toLowerCase(), t: Date.now() })); history.replaceState(history.state, '', location.pathname + location.hash); } } catch (e) { /* nada */ } })();
  NK.refCode = () => { try { const o = JSON.parse(localStorage.getItem('nk_ref') || 'null'); return o && Date.now() - o.t < 30 * 864e5 ? o.c : ''; } catch (e) { return ''; } };
  NK.refClear = () => { try { localStorage.removeItem('nk_ref'); } catch (e) { /* nada */ } };
  NK.lockReset = () => { if (lockN > 0) { lockN = 1; NK.lockPage(false); } };      // segurança: ao mudar de página sem janelas abertas
  NK.modal = function (title, body, opts) {
    opts = opts || {}; let shut = false, locked = false;
    const unlock = () => { if (locked) { locked = false; NK.lockPage(false); } };
    const finish = () => { if (shut) return; shut = true; unlock(); layer.release(); document.removeEventListener('keydown', esc); ov.classList.add('out'); setTimeout(() => ov.remove(), 200); if (opts.onclose) opts.onclose(); };
    const close = () => finish();
    const esc = e => { if (e.key === 'Escape') close(); };
    const grab = h('div', { class: 'grab', 'aria-hidden': 'true' });
    const head = h('div', { class: 'row between mhead', style: 'margin-bottom:16px' }, h('h2', null, title), h('button', { class: 'btn ghost sm', 'aria-label': 'Fechar', onclick: close }, NK.icon('x', 18)));
    const box = h('div', { class: 'modal ' + (opts.wide ? 'wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, grab, head, body);
    const ov = h('div', { class: 'ov', onclick: e => { if (e.target === ov) close(); } }, box);
    // arrastar a pega (ou o título) para baixo fecha a folha
    let y0 = null, dy = 0;
    const down = e => { if (!window.matchMedia('(max-width:820px)').matches || e.target.closest('button,a,input,textarea,select')) return; y0 = e.clientY; dy = 0; box.style.transition = 'none'; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { /* nada */ } };
    const move = e => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); box.style.transform = 'translateY(' + dy + 'px)'; ov.style.backgroundColor = 'rgba(6,5,9,' + Math.max(.15, .72 - dy / 600) + ')'; };
    const up = () => { if (y0 == null) return; y0 = null; box.style.transition = ''; if (dy > 110) close(); else { box.style.transform = ''; ov.style.backgroundColor = ''; } };
    [grab, head].forEach(el => { el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); });
    const layer = NK.backLayer(() => { if (!shut) { shut = true; unlock(); document.removeEventListener('keydown', esc); ov.classList.add('out'); setTimeout(() => ov.remove(), 200); if (opts.onclose) opts.onclose(); } });
    document.getElementById('modal-root').appendChild(ov); document.addEventListener('keydown', esc);
    if (!document.querySelector('.lbx,.pmv,.sv,.rvw,.lv')) { locked = true; NK.lockPage(true); }      // por cima de ecrãs inteiros (Reels, Stories, Lives) a página já está parada
    return { close, el: ov };
  };
  NK.tabs = function (items, onpick, initial) {
    const el = h('div', { class: 'tabs', role: 'tablist' });
    items.forEach(([key, label]) => el.appendChild(h('button', { type: 'button', role: 'tab', class: key === initial ? 'on' : '', onclick: e => { el.querySelectorAll('button').forEach(b => b.classList.remove('on')); e.currentTarget.classList.add('on'); onpick(key); } }, label)));
    return el;
  };
  /** Gráfico de barras simples (uma série), com valores no topo. */
  NK.bars = function (data, unit) {
    const W = 640, H = 200, pad = 28, max = Math.max(1, ...data.map(d => d.v)), bw = (W - pad * 2) / data.length;
    const esc = v => String(v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'); unit = esc(unit); data = data.map(d => ({ v: +d.v || 0, l: esc(d.l) }));      // nada de texto vindo de fora entra como HTML
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="' + unit + ' por dia"><defs><linearGradient id="bg1" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff3d6e"/><stop offset="1" stop-color="#ff8a1f"/></linearGradient></defs>';
    data.forEach((d, i) => { const bh = (d.v / max) * (H - 62), x = pad + i * bw + bw * 0.18, y = H - 30 - bh;
      s += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (bw * 0.64).toFixed(1) + '" height="' + Math.max(2, bh).toFixed(1) + '" rx="5" fill="url(#bg1)"><title>' + d.l + ': ' + NK.fmt.num(d.v) + ' ' + unit + '</title></rect>';
      s += '<text x="' + (x + bw * 0.32).toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" fill="#f6f6f8" font-size="11" text-anchor="middle">' + NK.fmt.compact(d.v) + '</text>';
      s += '<text x="' + (x + bw * 0.32).toFixed(1) + '" y="' + (H - 10) + '" fill="#a0a0b2" font-size="11" text-anchor="middle">' + d.l + '</text>'; });
    const w = h('div'); w.innerHTML = s + '</svg>'; return w;
  };
})(window.NK);

/* Fundos das postagens de texto: o servidor guarda só o nome; o aspecto vive aqui. */
NK.BGS = [['sol', 'Sol', 'linear-gradient(135deg,#ffb03a,#ff5a45)'], ['fogo', 'Fogo', 'linear-gradient(135deg,#ff3d6e,#ff8a1f)'], ['roxo', 'Roxo', 'linear-gradient(135deg,#6a35ff,#c13dff)'], ['oceano', 'Oceano', 'linear-gradient(135deg,#1e6bff,#16c6c6)'], ['floresta', 'Floresta', 'linear-gradient(135deg,#0f9b62,#9be15d)'], ['noite', 'Noite', 'linear-gradient(160deg,#141e3c,#3a1c71)'], ['rosa', 'Rosa', 'linear-gradient(135deg,#ff9a9e,#fad0c4)'], ['ceu', 'Céu', 'linear-gradient(135deg,#89f7fe,#66a6ff)'], ['carvao', 'Carvão', '#17161c'], ['creme', 'Creme', '#f4ead7']];
NK.bgCss = k => { const b = NK.BGS.find(x => x[0] === k); return b ? b[2] : ''; };
NK.bgDark = k => !['rosa', 'ceu', 'creme'].includes(k);      // fundos claros levam texto escuro
/** Bloco de texto com fundo, como aparece no feed e na pré-visualização. */
NK.textCard = function (text, st) {
  st = st || {}; const el = NK.h('div', { class: 'tcard sz-' + (st.size || 'm'), style: 'background:' + NK.bgCss(st.bg) + ';color:' + (NK.bgDark(st.bg) ? '#fff' : '#1b1a20') + ';text-align:' + (st.align || 'center') });
  el.appendChild(NK.h('div', { class: 'tc-in' }, text || ' ')); return el;
};

/* Texto com ligações: endereços (https://…, www.…, nikayia.com/…) passam a ser clicáveis. Feito com nós de texto,
   nunca com HTML, por isso nada do que as pessoas escrevem consegue injectar código. */
NK.linkify = function (text) {
  const frag = document.createDocumentFragment(), s = String(text == null ? '' : text);
  // 1) endereços  2) #hashtags (abre a página com as publicações que a usam)  3) @menções (abre o perfil da pessoa)
  const re = /((?:https?:\/\/|www\.)[^\s<>"']+|\b[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.(?:com|mz|co\.mz|org|net|io|app|pt|br|info|me|tv|co|africa|online|site|store)(?:\/[^\s<>"']*)?)|(^|[^\p{L}\p{N}_&\/])#([\p{L}\p{N}_]{2,40})|(^|[^\w@.])@([a-z0-9._]{3,24})/giu;
  let last = 0, m;
  const text_ = (from, to) => { if (to > from) frag.appendChild(document.createTextNode(s.slice(from, to))); };
  while ((m = re.exec(s))) {
    if (m[5]) {      // menção
      const hd = m[5].replace(/\.+$/, ''), start = m.index + m[4].length; text_(last, start);
      const a = document.createElement('a'); a.href = '#perfil/' + encodeURIComponent('@' + hd.toLowerCase()); a.textContent = '@' + hd; a.className = 'lnk ment'; a.addEventListener('click', e => e.stopPropagation());
      frag.appendChild(a); last = start + 1 + hd.length; re.lastIndex = last; continue;
    }
    if (m[3]) {      // hashtag
      const start = m.index + m[2].length; text_(last, start);
      const a = document.createElement('a'); a.href = '#tag/' + encodeURIComponent(m[3].toLowerCase()); a.textContent = '#' + m[3]; a.className = 'lnk tagl'; a.addEventListener('click', e => e.stopPropagation());
      frag.appendChild(a); last = start + 1 + m[3].length; re.lastIndex = last; continue;
    }
    let raw = m[1]; const trail = /[.,;:!?)\]}'"»]+$/.exec(raw); if (trail) raw = raw.slice(0, -trail[0].length);      // pontuação no fim não faz parte da ligação
    if (!raw || /@/.test(s.slice(Math.max(0, m.index - 1), m.index))) continue;      // parte de um email: deixa como texto
    text_(last, m.index);
    let href = /^https?:\/\//i.test(raw) ? raw : 'https://' + raw, u = null; try { u = new URL(href); } catch (e) { u = null; }
    if (!u || !/^https?:$/.test(u.protocol)) { frag.appendChild(document.createTextNode(raw)); last = m.index + raw.length; re.lastIndex = last; continue; }
    const own = u.host === location.host || /(^|\.)nikayia\.com$/i.test(u.host);
    const a = document.createElement('a'); a.href = u.href; a.textContent = raw.length > 60 ? raw.slice(0, 57) + '…' : raw; a.className = 'lnk';
    if (!own) { a.target = '_blank'; a.rel = 'noopener noreferrer nofollow ugc'; }
    a.addEventListener('click', e => e.stopPropagation());
    frag.appendChild(a); last = m.index + raw.length; re.lastIndex = last;
  }
  text_(last, s.length);
  const box = document.createElement('span'); box.setAttribute('translate', 'no'); box.appendChild(frag); return box;      // texto escrito por pessoas: nunca é traduzido
};
/* Texto longo: mostra as primeiras linhas e "ver mais"; tocar mostra tudo ("ver menos" volta a encolher). */
NK.richText = function (text, o) {
  o = o || {}; const lines = o.lines || 5, h = NK.h;
  const body = h('span', { class: 'rtx', style: '-webkit-line-clamp:' + lines }); if (o.pre) [].concat(o.pre).forEach(n => { if (n) { body.appendChild(n); body.appendChild(document.createTextNode(' ')); } });      /* o.pre: nome de quem publicou e título, antes do texto (legenda como no Instagram) */ body.appendChild(NK.linkify(text));
  const more = h('button', { type: 'button', class: 'rtmore', style: 'display:none' }, 'ver mais'), box = h('div', { class: 'rt ' + (o.cls || '') }, body, more);
  let open = false; const set = v => { open = v; box.classList.toggle('open', v); more.textContent = v ? 'ver menos' : 'ver mais'; };
  more.addEventListener('click', e => { e.stopPropagation(); set(!open); });
  if (o.lines === 1) body.addEventListener('click', e => { if (!open && more.style.display !== 'none' && !e.target.closest('a,button')) set(true); });      // legenda de uma linha: tocar no texto também abre
  const s = String(text || ''), guess = s.length > lines * 70 || s.split('\n').length > lines;
  const check = () => { if (!box.isConnected) return; more.style.display = body.scrollHeight > body.clientHeight + 2 || body.scrollWidth > body.clientWidth + 2 || open ? '' : 'none'; };      /* scrollWidth: legendas de uma só linha (cortadas para o lado) */
  more.style.display = guess ? '' : 'none'; requestAnimationFrame(() => requestAnimationFrame(check)); setTimeout(check, 400);
  return box;
};

/* Menções ao escrever: ao escrever @ aparece a lista de pessoas (primeiro quem segues); tocar escolhe e completa
   o @nome_de_utilizador. Serve para caixas de texto e campos de uma linha. */
NK.mentions = function (inp) {
  if (!inp || inp._ment || NK.config.DEMO) return inp; inp._ment = true; const h = NK.h;
  let box = null, items = [], sel = 0, t = null, tok = null, seq = 0;
  const close = () => { if (box) { box.remove(); box = null; } items = []; tok = null; };
  const token = () => { const v = inp.value, c = inp.selectionStart == null ? v.length : inp.selectionStart, m = /(^|[^\w@.])@([a-z0-9._]{0,24})$/i.exec(v.slice(0, c)); return m ? { start: c - m[2].length - 1, end: c, q: m[2] } : null; };
  const place = () => { if (!box) return; const r = inp.getBoundingClientRect(), hh = box.offsetHeight, below = window.innerHeight - r.bottom; box.style.left = Math.max(8, Math.min(r.left, window.innerWidth - box.offsetWidth - 8)) + 'px'; box.style.top = (below > hh + 12 ? r.bottom + 6 : Math.max(8, r.top - hh - 6)) + 'px'; };
  const pick = u => { if (!tok) return; const v = inp.value, ins = '@' + u.handle + ' '; inp.value = v.slice(0, tok.start) + ins + v.slice(tok.end); const c = tok.start + ins.length; inp.setSelectionRange(c, c); close(); inp.focus(); inp.dispatchEvent(new Event('input', { bubbles: true })); };
  const draw = () => { if (!items.length) { close(); return; } if (!box) { box = h('div', { class: 'mentbox', role: 'listbox' }); document.body.appendChild(box); } box.textContent = '';
    items.forEach((u, i) => box.appendChild(h('button', { type: 'button', role: 'option', class: 'mentrow' + (i === sel ? ' on' : ''), 'aria-selected': String(i === sel), onmousedown: e => e.preventDefault(), onclick: () => pick(u) }, NK.avatar(u, 30), h('span', { class: 'grow', style: 'min-width:0;text-align:left' }, h('span', { class: 'b sm trunc', style: 'display:block' }, u.name), h('span', { class: 'xs mut trunc', style: 'display:block' }, '@' + u.handle + (u.following ? ' · segues' : '')))))); place(); };
  inp.addEventListener('input', () => { tok = token(); if (!tok) { close(); return; } clearTimeout(t); const my = ++seq; t = setTimeout(() => NK.api.searchUsers(tok ? tok.q : '').then(l => { if (my !== seq || !tok) return; items = (l || []).filter(u => u.handle); sel = 0; draw(); }).catch(() => {}), 160); });
  /* fase de captura: corre antes do Enter que envia a mensagem */
  window.addEventListener('keydown', e => { if (e.target !== inp || !box || !items.length) return; if (e.key === 'ArrowDown') { sel = (sel + 1) % items.length; draw(); e.preventDefault(); } else if (e.key === 'ArrowUp') { sel = (sel - 1 + items.length) % items.length; draw(); e.preventDefault(); } else if (e.key === 'Enter' || e.key === 'Tab') { pick(items[sel]); e.preventDefault(); e.stopPropagation(); } else if (e.key === 'Escape') { close(); e.stopPropagation(); } }, true);
  inp.addEventListener('blur', () => setTimeout(close, 150)); window.addEventListener('resize', place);
  return inp;
};
