/* Nikayia — camada de API. Todas as páginas falam só com NK.api.
   Com API_URL preenchido → servidor Nikayia (que usa o Bubble para contas/dados e o Bunny para ficheiros).
   Sem API_URL → dados de exemplo (NK.demo).
   Nenhum cálculo de dinheiro ou de visualizações é feito aqui: vem sempre do servidor. */
(function (NK) {
  const C = NK.config, KEY = 'nk_session';
  let session = null;
  try { session = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { session = null; }
  if (session && session.expires && session.expires < Date.now()) session = null;
  // ao sair, o feed guardado neste aparelho é apagado
  function keep(s) { session = s; try { if (!s) Object.keys(localStorage).filter(k => k.startsWith('nk_feed_')).forEach(k => localStorage.removeItem(k)); s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch (e) { /* sem armazenamento: a sessão dura até fechar o separador */ } }

  /* Velocidade: pedidos GET iguais feitos ao mesmo tempo partilham a mesma resposta, e algumas leituras ficam guardadas
     uns segundos (voltar a um perfil ou ao Descobrir é instantâneo). Qualquer alteração (POST, DELETE) limpa a cache. */
  const gcache = new Map(), wait = ms => new Promise(r => setTimeout(r, ms));
  /* Envios de ficheiros: se a rede cair ou o servidor falhar (5xx), tenta de novo sozinho até 3 vezes antes de mostrar erro. */
  async function again(fn) { for (let k = 0; ; k++) { try { return await fn(); } catch (e) { if (!e.retry || k >= 2) throw e; await wait(1200 * (k + 1)); } } }
  const soft = (m, st) => Object.assign(new Error(m), { retry: !st || st >= 500 || st === 408 });
  /* Fotografias tiradas com a câmara do telemóvel têm 4 a 12 MB. Antes de enviar, são reduzidas no próprio aparelho
     (lado maior até 2048 px, JPEG): o envio fica muito mais rápido e deixa de falhar em rede fraca. GIF e PNG não são tocados. */
  async function shrink(file, max) {
    try {
      if (!file || !/^image\/(jpeg|webp)$/.test(file.type) || file.size < 600 * 1024 || !window.createImageBitmap) return file;
      let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { bmp = await createImageBitmap(file); }
      const k = Math.min(1, (max || 2048) / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), hh = Math.max(1, Math.round(bmp.height * k));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = hh; cv.getContext('2d').drawImage(bmp, 0, 0, w, hh); if (bmp.close) bmp.close();
      const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.86)); if (!blob || blob.size >= file.size) return file;
      return new File([blob], String(file.name || 'foto').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg', lastModified: file.lastModified || Date.now() });
    } catch (e) { return file; }
  }
  NK.shrinkImage = shrink;
  function cached(path, ttl) {
    const h = gcache.get(path), t = Date.now(); if (h && t - h.at < ttl) return h.p;
    const p = srv('GET', path); gcache.set(path, { at: t, p }); p.catch(() => { if (gcache.get(path) && gcache.get(path).p === p) gcache.delete(path); });
    if (gcache.size > 200) gcache.delete(gcache.keys().next().value); return p;
  }
  NK.apiCacheClear = () => gcache.clear();
  /* Leituras iguais pedidas com menos de 1,5 s de intervalo partilham a mesma resposta: é o que deixa a app começar a carregar
     a página no instante em que o dedo toca no separador (NK.warm), sem pedir duas vezes. Qualquer escrita limpa tudo. */
  const hot = new Map();
  function srv(method, path, body) {
    if (method !== 'GET' || body) { hot.clear(); return srv1(method, path, body); }
    const k = (session ? session.token.slice(-12) : '') + path, hit = hot.get(k), t = Date.now(); if (hit && t - hit.at < 1500) return hit.p;
    const p = srv1(method, path); hot.set(k, { at: t, p }); p.catch(() => { const x = hot.get(k); if (x && x.p === p) hot.delete(k); }); if (hot.size > 60) hot.delete(hot.keys().next().value); return p;
  }
  async function srv1(method, path, body) {
    if (method !== 'GET') gcache.clear();
    const headers = {}; if (session) headers.Authorization = 'Bearer ' + session.token; if (body) headers['Content-Type'] = 'application/json';
    /* Leituras (GET) repetem-se sozinhas até 2 vezes quando a rede falha ou o servidor responde 5xx: a pessoa não chega a ver o erro.
       As escritas não se repetem aqui, para nada ficar feito a dobrar. */
    let res, data = null;
    for (let k = 0; ; k++) {
      try { res = await fetch(C.API_URL + '/v1' + path, { method, headers, body: body ? JSON.stringify(body) : undefined }); }
      catch (e) { if (method === 'GET' && k < 2) { await wait(500 * (k + 1)); continue; } throw new Error('Sem ligação. Verifica a internet e tenta de novo.'); }
      if (method === 'GET' && res.status >= 500 && k < 2) { await wait(600 * (k + 1)); continue; }
      break;
    }
    try { data = await res.json(); } catch (e) { data = null; }
    if (res.status === 403 && data && data.code === 'blocked') { keep(null); if (NK.user) { NK.user = null; location.hash = ''; setTimeout(() => location.reload(), 2500); } throw new Error(data.message); }
    if (res.status === 401 && session) { keep(null); location.hash = ''; location.reload(); throw new Error('A sessão terminou. Entra de novo.'); }
    if (!res.ok) throw new Error((data && data.message) || 'Ocorreu um erro (' + res.status + ').');
    return data;
  }
  const viewerSession = (() => { let id; try { id = sessionStorage.getItem('nk_vs'); if (!id) { id = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now(); sessionStorage.setItem('nk_vs', id); } } catch (e) { id = 'vs' + Date.now() + Math.random(); } return id; })();
  const camp = c => (c ? '?c=' + encodeURIComponent(c) : '');
  const want = on => (typeof on === 'boolean' ? { on } : undefined);      // estado pedido (gostar, guardar, seguir); o servidor não repete o que já está feito
  const start = r => { keep({ token: r.token, userId: r.userId, expires: Date.now() + r.expires * 1000 }); return real.me(); };

  function videoDuration(file) { return new Promise(r => { if (!file || !file.type.startsWith('video/')) return r(0); const v = document.createElement('video'), u = URL.createObjectURL(file), done = ms => { URL.revokeObjectURL(u); r(ms); }; v.preload = 'metadata'; v.onloadedmetadata = () => done(Number.isFinite(v.duration) ? Math.round(v.duration * 1000) : 0); v.onerror = () => done(0); setTimeout(() => done(0), 4000); v.src = u; }); }
  function put(t, file, onProgress) {      // XMLHttpRequest para se poder mostrar o progresso do envio
    return new Promise((res, rej) => {
      const x = new XMLHttpRequest(); x.open(t.method || 'PUT', t.uploadUrl);
      Object.keys(t.headers || {}).forEach(k => x.setRequestHeader(k, t.headers[k]));
      x.upload.onprogress = e => { if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total); };
      x.onload = () => { if (x.status >= 200 && x.status < 300) return res(); let m = null; try { m = JSON.parse(x.responseText).message; } catch (e) { m = null; } rej(soft(m || 'O envio do ficheiro falhou (' + x.status + ').', x.status)); };
      x.onerror = () => rej(soft('O envio foi interrompido. Verifica a ligação e tenta de novo.')); x.send(file);
    });
  }
  /* Fotografias do pedido de monetização: vão directamente para a zona privada, com a sessão da pessoa. */
  async function kycPut(slot, file0, onProgress, path) {
    const file = /^image\//.test((file0 && file0.type) || '') ? await shrink(file0, 2048) : file0;
    return again(() => new Promise((res, rej) => {
      const x = new XMLHttpRequest(); x.open('PUT', C.API_URL + (path || '/v1/kyc/photo/') + slot); x.setRequestHeader('Authorization', 'Bearer ' + (session ? session.token : '')); x.setRequestHeader('Content-Type', file.type);
      x.upload.onprogress = e => { if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total); };
      x.onload = () => { let d = null; try { d = JSON.parse(x.responseText); } catch (e) { d = null; } if (x.status >= 200 && x.status < 300 && d) return res(d); rej(soft((d && d.message) || 'O envio do ficheiro falhou (' + x.status + ').', x.status)); };
      x.onerror = () => rej(soft('O envio foi interrompido. Verifica a ligação e tenta de novo.')); x.send(file);
    }));
  }
  /* Vídeos: envio em pedaços com retoma (protocolo TUS), directo para o Bunny Stream. Cada pedaço tem 3 MB; se a rede
     cair, espera que volte e continua do ponto onde ficou (pergunta ao Bunny quanto já chegou). A autorização dada pelo
     servidor fica guardada neste aparelho 20 horas: "Tentar de novo", ou até fechar e reabrir a app, retoma o mesmo vídeo. */
  const TUS_CHUNK = 3 * 1048576, b64 = v => btoa(unescape(encodeURIComponent(String(v))));
  const fp = file => ['nk_up', session && session.userId, file.name, file.size, file.lastModified || 0, file.type].join('|');
  const upGet = k => { try { const o = JSON.parse(localStorage.getItem(k) || 'null'); return o && o.exp > Date.now() ? o : null; } catch (e) { return null; } };
  const upSet = (k, o) => { try { if (o) localStorage.setItem(k, JSON.stringify(o)); else localStorage.removeItem(k); } catch (e) { /* sem espaço */ } };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const online = () => navigator.onLine === false ? new Promise(r => window.addEventListener('online', () => r(), { once: true })) : Promise.resolve();
  function tusReq(method, url, z, headers, body, onProg) {
    return new Promise((res, rej) => {
      const x = new XMLHttpRequest(); x.open(method, url);
      const all = Object.assign({ 'Tus-Resumable': '1.0.0', AuthorizationSignature: z.signature, AuthorizationExpire: String(z.expire), VideoId: z.videoId, LibraryId: z.libraryId }, headers);
      Object.keys(all).forEach(k => x.setRequestHeader(k, all[k]));
      if (onProg) x.upload.onprogress = e => { if (e.lengthComputable) onProg(e.loaded); };
      x.onload = () => res(x); x.onerror = () => rej(Object.assign(new Error('rede'), { net: true })); x.ontimeout = x.onerror; x.timeout = 300000;      // um pedaço parado 5 minutos conta como corte
      x.send(body || null);
    });
  }
  async function tusUpload(t, file, onProgress, key) {
    const z = t.tus; let loc = t.tusLocation || null, off = 0, fails = 0;
    const report = n => { if (onProgress) onProgress(Math.min(1, n / Math.max(1, file.size))); };
    const retry = async e => {      // erro de rede (ou do Bunny): espera e tenta outra vez; ao fim de muitas tentativas desiste
      fails++; if (!loc && fails >= 2 && navigator.onLine !== false && e && e.net) throw Object.assign(new Error('tus indisponível'), { fallback: true });      // o envio em pedaços nem começou: usa o envio normal
      if (fails > 25 || (e && e.fatal)) throw new Error(e && e.fatal ? e.message : 'O envio foi interrompido. Verifica a ligação e toca em "Tentar de novo": o vídeo continua de onde parou.');
      await online(); await sleep(Math.min(20000, 1000 * fails * fails));
    };
    for (;;) {
      try {
        if (!loc) {      // 1) cria o envio no Bunny
          const r = await tusReq('POST', z.endpoint, z, { 'Upload-Length': String(file.size), 'Upload-Metadata': 'filetype ' + b64(file.type || 'video/mp4') + ',title ' + b64(file.name || 'video') });
          if (r.status === 201 && !r.getResponseHeader('Location')) throw Object.assign(new Error('tus sem Location'), { fallback: true });
          if (r.status !== 201) { if (r.status >= 400 && r.status < 500 && r.status !== 429) throw Object.assign(new Error('O serviço de vídeo recusou o envio (' + r.status + '). Tenta de novo.'), { fatal: true }); throw new Error('tus ' + r.status); }
          loc = new URL(r.getResponseHeader('Location'), z.endpoint).href; t.tusLocation = loc; upSet(key, Object.assign({}, t, { exp: Date.now() + 20 * 3600e3 })); off = 0;
        } else {      // 2) retoma: pergunta quanto já chegou
          const r = await tusReq('HEAD', loc, z, {});
          if (r.status === 404 || r.status === 410) { loc = null; t.tusLocation = null; continue; }      // o Bunny esqueceu o envio: começa de novo
          if (r.status >= 300) throw new Error('tus ' + r.status);
          off = +r.getResponseHeader('Upload-Offset') || 0;
        }
        report(off);
        while (off < file.size) {      // 3) envia pedaço a pedaço
          const end = Math.min(file.size, off + TUS_CHUNK), base = off;
          const r = await tusReq('PATCH', loc, z, { 'Upload-Offset': String(off), 'Content-Type': 'application/offset+octet-stream' }, file.slice(off, end), n => report(base + n));
          if (r.status === 409) { const h = await tusReq('HEAD', loc, z, {}); off = +h.getResponseHeader('Upload-Offset') || off; continue; }      // o Bunny já tinha mais do que pensávamos
          if (r.status !== 204 && r.status !== 200) { if (r.status >= 400 && r.status < 500 && r.status !== 423 && r.status !== 429) throw Object.assign(new Error('O serviço de vídeo recusou o envio (' + r.status + ').'), { fatal: true }); throw new Error('tus ' + r.status); }
          off = +r.getResponseHeader('Upload-Offset') || end; fails = 0; report(off);
        }
        upSet(key, null); return;
      } catch (e) { if (e && e.fallback) throw e; await retry(e); }
    }
  }
  async function upload(file0, onProgress, purpose) {
    const file = await shrink(file0, 2048);
    // 1) o servidor autoriza o envio (as chaves do Bunny nunca vêm para o browser)
    // 2) vídeos: em pedaços, directo para o Bunny Stream, com retoma; outros ficheiros: para o Bunny através do servidor
    const key = fp(file); let t = purpose ? null : upGet(key);
    if (!t) t = await srv('POST', '/uploads', { name: file.name, mime: file.type, size: file.size, purpose: purpose || undefined });
    if (t.tus && window.XMLHttpRequest) {
      if (!t.tusLocation) upSet(key, Object.assign({}, t, { exp: Date.now() + 20 * 3600e3 }));
      try { await tusUpload(t, file, onProgress, key); }
      catch (e) { if (!e.fallback) throw e; upSet(key, null); await again(() => put(t, file, onProgress)); }      // sem envio em pedaços: vai inteiro, pelo servidor
    } else await again(() => put(t, file, onProgress));
    return { mediaUrl: t.publicUrl, mediaSig: t.mediaSig, mediaKind: t.kind, durationMs: file._durMs || await videoDuration(file) };      // vídeos gravados na câmara da app já trazem a duração
  }

  const real = {
    cats: ['Tecnologia', 'Negócios', 'Música', 'Futebol', 'Humor', 'Moda', 'Culinária', 'Educação', 'Notícias', 'Viagens', 'Saúde', 'Arte'],
    login: async (email, password) => start(await srv('POST', '/auth/login', { email, password })),
    signup: async d => start(await srv('POST', '/auth/signup', d)),
    me: () => (session ? srv('GET', '/me') : Promise.resolve(null)),
    logout: async () => { keep(null); return true; },
    forgot: email => srv('POST', '/auth/forgot', { email }), resetPassword: (email, code, password) => srv('POST', '/auth/reset', { email, code, password }),
    verifyEmail: code => srv('POST', '/auth/verify', { code }), resendCode: () => srv('POST', '/auth/resend'),
    updateProfile: d => srv('POST', '/me', d), handleCheck: hd => srv('GET', '/handles/check?h=' + encodeURIComponent(hd)),
    async setPhoto(kind, file, onProgress) { const up = await upload(file, onProgress); return srv('POST', '/me/photo', { kind, mediaUrl: up.mediaUrl, mediaSig: up.mediaSig }); },
    videoDownload: id => srv('POST', '/contents/' + encodeURIComponent(id) + '/download'),
    account: () => cached('/account', 20000), setAccount: v => srv('POST', '/account', v), pros: (type, category, q) => cached('/pros?type=' + encodeURIComponent(type || '') + '&category=' + encodeURIComponent(category || '') + '&q=' + encodeURIComponent(q || ''), 15000),
    showcase: () => srv('GET', '/public/showcase'), publicPost: id => srv('GET', '/public/post/' + encodeURIComponent(id)),
    feed: page => srv('GET', '/feed' + (page ? '?page=' + page : '')), affiliate: () => srv('GET', '/affiliate'), refInfo: code => srv('GET', '/ref/' + encodeURIComponent(code)), suggestions: () => srv('GET', '/suggestions').catch(() => []), stories: () => srv('GET', '/stories'), reels: page => srv('GET', '/reels' + (page ? '?page=' + page : '')),
    storyViewers: id => srv('GET', '/stories/' + encodeURIComponent(id) + '/viewers'), storyReact: (id, on) => srv('POST', '/stories/' + encodeURIComponent(id) + '/react', { kind: 'like', on: on !== false }), seeStory: id => { srv('POST', '/views', { contentId: id, sessionId: viewerSession, watchMs: 2000 }).catch(() => {}); return srv('POST', '/stories/' + id + '/seen'); },
    like: (id, c, on) => srv('POST', '/contents/' + id + '/like' + camp(c), want(on)), save: (id, c, on) => srv('POST', '/contents/' + id + '/save' + camp(c), want(on)), share: (id, c) => srv('POST', '/contents/' + id + '/share' + camp(c)),
    comments: id => srv('GET', '/contents/' + id + '/comments'), comment: (id, text, c, replyTo, gif) => srv('POST', '/contents/' + id + '/comments' + camp(c), { text, replyTo: replyTo || undefined, gif: gif || undefined }), gifs: (q, page) => srv('GET', '/gifs?q=' + encodeURIComponent(q || '') + '&page=' + (page || 0)), deleteComment: id => srv('DELETE', '/comments/' + id), likeComment: (id, on) => srv('POST', '/comments/' + encodeURIComponent(id) + '/like', { on }), commentLikes: id => srv('GET', '/comments/' + encodeURIComponent(id) + '/likes'), postLikes: id => srv('GET', '/contents/' + encodeURIComponent(id) + '/likes'),
    follow: (uid, on, c) => srv('POST', '/users/' + uid + '/follow' + camp(c), want(on)),
    view: (id, watchMs, c) => srv('POST', '/views', { contentId: id, sessionId: viewerSession, watchMs, campaignId: c || undefined }),
    adClick: c => srv('POST', '/campaigns/' + c + '/click'),
    /* Publicar. Os ficheiros já enviados ficam guardados em d.done: se algo falhar a meio, "Tentar de novo" só reenvia o que faltou,
       e o mesmo d.ref faz o servidor devolver a publicação já criada em vez de criar outra (nunca há publicações repetidas). */
    async createPost(d, onProgress) {
      d.done = d.done || {}; const files = d.files && d.files.length ? d.files : d.file ? [d.file] : [], total = files.reduce((s, x) => s + x.size, 0) || 1; let sent = 0;
      for (const fl of files) { const k = fl.name + ':' + fl.size + ':' + fl.lastModified; if (!d.done[k]) d.done[k] = await upload(fl, fr => onProgress && onProgress((sent + fr * fl.size) / total)); sent += fl.size; if (onProgress) onProgress(sent / total); }
      const ups = files.map(fl => d.done[fl.name + ':' + fl.size + ':' + fl.lastModified]), media = ups.length === 1 ? ups[0] : ups.length ? { mediaUrl: ups[0].mediaUrl, mediaSig: ups[0].mediaSig, mediaKind: 'image' } : {}, extra = {};
      if (ups.length > 1) extra.gallery = ups.map(u => ({ url: u.mediaUrl, sig: u.mediaSig, kind: u.mediaKind }));
      if (files.length && d.filter) extra.filter = d.filter; if (d.style) extra.style = d.style; if (d.poll) extra.poll = d.poll;
      if (d.sound && d.sound.trackId) extra.trackId = d.sound.trackId; else if (d.sound && d.sound.id) extra.soundId = d.sound.id; else if (d.sound && d.sound.file) { if (!d.done.sound) d.done.sound = await upload(d.sound.file, null, 'sound'); const up = d.done.sound; extra.soundUrl = up.mediaUrl; extra.soundSig = up.mediaSig; extra.soundName = d.sound.name || ''; }
      return srv('POST', '/contents', Object.assign({ type: d.type, title: d.title || '', text: d.text || '', category: d.category || '', original: !!d.original, clientRef: d.ref }, media, extra));
    },
    repost: (id, on) => srv('POST', '/contents/' + encodeURIComponent(id) + '/repost', { on }), profileReposts: id => cached('/profile/' + encodeURIComponent(id || 'me') + '/reposts', 20000), postStatus: id => srv('GET', '/contents/' + encodeURIComponent(id) + '/status'),
    sounds: () => srv('GET', '/sounds'), artistSounds: q => srv('GET', '/music/sounds' + (q ? '?q=' + encodeURIComponent(q) : '')),
    // música: conta de artista, faixas, ouvir (link assinado), membros
    badge: () => srv('GET', '/badge'), badgePay: (method, payer) => srv('POST', '/badge/pay', { method: method || 'banco', payer }),
    artist: () => srv('GET', '/artist'), artistPay: (method, payer) => srv('POST', '/artist/pay', { method: method || 'banco', payer }),
    musicFile: (slot, file, onProgress) => kycPut(slot, file, onProgress, '/v1/music/file/'),
    createTrack: d => srv('POST', '/tracks', d), tracks: id => srv('GET', '/profile/' + encodeURIComponent(id || 'me') + '/tracks'), track: id => srv('GET', '/tracks/' + encodeURIComponent(id)),
    playTrack: id => srv('GET', '/tracks/' + encodeURIComponent(id) + '/play'), heard: (id, tok) => srv('POST', '/tracks/' + encodeURIComponent(id) + '/heard', { t: tok.t, k: tok.k }), musicFund: () => srv('GET', '/music/fund'), deleteTrack: id => srv('DELETE', '/tracks/' + encodeURIComponent(id)), reportTrack: (id, reason) => srv('POST', '/tracks/' + encodeURIComponent(id) + '/report', { reason }),
    membership: id => srv('GET', '/artists/' + encodeURIComponent(id) + '/membership'), subscribe: (id, method, payer) => srv('POST', '/artists/' + encodeURIComponent(id) + '/subscribe', { method: method || 'banco', payer }),
    chats: () => srv('GET', '/chats'), chatOpen: userId => srv('POST', '/chats', { userId }), chatGroup: (title, members, extra) => srv('POST', '/chats/group', Object.assign({ title, members }, extra || {})), chat: (id, since, rev) => srv('GET', '/chats/' + encodeURIComponent(id) + '?since=' + (since || 0) + '&rev=' + (rev || 0)), chatEdit: (id, mid, text) => srv('POST', '/chats/' + encodeURIComponent(id) + '/messages/' + encodeURIComponent(mid) + '/edit', { text }), chatDelete: (id, mid) => srv('DELETE', '/chats/' + encodeURIComponent(id) + '/messages/' + encodeURIComponent(mid)), chatSend: (id, m) => srv('POST', '/chats/' + encodeURIComponent(id) + '/messages', m), chatMembers: (id, d) => srv('POST', '/chats/' + encodeURIComponent(id) + '/members', d), chatLeave: id => srv('POST', '/chats/' + encodeURIComponent(id) + '/leave'), chatUpload: (file, onProgress) => upload(file, onProgress, 'chat'),
    post: id => srv('GET', '/contents/' + encodeURIComponent(id)), unread: () => srv('GET', '/notifications/unread'),
    deletePost: id => srv('DELETE', '/contents/' + id), editPost: (id, d) => srv('POST', '/contents/' + id + '/edit', d), report: (id, reason) => srv('POST', '/contents/' + id + '/report', { reason }), autoDm: id => srv('GET', '/contents/' + id + '/autodm'), autoReqs: () => srv('GET', '/autodm/requests'), autoReqAnswer: (id, accept) => srv('POST', '/autodm/requests/' + encodeURIComponent(id), { accept }), setAutoDm: (id, d) => srv('POST', '/contents/' + id + '/autodm', d),
    discover: q => cached('/discover?q=' + encodeURIComponent(q || ''), 30000), tags: () => cached('/tags', 60000), searchUsers: q => srv('GET', '/users/search?q=' + encodeURIComponent(q || '')), followersOf: id => cached('/profile/' + encodeURIComponent(id || 'me') + '/followers', 20000), followingOf: id => cached('/profile/' + encodeURIComponent(id || 'me') + '/following', 20000), tag: t => cached('/tags/' + encodeURIComponent(t), 30000), lives: () => cached('/lives', 5000),
    liveStart: d => srv('POST', '/lives', d), liveToken: id => srv('POST', '/lives/' + id + '/token'), liveState: (id, since, rs) => srv('GET', '/lives/' + id + '?since=' + (since || 0) + (rs != null ? '&r=' + rs : '')), liveReact: (id, k, n) => srv('POST', '/lives/' + id + '/react', { k, n }), livePeople: id => srv('GET', '/lives/' + id + '/people'), liveInvite: (id, userId) => srv('POST', '/lives/' + id + '/invite', { userId }), liveRequest: (id, on) => srv('POST', '/lives/' + id + '/request', { on }), liveDecline: id => srv('POST', '/lives/' + id + '/decline'), liveJoin: id => srv('POST', '/lives/' + id + '/join'), liveDelMsg: (id, seq) => srv('POST', '/lives/' + id + '/chat/' + seq + '/delete'), installs: (ev, dev) => srv('POST', '/installs', { ev, dev }), liveRemove: (id, userId) => srv('POST', '/lives/' + id + '/guests/' + encodeURIComponent(userId || 'me') + '/remove'), liveChat: (id, text, replyTo) => srv('POST', '/lives/' + id + '/chat', { text, replyTo: replyTo || undefined }), liveEnd: id => srv('POST', '/lives/' + id + '/end'), livePay: (id, method, payer) => srv('POST', '/lives/' + id + '/pay', { method: method || 'banco', payer }),
    notifications: () => srv('GET', '/notifications'), readAll: () => srv('POST', '/notifications/read'),
    profile: id => cached('/profile/' + encodeURIComponent(id || 'me'), 20000),
    block: (id, on) => srv('POST', '/users/' + encodeURIComponent(id) + '/block', { on: on !== false }), blocks: () => srv('GET', '/blocks'),
    followRequests: () => srv('GET', '/follow-requests'), answerRequest: (id, accept) => srv('POST', '/follow-requests/' + encodeURIComponent(id), { accept }), removeFollower: id => srv('POST', '/followers/' + encodeURIComponent(id) + '/remove'),
    groups: (q, kind) => cached('/groups?q=' + encodeURIComponent(q || '') + (kind === 'channel' ? '&kind=channel' : ''), 15000), chatAnswer: (id, mid, v) => srv('POST', '/chats/' + encodeURIComponent(id) + '/messages/' + encodeURIComponent(mid) + '/answer', v), chatAnswers: (id, mid) => srv('GET', '/chats/' + encodeURIComponent(id) + '/messages/' + encodeURIComponent(mid) + '/answers'), chatVote: (id, mid, options) => srv('POST', '/chats/' + encodeURIComponent(id) + '/messages/' + encodeURIComponent(mid) + '/vote', { options }), chatReact: (id, mid, emoji) => srv('POST', '/chats/' + encodeURIComponent(id) + '/messages/' + encodeURIComponent(mid) + '/react', { emoji }), postVote: (id, options) => srv('POST', '/contents/' + encodeURIComponent(id) + '/vote', { options }), group: id => srv('GET', '/groups/' + encodeURIComponent(id)), joinGroup: (id, on) => srv('POST', '/groups/' + encodeURIComponent(id) + '/join', { on: on !== false }),
    groupSettings: (id, d) => srv('POST', '/chats/' + encodeURIComponent(id) + '/settings', d), groupAdmin: (id, user, on) => srv('POST', '/chats/' + encodeURIComponent(id) + '/admins', { user, on }), groupRequest: (id, user, accept) => srv('POST', '/chats/' + encodeURIComponent(id) + '/requests/' + encodeURIComponent(user), { accept }),
    interests: () => cached('/interests', 60000), setInterests: a => srv('POST', '/interests', { interests: a }),
    monetization: () => cached('/monetization', 30000), monetizationPay: (method, payer) => srv('POST', '/monetization/pay', { method: method || 'banco', payer }), payStatus: id => srv('GET', '/payments/' + encodeURIComponent(id)), adsTopup: (amount, method, payer) => srv('POST', '/ads/topup', { amount, method: method || 'banco', payer }), serverConfig: () => srv('GET', '/config'), kycPhoto: kycPut, kycSubmit: d => srv('POST', '/kyc', d), withdraw: (amount, method, phone) => srv('POST', '/withdrawals', { amount, method, phone }),
    campaigns: () => srv('GET', '/campaigns'), promotable: () => srv('GET', '/campaigns/promotable'),
    estimate: cfg => srv('POST', '/campaigns/estimate', cfg), createCampaign: cfg => srv('POST', '/campaigns', cfg), payCampaign: id => srv('POST', '/campaigns/' + id + '/pay'),
    assist: (tool, input) => srv('POST', '/ai/assist', { tool, input }),
    pushSubscribe: d => srv('POST', '/push/subscribe', d), pushUnsubscribe: endpoint => srv('POST', '/push/unsubscribe', { endpoint }), pushTest: () => srv('POST', '/push/test'),
    settings: () => cached('/settings', 30000), setSettings: d => srv('POST', '/settings', d), archive: () => srv('GET', '/stories/archive')
  };
  if (C.DEMO && NK.demo) Object.keys(real).forEach(k => { if (!(k in NK.demo)) NK.demo[k] = () => Promise.reject(new Error('Indisponível na demonstração.')); });
  NK.api = C.DEMO ? NK.demo : real;
  NK.hasSession = () => !C.DEMO && !!session;
  NK.sessionToken = () => (session ? session.token : '');
})(window.NK);
