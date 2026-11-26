/* Nikayia — emojis e GIFs animados.
   NK.emojiBtn(campo): botão 😊 que abre a escolha de emojis e os põe no sítio do cursor.
   NK.withEmoji(campo): o mesmo botão, por cima do canto do campo (para caixas de texto grandes).
   NK.gifBtn(escolhido): botão "GIF" que abre a procura de GIFs; só aparece quando o servidor tem os GIFs activos.
   NK.gifOf(texto) / NK.gifView(gif): mostra um GIF guardado num comentário ou numa mensagem. */
(function () {
  const h = NK.h;
  const small = () => window.matchMedia('(max-width: 760px)').matches;

  /* ---------------- Emojis ---------------- */
  const CATS = [
    ['Caras', '😀', '😀 😃 😄 😁 😆 😅 😂 🤣 🥲 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚 😋 😛 😝 😜 🤪 🤨 🧐 🤓 😎 🥸 🤩 🥳 😏 😒 😞 😔 😟 😕 🙁 ☹️ 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤬 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🤗 🤔 🫣 🤭 🫢 🤫 🤥 😶 😐 😑 😬 🫠 🙄 😯 😦 😧 😮 😲 🥱 😴 🤤 😪 😵 🤐 🥴 🤢 🤮 🤧 😷 🤒 🤕 🤑 🤠 😈 👿 🤡 💩 👻 💀 👽 🤖 🎃 😺 😸 😹 😻 😼 😽 🙀 😿 😾'],
    ['Gestos', '👍', '👍 👎 👌 🤌 🤏 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ 🫵 👋 🤚 🖐️ ✋ 🖖 🫱 🫲 👏 🙌 🫶 👐 🤲 🤝 🙏 ✍️ 💅 🤳 💪 🦾 🦵 🦶 👂 👃 🧠 👀 👁️ 👅 👄 💋 👶 🧒 👦 👧 🧑 👨 👩 🧓 👴 👵 👮 👷 💂 🕵️ 👩‍⚕️ 👨‍🎓 👩‍🏫 👨‍🍳 👩‍💻 👨‍💼 👩‍🎤 🧑‍🎨 🤴 👸 🤰 🙇 💁 🙅 🙆 🙋 🤦 🤷 💃 🕺 👯 🧘 🚶 🏃 👫 👪 💑'],
    ['Amor', '❤️', '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❤️‍🔥 ❤️‍🩹 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 💌 😍 🥰 😘 💋 💐 🌹 🥀 🌷 💍 💎 🔥 ✨ ⭐ 🌟 💫 🎉 🎊 🎁 🎈 🥂 🍾'],
    ['Animais', '🐶', '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐔 🐧 🐦 🐤 🦆 🦅 🦉 🐺 🐗 🐴 🦄 🐝 🐛 🦋 🐌 🐞 🐢 🐍 🦎 🐙 🦑 🦐 🦀 🐠 🐟 🐬 🐳 🐋 🦈 🐊 🐅 🐆 🦓 🦍 🐘 🦛 🦏 🐪 🦒 🦘 🐃 🐂 🐄 🐎 🐖 🐑 🐐 🦌 🐕 🐈 🐓 🦚 🦜 🌵 🌴 🌳 🌲 🌿 🍀 🍁 🍂 🌺 🌻 🌼 🌸 🌞 🌝 🌚 🌙 ⭐ ⚡ 🌈 ☀️ ⛅ 🌧️ ⛈️ ❄️ 🌊 💧'],
    ['Comida', '🍔', '🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🥑 🍆 🥔 🥕 🌽 🌶️ 🥒 🥬 🥦 🧄 🧅 🥜 🍞 🥖 🥐 🧀 🥚 🍳 🥞 🥓 🍗 🍖 🌭 🍔 🍟 🍕 🥪 🌮 🌯 🥗 🍝 🍜 🍲 🍛 🍣 🍱 🍤 🍚 🍙 🦐 🦞 🍦 🍧 🍨 🍩 🍪 🎂 🍰 🧁 🍫 🍬 🍭 🍮 🍯 🥛 ☕ 🍵 🧃 🥤 🧋 🍺 🍻 🍷 🥃 🍸 🍹 🍾 🧊'],
    ['Desporto', '⚽', '⚽ 🏀 🏈 ⚾ 🎾 🏐 🏉 🎱 🏓 🏸 🥊 🥋 ⛳ 🏹 🎣 🛹 ⛸️ 🏂 🏋️ 🤸 ⛹️ 🤾 🏊 🚴 🏆 🥇 🥈 🥉 🏅 🎖️ 🎗️ 🎫 🎟️ 🎪 🎭 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🎷 🎺 🎸 🪘 🎻 🎲 🎯 🎳 🎮 🕹️ 🧩'],
    ['Viagens', '🚗', '🚗 🚕 🚙 🚌 🚎 🏎️ 🚓 🚑 🚒 🚐 🛻 🚚 🚛 🚜 🏍️ 🛵 🚲 🛴 🚨 🚔 🚍 🚘 🚖 ✈️ 🛫 🛬 🚀 🛸 🚁 ⛵ 🚤 🛥️ 🚢 ⚓ ⛽ 🚧 🚦 🗺️ 🗿 🗽 🗼 🏰 🏯 🏟️ 🎡 🎢 🎠 ⛲ 🏖️ 🏝️ 🏜️ 🌋 ⛰️ 🏔️ 🏕️ 🏠 🏡 🏘️ 🏢 🏬 🏦 🏥 🏫 🏛️ ⛪ 🕌 🌅 🌄 🌠 🎆 🎇 🌃 🌆 🌉'],
    ['Objectos', '💡', '⌚ 📱 💻 ⌨️ 🖥️ 🖨️ 🖱️ 💽 💾 📷 📸 📹 🎥 📞 ☎️ 📺 📻 🎙️ ⏰ ⌛ ⏳ 📡 🔋 🔌 💡 🔦 🕯️ 💸 💵 💴 💶 💷 🪙 💰 💳 🧾 💎 ⚖️ 🧰 🔧 🔨 🛠️ ⚙️ 🧱 🔫 💣 🔪 🛡️ 🔮 💈 🧪 🩺 💊 💉 🧬 🦠 🧹 🧺 🧻 🚽 🛁 🔑 🗝️ 🚪 🛋️ 🛏️ 🧸 🎁 🎈 🛍️ 🛒 📦 ✉️ 📩 📝 📁 📅 📌 📎 ✂️ 🔒 🔓 📚 📖 🔖 ✏️ 🖊️ 🖌️ 🔍'],
    ['Símbolos', '✅', '✅ ☑️ ✔️ ❌ ❎ ➕ ➖ ➗ ✖️ 💯 🔟 🔢 #️⃣ *️⃣ ❗ ❕ ❓ ❔ ‼️ ⁉️ ⚠️ 🚸 🔱 ⚜️ 🔰 ♻️ 🆗 🆕 🆒 🆓 🆙 🆘 ⛔ 🚫 🔞 📵 🚭 ⭕ 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪ 🟤 🔺 🔻 🔸 🔹 🔶 🔷 ▶️ ⏸️ ⏹️ ⏺️ ⏭️ ⏮️ 🔁 🔂 🔀 ⬆️ ⬇️ ⬅️ ➡️ ↩️ ↪️ 🔃 🔄 🎵 🎶 💲 ©️ ®️ ™️ 💬 💭 🗯️ 💤 🕐 🕒 🕕 🕘 ♈ ♉ ♊ ♋ ♌ ♍ ♎ ♏ ♐ ♑ ♒ ♓'],
    ['Bandeiras', '🇲🇿', '🇲🇿 🇿🇦 🇦🇴 🇧🇷 🇵🇹 🇨🇻 🇬🇼 🇸🇹 🇹🇱 🇿🇼 🇲🇼 🇹🇿 🇿🇲 🇸🇿 🇰🇪 🇳🇬 🇬🇭 🇪🇬 🇲🇦 🇸🇳 🇨🇲 🇨🇮 🇺🇸 🇬🇧 🇫🇷 🇪🇸 🇩🇪 🇮🇹 🇳🇱 🇧🇪 🇨🇭 🇸🇪 🇳🇴 🇷🇺 🇨🇳 🇯🇵 🇰🇷 🇮🇳 🇦🇪 🇸🇦 🇹🇷 🇨🇦 🇲🇽 🇦🇷 🇨🇴 🇦🇺 🏳️ 🏴 🏁 🚩 🏳️‍🌈']
  ].map(([name, tab, list]) => ({ name, tab, list: list.split(' ').filter(Boolean) }));
  const recent = () => { try { return JSON.parse(localStorage.getItem('nk_emo') || '[]').slice(0, 32); } catch (e) { return []; } };
  const remember = e => { try { localStorage.setItem('nk_emo', JSON.stringify([e].concat(recent().filter(x => x !== e)).slice(0, 32))); } catch (x) { /* sem armazenamento */ } };

  /* Põe o texto onde está o cursor (ou no fim), respeitando o limite de caracteres do campo. */
  function insertAt(inp, txt) {
    const v = inp.value, max = inp.maxLength > 0 ? inp.maxLength : Infinity;
    if (v.length + txt.length > max) { NK.toast('Atingiste o limite de caracteres.'); return false; }
    const s = typeof inp.selectionStart === 'number' ? inp.selectionStart : v.length, e = typeof inp.selectionEnd === 'number' ? inp.selectionEnd : v.length;
    inp.value = v.slice(0, s) + txt + v.slice(e); const at = s + txt.length;
    try { inp.setSelectionRange(at, at); } catch (x) { /* campo sem cursor */ }
    inp.dispatchEvent(new Event('input', { bubbles: true })); return true;
  }

  let open = null;      // só há uma escolha de emojis aberta de cada vez
  function closePicker() { if (open) { const o = open; open = null; o.close(); } }
  function picker(inp, btn) {
    if (open && open.inp === inp) { closePicker(); return; } closePicker();
    const grid = h('div', { class: 'emogrid', role: 'listbox', 'aria-label': 'Emojis' }), tabs = h('div', { class: 'emotabs', role: 'tablist' });
    const pane = h('div', { class: 'emopop' + (small() ? ' sheet' : ''), role: 'dialog', 'aria-label': 'Escolher emoji' }, tabs, grid);
    // no telemóvel a escolha fica logo por cima da caixa onde se escreve, para se ver o que já se escreveu
    const anchor = btn.closest('form') || btn.closest('.emowrap') || btn;
    const show = (cat, tab) => {
      grid.textContent = ''; [...tabs.children].forEach(t => t.setAttribute('aria-selected', String(t === tab)));
      grid.appendChild(h('div', { class: 'emohd xs mut' }, cat.name));
      const list = cat.name === 'Recentes' ? recent() : cat.list;
      if (!list.length) grid.appendChild(h('p', { class: 'xs mut', style: 'padding:8px' }, 'Os emojis que usares aparecem aqui.'));
      list.forEach(e => grid.appendChild(h('button', { type: 'button', class: 'emo', role: 'option', 'aria-label': e, onclick: () => { if (insertAt(inp, e)) { remember(e); NK.tick && NK.tick(); } } }, e)));
      grid.scrollTop = 0;
    };
    const all = [{ name: 'Recentes', tab: '🕘', list: [] }].concat(CATS);
    all.forEach(c => { const t = h('button', { type: 'button', role: 'tab', class: 'emotab', 'aria-label': c.name, title: c.name, onclick: () => show(c, t) }, c.tab); tabs.appendChild(t); });
    document.body.appendChild(pane);
    const first = recent().length ? 0 : 1; show(all[first], tabs.children[first]);
    if (!small()) {      // no computador fica por cima (ou por baixo) do botão
      const r = btn.getBoundingClientRect(), W = pane.offsetWidth, H = pane.offsetHeight;
      const left = Math.max(8, Math.min(window.innerWidth - W - 8, r.right - W)), top = r.top - H - 8 >= 8 ? r.top - H - 8 : Math.min(window.innerHeight - H - 8, r.bottom + 8);
      pane.style.left = left + 'px'; pane.style.top = top + 'px';
    } else {
      inp.blur();      // o teclado fecha, como no WhatsApp, para os emojis ficarem à vista
      const place = () => { const r = anchor.getBoundingClientRect(), vh = window.visualViewport ? window.visualViewport.height : window.innerHeight, top = Math.min(r.top, vh); pane.style.bottom = Math.max(0, window.innerHeight - top + 6) + 'px'; pane.style.height = Math.max(180, Math.min(330, top - 70)) + 'px'; };
      place(); setTimeout(place, 250);      // depois de o teclado fechar a caixa desce
    }
    const outside = e => { if (!pane.contains(e.target) && !btn.contains(e.target)) closePicker(); };
    const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); closePicker(); } };
    setTimeout(() => document.addEventListener('pointerdown', outside, true), 0); document.addEventListener('keydown', esc, true);
    const layer = NK.backLayer ? NK.backLayer(() => { if (open && open.pane === pane) { open = null; finish(); } }) : null;
    const finish = () => { document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', esc, true); pane.remove(); btn.setAttribute('aria-expanded', 'false'); };
    btn.setAttribute('aria-expanded', 'true');
    open = { inp, pane, close: () => { finish(); if (layer) layer.release(); } };
  }
  NK.emojiBtn = function (inp, cls) {
    const b = h('button', { type: 'button', class: 'emobtn ' + (cls || ''), 'aria-label': 'Emojis', title: 'Emojis', 'aria-expanded': 'false' }, NK.icon('smile', 20));
    b.addEventListener('pointerdown', e => e.preventDefault());      // não tira o cursor do campo
    b.onclick = () => picker(inp, b); return b;
  };
  NK.withEmoji = function (inp) { const w = h('div', { class: 'emowrap' }, inp); w.appendChild(NK.emojiBtn(inp, 'corner')); return w; };
  window.addEventListener('hashchange', closePicker);

  /* ---------------- GIFs ---------------- */
  let on = null;
  NK.gifsOn = () => on || (on = NK.config.DEMO ? Promise.resolve(false) : NK.api.serverConfig().then(c => !!(c && c.gifs)).catch(() => { on = null; return false; }));
  const GIF_RE = /^\[gif\] (https:\/\/\S+) (\d{1,4})x(\d{1,4})$/;
  const okHost = u => { try { const x = new URL(u).hostname; return /(^|\.)giphy\.com$/.test(x) || /(^|\.)klipy\.(com|co)$/.test(x); } catch (e) { return false; } };
  NK.gifOf = t => { const m = GIF_RE.exec(String(t || '')); return m && okHost(m[1]) ? { url: m[1], w: +m[2], h: +m[3] } : null; };
  NK.isGifText = t => GIF_RE.test(String(t || ''));
  NK.gifView = g => h('button', { type: 'button', class: 'gifm', 'aria-label': 'Ver GIF em ecrã cheio', onclick: () => NK.lightbox([g.url], 0, { alt: 'GIF' }) },
    h('img', { src: g.url, alt: 'GIF', loading: 'lazy', decoding: 'async', width: g.w, height: g.h, style: 'aspect-ratio:' + g.w + '/' + g.h }), h('span', { class: 'giftag', 'aria-hidden': 'true' }, 'GIF'));

  /* Janela de procura de GIFs: começa nos GIFs do momento; escrever procura (com uma pequena espera). */
  NK.gifPicker = function (onPick) {
    const q = h('input', { class: 'in', type: 'search', placeholder: 'Procurar GIFs', 'aria-label': 'Procurar GIFs', enterkeyhint: 'search', autocomplete: 'off' });
    const grid = h('div', { class: 'gifgrid' }), status = h('p', { class: 'sm mut', style: 'text-align:center;padding:10px 0' }), more = h('div', { class: 'gifmore', 'aria-hidden': 'true' });
    const credit = h('p', { class: 'xs dim', style: 'text-align:center;margin-top:8px' });
    const chips = h('div', { class: 'gifchips' }); ['Olá', 'Obrigado', 'Parabéns', 'Kkkk', 'Amor', 'Uau', 'Dança', 'Bom dia', 'Triste', 'Festa'].forEach(t => chips.appendChild(h('button', { type: 'button', class: 'chip', onclick: () => { q.value = t; run(); } }, t)));
    const m = NK.modal('GIFs', h('div', { class: 'col', style: 'gap:10px' }, q, chips, grid, status, more, credit));
    m.el.classList.add('gifmodal');
    let term = '', page = 0, busy = false, done = false, seq = 0, timer = 0;
    async function load(reset) {
      if (busy && !reset) return; if (reset) { seq++; page = 0; done = false; grid.textContent = ''; }
      if (done) return; const my = seq; busy = true; status.textContent = 'A carregar…';
      try {
        const r = await NK.api.gifs(term, page); if (my !== seq) return;
        credit.textContent = r.provider === 'klipy' ? 'GIFs: KLIPY' : 'Powered by GIPHY';
        (r.items || []).forEach(g => grid.appendChild(h('button', { type: 'button', class: 'gifit', 'aria-label': g.title || 'GIF', onclick: () => { m.close(); onPick(g); } },
          h('img', { src: g.preview || g.url, alt: g.title || 'GIF', loading: 'lazy', decoding: 'async', style: 'aspect-ratio:' + g.w + '/' + g.h }))));
        page++; if (!r.items || r.items.length < 8 || page >= 8) done = true;
        status.textContent = grid.children.length ? '' : term ? 'Não encontrámos GIFs para "' + term + '".' : 'Sem GIFs de momento.';
      } catch (x) { if (my === seq) status.textContent = x.message; done = true; }
      finally { if (my === seq) busy = false; }
    }
    const run = () => { clearTimeout(timer); term = q.value.trim(); load(true); };
    q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 400); });
    q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting) && grid.children.length) load(false); }, { root: m.el.querySelector('.modal') || null, rootMargin: '200px' }); io.observe(more); }
    load(true); if (!small()) setTimeout(() => q.focus(), 50);
    return m;
  };
  NK.gifBtn = function (onPick, cls) {
    const b = h('button', { type: 'button', class: 'gifbtn ' + (cls || ''), 'aria-label': 'Enviar um GIF', title: 'GIF', style: 'display:none' }, NK.icon('gif', 22));
    b.onclick = () => NK.gifPicker(onPick);
    NK.gifsOn().then(ok => { if (ok) b.style.display = ''; });
    return b;
  };
})();
