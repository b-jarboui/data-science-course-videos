// 7.2.8 Try it: planned contrasts.
// The learner sets a weight for each batch (or picks a ready question), drags the battery dots, and sees
// the contrast (sum of weight × mean), its standard error from the ANOVA within-batch variance, t with 9 df
// and the exact two-sided p-value. A many-labs run shows why the question must be written before looking.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const COLS = [C.cyan, C.amber, C.pink], NAMES = ['A', 'B', 'C'], START = [[15, 17, 17, 19], [18, 20, 20, 22], [20, 22, 24, 26]];
  const LO = 10, HI = 30, K = 3, N = 4, DF = K * N - K;
  let data = START.map(r => r.slice()), w = [-0.5, -0.5, 1], labs = 0, planHits = 0, peekHits = 0, anim = 0, drag = null, pts = [];

  // exact t distribution through the regularized incomplete beta function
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
  const pT2 = (t, v) => !isFinite(t) ? 0 : ibeta(v / (v + t * t), v / 2, 0.5);
  const tpdf = (t, v) => Math.exp(lgam((v + 1) / 2) - lgam(v / 2) - (v + 1) / 2 * Math.log(1 + t * t / v)) / Math.sqrt(v * Math.PI);
  function tCrit(v) { let lo = 0, hi = 100; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (pT2(m, v) > 0.05) lo = m; else hi = m; } return (lo + hi) / 2; }
  const TC = tCrit(DF);
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const fmtp = p => p < 0.001 ? '< 0.001' : '= ' + (p.toFixed(3) === '0.050' ? p.toFixed(4) : p.toFixed(3));   // includes the sign: 'p < 0.001' or 'p = 0.035'
  const wf = x => { const a = Math.abs(x), wh = Math.floor(a), half = a - wh > 0 ? '½' : ''; return x === 0 ? '0' : (x < 0 ? '−' : '+') + (wh ? wh : '') + half; };
  function stats(d, ww) {
    const means = d.map(r => r.reduce((a, b) => a + b, 0) / N);
    const msw = d.reduce((a, r, j) => a + r.reduce((b, v) => b + (v - means[j]) ** 2, 0), 0) / DF;
    const sum = ww.reduce((a, b) => a + b, 0), L = ww.reduce((a, x, j) => a + x * means[j], 0);
    const q = ww.reduce((a, x) => a + x * x / N, 0), se = Math.sqrt(q * msw);
    const t = se > 0 ? L / se : null;   // no scatter inside the batches: t cannot be worked out
    return { means, msw, sum, L, q, se, t, p: t == null ? null : pT2(Math.abs(t), DF), ok: sum === 0 && q > 0 && se > 0, contrast: sum === 0 && q > 0 };
  }

  const svg = s('svg', { viewBox: '0 0 700 480', style: 'touch-action:none' });   // dots are dragged up and down
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const wLab = [0, 1, 2].map(j => h('span', { style: { minWidth: '3.2rem', textAlign: 'center', font: '700 1.1rem Consolas, monospace', color: COLS[j] } }));
  const wRow = j => h('div', { class: 'sim-row', style: { alignItems: 'center' } },
    h('span', { style: { color: COLS[j], minWidth: '6.5rem' } }, `Batch ${NAMES[j]} weight`),
    btn('−', () => setW(j, -0.5)), wLab[j], btn('+', () => setW(j, 0.5)));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: planned contrasts'),
    h('p', { class: 'sub' }, 'A contrast is a recipe of weights, one per batch, that add up to zero. Set the weights, drag battery dots, and see if the planned comparison is more than chance.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        wRow(0), wRow(1), wRow(2),
        h('div', { class: 'sim-row' },
          btn('C vs old supplier (A, B)', () => preset([-0.5, -0.5, 1])),
          btn('C vs A', () => preset([-1, 0, 1])),
          btn('B vs A', () => preset([-1, 1, 0]))),
        h('div', { class: 'sim-row' },
          btn('New data (random)', fresh, 'go'),
          btn('Run 1,000 equal-batch labs', runLabs),
          btn('Start again', reset))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Set the weights to compare batch C with batch A only.',
      check: st => (st.w.join() === '-1,0,1' || st.w.join() === '1,0,-1'),
      why: 'Weights −1, 0, +1 add to zero. B gets 0, so it does not count; the contrast is C’s mean minus A’s mean.' },
    { text: 'Write the weights for “B against the average of A and C”.',
      check: st => st.w[1] !== 0 && st.w[0] === st.w[2] && st.w[1] === -2 * st.w[0],
      why: 'For example −½, +1, −½. With the lesson’s data the contrast is 20 − 20 = 0: B sits exactly halfway between A and C.' },
    { text: 'Keep the weights −½, −½, +1 and drag dots until the contrast is no longer significant (p above 0.05).',
      check: st => st.w.join() === '-0.5,-0.5,1' && st.ok && st.p > 0.05,
      why: 'A smaller contrast, or more scatter inside the batches, makes t smaller, so the gap could be chance.' },
    { text: 'Run 1,000 labs where all batches are truly equal. Compare the false alarms: planned contrast, or the biggest gap picked after looking?',
      check: st => st.labs >= 1000,
      why: 'The planned contrast gives about 5 false alarms in 100. Picking the biggest gap after looking gives about twice as many (around 11 in 100), while still claiming 5%.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, FS = NARROW ? 1.25 : 1;
  const X0 = 16, X1 = VW - 16, AX = X0 + 30 * FS, PT = 30, PB = 240, TT = 330, TB = 440, TMAX = 6;
  svg.setAttribute('viewBox', `0 0 ${VW} 480`);
  const colW = (X1 - AX) / K, cx = j => AX + (j + 0.5) * colW, off = i => (i - 1.5) * Math.min(16, colW / 7);
  const yH = v => PB - (v - LO) / (HI - LO) * (PB - PT), hY = y => LO + (PB - y) / (PB - PT) * (HI - LO);
  const tx = t => (AX + X1) / 2 + Math.max(-TMAX, Math.min(TMAX, t)) / TMAX * (X1 - AX) / 2, ty = d => TB - d / 0.42 * (TB - TT);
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

  function setW(j, d) { w[j] = Math.max(-2, Math.min(2, w[j] + d)); draw(); }
  function preset(ww) { w = ww.slice(); draw(); }
  function fresh() {
    data = Array.from({ length: K }, () => { const mu = 15 + Math.random() * 10; return Array.from({ length: N }, () => Math.max(LO, Math.min(HI, Math.round(mu + 2 * randn())))); });
    draw();
  }
  function reset() { cancelAnimationFrame(anim); data = START.map(r => r.slice()); w = [-0.5, -0.5, 1]; labs = planHits = peekHits = 0; draw(); }
  function runLabs() {
    cancelAnimationFrame(anim); labs = planHits = peekHits = 0;
    const step = () => {
      for (let r = 0; r < 50; r++) {
        const d = Array.from({ length: K }, () => Array.from({ length: N }, () => 20 + 2 * randn()));
        const st = stats(d, [-0.5, -0.5, 1]); if (st.p < 0.05) planHits++;
        const m = st.means, gap = Math.max(m[0], m[1], m[2]) - Math.min(m[0], m[1], m[2]);
        if (pT2(gap / Math.sqrt(st.msw * 2 / N), DF) < 0.05) peekHits++;
        labs++;
      }
      draw(); if (labs < 1000) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  function draw() {
    const a = stats(data, w), k = []; pts = [];
    for (let v = LO; v <= HI; v += 5) k.push(s('line', { x1: AX, x2: X1, y1: yH(v), y2: yH(v), stroke: C.line }), T(AX - 5, yH(v) + 4, v, { a: 'end', mono: 1, fs: 12 }));
    k.push(T(X0, PT - 12, 'hours', { fs: 12 }));
    data.forEach((r, j) => {
      const m = a.means[j];
      k.push(s('line', { x1: cx(j) - colW * 0.3, x2: cx(j) + colW * 0.3, y1: yH(m), y2: yH(m), stroke: COLS[j], 'stroke-width': 3 }));
      r.forEach((v, i) => { const x = cx(j) + off(i), y = yH(v); pts.push({ x, y, i, j }); k.push(s('circle', { cx: x, cy: y, r: 8, fill: COLS[j], stroke: C.bg, 'stroke-width': 2, style: 'cursor:ns-resize' })); });
      k.push(T(cx(j), PB + 22, `${NAMES[j]}: mean ${fmt(m)}`, { a: 'middle', fill: COLS[j], fs: 13 }));
      k.push(T(cx(j), PB + 48, `weight ${wf(w[j])}`, { a: 'middle', fill: w[j] === 0 ? C.muted : C.ink, b: 1, fs: 14, mono: 1 }));
    });
    // t curve with 9 df, two tails beyond ±|t|
    const at = Math.abs(a.t), tail = (lo, hi) => { let d = `M${tx(lo)},${TB}`; for (let i = 0; i <= 40; i++) { const t = lo + (hi - lo) * i / 40; d += ` L${tx(t)},${ty(tpdf(t, DF))}`; } return d + ` L${tx(hi)},${TB} Z`; };
    if (a.ok && at < TMAX) k.push(s('path', { d: tail(at, TMAX), fill: C.pink, opacity: .35 }), s('path', { d: tail(-TMAX, -at), fill: C.pink, opacity: .35 }));
    k.push(s('polyline', { points: Array.from({ length: 121 }, (_, i) => { const t = -TMAX + i * 0.1; return `${tx(t)},${ty(tpdf(t, DF))}`; }).join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 3 }));
    k.push(s('line', { x1: AX, x2: X1, y1: TB, y2: TB, stroke: C.muted }));
    for (let t = -6; t <= 6; t += 2) k.push(T(tx(t), TB + 17, t, { a: 'middle', mono: 1, fs: 12 }));
    [-TC, TC].forEach(c => k.push(s('line', { x1: tx(c), x2: tx(c), y1: TT + 20, y2: TB, stroke: C.muted, 'stroke-dasharray': '4 4' })));
    k.push(T(tx(-TC) - 4, TT + 18, `±${TC.toFixed(2)}`, { a: 'end', fs: 12 }));
    if (a.ok) {
      const x = tx(a.t), far = at >= TMAX, right = a.t >= 0;
      k.push(s('line', { x1: x, x2: x, y1: TT - 8, y2: TB, stroke: C.pink, 'stroke-width': 3 }));
      k.push(T(right ? Math.min(x, X1) - 4 : x + 4, TT - 12, `t = ${isFinite(a.t) ? a.t.toFixed(2) : '∞'}${far ? (right ? ' →' : '') : ''}`, { a: right ? 'end' : 'start', fill: C.pink, b: 1, fs: 14 }));
    }
    k.push(T(AX, TB + 36, 'amber: t curve with 9 df', { fs: 12 }));
    svg.replaceChildren(...k);

    const lines = [
      [`weights ${w.map(wf).join(', ')}  add to ${fmt(a.sum)}`, a.sum === 0 ? C.green : C.pink],
      `contrast = ${w.map((x, j) => `${wf(x)}×${fmt(a.means[j])}`).join(' ')}`,
      [`         = ${fmt(a.L)} hours`, C.ink],
      `SE = √(${String(+a.q.toFixed(4))} × ${fmt(a.msw)}) ≈ ${a.se.toFixed(2)}   (within variance ${fmt(a.msw)})`];
    if (a.ok) lines.push([`t = ${fmt(a.L)} ÷ ${a.se.toFixed(2)} ≈ ${a.t.toFixed(2)}, df = 9`, C.pink], `p-value ${fmtp(a.p)}`);
    else lines.push([a.sum !== 0 ? 'weights must add to zero: not a contrast yet' : a.q === 0 ? 'all weights are zero: no question asked' : 'no scatter inside the batches: t cannot be worked out', C.pink]);
    lines.push(labs ? [`equal-batch labs: planned ${planHits} of ${labs} (${Math.round(planHits / labs * 100)}%) · biggest gap after looking ${peekHits} (${Math.round(peekHits / labs * 100)}%)`, C.cyan] : ['equal-batch labs: none yet', C.muted]);
    fbox(box, lines);
    note.textContent = !a.contrast ? (a.sum !== 0 ? 'If all batches were equal, these weights would not give zero. Change a weight so they add up to zero.' : 'Give some batches a weight.')
      : a.se === 0 ? 'Every dot sits on its batch mean: there is no scatter to measure the wobble. Move a dot.'
      : a.p < 0.05 ? 'p is below 0.05: this planned comparison stands out. A gap this big would be rare if the batches were equal.'
      : 'p is 0.05 or more: not enough evidence. This gap could easily be chance.';
    for (let j = 0; j < 3; j++) wLab[j].textContent = wf(w[j]);
    chal.update({ w: w.slice(), ok: a.ok, p: a.p, labs });
  }
  draw();
  return () => cancelAnimationFrame(anim);
}
