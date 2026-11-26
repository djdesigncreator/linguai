/* Nikayia — sondagens (grupos, canais, conversas e postagens) e reacções às mensagens. Pedido do dono, 25 Nov 2026.
   NK.pollMaker(onDone)       janela para criar: pergunta, 2 a 10 opções, uma ou várias respostas
   NK.pollView(poll, vote)    cartão com as opções, barras e percentagens; tocar vota (tocar de novo tira o voto)
   NK.reactRow(onPick, mine)  fila de emojis para reagir
   NK.reactChips(reacts, onPick, add)  reacções já dadas a uma mensagem
   As contas (votos e percentagens) vêm sempre do servidor. */
(function (NK) {
  const h = NK.h, f = NK.fmt;
  NK.REACTS = ['❤️', '👍', '😂', '😮', '😢', '🙏', '🔥', '👏'];
  NK.pollMaker = function (onDone, o) {
    o = o || {}; const q = h('input', { class: 'in', maxlength: 200, placeholder: 'Faz a tua pergunta', 'aria-label': 'Pergunta' }), list = h('div', { class: 'col', style: 'gap:8px' }), err = h('div', { class: 'err', role: 'alert' });
    let multi = false; const ins = [];
    const addOpt = v => { if (ins.length >= 10) return; const i = h('input', { class: 'in', maxlength: 80, placeholder: 'Opção ' + (ins.length + 1), 'aria-label': 'Opção ' + (ins.length + 1), value: v || '' }); ins.push(i); list.appendChild(i); more.style.display = ins.length >= 10 ? 'none' : ''; i.addEventListener('input', () => { if (i === ins[ins.length - 1] && i.value.trim() && ins.length < 10) addOpt(); }); };
    const more = NK.btn('Adicionar opção', 'sm ghost', () => { addOpt(); ins[ins.length - 1].focus(); }, 'plus');
    const sw = h('button', { class: 'pollsw', type: 'button', role: 'switch', 'aria-checked': 'false', onclick: () => { multi = !multi; sw.setAttribute('aria-checked', String(multi)); } }, h('span', { class: 'grow', style: 'text-align:left' }, h('span', { class: 'b sm' }, 'Permitir várias respostas'), h('span', { class: 'xs mut', style: 'display:block' }, 'Cada pessoa pode escolher mais de uma opção.')), h('i'));
    const go = NK.btn(o.label || 'Criar sondagem', 'pri block', async () => {
      err.textContent = ''; const opts = [...new Set(ins.map(i => i.value.trim()).filter(Boolean))];
      if (!q.value.trim()) { err.textContent = 'Escreve a pergunta da sondagem.'; q.focus(); return; } if (opts.length < 2) { err.textContent = 'A sondagem precisa de pelo menos 2 opções diferentes.'; return; }
      go.disabled = true; try { await onDone({ question: q.value.trim(), options: opts, multi }); m.close(); } catch (x) { err.textContent = x.message; go.disabled = false; }
    });
    addOpt(); addOpt(); if (o.poll) { q.value = o.poll.question || ''; (o.poll.options || []).forEach((v, k) => { if (!ins[k]) addOpt(); ins[k].value = v; }); multi = !!o.poll.multi; sw.setAttribute('aria-checked', String(multi)); }
    const m = NK.modal('Criar sondagem', h('div', { class: 'col', style: 'gap:12px' }, NK.field('Pergunta', q), NK.field('Opções', h('div', { class: 'col', style: 'gap:8px' }, list, h('div', null, more))), sw, err, go)); m.el.style.zIndex = 92;
    setTimeout(() => q.focus(), 60); return m;
  };
  NK.pollView = function (poll, vote, o) {
    o = o || {}; const el = h('div', { class: 'poll' + (o.cls ? ' ' + o.cls : '') }); let busy = false;
    function paint() {
      el.textContent = ''; const mine = new Set(poll.mine || []), voted = mine.size > 0;
      el.appendChild(h('div', { class: 'pollq' }, h('span', { class: 'polli' }, NK.icon('chart', 16)), h('span', { translate: 'no' }, poll.question)));
      el.appendChild(h('div', { class: 'xs mut pollh' }, poll.multi ? 'Escolhe uma ou mais opções' : 'Escolhe uma opção'));
      poll.options.forEach((op, i) => {
        const on = mine.has(i), b = h('button', { class: 'pollo' + (on ? ' on' : ''), type: 'button', 'aria-pressed': String(on), disabled: !vote ? '' : null, onclick: async e => {
          e.stopPropagation(); if (busy || !vote) return; busy = true; NK.tick && NK.tick();
          const next = new Set(poll.multi ? mine : []); if (on) next.delete(i); else next.add(i);
          const before = poll; poll = optimistic(poll, [...next]); paint();
          try { const r = await vote([...next]); if (r && r.options) poll = r; } catch (x) { poll = before; NK.toast(x.message, 'bad'); }
          busy = false; paint();
        } }, h('i', { class: 'pollbar', style: 'width:' + op.pct + '%' }), h('span', { class: 'pollck' }, on ? NK.icon('check', 13) : null), h('span', { class: 'pollt', translate: 'no' }, op.text), h('span', { class: 'pollp' }, voted || !vote ? op.pct + '%' : ''));
        el.appendChild(b);
      });
      el.appendChild(h('div', { class: 'xs mut pollf' }, poll.total === 1 ? '1 voto' : f.num(poll.total) + ' votos', voted && vote ? ' · toca na tua opção para tirar o voto' : ''));
    }
    // mostra já o resultado enquanto o servidor confirma
    function optimistic(p, picks) {
      const was = new Set(p.mine || []), now = new Set(picks), total = p.total + (now.size && !was.size ? 1 : !now.size && was.size ? -1 : 0);
      const options = p.options.map((op, i) => { const v = op.votes + (now.has(i) && !was.has(i) ? 1 : !now.has(i) && was.has(i) ? -1 : 0); return { text: op.text, votes: v, pct: 0 }; });
      options.forEach(op => { op.pct = total ? Math.round(op.votes * 100 / total) : 0; }); return Object.assign({}, p, { mine: picks, total, options });
    }
    el.update = p => { if (!busy && p) { poll = p; paint(); } };
    paint(); return el;
  };
  NK.reactRow = function (onPick, mine) { return h('div', { class: 'reactrow', role: 'group', 'aria-label': 'Reagir' }, NK.REACTS.map(e => h('button', { type: 'button', class: mine === e ? 'on' : '', 'aria-label': 'Reagir com ' + e, 'aria-pressed': String(mine === e), onclick: ev => { ev.stopPropagation(); onPick(e); } }, e))); };
  NK.reactChips = function (r, onPick, add) {
    if ((!r || !r.list || !r.list.length) && !add) return null;
    const el = h('div', { class: 'rchips' }); ((r && r.list) || []).forEach(x => el.appendChild(h('button', { type: 'button', class: 'rchip' + (r.mine === x.e ? ' on' : ''), 'aria-label': x.e + ' ' + x.n, onclick: ev => { ev.stopPropagation(); onPick(x.e); } }, h('span', null, x.e), h('b', null, f.compact ? f.compact(x.n) : x.n))));
    if (add) el.appendChild(h('button', { type: 'button', class: 'rchip add', 'aria-label': 'Reagir', onclick: ev => { ev.stopPropagation(); const old = el.parentNode.querySelector('.reactrow'); if (old) { old.remove(); return; } el.after(NK.reactRow(e => onPick(e), r && r.mine)); } }, NK.icon('smile', 15), h('b', null, '+')));
    return el;
  };
})(window.NK);

/* ── Perguntas nos canais (pedido do dono, 26 Nov 2026, como o "Responder" dos canais do WhatsApp) ──
   NK.askMaker(onDone)                      janela para o administrador escrever a pergunta, as opções (opcionais) e marcar a certa (opcional)
   NK.askView(ask, { admin, answer, list })  o que aparece na mensagem: a pergunta, as opções e o botão "Responder" (ou "Ver respostas" para o administrador)
   A resposta de cada pessoa só é vista pelos administradores do canal. */
(function (NK) {
  const h = NK.h, f = NK.fmt, L = i => String.fromCharCode(65 + i);
  NK.askMaker = function (onDone) {
    const q = h('textarea', { class: 'in', maxlength: 300, rows: 2, placeholder: 'Ex.: The children ___ in the garden yesterday.', 'aria-label': 'Pergunta' }), list = h('div', { class: 'col', style: 'gap:8px' }), err = h('div', { class: 'err', role: 'alert' });
    const rows = []; let correct = -1;
    const paint = () => rows.forEach((r, i) => { r.ck.classList.toggle('on', i === correct); r.ck.setAttribute('aria-checked', String(i === correct)); });
    const addOpt = () => { if (rows.length >= 6) return; const i = rows.length, inp = h('input', { class: 'in grow', maxlength: 80, placeholder: 'Opção ' + L(i), 'aria-label': 'Opção ' + L(i) }), ck = h('button', { class: 'askck', type: 'button', role: 'radio', 'aria-checked': 'false', 'aria-label': 'Marcar a opção ' + L(i) + ' como certa', title: 'Resposta certa', onclick: () => { correct = correct === i ? -1 : i; paint(); } }, NK.icon('check', 16));
      rows.push({ inp, ck }); list.appendChild(h('div', { class: 'row', style: 'gap:8px' }, h('b', { class: 'askl' }, L(i)), inp, ck)); more.style.display = rows.length >= 6 ? 'none' : ''; };
    const more = NK.btn('Adicionar opção', 'sm ghost', () => { addOpt(); rows[rows.length - 1].inp.focus(); }, 'plus');
    const go = NK.btn('Publicar pergunta', 'pri block', async () => {
      err.textContent = ''; const filled = rows.map((r, i) => ({ v: r.inp.value.trim(), i })).filter(x => x.v), opts = filled.map(x => x.v);
      if (!q.value.trim()) { err.textContent = 'Escreve a pergunta.'; q.focus(); return; }
      if (opts.length === 1) { err.textContent = 'Põe pelo menos 2 opções, ou deixa todas vazias para as pessoas escreverem a resposta.'; return; }
      if (new Set(opts).size !== opts.length) { err.textContent = 'Há opções repetidas.'; return; }
      const c = filled.findIndex(x => x.i === correct);
      go.disabled = true; try { await onDone({ question: q.value.trim(), options: opts, correct: c >= 0 ? c : undefined }); m.close(); } catch (x) { err.textContent = x.message; go.disabled = false; }
    });
    addOpt(); addOpt(); addOpt(); addOpt();
    const m = NK.modal('Fazer uma pergunta', h('div', { class: 'col', style: 'gap:12px' }, h('p', { class: 'sm mut' }, 'Quem segue o canal toca em "Responder". As respostas só são vistas pelos administradores.'), NK.field('Pergunta', q),
      NK.field('Opções (opcional)', h('div', { class: 'col', style: 'gap:8px' }, list, h('div', null, more))), h('p', { class: 'xs mut' }, 'Sem opções, as pessoas escrevem a resposta. Toca no ✓ de uma opção para a marcares como certa: quem responde fica a saber se acertou.'), err, go)); m.el.style.zIndex = 92;
    setTimeout(() => q.focus(), 60); return m;
  };
  NK.askView = function (ask, o) {
    o = o || {}; const box = h('div', { class: 'ask' });
    function respond() {
      const err = h('div', { class: 'err', role: 'alert' }); let pick = -1; const opts = h('div', { class: 'col', style: 'gap:8px', role: 'radiogroup', 'aria-label': 'Opções' }), txt = h('textarea', { class: 'in', maxlength: 300, rows: 3, placeholder: 'Escreve a tua resposta', 'aria-label': 'A tua resposta' });
      const drawO = () => { opts.textContent = ''; ask.options.forEach((t, i) => opts.appendChild(h('button', { class: 'pollo' + (pick === i ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(pick === i), onclick: () => { pick = i; drawO(); } }, h('span', { class: 'pollck' }), h('span', { class: 'grow', translate: 'no' }, h('b', null, L(i) + ') '), t)))); };
      const go = NK.btn('Enviar resposta', 'pri block', async () => {
        err.textContent = ''; if (ask.options.length ? pick < 0 : !txt.value.trim()) { err.textContent = ask.options.length ? 'Escolhe uma das opções.' : 'Escreve a tua resposta.'; return; }
        go.disabled = true; try { ask = await o.answer(ask.options.length ? { option: pick } : { text: txt.value.trim() }); m.close(); draw(); if (ask.correct != null && ask.mine) NK.toast(ask.mine.option === ask.correct ? 'Acertaste!' : 'Não foi desta. A resposta certa é ' + L(ask.correct) + '.', ask.mine.option === ask.correct ? 'ok' : 'bad'); else NK.toast('Resposta enviada.', 'ok'); } catch (x) { err.textContent = x.message; go.disabled = false; }
      });
      if (ask.options.length) drawO();
      const m = NK.modal('Responder', h('div', { class: 'col', style: 'gap:12px' }, h('div', { class: 'b', translate: 'no', style: 'overflow-wrap:anywhere' }, ask.question), ask.options.length ? opts : txt, h('p', { class: 'xs mut' }, 'Só podes responder uma vez. A tua resposta só é vista pelos administradores do canal.'), err, go)); m.el.style.zIndex = 92;
    }
    async function answers() {
      const body = h('div', { class: 'col', style: 'gap:12px' }, h('p', { class: 'mut sm' }, 'A carregar…')), m = NK.modal('Respostas', body); m.el.style.zIndex = 92;
      let r; try { r = await o.list(); } catch (x) { body.textContent = ''; body.appendChild(h('p', { class: 'bad sm' }, x.message)); return; }
      body.textContent = ''; body.appendChild(h('div', { class: 'b', translate: 'no', style: 'overflow-wrap:anywhere' }, r.question)); body.appendChild(h('div', { class: 'sm mut' }, r.total === 1 ? '1 resposta' : f.num(r.total) + ' respostas'));
      if (r.options.length) body.appendChild(h('div', { class: 'poll' }, r.options.map((x, i) => h('div', { class: 'pollo' + (i === r.correct ? ' on' : '') }, h('span', { class: 'pollbar', style: 'width:' + x.pct + '%' }), h('span', { class: 'grow', translate: 'no' }, h('b', null, L(i) + ') '), x.text, i === r.correct ? ' ✓' : ''), h('b', null, x.pct + '%'), h('span', { class: 'xs mut' }, ' ' + f.num(x.n))))));
      body.appendChild(r.list.length ? h('div', { class: 'col', style: 'gap:10px' }, r.list.map(x => h('div', { class: 'row', style: 'gap:10px;align-items:flex-start' }, NK.avatar(x.user, 34), h('div', { class: 'grow', style: 'min-width:0' }, NK.name(x.user), h('div', { class: 'sm', translate: 'no', style: 'overflow-wrap:anywhere' }, x.option >= 0 ? L(x.option) + ') ' + (r.options[x.option] ? r.options[x.option].text : '') : x.text)), x.option >= 0 && r.correct >= 0 ? h('span', { class: 'tag ' + (x.option === r.correct ? 'ok' : 'bad') }, x.option === r.correct ? 'Certa' : 'Errada') : null))) : h('p', { class: 'mut sm' }, 'Ainda ninguém respondeu.'));
    }
    function draw() {
      box.textContent = ''; box.appendChild(h('div', { class: 'askq', translate: 'no' }, ask.question));
      if (ask.options.length) box.appendChild(h('div', { class: 'asko' }, ask.options.map((t, i) => { const mine = ask.mine && ask.mine.option === i, ok = ask.correct === i; return h('div', { class: 'askopt' + (mine ? ' mine' : '') + (ok ? ' ok' : '') + (mine && ask.correct != null && !ok ? ' no' : ''), translate: 'no' }, h('b', null, L(i) + ') '), t, ok ? h('span', { class: 'askmk' }, ' ✓') : mine && ask.correct != null ? h('span', { class: 'askmk' }, ' ✗') : null); })));
      if (ask.mine && !ask.options.length) box.appendChild(h('div', { class: 'askmine', translate: 'no' }, h('span', { class: 'xs mut', style: 'display:block' }, 'A tua resposta'), ask.mine.text));
      if (o.admin) box.appendChild(h('button', { class: 'askbtn', type: 'button', onclick: answers }, (ask.total === 1 ? '1 resposta' : f.num(ask.total) + ' respostas') + ' · Ver respostas'));
      else if (ask.mine) box.appendChild(h('div', { class: 'askdone' }, NK.icon('check', 15), ask.correct != null ? (ask.mine.option === ask.correct ? 'Acertaste' : 'Respondeste ' + L(ask.mine.option) + ' · a certa é ' + L(ask.correct)) : 'Resposta enviada'));
      else box.appendChild(h('button', { class: 'askbtn', type: 'button', onclick: respond }, 'Responder'));
    }
    draw(); return box;
  };
})(window.NK);
