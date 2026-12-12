// 7.2.3 Try it: Welch's t-test.
// Two separate batches on one hours line. The learner drags dots, adds or removes batteries, widens or narrows
// a batch, and sees each batch's wobble piece, the standard error of the gap, t, Welch's degrees of freedom,
// and the exact p-value on the t curve.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const A0 = [15, 17, 17, 19], C0 = [20, 22, 24, 26], LO = 8, HI = 32;
  let g = { A: A0.slice(), C: C0.slice() };

  const svg = s('svg', { viewBox: '0 0 700 530', style: 'touch-action:pan-y' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const rowFor = key => h('div', { class: 'sim-row', style: { alignItems: 'center' } },
    h('span', { style: { color: key === 'A' ? C.cyan : C.pink, fontWeight: 700, minWidth: '4.5rem' } }, `Batch ${key}`),
    btn('+ battery', () => { const a = g[key]; if (a.length < 10) { a.push(snap(mean(a) + randn() * Math.max(1, Math.sqrt(vari(a))))); draw(); } }),
    btn('− battery', () => { if (g[key].length > 2) { g[key].pop(); draw(); } }),
    btn('wider', () => scale(key, 1.25)),
    btn('narrower', () => scale(key, 0.8)));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: two batches, two spreads'),
    h('p', { class: 'sub' }, 'Batch A (blue) and batch C (pink) are different batteries. Drag the dots, or change each batch. Each batch keeps its own spread in the standard error.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, rowFor('A'), rowFor('C'),
        h('div', { class: 'sim-row' },
          btn('New data', newData, 'go'),
          btn('Start again', () => { g = { A: A0.slice(), C: C0.slice() }; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  // STATS
  const mean = a => a.reduce((p, q) => p + q, 0) / a.length;
  const vari = a => { if (a.every(v => v === a[0])) return 0; const m = mean(a); return a.reduce((p, q) => p + (q - m) ** 2, 0) / (a.length - 1); };
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const snap = v => Math.max(LO, Math.min(HI, Math.round(v * 10) / 10));
  function scale(key, f) { const m = mean(g[key]); g[key] = g[key].map(v => snap(m + (v - m) * f)); draw(); }
  function lgam(x) {
    const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgam(1 - x);
    x -= 1; let a = c[0]; const t = x + 7.5;
    for (let i = 1; i < 9; i++) a += c[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  function bcf(a, b, x) {
    const T = 1e-300; let c = 1, d = 1 - (a + b) * x / (a + 1); if (Math.abs(d) < T) d = T; d = 1 / d; let f = d;
    for (let m = 1; m <= 400; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((a - 1 + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < T) d = T; c = 1 + aa / c; if (Math.abs(c) < T) c = T; d = 1 / d; f *= d * c;
      aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + 1 + m2));
      d = 1 + aa * d; if (Math.abs(d) < T) d = T; c = 1 + aa / c; if (Math.abs(c) < T) c = T; d = 1 / d;
      const del = d * c; f *= del; if (Math.abs(del - 1) < 1e-15) break;
    }
    return f;
  }
  function ibeta(x, a, b) {   // regularized incomplete beta
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(lgam(a + b) - lgam(a) - lgam(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * bcf(a, b, x) / a : 1 - bt * bcf(b, a, 1 - x) / b;
  }
  const tP2 = (t, v) => ibeta(v / (v + t * t), v / 2, 0.5);      // exact two-sided p-value of t
  const tPdf = (t, v) => Math.exp(lgam((v + 1) / 2) - lgam(v / 2) - 0.5 * Math.log(v * Math.PI) - (v + 1) / 2 * Math.log(1 + t * t / v));
  function tCrit(v) { let lo = 0, hi = 100; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (tP2(m, v) > 0.05) lo = m; else hi = m; } return (lo + hi) / 2; }
  const neg = v => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
  const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
  const fmtp = p => p < 0.001 ? '< 0.001' : '= ' + (p.toFixed(3) === '0.050' ? p.toFixed(4) : p.toFixed(3));   // includes the sign: 'p < 0.001' or 'p = 0.035'
  const hrs = v => Number.isInteger(v) ? String(v) : v.toFixed(1);

  function newData() {
    const mA = 15 + Math.random() * 5, mC = mA + Math.random() * 6, sA = 0.8 + Math.random() * 1.5, sC = 0.8 + Math.random() * 3;
    g = { A: g.A.map(() => snap(Math.round((mA + randn() * sA) * 2) / 2)), C: g.C.map(() => snap(Math.round((mC + randn() * sC) * 2) / 2)) };
    draw();
  }

  function stats() {
    const nA = g.A.length, nC = g.C.length, mA = mean(g.A), mC = mean(g.C), vA = vari(g.A), vC = vari(g.C);
    const a = vA / nA, c = vC / nC, se = Math.sqrt(a + c), gap = mC - mA;
    const t = se > 0 ? gap / se : null, df = se > 0 ? (a + c) ** 2 / (a * a / (nA - 1) + c * c / (nC - 1)) : null;
    return { nA, nC, mA, mC, vA, vC, a, c, se, gap, t, df, p: t == null ? null : tP2(t, df), crit: df == null ? null : tCrit(df) };
  }

  const chal = challenges(ch, [
    { text: 'Keep 4 batteries in each batch and make batch C’s spread match batch A’s, so Welch’s degrees of freedom reach 6.',
      check: st => st.nA === 4 && st.nC === 4 && st.df != null && Math.abs(st.df - 6) < 0.05,
      why: 'Right: with equal spreads and sizes, Welch’s count is the full 4 + 4 − 2 = 6. Different spreads pull it lower.' },
    { text: 'Drag the batches closer until the p-value rises above 0.05.',
      check: st => st.p != null && st.p >= 0.05,
      why: 'Yes: a smaller gap, in the same wobble, is easy to get by luck.' },
    { text: 'Give batch C 10 batteries while A keeps 4. Which wobble piece shrinks, A’s or C’s?',
      check: st => st.nA === 4 && st.nC === 10,
      why: 'C’s piece is now its variance ÷ 10, so it usually shrinks (new batteries can change the variance a little). A’s piece stays, so A’s small group is most of the wobble.' },
    { text: 'Make t negative: move batch A to the right of batch C.',
      check: st => st.t != null && st.t < 0,
      why: 'The gap is C’s mean minus A’s mean, so t is negative when A is higher. The p-value looks at both sides.' },
  ]);

  // GEOMETRY (phone: a narrower drawing keeps the labels big)
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 22, X1 = VW - 22, LA = 110, LC = 210, CB = 470, CH = 135;
  svg.setAttribute('viewBox', `0 0 ${VW} 530`);
  const hx = v => X0 + (v - LO) / (HI - LO) * (X1 - X0);
  const tx = v => X0 + (v + 6) / 12 * (X1 - X0);
  const ty = d => CB - CH * d / 0.3989;
  const mono = { 'font-family': 'Consolas, monospace', 'text-anchor': 'middle' };

  // drag a battery along its lane
  let drag = null;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (p.y > LC + 12) return;
    const key = p.y < (LA + LC) / 2 + 8 ? 'A' : 'C';
    let best = -1, bd = 30;
    g[key].forEach((v, i) => { const d = Math.abs(hx(v) - p.x); if (d < bd) { bd = d; best = i; } });
    if (best < 0) return;
    drag = { key, i: best }; svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return;
    const v = Math.max(LO, Math.min(HI, Math.round((LO + (toSvg(e).x - X0) / (X1 - X0) * (HI - LO)) * 2) / 2));
    if (v !== g[drag.key][drag.i]) { g[drag.key][drag.i] = v; draw(); }
  });
  const stop = () => { drag = null; };
  svg.addEventListener('pointerup', stop); svg.addEventListener('pointercancel', stop);

  function curve(fn, lo, hi) {
    let d = ''; for (let i = 0; i <= 120; i++) { const v = lo + (hi - lo) * i / 120; d += (i ? ' L' : 'M') + `${tx(v).toFixed(1)},${ty(fn(v)).toFixed(1)}`; }
    return d;
  }
  function area(fn, lo, hi) {
    lo = Math.max(-6, lo); hi = Math.min(6, hi); if (hi <= lo) return '';
    return curve(fn, lo, hi) + ` L${tx(hi)},${CB} L${tx(lo)},${CB} Z`;
  }

  function draw() {
    const st = stats(), k = [], R = 8 * F;
    k.push(s('text', { x: X0, y: 22, fill: C.ink, 'font-size': 14 * F }, 'Battery life (hours) · drag the dots'));
    [['A', LA, C.cyan, st.mA], ['C', LC, C.pink, st.mC]].forEach(([key, y, col, m]) => {
      k.push(s('line', { x1: X0, x2: X1, y1: y, y2: y, stroke: key === 'C' ? C.muted : C.line, 'stroke-width': 2 }),
        s('text', { x: X0, y: y - 56 * F + 12, fill: col, 'font-size': 14 * F, 'font-weight': 700, 'font-family': 'Consolas, monospace' }, `batch ${key} · mean ${m.toFixed(2)}`),
        s('line', { x1: hx(m), x2: hx(m), y1: y - 44 * F + 6, y2: y + 6, stroke: col, 'stroke-width': 3, 'stroke-dasharray': '5 4' }));
      const seen = {}, tall = Math.max(...g[key].map(v => g[key].filter(w => w === v).length));
      const step = Math.min(2 * R + 2, Math.max(4, (44 * F - 2 * R - 6) / Math.max(1, tall - 1)));   // tall stacks squeeze, so they stay in their lane
      g[key].forEach((v, i) => {
        const j = seen[v] = (seen[v] || 0) + 1;
        k.push(s('circle', { cx: hx(v), cy: y - R - 2 - (j - 1) * step, r: R, fill: col,
          stroke: drag && drag.key === key && drag.i === i ? C.ink : 'none', 'stroke-width': 2 }));
      });
    });
    for (let v = LO; v <= HI; v += 4) k.push(s('text', { x: hx(v), y: LC + 20 * F, fill: C.muted, 'font-size': 13 * F, ...mono }, v));

    // the t curve
    if (st.t == null) {
      k.push(s('text', { x: (X0 + X1) / 2, y: CB - CH / 2, fill: C.pink, 'font-size': 14 * F, 'text-anchor': 'middle' }, 'Both batches have spread 0: no t.'));
    } else {
      k.push(s('text', { x: X0, y: CB - CH - 36, fill: C.ink, 'font-size': 14 * F }, `t curve, df ≈ ${st.df.toFixed(1)} · p ${fmtp(st.p)}`));
      const f = v => tPdf(v, st.df), a = Math.abs(st.t);
      k.push(s('path', { d: area(f, -6, 6), fill: C.cyan, 'fill-opacity': .1 }),
        s('path', { d: area(f, -6, -a), fill: C.violet, 'fill-opacity': .8 }), s('path', { d: area(f, a, 6), fill: C.violet, 'fill-opacity': .8 }),
        s('path', { d: curve(f, -6, 6), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }),
        s('line', { x1: X0, x2: X1, y1: CB, y2: CB, stroke: C.muted, 'stroke-width': 2 }));
      for (let v = -6; v <= 6; v += 2) k.push(s('text', { x: tx(v), y: CB + 18 * F, fill: C.muted, 'font-size': 13 * F, ...mono }, v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0'));
      const tc = Math.max(-6, Math.min(6, st.t)), top = CB - CH - 4;
      k.push(s('line', { x1: tx(tc), x2: tx(tc), y1: CB, y2: top, stroke: C.green, 'stroke-width': 3 }),
        s('text', { x: Math.max(X0 + 55 * F, Math.min(X1 - 55 * F, tx(tc))), y: top - 6, fill: C.green, 'font-size': 15 * F, 'font-weight': 700, ...mono },
          `t = ${neg(st.t)}` + (a > 6 ? (st.t > 0 ? ' →' : ' ←') : '')));
      [-st.crit, st.crit].forEach(c => {
        if (Math.abs(c) > 6) return;
        const y = CB - CH * 0.5;
        k.push(s('line', { x1: tx(c), x2: tx(c), y1: CB, y2: y, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '6 5' }),
          s('text', { x: tx(c), y: y - 6, fill: C.amber, 'font-size': 13 * F, 'font-weight': 700, stroke: C.card, 'stroke-width': 5, 'paint-order': 'stroke', ...mono }, sg(c)));
      });
      k.push(s('text', { x: (X0 + X1) / 2, y: CB + 42 * F, fill: C.muted, 'font-size': 12 * F, 'text-anchor': 'middle' }, 'violet = p-value · amber = 5% cut-offs'));
    }
    svg.replaceChildren(...k);

    const lines = [[`A: variance ${st.vA.toFixed(2)} ÷ ${st.nA} = ${st.a.toFixed(2)}`, C.cyan],
      [`C: variance ${st.vC.toFixed(2)} ÷ ${st.nC} = ${st.c.toFixed(2)}`, C.pink],
      `gap = ${st.mC.toFixed(2)} − ${st.mA.toFixed(2)} = ${neg(st.gap)}`,
      `SE of gap = √(${st.a.toFixed(2)} + ${st.c.toFixed(2)}) ≈ ${st.se.toFixed(2)}`];
    if (st.t != null) lines.push([`t = ${neg(st.gap)} ÷ ${st.se.toFixed(2)} ≈ ${neg(st.t)}`, C.green],
      `Welch df ≈ ${st.df.toFixed(2)} · 5% cut-off ±${st.crit.toFixed(2)}`,
      [`p ${fmtp(st.p)} ${st.p < 0.05 ? '< 0.05 → the true means likely differ' : '≥ 0.05 → chance can explain the gap'}`, st.p < 0.05 ? C.green : C.muted]);
    fbox(box, lines);
    note.textContent = st.t == null ? 'Drag a dot: the batches need some spread.'
      : `Each batch adds its own wobble piece: variance ÷ size. ${st.a > st.c ? 'Batch A' : 'Batch C'} adds more wobble right now. Welch’s df is at most ${st.nA + st.nC - 2}, and gets smaller when one batch’s piece is much bigger than the other’s.`;
    chal.update(st);
  }
  draw();
}
