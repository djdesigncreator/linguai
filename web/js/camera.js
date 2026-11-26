/* Nikayia — câmara com efeitos ao vivo (Stories e Reels), pedido do dono a 25 Nov 2026.
   Abre em ecrã inteiro, com a fila de efeitos ao lado do botão de gravar: tocar tira fotografia, manter carregado grava vídeo.
   O efeito fica gravado no ficheiro (a publicação sai já com ele).
   Como funciona:
   · a imagem da câmara passa por um filtro de cor em WebGL (leve, corre na placa gráfica do telemóvel);
   · por cima desenham-se partículas (borboletas, brilhos, corações) e, nos efeitos de rosto, um desenho que segue a cara;
   · o rosto é encontrado no próprio telemóvel com a biblioteca pico.js (MIT, 6 KB + 240 KB de dados), sem enviar imagens para lado nenhum;
   · o vídeo é gravado com MediaRecorder a partir do ecrã final, com o som do microfone.
   Todos os efeitos são desenhos próprios da Nikayia. */
(function (NK) {
  const h = NK.h, TAU = Math.PI * 2;
  /* cor: s=saturação g=cinzento c=contraste b=brilho f=desbotado t=tinta ta=força da tinta gr=grão gl=glitch v=vinheta lk=luz a entrar
     p = partículas; face = desenho que segue o rosto */
  const FX = [
    { id: '', name: 'Normal', ic: '🚫' },
    { id: 'memoria', name: 'Memória', ic: '🦋', g: 1, c: 0.92, b: 0.06, f: 0.16, gr: 0.07, v: 0.25, p: 'butterfly' },
    { id: 'glitch', name: 'Glitch P&B', ic: '📺', g: 1, c: 1.25, gl: 1, gr: 0.05 },
    { id: 'flash', name: 'Flash', ic: '✨', s: 0.85, c: 0.95, b: 0.1, f: 0.2, p: 'bokeh' },
    { id: 'filme', name: 'Filme queimado', ic: '🔥', s: 0.9, c: 1.08, gr: 0.16, lk: 1, v: 0.3, t: [1.1, 0.95, 0.85], ta: 0.5 },
    { id: 'dourado', name: 'Dourado', ic: '🌅', s: 1.2, c: 1.05, b: 0.02, t: [1.15, 1.0, 0.78], ta: 0.7, v: 0.2 },
    { id: 'noite', name: 'Noite', ic: '🌙', s: 0.8, c: 1.12, b: -0.03, t: [0.82, 0.95, 1.25], ta: 0.7, v: 0.4, p: 'spark' },
    { id: 'neon', name: 'Neon', ic: '💜', s: 1.35, c: 1.15, t: [1.2, 0.8, 1.35], ta: 0.55, gr: 0.04, p: 'spark' },
    { id: 'amor', name: 'Amor', ic: '💗', s: 1.1, b: 0.03, t: [1.18, 0.9, 0.98], ta: 0.5, p: 'heart' },
    { id: 'coroa', name: 'Coroa', ic: '👑', s: 1.08, c: 1.04, face: 'crown' },
    { id: 'oculos', name: 'Óculos', ic: '🕶️', c: 1.06, face: 'glasses' },
    { id: 'coracoes', name: 'Corações', ic: '💞', s: 1.05, b: 0.02, face: 'halo' },
    { id: 'estrela', name: 'Estrela', ic: '⭐', g: 1, c: 1.05, gr: 0.06, face: 'star' }
  ];
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FS = 'precision mediump float;varying vec2 v;uniform sampler2D T;uniform vec2 S;uniform float M,t,uS,uG,uC,uB,uF,uTa,uGr,uGl,uV,uL;uniform vec3 uT;' +
    'float r(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}' +
    'void main(){vec2 u=(v-.5)*S+.5;if(M>.5)u.x=1.-u.x;vec3 c;' +
    'if(uGl>0.){float bd=floor(v.y*26.),tt=floor(t*9.);float j=(r(vec2(bd,tt))-.5)*step(.84,r(vec2(tt,bd)))*.14*uGl;float s=.011*uGl*(.6+.4*sin(t*7.));c=vec3(texture2D(T,u+vec2(j+s,0.)).r,texture2D(T,u+vec2(j,0.)).g,texture2D(T,u+vec2(j-s,0.)).b);}else c=texture2D(T,u).rgb;' +
    'float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,uS);c=mix(c,vec3(l),uG);c=(c-.5)*uC+.5+uB;c=mix(c,c*uT,uTa);c=mix(c,vec3(1.),uF);' +
    'if(uL>0.){float d=distance(v,vec2(.12+.3*sin(t*.7),.75+.2*cos(t*.5)));c+=vec3(1.,.42,.2)*smoothstep(.8,0.,d)*uL*(.55+.45*sin(t*1.3));}' +
    'c+=(r(v*vec2(540.,960.)+fract(t)*61.)-.5)*uGr;c*=1.-uV*smoothstep(.35,.9,distance(v,vec2(.5)));gl_FragColor=vec4(clamp(c,0.,1.),1.);}';

  // ── detecção de rosto (pico.js): carregada só quando um efeito de rosto é escolhido ──
  let faceReady = null;
  function loadFace() {
    if (faceReady) return faceReady;
    faceReady = new Promise((ok, no) => {
      const s = document.createElement('script'); s.src = 'js/vendor/pico.js'; s.onerror = () => no(new Error('pico')); s.onload = async () => {
        try { const r = await fetch('js/vendor/facefinder.bin'); if (!r.ok) throw new Error('cascade'); const cls = window.pico.unpack_cascade(new Int8Array(await r.arrayBuffer())); ok({ cls, mem: window.pico.instantiate_detection_memory(5) }); } catch (e) { no(e); }
      }; document.head.appendChild(s);
    });
    faceReady.catch(() => { faceReady = null; });
    return faceReady;
  }

  function heart(c, x, y, s) { c.beginPath(); c.moveTo(x, y + s * 0.3); c.bezierCurveTo(x - s * 0.6, y - s * 0.25, x - s * 0.3, y - s * 0.62, x, y - s * 0.28); c.bezierCurveTo(x + s * 0.3, y - s * 0.62, x + s * 0.6, y - s * 0.25, x, y + s * 0.3); c.fill(); }
  function star(c, x, y, R, rot) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5, q = i % 2 ? R * 0.45 : R; c.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } c.closePath(); c.fill(); }
  function butterfly(c, x, y, s, flap, rot) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(Math.max(0.12, Math.abs(Math.cos(flap))), 1); [-1, 1].forEach(k => { c.beginPath(); c.ellipse(k * s * 0.42, -s * 0.2, s * 0.42, s * 0.34, k * 0.5, 0, TAU); c.fill(); c.beginPath(); c.ellipse(k * s * 0.3, s * 0.26, s * 0.28, s * 0.22, -k * 0.4, 0, TAU); c.fill(); }); c.restore(); }

  NK.storyCam = function (o) {
    o = o || {};
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { NK.toast('Este aparelho não deixa abrir a câmara aqui. Escolhe um ficheiro.', 'bad'); return null; }
    const low = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    const W = low ? 540 : 720, H = low ? 960 : 1280, MAXMS = (o.maxSeconds || 30) * 1000;
    const out = h('canvas', { class: 'camv', width: W, height: H }), c2 = out.getContext('2d'), glc = document.createElement('canvas'); glc.width = W; glc.height = H;
    const vid = h('video', { playsinline: '', muted: '', autoplay: '', style: 'display:none' }); vid.muted = true;
    const gl = glc.getContext('webgl', { preserveDrawingBuffer: false, antialias: false, alpha: false }); let U = null;
    if (gl) { try {
      const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(x => gl.texParameteri(gl.TEXTURE_2D, x[0], x[1])); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      U = {}; ['S', 'M', 't', 'uS', 'uG', 'uC', 'uB', 'uF', 'uTa', 'uGr', 'uGl', 'uV', 'uL', 'uT'].forEach(k => { U[k] = gl.getUniformLocation(pr, k); });
    } catch (e) { U = null; } }

    let stream = null, facing = 'user', fx = FX[0], raf = 0, closed = false, t0 = performance.now(), parts = [], face = null, faceAt = 0, faceBusy = false, det = null, rec = null, recT = 0, shot = null;
    const dc = document.createElement('canvas'); dc.width = 135; dc.height = 240; const dctx = dc.getContext('2d', { willReadFrequently: true });
    const crop = () => { const vw = vid.videoWidth || W, vh = vid.videoHeight || H, sw = Math.min(vw, vh * W / H), shh = sw * H / W; return { vw, vh, sw, sh: shh, sx: (vw - sw) / 2, sy: (vh - shh) / 2 }; };

    async function open() {
      if (stream) stream.getTracks().forEach(t => t.stop());
      const v = { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } };
      try { stream = await navigator.mediaDevices.getUserMedia({ video: v, audio: { echoCancellation: true, noiseSuppression: true } }); }
      catch (e) { stream = await navigator.mediaDevices.getUserMedia({ video: v, audio: false }); }      // sem microfone: grava sem som
      vid.srcObject = stream; await vid.play().catch(() => {});
    }
    function findFace() {
      if (faceBusy || !det || vid.readyState < 2) return; faceBusy = true;
      try {
        const k = crop(); dctx.save(); if (facing === 'user') { dctx.translate(dc.width, 0); dctx.scale(-1, 1); } dctx.drawImage(vid, k.sx, k.sy, k.sw, k.sh, 0, 0, dc.width, dc.height); dctx.restore();
        const px = dctx.getImageData(0, 0, dc.width, dc.height).data, gray = new Uint8Array(dc.width * dc.height); for (let i = 0, j = 0; i < gray.length; i++, j += 4) gray[i] = (px[j] * 2 + px[j + 1] * 7 + px[j + 2]) / 10;
        let ds = window.pico.run_cascade({ pixels: gray, nrows: dc.height, ncols: dc.width, ldim: dc.width }, det.cls, { shiftfactor: 0.1, minsize: 34, maxsize: 200, scalefactor: 1.12 });
        ds = window.pico.cluster_detections(det.mem(ds), 0.2).filter(d => d[3] > 40).sort((a, b) => b[3] - a[3]);
        if (ds.length) { const d = ds[0], f = W / dc.width, nx = d[1] * f, ny = d[0] * f, ns = d[2] * f; face = face && performance.now() - faceAt < 900 ? { x: face.x + (nx - face.x) * 0.5, y: face.y + (ny - face.y) * 0.5, s: face.s + (ns - face.s) * 0.35 } : { x: nx, y: ny, s: ns }; faceAt = performance.now(); }
      } catch (e) { /* um quadro falhado não pára a câmara */ }
      faceBusy = false;
    }
    function drawParts(t, dt) {
      const kind = fx.p; if (!kind) { parts.length = 0; return; }
      const want = kind === 'bokeh' ? 9 : kind === 'butterfly' ? 7 : kind === 'heart' ? 10 : 18;
      while (parts.length < want) parts.push({ x: Math.random() * W, y: kind === 'heart' ? H + Math.random() * H * 0.5 : Math.random() * H, s: 0.5 + Math.random(), a: Math.random() * TAU, v: 0.4 + Math.random() * 0.8 });
      parts.forEach((p, i) => {
        if (kind === 'butterfly') { p.y += p.v * dt * 0.05; p.x += Math.sin(t * 0.8 + p.a) * dt * 0.03; if (p.y > H + 60) { p.y = -60; p.x = Math.random() * W; } c2.fillStyle = 'rgba(255,255,255,' + (0.5 + 0.3 * Math.sin(t + p.a)) + ')'; c2.shadowColor = 'rgba(255,255,255,.8)'; c2.shadowBlur = 18; butterfly(c2, p.x, p.y, 26 + p.s * 30, t * 5 + p.a, Math.sin(t * 0.6 + p.a) * 0.4); c2.shadowBlur = 0; }
        else if (kind === 'bokeh') { const a = Math.PI * (0.15 + 0.7 * i / (want - 1)) + Math.sin(t * 0.5) * 0.08, R = W * 0.36, x = W / 2 - Math.cos(a) * R + Math.sin(t + i) * 4, y = H * 0.2 - Math.sin(a) * R * 0.35, rr = 3 + 7 * Math.abs(Math.sin(t * 1.4 + i * 0.7)); c2.fillStyle = 'rgba(255,255,255,.9)'; c2.shadowColor = '#fff'; c2.shadowBlur = 14; c2.beginPath(); c2.arc(x, y, rr, 0, TAU); c2.fill(); c2.shadowBlur = 0; }
        else if (kind === 'heart') { p.y -= p.v * dt * 0.09; p.x += Math.sin(t * 1.2 + p.a) * dt * 0.02; if (p.y < -40) { p.y = H + 40; p.x = Math.random() * W; } c2.fillStyle = 'rgba(255,' + Math.round(70 + p.s * 60) + ',' + Math.round(130 + p.s * 40) + ',.75)'; heart(c2, p.x, p.y, 18 + p.s * 26); }
        else { const tw = 0.5 + 0.5 * Math.sin(t * 3 * p.v + p.a); c2.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.7 * tw) + ')'; c2.shadowColor = fx.id === 'neon' ? '#d28bff' : '#fff'; c2.shadowBlur = 12; star(c2, p.x, p.y, (3 + p.s * 7) * (0.6 + tw * 0.6), p.a); c2.shadowBlur = 0; }
      });
    }
    function drawFace(t) {
      if (!fx.face) return; if (!face || performance.now() - faceAt > 1200) { hint.textContent = det ? 'Mostra o rosto à câmara' : 'A preparar o efeito…'; hint.style.display = ''; return; }
      hint.style.display = 'none'; const x = face.x, y = face.y, s = face.s;
      if (fx.face === 'crown') { const w = s * 0.86, hh = s * 0.42, bx = x - w / 2, by = y - s * 0.62; const g = c2.createLinearGradient(0, by - hh, 0, by); g.addColorStop(0, '#ffe680'); g.addColorStop(1, '#f5a400'); c2.fillStyle = g; c2.shadowColor = 'rgba(255,200,40,.8)'; c2.shadowBlur = 22; c2.beginPath(); c2.moveTo(bx, by); c2.lineTo(bx, by - hh * 0.7); c2.lineTo(bx + w * 0.22, by - hh * 0.35); c2.lineTo(bx + w * 0.5, by - hh); c2.lineTo(bx + w * 0.78, by - hh * 0.35); c2.lineTo(bx + w, by - hh * 0.7); c2.lineTo(bx + w, by); c2.closePath(); c2.fill(); c2.shadowBlur = 0; ['#ff4d7d', '#4dd2ff', '#ff4d7d'].forEach((col, i) => { c2.fillStyle = col; c2.beginPath(); c2.arc(bx + w * (0.2 + 0.3 * i), by - hh * 0.14, s * 0.035, 0, TAU); c2.fill(); }); }
      else if (fx.face === 'glasses') { const ey = y + s * 0.06, gx = s * 0.21, rw = s * 0.19, rh = s * 0.13; c2.fillStyle = 'rgba(12,12,18,.9)'; c2.strokeStyle = '#111'; c2.lineWidth = s * 0.03; [-1, 1].forEach(k => { c2.beginPath(); c2.ellipse(x + k * gx, ey, rw, rh, 0, 0, TAU); c2.fill(); c2.stroke(); }); c2.beginPath(); c2.moveTo(x - gx + rw, ey - rh * 0.3); c2.quadraticCurveTo(x, ey - rh * 0.8, x + gx - rw, ey - rh * 0.3); c2.stroke(); c2.fillStyle = 'rgba(255,255,255,.28)'; [-1, 1].forEach(k => { c2.beginPath(); c2.ellipse(x + k * gx - rw * 0.3, ey - rh * 0.3, rw * 0.28, rh * 0.18, -0.5, 0, TAU); c2.fill(); }); }
      else if (fx.face === 'halo') { for (let i = 0; i < 8; i++) { const a = t * 1.1 + i * TAU / 8, hx = x + Math.cos(a) * s * 0.72, hy = y - s * 0.5 + Math.sin(a) * s * 0.2, back = Math.sin(a) < 0; c2.fillStyle = 'rgba(255,80,140,' + (back ? 0.45 : 0.95) + ')'; c2.shadowColor = 'rgba(255,80,140,.8)'; c2.shadowBlur = 14; heart(c2, hx, hy, s * (back ? 0.11 : 0.16)); } c2.shadowBlur = 0; }
      else if (fx.face === 'star') { c2.fillStyle = '#ffd84d'; c2.shadowColor = 'rgba(255,216,77,.95)'; c2.shadowBlur = 30; star(c2, x, y - s * 0.24, s * 0.15 * (1 + 0.08 * Math.sin(t * 4)), Math.sin(t) * 0.25); c2.shadowBlur = 0; c2.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 5; i++) { const a = t * 1.6 + i * TAU / 5; star(c2, x + Math.cos(a) * s * 0.34, y - s * 0.24 + Math.sin(a) * s * 0.24, s * 0.03, a); } }
    }
    let last = performance.now();
    function frame(now) {
      if (closed) return; raf = requestAnimationFrame(frame); if (shot || vid.readyState < 2) return;
      const t = (now - t0) / 1000, dt = Math.min(60, now - last); last = now; const k = crop(), mir = facing === 'user';
      if (U) {
        try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, vid); } catch (e) { return; }
        gl.uniform2f(U.S, k.sw / k.vw, k.sh / k.vh); gl.uniform1f(U.M, mir ? 1 : 0); gl.uniform1f(U.t, t % 1000);
        gl.uniform1f(U.uS, fx.s == null ? 1 : fx.s); gl.uniform1f(U.uG, fx.g || 0); gl.uniform1f(U.uC, fx.c || 1); gl.uniform1f(U.uB, fx.b || 0); gl.uniform1f(U.uF, fx.f || 0); gl.uniform1f(U.uTa, fx.ta || 0); gl.uniform3fv(U.uT, fx.t || [1, 1, 1]); gl.uniform1f(U.uGr, fx.gr || 0); gl.uniform1f(U.uGl, fx.gl || 0); gl.uniform1f(U.uV, fx.v || 0); gl.uniform1f(U.uL, fx.lk || 0);
        gl.viewport(0, 0, W, H); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); c2.drawImage(glc, 0, 0);
      } else { c2.save(); if (mir) { c2.translate(W, 0); c2.scale(-1, 1); } c2.drawImage(vid, k.sx, k.sy, k.sw, k.sh, 0, 0, W, H); c2.restore(); }      // sem WebGL: imagem sem filtro de cor, mas com os desenhos
      drawParts(t, dt);
      if (fx.face) { if (det && now - (findFace.at || 0) > (low ? 140 : 90)) { findFace.at = now; findFace(); } drawFace(t); } else hint.style.display = 'none';
      if (rec) { const el = now - recT; ring.style.setProperty('--p', Math.min(1, el / MAXMS)); timer.textContent = '0:' + String(Math.floor(el / 1000)).padStart(2, '0'); if (el >= MAXMS) stopRec(); }
    }

    // ── gravação ──
    const mimeOf = () => ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
    function startRec() {
      if (rec || shot || !window.MediaRecorder || !out.captureStream) return false;
      try {
        const st = out.captureStream(30), au = stream && stream.getAudioTracks()[0]; if (au) st.addTrack(au);
        const mime = mimeOf(), chunks = []; rec = new MediaRecorder(st, Object.assign({ videoBitsPerSecond: low ? 1800000 : 2600000 }, mime ? { mimeType: mime } : {}));
        rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = () => { const ms = performance.now() - recT, type = (rec.mimeType || mime || 'video/webm').split(';')[0]; rec = null; root.classList.remove('rec'); if (closed) return; if (ms < 700 || !chunks.length) { NK.toast('Mantém carregado para gravar vídeo.'); return; } const f = new File(chunks, 'nikayia-' + Date.now() + (type === 'video/mp4' ? '.mp4' : '.webm'), { type, lastModified: Date.now() }); f._durMs = Math.round(ms); review(f); };
        rec.start(500); recT = performance.now(); root.classList.add('rec'); NK.tick(14); return true;
      } catch (e) { rec = null; NK.toast('Este aparelho não consegue gravar vídeo aqui. Tira uma fotografia ou escolhe um ficheiro.', 'bad'); return false; }
    }
    function stopRec() { if (rec && rec.state !== 'inactive') { try { rec.stop(); } catch (e) { rec = null; } } }
    function photo() { if (shot || rec) return; NK.tick(10); root.classList.add('snap'); setTimeout(() => root.classList.remove('snap'), 160); out.toBlob(b => { if (!b || closed) return; review(new File([b], 'nikayia-' + Date.now() + '.jpg', { type: 'image/jpeg', lastModified: Date.now() })); }, 'image/jpeg', 0.9); }
    function review(f) {
      shot = f; const url = URL.createObjectURL(f), isV = f.type.startsWith('video/');
      const m = isV ? h('video', { class: 'camv', src: url, playsinline: '', loop: '', autoplay: '' }) : h('img', { class: 'camv', src: url, alt: 'Pré-visualização' });
      const back = () => { URL.revokeObjectURL(url); rev.remove(); shot = null; };
      const rev = h('div', { class: 'camrev' }, m, h('div', { class: 'camrevb' }, NK.btn('Repetir', 'ghost', back), NK.btn(o.useLabel || 'Usar', 'pri', () => { URL.revokeObjectURL(url); close(true); if (o.onDone) o.onDone(f, fx); })));
      root.appendChild(rev); if (isV) m.play().catch(() => {});
    }

    // ── ecrã ──
    const hint = h('div', { class: 'camhint', style: 'display:none' }), timer = h('span', { class: 'camtime' }, '0:00'), name = h('div', { class: 'camname' }, fx.name);
    const ring = h('div', { class: 'camring', 'aria-hidden': 'true' }), strip = h('div', { class: 'camfx', role: 'listbox', 'aria-label': 'Efeitos' });
    const items = FX.map((e, i) => { const b = h('button', { class: 'camfi', type: 'button', role: 'option', 'aria-label': e.name, 'data-i': i }, h('span', null, e.ic)); strip.appendChild(b); return b; });
    let sel = 0, downAt = 0, holdT = null, held = false;
    function pickFx(i, scroll) {
      sel = i; fx = FX[i]; parts.length = 0; name.textContent = fx.name; items.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', String(k === i)); });
      if (scroll !== false) items[i].scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
      if (fx.face && !det) loadFace().then(d => { det = d; }).catch(() => { if (!closed && fx.face) { hint.textContent = 'Este efeito não está disponível neste aparelho.'; hint.style.display = ''; } });
      NK.tick(6);
    }
    // o efeito do centro é o escolhido; tocar nele tira fotografia, manter carregado grava
    let scT = null; strip.addEventListener('scroll', () => { clearTimeout(scT); scT = setTimeout(() => { const mid = strip.scrollLeft + strip.clientWidth / 2; let best = 0, bd = 1e9; items.forEach((b, k) => { const d = Math.abs(b.offsetLeft + b.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = k; } }); if (best !== sel) pickFx(best, false); }, 90); }, { passive: true });
    strip.addEventListener('pointerdown', e => { const b = e.target.closest('.camfi'); if (!b) return; const i = +b.getAttribute('data-i'); if (i !== sel) return; downAt = performance.now(); held = false; holdT = setTimeout(() => { held = startRec(); }, 320); });
    const up = e => { clearTimeout(holdT); const b = e.target.closest && e.target.closest('.camfi'); if (held) { held = false; stopRec(); downAt = 0; return; } if (!b) { downAt = 0; return; } const i = +b.getAttribute('data-i'); if (i !== sel) { pickFx(i); downAt = 0; return; } if (downAt && performance.now() - downAt < 320) photo(); downAt = 0; };
    strip.addEventListener('pointerup', up); strip.addEventListener('pointercancel', () => { clearTimeout(holdT); if (held) { held = false; stopRec(); } downAt = 0; }); strip.addEventListener('contextmenu', e => e.preventDefault());
    const flip = h('button', { class: 'camb', type: 'button', 'aria-label': 'Trocar de câmara', onclick: async () => { if (rec) return; facing = facing === 'user' ? 'environment' : 'user'; face = null; try { await open(); } catch (e) { NK.toast('Não foi possível trocar de câmara.', 'bad'); } } }, NK.icon('flip', 24));
    const gal = o.onGallery ? h('button', { class: 'camb', type: 'button', 'aria-label': 'Escolher da galeria', onclick: () => { close(true); o.onGallery(); } }, NK.icon('img', 24)) : h('span', { class: 'camb' });
    const root = h('div', { class: 'cam', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Câmara com efeitos', 'data-noswipe': '' }, vid, out, ring, hint,
      h('div', { class: 'camtop' }, h('button', { class: 'camb', type: 'button', 'aria-label': 'Fechar câmara', onclick: () => close() }, NK.icon('x', 26)), timer, h('span', { class: 'camb' })),
      h('div', { class: 'cambot' }, h('div', { class: 'camtip' }, 'Toca para fotografia · mantém carregado para vídeo'), strip, h('div', { class: 'camrow' }, gal, name, flip)));
    let layer = null;
    function close(silent) { if (closed) return; closed = true; cancelAnimationFrame(raf); clearTimeout(holdT); try { if (rec && rec.state !== 'inactive') rec.stop(); } catch (e) { /* já parou */ } if (stream) stream.getTracks().forEach(t => t.stop()); vid.srcObject = null; root.remove(); if (layer && layer.release) layer.release(); if (!silent && o.onCancel) o.onCancel(); }
    document.body.appendChild(root); if (NK.backLayer) layer = NK.backLayer(() => close());
    pickFx(0, false); setTimeout(() => { strip.scrollLeft = 0; }, 0);
    open().then(() => { if (!closed) { last = performance.now(); raf = requestAnimationFrame(frame); } }).catch(e => { close(true); NK.toast(e && e.name === 'NotAllowedError' ? 'Para usares os efeitos, autoriza a câmara no browser.' : 'Não foi possível abrir a câmara neste aparelho.', 'bad'); if (o.onFail) o.onFail(); });
    return { close, el: root, pick: i => pickFx(i), fx: FX };
  };
  NK.camFx = FX;
})(window.NK);
