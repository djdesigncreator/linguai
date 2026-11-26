(function (NK) {
  const h = NK.h;
  /* Campo "Email ou celular". Quando a pessoa escreve um número, aparece o indicativo do país (Moçambique por
     omissão; guarda a última escolha em nk_cc). value() devolve o email tal como foi escrito, ou o número com o
     indicativo (+258841234567). Quem escreve já com + ou 00 usa o indicativo que escreveu. */
  const COUNTRIES = [
    ['MZ', 'Moçambique', '258', '🇲🇿'], ['ZA', 'África do Sul', '27', '🇿🇦'], ['SZ', 'Essuatíni', '268', '🇸🇿'], ['ZW', 'Zimbabué', '263', '🇿🇼'],
    ['MW', 'Malawi', '265', '🇲🇼'], ['ZM', 'Zâmbia', '260', '🇿🇲'], ['TZ', 'Tanzânia', '255', '🇹🇿'], ['AO', 'Angola', '244', '🇦🇴'],
    ['PT', 'Portugal', '351', '🇵🇹'], ['BR', 'Brasil', '55', '🇧🇷'], ['CV', 'Cabo Verde', '238', '🇨🇻'], ['GW', 'Guiné-Bissau', '245', '🇬🇼'],
    ['ST', 'São Tomé e Príncipe', '239', '🇸🇹'], ['TL', 'Timor-Leste', '670', '🇹🇱'], ['BW', 'Botsuana', '267', '🇧🇼'], ['LS', 'Lesoto', '266', '🇱🇸'],
    ['NA', 'Namíbia', '264', '🇳🇦'], ['MG', 'Madagáscar', '261', '🇲🇬'], ['KE', 'Quénia', '254', '🇰🇪'], ['NG', 'Nigéria', '234', '🇳🇬'],
    ['GH', 'Gana', '233', '🇬🇭'], ['GB', 'Reino Unido', '44', '🇬🇧'], ['US', 'Estados Unidos / Canadá', '1', '🇺🇸'], ['FR', 'França', '33', '🇫🇷'],
    ['DE', 'Alemanha', '49', '🇩🇪'], ['ES', 'Espanha', '34', '🇪🇸'], ['IT', 'Itália', '39', '🇮🇹'], ['CH', 'Suíça', '41', '🇨🇭'],
    ['AE', 'Emirados Árabes Unidos', '971', '🇦🇪'], ['CN', 'China', '86', '🇨🇳'], ['IN', 'Índia', '91', '🇮🇳']
  ];
  NK.idField = function (prefill, opts) {
    opts = opts || {};
    let cc = 'MZ'; try { cc = localStorage.getItem('nk_cc') || 'MZ'; } catch (e) { cc = 'MZ'; }
    if (!COUNTRIES.some(c => c[0] === cc)) cc = 'MZ';
    const sel = h('select', { class: 'in ccsel', 'aria-label': 'Indicativo do país' }, COUNTRIES.map(c => h('option', { value: c[0] }, c[3] + ' +' + c[2] + '  ' + c[1])));
    sel.value = cc;
    // fechado mostra só a bandeira e o indicativo; a lista aberta mostra também o nome do país
    const labels = () => [...sel.options].forEach((o, i) => { const c = COUNTRIES[i]; o.textContent = c[3] + ' +' + c[2] + (o.value === sel.value ? '' : '  ' + c[1]); });
    labels();
    const input = h('input', { class: 'in grow', type: 'text', inputmode: 'email', autocomplete: 'username', autocapitalize: 'off', spellcheck: 'false', placeholder: opts.user ? 'Email, 84 123 4567 ou @nome' : 'nome@email.com ou 84 123 4567', value: prefill || '' });
    const hint = h('p', { class: 'xs dim idhint' });
    const dial = () => (COUNTRIES.find(c => c[0] === sel.value) || COUNTRIES[0])[2];
    const raw = () => input.value.trim();
    const isNum = () => { const v = raw(); return !!v && !v.includes('@') && /^[+\d][\d\s().-]*$/.test(v) && /\d/.test(v); };
    const typedCode = () => /^(\+|00)/.test(raw());
    function value() {
      const v = raw(); if (!isNum()) return v;
      let d = v.replace(/\D/g, '');
      if (typedCode()) return '+' + d.replace(/^00/, '');
      const k = dial(); d = d.replace(/^0+/, '');
      if (d.startsWith(k) && d.length - k.length >= 8) return '+' + d;      // escreveu o indicativo sem o +
      return '+' + k + d;
    }
    const pretty = n => { const m = /^\+258(\d{2})(\d{3})(\d{4})$/.exec(n); return m ? '+258 ' + m[1] + ' ' + m[2] + ' ' + m[3] : n; };
    function paint() {
      const num = isNum(), showSel = num && !typedCode();
      sel.style.display = showSel ? '' : 'none';
      input.setAttribute('inputmode', num ? 'tel' : 'email');
      if (!opts.hint) { hint.textContent = ''; return; }
      const v = raw(); hint.textContent = !v ? 'Escreve o teu email ou o teu número de celular.' : num ? 'Vamos enviar o código por SMS para ' + pretty(value()) + '.' : v.includes('@') ? 'Vamos enviar o código para este email.' : '';
    }
    input.addEventListener('input', paint);
    sel.addEventListener('change', () => { labels(); try { localStorage.setItem('nk_cc', sel.value); } catch (e) { /* nada */ } paint(); input.focus(); });
    paint();
    const el = h('div', { class: 'col', style: 'gap:6px' }, h('div', { class: 'idf' }, sel, input), opts.hint ? hint : null);
    return { el, input, value, isPhone: isNum, focus: () => input.focus() };
  };
  NK.pages.auth = function (start) {
    const app = document.getElementById('app'); app.className = 'auth'; app.textContent = '';
    const ref = NK.refCode(); let mode = start === 'signup' || start === 'login' ? start : ref ? 'signup' : 'login', inviter = null, step = 0;      // veio por um link de convite: abre logo o registo
    const box = h('div', { class: 'box' });
    if (ref) NK.api.refInfo(ref).then(u => { inviter = u; const slot = box.querySelector('.invby'); if (slot) fillInv(slot); }).catch(() => {});
    const fillInv = slot => { slot.textContent = ''; if (inviter) { slot.appendChild(NK.avatar(inviter, 34)); slot.appendChild(h('span', { class: 'sm' }, 'Convite de ', h('b', { translate: 'no' }, inviter.name), '. Cria a tua conta para te juntares.')); slot.style.display = ''; } };
    const logo = h('div', { class: 'logo', style: 'padding:0' }); logo.innerHTML = NK.logoSvg + '<span>nikayia</span>';
    const art = h('div', { class: 'auth-art' }, logo,
      h('div', null, h('h1', null, 'Rede Social ', h('span', { class: 'gtx' }, 'Moçambicana'), ' para o mundo.'),
        h('p', { class: 'mut', style: 'margin-top:16px;font-size:17px;max-width:440px' }, 'Transforma os teus likes e views em dinheiro. Não sejas só visto, ', h('span', { class: 'gtx b' }, 'ganha por isso.'))),
      h('div', { class: 'row wrap floaters' }, h('span', { class: 'pill' }, NK.icon('eye', 18), '1 view válida'), h('span', { class: 'pill' }, NK.icon('coin', 18), '= 0,05 MZN'), h('span', { class: 'pill' }, NK.icon('spark', 18), 'Assistente IA')));
    function draw() {
      box.textContent = '';
      if (mode === 'signup' && ref) { const sl = h('div', { class: 'invby', style: 'display:none' }); box.appendChild(sl); fillInv(sl); }      // "Convite de …"
      const name = h('input', { class: 'in', autocomplete: 'name', placeholder: 'O teu nome' }), hf = NK.handleField(''), bf = NK.birthField('', 13), gf = NK.genderField('');
      // sugere um nome de utilizador a partir do nome, sem acentos nem espaços; a pessoa pode trocar
      name.addEventListener('blur', () => hf.suggest(name.value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '.').replace(/[^a-z0-9._]/g, '').replace(/\.{2,}/g, '.').replace(/^[._]+|\.+$/g, '').slice(0, 24)));
      const idf = NK.idField('', { hint: mode === 'signup', user: mode !== 'signup' });      // email OU número de celular, com o indicativo do país
      const pw = h('input', { class: 'in', type: 'password', autocomplete: mode === 'login' ? 'current-password' : 'new-password', placeholder: mode === 'login' ? 'A tua palavra-passe' : 'Mínimo 8 caracteres' });
      const err = h('div', { class: 'err', role: 'alert' });
      const acc = h('input', { type: 'checkbox', id: 'accp' }), accRow = h('label', { class: 'ckrow', for: 'accp' }, acc, h('span', null, 'Li e aceito a ', h('a', { href: 'privacidade.html', target: '_blank', rel: 'noopener' }, 'Política de Privacidade'), ' e a ', h('a', { href: 'cookies.html', target: '_blank', rel: 'noopener' }, 'Política de Cookies'), '.'));
      const go = NK.btn(mode === 'login' ? 'Entrar' : 'Criar conta', 'pri block');
      /* Criar conta por passos (sugestão de um utilizador, 25 Nov 2026): um ecrã curto de cada vez, com barra de progresso e Voltar.
         1) email ou celular  2) nome e nome de utilizador  3) data de nascimento e género  4) palavra-passe e privacidade.
         A conta só é criada no último passo. */
      const STEPS = 4, bar = h('div', { class: 'sgbar', 'aria-hidden': 'true' }), stepTx = h('div', { class: 'xs mut' }), back = NK.btn('Voltar', 'ghost', () => { if (step > 0) { step--; paintStep(); } });
      back.type = 'button';
      const HINTS = ['Começa pelo teu email ou número de celular.', 'Como te chamas? Escolhe também o teu nome de utilizador (o teu @).', 'Só para confirmar a idade. Não aparece no teu perfil.', 'Falta só a palavra-passe.'];
      const checkStep = k => {
        if (k === 0) { const w = idf.value(); if (!w) { idf.focus(); return 'Escreve o teu email ou o teu número de celular.'; } if (!idf.isPhone() && !w.includes('@')) { idf.focus(); return 'Escreve um email válido (com @) ou um número de celular.'; } }
        if (k === 1) { if (!name.value.trim()) { name.focus(); return 'Escreve o teu nome.'; } if (!hf.value()) { hf.input.focus(); return 'Escolhe o teu nome de utilizador.'; } if (hf.blocked()) { hf.input.focus(); return 'Esse nome de utilizador não está disponível. Escolhe outro.'; } }
        if (k === 2) { if (!bf.value()) return 'Indica a tua data de nascimento: dia, mês e ano.'; if (!gf.value()) return 'Indica o teu género (podes escolher "Prefiro não dizer").'; }
        if (k === 3) { if (pw.value.length < 8) { pw.focus(); return 'A palavra-passe precisa de pelo menos 8 caracteres.'; } if (!acc.checked) { acc.focus(); return 'Para criares a conta, tens de aceitar a Política de Privacidade.'; } }
        return '';
      };
      const form = h('form', { class: 'col', style: 'gap:14px', onsubmit: async e => {
        e.preventDefault(); err.textContent = '';
        if (mode === 'signup' && step < STEPS - 1) { const m = checkStep(step); if (m) { err.textContent = m; return; } step++; paintStep(); return; }
        if (mode === 'signup') for (let k = 0; k < STEPS; k++) { const m = checkStep(k); if (m) { if (k !== step) { step = k; paintStep(); } err.textContent = m; return; } }
        const who = idf.value(); if (!who) { err.textContent = mode === 'signup' ? 'Escreve o teu email ou o teu número de celular.' : 'Escreve o teu email, número de celular ou nome de utilizador.'; idf.focus(); return; }
        if (!idf.isPhone() && !who.includes('@')) { err.textContent = 'Escreve um email válido (com @) ou um número de celular.'; idf.focus(); return; }
        if (mode === 'signup' && !hf.value()) { err.textContent = 'Escolhe o teu nome de utilizador.'; hf.input.focus(); return; }
        if (mode === 'signup' && hf.blocked()) { err.textContent = 'Esse nome de utilizador não está disponível. Escolhe outro.'; hf.input.focus(); return; }
        if (mode === 'signup' && !bf.value()) { err.textContent = 'Indica a tua data de nascimento: dia, mês e ano.'; return; }
        if (mode === 'signup' && !gf.value()) { err.textContent = 'Indica o teu género (podes escolher "Prefiro não dizer").'; return; }
        if (mode === 'signup' && !acc.checked) { err.textContent = 'Para criares a conta, tens de aceitar a Política de Privacidade.'; acc.focus(); return; }
        go.disabled = true;
        try { const u = mode === 'login' ? await NK.api.login(idf.value(), pw.value) : await NK.api.signup({ name: name.value.trim(), handle: hf.value(), birthDate: bf.value(), gender: gf.value(), email: idf.value(), password: pw.value, acceptPrivacy: true, ref: NK.refCode() || undefined }); if (mode === 'signup') NK.refClear(); NK.enter(u, mode === 'signup'); }
        catch (x) { go.disabled = false; if (mode === 'signup') { const m = String(x.message || ''); const k = /utilizador/i.test(m) ? 1 : /email|celular|número|conta com/i.test(m) ? 0 : /nascimento|idade|anos/i.test(m) ? 2 : step; if (k !== step) { step = k; paintStep(); } } err.textContent = x.message; }
      } }, mode === 'signup' ? h('div', { class: 'col', style: 'gap:6px' }, bar, stepTx) : null);
      const fId = NK.field(mode === 'signup' ? 'Email ou celular' : 'Email, celular ou nome de utilizador', idf.el), fPw = NK.field('Palavra-passe', pw);
      const G = mode === 'signup' ? [[fId], [NK.field('Nome', name), NK.field('Nome de utilizador', hf.el)], [NK.field('Data de nascimento', bf.el), NK.field('Género', gf.el), h('p', { class: 'xs dim' }, 'A data de nascimento e o género não aparecem no teu perfil.')], [fPw, accRow]] : [[fId, fPw]];
      const groups = G.map(list => { const g = h('div', { class: 'col sgstep', style: 'gap:14px' }, list); form.appendChild(g); return g; });
      form.appendChild(err); form.appendChild(mode === 'signup' ? h('div', { class: 'row', style: 'gap:10px' }, back, h('div', { class: 'grow' }, go)) : go);
      function paintStep() {
        if (mode !== 'signup') return; err.textContent = '';
        groups.forEach((g, k) => { g.style.display = k === step ? '' : 'none'; if (k === step && g.animate) g.animate([{ opacity: 0, transform: 'translateX(14px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'ease-out' }); });
        bar.textContent = ''; for (let k = 0; k < STEPS; k++) bar.appendChild(h('i', { class: k <= step ? 'on' : '' }));
        stepTx.textContent = 'Passo ' + (step + 1) + ' de ' + STEPS + ' · ' + HINTS[step]; back.style.display = step ? '' : 'none'; go.lastChild.textContent = step === STEPS - 1 ? 'Criar conta' : 'Continuar';
        setTimeout(() => { const f1 = groups[step].querySelector('input:not([type=checkbox]),select'); if (f1 && window.innerWidth > 820) f1.focus(); }, 50);
      }
      go.type = 'submit'; paintStep();
      box.appendChild(h('h1', { style: 'margin-bottom:6px' }, mode === 'login' ? 'Bem-vindo de volta' : 'Cria a tua conta'));
      box.appendChild(h('p', { class: 'mut', style: 'margin-bottom:22px' }, mode === 'login' ? 'Entra para continuares a criar e a ganhar.' : 'Começa a publicar e a monetizar em minutos.'));
      box.appendChild(form);
      if (mode === 'login') box.appendChild(h('p', { class: 'sm', style: 'margin-top:12px;text-align:right' }, h('button', { class: 'mut', type: 'button', style: 'text-decoration:underline', onclick: () => forgot(idf.value()) }, 'Esqueci-me da palavra-passe')));
      box.appendChild(h('p', { class: 'mut sm', style: 'margin-top:18px;text-align:center' }, mode === 'login' ? 'Ainda não tens conta? ' : 'Já tens conta? ', h('button', { class: 'gtx b', type: 'button', onclick: () => { mode = mode === 'login' ? 'signup' : 'login'; step = 0; draw(); } }, mode === 'login' ? 'Criar conta' : 'Entrar')));
      if (NK.guest && !NK.config.DEMO) box.appendChild(h('p', { class: 'sm', style: 'margin-top:10px;text-align:center' }, h('button', { class: 'mut', type: 'button', style: 'text-decoration:underline', onclick: () => NK.guest() }, 'Ver a Nikayia sem conta')));
      const inst = NK.installCard && NK.installCard(); if (inst) { inst.style.marginTop = '22px'; box.appendChild(inst); }
      if (NK.consent) box.appendChild(NK.consent.links());
      if (NK.config.DEMO) box.appendChild(h('p', { class: 'xs dim', style: 'margin-top:18px;text-align:center' }, 'Ainda sem servidor ligado: qualquer email e palavra-passe servem. Não uses uma palavra-passe verdadeira.'));
    }
    /* Recuperar a palavra-passe: 1) email → enviamos um código; 2) código + palavra-passe nova. */
    function forgot(prefill) {
      box.textContent = '';
      const idf = NK.idField(prefill || ''), err = h('div', { class: 'err', role: 'alert' }), go = NK.btn('Enviar código', 'pri block'); go.type = 'submit';
      box.appendChild(h('h1', { style: 'margin-bottom:6px' }, 'Recuperar palavra-passe'));
      box.appendChild(h('p', { class: 'mut', style: 'margin-bottom:22px' }, 'Escreve o email ou o número de celular da tua conta. Enviamos-te um código de 6 dígitos (por email ou SMS) para escolheres uma palavra-passe nova.'));
      box.appendChild(h('form', { class: 'col', style: 'gap:14px', onsubmit: async e => { e.preventDefault(); err.textContent = ''; go.disabled = true; const who = idf.value(); try { await NK.api.forgot(who); newPass(who); } catch (x) { err.textContent = x.message; go.disabled = false; } } }, NK.field('Email ou celular', idf.el), err, go));
      box.appendChild(h('p', { class: 'mut sm', style: 'margin-top:18px;text-align:center' }, h('button', { class: 'gtx b', type: 'button', onclick: () => { mode = 'login'; draw(); } }, 'Voltar a entrar')));
      idf.focus();
    }
    function newPass(addr) {
      box.textContent = '';
      const code = h('input', { class: 'in code', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 6, placeholder: '000000', 'aria-label': 'Código' }), pw = h('input', { class: 'in', type: 'password', autocomplete: 'new-password', placeholder: 'Mínimo 8 caracteres' });
      const err = h('div', { class: 'err', role: 'alert' }), go = NK.btn('Mudar palavra-passe', 'pri block'); go.type = 'submit';
      code.addEventListener('input', () => { code.value = code.value.replace(/\D/g, '').slice(0, 6); });
      box.appendChild(h('h1', { style: 'margin-bottom:6px' }, 'Escolhe a palavra-passe nova'));
      box.appendChild(h('p', { class: 'mut', style: 'margin-bottom:22px' }, 'Se existir uma conta com ', h('b', null, addr), ', enviámos ' + (addr.includes('@') ? 'para lá um código de 6 dígitos, válido durante 15 minutos. Vê também a pasta de spam.' : 'por SMS um código de 6 dígitos, válido durante 15 minutos.')));
      box.appendChild(h('form', { class: 'col', style: 'gap:14px', onsubmit: async e => {
        e.preventDefault(); err.textContent = ''; if (code.value.length !== 6) { err.textContent = 'Escreve os 6 dígitos do código.'; return; } if (pw.value.length < 8) { err.textContent = 'A palavra-passe precisa de pelo menos 8 caracteres.'; return; }
        go.disabled = true;
        try { await NK.api.resetPassword(addr, code.value, pw.value); NK.toast('Palavra-passe alterada.', 'ok'); NK.enter(await NK.api.login(addr, pw.value)); }
        catch (x) { err.textContent = x.message; go.disabled = false; }
      } }, NK.field('Código', code), NK.field('Palavra-passe nova', pw), err, go));
      box.appendChild(h('p', { class: 'mut sm', style: 'margin-top:18px;text-align:center' }, h('button', { class: 'gtx b', type: 'button', onclick: () => forgot(addr) }, 'Pedir outro código'), ' · ', h('button', { class: 'b', type: 'button', style: 'text-decoration:underline', onclick: () => { mode = 'login'; draw(); } }, 'Voltar a entrar')));
      code.focus();
    }
    draw();
    app.appendChild(h('div', { class: 'auth-wrap' }, art, h('div', { class: 'auth-form' }, box)));
  };

  /* Confirmar o email: quem cria conta recebe um código de 6 dígitos e só entra depois de o escrever aqui. */
  NK.pages.verify = function (user, fresh) {
    const app = document.getElementById('app'); app.className = 'auth'; app.textContent = '';
    const logo = h('div', { class: 'logo', style: 'padding:0;margin-bottom:26px' }); logo.innerHTML = NK.logoSvg + '<span>nikayia</span>';
    const sms = !!user.viaSms, where = h('b', null, user.emailHint || (sms ? 'o teu número' : 'o teu email')), info = h('p', { class: 'mut', style: 'margin-bottom:22px' }, fresh ? (sms ? 'Enviámos um SMS com um código de 6 dígitos para ' : 'Enviámos um código de 6 dígitos para ') : (sms ? 'Escreve o código de 6 dígitos que enviámos por SMS para ' : 'Escreve o código de 6 dígitos que enviámos para '), where, '. É válido durante 15 minutos.');
    const code = h('input', { class: 'in code', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 6, placeholder: '000000', 'aria-label': 'Código de confirmação' });
    const err = h('div', { class: 'err', role: 'alert' }), go = NK.btn(sms ? 'Confirmar número' : 'Confirmar email', 'pri block'); go.type = 'submit';
    const again = h('button', { class: 'gtx b', type: 'button' }, 'Reenviar código'); let wait = 0, timer = null;
    const cool = s => { wait = s; clearInterval(timer); const show = () => { again.disabled = wait > 0; again.textContent = wait > 0 ? 'Reenviar código (' + wait + ' s)' : 'Reenviar código'; }; show(); timer = setInterval(() => { wait--; show(); if (wait <= 0) clearInterval(timer); }, 1000); };
    const resend = async quiet => { try { const r = await NK.api.resendCode(); if (r.verified) return NK.enter(await NK.api.me()); if (r.emailHint) where.textContent = r.emailHint; cool(60); if (!quiet) NK.toast(sms ? 'Enviámos um SMS com um código novo.' : 'Enviámos um código novo. Vê também a pasta de spam.', 'ok'); } catch (x) { if (!quiet) err.textContent = x.message; cool(60); } };
    again.onclick = () => { err.textContent = ''; resend(false); };
    code.addEventListener('input', () => { code.value = code.value.replace(/\D/g, '').slice(0, 6); err.textContent = ''; if (code.value.length === 6) form.requestSubmit ? form.requestSubmit() : go.click(); });
    const form = h('form', { class: 'col', style: 'gap:14px', onsubmit: async e => {
      e.preventDefault(); if (go.disabled) return; if (code.value.length !== 6) { err.textContent = 'Escreve os 6 dígitos do código.'; return; }
      go.disabled = true; err.textContent = '';
      try { const u = await NK.api.verifyEmail(code.value); clearInterval(timer); NK.toast((sms ? 'Número confirmado.' : 'Email confirmado.') + ' Bem-vindo à Nikayia!', 'ok'); NK.enter(u); }
      catch (x) { err.textContent = x.message; go.disabled = false; code.select(); }
    } }, NK.field('Código', code), err, go);
    const box = h('div', { class: 'box' }, logo, h('h1', { style: 'margin-bottom:6px' }, sms ? 'Confirma o teu número' : 'Confirma o teu email'), info, form,
      h('p', { class: 'mut sm', style: 'margin-top:18px;text-align:center' }, 'Não recebeste? ', again),
      h('p', { class: 'mut sm', style: 'margin-top:10px;text-align:center' }, sms ? 'Número errado? ' : 'Email errado? ', h('button', { class: 'b', type: 'button', style: 'text-decoration:underline', onclick: async () => { clearInterval(timer); await NK.api.logout(); NK.user = null; NK.pages.auth(); } }, 'Sair e criar outra conta')));
    app.appendChild(h('div', { class: 'auth-wrap' }, h('div', { class: 'auth-form', style: 'margin:0 auto' }, box)));
    code.focus(); if (fresh) cool(60); else resend(true);
  };
})(window.NK);
