// 15.2.4 Try it: state values. Run deliveries from a starting cell and watch the mean return settle.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const MOVES = { A: { right: 'B', down: 'C' }, B: { left: 'A', down: 'D' }, C: { right: 'D' } };
  const POS = { A: [0, 0], B: [1, 0], C: [0, 1], D: [1, 1] };
  const f4 = x => String(+x.toFixed(4));
  let start = 'A', pAr = 0.5, pBd = 0.5, returns = [], means = [], last = null, timer = null;
  let lessonReplay = false;

  const grid = s('svg', { viewBox: '0 0 380 300', role: 'img', 'aria-label': 'Warehouse cells' });
  const curve = s('svg', { viewBox: '0 0 380 200', role: 'img', 'aria-label': 'Mean return after each delivery' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), ch = h('div');
  const slA = h('input', { type: 'range', min: 0, max: 100, step: 10, value: 50, 'aria-label': 'Chance A moves right' });
  const slB = h('input', { type: 'range', min: 0, max: 100, step: 10, value: 50, 'aria-label': 'Chance B moves down' });
  const lbA = h('span', {}), lbB = h('span', {});
  const playB = btn('Play', toggle);

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: how good is each cell?'),
    h('p', { class: 'sub' }, 'Pick a starting cell, then run deliveries. Each delivery gives a discounted return. The mean of many returns is our estimate of the state value.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, grid,
        h('div', { class: 'sim-row' }, btn('Start in A', () => pick('A')), btn('Start in B', () => pick('B')), btn('Start in C', () => pick('C'))),
        h('div', { class: 'sim-row' }, btn('Run 1 delivery', () => run(1), 'go'), btn('Run 10', () => run(10)), btn('Run 100', () => run(100)), playB),
        h('div', { class: 'sim-row' }, btn('Lesson: four deliveries from A', lesson), btn('New deliveries (clear)', clear)),
        h('div', { class: 'sim-row' }, h('label', {}, 'In A, chance of moving right ', slA, ' ', lbA)),
        h('div', { class: 'sim-row' }, h('label', {}, 'In B, chance of moving down ', slB, ' ', lbB)), note),
      h('div', {}, h('div', { class: 'sim-card' }, box, curve), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Start in C and run a few deliveries. Does the mean ever change?',
      check: st => st.start === 'C' && st.n >= 3, why: 'No. From C the cart always moves right and earns ten at once, so every return is 10.' },
    { text: 'Press “Lesson: four deliveries from A”. What is the mean after four deliveries?',
      check: st => st.lessonReplay && st.n === 4, why: '5 + 5 + 1.25 + 5 = 16.25, and 16.25 ÷ 4 = 4.0625.' },
    { text: 'With the lesson policy (50% and 50%), run at least 1000 deliveries from A. How close does the mean get to 4?',
      check: st => st.start === 'A' && st.n >= 1000 && st.def, why: 'With many returns the mean settles near 4, the exact state value of A.' },
    { text: 'Change the policy so that the state value of B becomes 10.',
      check: st => Math.abs(st.vB - 10) < 1e-9, why: 'If B always moves down, every delivery from B earns ten on the first move. A new policy gives new state values.' },
  ]);

  function exact() {
    const vA = (5 * pAr * pBd + 5 * (1 - pAr)) / (1 - 0.25 * pAr * (1 - pBd));
    return { A: vA, B: pBd * 10 + (1 - pBd) * 0.5 * vA, C: 10, D: 0 };
  }
  function delivery(from) {
    let cell = from, k = 0; const path = [from];
    while (cell !== 'D' && k < 200) {
      const m = MOVES[cell];
      let next;
      if (cell === 'A') next = Math.random() < pAr ? m.right : m.down;
      else if (cell === 'B') next = Math.random() < pBd ? m.down : m.left;
      else next = m.right;
      k++; path.push(next); cell = next;
    }
    return path;
  }
  const value = path => path.at(-1) === 'D' ? 10 * 0.5 ** (path.length - 2) : 0;   // no dock reached within 200 moves: no reward
  function add(path) { last = path; const n = returns.length, prev = n ? means[n - 1] : 0; returns.push(value(path)); means.push((prev * n + value(path)) / (n + 1)); }
  function run(n) { if (lessonReplay) { lessonReplay = false; } for (let i = 0; i < n; i++) add(delivery(start)); draw(); }
  function pick(c) { pause(); start = c; returns = []; means = []; last = null; lessonReplay = false; draw(); }
  function clear() { pick(start); }
  function lesson() {
    pause(); start = 'A'; pAr = 0.5; pBd = 0.5; slA.value = 50; slB.value = 50; returns = []; means = [];
    [['A', 'B', 'D'], ['A', 'B', 'D'], ['A', 'B', 'A', 'C', 'D'], ['A', 'B', 'D']].forEach(add);
    lessonReplay = true; draw();
  }
  function pause() { clearInterval(timer); timer = null; playB.textContent = 'Play'; }
  function toggle() {
    if (timer) return pause();
    playB.textContent = 'Pause';
    timer = setInterval(() => { if (returns.length >= 5000) return pause(); run(10); }, 120);
  }
  const onSlide = () => { pAr = +slA.value / 100; pBd = +slB.value / 100; pick(start); };
  slA.addEventListener('input', onSlide); slB.addEventListener('input', onSlide);

  const T = (x, y, t, fill = C.ink, size = 15, anchor = 'middle', w = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': w, 'font-family': 'Consolas, monospace' }, t);
  const X0 = 40, Y0 = 20, S = 130;
  const ctr = c => [X0 + S * POS[c][0] + S / 2, Y0 + S * POS[c][1] + S / 2];

  grid.addEventListener('pointerdown', e => {
    const p = grid.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(grid.getScreenCTM().inverse());
    const c = Object.keys(POS).find(k => Math.abs(q.x - ctr(k)[0]) < S / 2 && Math.abs(q.y - ctr(k)[1]) < S / 2);
    if (c && c !== 'D') pick(c);
  });

  function drawGrid(v) {
    const k = [];
    for (const c of 'ABCD') {
      const [x, y] = [X0 + S * POS[c][0], Y0 + S * POS[c][1]], sel = c === start;
      k.push(s('rect', { x: x + 3, y: y + 3, width: S - 6, height: S - 6, rx: 10, fill: c === 'D' ? '#163a2a' : C.card,
        stroke: sel ? C.amber : C.line, 'stroke-width': sel ? 3 : 1.5 }));
      k.push(T(x + 18, y + 28, c, C.ink, 18, 'start', 700));
      if (c === 'D') k.push(T(x + S / 2, y + 62, 'dock', C.green, 15));
      k.push(T(x + S / 2, y + 100, 'value ' + f4(v[c]), c === 'D' ? C.green : C.cyan, 15, 'middle', 700));
    }
    if (last) {
      for (let i = 1; i < last.length; i++) {
        const [x1, y1] = ctr(last[i - 1]), [x2, y2] = ctr(last[i]);
        const off = (i % 3 - 1) * 9;
        k.push(s('line', { x1: x1 + off, y1: y1 + off, x2: x2 + off, y2: y2 + off, stroke: C.amber, 'stroke-width': 3, 'stroke-opacity': .8 }));
      }
    }
    k.push(T(X0, 292, 'Discount 0.5 · dock reward 10', C.muted, 13, 'start'));
    grid.replaceChildren(...k);
  }
  function drawCurve(v) {
    const L = 48, R = 365, TOP = 32, B = 160, n = means.length, max = Math.max(10, n);
    const x = i => L + (R - L) * i / max, y = val => B - (B - TOP) * val / 10;
    const k = [T(L, 14, 'Mean return', C.ink, 14, 'start'), T(R, 192, 'Deliveries', C.muted, 13, 'end')];
    for (let g = 0; g <= 10; g += 2.5) k.push(s('line', { x1: L, x2: R, y1: y(g), y2: y(g), stroke: C.line }), T(L - 6, y(g) + 4, String(g), C.muted, 13, 'end'));
    k.push(T(L, B + 18, '0', C.muted, 13), T(R, B + 18, String(max), C.muted, 13, 'end'));
    k.push(s('line', { x1: L, x2: R, y1: y(v[start]), y2: y(v[start]), stroke: C.green, 'stroke-width': 2, 'stroke-dasharray': '7 6' }));
    if (n) {
      const step = Math.max(1, Math.floor(n / 300));
      const pts = means.map((m, i) => (i % step === 0 || i === n - 1) ? `${x(i + 1)},${y(m)}` : null).filter(Boolean);
      k.push(s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }));
    }
    curve.replaceChildren(...k);
  }
  function draw() {
    lbA.textContent = Math.round(pAr * 100) + '%'; lbB.textContent = Math.round(pBd * 100) + '%';
    const v = exact(), n = returns.length, sum = returns.reduce((a, b) => a + b, 0);
    drawGrid(v); drawCurve(v);
    const lines = [`Start cell: ${start}`];
    if (last) { const d = last.length - 2;
      lines.push(`Last route: ${last.length <= 12 ? last.join(' → ') : last.slice(0, 6).join(' → ') + ` → … (${last.length - 1} moves)`}`,
        last.at(-1) !== 'D' ? 'No dock reached: return 0' : `Return = 10${d <= 4 ? ' × 0.5'.repeat(d) : ` × 0.5 (${d} times)`} = ${f4(value(last))}`); }
    else lines.push('Run a delivery to see its route.');
    lines.push(`Deliveries: ${n}`);
    if (n) lines.push(n <= 6 ? `Sum = ${returns.map(f4).join(' + ')} = ${f4(sum)}` : `Sum of returns = ${f4(sum)}`,
      [`Estimate = ${f4(sum)} ÷ ${n} = ${f4(sum / n)}`, C.cyan]);
    lines.push([`Exact state value of ${start} = ${f4(v[start])}`, C.green]);
    fbox(box, lines);
    note.textContent = n ? `The dashed green line is the exact value ${f4(v[start])}. The blue line is the mean so far.` : 'The same starting cell can give different returns, so we take the mean of many deliveries.';
    chal.update({ start, n, lessonReplay, def: pAr === 0.5 && pBd === 0.5, vB: v.B });
  }
  draw();
  return pause;
}
