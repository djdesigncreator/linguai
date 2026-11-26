/* Nikayia — escolha de cookies e privacidade.
   Na primeira visita aparece uma faixa em baixo com três saídas: aceitar tudo, só o essencial, ou escolher.
   A escolha fica guardada neste aparelho (nk_consent) e pode ser mudada a qualquer momento em Definições.
   - Essenciais: sessão, segurança, contagem de visualizações e as preferências que a própria pessoa define. Sempre ligados.
   - Notificações pelo OneSignal ("notif"): serviço externo. Só carrega com autorização; sem ela usa-se o push próprio. */
(function (NK) {
  const h = NK.h, KEY = 'nk_consent', V = 1;
  const hasOS = () => !!(NK.config && NK.config.ONESIGNAL && !NK.config.DEMO);
  let cur = null; try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c && c.v === V) cur = c; } catch (e) { cur = null; }

  function save(notif) {
    const before = !!(cur && cur.notif); cur = { v: V, at: Date.now(), notif: !!notif };
    try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch (e) { /* sem armazenamento: vale até fechar a página */ }
    const bar = document.getElementById('ckbar'); if (bar) bar.remove(); document.body.classList.remove('hasck');
    // Retirou a autorização com o OneSignal já carregado: desliga-o neste aparelho e recarrega, para ele sair da página.
    if (before && !cur.notif && window.OneSignal && hasOS()) { Promise.resolve().then(() => window.OneSignal.User.PushSubscription.optOut()).catch(() => {}).then(() => location.reload()); return; }
    if (NK.user && NK.pushNudge) NK.pushNudge();
  }

  const sw = (on, locked, label) => { const b = h('button', { class: 'switch' + (on ? ' on' : ''), type: 'button', role: 'switch', 'aria-checked': String(on), 'aria-label': label }); if (locked) { b.disabled = true; b.style.opacity = '.55'; } else b.onclick = () => { const v = !b.classList.contains('on'); b.classList.toggle('on', v); b.setAttribute('aria-checked', String(v)); }; return b; };
  const row = (title, text, control) => h('div', { class: 'row between', style: 'gap:14px;align-items:flex-start' }, h('div', { style: 'min-width:0' }, h('h3', null, title), h('p', { class: 'sm mut', style: 'margin-top:4px' }, text)), control);

  function prefs() {
    const s1 = sw(true, true, 'Essenciais'), s2 = sw(cur ? !!cur.notif : false, false, 'Notificações pelo OneSignal');
    const body = h('div', { class: 'col', style: 'gap:18px' },
      h('p', { class: 'mut' }, 'Escolhe o que a Nikayia pode guardar e usar neste aparelho. Podes mudar de ideias quando quiseres.'),
      row('Essenciais', 'Mantêm a tua sessão aberta, protegem a conta, contam as visualizações válidas e lembram as tuas escolhas (tema claro ou escuro, vídeos automáticos). Sem isto a app não funciona, por isso estão sempre ligados.', s1),
      hasOS() ? row('Notificações pelo OneSignal', 'Para os avisos chegarem com mais fiabilidade ao telemóvel e ao computador, usamos o serviço externo OneSignal, que guarda um identificador deste aparelho. Também fica ligado quando tocas em "Activar notificações". Se desligares, os avisos passam pelo sistema próprio da Nikayia, quando disponível.', s2) : null,
      h('p', { class: 'sm mut' }, 'Não usamos cookies de publicidade de outras empresas nem vendemos os teus dados. Mais detalhes na ', h('a', { href: 'cookies.html', target: '_blank', rel: 'noopener', style: 'text-decoration:underline' }, 'Política de Cookies'), ' e na ', h('a', { href: 'privacidade.html', target: '_blank', rel: 'noopener', style: 'text-decoration:underline' }, 'Política de Privacidade'), '.'),
      NK.btn('Guardar a minha escolha', 'pri block', () => { m.close(); save(hasOS() && s2.classList.contains('on')); NK.toast('Escolha guardada.', 'ok'); }));
    const m = NK.modal('Cookies e privacidade', body);
  }

  function bar() {
    if (cur || document.getElementById('ckbar')) return;
    const opt = hasOS();
    const el = h('div', { id: 'ckbar', class: 'ckbar', role: 'region', 'aria-label': 'Cookies e privacidade' },
      h('div', { class: 'cktx' }, h('div', { class: 'b' }, 'A tua privacidade na Nikayia'),
        h('p', { class: 'sm mut' }, opt ? 'Usamos armazenamento essencial para a app funcionar e, se aceitares, o serviço OneSignal para as notificações chegarem melhor. ' : 'Só usamos o armazenamento essencial para a app funcionar: sessão, segurança e as tuas preferências. ',
          h('a', { href: 'cookies.html', target: '_blank', rel: 'noopener' }, 'Política de Cookies'), ' · ', h('a', { href: 'privacidade.html', target: '_blank', rel: 'noopener' }, 'Política de Privacidade'))),
      opt ? h('div', { class: 'ckbt' }, NK.btn('Aceitar tudo', 'pri sm', () => save(true)), NK.btn('Só o essencial', 'sm', () => save(false)), NK.btn('Escolher', 'ghost sm', prefs))
        : h('div', { class: 'ckbt' }, NK.btn('Entendi', 'pri sm', () => save(false))));
    document.body.appendChild(el); document.body.classList.add('hasck');
  }

  NK.consent = {
    decided: () => !!cur,
    allows: k => k === 'essential' || !!(cur && cur[k]),
    open: prefs,
    /** Autorização dada por uma acção directa da pessoa (ex.: tocar em "Activar notificações"). Não recarrega a página. */
    grant: k => { cur = Object.assign({ v: V }, cur || {}, { [k]: true, at: Date.now() }); try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch (e) { /* ignora */ } const b = document.getElementById('ckbar'); if (b) { b.remove(); document.body.classList.remove('hasck'); } },
    /** Ligações para o rodapé das páginas (entrada, "Mais"). */
    links: () => h('p', { class: 'xs dim lglinks' }, h('button', { type: 'button', translate: 'no', class: 'lnk', style: 'font:inherit;color:inherit;text-decoration:underline', onclick: () => NK.setLang && NK.setLang(NK.lang === 'en' ? 'pt' : 'en') }, NK.lang === 'en' ? 'Português' : 'English'), ' · ', h('a', { href: 'privacidade.html', target: '_blank', rel: 'noopener' }, 'Privacidade'), ' · ', h('a', { href: 'cookies.html', target: '_blank', rel: 'noopener' }, 'Cookies'), ' · ', h('button', { type: 'button', onclick: prefs }, 'Escolha de cookies'))
  };
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', bar); else bar();
})(window.NK);
