/* Nikayia — páginas legais (Política de Privacidade e Política de Cookies).
   Preenche o nome da empresa e o email de contacto com os valores públicos do servidor (/v1/config). */
(function () {
  var set = function (k, v) { if (!v) return; var els = document.querySelectorAll('[data-legal="' + k + '"]'); for (var i = 0; i < els.length; i++) { if (k === 'email') { var a = document.createElement('a'); a.href = 'mailto:' + v; a.textContent = v; els[i].textContent = ''; els[i].appendChild(a); } else els[i].textContent = v; } };
  fetch('/v1/config').then(function (r) { return r.json(); }).then(function (c) { set('name', c.legalName); set('email', c.contactEmail); }).catch(function () { /* fica o texto por omissão */ });
  var b = document.getElementById('ckopen'); if (b) b.addEventListener('click', function () { try { localStorage.removeItem('nk_consent'); } catch (e) { /* ignora */ } location.href = './'; });
})();
