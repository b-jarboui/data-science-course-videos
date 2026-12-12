// 12.3.6 Try it: hyperparameters (degree, penalty weight) are chosen before learning;
// the fitted parameters (coefficients) are learned from the bikes. Tune with 3-fold cross-validation.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const AGE = [1, 2, 3, 4, 5, 6], START = [10, 6, 8, 7, 3, 5], DEG = [1, 2, 5], PEN = [0, 1, 4];
  let price = START.slice(), deg = 2, pen = 1, random = false, changed = false;

  // ridge fit on scaled age u = (age - 3.5) / 2.5; the penalty does not touch the starting number
  function fit(idx, d, lam) {
    const n = d + 1, A = Array.from({ length: n }, () => Array(n + 1).fill(0));
    idx.forEach(i => { const u = (AGE[i] - 3.5) / 2.5; for (let r = 0; r < n; r++) { for (let c = 0; c < n; c++) A[r][c] += u ** (r + c); A[r][n] += price[i] * u ** r; } });
    for (let r = 1; r < n; r++) A[r][r] += Math.max(lam, 1e-7);
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let q = c; q <= n; q++) A[r][q] -= f * A[c][q]; }
    }
    const co = A.map((row, r) => row[n] / row[r]);
    return { co, g: a => co.reduce((t, c, r) => t + c * ((a - 3.5) / 2.5) ** r, 0) };
  }
  const ALL = [0, 1, 2, 3, 4, 5];
  const mse = (g, idx) => idx.reduce((t, i) => t + (g(AGE[i]) - price[i]) ** 2, 0) / idx.length;
  function cv(d, lam) {
    let t = 0;
    for (let f = 0; f < 3; f++) { const te = [2 * f, 2 * f + 1], tr = ALL.filter(i => !te.includes(i)); t += mse(fit(tr, d, lam).g, te); }
    return t / 3;
  }

  const svg = s('svg', { viewBox: '0 0 700 360' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const db = {}, pb = {};
  DEG.forEach(d => { db[d] = btn(`Degree ${d}`, () => { deg = d; changed = true; draw(); }); });
  PEN.forEach(p => { pb[p] = btn(`Penalty ${p}`, () => { pen = p; changed = true; draw(); }); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: choose the settings, let the model learn the numbers'),
    h('p', { class: 'sub' }, 'You choose the degree and the penalty weight (hyperparameters). The model then fits its curve to the six bikes and learns its coefficients (fitted parameters). Drag a dot to change a price ($100s).'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...DEG.map(d => db[d])),
        h('div', { class: 'sim-row' }, ...PEN.map(p => pb[p])),
        h('div', { class: 'sim-row' },
          btn('New data (random)', () => { price = AGE.map(a => Math.max(1, Math.min(12, Math.round(10.5 - 0.9 * a + Math.random() * 4 - 2)))); random = true; changed = false; draw(); }),
          btn('Start again', () => { price = START.slice(); deg = 2; pen = 1; random = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'On the lesson’s bikes, choose degree 1 and penalty 0. Read the fitted parameters.',
      check: st => st.deg === 1 && st.pen === 0 && st.lesson, why: 'Predicted price = 10 − 1 × age. You chose the settings; the model learned 10 and −1 from the bikes.' },
    { text: 'Find the settings with the smallest training error.',
      check: st => st.train < 1e-6, why: 'Degree 5 with no penalty bends through all six bikes. A perfect fit on training bikes is not a promise for new bikes.' },
    { text: 'Now find the settings with the smallest validation score.',
      check: st => st.isBest, why: 'Tuning means choosing the hyperparameters by their score on hidden bikes, not on the bikes the model learned from.' },
    { text: 'Press “New data” and find the best settings again.',
      check: st => st.random && st.changed && st.isBest, why: 'The best settings depend on the data, so we tune again with cross-validation every time.' },
  ]);

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.1 : 1, VH = 372;
  const X0 = 44, X1 = VW - 16, YT = 16, YB = 320, PMIN = -2, PMAX = 13;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const xOf = a => X0 + (X1 - X0) * (a - 0.5) / 6, yOf = p => YB - (YB - YT) * (p - PMIN) / (PMAX - PMIN);
  let drag = -1;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e), i = Math.round((p.x - X0) / (X1 - X0) * 6 + 0.5) - 1;
    if (i < 0 || i > 5) return; drag = i; svg.setPointerCapture(e.pointerId); move(e);
  });
  const move = e => {
    if (drag < 0) return;
    const p = toSvg(e), v = Math.max(0, Math.min(12, Math.round((PMIN + (YB - p.y) / (YB - YT) * (PMAX - PMIN)) * 2) / 2));
    if (v !== price[drag]) { price[drag] = v; draw(); }
  };
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerup', () => { drag = -1; });

  const f2 = v => (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-US') : fmt(Math.round(v * 100) / 100));
  function draw() {
    const k = [], fs = 13 * F, m = fit(ALL, deg, pen);
    k.push(s('defs', {}, s('clipPath', { id: 'hp-clip' }, s('rect', { x: X0, y: YT, width: X1 - X0, height: YB - YT }))));
    for (const p of [0, 5, 10]) k.push(s('line', { x1: X0, x2: X1, y1: yOf(p), y2: yOf(p), stroke: C.line }),
      s('text', { x: X0 - 8, y: yOf(p) + 5, fill: C.muted, 'font-size': fs, 'text-anchor': 'end', 'font-family': 'Consolas' }, p));
    const pts = []; for (let a = 0.5; a <= 6.5001; a += 0.05) pts.push(`${xOf(a).toFixed(1)},${Math.max(-2000, Math.min(2000, yOf(m.g(a)))).toFixed(1)}`);
    k.push(s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 3, 'clip-path': 'url(#hp-clip)' }));
    AGE.forEach((a, i) => k.push(s('circle', { cx: xOf(a), cy: yOf(price[i]), r: 9, fill: C.cyan }),
      s('text', { x: xOf(a), y: YB + 22, fill: C.muted, 'font-size': fs, 'text-anchor': 'middle', 'font-family': 'Consolas' }, NARROW ? a : `${a} yr`)));
    k.push(s('text', { x: X1, y: VH - 4, fill: C.muted, 'font-size': fs, 'text-anchor': 'end', 'font-family': 'Segoe UI, Arial' }, 'age (years)'));
    svg.replaceChildren(...k);

    const train = mse(m.g, ALL), table = DEG.map(d => PEN.map(p => cv(d, p)));
    const bestV = Math.min(...table.flat()), cur = table[DEG.indexOf(deg)][PEN.indexOf(pen)];
    const params = deg === 1
      ? [`predicted price = ${f2(m.co[0] - m.co[1] / 2.5 * 3.5)} ${m.co[1] < 0 ? '−' : '+'} ${f2(Math.abs(m.co[1] / 2.5))} × age`, `coefficients: ${f2(m.co[0] - m.co[1] / 2.5 * 3.5)} and ${f2(m.co[1] / 2.5)}`]
      : [`${m.co.length} coefficients: ${m.co.map(f2).join(', ')}`];
    fbox(box, [[`you choose: degree ${deg}, penalty ${pen}`, C.violet],
      ['model learns (fitted parameters):', C.amber], ...params.map(t => [t, C.amber]),
      `training error = ${f2(train)}`,
      [`validation score = ${f2(cur)}`, cur === bestV ? C.green : C.ink],
      ['validation (penalty 0 | 1 | 4):', C.muted],
      ...DEG.map((d, r) => [`degree ${d}: ${table[r].map(v => f2(v)).join(' | ')}`, table[r].includes(bestV) ? C.green : C.muted])]);
    note.textContent = deg === 5 && pen === 0 ? 'Lots of freedom: the curve bends through every bike. Look at its validation score before trusting it.'
      : 'The validation score comes from 3-fold cross-validation: the model never sees the bikes it is tested on.';
    for (const [key, b] of Object.entries(db)) b.className = 'sim-btn ' + (+key === deg ? 'go' : '');
    for (const [key, b] of Object.entries(pb)) b.className = 'sim-btn ' + (+key === pen ? 'go' : '');
    chal.update({ deg, pen, lesson: price.join() === START.join(), train, isBest: cur === bestV, random, changed });
  }
  draw();
  return () => {};
}
