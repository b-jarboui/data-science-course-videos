// 17.2.2 Try it: epochs and shuffling.
// Ten cards are used in mini-batches; one pass through all ten is an epoch.
// Each card pulls weight A towards its own best value, so training shows a loss curve.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, fmt, challenges } = kit;
  const G1 = [2, 4, -2, 0, 2, -2, 0, 2, -4, -2];
  const T = G1.map(g => 1 - g / 2);
  const fullLoss = w => T.reduce((a, t) => a + (w - t) ** 2, 0) / T.length;
  const r2 = x => Math.round(x * 100) / 100;
  const SHUF2 = [3, 0, 8, 1, 5, 2, 9, 4, 6, 7];          // the lesson's second order

  let bs = 2, shuffle = false, w0 = 2, w, order, pos, epochs, updates, losses, last, timer = null, mixed = false;
  const svg = s('svg', { viewBox: '0 0 480 400' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const bsRow = h('div', { class: 'sim-row' }), shufBtn = btn('', () => { shuffle = !shuffle; drawCtl(); draw(); });
  const play = btn('Play', toggle);
  const speed = h('input', { type: 'range', min: 1, max: 10, step: 1, value: 3, 'aria-label': 'Speed', oninput: () => { if (timer) { stop(); toggle(); } } });

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: epochs and shuffling'),
    h('p', { class: 'sub' }, 'These are the ten digit cards. To keep it simple we follow one weight, weight A, with a learning rate of 0.1. Press Step to train on the next mini-batch. When every card has been used once, one epoch is complete. Turn shuffling on to mix the cards before each new epoch.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Step (one update)', step, 'go'), play, btn('Reset', reset), btn('New start (random weight)', () => { w0 = rnd(-10, 30) / 10; reset(); })),
        bsRow, h('div', { class: 'sim-row' }, shufBtn, h('label', {}, 'Speed ', speed))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function drawCtl() {
    bsRow.replaceChildren(h('span', {}, 'Cards per mini-batch:'),
      ...[1, 2, 5, 10].map(n => btn(String(n), () => { bs = n; reset(); drawCtl(); }, n === bs ? 'go' : 'ghost')));
    shufBtn.textContent = shuffle ? 'Shuffling: ON' : 'Shuffling: OFF';
    shufBtn.className = 'sim-btn ' + (shuffle ? 'go' : 'ghost');
  }

  const chal = challenges(ch, [
    { text: 'With 2 cards per batch, finish one full epoch. Count the updates.', check: st => st.bs === 2 && st.epochs >= 1,
      why: '10 cards ÷ 2 cards per batch = 5 updates in one epoch.' },
    { text: 'Change to 5 cards per batch and finish one epoch.', check: st => st.bs === 5 && st.epochs >= 1,
      why: '10 ÷ 5 = 2 updates per epoch: bigger batches mean fewer updates in each pass.' },
    { text: 'With 2 cards per batch, turn shuffling on and train into the second epoch. Do the pairs change?', check: st => st.bs === 2 && st.mixed && st.epochs >= 1 && st.pos > 0,
      why: 'Yes: shuffling changes the order before each new epoch, so the pairs usually change and the network does not repeat the same groups.' },
    { text: 'Train for 10 epochs with 1 card per batch. How many updates is that?', check: st => st.bs === 1 && st.epochs >= 10,
      why: '10 cards ÷ 1 = 10 updates per epoch, so 10 epochs make 100 updates.' },
  ]);

  function reset() {
    stop(); w = w0; order = [...Array(10).keys()]; pos = 0; epochs = 0; updates = 0; losses = [fullLoss(w)]; last = null; mixed = false; draw();
  }
  function mix() {
    if (epochs === 1 && bs === 2) return SHUF2.slice();
    const a = [...Array(10).keys()];
    for (let i = 9; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function step() {
    if (updates >= 300) return stop();
    if (pos >= 10) { pos = 0; if (shuffle) { order = mix(); mixed = true; } }
    const idx = order.slice(pos, pos + bs), gs = idx.map(i => 2 * (w - T[i])), mg = gs.reduce((a, b) => a + b, 0) / bs;
    last = { idx, mg, old: w }; w -= 0.1 * mg; last.nw = w;
    pos += bs; updates++; losses.push(fullLoss(w));
    if (pos >= 10) { epochs++; }
    draw();
  }
  function stop() { clearInterval(timer); timer = null; play.textContent = 'Play'; }
  function toggle() { if (timer) return stop(); play.textContent = 'Pause'; timer = setInterval(step, 1000 / +speed.value); }

  const T_ = (x, y, str, col, size = 15, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);

  function draw() {
    const per = 10 / bs, done = pos >= 10 ? 10 : pos, epNow = pos >= 10 ? epochs : epochs + 1;
    const k = [T_(12, 20, `Epoch ${epNow}: ${done} of 10 cards used`, C.ink, 16, 'start', true)];
    order.forEach((c, i) => {
      const x = 12 + i * 46, used = i < done, cur = last && i >= done - bs && i < done && pos > 0;
      k.push(s('rect', { x, y: 32, width: 40, height: 54, rx: 6, fill: used ? '#151b30' : C.bg, stroke: cur ? C.violet : used ? C.line : C.cyan, 'stroke-width': cur ? 3 : 1.5 }),
        T_(x + 20, 66, c, used && !cur ? C.muted : C.ink, 22, 'middle', true));
      if (i % bs === 0 && i > 0) k.push(s('line', { x1: x - 3, x2: x - 3, y1: 30, y2: 90, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '4 3' }));
    });
    k.push(T_(12, 112, `${per} updates per epoch · batch ${bs}`, C.amber, 15, 'start'));
    // small network
    const L = [[150, 180, 210].map(y => [40, y]), [140, 170, 200, 230].map(y => [120, y]), [160, 200].map(y => [200, y])];
    for (let a = 0; a < 2; a++) L[a].forEach((p, i) => L[a + 1].forEach((q, j) => {
      const isA = a === 0 && i === 0 && j === 0;
      k.push(s('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: isA ? C.amber : (i + j) % 2 ? C.pink : C.cyan, 'stroke-width': isA ? 3 : 1.2, 'stroke-opacity': isA ? 1 : 0.5 }));
    }));
    L.flat().forEach(p => k.push(s('circle', { cx: p[0], cy: p[1], r: 10, fill: C.card, stroke: C.cyan, 'stroke-width': 2 })));
    k.push(T_(250, 150, 'Epochs done', C.muted, 15, 'start'), T_(250, 178, epochs, C.cyan, 26, 'start', true),
      T_(370, 150, 'Updates', C.muted, 15, 'start'), T_(370, 178, updates, C.violet, 26, 'start', true),
      T_(250, 218, `Weight A = ${fmt(r2(w))}`, C.amber, 16, 'start', true));
    // loss chart
    const X0 = 50, X1 = 462, Y0 = 280, Y1 = 362, n = Math.max(10, updates), top = Math.max(3, ...losses);
    const cy = v => Y1 - (v - 1) / (top - 1) * (Y1 - Y0);
    k.push(T_(X0, 266, 'Loss on all ten cards', C.ink, 15, 'start'), s('line', { x1: X0, x2: X0, y1: Y0, y2: Y1, stroke: C.muted }), s('line', { x1: X0, x2: X1, y1: Y1, y2: Y1, stroke: C.muted }),
      T_(X0 - 6, Y0 + 5, fmt(r2(top)), C.muted, 14, 'end'), T_(X0 - 6, Y1 + 5, '1', C.muted, 14, 'end'),
      T_(X0, Y1 + 22, '0', C.muted, 14, 'start'), T_(X1, Y1 + 22, `update ${n}`, C.muted, 14, 'end'));
    for (let e = per; e < n; e += per) { const x = X0 + (X1 - X0) * e / n; if (n / per <= 30) k.push(s('line', { x1: x, x2: x, y1: Y0, y2: Y1, stroke: C.line })); }
    k.push(s('polyline', { points: losses.map((v, i) => `${X0 + (X1 - X0) * i / n},${cy(v)}`).join(' '), fill: 'none', stroke: C.green, 'stroke-width': 2.5 }));
    svg.replaceChildren(...k);

    const lines = ['updates per epoch = cards ÷ cards per batch', [`                  = 10 ÷ ${bs} = ${per}`, C.amber], `updates so far    = ${updates}`, `epochs done       = ${epochs}`];
    if (last) lines.push('', [`batch: cards ${last.idx.join(', ')}`, C.violet], `weight A = ${fmt(r2(last.old))} − 0.1 × (${fmt(r2(last.mg))}) ${[last.old, last.mg, last.nw].every(v => Math.abs(v - r2(v)) < 1e-9) ? '=' : '≈'} ${fmt(r2(last.nw))}`);
    lines.push([`loss on all cards = ${fmt(r2(losses.at(-1)))}`, C.green]);
    fbox(box, lines);
    note.textContent = !shuffle && epochs >= 1 ? 'Shuffling is off, so every epoch repeats the same groups in the same order.'
      : shuffle && epochs >= 1 ? 'Shuffling is on: each new epoch mixes the cards, so the groups usually change.'
      : 'The dashed amber lines split the row into mini-batches. Faint lines on the loss chart mark the end of each epoch.';
    chal.update({ bs, epochs, shuffle, mixed, pos: pos >= 10 ? 0 : pos });
  }
  drawCtl(); reset();
  return stop;
}
