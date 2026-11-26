/* Nikayia — língua da app (Português por omissão; English à escolha, em Definições ou no ecrã de entrada).
   A escolha fica guardada neste aparelho (nk_lang). Em inglês, carrega-se o dicionário js/i18n-en.js e os textos da app
   são trocados à medida que aparecem no ecrã: textos inteiros (exactos), pedaços de frases montadas com nomes ou números,
   e regras para os textos que vêm do servidor (avisos, tempos). As publicações, comentários e mensagens das pessoas não
   são traduzidos: só se trocam textos que são da própria app. */
(function () {
  window.NK = window.NK || {};
  let lang = 'pt'; try { lang = localStorage.getItem('nk_lang') === 'en' ? 'en' : 'pt'; } catch (e) { lang = 'pt'; }
  NK.lang = lang;
  NK.setLang = function (l) { try { localStorage.setItem('nk_lang', l === 'en' ? 'en' : 'pt'); } catch (e) { /* sem armazenamento */ } location.reload(); };
  if (lang !== 'en') return;
  document.documentElement.setAttribute('lang', 'en');
  // o dicionário só é carregado para quem escolheu inglês (com a mesma versão da app, para ficar guardado em cache)
  const v = (document.querySelector('meta[name="nk-version"]') || {}).content || '';
  document.write('<script src="js/i18n-en.js' + (v ? '?v=' + v : '') + '"><\/script>');

  const RULES = [
    [/^A enviar (o Reel|o Story|o vídeo|a publicação|as fotografias)… (\d+)%$/, (m, w, n) => 'Uploading ' + ({ 'o Reel': 'the Reel', 'o Story': 'the Story', 'o vídeo': 'the video', 'a publicação': 'the post', 'as fotografias': 'the photos' }[w]) + '… ' + n + '%'],
    [/^Escolhe pelo menos 3 \((\d) de 3\)$/, 'Pick at least 3 ($1 of 3)'], [/^(\d+) escolhidos$/, '$1 selected'], [/^Entrar no feed \((\d+)\)$/, 'Go to feed ($1)'],
    [/^(.+) (gostaram|repostaram) ([dao]+ (?:teu|tua) (?:vídeo|Reel|Story|publicação))\.$/, (m, a, v, w) => a.replace(/ e mais (\d+)$/, ' and $1 more').replace(/ e (?=[^ ]+( [^ ]+)*$)(?!.* e )/, ' and ') + (v === 'gostaram' ? ' liked your ' : ' reposted your ') + ({ 'vídeo': 'video', 'Reel': 'Reel', 'Story': 'Story', 'publicação': 'post' }[w.split(' ').pop()]) + '.'],
    [/^(.+) começaram a seguir-te\.$/, (m, a) => a.replace(/ e mais (\d+)$/, ' and $1 more').replace(/ e (?!.* e )/, ' and ') + ' started following you.'],
    [/^(.+) gostou\. Ver quem\.$/, '$1 liked this. See who.'], [/^(.+) gostaram\. Ver quem\.$/, '$1 liked this. See who.'], [/^(.+) repostou\. Ver quem\.$/, '$1 reposted this. See who.'], [/^(.+) repostaram\. Ver quem\.$/, '$1 reposted this. See who.'],
    [/^(.+) gostou$/, '$1 liked this'], [/^(.+) gostaram$/, '$1 liked this'], [/^(.+) repostou$/, '$1 reposted this'], [/^(.+) repostaram$/, '$1 reposted this'],
    [/^Não encontrámos GIFs para "(.+)"\.$/, 'No GIFs found for "$1".'],
    [/^há (\d+) (min|h|d)$/, '$1 $2 ago'], [/^Visto há (.+)$/, 'Seen $1 ago'], [/^Visto por (\d+)$/, 'Seen by $1'],
    [/^faltam (\d+) min$/, '$1 min left'], [/^faltam 1 hora$/, '1 hour left'], [/^faltam (\d+) horas$/, '$1 hours left'], [/^faltam (\d+) dias$/, '$1 days left'],
    [/^(.+) · expira em (\d+) (min|hora|horas|dias)$/, (m, a, n, u) => a + ' · expires in ' + n + ' ' + ({ min: 'min', hora: 'hour', horas: 'hours', dias: 'days' }[u])], [/^(.+) · (\d+) (min|hours?|days?) left$/, '$1 · expires in $2 $3'],
    [/^([\d.,]+[KM]?) seguidores$/, '$1 followers'], [/^([\d.,]+[KM]?) a seguir$/, '$1 following'], [/^([\d.,]+[KM]?) publicações$/, '$1 posts'], [/^Restam (.+)$/, '$1 left'], [/^Faltam ([\d.,]+) visualizações válidas para o próximo bloco · (.+)$/, '$1 valid views to the next block · $2'], [/^([\d.,]+) visualizações$/, '$1 views'], [/^@(\S+) · ([\d.,]+[KM]?) seguidores$/, '@$1 · $2 followers'],
    [/^(\d+) pessoas$/, '$1 people'], [/^(\d+) membros?$/, (m, n) => n + (n === '1' ? ' member' : ' members')], [/^(\d+) pedidos?$/, (m, n) => n + (n === '1' ? ' request' : ' requests')],
    [/^Membros \((\d+)\)$/, 'Members ($1)'], [/^Pedidos para entrar \((\d+)\)$/, 'Requests to join ($1)'], [/^Pedidos para seguir \((\d+)\)$/, 'Follow requests ($1)'],
    [/^(.+) começou a seguir-te\.$/, '$1 started following you.'], [/^(.+) pediu para te seguir\.$/, '$1 asked to follow you.'], [/^(.+) aceitou o teu pedido para seguir\.$/, '$1 accepted your follow request.'],
    [/^(.+) gostou (do teu vídeo|do teu Reel|do teu Story|da tua publicação)\.$/, (m, a, w) => a + ' liked your ' + ({ 'do teu vídeo': 'video', 'do teu Reel': 'Reel', 'do teu Story': 'Story', 'da tua publicação': 'post' }[w]) + '.'],
    [/^(.+) repostou (o teu vídeo|o teu Reel|a tua publicação)\.$/, (m, a, w) => a + ' reposted your ' + ({ 'o teu vídeo': 'video', 'o teu Reel': 'Reel', 'a tua publicação': 'post' }[w]) + '.'],
    [/^(.+) repostou (um vídeo|um Reel|uma publicação) de (.+)\.$/, (m, a, w, b) => a + ' reposted a ' + ({ 'um vídeo': 'video', 'um Reel': 'Reel', 'uma publicação': 'post' }[w]) + ' by ' + b + '.'],
    [/^(.+) comentou: "([\s\S]*)"$/, '$1 commented: "$2"'], [/^(.+) respondeu ao teu comentário: "([\s\S]*)"$/, '$1 replied to your comment: "$2"'], [/^(.+) gostou do teu comentário: "([\s\S]*)"$/, '$1 liked your comment: "$2"'],
    [/^(.+) mencionou-te no grupo "(.*)": "([\s\S]*)"$/, '$1 mentioned you in the group "$2": "$3"'], [/^(.+) mencionou-te [^:]*: "([\s\S]*)"$/, '$1 mentioned you: "$2"'],
    [/^(.+) publicou (um vídeo novo|um Reel novo|uma publicação nova)(?:: "([\s\S]*)")?$/, (m, a, w, t) => a + ' posted a new ' + ({ 'um vídeo novo': 'video', 'um Reel novo': 'Reel', 'uma publicação nova': 'post' }[w]) + (t ? ': "' + t + '"' : '')],
    [/^🔴 (.+) está em directo no grupo "(.*)": "(.*)"$/, '🔴 $1 is live in the group "$2": "$3"'], [/^🔴 (.+) está em directo: "(.*)"(?: \(entrada: (.+)\))?$/, (m, a, t, p) => '🔴 ' + a + ' is live: "' + t + '"' + (p ? ' (entry: ' + p + ')' : '')], [/^🔴 (.+) está em directo$/, '🔴 $1 is live'],
    [/^O teu (vídeo|Reel|Story|conteúdo) atingiu ([\d.]+) visualizações\. Ganhaste ([\d.]+) MZN!$/, (m, w, v, a) => 'Your ' + ({ 'vídeo': 'video', Reel: 'Reel', Story: 'Story', 'conteúdo': 'content' }[w]) + ' reached ' + v + ' views. You earned ' + a + ' MZN!'],
    [/^O teu (vídeo|Reel|Story|conteúdo) atingiu ([\d.]+) visualizações\. Já ganhaste ([\d.,]+) MZN com ele!$/, (m, w, v, a) => 'Your ' + ({ 'vídeo': 'video', Reel: 'Reel', Story: 'Story', 'conteúdo': 'content' }[w]) + ' reached ' + v + ' views. You have already earned ' + a + ' MZN with it!'],
    [/^O teu (vídeo|Reel|Story|conteúdo) está a apenas ([\d.]+) visualizações de gerar ([\d.]+) MZN!$/, (m, w, nv, a) => 'Your ' + ({ 'vídeo': 'video', Reel: 'Reel', Story: 'Story', 'conteúdo': 'content' }[w]) + ' is just ' + nv + ' views away from earning ' + a + ' MZN!'],
    [/^(.+) pediu para entrar no grupo "(.*)"\.$/, '$1 asked to join the group "$2".'], [/^(.+) entrou no teu grupo "(.*)"\.$/, '$1 joined your group "$2".'], [/^O teu pedido para entrar no grupo "(.*)" foi aceite\.$/, 'Your request to join the group "$1" was accepted.'],
    [/^Entraste no grupo "(.*)"\.$/, 'You joined the group "$1".'], [/^Agora és administrador do grupo "(.*)"\.$/, 'You\'re now an admin of the group "$1".'], [/^Sair do grupo "(.*)"\?$/, 'Leave the group "$1"?'],
    [/^(.+) convidou-te para entrares na Live "(.*)"\.$/, '$1 invited you to join the Live "$2".'], [/^(.+) lançou uma música nova: "(.*)"\.$/, '$1 released a new song: "$2".'],
    [/^Bloquear (.+)\?$/, 'Block $1?'], [/^Bloqueaste (.+)\.$/, 'You blocked $1.'], [/^Desbloqueaste (.+)\.$/, 'You unblocked $1.'], [/^Tirar (.+) dos teus seguidores\? A pessoa não é avisada\.$/, 'Remove $1 from your followers? They won\'t be notified.'], [/^Tirar (.+) do grupo\?$/, 'Remove $1 from the group?'],
    [/^Pedido enviado a (.+)\. Quando aceitar, vês as publicações\.$/, 'Request sent to $1. When they accept, you\'ll see their posts.'],
    [/^Recebeste o selo de verificado da Nikayia\.$/, 'You received the Nikayia verified badge.'], [/^Recarregaste ([\d.]+) MZN no saldo de publicidade\.$/, 'You topped up $1 MZN to your advertising balance.'],
    [/^(.+) tornou-se teu membro\. Ganhaste ([\d.]+) MZN\.$/, '$1 became your member. You earned $2 MZN.'], [/^(.+) pagou a entrada na tua Live\. Ganhaste ([\d.]+) MZN\.$/, '$1 paid to join your Live. You earned $2 MZN.']
  ];
  let D = null, frags = null;
  const ready = () => { if (D) return true; if (!NK.EN) return false; D = NK.EN; frags = Object.keys(D).filter(k => k.length >= 5 && (k !== k.trim() || /[("':·,]$/.test(k) || k.length >= 24)).sort((a, b) => b.length - a.length); return true; };
  function tr(s) {
    if (!s || !ready()) return s; const t = s.trim(); if (!t || !/[A-Za-zÀ-ú]/.test(t)) return s;
    const pre = s.slice(0, s.indexOf(t)), post = s.slice(s.indexOf(t) + t.length);
    if (Object.prototype.hasOwnProperty.call(D, t)) return pre + D[t] + post;
    for (const [re, to] of RULES) if (re.test(t)) return pre + t.replace(re, to) + post;
    let out = s, hit = false;
    for (const k of frags) { if (out.indexOf(k) >= 0) { out = out.split(k).join(D[k]); hit = true; } }
    return hit ? out : s;
  }
  NK.t = tr;
  // números e datas à inglesa: 1,000 MZN; 2.5K; 23 Nov 2026
  if (NK.fmt) {
    NK.fmt.num = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    NK.fmt.compact = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + 'M' : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1).replace('.0', '') + 'K' : String(n || 0);
    NK.fmt.ago = t => { const m = (Date.now() - t) / 6e4; if (m < 1) return 'now'; if (m < 60) return Math.round(m) + ' min'; if (m < 1440) return Math.round(m / 60) + ' h'; if (m < 43200) return Math.round(m / 1440) + ' d'; return new Date(t).toLocaleDateString('en-GB'); };
    NK.fmt.left = ms => { if (ms <= 0) return 'ended'; const hh = ms / 36e5; if (hh < 1) return Math.max(1, Math.round(ms / 6e4)) + ' min left'; if (hh < 48) return Math.round(hh) + (Math.round(hh) === 1 ? ' hour left' : ' hours left'); return Math.round(hh / 24) + ' days left'; };
    NK.fmt.date = t => new Date(t).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    NK.fmt.dt = t => new Date(t).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }
  const ATTRS = ['placeholder', 'aria-label', 'title'];
  const skip = el => !el || el.closest && el.closest('[translate="no"],script,style,textarea,[contenteditable="true"]');
  function walk(root) {
    if (root.nodeType === 3) { if (!skip(root.parentElement)) { const v = root.nodeValue, n = tr(v); if (n !== v) root.nodeValue = n; } return; }
    if (root.nodeType !== 1 || skip(root)) return;
    ATTRS.forEach(a => { const v = root.getAttribute(a); if (v) { const n = tr(v); if (n !== v) root.setAttribute(a, n); } });
    if (root.tagName === 'INPUT' && (root.type === 'button' || root.type === 'submit') && root.value) root.value = tr(root.value);
    const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); let n;
    while ((n = it.nextNode())) {
      if (n.nodeType === 3) { if (!skip(n.parentElement)) { const v = n.nodeValue, x = tr(v); if (x !== v) n.nodeValue = x; } }
      else if (!skip(n)) ATTRS.forEach(a => { const v = n.getAttribute(a); if (v) { const x = tr(v); if (x !== v) n.setAttribute(a, x); } });
    }
  }
  const start = () => {
    if (!ready()) return setTimeout(start, 20);
    document.title = 'Nikayia — Mozambican social network';
    walk(document.body);
    new MutationObserver(list => { for (const m of list) { if (m.type === 'characterData') walk(m.target); else if (m.type === 'attributes') walk(m.target); else m.addedNodes.forEach(walk); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  // confirmações do browser (confirm) também em inglês
  const c0 = window.confirm.bind(window); window.confirm = msg => c0(tr(String(msg)));
})();
