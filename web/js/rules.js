/* Nikayia — regras de monetização (lógica pura, sem I/O).
   Fonte única da verdade: o servidor usa este ficheiro para pagar;
   a app web só o usa em MODO DEMO para simular. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NKRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const HOUR = 3600 * 1000, DAY = 24 * HOUR;

  const DEFAULTS = Object.freeze({
    currency: 'MZN',
    /* Regra de 26 Nov 2026 (12h25, decisão do dono): CADA visualização válida vale 0,05 MZN, desde a primeira.
       Para não gravar um registo por visualização, o servidor lança o dinheiro de 1.000 em 1.000 visualizações (50 MZN)
       e, quando o prazo do conteúdo termina, lança o resto (ver monetization.js). Para quem ganha, conta visualização a visualização:
       o resto ainda não lançado já aparece no saldo pendente. */
    blockViews: 1000,        // visualizações por lançamento
    blockPayout: 50,         // MZN por lançamento = 0,05 MZN por visualização
    perViewPay: true,        // true: o resto do último bloco também é pago (cada visualização conta); false: só blocos completos (regra antiga)
    notifyEvery: 1000,       // aviso "atingiu N visualizações" de 1.000 em 1.000
    legacy: null,            // { before: ms, blockViews, blockPayout }: conteúdos publicados antes desta data mantêm a regra antiga
    windowMs: Object.freeze({ video: 30 * DAY, reel: 30 * DAY, story: 24 * HOUR }),
    nearRatio: 0.7,          // "perto de monetizar" a partir de 70% do bloco
    minDailyBudget: 200,     // MZN/dia mínimo de uma campanha
    maxCampaignDays: 90,
    monthlyPayoutCap: 0      // 0 = sem teto; >0 = teto mensal total de pagamentos (MZN)
  });

  function cfgOf(cfg) { return Object.assign({}, DEFAULTS, cfg || {}, { windowMs: Object.assign({}, DEFAULTS.windowMs, (cfg || {}).windowMs) }); }
  function ts(v) { return v instanceof Date ? v.getTime() : typeof v === 'number' ? v : Date.parse(v); }
  function int(n) { n = Math.floor(Number(n)); return Number.isFinite(n) && n > 0 ? n : 0; }

  function isMonetizableType(type, cfg) { return Object.prototype.hasOwnProperty.call(cfgOf(cfg).windowMs, type); }

  /** Momento em que a janela de monetização fecha (ms epoch). */
  function windowEnd(content, cfg) {
    const c = cfgOf(cfg);
    if (!isMonetizableType(content.type, c)) return null;
    return ts(content.publishedAt) + c.windowMs[content.type];
  }

  /** A janela é [publicação, publicação + duração). No instante exacto do fim já está fechada. */
  function isWindowOpen(content, now, cfg) {
    const end = windowEnd(content, cfg);
    if (end === null) return false;
    const t = ts(now);
    return t >= ts(content.publishedAt) && t < end;
  }

  /** Regra que vale para UM conteúdo: os publicados antes de cfg.legacy.before ficam com a regra antiga até ao fim. */
  function forContent(content, cfg) {
    const c = cfgOf(cfg), l = c.legacy;
    if (l && content && l.before && ts(content.publishedAt) < ts(l.before)) return Object.assign({}, c, { blockViews: l.blockViews, blockPayout: l.blockPayout, perViewPay: false, legacy: null, old: true });
    return c;
  }
  function blocksEarned(views, cfg) { return Math.floor(int(views) / cfgOf(cfg).blockViews); }
  function earnings(views, cfg) { return blocksEarned(views, cfg) * cfgOf(cfg).blockPayout; }

  /** Blocos ainda por creditar, dado quantos já foram pagos. Devolve números de bloco (1, 2, 3…). */
  function newBlocks(paidBlocks, views, cfg) {
    const total = blocksEarned(views, cfg), out = [];
    for (let b = int(paidBlocks) + 1; b <= total; b++) out.push(b);
    return out;
  }

  /** Estado completo de um conteúdo para o dashboard. `monetizableViews` = válidas dentro da janela. */
  function progress(content, now, cfg) {
    const c = forContent(content, cfg), views = int(content.monetizableViews);
    const blocks = blocksEarned(views, c), into = views % c.blockViews;
    const end = windowEnd(content, c), open = isWindowOpen(content, now, c);
    const eligible = content.eligible !== false && isMonetizableType(content.type, c);
    const perView = c.blockPayout / c.blockViews, r2 = n => Math.round(n * 100) / 100;
    const extra = c.perViewPay && eligible ? r2(into * perView) : 0;      // resto do bloco em curso: também é dinheiro de quem publicou
    return {
      blockViews: c.blockViews, blockPayout: c.blockPayout, perView, oldRule: !!c.old, perViewPay: !!c.perViewPay, extra,
      /* "A caminho" (só na regra antiga, por blocos): vale apenas se o bloco fechar dentro do prazo. */
      onWay: !c.perViewPay && eligible && open ? r2(into * perView) : 0,
      type: content.type, views, blocks,
      earned: r2(blocks * c.blockPayout + extra),
      intoBlock: into,
      toNext: c.blockViews - into,
      pct: Math.round((into / c.blockViews) * 1000) / 10,
      nextTarget: (blocks + 1) * c.blockViews,
      windowEnd: end, windowOpen: open,
      msLeft: open ? end - ts(now) : 0,
      eligible,
      near: !c.perViewPay && eligible && open && into / c.blockViews >= c.nearRatio
    };
  }

  /** Custo de campanha. Lança erro com mensagem legível se for inválida. */
  function campaignCost(dailyBudget, days, cfg) {
    const c = cfgOf(cfg), d = Number(dailyBudget), n = Number(days);
    if (!Number.isFinite(d) || d < c.minDailyBudget) throw new Error('O orçamento mínimo é de ' + c.minDailyBudget + ' ' + c.currency + ' por dia.');
    if (!Number.isInteger(n) || n < 1 || n > c.maxCampaignDays) throw new Error('A duração tem de ser entre 1 e ' + c.maxCampaignDays + ' dias.');
    return Math.round(d) * n;
  }

  return { DEFAULTS, HOUR, DAY, cfgOf, forContent, isMonetizableType, windowEnd, isWindowOpen, blocksEarned, earnings, newBlocks, progress, campaignCost };
});
