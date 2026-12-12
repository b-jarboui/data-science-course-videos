// 7.2.4 Try it: pooled t-test.
// Two separate batches on one hours line. The learner drags dots, changes sizes and spreads, and watches
// the squared distances poured into one pot, the pooled variance sitting between the two batch variances,
// and the pooled t-test next to Welch's (exact p-values), including the trap of unequal sizes and spreads.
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
    h('h2', {}, 'Try it: pool the spreads into one pot'),
    h('p', { class: 'sub' }, 'Batch A (blue) and batch C (pink) are different batteries. Drag the dots, or change each batch. Watch the squared distances fill one pot, and compare the pooled test with Welch’s.'),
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
    const sqA = g.A.map(v => (v - mA) ** 2), sqC = g.C.map(v => (v - mC) ** 2);
    const ssA = sqA.reduce((p, q) => p + q, 0), ssC = sqC.reduce((p, q) => p + q, 0), dfP = nA + nC - 2, vp = (ssA + ssC) / dfP;
    const gap = mC - mA, seP = Math.sqrt(vp / nA + vp / nC), tP = seP > 0 ? gap / seP : null;
    const a = vA / nA, c = vC / nC, seW = Math.sqrt(a + c), tW = seW > 0 ? gap / seW : null;
    const dfW = seW > 0 ? (a + c) ** 2 / (a * a / (nA - 1) + c * c / (nC - 1)) : null;
    return { nA, nC, mA, mC, vA, vC, sqA, sqC, ssA, ssC, dfP, vp, gap, seP, tP, pP: tP == null ? null : tP2(tP, dfP),
      seW, tW, dfW, pW: tW == null ? null : tP2(tW, dfW) };
  }

  const chal = challenges(ch, [
    { text: 'Keep 4 batteries in each batch and make the two spreads about equal. Where does the pooled variance sit now?',
      check: st => st.nA === 4 && st.nC === 4 && Math.abs(st.vA - st.vC) < 0.15,
      why: 'On top of both: when the spreads match, pooling changes little, but it uses all 8 batteries for one steadier estimate.' },
    { text: 'Give batch C 10 batteries while A keeps 4. Do the pooled t and Welch’s t still match?',
      check: st => st.nA === 4 && st.nC === 10 && st.tP != null && st.tW != null && Math.abs(st.tP - st.tW) > 0.005,
      why: 'No: with different sizes and different spreads they split. Batch C’s 9 degrees of freedom now outweigh A’s 3 in the pot.' },
    { text: 'The trap: make the pooled p fall below 0.05 while Welch’s p stays above 0.05. Hint: a small, wide batch A and a big, narrow batch C.',
      check: st => st.pP != null && st.pW != null && st.pP < 0.05 && st.pW >= 0.05,
      why: 'Exactly: the big narrow batch swamps the pot, so the small batch’s wobble is badly underrated and the pooled p-value is far too small.' },
  ]);

  // GEOMETRY (phone: a narrower drawing keeps the labels big)
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 22, X1 = VW - 22, LA = 110, LC = 210, PY = 290, VY = 425, H = Math.round(VY + 96 * F);
  svg.setAttribute('viewBox', `0 0 ${VW} ${H}`);
  const hx = v => X0 + (v - LO) / (HI - LO) * (X1 - X0);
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

    // the pot: every squared distance from its own batch mean, side by side
    const f1 = v => v.toFixed(1), ss = st.ssA + st.ssC, sc = (X1 - X0) / Math.max(30, ss);
    k.push(s('text', { x: X0, y: PY - 12, fill: C.ink, 'font-size': 14 * F }, 'The pot of squared distances'));
    let x = X0;
    [[st.sqA, C.cyan], [st.sqC, C.pink]].forEach(([sq, col]) => sq.forEach(v => {
      if (v > 0) k.push(s('rect', { x, y: PY, width: v * sc, height: 26, fill: col, 'fill-opacity': .85, stroke: C.card, 'stroke-width': 1.5 }));
      x += v * sc;
    }));
    k.push(s('rect', { x: X0, y: PY, width: X1 - X0, height: 26, fill: 'none', stroke: C.line }),
      s('text', { x: X0, y: PY + 26 + 20 * F, 'font-size': 14 * F, 'font-family': 'Consolas, monospace', fill: C.ink },
        s('tspan', { fill: C.cyan }, `A ${f1(st.ssA)}`), ' + ', s('tspan', { fill: C.pink }, `C ${f1(st.ssC)}`),
        ` = ${f1(ss)} → ÷ ${st.dfP} ≈ `, s('tspan', { fill: C.amber, 'font-weight': 700 }, st.vp.toFixed(2))));

    // the three variances on one scale: pooled sits between A and C
    const vmax = Math.max(4, st.vA, st.vC) * 1.12, vx = v => X0 + v / vmax * (X1 - X0), cl = v => Math.max(X0 + 62 * F, Math.min(X1 - 62 * F, v));
    k.push(s('line', { x1: X0, x2: X1, y1: VY, y2: VY, stroke: C.muted, 'stroke-width': 2 }));
    [[st.vA, C.cyan, `A ${st.vA.toFixed(2)}`, VY - 14], [st.vC, C.pink, `C ${st.vC.toFixed(2)}`, VY - 14 - 22 * F],
     [st.vp, C.amber, `pooled ${st.vp.toFixed(2)}`, VY + 26 * F]].forEach(([v, col, lab, y]) => {
      k.push(s('line', { x1: vx(v), x2: vx(v), y1: VY, y2: y < VY ? y + 4 : VY + 8 * F, stroke: col, 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }),
        s('circle', { cx: vx(v), cy: VY, r: 7, fill: col }),
        s('text', { x: cl(vx(v)), y, fill: col, 'font-size': 14 * F, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': 'Consolas, monospace' }, lab));
    });

    // the two verdicts
    const res = (lab, t, df, p, y, col) => k.push(s('text', { x: X0, y, fill: col, 'font-size': 14 * F, 'font-weight': 700, 'font-family': 'Consolas, monospace' },
      t == null ? `${lab}: spread 0, no t` : `${lab}: t = ${neg(t)}, df ${Number.isInteger(df) ? df : df.toFixed(1)}, p ${fmtp(p)}`));
    res('pooled', st.tP, st.dfP, st.pP, VY + 56 * F, C.amber);
    res('Welch ', st.tW, st.dfW, st.pW, VY + 78 * F, C.muted);
    svg.replaceChildren(...k);

    const lines = [`gap = ${st.mC.toFixed(2)} − ${st.mA.toFixed(2)} = ${neg(st.gap)}`,
      [`pooled variance = ${f1(ss)} ÷ (${st.nA - 1} + ${st.nC - 1}) ≈ ${st.vp.toFixed(2)}`, C.amber],
      `SE = √(${st.vp.toFixed(2)}/${st.nA} + ${st.vp.toFixed(2)}/${st.nC}) ≈ ${st.seP.toFixed(2)}`];
    if (st.tP != null) lines.push([`pooled t = ${neg(st.gap)} ÷ ${st.seP.toFixed(2)} ≈ ${neg(st.tP)}`, C.green],
      `df = ${st.dfP} · p ${fmtp(st.pP)} ${st.pP < 0.05 ? '< 0.05' : '≥ 0.05'}`);
    if (st.tW != null) lines.push([`Welch: SE ${st.seW.toFixed(2)}, t = ${neg(st.tW)}, df ≈ ${st.dfW.toFixed(2)}, p ${fmtp(st.pW)}`, C.muted]);
    fbox(box, lines);
    note.textContent = st.tP == null ? 'Drag a dot: the batches need some spread.'
      : st.pP < 0.05 && st.pW != null && st.pW >= 0.05 ? 'The two tests disagree: pooling assumes one shared spread, and these batches spread very differently. Without a good reason to share the spread, Welch is safer.'
      : st.nA === st.nC ? 'Equal sizes: the pooled t equals Welch’s t. The degrees of freedom may differ.'
      : 'Different sizes: the bigger batch has more weight in the pot, so the two t values can split apart.';
    chal.update(st);
  }
  draw();
}
