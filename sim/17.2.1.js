// 17.2.1 Try it: mini-batch SGD on weight A.
// Ten cards; at weight 1 their gradients are the lesson's numbers (2, 4, -2, 0, 2, -2, 0, 2, -4, -2).
// Each card i pulls weight A towards its own best value t_i, so its gradient is 2 × (w − t_i).
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, fmt, challenges } = kit;
  const G1 = [2, 4, -2, 0, 2, -2, 0, 2, -4, -2];
  const T = G1.map(g => 1 - g / 2);                     // best weight for each card
  const grad = (i, w) => 2 * (w - T[i]);
  const fullLoss = w => T.reduce((a, t) => a + (w - t) ** 2, 0) / T.length;   // = (w−1)² + 1.4
  const r2 = x => Math.round(x * 100) / 100, sg = x => (x > 0 ? '+' : x < 0 ? '−' : '') + fmt(Math.abs(r2(x)));

  let w0 = 2, w, losses, last, batch = [], picked = new Set(), bs = 2, timer = null;
  const lr = h('input', { type: 'range', min: 0.01, max: 1.2, step: 0.01, value: 0.1, 'aria-label': 'Learning rate', oninput: () => { lrOut.textContent = lr.value; draw(); } });
  const lrOut = h('output', {}, '0.1');
  const speed = h('input', { type: 'range', min: 1, max: 10, step: 1, value: 3, 'aria-label': 'Speed', oninput: () => { if (timer) { stop(); toggle(); } } });
  const svg = s('svg', { viewBox: '0 0 480 420' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div'), counter = pill('Step 0', C.green);
  const bsRow = h('div', { class: 'sim-row' });
  const play = btn('Play', toggle);

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: mini-batch SGD'),
    h('p', { class: 'sub' }, 'Tap cards to test a mini-batch from weight 1, as in the video. Then train (starting at weight 2, so there is something to learn): each step picks a fresh random mini-batch, finds the mean gradient and moves weight A against it.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Step', step, 'go'), play, btn('Reset', reset), btn('New start (random weight)', () => { w0 = rnd(-10, 30) / 10; reset(); }), counter),
        bsRow,
        h('div', { class: 'sim-row' }, h('label', {}, 'Training learning rate ', lr, ' ', lrOut), h('label', {}, 'Speed ', speed))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function setBs(n) { bs = n; drawBs(); draw(); }
  function drawBs() {
    bsRow.replaceChildren(h('span', {}, 'Cards per mini-batch:'),
      ...[1, 2, 5, 10].map(n => btn(String(n) + (n === 1 ? ' card' : ' cards'), () => setBs(n), n === bs ? 'go' : 'ghost')));
  }

  const chal = challenges(ch, [
    { text: 'Tap two cards that move weight A from 1 to exactly 1.1.', check: st => st.pick === 2 && st.testW === 1.1,
      why: 'Their mean gradient is −1, and 1 − 0.1 × (−1) = 1.1.' },
    { text: 'Tap two different cards that leave weight A at exactly 1.', check: st => st.pick === 2 && st.testW === 1,
      why: 'Their gradients cancel, so the mean gradient is 0 and there is no step.' },
    { text: 'Press Play and train until the loss on all ten cards is below 1.45.', check: st => st.steps > 0 && st.loss < 1.45,
      why: 'Many small steps, each from a small random group, bring the weight close to the best value.' },
    { text: 'Find a learning rate that makes the loss grow very large (above 20).', check: st => st.loss > 20,
      why: 'With too big a step the weight jumps past the best value, further each time, so the loss grows.' },
  ]);

  function reset() { stop(); w = w0; losses = [fullLoss(w)]; last = null; batch = []; draw(); }
  function step() {
    if (losses.length > 200 || Math.abs(w) > 1e6) { stop(); return; }
    const pool = [...Array(10).keys()], idx = Array.from({ length: bs }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]).sort((a, b) => a - b);
    const gs = idx.map(i => grad(i, w)), mg = gs.reduce((a, b) => a + b, 0) / bs, rate = +lr.value;
    last = { idx, gs, mg, old: w, rate };
    w = w - rate * mg; batch = idx; losses.push(fullLoss(w)); last.nw = w;
    draw();
  }
  function stop() { clearInterval(timer); timer = null; play.textContent = 'Play'; }
  function toggle() { if (timer) return stop(); play.textContent = 'Pause'; timer = setInterval(step, 1000 / +speed.value); }

  svg.addEventListener('click', e => {
    const t = e.target.closest('[data-card]'); if (!t) return;
    const i = +t.dataset.card; picked.has(i) ? picked.delete(i) : picked.add(i); draw();
  });

  const T_ = (x, y, str, col, size = 14, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);

  function draw() {
    const k = [T_(12, 18, 'Card (digit) and gradient at weight 1 · tap to test', C.muted, 14, 'start')];
    G1.forEach((g, i) => {
      const x = 12 + i * 46, on = picked.has(i), inB = batch.includes(i);
      k.push(s('g', { 'data-card': i, style: 'cursor:pointer' },
        s('rect', { x, y: 28, width: 40, height: 56, rx: 6, fill: on ? '#123a44' : C.bg, stroke: on ? C.cyan : inB ? C.violet : C.line, 'stroke-width': on || inB ? 3 : 1.5 }),
        T_(x + 20, 54, i, C.ink, 20, 'middle', true),
        T_(x + 20, 76, sg(g), g > 0 ? C.pink : g < 0 ? C.green : C.muted, 14)));
    });
    // small network with weight A highlighted
    const L = [[110, 130, 150].map(y => [40, y + 10]), [100, 140, 180].map(y => [120, y]), [120, 160].map(y => [200, y])];
    for (let a = 0; a < 2; a++) L[a].forEach((p, i) => L[a + 1].forEach((q, j) => {
      const isA = a === 0 && i === 0 && j === 0;
      k.push(s('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: isA ? C.amber : (i + j) % 2 ? C.pink : C.cyan, 'stroke-width': isA ? 2 + Math.min(5, Math.abs(w)) : 1.2, 'stroke-opacity': isA ? 1 : 0.5 }));
    }));
    L.flat().forEach(p => k.push(s('circle', { cx: p[0], cy: p[1], r: 10, fill: C.card, stroke: C.cyan, 'stroke-width': 2 })));
    k.push(T_(84, 108, 'A', C.amber, 15, 'middle', true));
    k.push(T_(250, 120, 'Weight A', C.muted, 14, 'start'), T_(250, 152, fmt(r2(w)), C.amber, 28, 'start', true),
      T_(250, 180, `Lowest loss 1.4 at weight 1`, C.muted, 14, 'start'));
    // weight number line
    const wx = v => 30 + (Math.max(-1.5, Math.min(3.5, v)) + 1.5) * 84;
    k.push(s('line', { x1: 30, x2: 450, y1: 225, y2: 225, stroke: C.muted }));
    for (let v = -1; v <= 3; v++) k.push(s('line', { x1: wx(v), x2: wx(v), y1: 219, y2: 231, stroke: C.muted }), T_(wx(v), 250, v, C.muted, 14));
    k.push(s('circle', { cx: wx(1), cy: 225, r: 4, fill: C.green }), s('circle', { cx: wx(w), cy: 225, r: 8, fill: C.amber }));
    // loss chart
    const X0 = 60, X1 = 460, Y0 = 290, Y1 = 390, n = Math.max(10, losses.length - 1);
    const top = Math.max(3, ...losses.filter(isFinite).slice(0, 1), Math.min(30, Math.max(...losses))), lo = 1;
    const cy = v => Y1 - (Math.min(top, Math.max(lo, v)) - lo) / (top - lo) * (Y1 - Y0);
    k.push(T_(X0, 278, 'Loss on all ten cards', C.ink, 14, 'start'), s('line', { x1: X0, x2: X0, y1: Y0, y2: Y1, stroke: C.muted }), s('line', { x1: X0, x2: X1, y1: Y1, y2: Y1, stroke: C.muted }),
      T_(X0 - 6, Y0 + 5, fmt(r2(top)), C.muted, 14, 'end'), T_(X0 - 6, Y1 + 5, '1', C.muted, 14, 'end'),
      T_(X1, Y1 + 20, `step ${n}`, C.muted, 14, 'end'), T_(X0, Y1 + 20, '0', C.muted, 14, 'start'),
      s('line', { x1: X0, x2: X1, y1: cy(1.4), y2: cy(1.4), stroke: C.green, 'stroke-dasharray': '5 5', 'stroke-opacity': 0.6 }));
    k.push(s('polyline', { points: losses.map((v, i) => `${X0 + (X1 - X0) * i / n},${cy(v)}`).join(' '), fill: 'none', stroke: C.green, 'stroke-width': 2.5 }));
    svg.replaceChildren(...k);

    // formula box
    const lines = ['new weight A = old weight A − learning rate × mean gradient'];
    const plus = gs => gs.map(g => `(${sg(g)})`).join(' + '), eq = v => Math.abs(v - r2(v)) < 1e-9 ? '=' : '≈';
    let testW = null;
    if (picked.size) {
      const idx = [...picked].sort((a, b) => a - b), gs = idx.map(i => G1[i]), sum = gs.reduce((a, b) => a + b, 0), mg = sum / idx.length;
      testW = r2(1 - 0.1 * mg);
      lines.push('', ['Video test from weight 1 (fixed learning rate 0.1):', C.cyan], `cards ${idx.join(', ')}`, `mean = (${plus(gs)}) ÷ ${idx.length} ${eq(mg)} ${sg(r2(mg))}`,
        [`weight A = 1 − 0.1 × (${sg(r2(mg))}) ${eq(1 - 0.1 * mg)} ${fmt(testW)}`, C.cyan]);
    }
    if (last) {
      lines.push('', ['Last training step:', C.violet], `batch: cards ${last.idx.join(', ')}`,
        last.idx.length <= 2 ? `mean = (${plus(last.gs)}) ÷ ${last.idx.length} ${eq(last.mg)} ${sg(r2(last.mg))}` : `mean gradient ${eq(last.mg)} ${sg(r2(last.mg))}`,
        [`weight A = ${fmt(r2(last.old))} − ${fmt(last.rate)} × (${sg(r2(last.mg))}) ${[last.old, last.mg, last.nw].every(v => Math.abs(v - r2(v)) < 1e-9) ? '=' : '≈'} ${fmt(r2(last.nw))}`, C.amber]);
    }
    lines.push(['loss on all cards = ' + (losses.at(-1) > 1e6 ? 'huge' : fmt(r2(losses.at(-1)))), C.green]);
    fbox(box, lines);
    counter.textContent = `Step ${losses.length - 1}`;
    note.textContent = losses.at(-1) > 20 ? 'The steps are too big: the weight jumps further each time and the loss grows very large. Lower the learning rate and press Reset.'
      : bs === 10 ? 'With all ten cards each step uses the full mean gradient, so the path is smooth but each step costs more work.'
      : 'Different random groups suggest different steps, so the loss can wobble up and down on the way.';
    chal.update({ pick: picked.size, testW, steps: losses.length - 1, loss: losses.at(-1) });
  }
  drawBs(); reset();
  return stop;
}
