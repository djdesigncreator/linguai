/* Nikayia — "servidor" de demonstração. Corre só no browser, com dados de exemplo,
   para se poder ver e testar a app antes de ligar o Bubble e o servidor.
   Em produção este ficheiro não é usado para nenhum cálculo. */
(function (NK) {
  const R = window.NKRules, H = R.HOUR, D = R.DAY, now = () => Date.now();
  const CATS = ['Tecnologia', 'Negócios', 'Música', 'Futebol', 'Humor', 'Moda', 'Culinária', 'Educação', 'Notícias', 'Viagens', 'Saúde', 'Arte'];
  const users = [
    { id: 'u1', name: 'Yara Mondlane', handle: 'yaratech', verified: true, followers: 48200, bio: 'Tecnologia explicada em português simples.', cat: 'Tecnologia', city: 'Maputo' },
    { id: 'u2', name: 'Délio Sitoe', handle: 'deliocomedy', verified: true, followers: 126000, bio: 'Humor do dia-a-dia.', cat: 'Humor', city: 'Matola' },
    { id: 'u3', name: 'Neyma Cossa', handle: 'neymacooks', followers: 9100, bio: 'Receitas moçambicanas.', cat: 'Culinária', city: 'Beira' },
    { id: 'u4', name: 'Ivo Machava', handle: 'ivonegocios', verified: true, followers: 31400, bio: 'Empreendedorismo e finanças.', cat: 'Negócios', city: 'Maputo' },
    { id: 'u5', name: 'Kelvin Tembe', handle: 'kelvinbola', followers: 2300, bio: 'Tudo sobre o Moçambola.', cat: 'Futebol', city: 'Nampula' },
    { id: 'u6', name: 'Shaida Amade', handle: 'shaidabeats', followers: 870, bio: 'Produtora musical.', cat: 'Música', city: 'Pemba' },
    { id: 'b1', name: 'Loja Capulana & Co', handle: 'capulanaco', followers: 5400, bio: 'Moda moçambicana.', cat: 'Moda', city: 'Maputo', business: true }
  ];
  const U = id => id === 'me' ? S.me : users.find(u => u.id === id);
  const S = {
    me: null, token: null, seq: 100,
    interests: ['Tecnologia', 'Negócios', 'Música'],
    following: new Set(['u1', 'u2', 'u4']), liked: new Set(), saved: new Set(), seenStories: new Set(),
    adBalance: 0, withdrawn: 0, archiveStories: true, members: { enabled: false, price: 150, subs: 0 }
  };
  let n = 0;
  const post = (o) => Object.assign({ id: 'p' + (++n), type: 'post', likes: 0, comments: [], shares: 0, totalViews: 0, eligible: true }, o);
  const posts = [
    post({ ownerId: 'u1', type: 'video', title: '5 apps que todo estudante devia usar', text: 'Qual é a tua favorita? 👇', category: 'Tecnologia', publishedAt: now() - 3 * H, likes: 2140, shares: 310, totalViews: 18400, dur: '4:12', comments: [{ userId: 'u4', text: 'A número 3 mudou a minha rotina.', at: now() - 2 * H }] }),
    post({ ownerId: 'u4', type: 'post', text: 'Antes de pedir investimento, responde a isto: quem paga, quanto paga, e porquê hoje? Se não sabes as três, ainda não tens negócio — tens uma ideia.', category: 'Negócios', publishedAt: now() - 5 * H, likes: 890, shares: 204 }),
    post({ ownerId: 'u2', type: 'video', title: 'Quando o chapa diz "ainda cabe"', text: '', category: 'Humor', publishedAt: now() - 9 * H, likes: 12400, shares: 3900, totalViews: 96500, dur: '0:58' }),
    post({ ownerId: 'u6', type: 'video', title: 'Marrabenta + amapiano: fiz este beat em 10 min', text: 'Criadora nova por aqui. Dêem feedback!', category: 'Música', publishedAt: now() - 14 * H, likes: 96, shares: 12, totalViews: 640, dur: '2:03' }),
    post({ ownerId: 'u3', type: 'post', title: 'Matapa da avó', text: 'Matapa com caranguejo, passo a passo. Guardem para o fim-de-semana.', category: 'Culinária', publishedAt: now() - 22 * H, likes: 540, shares: 88, hasImage: true }),
    post({ ownerId: 'u5', type: 'video', title: 'Os 3 golos da jornada', text: '', category: 'Futebol', publishedAt: now() - 28 * H, likes: 310, shares: 40, totalViews: 4200, dur: '1:30' }),
    post({ ownerId: 'u1', type: 'post', text: 'Vou fazer uma Live na sexta sobre como começar a programar sem computador próprio. Quem vem?', category: 'Tecnologia', publishedAt: now() - 40 * H, likes: 1320, shares: 95 })
  ];
  const reels = [
    post({ ownerId: 'u2', type: 'reel', title: 'POV: a mãe viu as notas', category: 'Humor', publishedAt: now() - 6 * H, likes: 22100, shares: 5100, totalViews: 143000, comments: [{ userId: 'u3', text: 'Isto sou eu todos os trimestres 😂', at: now() - 5 * H }, { userId: 'u5', text: 'A cara dela no fim!', at: now() - 4 * H }] }),
    post({ ownerId: 'u3', type: 'reel', title: 'Badjias em 30 segundos', category: 'Culinária', publishedAt: now() - 11 * H, likes: 3400, shares: 620, totalViews: 21800 }),
    post({ ownerId: 'u1', type: 'reel', title: 'Truque de WhatsApp que ninguém usa', category: 'Tecnologia', publishedAt: now() - 20 * H, likes: 8700, shares: 2200, totalViews: 61000 }),
    post({ ownerId: 'u6', type: 'reel', title: 'Do zero ao drop', category: 'Música', publishedAt: now() - 30 * H, likes: 210, shares: 31, totalViews: 1900 }),
    post({ ownerId: 'u5', type: 'reel', title: 'Defesa impossível', category: 'Futebol', publishedAt: now() - 50 * H, likes: 1500, shares: 280, totalViews: 12600 })
  ];
  const stories = users.slice(0, 6).map((u, i) => ({ id: 's' + i, ownerId: u.id, type: 'story', text: ['Bastidores da gravação 🎬', 'Novo vídeo às 18h!', 'Almoço de hoje 😋', 'Pergunta do dia: poupar ou investir?', 'Treino feito ⚽', 'No estúdio 🎧'][i], publishedAt: now() - (i + 2) * H }));
  // Conteúdos do próprio utilizador (para a página Monetização)
  const mine = [
    { id: 'm1', ownerId: 'me', type: 'video', title: 'Como criei a minha primeira loja online', category: 'Negócios', publishedAt: now() - 12 * D, totalViews: 31200, monetizableViews: 27400, ineligibleViews: 3800, likes: 1900, shares: 240, dur: '6:40' },
    { id: 'm2', ownerId: 'me', type: 'video', title: 'Vídeo A — M-Pesa para pequenos negócios', category: 'Negócios', publishedAt: now() - 6 * D, totalViews: 5630, monetizableViews: 4820, ineligibleViews: 810, likes: 410, shares: 52, dur: '3:15' },
    { id: 'm3', ownerId: 'me', type: 'reel', title: 'Reel B — 3 erros ao vender no WhatsApp', category: 'Negócios', publishedAt: now() - 3 * D, totalViews: 4410, monetizableViews: 3750, ineligibleViews: 660, likes: 380, shares: 71 },
    { id: 'm4', ownerId: 'me', type: 'story', title: 'Story C — Pergunta do dia', text: 'Qual é o teu maior desafio a vender online?', publishedAt: now() - 21 * H, totalViews: 4630, monetizableViews: 4200, ineligibleViews: 430 },
    { id: 'm5', ownerId: 'me', type: 'reel', title: 'O meu setup de gravação por 2.000 MZN', category: 'Tecnologia', publishedAt: now() - 41 * D, totalViews: 14900, monetizableViews: 12300, ineligibleViews: 2600, likes: 990, shares: 130 },
    { id: 'm6', ownerId: 'me', type: 'video', title: 'Respondo às vossas perguntas', category: 'Educação', publishedAt: now() - 2 * D, totalViews: 1240, monetizableViews: 980, ineligibleViews: 260, likes: 88, shares: 9, dur: '8:02' },
    { id: 'm7', ownerId: 'me', type: 'story', title: 'Story de ontem', text: 'Bom dia, Moçambique!', publishedAt: now() - 30 * H, totalViews: 6100, monetizableViews: 5340, ineligibleViews: 760, expired: true }
  ].map(c => Object.assign({ likes: 0, comments: [], shares: 0, eligible: true }, c));
  mine.forEach(c => { c.paidBlocks = R.blocksEarned(c.monetizableViews); });
  const extraLedger = [
    { key: 'mem:1', kind: 'members', amount: 1350, at: now() - 9 * D, status: 'available', label: 'Subscrições de membros' },
    { key: 'live:1', kind: 'live', amount: 620, at: now() - 16 * D, status: 'available', label: 'Presentes na Live "Perguntas e respostas"' }
  ];
  function ledger() {
    const out = extraLedger.slice();
    mine.forEach(c => { for (let b = 1; b <= c.paidBlocks; b++) out.push({ key: c.id + ':' + b, kind: 'views', contentId: c.id, contentType: c.type, label: c.title, block: b, viewsAtBlock: b * R.DEFAULTS.blockViews, amount: R.DEFAULTS.blockPayout, at: +c.publishedAt + (b / (c.paidBlocks + 1)) * (Math.min(now(), R.windowEnd(c)) - c.publishedAt), status: R.isWindowOpen(c, now()) ? 'pending' : 'available' }); });
    return out.sort((a, b) => b.at - a.at);
  }
  const days = (k, base) => Array.from({ length: k }, (_, i) => ({ l: new Date(now() - (k - 1 - i) * D).toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' }), v: Math.round(base * (0.7 + ((i * 37) % 10) / 14)) }));
  const campaigns = [
    { id: 'c1', contentId: 'm1', title: 'Como criei a minha primeira loja online', objective: 'views', audience: { countries: ['Moçambique'], interests: ['Negócios'] }, dailyBudget: 300, days: 7, total: 2100, spent: 1260, status: 'active', startsAt: now() - 4 * D, endsAt: now() + 3 * D, impressions: 18400, reach: 11200, views: 7350, clicks: 412, followers: 96, interactions: 640, daily: days(5, 3700) },
    { id: 'c2', contentId: 'm5', title: 'O meu setup de gravação por 2.000 MZN', objective: 'followers', audience: { auto: true }, dailyBudget: 200, days: 5, total: 1000, spent: 1000, status: 'completed', startsAt: now() - 30 * D, endsAt: now() - 25 * D, impressions: 14100, reach: 9300, views: 5200, clicks: 380, followers: 143, interactions: 510, daily: days(5, 2800) },
    { id: 'c3', contentId: 'm3', title: 'Reel B — 3 erros ao vender no WhatsApp', objective: 'engagement', audience: { provinces: ['Maputo'] }, dailyBudget: 200, days: 3, total: 600, spent: 0, status: 'in_review', startsAt: now(), endsAt: now() + 3 * D, impressions: 0, reach: 0, views: 0, clicks: 0, followers: 0, interactions: 0, daily: [] }
  ];
  const sponsored = [
    { id: 'ad1', sponsored: true, ownerId: 'b1', type: 'post', title: 'Nova colecção de capulanas', text: 'Colecção de Verão já disponível. Entregas em todo o país.', category: 'Moda', cta: 'Ver loja', publishedAt: now() - D, likes: 230, comments: [], shares: 18, hasImage: true },
    { id: 'ad2', sponsored: true, ownerId: 'u4', type: 'video', title: 'Workshop: finanças para freelancers', text: 'Sábado, 9h, online. Vagas limitadas.', category: 'Negócios', cta: 'Inscrever', publishedAt: now() - 2 * D, likes: 120, comments: [], shares: 22, totalViews: 5400, dur: '0:45' }
  ];
  const notifs = [
    { id: 'n1', kind: 'near', text: 'O teu vídeo atingiu 1.000 visualizações. Já ganhaste 50 MZN com ele!', at: now() - 20 * 6e4, go: 'monetizacao', unread: true },
    { id: 'n2', kind: 'near', text: 'O teu Story está perto de atingir o objetivo de monetização. Faltam 3 horas.', at: now() - 50 * 6e4, go: 'monetizacao', unread: true },
    { id: 'n3', kind: 'earned', text: 'O teu vídeo atingiu 5.000 visualizações. Já ganhaste 250 MZN com ele!', at: now() - 5 * H, go: 'monetizacao', unread: true },
    { id: 'n4', kind: 'ads', text: 'A tua campanha "Reel B" está em análise.', at: now() - 7 * H, go: 'publicidade' },
    { id: 'n5', kind: 'social', text: 'Yara Mondlane começou a seguir-te.', at: now() - 26 * H, go: 'perfil' },
    { id: 'n6', kind: 'earned', text: 'Recebeste novas receitas através dos teus conteúdos.', at: now() - 3 * D, go: 'monetizacao' }
  ];
  const lives = [
    { id: 'l1', ownerId: 'u2', title: 'Noite de piadas ao vivo', viewers: 3420, live: true, category: 'Humor' },
    { id: 'l2', ownerId: 'u5', title: 'Antevisão da jornada', viewers: 610, live: true, category: 'Futebol' },
    { id: 'l3', ownerId: 'u1', title: 'Programar sem computador próprio', startsAt: now() + 2 * D, category: 'Tecnologia' }
  ];
  const wait = (v, ms) => new Promise(r => setTimeout(() => r(JSON.parse(JSON.stringify(v, (k, x) => x instanceof Set ? [...x] : x))), ms == null ? 180 : ms));
  const fail = msg => new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), 150));
  const find = id => posts.concat(reels, mine, sponsored, stories).find(p => p.id === id);
  const deco = p => Object.assign({}, p, { owner: U(p.ownerId), liked: S.liked.has(p.id), saved: S.saved.has(p.id), following: S.following.has(p.ownerId), mine: p.ownerId === 'me', commentsCount: (p.comments || []).length, comments: undefined, earn: p.ownerId === 'me' && R.isMonetizableType(p.type) ? (g => ({ eligible: g.eligible, open: g.windowOpen, views: g.views, into: g.intoBlock, toNext: g.toNext, pct: g.pct, earned: g.earned, msLeft: g.msLeft, block: R.DEFAULTS.blockViews, payout: R.DEFAULTS.blockPayout }))(R.progress(p, now())) : undefined });
  function score(p) {             // recomendação simples: seguidos + interesses + frescura + empurrão a criadores pequenos
    const o = U(p.ownerId), age = (now() - p.publishedAt) / H;
    return (S.following.has(p.ownerId) ? 3 : 0) + (S.interests.includes(p.category) ? 2.5 : 0) + Math.log10(10 + p.likes + 3 * p.shares) + (o.followers < 5000 ? 1.5 : 0) - age / 18;
  }
  function summary() {
    const L = ledger(), t = now(), sum = f => L.filter(f).reduce((s, e) => s + e.amount, 0), ms = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
    const contents = mine.map(c => Object.assign({ id: c.id, title: c.title, publishedAt: c.publishedAt, totalViews: c.totalViews, ineligibleViews: c.ineligibleViews }, R.progress(c, t)));
    return { currency: 'MZN', rule: { blockViews: R.DEFAULTS.blockViews, blockPayout: R.DEFAULTS.blockPayout }, available: sum(e => e.status === 'available') - S.withdrawn, pending: sum(e => e.status === 'pending'), total: sum(() => true), thisMonth: sum(e => e.at >= ms),
      byType: { video: sum(e => e.contentType === 'video'), reel: sum(e => e.contentType === 'reel'), story: sum(e => e.contentType === 'story'), members: sum(e => e.kind === 'members'), live: sum(e => e.kind === 'live') },
      monetizableViews: contents.reduce((s, c) => s + c.views, 0), contents, near: contents.filter(c => c.near).sort((a, b) => a.toNext - b.toNext), history: L, withdrawn: S.withdrawn };
  }
  const AI = {
    ideias: t => 'Ideias para "' + t + '":\n\n1. O erro n.º 1 que quase toda a gente comete em ' + t + ' (e como evitar)\n2. ' + t + ' explicado em 60 segundos\n3. Testei durante 7 dias: o que aprendi sobre ' + t + '\n4. Mitos e verdades: ' + t + ' em Moçambique\n5. Respondo às 5 perguntas mais comuns sobre ' + t,
    titulos: t => 'Títulos possíveis:\n\n• ' + t + ': o guia rápido que eu queria ter tido\n• Ninguém te conta isto sobre ' + t + '\n• ' + t + ' em 3 passos simples\n• Fiz ' + t + ' com 500 MZN — resultado',
    descricao: t => 'Versão melhorada:\n\n' + t.trim().replace(/\s+/g, ' ') + '\n\nSe isto te ajudou, guarda para veres mais tarde e partilha com quem precisa. 👇 Diz-me nos comentários qual é a tua maior dúvida.',
    hashtags: t => '#' + t.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '').split(' ').filter(Boolean).slice(0, 3).join(' #') + ' #moçambique #nikayia #maputo #criadoresmz #dicas',
    legenda: t => t + ' ✨\n\nO que achaste? Conta-me nos comentários 👇',
    roteiro: t => 'Roteiro (60–90 s) — ' + t + '\n\n0–3 s · GANCHO: "Se fazes ' + t + ' assim, estás a perder tempo."\n3–15 s · PROBLEMA: mostra a situação comum, com um exemplo real.\n15–55 s · SOLUÇÃO: 3 passos, um plano por passo, texto no ecrã.\n55–75 s · PROVA: resultado antes/depois.\n75–90 s · CHAMADA: "Segue para a parte 2 e guarda este vídeo."',
    promo: t => '📣 ' + t + '\n\nFeito para ti, com qualidade e preço justo. Encomenda hoje e recebe onde estiveres em Moçambique.\n\n👉 Envia mensagem para saber mais.',
    story: t => t + ' — desliza para ver 👀',
    lives: t => 'Temas para Lives sobre ' + t + ':\n\n1. Perguntas e respostas ao vivo\n2. Faço ' + t + ' em directo, do início ao fim\n3. Conversa com um convidado da área\n4. Analiso os vossos casos reais',
    desempenho: () => 'O teu público está a interagir mais com vídeos sobre negócios e empreendedorismo: representam 71% das tuas visualizações monetizáveis.\n\n• Melhor conteúdo: "Como criei a minha primeira loja online" (27.400 views válidas).\n• Os Reels com menos de 30 s retêm melhor a audiência.\n• Publicar um Reel sobre vendas online poderá ajudar a aumentar o alcance.\n\nSão sugestões — a decisão é sempre tua.',
    horarios: () => 'Com base na actividade dos teus seguidores nos últimos 28 dias:\n\n• Dias úteis: 12h–13h30 e 19h–21h30\n• Sábado: 10h–12h\n• Domingo: 18h–21h\n\nAs sugestões melhoram à medida que publicares mais.',
    tendencias: () => 'Em alta em Moçambique esta semana:\n\n1. Humor do quotidiano (chapa, mercado, escola)\n2. Dicas de negócio com pouco capital\n3. Receitas rápidas\n4. Futebol: resumo da jornada\n5. Tecnologia: truques de telemóvel'
  };

  NK.demo = {
    cats: CATS,
    login(email, pw) { if (!email || !pw) return fail('Preenche o email e a palavra-passe.'); S.me = S.me || { id: 'me', name: email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), handle: email.split('@')[0], email, followers: 3840, followingCount: 212, bio: 'Criador de conteúdos na Nikayia.', verified: false, city: 'Maputo' }; S.token = 'demo'; return wait(S.me); },
    sounds() { return wait([{ id: 'energia', name: 'Energia', url: '/sounds/energia.mp3' }, { id: 'festa', name: 'Festa', url: '/sounds/festa.mp3' }, { id: 'calmo', name: 'Calmo', url: '/sounds/calmo.mp3' }, { id: 'noite', name: 'Noite', url: '/sounds/noite.mp3' }]); }, chatEdit() { return fail('As mensagens funcionam quando a app está ligada ao servidor.'); }, chatDelete() { return fail('As mensagens funcionam quando a app está ligada ao servidor.'); },
    handleCheck(hd) { hd = String(hd || '').replace(/^@+/, '').toLowerCase(); const ok = /^[a-z0-9][a-z0-9._]{2,23}$/.test(hd); return wait({ handle: hd, available: ok, reason: ok ? '' : 'Usa 3 a 24 caracteres: letras minúsculas, números, ponto e sublinhado.', suggestions: [] }, 200); },
    signup(d) { if (!d.name || !d.email || !d.password) return fail('Preenche todos os campos.'); if (d.password.length < 8) return fail('A palavra-passe precisa de pelo menos 8 caracteres.'); S.me = { id: 'me', name: d.name, handle: d.email.split('@')[0], email: d.email, followers: 0, followingCount: 0, bio: '', city: 'Maputo' }; S.token = 'demo'; return wait(S.me); },
    me() { return wait(S.me, 0); }, logout() { S.token = null; S.me = null; return wait(true, 0); },
    updateProfile(d) { Object.assign(S.me, d); return wait(S.me); },
    feed() { const list = posts.concat(mine.filter(c => c.type !== 'story' && c.fresh)).sort((a, b) => score(b) - score(a)).map(deco); let k = 0; for (let i = 3; i <= list.length && k < sponsored.length; i += 5) list.splice(i, 0, deco(sponsored[k++])); return wait(list); },
    stories() { return wait(stories.filter(s => now() - s.publishedAt < D).map(s => Object.assign({}, s, { owner: U(s.ownerId), seen: S.seenStories.has(s.id) }))); },
    seeStory(id) { S.seenStories.add(id); return wait(true, 0); },
    reels() { return wait(reels.slice().sort((a, b) => score(b) - score(a)).map(deco)); },
    like(id, c, on) { const p = find(id), had = S.liked.has(id); on = typeof on === 'boolean' ? on : !had; if (on && !had) { S.liked.add(id); p.likes++; } else if (!on && had) { S.liked.delete(id); p.likes--; } return wait({ liked: on, likes: p.likes }, 0); },
    save(id, c, on) { on = typeof on === 'boolean' ? on : !S.saved.has(id); on ? S.saved.add(id) : S.saved.delete(id); return wait({ saved: on }, 0); },
    share(id) { find(id).shares++; return wait({ shares: find(id).shares }, 0); },
    comments(id) { const p = find(id); return wait((p.comments || []).map(c => ({ id: c.id || (c.id = 'k' + (++S.seq)), text: c.text, at: c.at, user: U(c.userId), canDelete: c.userId === 'me' || p.ownerId === 'me' }))); },
    comment(id, text) { if (!text.trim()) return fail('Escreve um comentário.'); const c = { id: 'k' + (++S.seq), userId: 'me', text: text.trim().slice(0, 500), at: now() }; find(id).comments.push(c); return wait({ id: c.id, text: c.text, at: c.at, user: S.me, canDelete: true }, 60); },
    deleteComment(cid) { posts.concat(reels, mine, sponsored).forEach(p => { p.comments = (p.comments || []).filter(c => c.id !== cid); }); return wait(true, 0); },
    adClick() { return wait(true, 0); }, pushSubscribe() { return wait(true, 0); }, pushUnsubscribe() { return wait(true, 0); }, pushTest() { return wait({ sent: 0 }, 0); }, deletePost(id) { const i = mine.findIndex(c => c.id === id); if (i >= 0) mine.splice(i, 1); return wait(true, 0); },
    post(id) { const p = find(id); return p ? wait(deco(p)) : fail('Esta publicação já não existe.'); }, unread() { return wait({ unread: notifs.filter(x => x.unread).length, last: null }, 0); },
    forgot() { return fail('A recuperação da palavra-passe funciona quando a app está ligada ao servidor.'); }, resetPassword() { return fail('Sem ligação ao servidor.'); },
    chats() { return wait([]); }, chatOpen() { return fail('As mensagens funcionam quando a app está ligada ao servidor.'); }, chatGroup() { return fail('As mensagens funcionam quando a app está ligada ao servidor.'); }, chat() { return fail('Conversa não encontrada.'); }, chatSend() { return fail('Sem ligação.'); }, chatMembers() { return fail('Sem ligação.'); }, chatLeave() { return fail('Sem ligação.'); }, chatUpload() { return fail('Sem ligação.'); },
    setPhoto() { return fail('As fotografias de perfil funcionam quando a app está ligada ao servidor.'); },
    kycPhoto() { return fail('O pedido de monetização funciona quando a app está ligada ao servidor.'); }, kycSubmit() { return fail('Sem ligação ao servidor.'); },
    report() { return wait({ reported: true }, 0); },
    follow(uid, on) { const had = S.following.has(uid), u = users.find(x => x.id === uid); on = typeof on === 'boolean' ? on : !had; if (on && !had) { S.following.add(uid); if (u) u.followers++; } else if (!on && had) { S.following.delete(uid); if (u) u.followers--; } return wait({ following: on, followers: u ? u.followers : 0 }, 0); },
    view(id) { const p = find(id); if (p) p.totalViews = (p.totalViews || 0) + 1; return wait({ counted: true, monetizable: !!p && p.ownerId !== 'me', reason: p && p.ownerId === 'me' ? 'self_view' : 'ok' }, 0); },
    createPost(d, onProgress) { if (d.file && onProgress) { let k = 0; const t = setInterval(() => { k += 0.25; onProgress(Math.min(1, k)); if (k >= 1) clearInterval(t); }, 110); } const fl = d.file || (d.files || [])[0]; if (!d.text && !d.title && !fl) return fail('Escreve algo ou escolhe um ficheiro.'); const c = Object.assign({ id: 'm' + (++S.seq), ownerId: 'me', publishedAt: now(), totalViews: 0, monetizableViews: 0, ineligibleViews: 0, likes: 0, comments: [], shares: 0, eligible: !!d.original, paidBlocks: 0, fresh: true }, { type: d.type, title: d.title, text: d.text, category: d.category, mediaUrl: fl ? URL.createObjectURL(fl) : null, mediaKind: fl ? fl.type.split('/')[0] : null, gallery: d.files && d.files.length > 1 ? d.files.map(x => URL.createObjectURL(x)) : null, style: d.style || null }); mine.unshift(c); return wait({ id: c.id }, 500); },
    repost(id, on) { const c = find(id); c.reposted = on; c.reposts = Math.max(0, (c.reposts || 0) + (on ? 1 : -1)); return wait({ reposted: on, reposts: c.reposts }); }, profileReposts() { return wait([]); }, postStatus() { return wait({ processing: false }); },
    suggestions() { return wait(users.filter(u => !S.following.has(u.id)).sort(() => Math.random() - 0.5).slice(0, 12).map(u => Object.assign({}, u, { following: false, reason: 'Sugerido para ti' }))); },
    discover(q) { q = (q || '').toLowerCase(); const m = t => !q || (t || '').toLowerCase().includes(q); return wait({ creators: users.filter(u => m(u.name) || m(u.cat) || m(u.handle)).map(u => Object.assign({}, u, { following: S.following.has(u.id) })), rising: users.filter(u => u.followers < 10000 && !u.business).map(u => Object.assign({}, u, { following: S.following.has(u.id) })), trending: posts.concat(reels).filter(p => m(p.title) || m(p.category) || m(p.text)).sort((a, b) => (b.totalViews || 0) - (a.totalViews || 0)).slice(0, 9).map(deco), cats: CATS }); },
    lives() { return wait(lives.map(l => Object.assign({}, l, { owner: U(l.ownerId) }))); },
    liveStart() { return fail('As Lives funcionam quando a app está ligada ao servidor.'); }, liveToken() { return fail('As Lives funcionam quando a app está ligada ao servidor.'); }, liveState() { return wait({ ended: true, viewers: 0, chat: [], seq: 0 }); }, liveChat() { return fail('Sem ligação.'); }, liveEnd() { return wait({ ended: true }); },
    notifications() { return wait(notifs); }, readAll() { notifs.forEach(x => { x.unread = false; }); return wait(true, 0); },
    profile(id) { const u = U(id || 'me'); const list = (id && id !== 'me' ? posts.concat(reels).filter(p => p.ownerId === id) : mine.filter(c => !c.expired)).map(deco); return wait(Object.assign({}, u, { isMe: !id || id === 'me', following: S.following.has(u.id), posts: list, earnings: undefined })); },
    interests() { return wait({ all: CATS, mine: S.interests }); }, setInterests(a) { S.interests = a.slice(); return wait(true); },
    monetization() { return wait(summary()); },
    withdraw(amount, method, phone) { const s = summary(); amount = Math.floor(Number(amount)); if (!(amount >= 500)) return fail('O levantamento mínimo é de 500 MZN.'); if (amount > s.available) return fail('Saldo disponível insuficiente.'); if (!/^8[2-7]\d{7}$/.test(phone || '')) return fail('Número de telemóvel inválido (ex.: 84xxxxxxx).'); S.withdrawn += amount; extraLedger.push({ key: 'w:' + now(), kind: 'withdraw', amount: 0, out: amount, at: now(), status: 'processing', label: 'Levantamento via ' + method + ' para ' + phone }); return wait({ ok: true }); },
    campaigns() { return wait({ list: campaigns, balance: S.adBalance, minTopup: 200, payments: false }); },
    promotable() { return wait(mine.filter(c => c.type !== 'story').map(c => ({ id: c.id, title: c.title, type: c.type }))); },
    estimate(cfg) { let total; try { total = R.campaignCost(cfg.dailyBudget, cfg.days); } catch (e) { return fail(e.message); } const imp = total / 68 * 1000, aud = cfg.audience.auto ? 420000 : (cfg.audience.cities || []).length ? 90000 : (cfg.audience.provinces || []).length ? 260000 : 610000; const band = x => ({ low: Math.round(x * 0.75), high: Math.round(x * 1.25) }); return wait({ available: true, demo: true, total, days: cfg.days, dailyBudget: cfg.dailyBudget, audienceSize: aud, impressions: band(imp), reach: band(Math.min(aud, imp / 1.7)), views: band(imp * 0.38), basedOn: 0 }, 250); },
    createCampaign(cfg) { let total; try { total = R.campaignCost(cfg.dailyBudget, cfg.days); } catch (e) { return fail(e.message); } const c = Object.assign({ id: 'c' + (++S.seq), title: (find(cfg.contentId) || {}).title || 'Publicação', total, spent: 0, status: 'in_review', startsAt: now(), endsAt: now() + cfg.days * D, impressions: 0, reach: 0, views: 0, clicks: 0, followers: 0, interactions: 0, daily: [] }, cfg); campaigns.unshift(c); return wait({ id: c.id, total, status: c.status }, 400); },
    payCampaign(id) { const c = campaigns.find(x => x.id === id); c.status = 'in_review'; c.paidAt = now(); return wait({ status: c.status }, 600); },
    adsTopup() { return fail('Os pagamentos por cartão funcionam quando a app está ligada ao servidor.'); }, monetizationPay() { return fail('Os pagamentos por cartão funcionam quando a app está ligada ao servidor.'); }, livePay() { return fail('Os pagamentos por cartão funcionam quando a app está ligada ao servidor.'); }, payStatus() { return wait({ status: 'pending' }); }, serverConfig() { return wait({ payMethods: [{ id: 'banco', label: 'Cartão', enabled: false }, { id: 'mpesa', label: 'M-Pesa', enabled: false }, { id: 'emola', label: 'e-Mola', enabled: false }], payments: false, liveMinPrice: 50, liveMaxPrice: 5000, liveFreeMinutes: 15, minTopup: 200 }); },
    assist(tool, input) { const f = AI[tool]; if (!f) return fail('Ferramenta desconhecida.'); if (f.length && !String(input || '').trim()) return fail('Escreve o tema ou o texto primeiro.'); return wait({ text: f(String(input || '').trim()), demo: true }, 700); },
    settings() { return wait({ archiveStories: S.archiveStories, members: S.members }); }, setSettings(d) { if ('archiveStories' in d) S.archiveStories = d.archiveStories; if (d.members) Object.assign(S.members, d.members); return wait(true, 0); },
    archive() { return wait(mine.filter(c => c.type === 'story').map(c => Object.assign({}, c, R.progress(c, now())))); }
  };
})(window.NK);
