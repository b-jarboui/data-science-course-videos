// 15.2.5 Try it: Bellman recursion. Tap a cell to see its rule; apply the rule again and again from any start.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const POS = { A: [0, 0], B: [1, 0], C: [0, 1], D: [1, 1] };
  const f3 = x => String(+x.toFixed(3));
  let V = { A: 4, B: 6, C: 10, D: 0 }, sel = 'C', pAr = 0.5, pBd = 0.5, g = 0.5;
  let iter = 0, hist = [], timer = null, fromZero = false, manual = false, touched = false;

  const grid = s('svg', { viewBox: '0 0 380 300', role: 'img', 'aria-label': 'Warehouse cells and their values' });
  const curve = s('svg', { viewBox: '0 0 380 190', role: 'img', 'aria-label': 'Biggest difference after each round' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), ch = h('div');
  const mk = (min, max, step, val, label) => h('input', { type: 'range', min, max, step, value: val, 'aria-label': label });
  const slA = mk(0, 100, 10, 50, 'Chance A moves right'), slB = mk(0, 100, 10, 50, 'Chance B moves down'), slG = mk(0.1, 0.9, 0.1, 0.5, 'Discount factor');
  const lbA = h('span'), lbB = h('span'), lbG = h('span'), selLb = h('span', { class: 'sim-note', style: { margin: 0 } });
  const speed = mk(0.5, 3, 0.5, 1, 'Speed'), playB = btn('Play', toggle);

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: connect each cell to the next'),
    h('p', { class: 'sub' }, 'Tap a cell to see its Bellman rule. Start from wrong values, then apply the rule to every cell again and again and watch the values settle.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, grid,
        h('div', { class: 'sim-row' }, btn('−1', () => bump(-1)), btn('+1', () => bump(1)), selLb),
        h('div', { class: 'sim-row' }, btn('Apply the rule once', () => { pause(); step(); }, 'go'), playB, h('label', {}, 'Speed ', speed)),
        h('div', { class: 'sim-row' }, btn('Start from zeros', () => restart(false)), btn('New data (random start)', () => restart(true)), btn('Lesson values', lesson)),
        h('div', { class: 'sim-row' }, h('label', {}, 'In A, chance of moving right ', slA, ' ', lbA)),
        h('div', { class: 'sim-row' }, h('label', {}, 'In B, chance of moving down ', slB, ' ', lbB)),
        h('div', { class: 'sim-row' }, h('label', {}, 'Discount factor ', slG, ' ', lbG)), note),
      h('div', {}, h('div', { class: 'sim-card' }, box, curve), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Tap cell B. Check its rule: 0.5 × 10 + 0.5 × (0 + 0.5 × 4). Is it 6?',
      check: st => st.sel === 'B' && st.def && st.mis < 1e-9, why: 'Yes: 5 + 1 = 6. B’s value comes from the next reward plus half of A’s value.' },
    { text: 'Press “Start from zeros”, then apply the rule until every cell matches within 0.01.',
      check: st => st.def && st.fromZero && st.iter > 0 && st.mis < 0.01, why: 'Each round passes value back from the dock, and the values settle at 4, 6 and 10.' },
    { text: 'Press “Start from zeros”, then use −1 and +1 (no Apply) to type values that pass the rule in every cell.',
      check: st => st.manual && st.def && st.mis < 1e-9, why: 'Only one set of values passes the rule everywhere: A = 4, B = 6, C = 10, D = 0.' },
    { text: 'Set the discount factor to 0.9 and let the values settle. Is A now worth more or less than 4?',
      check: st => Math.abs(st.g - 0.9) < 1e-9 && st.pAr === 0.5 && st.pBd === 0.5 && st.mis < 0.01, why: 'More: later rewards lose less, so A is worth about 8.46.' },
  ]);

  const rule = c => c === 'A' ? pAr * (0 + g * V.B) + (1 - pAr) * (0 + g * V.C)
    : c === 'B' ? pBd * (10 + g * V.D) + (1 - pBd) * (0 + g * V.A) : c === 'C' ? 10 + g * V.D : 0;
  const mismatch = () => Math.max(...['A', 'B', 'C'].map(c => Math.abs(rule(c) - V[c])));
  function step() { V = { A: rule('A'), B: rule('B'), C: rule('C'), D: 0 }; iter++; manual = false; hist.push(mismatch()); draw(); if (hist.at(-1) < 1e-6) pause(); }
  function restart(random) {
    pause(); V = random ? { A: rnd(0, 12), B: rnd(0, 12), C: rnd(0, 12), D: 0 } : { A: 0, B: 0, C: 0, D: 0 };
    fromZero = !random; manual = !random; touched = false; iter = 0; hist = [mismatch()]; draw();
  }
  function lesson() { pause(); pAr = pBd = g = 0.5; slA.value = 50; slB.value = 50; slG.value = 0.5; V = { A: 4, B: 6, C: 10, D: 0 }; fromZero = manual = false; iter = 0; hist = [mismatch()]; draw(); }
  function bump(d) { if (sel === 'D') return; pause(); V[sel] = Math.max(-5, Math.min(20, Math.round(V[sel]) + d)); touched = true; hist = [mismatch()]; iter = 0; draw(); }
  function pause() { clearInterval(timer); timer = null; playB.textContent = 'Play'; }
  function toggle() {
    if (timer) return pause();
    playB.textContent = 'Pause'; timer = setInterval(step, 900 / +speed.value);
  }
  speed.addEventListener('input', () => { if (timer) { pause(); toggle(); } });
  const onSlide = () => { pause(); pAr = +slA.value / 100; pBd = +slB.value / 100; g = Math.round(+slG.value * 10) / 10; manual = false; iter = 0; hist = [mismatch()]; draw(); };
  [slA, slB, slG].forEach(el => el.addEventListener('input', onSlide));

  const T = (x, y, t, fill = C.ink, size = 15, anchor = 'middle', w = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': w, 'font-family': 'Consolas, monospace' }, t);
  const X0 = 40, Y0 = 16, S = 130;
  const ctr = c => [X0 + S * POS[c][0] + S / 2, Y0 + S * POS[c][1] + S / 2];
  grid.addEventListener('pointerdown', e => {
    const p = grid.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(grid.getScreenCTM().inverse());
    const c = Object.keys(POS).find(k => Math.abs(q.x - ctr(k)[0]) < S / 2 && Math.abs(q.y - ctr(k)[1]) < S / 2);
    if (c) { sel = c; draw(); }
  });
  const ARROWS = { A: [['B', () => pAr], ['C', () => 1 - pAr]], B: [['D', () => pBd], ['A', () => 1 - pBd]], C: [['D', () => 1]] };

  function drawGrid() {
    const k = [];
    for (const c of 'ABCD') {
      const x = X0 + S * POS[c][0], y = Y0 + S * POS[c][1], ok = c === 'D' || Math.abs(rule(c) - V[c]) < 0.01;
      k.push(s('rect', { x: x + 3, y: y + 3, width: S - 6, height: S - 6, rx: 10, fill: c === 'D' ? '#163a2a' : C.card,
        stroke: c === sel ? C.amber : C.line, 'stroke-width': c === sel ? 3 : 1.5 }));
      k.push(T(x + 18, y + 28, c, C.ink, 18, 'start', 700), T(x + S / 2, y + 74, f3(V[c]), C.cyan, 22, 'middle', 700),
        T(x + S / 2, y + 104, c === 'D' ? 'dock' : ok ? '✓ rule holds' : 'rule: ' + f3(rule(c)), ok ? C.green : C.pink, 13));
    }
    (ARROWS[sel] || []).forEach(([to, p]) => {
      const [x1, y1] = ctr(sel), [x2, y2] = ctr(to), mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      k.push(s('line', { x1: x1 + (x2 - x1) * .3, y1: y1 + (y2 - y1) * .3, x2: x1 + (x2 - x1) * .7, y2: y1 + (y2 - y1) * .7, stroke: C.amber, 'stroke-width': 3 }),
        s('rect', { x: mx - 26, y: my - 13, width: 52, height: 24, rx: 12, fill: C.bg, stroke: C.amber }),
        T(mx, my + 5, Math.round(p() * 100) + '%', C.amber, 13, 'middle', 700));
    });
    k.push(T(X0, 294, 'Reward 10 for the move into the dock', C.muted, 13, 'start'));
    grid.replaceChildren(...k);
  }
  function drawCurve() {
    const L = 48, R = 365, TOP = 30, B = 150, n = Math.max(8, hist.length - 1), max = Math.max(1, Math.ceil(Math.max(...hist)));
    const x = i => L + (R - L) * i / n, y = v => B - (B - TOP) * v / max;
    const k = [T(L, 14, 'Biggest difference', C.ink, 14, 'start'), T(R, 184, 'Round ' + iter, C.muted, 13, 'end'),
      s('line', { x1: L, x2: R, y1: B, y2: B, stroke: C.muted }), T(L - 6, B + 4, '0', C.muted, 13, 'end'), T(L - 6, TOP + 4, String(max), C.muted, 13, 'end'),
      s('polyline', { points: hist.map((v, i) => `${x(i)},${y(v)}`).join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 })];
    hist.forEach((v, i) => k.push(s('circle', { cx: x(i), cy: y(v), r: 3.5, fill: C.cyan })));
    curve.replaceChildren(...k);
  }
  function draw() {
    lbA.textContent = Math.round(pAr * 100) + '%'; lbB.textContent = Math.round(pBd * 100) + '%'; lbG.textContent = String(g);
    selLb.textContent = sel === 'D' ? 'Selected: D (always 0)' : `Selected: ${sel} (${f3(V[sel])})`;
    drawGrid(); drawCurve();
    const G = String(g), lines = [`Cell ${sel}`];
    if (sel === 'A') lines.push(`right: 0 + ${G} × ${f3(V.B)} = ${f3(g * V.B)}`, `down:  0 + ${G} × ${f3(V.C)} = ${f3(g * V.C)}`,
      [`value = ${pAr} × ${f3(g * V.B)} + ${f3(1 - pAr)} × ${f3(g * V.C)} = ${f3(rule('A'))}`, C.amber]);
    else if (sel === 'B') lines.push(`down: 10 + ${G} × 0 = 10`, `left:  0 + ${G} × ${f3(V.A)} = ${f3(g * V.A)}`,
      [`value = ${pBd} × 10 + ${f3(1 - pBd)} × ${f3(g * V.A)} = ${f3(rule('B'))}`, C.amber]);
    else if (sel === 'C') lines.push('right: 10 + ' + G + ' × 0 = 10', ['value = 1 × 10 = 10', C.amber]);
    else lines.push('The delivery ends here.', ['value = 0', C.amber]);
    lines.push(`Round ${iter} · biggest difference between value and rule: ${f3(mismatch())}`);
    fbox(box, lines);
    note.textContent = mismatch() < 0.01 ? 'Every cell passes the rule: its value equals the next reward plus the discounted next value, averaged over the moves.'
      : 'Pink text shows what the rule gives for a cell that does not pass yet. Apply the rule to update all cells at once.';
    chal.update({ sel, def: pAr === 0.5 && pBd === 0.5 && g === 0.5, mis: mismatch(), fromZero, iter, manual: manual && touched, g, pAr, pBd });
  }
  hist = [mismatch()]; draw();
  return pause;
}
