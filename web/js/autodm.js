/* Nikayia — resposta automática no Direct: "comenta QUERO e recebes no Direct". */
(function (NK) {
  const h = NK.h, f = NK.fmt;
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);

  /* Dica no cartão da publicação: toda a gente vê a palavra a comentar. */
  NK.autoHint = function (p, open) {
    if (!p || !p.autoWord) return null;
    return h('button', { type: 'button', class: 'adhint', onclick: e => { e.stopPropagation(); if (open) open(); } }, NK.icon('send', 15), h('span', null, 'Comenta ', h('b', { translate: 'no' }, p.autoWord), ' e recebe a resposta no Direct'));
  };

  /* Janela do dono: ligar, mudar ou desligar a resposta automática desta publicação. */
  NK.autoDmEdit = async function (p, onChange) {
    const box = h('div', { class: 'col', style: 'gap:14px' }, h('p', { class: 'mut sm' }, 'A carregar…')), m = NK.modal('Resposta automática no Direct', box); m.el.style.zIndex = 92;
    let st; try { st = await NK.api.autoDm(p.id); } catch (x) { box.textContent = ''; box.appendChild(h('p', { class: 'bad sm' }, x.message)); return; }
    box.textContent = '';
    const how = h('ul', { class: 'sm mut', style: 'margin:0;padding-left:20px;display:grid;gap:5px' },
      h('li', null, 'Quem comentar a palavra nesta publicação recebe a tua mensagem no Direct, na hora.'),
      h('li', null, 'Cada pessoa recebe uma só vez por publicação, mesmo que comente várias vezes.'),
      h('li', null, 'Só recebe quem comentou. A mensagem aparece marcada como "Resposta automática".'),
      h('li', null, 'Limite de ' + f.num(st.perDay || 500) + ' mensagens automáticas por dia.'));
    if (!st.allowed) {
      box.appendChild(h('div', { class: 'row', style: 'gap:12px;align-items:flex-start' }, h('span', { class: 'adic' }, NK.icon('send', 22)), h('div', null, h('div', { class: 'b' }, 'Vende sem responder um a um'), h('p', { class: 'sm mut', style: 'margin-top:4px' }, 'Dizes no vídeo "comenta QUERO" e quem comentar recebe logo os preços, a ligação ou o teu contacto no Direct.'))));
      box.appendChild(how);
      box.appendChild(h('p', { class: 'sm warn' }, st.message || 'Ainda não está disponível para a tua conta.'));
      if (st.why === 'badge') box.appendChild(NK.btn('Pedir selo de verificado', 'pri', () => { m.close(); NK.go('selo'); }, 'shield'));
      else if (st.why === 'personal') box.appendChild(NK.btn('Mudar o tipo de conta', 'pri', () => { m.close(); if (NK.accountSetup) NK.accountSetup(() => NK.autoDmEdit(p, onChange)); }));
      return;
    }
    const word = h('input', { class: 'in', maxlength: 20, placeholder: 'QUERO', value: st.word || '', autocapitalize: 'characters', style: 'text-transform:uppercase;font-weight:700;letter-spacing:.04em', oninput: () => { const v = norm(word.value); if (v !== word.value) word.value = v; prev(); } });
    const text = h('textarea', { class: 'in', maxlength: 600, placeholder: 'Olá! Aqui tens os preços e como encomendar…', style: 'min-height:120px' }, st.text || ''), cnt = h('span', { class: 'xs dim' });
    const reply = h('input', { type: 'checkbox', id: 'adreply' }); reply.checked = st.reply !== false;
    const say = h('p', { class: 'sm adprev' }), err = h('div', { class: 'err', role: 'alert' });
    const prev = () => { cnt.textContent = text.value.length + ' / 600'; say.textContent = ''; say.appendChild(document.createTextNode('Diz na publicação: "Comenta ')); say.appendChild(h('b', null, norm(word.value) || 'QUERO')); say.appendChild(document.createTextNode(' para receberes no Direct."')); };
    text.oninput = prev; prev();
    const save = NK.btn(st.on ? 'Guardar alterações' : 'Ligar resposta automática', 'pri block', async () => {
      err.textContent = ''; if (norm(word.value).length < 2) { err.textContent = 'Escreve a palavra (2 a 20 letras ou números, sem espaços).'; return; } if (text.value.trim().length < 5) { err.textContent = 'Escreve a mensagem que as pessoas vão receber.'; return; }
      save.disabled = true;
      try { const r = await NK.api.setAutoDm(p.id, { word: norm(word.value), text: text.value.trim(), reply: reply.checked }); p.autoWord = r.word; m.close(); NK.toast('Resposta automática ligada. Quem comentar ' + r.word + ' recebe a mensagem no Direct.', 'ok'); if (NK.apiCacheClear) NK.apiCacheClear(); if (onChange) onChange(); }
      catch (x) { err.textContent = x.message; save.disabled = false; }
    });
    const off = st.on ? NK.btn('Desligar', 'ghost block', async () => { try { await NK.api.setAutoDm(p.id, { on: false }); delete p.autoWord; m.close(); NK.toast('Resposta automática desligada.'); if (NK.apiCacheClear) NK.apiCacheClear(); if (onChange) onChange(); } catch (x) { err.textContent = x.message; } }) : null;
    box.appendChild(h('div', { class: 'row between' }, h('span', { class: 'tag' + (st.on ? ' ok' : '') }, st.on ? 'Ligada' : 'Desligada'), h('span', { class: 'sm mut' }, st.sent === 1 ? '1 pessoa já recebeu' : f.num(st.sent || 0) + ' pessoas já receberam')));
    box.appendChild(NK.field('Palavra que as pessoas comentam', word)); box.appendChild(say);
    box.appendChild(NK.field('Mensagem enviada no Direct', h('div', { class: 'col', style: 'gap:4px' }, text, cnt)));
    box.appendChild(h('label', { class: 'row sm', for: 'adreply', style: 'align-items:flex-start;gap:8px' }, reply, h('span', null, 'Responder ao comentário com "Enviei-te no Direct ✅", para os outros verem que funciona.')));
    box.appendChild(err); box.appendChild(save); if (off) box.appendChild(off);
    box.appendChild(h('details', { class: 'sm' }, h('summary', { class: 'b sm', style: 'cursor:pointer' }, 'Como funciona'), h('div', { style: 'margin-top:8px' }, how)));
  };

  /* Pedido de mensagem: quem comentou a palavra sem seguir a conta decide se quer receber a mensagem. */
  async function answer(q, accept, after) {
    try { const r = await NK.api.autoReqAnswer(q.contentId, accept); if (NK.apiCacheClear) NK.apiCacheClear(); if (accept) NK.toast('Mensagem recebida no teu Direct.', 'ok'); if (after) after(r); return r; }
    catch (x) { NK.toast(x.message, 'bad'); if (after) after(null); return null; }
  }
  NK.autoAsk = function (q) {
    if (!q || !q.from) return;
    const m = NK.modal('Pedido de mensagem', h('div', { class: 'col', style: 'gap:14px;align-items:center;text-align:center' },
      NK.avatar(q.from, 76), h('div', null, h('div', { class: 'b', style: 'font-size:17px' }, NK.name ? NK.name(q.from) : q.from.name, ' quer enviar-te uma mensagem'), h('p', { class: 'sm mut', style: 'margin-top:6px' }, 'É a resposta ao teu comentário. Como ainda não segues esta conta, só a recebes no Direct se aceitares.')),
      h('div', { class: 'col', style: 'gap:8px;width:100%' },
        NK.btn('Aceitar', 'pri block', async e => { const b = e && e.currentTarget; if (b) b.disabled = true; const r = await answer(q, true); m.close(); if (r && r.chatId) NK.go('chat/' + r.chatId); }),
        NK.btn('Recusar', 'block', async () => { await answer(q, false); m.close(); }),
        NK.btn('Agora não', 'ghost block', () => { m.close(); NK.toast('O pedido fica em Mensagens, para decidires depois.'); }))));
    m.el.style.zIndex = 96;
  };
  /* Em Mensagens: a lista de pedidos por decidir. */
  NK.autoReqList = async function (onChange) {
    let list; try { list = await NK.api.autoReqs(); } catch (x) { return null; } if (!list || !list.length) return null;
    const box = h('div', { class: 'card col', style: 'gap:10px;margin-bottom:14px' }, h('div', { class: 'row between' }, h('span', { class: 'b' }, 'Pedidos de mensagem'), h('span', { class: 'tag' }, String(list.length))), h('p', { class: 'xs mut' }, 'Contas que não segues e que querem responder ao teu comentário. Só recebes a mensagem se aceitares.'));
    list.forEach(q => { const row = h('div', { class: 'col', style: 'gap:8px' }, h('div', { class: 'row', style: 'gap:10px' }, NK.avatar(q.from, 44), h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'b sm trunc' }, NK.name ? NK.name(q.from) : q.from.name), h('div', { class: 'xs mut' }, 'quer enviar-te uma mensagem · ' + f.ago(q.at)))),
      h('div', { class: 'row', style: 'gap:8px' }, NK.btn('Aceitar', 'pri sm', () => answer(q, true, r => { if (r && r.chatId) NK.go('chat/' + r.chatId); else if (onChange) onChange(); })), NK.btn('Recusar', 'sm', () => answer(q, false, () => { row.remove(); if (onChange) onChange(); }))));
      box.appendChild(row); });
    return box;
  };

  /* No Direct: etiqueta por cima de uma mensagem automática, com a publicação de origem e a denúncia. */
  NK.autoTag = function (m) {
    if (!m || !m.auto) return null;
    const rep = m.mine ? null : h('button', { type: 'button', class: 'adlink', onclick: async e => { e.stopPropagation(); if (!confirm('Denunciar esta mensagem automática como burla ou spam?')) return; try { await NK.api.report(m.auto.contentId, 'scam'); NK.toast('Obrigado. A equipa da Nikayia vai analisar.', 'ok'); } catch (x) { NK.toast(x.message, 'bad'); } } }, 'Denunciar');
    return h('div', { class: 'adtag' }, NK.icon('send', 12), h('span', null, 'Resposta automática'), h('a', { class: 'adlink', href: '#p/' + m.auto.contentId }, 'Ver publicação'), rep);
  };
})(window.NK);
