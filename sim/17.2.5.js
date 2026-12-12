// 17.2.5 Try it: Adam vs plain steps on two weights with very different gradients.
// Loss = A² + 4B², start A = 1, B = 0.5, so the first gradients are 2 and 4 (the lesson's numbers).
// Both moments keep half the old number and add half the new one, as in the lesson.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, fmt, challenges } = kit;
  const r = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;
  const sg = v => (v < 0 ? '−' : '') + fmt(Math.abs(r(v)));
  const K = [1, 4];                                          // loss = K0·A² + K1·B²
  const grad = (w, j) => 2 * K[j] * w;
  const loss = w => K[0] * w[0] ** 2 + K[1] * w[1] ** 2;
  let start = [1, 0.5], wa, wp, m1, m2, t, hist, last, fixed = false, timer = null;
  const svg = s('svg', { viewBox: '0 0 480 430' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div'), counter = pill('Step 0', C.green);
  const lr = h('input', { type: 'range', min: 0.02, max: 0.4, step: 0.02, value: 0.1, 'aria-label': 'Learning rate' });
  const lrOut = h('output', {}, '0.1');
  lr.oninput = () => { lrOut.textContent = lr.value; draw(); };
  const speed = h('input', { type: 'range', min: 1, max: 10, step: 1, value: 3, 'aria-label': 'Speed', oninput: () => { if (timer) { stop(); toggle(); } } });
  const fx = h('input', { type: 'checkbox', 'aria-label': 'Keep gradients at 2 and 4', onchange: () => { fixed = fx.checked; reset(); }, style: { width: '22px', height: '22px' } });
  const play = btn('Play', toggle);

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: Adam'),
    h('p', { class: 'sub' }, 'Weight A sits on a gentle hill and weight B on a steep one. The amber copy uses Adam; the grey copy takes plain steps, rate × gradient, with the same learning rate.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Step', step, 'go'), play, btn('Reset', reset), btn('New start (random)', () => { start = [rnd(5, 15) / 10, rnd(3, 8) / 10]; fx.checked = fixed = false; reset(); }), counter),
        h('div', { class: 'sim-row' }, h('label', {}, 'Learning rate ', lr, ' ', lrOut), h('label', {}, 'Speed ', speed)),
        h('div', { class: 'sim-row' }, h('label', { style: { display: 'flex', gap: '.5rem', alignItems: 'center' } }, fx, 'Keep the gradients at 2 and 4 (lesson numbers)'))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Press Step once. How far do weights A and B move with Adam?', check: st => st.t >= 1 && st.lr === 0.1,
      why: 'Both move by about 0.1: Adam divides each gradient by its own typical size, so 2 ÷ 2 and 4 ÷ 4 both give 1.' },
    { text: 'Tick "Keep the gradients at 2 and 4" and press Step twice. What is in weight A’s second box?', check: st => st.fixed && st.t >= 2,
      why: 'Half of 2 plus half of 4 gives 3, and 3 ÷ 0.75 = 4 again after the zero-start correction.' },
    { text: 'Untick it, set the learning rate to 0.3 and press Play. Which copy breaks?', check: st => !st.fixed && st.lr >= 0.3 && st.lossP > 5,
      why: 'Plain steps on the steep hill are too big and jump further each time; Adam keeps each step near the rate.' },
  ]);

  function reset() {
    stop(); wa = start.slice(); wp = start.slice(); m1 = [0, 0]; m2 = [0, 0]; t = 0; hist = [[loss(wa), loss(wp)]]; last = null; draw();
  }
  function step() {
    if (t >= 150 || loss(wp) > 1e6) return stop();
    const rate = +lr.value; t++;
    const g = [0, 1].map(j => fixed ? [2, 4][j] : grad(wa[j], j)), gp = [0, 1].map(j => fixed ? [2, 4][j] : grad(wp[j], j));
    const c = 1 - 0.5 ** t;
    last = { g, old: wa.slice(), c, rate, mh: [], vh: [], d: [] };
    for (let j = 0; j < 2; j++) {
      m1[j] = 0.5 * m1[j] + 0.5 * g[j]; m2[j] = 0.5 * m2[j] + 0.5 * g[j] ** 2;
      const mh = m1[j] / c, vh = m2[j] / c, d = rate * mh / (Math.sqrt(vh) + 1e-8);
      wa[j] -= d; wp[j] -= rate * gp[j];
      last.mh.push(mh); last.vh.push(vh); last.d.push(d);
    }
    hist.push([loss(wa), loss(wp)]);
    draw();
  }
  function stop() { clearInterval(timer); timer = null; play.textContent = 'Play'; }
  function toggle() { if (timer) return stop(); play.textContent = 'Pause'; timer = setInterval(step, 1000 / +speed.value); }

  const T_ = (x, y, str, col, size = 15, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);
  const big = v => Math.abs(v) > 1e4 ? 'huge' : sg(v);
  function draw() {
    const k = [];
    const L = [[40, 80, 120].map(y => [30, y]), [40, 80, 120].map(y => [100, y]), [60, 100].map(y => [170, y])];
    for (let a = 0; a < 2; a++) L[a].forEach((p, i) => L[a + 1].forEach((q, j) => {
      const tag = a === 0 && i === 0 && j === 0 ? 'A' : a === 0 && i === 2 && j === 2 ? 'B' : '';
      k.push(s('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: tag === 'A' ? C.cyan : tag === 'B' ? C.pink : '#5b6790', 'stroke-width': tag ? 3.5 : 1.2, 'stroke-opacity': tag ? 1 : 0.5 }));
    }));
    L.flat().forEach(p => k.push(s('circle', { cx: p[0], cy: p[1], r: 9, fill: C.card, stroke: C.cyan, 'stroke-width': 2 })));
    k.push(T_(65, 30, 'A', C.cyan, 15, 'middle', true), T_(65, 140, 'B', C.pink, 15, 'middle', true));
    // the four boxes: first and second moment for A and B
    [['A', C.cyan, 0, 30], ['B', C.pink, 1, 92]].forEach(([n, col, j, y]) => {
      k.push(T_(186, y + 28, n, col, 17, 'start', true));
      [[m1[j], 'first'], [m2[j], 'second']].forEach(([v, lab], q) => {
        const x = 204 + q * 80;
        k.push(s('rect', { x, y, width: 74, height: 52, rx: 7, fill: C.bg, stroke: col }), T_(x + 37, y + 18, lab, C.muted, 14), T_(x + 37, y + 42, big(v), C.ink, 16, 'middle', true));
      });
      k.push(T_(366, y + 22, 'Adam ' + big(wa[j]), C.amber, 14, 'start'), T_(366, y + 44, 'plain ' + big(wp[j]), '#9aa6c8', 14, 'start'));
    });
    // loss chart
    const X0 = 56, X1 = 462, Y0 = 200, Y1 = 380, n = Math.max(10, hist.length - 1), hi = Math.max(2, ...hist.flat().map(v => Math.min(v, 10)));
    const cy = v => Y1 - Math.min(v, hi) / hi * (Y1 - Y0);
    k.push(T_(X0, 186, 'Loss = A² + 4 × B²', C.ink, 15, 'start'), s('line', { x1: X0, x2: X0, y1: Y0, y2: Y1, stroke: C.muted }), s('line', { x1: X0, x2: X1, y1: Y1, y2: Y1, stroke: C.muted }),
      T_(X0 - 6, Y0 + 5, fmt(r(hi, 2)), C.muted, 14, 'end'), T_(X0 - 6, Y1 + 5, '0', C.muted, 14, 'end'), T_(X1, Y1 + 20, `step ${n}`, C.muted, 14, 'end'),
      T_(X1, 186, 'Adam', C.amber, 15, 'end', true), T_(X1 - 60, 186, 'plain', '#9aa6c8', 15, 'end'));
    [[1, '#9aa6c8', 2], [0, C.amber, 3]].forEach(([j, col, wd]) => k.push(s('polyline', { points: hist.map((v, i) => `${X0 + (X1 - X0) * i / n},${cy(v[j])}`).join(' '), fill: 'none', stroke: col, 'stroke-width': wd })));
    svg.replaceChildren(...k);

    const lines = ['first  = ½ old + ½ gradient', 'second = ½ old + ½ gradient²', 'w = w − rate × (first ÷ c) ÷ √(second ÷ c)'];
    if (last) {
      lines.push(`c = 1 − ½^${t} = ${fmt(r(last.c, 4))}`);
      [['A', C.cyan], ['B', C.pink]].forEach(([n, col], j) => lines.push(
        [`${n}: gradient ${sg(last.g[j])}, boxes ${sg(m1[j])} and ${sg(m2[j])}`, col],
        [`   ${sg(last.mh[j])} ÷ √${sg(last.vh[j])} × ${fmt(last.rate)} = ${sg(last.d[j])}`, col]));
    } else lines.push('', 'All four boxes start at 0. Press Step.');
    lines.push([`loss: Adam ${big(hist.at(-1)[0])} · plain ${big(hist.at(-1)[1])}`, C.green]);
    fbox(box, lines);
    counter.textContent = `Step ${t}`;
    note.textContent = fixed ? 'The gradients are held at 2 and 4 only to check the lesson’s numbers. Untick the box to train on the real hills.'
      : hist.at(-1)[1] > 5 ? 'The plain copy is jumping across the steep hill: its steps grow with the big gradient. Adam’s steps stay near the learning rate.'
      : 'Plain steps are big on the steep hill and small on the gentle one. Adam gives each weight a step of about the same size.';
    chal.update({ t, lr: +lr.value, fixed, lossP: hist.at(-1)[1] });
  }
  reset();
  return stop;
}
