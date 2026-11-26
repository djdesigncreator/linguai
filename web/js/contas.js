/* Nikayia — tipos de conta, como no Instagram (pedido do dono, 25 Nov 2026).
   Pessoal (sem capa, pode ser privada) · Criador (capa, categoria, contactos) · Empresa (capa, categoria, contactos, morada; sempre pública).
   NK.accountSetup(onDone)        janela "Tipo de conta" (Editar perfil)
   NK.contactRow(account, name)   botões Ligar / WhatsApp / Email / Site de uma conta profissional
   NK.accountTag(account)         etiqueta com a categoria
   NK.prosBox()                   bloco "Empresas e criadores" da página Encontrar perfis */
(function (NK) {
  const h = NK.h, f = NK.fmt, digits = s => String(s || '').replace(/\D/g, '');
  const TYPES = [['personal', 'Pessoal', 'user', 'Para partilhares com amigos e família. Pode ser privada. Sem capa, sem contactos e sem monetização.'], ['creator', 'Criador', 'star', 'Para artistas, humoristas, criadores de vídeo e figuras públicas. Com capa, categoria, contactos e monetização.'], ['business', 'Empresa', 'coin', 'Para lojas, restaurantes, serviços e marcas. Com capa, categoria, contactos, morada e monetização. É sempre pública.']];
  NK.accountTag = a => (a && a.type !== 'personal' && a.category ? h('span', { class: 'mtag acct' }, a.category) : null);
  NK.contactRow = function (a, name) {
    if (!a || a.type === 'personal') return null; const out = [];
    if (a.phone) out.push(h('a', { class: 'btn sm cbtn', href: 'tel:' + a.phone, 'aria-label': 'Ligar para ' + name }, NK.icon('phone', 16), 'Ligar'));
    if (a.whatsapp) { const d = digits(a.whatsapp); out.push(h('a', { class: 'btn sm cbtn wa', href: 'https://wa.me/' + (d.length === 9 && d[0] === '8' ? '258' + d : d), target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'WhatsApp de ' + name }, NK.icon('chat', 16), 'WhatsApp')); }
    if (a.email) out.push(h('a', { class: 'btn sm cbtn', href: 'mailto:' + a.email, 'aria-label': 'Enviar email a ' + name }, NK.icon('mail', 16), 'Email'));
    if (a.site && /^https?:\/\//.test(a.site)) out.push(h('a', { class: 'btn sm cbtn', href: a.site, target: '_blank', rel: 'noopener noreferrer nofollow ugc', 'aria-label': 'Site de ' + name }, NK.icon('link', 16), 'Site'));
    return out.length ? h('div', { class: 'row wrap contactrow' }, out) : null;
  };
  NK.accountSetup = async function (onDone) {
    let cur; try { cur = await NK.api.account(); } catch (x) { NK.toast(x.message, 'bad'); return; }
    let type = cur.type || 'personal'; const cats = cur.cats || { creator: [], business: [] }, err = h('div', { class: 'err', role: 'alert' });
    const pick = h('div', { class: 'col', style: 'gap:8px' }), cat = h('select', { class: 'in', 'aria-label': 'Categoria' }), inp = (v, ph, ty, mode) => h('input', { class: 'in', value: v || '', placeholder: ph, type: ty || 'text', inputmode: mode || null, maxlength: 120 });
    const ph = inp(cur.phone, '+258 84 123 4567', 'tel', 'tel'), wa = inp(cur.whatsapp, '84 123 4567', 'tel', 'tel'), em = inp(cur.email, 'contacto@exemplo.co.mz', 'email', 'email'), si = inp(cur.site, 'www.exemplo.co.mz', 'url', 'url'), ad = inp(cur.address, 'Av. 24 de Julho, 1234, Maputo');
    const pro = h('div', { class: 'col', style: 'gap:12px' }, NK.field('Categoria', cat), h('p', { class: 'xs mut', style: 'margin:-4px 0 0' }, 'Os contactos abaixo são opcionais e ficam visíveis para toda a gente no teu perfil.'), NK.field('Telefone', ph), NK.field('WhatsApp', wa), NK.field('Email de contacto', em), NK.field('Site', si), NK.field('Morada', ad));
    function paint() {
      pick.textContent = ''; TYPES.forEach(([id, label, ic, desc]) => pick.appendChild(h('button', { class: 'acctopt' + (type === id ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(type === id), onclick: () => { type = id; paint(); } }, h('span', { class: 'acctic' }, NK.icon(ic, 20)), h('span', { class: 'grow', style: 'text-align:left' }, h('b', null, label), h('span', { class: 'xs mut', style: 'display:block;margin-top:2px' }, desc)), h('i'))));
      pro.style.display = type === 'personal' ? 'none' : ''; cat.textContent = ''; cat.appendChild(h('option', { value: '' }, 'Escolhe…')); (cats[type] || []).forEach(c => cat.appendChild(h('option', { value: c }, c))); cat.value = (cats[type] || []).includes(cur.category) ? cur.category : '';
    }
    const go = NK.btn('Guardar', 'pri block', async () => {
      err.textContent = ''; if (type !== 'personal' && !cat.value) { err.textContent = 'Escolhe a categoria.'; cat.focus(); return; }
      go.disabled = true;
      try {
        if (type === 'business' && NK.user.private) { if (!confirm('As contas de empresa são sempre públicas. Tornar a tua conta pública? Os pedidos para seguir à espera são aceites.')) { go.disabled = false; return; } await NK.api.setSettings({ private: false }); NK.user.private = false; }
        const r = await NK.api.setAccount({ type, category: cat.value, phone: ph.value, whatsapp: wa.value, email: em.value, site: si.value, address: ad.value });
        NK.user.account = r; if (NK.apiCacheClear) NK.apiCacheClear(); NK.state.profile = null; m.close(); NK.toast(type === 'personal' ? 'A tua conta voltou a ser pessoal.' : type === 'business' ? 'Conta de empresa activada.' : 'Conta de criador activada.', 'ok'); if (onDone) onDone(r); else NK.render();
      } catch (x) { err.textContent = x.message; go.disabled = false; }
    });
    paint(); const m = NK.modal('Tipo de conta', h('div', { class: 'col', style: 'gap:14px' }, h('p', { class: 'sm mut' }, 'Mudar é grátis e podes voltar atrás quando quiseres.'), h('div', { role: 'radiogroup', 'aria-label': 'Tipo de conta' }, pick), pro, err, go)); m.el.style.zIndex = 92; return m;
  };
  /* Encontrar perfis: empresas e criadores com categoria e contactos. */
  NK.prosBox = function () {
    let type = '', cat = '', q = '', seq = 0, cats = null; const seg = h('div', { class: 'seg', role: 'tablist' }), chips = h('div', { class: 'chips' }), list = h('div', { class: 'col', style: 'gap:10px' });
    const card = u => h('div', { class: 'card procard' }, h('div', { class: 'row', style: 'gap:12px;align-items:flex-start' }, h('button', { type: 'button', onclick: () => NK.openProfile(u.id), 'aria-label': 'Ver perfil de ' + u.name }, NK.avatar(u, 52)),
      h('div', { class: 'grow', style: 'min-width:0' }, h('button', { type: 'button', class: 'trunc', style: 'display:block;max-width:100%;text-align:left', onclick: () => NK.openProfile(u.id) }, NK.name(u)), h('div', { class: 'xs mut trunc' }, [u.account.category, u.account.address || u.city, f.compact(u.followers || 0) + ' seguidores'].filter(Boolean).join(' · ')), u.bio ? h('p', { class: 'sm', style: 'margin-top:6px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden' }, u.bio) : null),
      u.following ? null : NK.followBtn ? NK.followBtn(u) : null), NK.contactRow(u.account, u.name));
    async function draw() {
      const my = ++seq; seg.textContent = ''; [['', 'Todos'], ['business', 'Empresas'], ['creator', 'Criadores']].forEach(([k, l]) => seg.appendChild(h('button', { type: 'button', role: 'tab', 'aria-pressed': String(type === k), onclick: () => { if (type !== k) { type = k; cat = ''; draw(); } } }, l)));
      chips.textContent = ''; if (type && cats) (cats[type] || []).forEach(c => chips.appendChild(h('button', { class: 'chip' + (cat === c ? ' on' : ''), type: 'button', onclick: () => { cat = cat === c ? '' : c; draw(); } }, c)));
      let r; try { if (!cats) cats = (await NK.api.account()).cats; r = await NK.api.pros(type, cat, q); } catch (x) { if (my === seq) { list.textContent = ''; list.appendChild(NK.empty(x.message)); } return; } if (my !== seq) return;
      if (type && !chips.childNodes.length) (cats[type] || []).forEach(c => chips.appendChild(h('button', { class: 'chip' + (cat === c ? ' on' : ''), type: 'button', onclick: () => { cat = cat === c ? '' : c; draw(); } }, c)));
      list.textContent = ''; if (!r.length) list.appendChild(h('div', { class: 'card', style: 'text-align:center' }, h('p', { class: 'mut sm' }, q || cat || type ? 'Nenhum perfil encontrado com esse filtro.' : 'Ainda não há empresas nem criadores com conta profissional.'), h('p', { class: 'sm', style: 'margin-top:8px' }, 'Tens um negócio ou crias conteúdos? ', h('button', { class: 'gtx b', type: 'button', onclick: () => NK.accountSetup() }, 'Muda para conta profissional')))); else r.forEach(u => list.appendChild(card(u)));
    }
    const el = h('section', { class: 'col', style: 'gap:12px' }, h('h2', null, 'Empresas e criadores'), seg, chips, list); el.search = v => { q = v || ''; draw(); }; draw(); return el;
  };
})(window.NK);
