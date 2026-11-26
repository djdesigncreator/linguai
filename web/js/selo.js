/* Nikayia — selo de verificado por mensalidade (decisão do dono, 26 Nov 2026): 400 MZN por 30 dias.
   NK.badgeCard()  cartão da página "Membros e selos": pedir (BI e selfie), acompanhar o pedido, pagar, ver o prazo e renovar.
   O estado vem de GET /v1/badge; quem decide tudo é o servidor. */
(function (NK) {
  const h = NK.h, f = NK.fmt, day = t => new Date(t).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' });
  NK.badgeCard = function () {
    const box = h('div', { class: 'card col badgecard', style: 'margin-top:16px;gap:14px' });
    const head = (t, d) => h('div', { class: 'row', style: 'align-items:flex-start;gap:12px' }, h('span', { class: 'seal big' }, NK.icon('seal', 34)), h('div', null, h('h2', null, t), h('p', { class: 'sm mut' }, d)));
    const perks = () => h('ul', { class: 'bperks' }, ['O selo aparece ao lado do teu nome no perfil, nas publicações, nos comentários e nas Lives.', 'Mostra que a conta é mesmo tua: a tua identidade foi confirmada com o BI.', 'Lives sem o limite de minutos das contas sem selo.', 'Lives com entrada paga: tu defines o preço e ficas com a tua parte.', 'Monetização das visualizações incluída, sem a taxa de activação (contas de Criador ou de Empresa).'].map(t => h('li', null, NK.icon('check', 16), h('span', null, t))));
    const payBlock = (s, label) => { const err = h('div', { class: 'err', role: 'alert' }), pm = NK.payMethods('badge');
      const go = NK.btn(label + ' · ' + f.mzn(s.fee), 'pri block', async () => { err.textContent = ''; go.disabled = true; try { const p = await NK.api.badgePay(pm.get(), pm.payer()); if (await NK.checkout(p, { title: 'Selo de verificado', what: 'Selo de verificado · ' + s.days + ' dias', done: 'Pagamento confirmado. O teu selo de verificado está activo.' })) { NK.user.verified = true; if (NK.apiCacheClear) NK.apiCacheClear(); draw(); return; } } catch (x) { err.textContent = x.message; } go.disabled = false; }, 'wallet');
      return s.payments === false ? h('p', { class: 'sm warn' }, 'Os pagamentos ainda não estão disponíveis. Volta a tentar mais tarde.') : h('div', { class: 'col', style: 'gap:10px' }, pm.el, err, go, h('p', { class: 'xs mut' }, f.mzn(s.fee) + ' por ' + s.days + ' dias. Não há renovação automática: avisamos-te 3 dias antes de terminar e tu decides se renovas.')); };
    async function draw() {
      let s; box.textContent = ''; try { s = await NK.api.badge(); } catch (x) { box.appendChild(head('Selo de verificado', x.message)); return; }
      if (s.available === false) { box.appendChild(head('Selo de verificado', 'O selo de verificado ainda não está disponível.')); return; }
      if (s.status === 'permanent') { box.appendChild(head('Tens o selo de verificado', 'A tua conta foi verificada pela equipa da Nikayia. Não tens nada a pagar.')); return; }
      if (s.status === 'active') {
        box.appendChild(head('O teu selo está activo', 'Válido até ' + day(s.until) + ' (' + (s.daysLeft === 1 ? 'falta 1 dia' : 'faltam ' + s.daysLeft + ' dias') + ').'));
        box.appendChild(NK.bar(Math.max(3, Math.min(100, s.daysLeft / s.days * 100))));
        if (s.daysLeft <= 10) { box.appendChild(h('p', { class: 'sm' }, 'Renova agora e somas ', h('b', null, s.days + ' dias'), ' ao prazo que já tens.')); box.appendChild(payBlock(s, 'Renovar')); }
        else box.appendChild(h('p', { class: 'sm mut' }, 'Podes renovar nos últimos 10 dias. Avisamos-te antes de terminar.'));
        return;
      }
      if (s.status === 'pending') { box.appendChild(head('Pedido em análise', 'Recebemos os teus documentos. A equipa da Nikayia confirma que a conta é mesmo tua e avisa-te, normalmente em 1 a 2 dias úteis.')); box.appendChild(h('p', { class: 'sm mut' }, 'Só pagas depois de os documentos serem aprovados.')); return; }
      if (s.status === 'awaiting_payment' || s.status === 'expired') {
        box.appendChild(head(s.status === 'expired' ? 'O teu selo terminou' : 'Identidade confirmada', s.status === 'expired' ? 'Renova para voltares a ter o selo. Não precisas de enviar os documentos outra vez.' : 'A tua identidade já foi confirmada pela equipa da Nikayia. Falta só pagar para o selo ficar activo.'));
        box.appendChild(perks());
        if (!s.hasPhoto) box.appendChild(h('p', { class: 'sm warn' }, 'Põe primeiro uma fotografia de perfil (Perfil → Editar perfil).')); else box.appendChild(payBlock(s, s.status === 'expired' ? 'Renovar' : 'Pagar e activar'));
        return;
      }
      // none ou rejected: pedir com documentos
      box.appendChild(head('Selo de verificado', 'O selo laranja ao lado do teu nome mostra a toda a gente que a conta é autêntica.'));
      if (s.status === 'rejected') box.appendChild(h('p', { class: 'sm warn' }, 'O teu pedido anterior não foi aprovado' + (s.note ? ': ' + s.note : '.') + ' Podes enviar um pedido novo.'));
      box.appendChild(perks());
      box.appendChild(h('div', { class: 'bsteps' }, [['1', 'Envia os documentos', s.business ? 'BI (frente e verso) e selfie de quem gere a página, e uma captura do painel interno da tua página noutra rede (Facebook, Instagram, TikTok…). O alvará é opcional. Só no telemóvel.' : 'BI (frente e verso) e uma selfie tirada na hora. Só no telemóvel.'], ['2', 'A equipa confirma', s.business ? 'Conferimos se a página é mesmo tua e se o nome bate com a da outra rede.' : 'Confirmamos que a conta é mesmo tua. Tens de ter 18 anos ou mais.'], ['3', 'Pagas e fica activo', f.mzn(s.fee) + ' por ' + s.days + ' dias, por M-Pesa, e-Mola ou cartão.']].map(([n, t, d]) => h('div', { class: 'row', style: 'gap:12px;align-items:flex-start' }, h('span', { class: 'bnum' }, n), h('div', null, h('div', { class: 'b sm' }, t), h('div', { class: 'xs mut' }, d))))));
      box.appendChild(!s.hasPhoto ? h('p', { class: 'sm warn' }, 'Põe primeiro uma fotografia de perfil (Perfil → Editar perfil).') : s.kyc === false ? h('p', { class: 'sm warn' }, 'O envio de documentos ainda não está disponível. Volta a tentar mais tarde.')
        : NK.btn(s.status === 'rejected' ? 'Enviar pedido novo' : 'Pedir selo de verificado', 'pri', () => NK.kycWizard({ fee: s.fee, days: s.days, business: s.business }, 'badge', draw), 'seal'));
    }
    draw(); return box;
  };
})(window.NK);
