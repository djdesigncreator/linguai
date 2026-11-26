/* Nikayia — pagamento por cartão (Visa / Mastercard) através da MozPayment.
   A app mostra o checkout dentro de uma janela e pergunta ao servidor, de 3 em 3 segundos, se o pagamento já foi
   confirmado. Quem confirma é sempre o servidor (pelo aviso da MozPayment), nunca a app. */
(function (NK) {
  const h = NK.h, f = NK.fmt;
  /** Escolha do método de pagamento. Cartão (MozPayment); M-Pesa e e-Mola "em breve"; e, para as taxas de
      monetização e de artista, Angola (Kikolo Online: Multicaixa Express ou referência, em Kwanzas). Com Angola,
      pede-se o email que a pessoa vai usar no checkout: é por ele que o servidor sabe quem pagou. */
  NK.payMethods = function (purpose) {
    let list = [{ id: 'mpesa', label: 'M-Pesa', enabled: true }, { id: 'emola', label: 'e-Mola', enabled: true }, { id: 'banco', label: 'Cartão', enabled: true }], sel = 'mpesa'; try { const last = localStorage.getItem('nk_paym'); if (last && list.some(m => m.id === last)) sel = last; } catch (e) { /* sem armazenamento */ }
    const chips = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'Método de pagamento' }), note = h('span', { class: 'xs mut' }, 'Paga por M-Pesa, e-Mola ou cartão Visa / Mastercard.');
    /* M-Pesa e e-Mola: pede-se o número da carteira (9 dígitos). M-Pesa começa por 84 ou 85; e-Mola por 86 ou 87. O último número usado fica lembrado neste aparelho. */
    const MOB = { mpesa: ['84', '85'], emola: ['86', '87'] }, isMob = () => sel === 'mpesa' || sel === 'emola'; let lastTel = ''; try { lastTel = localStorage.getItem('nk_paytel') || ''; } catch (e) { lastTel = ''; }
    const tel = h('input', { class: 'in', type: 'tel', inputmode: 'numeric', autocomplete: 'tel-national', maxlength: 13, value: lastTel, 'aria-label': 'Número para o pagamento' }), telLb = h('label', { class: 'xs b' }), telHint = h('p', { class: 'xs mut' });
    const mob = h('div', { class: 'col', style: 'gap:6px;display:none' }, telLb, h('div', { class: 'row', style: 'gap:8px' }, h('span', { class: 'paycc' }, '+258'), h('div', { class: 'grow' }, tel)), telHint);
    const telVal = () => { let d = tel.value.replace(/\D/g, ''); if (d.length > 9 && d.startsWith('258')) d = d.slice(3); return d; };
    const myEmail = NK.user && NK.user.email && !/@tel\.nikayia\.com$/i.test(NK.user.email) ? NK.user.email : '';
    const em = h('input', { class: 'in', type: 'email', inputmode: 'email', autocomplete: 'email', value: myEmail, placeholder: 'o.teu@email.com', 'aria-label': 'Email para o pagamento' });
    const kk = h('div', { class: 'col', style: 'gap:6px;display:none' }, h('label', { class: 'xs b' }, 'Email que vais escrever no pagamento'), em,
      h('p', { class: 'xs mut' }, 'Pagamento em Kwanzas por Multicaixa Express ou referência, pela Kikolo Online. No formulário, escreve ', h('b', null, 'exactamente este email'), ': é assim que sabemos que foste tu que pagaste.'));
    const draw = () => { chips.textContent = ''; list.forEach(m => chips.appendChild(h('button', { type: 'button', role: 'radio', 'aria-checked': String(m.id === sel), class: 'chip' + (m.id === sel ? ' on' : ''), disabled: !m.enabled, style: m.enabled ? '' : 'opacity:.55;cursor:not-allowed', title: m.enabled ? '' : 'Em breve', onclick: () => { sel = m.id; draw(); } }, (m.id === 'kikolo' ? '🇦🇴 ' : '') + m.label + (m.enabled ? '' : ' · em breve')))); kk.style.display = sel === 'kikolo' ? '' : 'none'; mob.style.display = isMob() ? '' : 'none'; if (isMob()) { const nm = sel === 'mpesa' ? 'M-Pesa' : 'e-Mola'; telLb.textContent = 'O teu número ' + nm; tel.placeholder = MOB[sel][0] + ' 123 4567'; telHint.textContent = 'Vais receber no telemóvel o pedido para confirmares com o teu PIN ' + nm + '. Os números ' + nm + ' começam por ' + MOB[sel].join(' ou ') + '.'; } };
    draw();
    NK.api.serverConfig().then(c => { if (!c || !Array.isArray(c.payMethods) || !c.payMethods.length) return; const ord = ['mpesa', 'emola', 'banco', 'kikolo']; list = c.payMethods.filter(m => m.id !== 'kikolo' || (m.enabled && purpose && (m.purposes || []).includes(purpose))).map(m => ({ id: m.id, label: m.label, enabled: m.id === 'banco' ? true : !!m.enabled })).sort((a, b) => ord.indexOf(a.id) - ord.indexOf(b.id)); if (!list.some(m => m.id === sel && m.enabled)) sel = (list.find(m => m.enabled) || list[0]).id; note.textContent = list.some(m => m.id === 'kikolo') ? 'M-Pesa, e-Mola, cartão Visa / Mastercard, ou Angola (Multicaixa Express).' : 'Paga por M-Pesa, e-Mola ou cartão Visa / Mastercard.'; draw(); }).catch(() => {});
    return { el: h('div', { class: 'col', style: 'gap:8px' }, chips, note, mob, kk), get: () => sel,
      payer: () => { try { localStorage.setItem('nk_paym', sel); } catch (e) { /* sem armazenamento */ }
        if (isMob()) { const d = telVal(), nm = sel === 'mpesa' ? 'M-Pesa' : 'e-Mola'; if (!/^8[2-7]\d{7}$/.test(d)) { tel.focus(); throw new Error('Escreve o teu número ' + nm + ' com 9 dígitos.'); } if (!MOB[sel].includes(d.slice(0, 2))) { tel.focus(); throw new Error('Os números ' + nm + ' começam por ' + MOB[sel].join(' ou ') + '.'); } try { localStorage.setItem('nk_paytel', d); } catch (e) { /* sem armazenamento */ } return { phone: d }; }
        if (sel !== 'kikolo') return undefined; const v = em.value.trim(); if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)) { em.focus(); throw new Error('Escreve o email que vais usar no pagamento.'); } return { email: v }; } };
  };
  /** Abre o checkout de um pagamento { id, amount, checkoutUrl }. Devolve true quando o servidor o dá como pago. */
  NK.checkout = function (p, o) {
    o = o || {};
    return new Promise(resolve => {
      if (!p || !p.checkoutUrl || !/^https:\/\//i.test(p.checkoutUrl)) { NK.toast('Não foi possível abrir o pagamento. Tenta de novo.', 'bad'); return resolve(false); }
      let done = false, busy = false, timer = null;
      const txt = h('span', null, 'À espera da confirmação do pagamento…'), st = h('div', { class: 'sm mut', role: 'status', style: 'display:flex;gap:8px;align-items:center' }, NK.icon('clock', 16), txt);
      const kk = p.method === 'kikolo', mm = p.method === 'mpesa' || p.method === 'emola', mmName = p.method === 'emola' ? 'e-Mola' : 'M-Pesa', frame = h('iframe', { src: p.checkoutUrl, title: kk ? 'Pagamento Kikolo Online' : mm ? 'Pagamento ' + mmName : 'Pagamento por cartão', allow: 'payment', referrerpolicy: 'no-referrer', style: 'width:100%;max-width:' + (kk ? '520px;height:620px' : '400px;height:450px') + ';border:0;border-radius:12px;background:#fff;display:block;margin:0 auto' });
      const out = h('a', { class: 'btn sm', href: p.checkoutUrl, target: '_blank', rel: 'noopener noreferrer' }, 'Abrir o pagamento noutro separador');
      const finish = ok => { if (done) return; done = true; clearInterval(timer); resolve(ok); };
      const m = NK.modal(o.title || 'Pagamento', h('div', { class: 'col' },
        h('div', { class: 'row between' }, h('span', { class: 'sm mut' }, o.what || 'Total a pagar'), h('b', null, f.mzn(p.amount) + (kk ? ' (em Kwanzas)' : ''))),
        kk && p.payer ? h('p', { class: 'sm', style: 'background:var(--s2);padding:10px 12px;border-radius:12px' }, 'No formulário, usa o email ', h('b', null, p.payer.email), '.') : null,
        mm ? h('p', { class: 'sm', style: 'background:var(--s2);padding:10px 12px;border-radius:12px' }, 'Confirma o pagamento no telemóvel', p.number ? [' do número ', h('b', null, p.number)] : null, ' com o teu PIN ' + mmName + '.') : null,
        frame, st, h('div', { class: 'row wrap' }, out),
        h('p', { class: 'xs dim' }, mm ? 'Pagamento por ' + mmName + ', processado pela MozPayment. Esta janela fecha sozinha quando o pagamento for confirmado; se a fechares antes, a confirmação chega por notificação. Se o formulário não aparecer aqui, usa o botão acima.' : kk ? 'Pagamento em Kwanzas por Multicaixa Express ou referência, processado pela Kikolo Online (Angola). Se pagares por referência, a confirmação pode demorar: podes fechar esta janela e recebes uma notificação quando chegar. Se o formulário não aparecer aqui, usa o botão acima.' : 'Pagamento por Visa ou Mastercard, processado pela MozPayment. A Nikayia não vê nem guarda os dados do teu cartão. Se o formulário não aparecer aqui, usa o botão acima: esta janela continua à espera da confirmação.')), { onclose: () => { if (!done) NK.toast('Fechaste o pagamento. Se já pagaste, a confirmação chega por notificação.'); finish(false); } });
      async function poll() {
        if (busy || done) return; busy = true;
        try { const s = await NK.api.payStatus(p.id); if (s.status === 'completed') { finish(true); m.close(); NK.toast(o.done || 'Pagamento confirmado.', 'ok'); } else if (s.status === 'failed') { txt.textContent = 'O pagamento não foi concluído. Fecha esta janela e tenta de novo.'; st.className = 'sm bad'; clearInterval(timer); } }
        catch (e) { /* sem rede por um momento: tenta no ciclo seguinte */ } finally { busy = false; }
      }
      timer = setInterval(poll, 3000);
    });
  };
  /** Recarregar o saldo de publicidade. Devolve true se a recarga ficou confirmada. */
  NK.topup = function (min, suggest) {
    return new Promise(resolve => {
      min = min || 200; let val = Math.max(min, suggest || 500), paying = false;
      const pm = NK.payMethods(), inp = h('input', { class: 'in', type: 'number', min: min, step: 50, value: val, inputmode: 'numeric', 'aria-label': 'Valor da recarga em MZN', oninput: e => { val = +e.target.value; draw(); } }), err = h('div', { class: 'err', role: 'alert' }), chips = h('div', { class: 'chips' });
      const draw = () => { chips.textContent = ''; [200, 500, 1000, 2000, 5000].filter(v => v >= min).forEach(v => chips.appendChild(h('button', { type: 'button', class: 'chip' + (v === val ? ' on' : ''), onclick: () => { val = v; inp.value = v; draw(); } }, f.mzn(v)))); };
      draw();
      const go = NK.btn('Pagar', 'pri block', async () => {
        err.textContent = ''; if (!(val >= min)) { err.textContent = 'A recarga mínima é de ' + f.mzn(min) + '.'; return; }
        go.disabled = true;
        try { const p = await NK.api.adsTopup(Math.floor(val), pm.get(), pm.payer()); paying = true; m.close(); resolve(await NK.checkout(p, { title: 'Recarregar saldo de publicidade', what: 'Recarga', done: 'Saldo de publicidade recarregado.' })); }
        catch (x) { err.textContent = x.message; go.disabled = false; }
      }, 'wallet');
      const m = NK.modal('Recarregar saldo de publicidade', h('div', { class: 'col' }, h('p', { class: 'sm mut' }, 'As tuas campanhas gastam deste saldo à medida que são mostradas, até ao orçamento diário de cada uma. O que não for gasto continua no saldo.'), NK.field('Valor', chips), NK.field('Outro valor (mínimo ' + f.mzn(min) + ')', inp), NK.field('Método de pagamento', pm.el), err, go), { onclose: () => { if (!paying) resolve(false); } });
    });
  };
})(window.NK);
