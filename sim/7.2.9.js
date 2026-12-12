// 7.2.9 Try it: Tukey comparisons.
// The learner drags battery dots, changes the number of batteries per batch, and sees one interval per pair
// (gap ± Tukey margin). The Tukey multiplier is computed exactly from the studentized range distribution.
// A switch shows the narrower one-pair t margin, and a many-labs run counts labs with any false alarm.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const COLS = [C.cyan, C.amber, C.pink], NAMES = ['A', 'B', 'C'], START = [[15, 17, 17, 19], [18, 20, 20, 22], [20, 22, 24, 26]];
  const PAIRS = [[1, 0], [2, 0], [2, 1]], LO = 10, HI = 30, K = 3;
  let n = 4, data = START.map(r => r.slice()), plain = false, labs = 0, tHits = 0, qHits = 0, anim = 0, drag = null, pts = [];

  // exact distributions: t through the incomplete beta function, Tukey's studentized range by integration
  function lgam(x) {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = x, t = x + 5.5, sum = 1.000000000190015; t -= (x + 0.5) * Math.log(t);
    for (const q of c) sum += q / ++y;
    return -t + Math.log(2.5066282746310005 * sum / x);
  }
  function betacf(a, b, x) {
    const T = 1e-300; let c = 1, d = 1 - (a + b) * x / (a + 1); if (Math.abs(d) < T) d = T; d = 1 / d; let f = d;
    for (let m = 1; m <= 300; m++) {
      const m2 = 2 * m; let aa = m * (b - m) * x / ((a - 1 + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < T) d = T; c = 1 + aa / c; if (Math.abs(c) < T) c = T; d = 1 / d; f *= d * c;
      aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + 1 + m2));
      d = 1 + aa * d; if (Math.abs(d) < T) d = T; c = 1 + aa / c; if (Math.abs(c) < T) c = T; d = 1 / d;
      const del = d * c; f *= del; if (Math.abs(del - 1) < 1e-14) break;
    }
    return f;
  }
  function ibeta(x, a, b) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(lgam(a + b) - lgam(a) - lgam(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  const pT2 = (t, v) => ibeta(v / (v + t * t), v / 2, 0.5);
  function Phi(x) {
    const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2);
    const q = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - q : q;
  }
  function simpson(f, a, b, m) { const hh = (b - a) / m; let sum = f(a) + f(b); for (let i = 1; i < m; i++) sum += (i % 2 ? 4 : 2) * f(a + i * hh); return sum * hh / 3; }
  const range = (w, k) => k * simpson(z => Math.exp(-z * z / 2) / 2.5066282746310005 * Math.pow(Phi(z + w) - Phi(z), k - 1), -8, 8, 160);
  function ptukey(q, k, v) {
    const lc = Math.log(2) + v / 2 * Math.log(v / 2) - lgam(v / 2);
    return simpson(x => x <= 0 ? 0 : Math.exp(lc + (v - 1) * Math.log(x) - v * x * x / 2) * range(q * x, k), 0, 1 + 8 / Math.sqrt(2 * v), 240);
  }
  const cache = {};
  function qTukey(k, v) { const key = k + ',' + v; if (cache[key]) return cache[key]; let lo = 1, hi = 20; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (ptukey(m, k, v) < 0.95) lo = m; else hi = m; } return (cache[key] = (lo + hi) / 2); }
  function tCrit(v) { let lo = 0, hi = 100; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (pT2(m, v) > 0.05) lo = m; else hi = m; } return (lo + hi) / 2; }
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };

  function stats(d) {
    const nn = d[0].length, df = K * nn - K, means = d.map(r => r.reduce((a, b) => a + b, 0) / nn);
    const msw = d.reduce((a, r, j) => a + r.reduce((b, v) => b + (v - means[j]) ** 2, 0), 0) / df;
    const se1 = Math.sqrt(msw / nn), q = qTukey(K, df), tc = tCrit(df);
    const mq = q * se1, mt = tc * Math.sqrt(2) * se1;
    return { nn, df, means, msw, se1, q, tc, mq, mt, gaps: PAIRS.map(([i, j]) => means[i] - means[j]) };
  }

  const svg = s('svg', { viewBox: '0 0 700 470', style: 'touch-action:none' });   // dots are dragged up and down
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const modeBtn = btn('', () => { plain = !plain; draw(); });
  const nBtn = btn('', () => { n = n >= 6 ? 3 : n + 1; regen(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: Tukey comparisons'),
    h('p', { class: 'sub' }, 'Each bar is one pair: the gap between two batch means, plus or minus one shared margin. Green bars stay clear of zero. Drag the battery dots and watch the bars move.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, modeBtn, nBtn),
        h('div', { class: 'sim-row' },
          btn('New data (random)', regen, 'go'),
          btn('Run 1,000 equal-batch labs', runLabs),
          btn('Start again', reset))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With the Tukey margin, drag dots until B − A is shown to be real: its bar stays clear of zero.',
      check: st => !st.plain && st.clear[0],
      why: 'The gap is now bigger than the shared margin, so chance alone is a poor explanation, even with all pairs protected.' },
    { text: 'Switch to the plain one-pair margin. Is it narrower or wider than Tukey’s?',
      check: st => st.plain,
      why: 'Narrower: it protects only one pair. Tukey’s margin is wider so that all three pairs stay honest together.' },
    { text: 'Change the batteries per batch to 6. What happens to the Tukey margin?',
      check: st => st.n === 6,
      why: 'It usually shrinks: more batteries make each batch mean wobble less, and the extra degrees of freedom lower the multiplier too. (New random data can also change the within variance.)' },
    { text: 'Run 1,000 labs where all batches are truly equal. How often does at least one pair falsely look real?',
      check: st => st.labs >= 1000,
      why: 'Plain t-tests: about 11% of labs, not 5%. (The rough 1 − 0.95³ ≈ 14% treats the pairs as unrelated, but they share batches.) Tukey: about 5%.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, FS = NARROW ? 1.25 : 1;
  const X0 = 16, X1 = VW - 16, AX = X0 + 30 * FS, PT = 30, PB = 200, IT = 290, ROW = 46;
  let GMAX = 12;   // gap axis; grows so that no interval is cut off
  const LX = X0 + 58 * FS;               // interval panel starts after the pair labels
  svg.setAttribute('viewBox', `0 0 ${VW} 470`);
  const colW = (X1 - AX) / K, cx = j => AX + (j + 0.5) * colW, off = i => (i - (n - 1) / 2) * Math.min(14, colW / (n + 3));
  const yH = v => PB - (v - LO) / (HI - LO) * (PB - PT), hY = y => LO + (PB - y) / (PB - PT) * (HI - LO);
  const gx = g => (LX + X1) / 2 + Math.max(-GMAX, Math.min(GMAX, g)) / GMAX * (X1 - LX) / 2;
  const mono = 'Consolas, monospace', sans = 'Segoe UI, Arial, sans-serif';
  const T = (x, y, str, o = {}) => s('text', { x, y, fill: o.fill || C.muted, 'font-size': (o.fs || 13) * FS, 'text-anchor': o.a || 'start', 'font-family': o.mono ? mono : sans, 'font-weight': o.b ? 700 : null }, str);

  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); let best = null, bd = 24;
    pts.forEach(q => { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = q; } });
    if (best) { drag = best; svg.setPointerCapture(e.pointerId); e.preventDefault(); }
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return;
    const v = Math.max(LO, Math.min(HI, Math.round(hY(toSvg(e).y))));
    if (v !== data[drag.j][drag.i]) { data[drag.j][drag.i] = v; draw(); }
  });
  const stop = () => { drag = null; };
  svg.addEventListener('pointerup', stop); svg.addEventListener('pointercancel', stop);

  function regen() {
    cancelAnimationFrame(anim); drag = null;   // a running lab batch must not mix two batch sizes
    const mus = [17, 20, 23].map(m => m + (Math.random() - 0.5) * 6);
    data = mus.map(mu => Array.from({ length: n }, () => Math.max(LO, Math.min(HI, Math.round(mu + 2 * randn())))));
    labs = tHits = qHits = 0; draw();
  }
  function reset() { cancelAnimationFrame(anim); n = 4; plain = false; data = START.map(r => r.slice()); labs = tHits = qHits = 0; draw(); }
  function runLabs() {
    cancelAnimationFrame(anim); labs = tHits = qHits = 0;
    const step = () => {
      for (let r = 0; r < 50; r++) {
        const st = stats(Array.from({ length: K }, () => Array.from({ length: n }, () => 20 + 2 * randn())));
        const big = Math.max(...st.gaps.map(Math.abs));
        if (big > st.mt) tHits++;
        if (big > st.mq) qHits++;
        labs++;
      }
      draw(); if (labs < 1000) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  function draw() {
    const a = stats(data), M = plain ? a.mt : a.mq, k = []; pts = [];
    GMAX = 12 * Math.ceil(Math.max(12, ...a.gaps.map(g => Math.abs(g) + M)) / 12);
    for (let v = LO; v <= HI; v += 5) k.push(s('line', { x1: AX, x2: X1, y1: yH(v), y2: yH(v), stroke: C.line }), T(AX - 5, yH(v) + 4, v, { a: 'end', mono: 1, fs: 12 }));
    k.push(T(X0, PT - 12, 'hours', { fs: 12 }));
    data.forEach((r, j) => {
      const m = a.means[j];
      k.push(s('line', { x1: cx(j) - colW * 0.3, x2: cx(j) + colW * 0.3, y1: yH(m), y2: yH(m), stroke: COLS[j], 'stroke-width': 3 }));
      r.forEach((v, i) => { const x = cx(j) + off(i), y = yH(v); pts.push({ x, y, i, j }); k.push(s('circle', { cx: x, cy: y, r: 7, fill: COLS[j], stroke: C.bg, 'stroke-width': 2, style: 'cursor:ns-resize' })); });
      k.push(T(cx(j), PB + 22, `${NAMES[j]}: mean ${fmt(Math.round(m * 100) / 100)}`, { a: 'middle', fill: COLS[j], fs: 13 }));
    });
    // one interval per pair
    k.push(T(X0, IT - 30, `gap ± ${M.toFixed(2)} hours (${plain ? 'plain one-pair margin' : 'Tukey margin'})`, { fill: C.ink, fs: 13 }));
    const ib = IT + ROW * 2 + 18;
    k.push(s('line', { x1: gx(0), x2: gx(0), y1: IT - 16, y2: ib, stroke: C.ink, 'stroke-dasharray': '5 4', opacity: .7 }));
    for (let g = -GMAX; g <= GMAX; g += GMAX / 3) k.push(T(gx(g), ib + 18, g, { a: 'middle', mono: 1, fs: 12 }));
    k.push(T(X1, ib + 38, 'gap in hours', { a: 'end', fs: 12 }));
    a.gaps.forEach((g, r) => {
      const y = IT + r * ROW, lo = g - M, hi = g + M, clear = a.msw > 0 && (lo > 0 || hi < 0), col = clear ? C.green : C.violet;
      const [i, j] = PAIRS[r];
      k.push(T(X0, y + 5, `${NAMES[i]} − ${NAMES[j]}`, { fill: C.ink, mono: 1, fs: 14, b: 1 }));
      k.push(s('line', { x1: gx(lo), x2: gx(hi), y1: y, y2: y, stroke: col, 'stroke-width': 6, 'stroke-linecap': 'round', opacity: .8 }));
      k.push(s('circle', { cx: gx(g), cy: y, r: 7, fill: col, stroke: C.bg, 'stroke-width': 2 }));
      if (Math.abs(g) > GMAX) k.push(T(g > 0 ? X1 : LX, y - 10, g > 0 ? '→' : '←', { a: g > 0 ? 'end' : 'start', fill: col }));
    });
    svg.replaceChildren(...k);

    const clear = a.gaps.map(g => a.msw > 0 && (g - M > 0 || g + M < 0));   // no scatter: nothing can be tested
    fbox(box, [
      `${a.nn} per batch · within variance ${fmt(a.msw)} · df = ${a.df}`,
      `wobble of one mean = √(${fmt(a.msw)} ÷ ${a.nn}) = ${a.se1.toFixed(2)}`,
      [`Tukey margin = ${a.q.toFixed(2)} × ${a.se1.toFixed(2)} = ${a.mq.toFixed(2)}`, plain ? C.muted : C.amber],
      [`plain margin = ${a.tc.toFixed(2)} × √2 × ${a.se1.toFixed(2)} = ${a.mt.toFixed(2)}`, plain ? C.amber : C.muted],
      ...a.gaps.map((g, r) => [`${NAMES[PAIRS[r][0]]} − ${NAMES[PAIRS[r][1]]} = ${fmt(Math.round(g * 100) / 100)}: ${(g - M).toFixed(2)} to ${(g + M).toFixed(2)} ${clear[r] ? 'clear of 0' : 'crosses 0'}`, clear[r] ? C.green : C.violet]),
      labs ? [`equal-batch labs with a false alarm: plain ${tHits} of ${labs} (${Math.round(tHits / labs * 100)}%) · Tukey ${qHits} (${Math.round(qHits / labs * 100)}%)`, C.cyan] : ['equal-batch labs: none yet', C.muted]]);
    const nc = clear.filter(Boolean).length;
    note.textContent = a.msw === 0 ? 'Every dot sits on its batch mean, so there is no wobble to measure. Move a dot.'
      : nc === 0 ? 'Every bar crosses zero: this test cannot tell any pair apart. That does not prove the batches are equal.'
      : `${nc} pair${nc > 1 ? 's' : ''} shown to differ. A bar that crosses zero does not prove two batches are equal.`;
    modeBtn.textContent = plain ? 'Margin: plain one-pair t' : 'Margin: Tukey (all pairs)';
    nBtn.textContent = `Batteries per batch: ${n}`;
    chal.update({ plain, clear, n, labs });
  }
  draw();
  return () => cancelAnimationFrame(anim);
}
