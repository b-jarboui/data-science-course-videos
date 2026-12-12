// 17.2.11 Try it: early stopping with patience.
// Lesson numbers: training loss 0.9, 0.6, 0.4, 0.3, 0.2; validation loss 1, 0.7, 0.5, 0.6, 0.8 (later epochs continue the trend).
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, fmt, challenges } = kit;
  const LT = [0.9, 0.6, 0.4, 0.3, 0.2, 0.16, 0.13, 0.11, 0.1, 0.09, 0.08, 0.07];
  const LV = [1, 0.7, 0.5, 0.6, 0.8, 0.7, 0.9, 1, 1.1, 1.2, 1.25, 1.3];
  const r2 = v => Math.round(v * 100) / 100;
  let tr = LT, va = LV, random = false, patience = 2, ep, best, bestEp, wait, stopped, restored, timer = null;
  const svg = s('svg', { viewBox: '0 0 480 420' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div'), counter = pill('Epoch 0', C.green);
  const patRow = h('div', { class: 'sim-row' });
  const play = btn('Play', toggle);
  const speed = h('input', { type: 'range', min: 1, max: 6, step: 1, value: 2, 'aria-label': 'Speed', oninput: () => { if (timer) { stop(); toggle(); } } });

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: early stopping'),
    h('p', { class: 'sub' }, 'Press "Next epoch" to train one more pass. Only the training cards change the weights; the validation cards check the network. The best weights so far are kept in the saved box.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Next epoch', step, 'go'), play, btn('Reset', reset), btn('New data', () => { makeData(); reset(); }), counter),
        patRow, h('div', { class: 'sim-row' }, btn('Lesson numbers', () => { tr = LT; va = LV; random = false; reset(); }), h('label', {}, 'Speed ', speed))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function drawPat() {
    patRow.replaceChildren(h('span', {}, 'Patience:'), ...[1, 2, 3, 4].map(n => btn(String(n), () => { patience = n; drawPat(); reset(); }, n === patience ? 'go' : 'ghost')));
  }
  const chal = challenges(ch, [
    { text: 'With patience 2 and the lesson numbers, run until training stops. Which epoch’s weights come back?', check: st => st.stopped && st.patience === 2 && !st.random,
      why: 'Epochs 4 and 5 bring no new low, so training stops after epoch 5 and returns the epoch 3 weights (validation 0.5).' },
    { text: 'Set patience to 1 and run again. When does it stop now?', check: st => st.stopped && st.patience === 1 && !st.random,
      why: 'One epoch without improvement is enough: it stops after epoch 4, a little sooner.' },
    { text: 'Press "New data" and run to the stop. Is the returned epoch the one with the lowest validation loss?', check: st => st.stopped && st.random,
      why: 'Yes: the saved box always holds the weights from the lowest validation loss seen so far.' },
    { text: 'With new data, try patience 4. Does the network sometimes find a lower validation loss later?', check: st => st.stopped && st.random && st.patience === 4,
      why: 'Sometimes it does: more patience can find a later low, but it costs more epochs, and too little patience can stop too soon.' },
  ]);

  function makeData() {
    random = true; const k = rnd(3, 6), dip = Math.random() < 0.6 ? rnd(k + 2, k + 4) : -1;
    tr = []; va = [];
    for (let e = 1; e <= 12; e++) {
      tr.push(r2(0.08 + 0.95 * Math.exp(-e / 2.6)));
      let v = 0.45 + 0.04 * (e - k) ** 2 / (e < k ? 1 : 1.6) + rnd(-4, 4) / 100;
      if (e === dip) v = 0.42 + rnd(-3, 3) / 100;
      va.push(r2(Math.max(0.3, v)));
    }
  }
  function reset() { stop(); ep = 0; best = Infinity; bestEp = 0; wait = 0; stopped = false; restored = false; draw(); }
  function step() {
    if (stopped || ep >= 12) return stop();
    const v = va[ep]; ep++;
    if (v < best) { best = v; bestEp = ep; wait = 0; } else wait++;
    if (wait >= patience || ep >= 12) { stopped = true; restored = true; stop(); }
    draw();
  }
  function stop() { clearInterval(timer); timer = null; play.textContent = 'Play'; }
  function toggle() { if (timer) return stop(); if (stopped) reset(); play.textContent = 'Pause'; timer = setInterval(step, 1000 / +speed.value); }

  const T_ = (x, y, str, col, size = 15, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);
  function draw() {
    const k = [];
    const cols = [[25, 55, 85].map(y => [34, y]), [25, 55, 85].map(y => [104, y]), [40, 70].map(y => [174, y])];
    for (let a = 0; a < 2; a++) cols[a].forEach((p, i) => cols[a + 1].forEach((q, j) => k.push(s('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: (i + j) % 2 ? C.pink : C.cyan, 'stroke-width': 1.3, 'stroke-opacity': 0.5 }))));
    cols.flat().forEach(([x, y]) => k.push(s('circle', { cx: x, cy: y, r: 9, fill: C.card, stroke: C.cyan, 'stroke-width': 2 })));
    k.push(s('rect', { x: 214, y: 14, width: 120, height: 70, rx: 8, fill: C.bg, stroke: restored ? C.green : C.amber, 'stroke-width': 2 }),
      T_(274, 38, 'saved box', C.muted, 14), T_(274, 66, bestEp ? `epoch ${bestEp}` : 'empty', restored ? C.green : C.amber, 17, 'middle', true),
      T_(350, 38, 'no new low:', C.muted, 14, 'start'), T_(350, 66, `${wait} of ${patience}`, wait >= patience ? C.pink : C.ink, 17, 'start', true));
    // loss chart
    const X0 = 56, X1 = 462, Y0 = 140, Y1 = 360, cx = e => X0 + (X1 - X0) * (e - 1) / 11, top = 1.4, cy = v => Y1 - v / top * (Y1 - Y0);
    k.push(T_(X0, 118, 'Loss after each epoch', C.ink, 15, 'start'), T_(X1, 118, 'validation', C.amber, 15, 'end', true), T_(X1 - 106, 118, 'training', C.cyan, 15, 'end'),
      s('line', { x1: X0, x2: X0, y1: Y0, y2: Y1, stroke: C.muted }), s('line', { x1: X0, x2: X1, y1: Y1, y2: Y1, stroke: C.muted }));
    for (const v of [0, 0.4, 0.8, 1.2]) k.push(T_(X0 - 6, cy(v) + 5, fmt(r2(v)), C.muted, 14, 'end'), s('line', { x1: X0, x2: X1, y1: cy(v), y2: cy(v), stroke: C.line }));
    for (let e = 1; e <= 12; e++) k.push(T_(cx(e), Y1 + 20, e, e === bestEp ? C.green : C.muted, 14));
    k.push(T_((X0 + X1) / 2, Y1 + 44, 'epoch', C.muted, 14));
    if (bestEp) k.push(s('line', { x1: cx(bestEp), x2: cx(bestEp), y1: Y0, y2: Y1, stroke: C.green, 'stroke-dasharray': '5 4' }));
    [[tr, C.cyan], [va, C.amber]].forEach(([d, col]) => {
      if (ep > 1) k.push(s('polyline', { points: d.slice(0, ep).map((v, i) => `${cx(i + 1)},${cy(v)}`).join(' '), fill: 'none', stroke: col, 'stroke-width': 2.5 }));
      d.slice(0, ep).forEach((v, i) => k.push(s('circle', { cx: cx(i + 1), cy: cy(v), r: 4.5, fill: col })));
    });
    if (stopped) k.push(T_(cx(ep) > 300 ? cx(ep) - 8 : cx(ep) + 8, Y0 + 14, 'STOP', C.pink, 15, cx(ep) > 300 ? 'end' : 'start', true));
    svg.replaceChildren(...k);

    const lines = ['stop when epochs in a row', `without a new low = patience (${patience})`];
    if (ep) lines.push('', `epoch ${ep}: training ${fmt(tr[ep - 1])}`, [`         validation ${fmt(va[ep - 1])}`, C.amber],
      va[ep - 1] === best && bestEp === ep ? ['new lowest → save weights, counter = 0', C.green] : [`no new low → counter = ${wait}`, C.pink],
      `lowest so far: ${fmt(best)} (epoch ${bestEp})`);
    if (stopped) lines.push(['Stopped. Weights from epoch ' + bestEp + ' restored.', C.green]);
    fbox(box, lines);
    counter.textContent = `Epoch ${ep}`;
    note.textContent = stopped ? `Training loss kept falling, but validation stopped improving. The network goes back to epoch ${bestEp}, its best on new pictures.`
      : ep >= 2 && va[ep - 1] > va[ep - 2] && tr[ep - 1] < tr[ep - 2] ? 'Training loss falls but validation loss rises: a sign of overfitting.'
      : 'Both losses are watched, but only the validation loss decides when to stop.';
    chal.update({ stopped, patience, random });
  }
  drawPat(); reset();
  return stop;
}
