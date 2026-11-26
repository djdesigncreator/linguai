(function (NK) {
  const h = NK.h, f = NK.fmt;
  /* ── Monetização sempre à vista (pedido do dono) ──
     NK.earnInfo(): o resumo dos ganhos e o estado da conta (guardado 30 s). NK.earnBanner(onde): o cartão que aparece
     no topo do feed e no próprio perfil. Quem ainda não monetiza vê o convite "1.000 MZN por cada 5.000 visualizações"
     com o passo seguinte (pedir, em análise, pagar a taxa); quem já monetiza vê o saldo, os ganhos do mês e o que está
     perto de render. O convite pode ser escondido 3 dias ("Agora não"); o resumo dos ganhos fica sempre. */
  NK.earnInfo = () => (NK.config.DEMO ? Promise.resolve(null) : NK.api.monetization().catch(() => null));
  const HIDE = 'nk_earn_hide', hidden = () => { try { return +localStorage.getItem(HIDE) > Date.now(); } catch (e) { return false; } };
  NK.earnState = m => { const a = m && m.approval; if (a && a.required && a.block && a.status !== 'pending') return 'block_' + a.block; return !a || !a.required || a.status === 'approved' ? 'on' : a.status || 'none'; };      // conta pessoal ou privada não monetiza (regra do dono, 25 Nov 2026)
  /* Cartão "muda o tipo de conta" / "torna a conta pública": aparece no lugar do pedido de monetização. */
  NK.earnBlockCard = function (ap) {
    const priv = ap.block === 'private', err = h('div', { class: 'err', role: 'alert' }), paused = ap.status === 'approved';
    const go = priv ? NK.btn('Tornar a conta pública', 'pri', async () => { if (!confirm('Tornar a tua conta pública? Toda a gente passa a ver as tuas publicações e os pedidos para seguir à espera são aceites.')) return; go.disabled = true; try { await NK.api.setSettings({ private: false }); NK.user.private = false; if (NK.apiCacheClear) NK.apiCacheClear(); NK.toast('A tua conta agora é pública.', 'ok'); NK.render(); } catch (x) { err.textContent = x.message; go.disabled = false; } })
      : NK.btn('Mudar para Criador ou Empresa', 'pri', () => NK.accountSetup(() => { if (NK.apiCacheClear) NK.apiCacheClear(); NK.render(); }), 'star');
    return h('section', { class: 'card col', style: 'margin-bottom:18px;border-color:var(--o);gap:12px' }, h('div', { class: 'row', style: 'align-items:flex-start;gap:12px' }, NK.icon(priv ? 'lock' : 'star', 22), h('div', null,
      h('h2', null, paused ? 'Os teus ganhos estão em pausa' : priv ? 'Contas privadas não monetizam' : 'A monetização é para contas de Criador ou Empresa'),
      h('p', { class: 'sm mut' }, priv ? 'Para ganhares com as visualizações, as tuas publicações têm de poder ser vistas por toda a gente. Torna a conta pública para continuar.' : 'As contas pessoais são para partilhar com amigos e família e não geram receita. Muda para conta de Criador ou de Empresa (é grátis e leva um minuto) para ' + (paused ? 'voltares a ganhar.' : 'pedires a monetização.')),
      paused ? h('p', { class: 'sm', style: 'margin-top:6px' }, 'O saldo que já ganhaste continua teu e podes levantá-lo.') : null)), go, err);
  };
  NK.earnBanner = function (where) {
    const box = h('div', { class: 'earnslot' });
    NK.earnInfo().then(m => {
      if (!m) return; const st = NK.earnState(m), rule = m.rule || { blockViews: 1000, blockPayout: 50, perView: 0.05, perViewPay: true }, ruleTx = rule.perViewPay ? 'Ganha com cada visualização' : f.mzn(rule.blockPayout) + ' por cada ' + f.num(rule.blockViews) + ' visualizações';
      if (st === 'on') {
        const near = (m.near || []).length;
        box.appendChild(h('a', { class: 'earnon', href: '#monetizacao', 'aria-label': 'Ver os meus ganhos' },
          h('span', { class: 'eico' }, NK.icon('coin', 22)),
          h('span', { class: 'grow', style: 'min-width:0' }, h('span', { class: 'xs' }, 'Saldo disponível'), h('b', { class: 'eamt' }, f.mzn2(m.available || 0))),
          h('span', { class: 'estat hot' }, h('span', { class: 'xs' }, 'Pendente'), h('b', null, f.mzn2(m.pending || 0))),
          h('span', { class: 'echev', 'aria-hidden': 'true' }, '›')));
        box.appendChild(h('div', { class: 'affstrip' }, h('span', { class: 'sm' }, 'Convida amigos e ganha ', h('b', null, '50%'), ' de cada activação.'), NK.affBtn('affcta')));
        return;
      }
      if (hidden() && where === 'feed') return;
      const step = { none: ['Activar monetização', 'Envia o BI e uma selfie pelo telemóvel. Depois de aprovado, cada vídeo, Reel e Story pode render.'], block_personal: ['Mudar para conta de Criador', 'A monetização é só para contas de Criador ou de Empresa. Muda o tipo de conta (é grátis) e começa a ganhar.'], block_private: ['Tornar a conta pública', 'Contas privadas não monetizam. Torna a tua conta pública para ganhares com as visualizações.'], pending: ['Ver o meu pedido', 'O teu pedido está em análise. Avisamos-te assim que for aprovado.'], awaiting_payment: ['Pagar a taxa e activar', 'Os teus documentos foram aprovados! Paga a taxa única de ' + f.mzn((m.approval && m.approval.fee) || 300) + ' e começa a ganhar.'], rejected: ['Ver o motivo', 'O teu pedido não foi aprovado. Vê o motivo e envia de novo.'] }[st] || ['Saber mais', ''];
      const close = where === 'feed' ? h('button', { type: 'button', class: 'ex', 'aria-label': 'Esconder durante 3 dias', onclick: e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem(HIDE, String(Date.now() + 3 * 864e5)); } catch (x) { /* nada */ } box.remove(); } }, NK.icon('x', 16)) : null;
      box.appendChild(h('a', { class: 'earnhero', href: '#monetizacao' }, close,
        h('div', { class: 'row', style: 'gap:12px;align-items:flex-start' }, h('span', { class: 'eico big' }, NK.icon('coin', 28)), h('div', { class: 'grow', style: 'min-width:0' },
          h('div', { class: 'xs etop' }, st === 'awaiting_payment' ? 'FALTA UM PASSO' : st === 'pending' ? 'EM ANÁLISE' : 'GANHA COM OS TEUS CONTEÚDOS'),
          h('div', { class: 'etitle' }, ruleTx),
          rule.perViewPay ? h('p', { class: 'sm b', style: 'margin-top:3px' }, 'Cada visualização válida vale ' + f.mzn2(rule.perView || rule.blockPayout / rule.blockViews) + ', desde a primeira.') : null,
          h('p', { class: 'sm', style: 'margin-top:4px' }, step[1]))),
        h('div', { class: 'row wrap', style: 'gap:8px;margin-top:12px' }, h('span', { class: 'ecta', style: 'margin-top:0' }, step[0], ' ›'), h('button', { type: 'button', class: 'ecta alt', style: 'margin-top:0', onclick: e => { e.preventDefault(); e.stopPropagation(); NK.go('afiliados'); } }, 'Seja afiliado'))));
    });
    return box;
  };
  /** Selo do saldo no topo (telemóvel) e cartão na barra lateral (computador). */
  NK.earnPill = function () {
    const pill = h('a', { class: 'coinpill', href: '#monetizacao', 'aria-label': 'Monetização' }, NK.icon('coin', 16), h('span', null, 'Ganhar'));
    NK.earnInfo().then(m => { if (!m) return; if (NK.earnState(m) === 'on') { pill.lastChild.textContent = f.compact(m.available || 0) + ' MZN'; pill.setAttribute('aria-label', 'Saldo disponível: ' + f.mzn(m.available || 0)); pill.classList.add('on'); } });
    return pill;
  };
  const ST = { pending: ['Pendente', 'warn'], available: ['Disponível', 'ok'], processing: ['Em processamento', 'warn'], held_cap: ['Retido', 'bad'], reversed: ['Anulado', 'bad'], paid: ['Pago', 'ok'] };
  const KIND = { views: 'Visualizações', members: 'Membros pagos', music: 'Fundo de música', live: 'Lives', withdraw: 'Levantamento' };

  function detail(c, rule) {
    const rows = [['Visualizações totais', f.num(c.totalViews)], ['Visualizações monetizáveis (válidas)', f.num(c.views)], ['Visualizações não elegíveis', f.num(c.ineligibleViews)], c.perViewPay ? ['Cálculo', f.num(c.views) + ' × ' + f.mzn2(c.perView) + ' = ' + f.mzn2(c.earned)] : ['Blocos de ' + f.num(rule.blockViews) + ' completos', c.blocks], c.perViewPay ? ['Estado', c.windowOpen ? 'Pendente até ao fim do período' : 'Disponível para levantar'] : ['Cálculo', c.blocks + ' × ' + f.mzn(rule.blockPayout) + ' = ' + f.mzn(c.earned)], c.windowOpen && c.onWay ? ['A caminho (bloco em curso)', f.num(c.intoBlock) + ' × ' + f.mzn2(rule.blockPayout / rule.blockViews) + ' = ' + f.mzn2(c.onWay)] : null, ['Publicado em', f.dt(c.publishedAt)], [c.windowOpen ? 'Período de monetização termina' : 'Período de monetização terminou', f.dt(c.windowEnd)]];
    NK.modal(c.title, h('div', { class: 'col' }, h('div', null, rows.filter(Boolean).map(([k, v]) => h('div', { class: 'kv' }, h('span', { class: 'mut' }, k), h('span', { class: 'b', style: 'text-align:right' }, v)))),
      c.windowOpen && !c.perViewPay ? h('div', { class: 'col', style: 'gap:6px' }, NK.bar(c.pct), h('div', { class: 'xs mut' }, 'Faltam ' + f.num(c.toNext) + ' visualizações válidas para o próximo bloco · ' + f.left(c.msLeft))) : null,
      h('p', { class: 'xs dim' }, 'Não são elegíveis: visualizações repetidas do mesmo utilizador, reproduções demasiado curtas, as tuas próprias visualizações, tráfego automático e visualizações fora do período de monetização.')));
  }
  function withdraw(s) {
    const ww = s.withdrawWindow;      // levantamentos só no fim do mês (decisão do dono, 26 Nov 2026)
    if (ww && !ww.open) { NK.modal('Levantar saldo', h('div', { class: 'col' }, h('div', { class: 'card stat hero' }, h('div', { class: 'sm mut' }, 'Saldo disponível'), h('div', { class: 'v' }, f.mzn2(s.available || 0))), h('p', null, 'Os levantamentos fazem-se no fim de cada mês: ', h('b', null, ww.label), '.'), h('p', { class: 'gtx b' }, ww.daysLeft === 1 ? 'Falta 1 dia.' : 'Faltam ' + ww.daysLeft + ' dias.'), h('p', { class: 'sm mut' }, 'Nessa altura podes levantar qualquer valor do teu saldo disponível, sem mínimo.'))); return; }
    const MIN = 1;      // sem valor mínimo de levantamento (decisão do dono, 26 Nov 2026); o servidor confirma (MIN_WITHDRAW_MZN)
    if ((s.available || 0) < MIN) { NK.modal('Levantar saldo', h('div', { class: 'col' }, h('div', { class: 'card stat hero' }, h('div', { class: 'sm mut' }, 'Saldo disponível'), h('div', { class: 'v' }, f.mzn2(s.available || 0))), h('p', null, 'Ainda não tens saldo disponível para levantar.'), (s.pending || 0) > 0 ? h('p', { class: 'sm mut' }, 'Tens ', h('b', null, f.mzn2(s.pending)), ' pendentes. O que ganhas com um conteúdo passa a disponível quando termina o período dele: 30 dias nos vídeos e Reels, 24 horas nos Stories.') : null)); return; }
    const amount = h('input', { class: 'in', type: 'number', min: MIN, step: 1, max: Math.floor(s.available), placeholder: 'Até ' + f.num(Math.floor(s.available)), inputmode: 'numeric' });
    const phone = h('input', { class: 'in', type: 'tel', placeholder: '84xxxxxxx', maxlength: 9, inputmode: 'numeric' });
    let method = 'M-Pesa'; const ms = h('div', { class: 'chips' });
    const drawM = () => { ms.textContent = ''; ['M-Pesa', 'e-Mola'].forEach(m => ms.appendChild(h('button', { type: 'button', class: 'chip' + (m === method ? ' on' : ''), onclick: () => { method = m; drawM(); } }, m))); }; drawM();
    const err = h('div', { class: 'err', role: 'alert' });
    const m = NK.modal('Levantar saldo', h('div', { class: 'col' }, h('div', { class: 'card stat hero' }, h('div', { class: 'sm mut' }, 'Saldo disponível'), h('div', { class: 'v' }, f.mzn2(s.available))), NK.field('Valor (MZN)', amount), NK.field('Método', ms), NK.field('Número de telemóvel', phone), err,
      NK.btn('Pedir levantamento', 'pri block', async e => { err.textContent = ''; try { await NK.api.withdraw(amount.value, method, phone.value.trim()); m.close(); NK.toast('Pedido de levantamento registado.', 'ok'); NK.render(); } catch (x) { err.textContent = x.message; } }),
      h('p', { class: 'xs dim' }, 'Os levantamentos são revistos antes do envio. O saldo pendente fica disponível quando termina o período de monetização do conteúdo.')));
  }

  /* Pedido de monetização: enquanto a conta não for aprovada, nenhum conteúdo gera receita. */
  function approvalCard(ap) {
    const box = h('section', { class: 'card col', style: 'margin-bottom:18px;border-color:var(--o)' });
    if (ap.badge) {      // tem o selo de verificado: a monetização está incluída, sem taxa e sem novos documentos
      const err = h('div', { class: 'err', role: 'alert' }), go = NK.btn('Activar a monetização', 'pri', async () => { err.textContent = ''; go.disabled = true; try { await NK.api.monetizationPay('banco'); NK.user.monetization = 'approved'; if (NK.apiCacheClear) NK.apiCacheClear(); NK.toast('Monetização activa. Os teus conteúdos originais já podem render.', 'ok'); NK.render(); } catch (x) { err.textContent = x.message; go.disabled = false; } }, 'seal');
      box.appendChild(h('div', { class: 'row' }, h('span', { class: 'seal' }, NK.icon('seal', 24)), h('div', null, h('h2', null, 'Incluída no teu selo de verificado'), h('p', { class: 'sm mut' }, 'A tua identidade já foi confirmada. Activa a monetização agora, sem taxa e sem enviares documentos outra vez.')))); box.appendChild(err); box.appendChild(go); return box;
    }
    if (ap.status === 'awaiting_payment') {      // documentos aprovados: falta pagar a taxa única para activar
      const err = h('div', { class: 'err', role: 'alert' }), pm = NK.payMethods('monetization');
      const go = NK.btn('Pagar ' + f.mzn(ap.fee), 'pri', async () => { err.textContent = ''; go.disabled = true; try { const p = await NK.api.monetizationPay(pm.get(), pm.payer()); if (await NK.checkout(p, { title: 'Activar a monetização', what: 'Taxa única de activação', done: 'Pagamento confirmado. A tua monetização está activa.' })) { NK.user.monetization = 'approved'; NK.render(); return; } } catch (x) { err.textContent = x.message; } go.disabled = false; }, 'wallet');
      box.appendChild(h('div', { class: 'row' }, NK.icon('shield', 22), h('div', null, h('h2', null, 'Documentos aprovados'), h('p', { class: 'sm mut' }, 'A equipa da Nikayia confirmou a tua identidade. Para activares a monetização falta pagar a taxa única de ', h('b', null, f.mzn(ap.fee)), '. Paga-se uma só vez.'))));
      if (ap.free) { const fg = NK.btn('Activar grátis', 'pri', async () => { fg.disabled = true; try { await NK.api.monetizationPay('banco'); NK.user.monetization = 'approved'; NK.apiCacheClear && NK.apiCacheClear(); NK.toast('Monetização activa, sem taxa. Parabéns!', 'ok'); NK.render(); } catch (x) { err.textContent = x.message; fg.disabled = false; } }); box.appendChild(h('p', { class: 'sm' }, '🎉 Chegaste à meta de indicações: ', h('b', null, 'não pagas a taxa.'))); box.appendChild(fg); box.appendChild(err); }
      else if (ap.payments === false) { box.appendChild(h('p', { class: 'sm warn' }, 'O pagamento ainda não está disponível. Avisamos-te assim que puderes pagar.')); box.appendChild(err); } else { box.appendChild(NK.field('Método de pagamento', pm.el)); box.appendChild(go); box.appendChild(err); box.appendChild(h('p', { class: 'xs mut' }, 'Ou convida ', h('a', { href: '#afiliados', class: 'gtx b' }, 'amigos com o teu link'), ': com as indicações suficientes, a monetização fica grátis.')); }
      box.appendChild(h('p', { class: 'xs dim' }, 'A monetização fica activa logo que o pagamento é confirmado.'));
      return box;
    }
    if (ap.status === 'pending') { box.appendChild(h('div', { class: 'row' }, NK.icon('clock', 22), h('div', null, h('h2', null, 'Pedido de monetização em análise'), h('p', { class: 'sm mut' }, 'Recebemos os teus documentos. Avisamos-te por notificação e por email assim que a equipa da Nikayia decidir.' + (ap.fee ? ' Só pagas a taxa de ' + f.mzn(ap.fee) + ' se os documentos forem aprovados.' : '') + '')))); return box; }
    box.appendChild(h('div', null, h('h2', null, ap.status === 'rejected' ? 'O teu pedido não foi aprovado' : 'Activa a monetização da tua conta'), h('p', { class: 'sm mut', style: 'margin-top:4px' }, ap.status === 'rejected' ? 'Motivo: ' + (ap.note || 'sem detalhe') + ' Podes corrigir e enviar um pedido novo.' : 'Por omissão, os conteúdos não geram receita. Para começares a ganhar, a equipa da Nikayia tem de confirmar a tua identidade.')));
    box.appendChild(h('ol', { class: 'sm', style: 'margin:0;padding-left:20px;display:grid;gap:6px' }, h('li', null, 'No telemóvel, fotografa o teu BI: frente e verso.'), h('li', null, 'Tira uma selfie na hora, com a câmara da frente.'), h('li', null, 'A equipa da Nikayia analisa o pedido e responde por notificação e email.'), ap.fee ? h('li', null, 'Se os documentos forem aprovados, pagas a taxa única de ', h('b', null, f.mzn(ap.fee)), ' e a monetização fica activa. Se não forem aprovados, não pagas nada.') : null));
    box.appendChild(ap.available === false ? h('p', { class: 'sm warn' }, 'O envio de documentos ainda não está disponível. Volta a tentar mais tarde.') : NK.btn(ap.status === 'rejected' ? 'Enviar pedido novo' : 'Pedir monetização', 'pri', () => kycWizard(ap), 'shield'));
    box.appendChild(h('p', { class: 'xs dim' }, 'As fotografias dos teus documentos ficam guardadas em privado e só são vistas pela equipa de administração da Nikayia.'));
    return box;
  }
  /* A verificação só se faz no telemóvel (decisão do dono). O iPad apresenta-se como Mac, por isso conta também o ecrã táctil. */
  NK.isPhone = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  function phoneOnly(artist) {
    const link = location.origin + '/#' + (artist ? 'musica' : 'monetizacao');
    NK.modal(artist ? 'Pedir conta de artista' : 'Pedir monetização', h('div', { class: 'col', style: 'gap:14px' },
      h('div', { class: 'row', style: 'align-items:flex-start' }, h('span', { class: 'mcov', style: 'width:52px;height:52px;background:var(--grad);color:#fff' }, NK.icon('cam', 24)), h('div', null, h('h2', null, 'A verificação faz-se no telemóvel'), h('p', { class: 'sm mut', style: 'margin-top:4px' }, 'Por segurança, as fotografias do BI e a selfie só podem ser tiradas com a câmara do telemóvel, na hora. No computador não é possível enviar o pedido.'))),
      h('ol', { class: 'sm', style: 'margin:0;padding-left:20px;display:grid;gap:6px' }, h('li', null, 'Abre ', h('b', null, location.host), ' no teu telemóvel (ou a app Nikayia instalada).'), h('li', null, 'Entra com a mesma conta.'), h('li', null, 'Vai a ', h('b', null, artist ? 'Música' : 'Monetização'), ' e toca em ', h('b', null, artist ? 'Pedir conta de artista' : 'Pedir monetização'), '.'), h('li', null, 'Fotografa o BI (frente e verso) e tira a selfie com a câmara da frente.')),
      h('div', { class: 'row wrap' }, NK.btn('Copiar o link', '', () => { (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => NK.toast('Link copiado. Envia-o para o teu telemóvel.', 'ok')).catch(() => NK.toast(link)); }, 'share')),
      h('p', { class: 'xs dim' }, 'Tudo o resto (acompanhar o pedido, pagar a taxa e lançar músicas) também funciona no computador.')));
  }
  /* Selfie tirada na hora com a câmara da frente: não se pode escolher uma fotografia da galeria. */
  function selfieCam(done) {
    const video = h('video', { autoplay: true, playsinline: true, muted: true, style: 'width:100%;max-height:60vh;border-radius:16px;background:#000;transform:scaleX(-1);object-fit:cover;aspect-ratio:3/4' }), err = h('div', { class: 'err', role: 'alert' });
    let stream = null; const stop = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; };
    const shot = NK.btn('Tirar selfie', 'pri block', () => {
      if (!video.videoWidth) return; const c = document.createElement('canvas'), w = Math.min(1080, video.videoWidth), hh = Math.round(w * video.videoHeight / video.videoWidth); c.width = w; c.height = hh;
      const x = c.getContext('2d'); x.translate(w, 0); x.scale(-1, 1); x.drawImage(video, 0, 0, w, hh);
      c.toBlob(b => { if (!b) { err.textContent = 'Não foi possível tirar a fotografia. Tenta de novo.'; return; } stop(); m.close(); done(new File([b], 'selfie.jpg', { type: 'image/jpeg' })); }, 'image/jpeg', 0.9);
    }, 'cam'); shot.disabled = true;
    const m = NK.modal('Selfie', h('div', { class: 'col' }, h('p', { class: 'sm mut' }, 'Olha para a câmara, com o rosto bem iluminado, sem óculos escuros nem chapéu.'), video, err, shot), { onclose: stop });
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { err.textContent = 'Este browser não consegue abrir a câmara. Actualiza o browser ou usa o Chrome ou o Safari.'; return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1080 }, height: { ideal: 1440 } }, audio: false })
      .then(st => { stream = st; video.srcObject = st; video.onloadedmetadata = () => { shot.disabled = false; }; })
      .catch(() => { err.textContent = 'A Nikayia precisa de acesso à câmara para a selfie. Autoriza a câmara nas definições do browser e tenta de novo.'; });
  }
  /** Pedido com BI (frente e verso) e selfie. kind = 'artist' para a conta de artista; sem kind é a monetização. */
  function kycWizard(ap, kind, onDone) {
    const artist = kind === 'artist', badge = kind === 'badge';      // 'badge' = selo de verificado (js/selo.js)
    if (!NK.isPhone()) return phoneOnly(artist);
    const biz = badge && !!ap.business, social = h('input', { class: 'in', type: 'url', inputmode: 'url', maxlength: 200, placeholder: 'facebook.com/aminhapagina' }), org = h('input', { class: 'in', maxlength: 160, placeholder: 'Ex.: Padaria Matola, Lda' });      // selo de uma conta de Empresa
    const got = {}, err = h('div', { class: 'err', role: 'alert' }), name = h('input', { class: 'in', maxlength: 100, autocomplete: 'name', placeholder: 'Como está escrito no BI', value: NK.user.name || '' });
    const slot = (key, title, hint) => {
      const selfie = key === 'selfie', gal = key === 'proof' || key === 'company', inp = selfie ? null : h('input', Object.assign({ type: 'file', accept: 'image/jpeg,image/png,image/webp', style: 'display:none' }, gal ? {} : { capture: 'environment' })),      /* capturas de ecrã e alvará: escolhem-se da galeria */ st = h('span', { class: 'xs mut' }, hint), bar = h('div', { class: 'upbar', style: 'display:none' }, h('i'));
      const prev = h('span', { style: 'width:64px;height:64px;border-radius:12px;background:var(--s3);flex:none;display:grid;place-items:center;overflow:hidden;color:var(--dim)' }, NK.icon(selfie ? 'user' : 'img', 24));
      const send = async fl => { err.textContent = ''; b.disabled = true; bar.style.display = ''; bar.firstChild.style.width = '0%'; st.textContent = 'A enviar…';
        try { got[key] = await NK.api.kycPhoto(key, fl, p => { bar.firstChild.style.width = Math.round(p * 100) + '%'; }); const img = h('img', { alt: '', style: 'width:100%;height:100%;object-fit:cover' }); img.src = URL.createObjectURL(fl); prev.textContent = ''; prev.appendChild(img); st.textContent = 'Fotografia recebida.'; st.className = 'xs ok'; b.textContent = selfie ? 'Repetir' : 'Trocar'; }
        catch (x) { st.textContent = x.message; st.className = 'xs bad'; }
        b.disabled = false; bar.style.display = 'none'; };
      const b = h('button', { class: 'btn sm', type: 'button', onclick: () => (selfie ? selfieCam(send) : inp.click()) }, selfie ? 'Abrir câmara' : gal ? 'Escolher' : 'Fotografar');
      if (inp) inp.onchange = () => { const fl = inp.files[0]; inp.value = ''; if (fl) send(fl); };
      return h('div', { class: 'col', style: 'gap:6px' }, h('div', { class: 'row' }, prev, h('div', { class: 'grow' }, h('div', { class: 'b sm' }, title), st), b, inp), bar);
    };
    const go = NK.btn('Enviar pedido', 'pri block', async () => {
      err.textContent = ''; if (name.value.trim().length < 5) { err.textContent = 'Escreve o teu nome completo, como está no BI.'; return; }
      if (!got.front || !got.back || !got.selfie) { err.textContent = 'Faltam fotografias: precisamos da frente e do verso do BI e da selfie.'; return; }
      if (biz && !got.proof) { err.textContent = 'Falta a captura de ecrã do painel interno da tua página noutra rede.'; return; }
      go.disabled = true;
      try { const r = await NK.api.kycSubmit(Object.assign({ fullName: name.value.trim(), front: got.front, back: got.back, selfie: got.selfie }, artist ? { kind: 'artist' } : badge ? { kind: 'badge' } : {}, biz ? { proof: got.proof, company: got.company || undefined, social: social.value.trim(), org: org.value.trim() } : {})); if (!badge) NK.user[artist ? 'artist' : 'monetization'] = r.status; m.close(); NK.toast('Pedido enviado. Avisamos-te quando for analisado.', 'ok'); if (onDone) onDone(r); else NK.render(); }
      catch (x) { err.textContent = x.message; go.disabled = false; }
    });
    const m = NK.modal(artist ? 'Pedir conta de artista' : badge ? 'Pedir selo de verificado' : 'Pedir monetização', h('div', { class: 'col', style: 'gap:16px' }, NK.field('Nome completo', name), slot('front', 'BI — frente', 'O lado com a tua fotografia.'), slot('back', 'BI — verso', 'O lado de trás do cartão.'), slot('selfie', 'Selfie', 'Tirada agora, com a câmara da frente.'),
      biz ? h('div', { class: 'col', style: 'gap:14px;padding:14px;border-radius:14px;background:var(--s2)' }, h('div', null, h('div', { class: 'b' }, 'A tua página'), h('p', { class: 'xs mut' }, 'Para o selo de uma página de empresa, mostra-nos que és tu que geres a mesma página noutra rede.')),
        slot('proof', 'Painel da página noutra rede', 'Obrigatório. Captura de ecrã do painel interno (Facebook, Instagram, TikTok…), onde se vê o nome da página e que és administrador.'), NK.field('Ligação da página noutra rede (opcional)', social),
        slot('company', 'Alvará ou documento da empresa', 'Opcional. Alvará, licença, NUIT ou certidão, se a empresa estiver registada.'), NK.field('Nome registado da empresa ou NUIT (opcional)', org)) : null,
      h('p', { class: 'xs mut' }, 'Usa boa luz e garante que o texto do BI se lê bem. ' + (badge ? 'O nome completo tem de ser o do BI. O selo custa ' + f.mzn(ap.fee) + ' por ' + (ap.days || 30) + ' dias e só se paga depois de os documentos serem aprovados.' : ap.fee ? 'Taxa única de activação: ' + f.mzn(ap.fee) + ', paga só depois de os documentos serem aprovados. Logo que o pagamento é confirmado, a conta fica activa sozinha.' : '')), err, go));
  }
  NK.kycWizard = kycWizard;

  NK.pages.monetizacao = async function (root) {
    const s = await NK.api.monetization(), ap = s.approval || { required: false, status: 'approved' };
    if (ap.required) NK.user.monetization = ap.status;
    root.appendChild(h('div', { class: 'page-h' }, h('div', null, h('h1', null, 'Monetização'), h('p', { class: 'mut sm' }, s.rule.perViewPay ? f.mzn2(s.rule.perView) + ' por cada visualização válida' : f.mzn(s.rule.blockPayout) + ' por cada ' + f.num(s.rule.blockViews) + ' visualizações válidas')), NK.btn('Levantar saldo', 'pri', () => withdraw(s), 'wallet')));
    if (ap.required && ap.block && ap.status !== 'pending') root.appendChild(NK.earnBlockCard(ap)); else
    if (ap.required && ap.status !== 'approved') root.appendChild(approvalCard(ap));
    root.appendChild(h('div', { class: 'grid g4', style: 'margin-bottom:14px' }, NK.stat('Saldo disponível', f.mzn2(s.available), 'hero'), NK.stat('Saldo pendente', f.mzn2(s.pending), '', 'Conteúdos ainda no período'), NK.stat('Receita total', f.mzn2(s.total)), NK.stat('Receita deste mês', f.mzn2(s.thisMonth))));
    /* "A caminho" (26 Nov 2026): cada visualização válida conta desde a primeira; passa a saldo quando o conteúdo fecha um bloco dentro do prazo. */
    const perV = s.rule.perView || s.rule.blockPayout / s.rule.blockViews, MINW = 1000;
    const ruleOf = c => ({ blockViews: c.blockViews || s.rule.blockViews, blockPayout: c.blockPayout || s.rule.blockPayout });      // conteúdos antigos mantêm a regra com que foram publicados
    root.appendChild(s.rule.perViewPay ? h('section', { class: 'card onwaycard', style: 'margin-bottom:14px' }, h('div', { class: 'row between wrap', style: 'gap:10px' }, h('div', null, h('div', { class: 'xs etop' }, 'CADA VISUALIZAÇÃO'), h('div', { class: 'onwayv' }, f.mzn2(perV))), h('div', { class: 'sm', style: 'flex:1 1 220px;min-width:0' }, 'Cada visualização válida conta, desde a primeira. O que ganhas fica ', h('b', null, 'pendente'), ' enquanto o conteúdo está no período (30 dias nos vídeos e Reels, 24 horas nos Stories) e depois passa a ', h('b', null, 'saldo disponível'), ', que podes levantar no fim de cada mês, sem valor mínimo.')))
      : h('section', { class: 'card onwaycard', style: 'margin-bottom:14px' }, h('div', { class: 'xs etop' }, 'A CAMINHO'), h('div', { class: 'onwayv' }, f.mzn2(s.onWay || 0))));
    if ((s.onWay || 0) > 0 && s.rule.perViewPay) root.appendChild(h('p', { class: 'xs mut', style: 'margin:-6px 0 14px' }, 'Nos conteúdos publicados até 26 de Novembro de 2026 (regra anterior) tens ', h('b', null, f.mzn2(s.onWay)), ' a caminho, que só contam se completarem o bloco de 5.000 visualizações.'));
    root.appendChild(h('div', { class: 'grid g6', style: 'margin-bottom:22px' }, [['Vídeos', s.byType.video], ['Reels', s.byType.reel], ['Stories', s.byType.story], ['Membros pagos', s.byType.members], ['Lives', s.byType.live]].concat(s.byType.music || (NK.user && NK.user.artist === 'approved') ? [['Fundo de música', s.byType.music || 0]] : []).map(([l, v]) => h('div', { class: 'card', style: 'padding:14px' }, h('div', { class: 'xs mut' }, l), h('div', { class: 'b' }, f.mzn2(v)))), h('div', { class: 'card', style: 'padding:14px' }, h('div', { class: 'xs mut' }, 'Views monetizáveis'), h('div', { class: 'b' }, f.num(s.monetizableViews)))));

    if (!s.rule.perViewPay || s.near.length)
    root.appendChild(h('section', { class: 'card col', style: 'margin-bottom:22px' }, h('h2', null, 'Conteúdos perto de monetizar'),
      s.near.length ? h('div', { class: 'grid g3' }, s.near.map(c => h('button', { class: 'card', style: 'background:var(--s2);text-align:left', onclick: () => detail(c, ruleOf(c)) }, NK.nearItem(c), h('div', { class: 'xs', style: 'margin-top:8px' }, c.onWay ? [h('b', null, f.mzn2(c.onWay)), ' a caminho · '] : null, 'Faltam ', h('b', { class: 'gtx' }, f.num(c.toNext)), ' views para ', h('b', null, '+' + f.mzn(ruleOf(c).blockPayout)))))) : h('p', { class: 'mut sm' }, 'Quando um conteúdo passar de 70% de um bloco de ' + f.num(s.rule.blockViews) + ' visualizações, aparece aqui.')));

    const body = h('div'); let tab = 'open';
    const FIL = { open: c => c.windowOpen, earned: c => c.blocks > 0, closed: c => !c.windowOpen, all: () => true };
    function drawTable() {
      body.textContent = '';
      if (tab === 'history') {
        body.appendChild(s.history.length ? h('div', { class: 'tw' }, h('table', null, h('thead', null, h('tr', null, ['Data', 'Origem', 'Descrição', 'Estado'].map(x => h('th', null, x)), h('th', { class: 'num' }, 'Valor'))), h('tbody', null, s.history.map(e => h('tr', null, h('td', { class: 'mut' }, f.dt(e.at)), h('td', null, KIND[e.kind] || e.kind), h('td', null, e.label || '', e.block ? h('span', { class: 'xs dim' }, ' · bloco ' + e.block + ' (' + f.num(e.viewsAtBlock) + ' views)') : null), h('td', null, h('span', { class: 'tag ' + (ST[e.status] || ['', ''])[1] }, (ST[e.status] || [e.status])[0])), h('td', { class: 'num b' }, e.out ? '−' + f.mzn(e.out) : '+' + f.mzn(e.amount))))))) : NK.empty('Ainda não há movimentos.'));
        return;
      }
      const list = s.contents.filter(FIL[tab]);
      if (!list.length) return body.appendChild(NK.empty('Nenhum conteúdo nesta lista.', NK.btn('Criar conteúdo', 'pri', () => NK.go('criar'))));
      body.appendChild(h('div', { class: 'tw' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'Conteúdo'), h('th', { class: 'num' }, 'Totais'), h('th', { class: 'num' }, 'Monetizáveis'), h('th', { style: 'min-width:150px' }, 'Cálculo'), h('th', null, 'Período'), h('th', { class: 'num' }, 'Ganho'), h('th', null))),
        h('tbody', null, list.map(c => h('tr', null, h('td', null, h('div', { class: 'b' }, c.title), h('span', { class: 'tag' }, NK.typeLabel(c.type))), h('td', { class: 'num' }, f.num(c.totalViews)), h('td', { class: 'num b' }, f.num(c.views)),
          h('td', null, c.perViewPay ? h('span', { class: 'xs mut' }, f.num(c.views) + ' × ' + f.mzn2(c.perView)) : c.windowOpen ? [NK.bar(c.pct), h('div', { class: 'xs mut', style: 'margin-top:4px' }, f.num(c.intoBlock) + ' / ' + f.num(ruleOf(c).blockViews) + (c.onWay ? ' · ' + f.mzn2(c.onWay) + ' a caminho' : '') + (c.oldRule ? ' · regra anterior' : ''))] : h('span', { class: 'xs dim' }, '—')),
          h('td', null, h('span', { class: 'tag ' + (c.windowOpen ? 'ok' : '') }, c.windowOpen ? f.left(c.msLeft) : 'Terminado')), h('td', { class: 'num b' }, f.mzn2(c.earned)), h('td', null, h('button', { class: 'btn ghost sm', onclick: () => detail(c, ruleOf(c)), 'aria-label': 'Ver cálculo de ' + c.title }, NK.icon('info', 18)))))))));
    }
    root.appendChild(h('section', { class: 'card' }, NK.tabs([['open', 'Dentro do período'], ['earned', 'Monetizados'], ['closed', 'Período terminado'], ['all', 'Todos'], ['history', 'Histórico de pagamentos']], k => { tab = k; drawTable(); }, 'open'), body));
    drawTable();
    root.appendChild(h('section', { class: 'card col', style: 'margin-top:22px' }, h('div', { class: 'row' }, NK.icon('shield'), h('h2', null, 'Como calculamos os teus ganhos')),
      h('ul', { class: 'sm mut', style: 'margin:0;padding-left:18px;line-height:1.9' }, ['Cada visualização válida vale ' + f.mzn2(perV) + ', desde a primeira.', 'O que ganhas com um conteúdo fica pendente durante o período dele e passa a saldo disponível quando o período termina.', s.withdrawWindow && !s.withdrawWindow.always ? 'Os levantamentos fazem-se no fim de cada mês (' + s.withdrawWindow.label + '), sem valor mínimo.' : 'Não há valor mínimo para levantar o saldo disponível.', s.contents.some(c => c.oldRule) ? 'Os conteúdos publicados até 26 de Novembro de 2026 mantêm a regra anterior: 1.000 MZN por cada 5.000 visualizações, só em blocos completos.' : null, 'Vídeos e Reels contam durante 30 dias após a publicação; Stories durante 24 horas.', 'Só contam visualizações reais: repetições suspeitas, bots e tráfego artificial são excluídos.', 'Só os conteúdos originais são pagos: vídeos copiados de outra conta, com a marca de água de outra aplicação ou com imagens de televisão deixam de gerar receita e são revistos pela equipa.', 'As estatísticas mostram sempre as duas métricas: visualizações totais e visualizações monetizáveis.', 'Todos os cálculos são feitos no servidor e ficam registados para auditoria.'].filter(Boolean).map(t => h('li', null, t)))));
  };

  /* ───────── Afiliados (24 Nov): link de convite, contagem, meta de indicações e comissões ───────── */
  NK.pages.afiliados = async function (root) {
    root.classList.add('narrow');
    root.appendChild(h('div', { class: 'page-h' }, h('h1', null, 'Afiliados'), h('p', { class: 'mut' }, 'Convida pessoas para a Nikayia com o teu link e ganha com isso.')));
    const box = h('div', { class: 'col', style: 'gap:16px' }, h('p', { class: 'sm mut' }, 'A carregar…')); root.appendChild(box);
    let a; try { a = await NK.api.affiliate(); } catch (x) { box.textContent = ''; box.appendChild(NK.empty(x.message)); return; }
    box.textContent = '';
    const copy = async () => { try { await navigator.clipboard.writeText(a.link); NK.toast('Link copiado.', 'ok'); NK.tick && NK.tick(); } catch (e) { NK.toast(a.link); } };
    const msg = 'Junta-te a mim na Nikayia, a rede social onde as tuas visualizações rendem dinheiro: ' + a.link;
    const share = async () => { if (navigator.share) { try { await navigator.share({ title: 'Nikayia', text: 'Junta-te a mim na Nikayia, a rede social onde as tuas visualizações rendem dinheiro.', url: a.link }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } copy(); };
    const left = Math.max(0, a.goal - a.count), half = Math.round(a.fee * a.pct) / 100;
    // o link
    box.appendChild(h('section', { class: 'card col affhero' },
      h('div', { class: 'xs etop' }, 'O TEU LINK DE CONVITE'),
      h('button', { type: 'button', class: 'afflink', onclick: copy, 'aria-label': 'Copiar o link de convite' }, h('span', { class: 'trunc', translate: 'no' }, a.link.replace(/^https?:\/\//, '')), NK.icon('save', 18)),
      h('div', { class: 'row wrap', style: 'gap:8px' }, NK.btn('Partilhar', 'pri', share, 'share'), NK.btn('Copiar link', '', copy),
        h('a', { class: 'btn', href: 'https://wa.me/?text=' + encodeURIComponent(msg), target: '_blank', rel: 'noopener noreferrer' }, 'WhatsApp'))));
    // números
    box.appendChild(h('div', { class: 'affstats' },
      h('div', { class: 'card' }, h('span', { class: 'xs mut' }, 'Indicações'), h('b', null, f.num(a.count)), a.pending ? h('span', { class: 'xs mut' }, '+' + a.pending + ' por confirmar') : null),
      h('div', { class: 'card' }, h('span', { class: 'xs mut' }, 'Comissões ganhas'), h('b', null, f.mzn(a.earned)), h('span', { class: 'xs mut' }, a.sales + (a.sales === 1 ? ' pagamento' : ' pagamentos')))));
    // meta
    const pc = Math.min(100, Math.round(a.count / a.goal * 100)), bar = NK.bar(pc / 100);
    const goalCard = h('section', { class: 'card col' }, h('div', { class: 'row between' }, h('h2', null, 'Monetização grátis'), h('b', { class: 'gtx' }, f.num(Math.min(a.count, a.goal)) + ' / ' + f.num(a.goal))), bar,
      h('p', { class: 'sm mut' }, a.free ? (a.monetization === 'approved' ? 'Meta atingida. A tua monetização está activa.' : 'Meta atingida! Já não pagas a taxa de activação: basta teres os documentos aprovados.') : 'Faltam ' + f.num(left) + (left === 1 ? ' indicação' : ' indicações') + ' para activares a monetização sem pagar a taxa de ' + f.mzn(a.fee) + '.'));
    if (a.free && a.monetization !== 'approved') goalCard.appendChild(NK.btn(a.monetization === 'awaiting_payment' ? 'Activar grátis' : 'Pedir a monetização', 'pri', () => NK.go('monetizacao')));
    box.appendChild(goalCard);
    // como funciona
    box.appendChild(h('section', { class: 'card col' }, h('h2', null, 'Como funciona'), h('ol', { class: 'sm', style: 'margin:0;padding-left:20px;line-height:1.8' },
      h('li', null, 'Partilha o teu link. Quem criar conta por ele fica como tua indicação.'),
      h('li', null, 'Com ', h('b', null, f.num(a.goal) + ' indicações'), ' confirmadas, a tua monetização fica ', h('b', null, 'grátis'), '.'),
      h('li', null, 'Sempre que uma pessoa indicada por ti pagar a taxa de monetização, recebes ', h('b', null, a.pct + '% (' + f.mzn(half) + ')'), ' no teu saldo.')),
      h('p', { class: 'xs mut' }, 'Só contam contas reais, com o email ou o número confirmado. Contas criadas em série a partir do mesmo sítio não contam.')));
    // pessoas
    const list = h('section', { class: 'card col' }, h('h2', null, 'Pessoas que indicaste'));
    if (!a.people.length) list.appendChild(h('p', { class: 'sm mut' }, 'Ainda ninguém criou conta com o teu link. Partilha-o nos teus grupos e redes.'));
    a.people.forEach(u => list.appendChild(h('button', { type: 'button', class: 'welrow affrow', onclick: () => NK.openProfile(u.id) }, NK.avatar(u, 38), h('span', { class: 'grow', style: 'min-width:0;text-align:left' }, NK.name(u), h('div', { class: 'xs mut' }, '@' + (u.handle || '') + ' · ' + f.ago(u.at))),
      u.paid ? h('span', { class: 'tag ok' }, '+' + f.mzn(half)) : u.confirmed ? h('span', { class: 'tag' }, 'Conta') : h('span', { class: 'tag dimtag' }, 'Por confirmar'))));
    box.appendChild(list);
  };
  /** Botão "Seja afiliado" (cartão do feed, perfil, página Monetização). */
  NK.affBtn = cls => h('a', { class: cls || 'btn', href: '#afiliados', onclick: e => e.stopPropagation() }, NK.icon('user', 16), h('span', null, 'Seja afiliado'));
})(window.NK);
