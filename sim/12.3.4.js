// 12.3.4 Try it: K-fold cross-validation. Six bikes (age, price in $100s), three models
// (straight line, gently bending curve, bendy curve). Each fold takes a turn as the hidden test group.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, challenges } = kit;
  const AGE = [1, 2, 3, 4, 5, 6], START = [10, 6, 8, 7, 3, 5];
  const MODELS = [['straight line', 1, C.cyan], ['gentle curve', 2, C.amber], ['bendy curve', 3, C.violet]];
  let price = START.slice(), K = 3, fold = 0, seen = new Set([0]), newCount = 0;

  // least squares polynomial (x centred for stability)
  function polyfit(xs, ys, d) {
    const xm = xs.reduce((a, b) => a + b, 0) / xs.length, n = d + 1;
    const A = Array.from({ length: n }, () => Array(n + 1).fill(0));
    xs.forEach((x, i) => { const u = x - xm; for (let r = 0; r < n; r++) { for (let c = 0; c < n; c++) A[r][c] += u ** (r + c); A[r][n] += ys[i] * u ** r; } });
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let q = c; q <= n; q++) A[r][q] -= f * A[c][q]; }
    }
    const co = A.map((row, r) => row[n] / row[r]);
    return x => co.reduce((t, c, r) => t + c * (x - xm) ** r, 0);
  }
  const foldIdx = f => AGE.map((_, i) => i).filter(i => Math.floor(i / (6 / K)) === f);
  function fitFold(f) {
    const te = foldIdx(f), tr = AGE.map((_, i) => i).filter(i => !te.includes(i));
    return MODELS.map(([, d]) => {
      const g = polyfit(tr.map(i => AGE[i]), tr.map(i => price[i]), d);
      return { g, te, score: te.reduce((t, i) => t + (g(AGE[i]) - price[i]) ** 2, 0) / te.length };
    });
  }

  const svg = s('svg', { viewBox: '0 0 700 380' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const kb = { 3: btn('K = 3 folds', () => setK(3)), 6: btn('K = 6 folds', () => setK(6)) };
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: give every bike a turn'),
    h('p', { class: 'sub' }, 'Pink rings are the hidden test bikes; white dots are the bikes each model learns from. Drag a dot up or down to change its price ($100s).'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...MODELS.map(([n, , c]) => pill(n, c))),
        h('div', { class: 'sim-row' }, btn('Next fold ›', () => { fold = (fold + 1) % K; seen.add(fold); draw(); }, 'go'), kb[3], kb[6]),
        h('div', { class: 'sim-row' },
          btn('New data (random)', () => { price = AGE.map(a => Math.max(1, Math.min(12, Math.round(10.5 - 0.9 * a + (Math.random() * 4 - 2))))); if (chal.index === 3) newCount++; draw(); }),
          btn('Start again', () => { price = START.slice(); setK(3); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));
  function setK(k) { K = k; fold = 0; seen = new Set([0]); draw(); }

  const chal = challenges(ch, [
    { text: 'Press “Next fold” until every bike has had a turn in the test group.',
      check: st => st.seen === st.K, why: 'Every fold was hidden once, so every bike helped to test the models.' },
    { text: 'Drag prices so that the gentle curve gets the smallest mean score.',
      check: st => st.best === 1, why: 'When the prices really bend, the curve can predict hidden bikes better than the line.' },
    { text: 'Switch to K = 6 and step through the folds. Now each model learns from 5 bikes.',
      check: st => st.K === 6 && st.seen === 6, why: 'More folds means more bikes to learn from each time, and every bike is still tested once.' },
    { text: 'Press “New data” three times. Is the straight line always the winner?',
      check: st => st.newCount >= 3, why: 'Often, but not always. With few bikes the curves swing at the ends; cross-validation tells us which model wins on this data.' },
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

  const f1 = v => (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-US') : v.toFixed(1));
  function draw() {
    const k = [], fs = 13 * F, cur = fitFold(fold), te = cur[0].te;
    k.push(s('defs', {}, s('clipPath', { id: 'cv-clip' }, s('rect', { x: X0, y: YT, width: X1 - X0, height: YB - YT }))));
    for (const p of [0, 5, 10]) k.push(s('line', { x1: X0, x2: X1, y1: yOf(p), y2: yOf(p), stroke: C.line }),
      s('text', { x: X0 - 8, y: yOf(p) + 5, fill: C.muted, 'font-size': fs, 'text-anchor': 'end', 'font-family': 'Consolas' }, p));
    te.forEach(i => k.push(s('rect', { x: xOf(AGE[i]) - (X1 - X0) / 12, y: YT, width: (X1 - X0) / 6, height: YB - YT, fill: C.pink, 'fill-opacity': .07 })));
    cur.forEach(({ g }, m) => {
      const pts = []; for (let a = 0.5; a <= 6.5001; a += 0.05) pts.push(`${xOf(a).toFixed(1)},${Math.max(-2000, Math.min(2000, yOf(g(a)))).toFixed(1)}`);
      k.push(s('polyline', { points: pts.join(' '), fill: 'none', stroke: MODELS[m][2], 'stroke-width': 3, 'clip-path': 'url(#cv-clip)' }));
    });
    AGE.forEach((a, i) => {
      const hid = te.includes(i);
      k.push(s('circle', { cx: xOf(a), cy: yOf(price[i]), r: 9, fill: hid ? C.bg : C.ink, stroke: hid ? C.pink : C.ink, 'stroke-width': 3 }),
        s('text', { x: xOf(a), y: YB + 22, fill: hid ? C.pink : C.muted, 'font-size': fs, 'text-anchor': 'middle', 'font-family': 'Consolas' }, NARROW ? a : `${a} yr`));
    });
    k.push(s('text', { x: X1, y: VH - 4, fill: C.muted, 'font-size': fs, 'text-anchor': 'end', 'font-family': 'Segoe UI, Arial' }, 'age (years)'));
    svg.replaceChildren(...k);

    const all = Array.from({ length: K }, (_, f) => fitFold(f));
    const means = MODELS.map((_, m) => all.reduce((t, r) => t + r[m].score, 0) / K);
    const best = means.indexOf(Math.min(...means));
    fbox(box, [[`fold ${fold + 1} of ${K}: bikes ${te.map(i => i + 1).join(', ')} hidden`, C.pink],
      ...MODELS.map(([n, , c], m) => [`${n}: ${f1(cur[m].score)}`, c]),
      'score = mean squared error',
      ['CV score = sum of fold scores ÷ K', C.ink],
      ...MODELS.map(([n, , c], m) => [`${n}: ${all.map(r => f1(r[m].score)).join(' + ')} → ÷${K} = ${f1(means[m])}`, c]),
      [`smallest: ${MODELS[best][0]}`, C.green]]);
    note.textContent = `Fold ${fold + 1}: each model chose its shape from the white bikes only, then predicted the hidden pink bikes.`;
    for (const [key, b] of Object.entries(kb)) b.className = 'sim-btn ' + (+key === K ? 'go' : '');
    chal.update({ seen: seen.size, K, best, newCount });
  }
  draw();
  return () => {};
}
