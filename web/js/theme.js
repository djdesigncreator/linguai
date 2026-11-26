/* Nikayia — tema claro ou escuro. Corre antes de a página desenhar, para não piscar com o tema errado.
   A escolha fica guardada neste aparelho: 'auto' (por omissão desde 26 Nov 2026: igual ao telemóvel ou computador da pessoa), 'light' ou 'dark'.
   Quem já tinha escolhido claro ou escuro em Definições mantém a sua escolha. */
(function () {
  var KEY = 'nk_theme', mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  function saved() { try { var v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'auto'; } catch (e) { return 'auto'; } }
  function apply() {
    var pref = saved(), mode = pref === 'auto' ? (mq && mq.matches ? 'light' : 'dark') : pref;
    document.documentElement.setAttribute('data-theme', mode);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', mode === 'light' ? '#f7f4ef' : '#0c0b10');
  }
  window.NKTheme = { get: saved, set: function (v) { try { localStorage.setItem(KEY, v); } catch (e) { /* sem armazenamento: vale até fechar */ } apply(); } };
  if (mq) { if (mq.addEventListener) mq.addEventListener('change', apply); else if (mq.addListener) mq.addListener(apply); }
  apply();
})();
