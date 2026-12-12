// 7.2.7 Try it: one-way ANOVA.
// The learner drags the twelve battery dots (three batches), watches the between-batch and within-batch
// mean squares and F = between ÷ within update live, sees F on the F curve with 2 and 9 degrees of freedom
// (exact p-value), and runs many "all batches equal" labs to see how often F passes the 5% cut by luck.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const COLS = [C.cyan, C.amber, C.pink], NAMES = ['A', 'B', 'C'], START = [[15, 17, 17, 19], [18, 20, 20, 22], [20, 22, 24, 26]];
  const LO = 10, HI = 30, K = 3, N = 4, D1 = K - 1, D2 = K * N - K;
  let data = START.map(r => r.slice()), nullF = [], anim = 0, drag = null, pts = [];

  // exact F distribution: upper tail through the regularized incomplete beta function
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
  const pF = (f, d1, d2) => f <= 0 ? 1 : f === Infinity ? 0 : ibeta(d2 / (d2 + d1 * f), d2 / 2, d1 / 2);
  const fpdf = (x, d1, d2) => x <= 0 ? (d1 === 2 ? 1 : 0) : Math.exp(lgam((d1 + d2) / 2) - lgam(d1 / 2) - lgam(d2 / 2) + d1 / 2 * Math.log(d1 / d2) + (d1 / 2 - 1) * Math.log(x) - (d1 + d2) / 2 * Math.log(1 + d1 * x / d2));
  function fCrit(d1, d2) { let lo = 0, hi = 1000; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (pF(m, d1, d2) > 0.05) lo = m; else hi = m; } return (lo + hi) / 2; }
  const CUT = fCrit(D1, D2);
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const fmtp = p => p < 0.001 ? '< 0.001' : '= ' + (p.toFixed(3) === '0.050' ? p.toFixed(4) : p.toFixed(3));   // includes the sign: 'p < 0.001' or 'p = 0.035'
  const f2 = x => x == null ? 'cannot be worked out' : x === Infinity ? '∞' : x.toFixed(2);

  function anova(d) {
    const means = d.map(r => r.reduce((a, b) => a + b, 0) / N), grand = means.reduce((a, b) => a + b, 0) / K;
    const ssb = N * means.reduce((a, m) => a + (m - grand) ** 2, 0);
    const ssw = d.reduce((a, r, j) => a + r.reduce((b, v) => b + (v - means[j]) ** 2, 0), 0);
    const msb = ssb / D1, msw = ssw / D2, F = msw > 0 ? msb / msw : (msb > 0 ? Infinity : null);   // 0 ÷ 0: no F
    return { means, grand, ssb, ssw, msb, msw, F, p: F == null ? null : pF(F, D1, D2) };
  }

  const svg = s('svg', { viewBox: '0 0 700 520', style: 'touch-action:none' });   // dots are dragged up and down
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: one-way ANOVA'),
    h('p', { class: 'sub' }, 'Drag any battery dot up or down. Watch the spread between the batch means (violet) and the spread inside each batch (green). F divides one by the other.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('New data (random)', fresh, 'go'),
          btn('Run 1,000 labs where all batches are equal', runNull),
          btn('Start again', reset))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Drag the dots until F is below the 5% cut (about 4.26).',
      check: st => st.F != null && st.F < CUT,
      why: 'Below the cut, gaps this size between the means are easy to get by normal scatter, so we cannot say the batches differ.' },
    { text: 'Make all three batch means equal. What is F?',
      check: st => st.ssb === 0 && st.F === 0,
      why: 'F is 0: the mean lines sit on top of each other, so the between-batch spread is zero.' },
    { text: 'Keep the means at 17, 20 and 23, but make F smaller than 4.26.',
      check: st => st.means.join() === '17,20,23' && st.F != null && st.F < CUT,
      why: 'Same gaps between the means, but more scatter inside the batches: the within mean square grows, so the same gaps no longer stand out.' },
    { text: 'Run 1,000 labs where all batches are truly equal. About what share of F values pass the 5% cut?',
      check: st => st.nullN >= 1000,
      why: 'About 5 in 100: when the batches are truly equal, F usually sits near 1, and only 5% of F values pass the cut by luck.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, FS = NARROW ? 1.25 : 1;
  const X0 = 16, X1 = VW - 16, AX = X0 + 30 * FS, PT = 30, PB = 262, FT = 345, FB = 468, FMAX = 12;
  svg.setAttribute('viewBox', `0 0 ${VW} 520`);
  const colW = (X1 - AX) / K, cx = j => AX + (j + 0.5) * colW, off = i => (i - 1.5) * Math.min(18, colW / 6);
  const yH = v => PB - (v - LO) / (HI - LO) * (PB - PT), hY = y => LO + (PB - y) / (PB - PT) * (HI - LO);
  const fx = f => AX + Math.min(f, FMAX) / FMAX * (X1 - AX), fy = d => FB - Math.min(d, 1.1) / 1.1 * (FB - FT);
  const mono = 'Consolas, monospace', sans = 'Segoe UI, Arial, sans-serif';
  const T = (x, y, str, o = {}) => s('text', { x, y, fill: o.fill || C.muted, 'font-size': (o.fs || 13) * FS, 'text-anchor': o.a || 'start', 'font-family': o.mono ? mono : sans, 'font-weight': o.b ? 700 : null }, str);

  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); let best = null, bd = 26;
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

  function fresh() {
    data = Array.from({ length: K }, () => { const mu = 15 + Math.random() * 10; return Array.from({ length: N }, () => Math.max(LO, Math.min(HI, Math.round(mu + 2 * randn())))); });
    draw();
  }
  function reset() { cancelAnimationFrame(anim); data = START.map(r => r.slice()); nullF = []; draw(); }
  function runNull() {
    cancelAnimationFrame(anim); nullF = [];
    const step = () => {
      for (let r = 0; r < 50; r++) nullF.push(anova(Array.from({ length: K }, () => Array.from({ length: N }, () => 20 + 2 * randn()))).F);
      draw(); if (nullF.length < 1000) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  function draw() {
    const a = anova(data), k = []; pts = [];
    // hours axis
    for (let v = LO; v <= HI; v += 5) k.push(s('line', { x1: AX, x2: X1, y1: yH(v), y2: yH(v), stroke: C.line }), T(AX - 5, yH(v) + 4, v, { a: 'end', mono: 1, fs: 12 }));
    k.push(T(X0, PT - 12, 'hours', { fs: 12 }));
    k.push(s('line', { x1: AX, x2: X1, y1: yH(a.grand), y2: yH(a.grand), stroke: C.ink, 'stroke-dasharray': '6 5', opacity: .6 }));
    k.push(T(X1, PT - 12, `dashed line: grand mean ${fmt(a.grand)}`, { a: 'end', fill: C.ink, fs: 12 }));
    data.forEach((r, j) => {
      const m = a.means[j], bx = cx(j) - colW * 0.36;
      k.push(s('line', { x1: bx, x2: bx, y1: yH(a.grand), y2: yH(m), stroke: C.violet, 'stroke-width': 6, 'stroke-linecap': 'round' }));
      r.forEach((v, i) => k.push(s('line', { x1: cx(j) + off(i), x2: cx(j) + off(i), y1: yH(v), y2: yH(m), stroke: C.green, 'stroke-width': 2, opacity: .7 })));
      k.push(s('line', { x1: cx(j) - colW * 0.26, x2: cx(j) + colW * 0.26, y1: yH(m), y2: yH(m), stroke: COLS[j], 'stroke-width': 3 }));
      r.forEach((v, i) => { const x = cx(j) + off(i), y = yH(v); pts.push({ x, y, i, j }); k.push(s('circle', { cx: x, cy: y, r: 8, fill: COLS[j], stroke: C.bg, 'stroke-width': 2, style: 'cursor:ns-resize' })); });
      k.push(T(cx(j), PB + 22, NARROW ? `${NAMES[j]}: mean ${fmt(m)}` : `Batch ${NAMES[j]} · mean ${fmt(m)}`, { a: 'middle', fill: COLS[j], fs: NARROW ? 12 : 13 }));
    });
    // the F curve with 2 and 9 degrees of freedom
    const cut = fx(CUT);
    let area = '';
    if (a.F != null && a.F < FMAX) { area = `M${fx(a.F)},${FB}`; for (let i = 0; i <= 60; i++) { const f = a.F + (FMAX - a.F) * i / 60; area += ` L${fx(f)},${fy(fpdf(f, D1, D2))}`; } area += ` L${fx(FMAX)},${FB} Z`; }
    if (area) k.push(s('path', { d: area, fill: C.pink, opacity: .35 }));
    if (nullF.length) {
      const bins = new Array(24).fill(0); nullF.forEach(f => { if (f < FMAX) bins[Math.floor(f / 0.5)]++; });
      bins.forEach((c, b) => c && k.push(s('rect', { x: fx(b * 0.5) + 1, width: fx(0.5) - fx(0) - 2, y: fy(c / nullF.length / 0.5), height: FB - fy(c / nullF.length / 0.5), fill: C.cyan, opacity: .35 })));
    }
    k.push(s('polyline', { points: Array.from({ length: 121 }, (_, i) => `${fx(i / 10)},${fy(fpdf(i / 10, D1, D2))}`).join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 3 }));
    k.push(s('line', { x1: AX, x2: X1, y1: FB, y2: FB, stroke: C.muted }));
    for (let f = 0; f <= FMAX; f += 2) k.push(T(fx(f), FB + 17, f, { a: 'middle', mono: 1, fs: 12 }));
    k.push(s('line', { x1: cut, x2: cut, y1: FT + 10, y2: FB, stroke: C.muted, 'stroke-dasharray': '4 4' }), T(cut + 4, FT + 22, `5% cut ${CUT.toFixed(2)}`, { fs: 12 }));
    const fxx = fx(a.F), far = a.F >= FMAX;
    if (a.F != null) k.push(s('line', { x1: fxx, x2: fxx, y1: FT - 6, y2: FB, stroke: C.pink, 'stroke-width': 3 }));
    if (a.F != null) k.push(T(far ? X1 : fxx > X1 - 90 * FS ? fxx - 4 : fxx + 4, FT - 10, `F = ${f2(a.F)}${far ? ' →' : ''}`, { a: far || fxx > X1 - 90 * FS ? 'end' : 'start', fill: C.pink, b: 1, fs: 14 }));
    k.push(T(AX, FB + 38, 'amber: F curve, 2 and 9 df' + (nullF.length ? ' · cyan: your labs' : ''), { fs: 12 }));
    svg.replaceChildren(...k);

    const beyond = nullF.filter(f => f > CUT).length;
    fbox(box, [
      `grand mean = ${fmt(a.grand)}`,
      [`between: SS = ${fmt(a.ssb)}, df = 2, MS = ${fmt(a.msb)}`, C.violet],
      [`within:  SS = ${fmt(a.ssw)}, df = 9, MS = ${fmt(a.msw)}`, C.green],
      [`F = ${fmt(a.msb)} ÷ ${fmt(a.msw)} = ${f2(a.F)}`, C.pink],
      a.p == null ? `p-value: cannot be worked out   (5% cut = ${CUT.toFixed(2)})` : `p-value ${fmtp(a.p)}   (5% cut = ${CUT.toFixed(2)})`,
      nullF.length ? [`equal-batch labs: ${beyond} of ${nullF.length} beyond the cut (${Math.round(beyond / nullF.length * 100)}%)`, C.cyan] : ['equal-batch labs: none yet', C.muted]]);
    note.textContent = a.msw === 0 ? 'Every dot sits on its batch mean: there is no scatter inside the batches, so F cannot be measured fairly. Move a dot.'
      : a.F > CUT ? 'F is beyond the 5% cut: at least one batch likely differs. ANOVA does not say which one.'
      : 'F is below the 5% cut: the gaps between the means are no bigger than normal scatter allows, so there is not enough evidence that the batches differ.';
    chal.update({ F: a.F, ssb: Math.round(a.ssb * 1e9) / 1e9, means: a.means.map(m => Math.round(m * 100) / 100), nullN: nullF.length });
  }
  draw();
  return () => cancelAnimationFrame(anim);
}
