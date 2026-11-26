(function (NK) {
  const h = NK.h, f = NK.fmt;
  const ST = { active: ['Ativa', 'ok'], in_review: ['Em análise', 'warn'], pending_payment: ['A aguardar saldo', 'warn'], scheduled: ['Agendada', ''], completed: ['Concluída', ''], rejected: ['Rejeitada', 'bad'], cancelled: ['Cancelada', 'bad'] };
  const OBJ = { views: 'Aumentar visualizações', followers: 'Aumentar seguidores', engagement: 'Aumentar interações', profile_visits: 'Aumentar visitas ao perfil', product: 'Promover um produto', service: 'Promover um serviço', signups: 'Aumentar inscrições', event: 'Promover um evento' };
  const RES = { views: ['views', 'visualização'], followers: ['followers', 'seguidor'], engagement: ['interactions', 'interação'] };
  NK.adLabels = { ST, OBJ };
  const audTxt = a => a.auto ? 'Público automático (IA)' : [].concat(a.cities || [], a.provinces || [], a.countries || []).join(', ') + ((a.interests || []).length ? ' · ' + a.interests.join(', ') : '');
  function cpr(c) { const r = RES[c.objective] || ['clicks', 'clique'], n = c[r[0]]; return n ? f.mzn(Math.round(c.spent / n * 100) / 100).replace('.', ',') + ' / ' + r[1] : '—'; }

  /* A publicidade gasta de um saldo recarregável por cartão. Uma campanha só segue para análise com saldo para, pelo menos, um dia. */
  async function fund(c) {
    try { await NK.api.payCampaign(c.id); NK.toast('A campanha seguiu para análise.', 'ok'); NK.render(); }
    catch (x) { NK.toast(x.message, 'bad'); }
  }
  NK.payCampaign = fund;

  NK.pages.publicidade = async function (root) {
    const d = await NK.api.campaigns(), L = d.list, recharge = async () => { if (await NK.topup(d.minTopup)) NK.render(); };
    const sum = k => L.reduce((s, c) => s + (c[k] || 0), 0);
    root.appendChild(h('div', { class: 'page-h' }, h('div', null, h('h1', null, 'Publicidade'), h('p', { class: 'mut sm' }, 'Gere as tuas publicações patrocinadas')), h('div', { class: 'row wrap' }, NK.btn('Recarregar saldo', '', recharge, 'wallet'), NK.btn('Promover publicação', 'pri', () => NK.promote(null), 'mega'))));
    if (L.some(c => c.noBalance)) root.appendChild(h('section', { class: 'card row between wrap', style: 'margin-bottom:14px;border-color:var(--o)' }, h('div', null, h('div', { class: 'b' }, 'Campanhas em pausa: o saldo acabou'), h('div', { class: 'sm mut' }, 'Recarrega o saldo de publicidade e as tuas campanhas activas voltam a ser mostradas.')), NK.btn('Recarregar saldo', 'pri', recharge, 'wallet')));
    root.appendChild(h('div', { class: 'grid g4', style: 'margin-bottom:14px' }, NK.stat('Orçamento gasto', f.mzn(sum('spent')), 'hero'), NK.stat('Impressões', f.num(sum('impressions'))), NK.stat('Alcance', f.num(sum('reach'))), NK.stat('Views', f.num(sum('views')))));
    root.appendChild(h('div', { class: 'grid g4', style: 'margin-bottom:22px' }, NK.stat('Cliques', f.num(sum('clicks'))), NK.stat('Seguidores conquistados', f.num(sum('followers'))), NK.stat('Interações', f.num(sum('interactions'))), NK.stat('Saldo de publicidade', f.mzn(Math.floor(d.balance)), '', 'Gasto à medida que os anúncios são mostrados')));
    const act = L.find(c => c.status === 'active' && c.daily.length);
    if (act) root.appendChild(h('section', { class: 'card col', style: 'margin-bottom:22px' }, h('div', { class: 'row between wrap' }, h('h2', null, 'Impressões por dia'), h('span', { class: 'sm mut trunc' }, act.title)), NK.bars(act.daily, 'impressões')));
    const body = h('div'); let tab = 'active';
    const FIL = { active: c => c.status === 'active' || c.status === 'scheduled', review: c => c.status === 'in_review' || c.status === 'pending_payment', done: c => c.status === 'completed', rejected: c => c.status === 'rejected' || c.status === 'cancelled', all: () => true };
    function draw() {
      body.textContent = ''; const list = L.filter(FIL[tab]);
      if (!list.length) return body.appendChild(NK.empty('Não há campanhas nesta lista.', NK.btn('Promover publicação', 'pri', () => NK.promote(null))));
      list.forEach(c => body.appendChild(h('div', { class: 'card col', style: 'background:var(--s2);margin-bottom:12px' },
        h('div', { class: 'row between wrap' }, h('div', { class: 'grow' }, h('div', { class: 'b trunc' }, c.title), h('div', { class: 'xs mut' }, OBJ[c.objective] + ' · ' + audTxt(c.audience))), h('span', { class: 'tag ' + (c.noBalance ? 'warn' : ST[c.status][1]) }, c.noBalance ? 'Em pausa: sem saldo' : ST[c.status][0])),
        h('div', { class: 'col', style: 'gap:6px' }, NK.bar(c.total ? c.spent / c.total * 100 : 0), h('div', { class: 'row between xs mut' }, h('span', null, f.mzn(c.spent) + ' de ' + f.mzn(c.total) + ' · ' + f.mzn(c.dailyBudget) + '/dia × ' + c.days + (c.days === 1 ? ' dia' : ' dias')), h('span', null, f.date(c.startsAt) + ' – ' + f.date(c.endsAt)))),
        c.status === 'pending_payment' ? NK.btn('Enviar para análise (usa o saldo)', 'pri', () => fund(c)) :
        h('div', { class: 'grid g6' }, [['Impressões', f.num(c.impressions)], ['Alcance', f.num(c.reach)], ['Views', f.num(c.views)], ['Cliques', f.num(c.clicks)], ['Seguidores', '+' + f.num(c.followers)], ['Custo por resultado', cpr(c)]].map(([k, v]) => h('div', null, h('div', { class: 'xs mut' }, k), h('div', { class: 'b sm' }, v)))))));
    }
    root.appendChild(h('section', { class: 'card' }, NK.tabs([['active', 'Ativas'], ['review', 'Em análise'], ['done', 'Concluídas'], ['rejected', 'Rejeitadas'], ['all', 'Histórico']], k => { tab = k; draw(); }, 'active'), body)); draw();
  };

  NK.pages.promover = async function (root) {
    root.classList.add('narrow');
    const items = await NK.api.promotable(), all = NK.api.cats; let wallet = { balance: 0, minTopup: 200 }; try { const w = await NK.api.campaigns(); wallet = { balance: w.balance || 0, minTopup: w.minTopup || 200 }; } catch (e) { /* mostra-se o saldo a zero */ }
    const PROV = ['Maputo Cidade', 'Maputo', 'Gaza', 'Inhambane', 'Sofala', 'Manica', 'Tete', 'Zambézia', 'Nampula', 'Cabo Delgado', 'Niassa'];
    const CITY = ['Maputo', 'Matola', 'Beira', 'Nampula', 'Chimoio', 'Quelimane', 'Tete', 'Xai-Xai', 'Pemba', 'Lichinga', 'Inhambane', 'Nacala'];
    const COUNTRY = ['Moçambique', 'África do Sul', 'Portugal', 'Angola', 'Brasil'];
    const d = { content: NK.state.promote || null, objective: 'views', mode: 'auto', countries: ['Moçambique'], provinces: [], cities: [], interests: [], ageMin: 18, ageMax: 65, dailyBudget: 200, days: 7 };
    let step = d.content ? 1 : 0; const body = h('div', { class: 'card col', style: 'gap:16px' }), steps = h('div', { class: 'steps' });
    const pick = (list, sel) => h('div', { class: 'chips' }, list.map(x => h('button', { type: 'button', class: 'chip' + (sel.includes(x) ? ' on' : ''), onclick: e => { const i = sel.indexOf(x); i < 0 ? sel.push(x) : sel.splice(i, 1); e.currentTarget.classList.toggle('on'); } }, x)));
    const audience = () => d.mode === 'auto' ? { auto: true } : { countries: d.mode === 'country' ? d.countries.slice() : [], provinces: d.mode === 'province' ? d.provinces.slice() : [], cities: d.mode === 'city' ? d.cities.slice() : [], interests: d.interests.slice(), ageMin: d.ageMin, ageMax: d.ageMax };
    const cfg = () => ({ contentId: d.content.id, objective: d.objective, audience: audience(), dailyBudget: d.dailyBudget, days: d.days });
    const foot = (next, label, back) => h('div', { class: 'row between' }, back === false ? h('span') : NK.btn('Voltar', 'ghost', () => { step--; draw(); }), NK.btn(label || 'Continuar', 'pri', next));
    const total = () => { try { return NKRules.campaignCost(d.dailyBudget, d.days); } catch (e) { return null; } };
    const VIEWS = [
      function () { body.appendChild(h('h2', null, 'Que publicação queres promover?')); if (!items.length) return body.appendChild(NK.empty('Ainda não tens publicações elegíveis.', NK.btn('Criar conteúdo', 'pri', () => NK.go('criar')))); items.forEach(c => body.appendChild(h('button', { class: 'opt' + (d.content && d.content.id === c.id ? ' on' : ''), onclick: () => { d.content = c; step = 1; draw(); } }, h('span', { class: 'av', style: 'width:44px;height:44px;border-radius:10px;' + NK.bg(c.id + c.title) }), h('span', { class: 'grow b trunc' }, c.title), h('span', { class: 'tag' }, NK.typeLabel(c.type))))); },
      function () { body.appendChild(h('h2', null, 'Objetivo da promoção')); const g = h('div', { class: 'grid g2 m1' }); Object.entries(NK.adLabels.OBJ).forEach(([k, l]) => g.appendChild(h('button', { class: 'opt' + (d.objective === k ? ' on' : ''), onclick: () => { d.objective = k; draw(); } }, l))); body.appendChild(g); body.appendChild(foot(() => { step++; draw(); })); },
      function () {
        body.appendChild(h('h2', null, 'Público-alvo'));
        body.appendChild(h('div', { class: 'chips' }, [['auto', 'Automático (IA)'], ['country', 'Países'], ['province', 'Província'], ['city', 'Cidade']].map(([k, l]) => h('button', { class: 'chip' + (d.mode === k ? ' on' : ''), onclick: () => { d.mode = k; draw(); } }, k === 'auto' ? NK.icon('spark', 16) : null, l))));
        if (d.mode === 'auto') body.appendChild(h('p', { class: 'sm mut' }, 'A IA escolhe as pessoas com maior probabilidade de se interessarem por esta publicação, com base na categoria e em quem já interagiu com conteúdos parecidos.'));
        else {
          body.appendChild(NK.field(d.mode === 'country' ? 'Países' : d.mode === 'province' ? 'Províncias' : 'Cidades', pick(d.mode === 'country' ? COUNTRY : d.mode === 'province' ? PROV : CITY, d.mode === 'country' ? d.countries : d.mode === 'province' ? d.provinces : d.cities)));
          body.appendChild(NK.field('Interesses e categorias (opcional)', pick(all, d.interests)));
          const a1 = h('input', { class: 'in', type: 'number', min: 18, max: 99, value: d.ageMin, oninput: e => { d.ageMin = +e.target.value; } }), a2 = h('input', { class: 'in', type: 'number', min: 18, max: 99, value: d.ageMax, oninput: e => { d.ageMax = +e.target.value; } });
          body.appendChild(h('div', { class: 'grid g2' }, NK.field('Idade mínima (a partir de 18)', a1), NK.field('Idade máxima', a2)));
        }
        body.appendChild(foot(() => { const a = audience(); if (!a.auto && !a.countries.length && !a.provinces.length && !a.cities.length) return NK.toast('Escolhe pelo menos um local.', 'bad'); if (!a.auto && (a.ageMin < 18 || a.ageMax < a.ageMin)) return NK.toast('Verifica o intervalo de idades (mínimo 18).', 'bad'); step++; draw(); }));
      },
      function () {
        body.appendChild(h('h2', null, 'Orçamento e duração'));
        const custom = h('input', { class: 'in', type: 'number', min: 200, step: 50, value: d.dailyBudget, 'aria-label': 'Orçamento diário em MZN', oninput: e => { d.dailyBudget = +e.target.value; upd(); } });
        const cd = h('input', { class: 'in', type: 'number', min: 1, max: 90, value: d.days, 'aria-label': 'Duração em dias', oninput: e => { d.days = +e.target.value; upd(); } });
        const tot = h('div', { class: 'card stat hero' });
        const upd = () => { const t = total(); tot.textContent = ''; tot.appendChild(h('div', { class: 'sm mut' }, 'Custo total da campanha')); tot.appendChild(h('div', { class: 'v' }, t === null ? '—' : f.mzn(t))); tot.appendChild(h('div', { class: 'xs ' + (t === null ? 'bad' : 'mut') }, t === null ? (d.dailyBudget < 200 ? 'O orçamento mínimo é de 200 MZN por dia.' : 'A duração tem de ser entre 1 e 90 dias.') : f.mzn(d.dailyBudget) + ' por dia × ' + d.days + (d.days === 1 ? ' dia' : ' dias'))); };
        body.appendChild(NK.field('Orçamento por dia', h('div', { class: 'chips' }, [200, 300, 500, 1000].map(v => h('button', { class: 'chip' + (d.dailyBudget === v ? ' on' : ''), onclick: () => { d.dailyBudget = v; draw(); } }, f.mzn(v))))));
        body.appendChild(NK.field('Outro valor (mínimo 200 MZN por dia)', custom));
        body.appendChild(NK.field('Duração', h('div', { class: 'chips' }, [1, 3, 5, 7, 14, 30].map(v => h('button', { class: 'chip' + (d.days === v ? ' on' : ''), onclick: () => { d.days = v; draw(); } }, v + (v === 1 ? ' dia' : ' dias'))))));
        body.appendChild(NK.field('Duração personalizada (dias)', cd)); body.appendChild(tot); upd();
        body.appendChild(foot(() => { if (total() === null) return NK.toast('Corrige o orçamento ou a duração.', 'bad'); step++; draw(); }, 'Ver alcance estimado'));
      },
      async function () {
        body.appendChild(h('h2', null, 'Resumo e alcance estimado')); const box = h('div', { class: 'col' }, h('p', { class: 'mut' }, 'A calcular…')); body.appendChild(box);
        let e; try { e = await NK.api.estimate(cfg()); } catch (x) { box.textContent = ''; box.appendChild(h('p', { class: 'bad' }, x.message)); body.appendChild(foot(() => {}, 'Confirmar')); return; }
        const range = r => f.num(r.low) + ' – ' + f.num(r.high); box.textContent = '';
        if (e.available) box.appendChild(h('div', { class: 'grid g3' }, NK.stat('Alcance estimado', range(e.reach)), NK.stat('Impressões estimadas', range(e.impressions)), NK.stat('Visualizações estimadas', range(e.views))));
        else box.appendChild(h('div', { class: 'card sm', style: 'background:var(--s2)' }, NK.icon('info', 16), ' ', e.reason || 'Ainda não há dados suficientes para estimar o alcance. A campanha pode ser criada na mesma.'));
        if (!audience().auto && e.audienceSize === 0) box.appendChild(h('div', { class: 'card sm warn', style: 'background:var(--s2)' }, 'Ainda não há contas na Nikayia dentro deste público. A campanha não seria mostrada a ninguém: escolhe um público mais largo ou o automático.'));
        box.appendChild(h('p', { class: 'xs dim' }, e.demo ? 'Valores de exemplo do modo demonstração. Na versão ligada, as estimativas são calculadas só com dados reais de campanhas anteriores na plataforma.' : e.available ? 'Estimativa calculada a partir de ' + e.basedOn + ' campanhas reais na plataforma. Os resultados podem variar.' : ''));
        box.appendChild(h('div', null, [['Publicação', d.content.title], ['Objetivo', NK.adLabels.OBJ[d.objective]], ['Público selecionado', audTxt(audience()) + (e.audienceSize ? ' · ' + f.num(e.audienceSize) + (e.audienceSize === 1 ? ' conta' : ' contas') : '')], ['Duração', d.days + (d.days === 1 ? ' dia' : ' dias')], ['Orçamento total (máximo)', f.mzn(e.total)], ['O teu saldo de publicidade', f.mzn(Math.floor(wallet.balance))]].map(([k, v]) => h('div', { class: 'kv' }, h('span', { class: 'mut' }, k), h('span', { class: 'b', style: 'text-align:right' }, v)))));
        const short = wallet.balance < d.dailyBudget;
        body.appendChild(h('p', { class: 'sm ' + (short ? 'warn' : 'mut') }, short ? 'Para esta campanha precisas de, pelo menos, ' + f.mzn(d.dailyBudget) + ' de saldo (um dia de campanha). Recarrega e confirma a seguir.' : 'A campanha gasta do teu saldo à medida que é mostrada, até ' + f.mzn(d.dailyBudget) + ' por dia. Se o saldo acabar, fica em pausa até recarregares; o que não for gasto continua no teu saldo.'));
        const create = async () => { try { await NK.api.createCampaign(cfg()); NK.state.promote = null; NK.toast('Campanha criada. Está em análise.', 'ok'); NK.go('publicidade'); } catch (x) { NK.toast(x.message, 'bad'); } };
        body.appendChild(short ? foot(async () => { if (await NK.topup(wallet.minTopup, Math.max(wallet.minTopup, d.dailyBudget - Math.floor(wallet.balance)))) { try { wallet.balance = (await NK.api.campaigns()).balance || 0; } catch (x) { /* fica o valor anterior */ } draw(); } }, 'Recarregar saldo') : foot(create, 'Confirmar campanha'));
      }
    ];
    function draw() { steps.textContent = ''; VIEWS.forEach((_, i) => steps.appendChild(h('i', { class: i <= step ? 'on' : '' }))); body.textContent = ''; VIEWS[step](); }
    root.appendChild(h('div', { class: 'page-h' }, h('h1', null, 'Promover publicação'), NK.btn('Cancelar', 'ghost', () => { NK.state.promote = null; NK.go('publicidade'); })));
    root.appendChild(steps); root.appendChild(body); draw();
  };
})(window.NK);
