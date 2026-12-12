// 17.2.10 Try it: dropout on four hidden activations (2, 4, 6, 8).
// Each training step tosses a coin per neuron; kept activations are divided by the keep chance.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, fmt, challenges } = kit;
  const A = [2, 4, 6, 8];
  const r = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
  let p = 0.5, keep = [true, true, true, true], tossed = false, predict = false, third = [], timer = null, lastP = null;
  const svg = s('svg', { viewBox: '0 0 480 420' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div'), counter = pill('Training steps 0', C.green);
  const pIn = h('input', { type: 'range', min: 0.25, max: 1, step: 0.25, value: 0.5, 'aria-label': 'Chance of keeping' });
  const pOut = h('output', {}, '0.5');
  pIn.oninput = () => { p = +pIn.value; pOut.textContent = p; third = []; tossed = false; keep = [true, true, true, true]; draw(); };
  const modeBtn = btn('', () => { predict = !predict; stop(); draw(); });
  const play = btn('Run many steps', toggle);

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: dropout'),
    h('p', { class: 'sub' }, 'Four hidden neurons give 2, 4, 6 and 8. Each training step tosses a coin for every neuron: dropped neurons give 0, kept ones are divided by the chance of keeping.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Toss the coins (one step)', toss, 'go'), play, btn('Reset', reset), counter),
        h('div', { class: 'sim-row' }, h('label', {}, 'Chance of keeping ', pIn, ' ', pOut), modeBtn)),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Toss the coins once. Which neurons were dropped this time?', check: st => st.steps >= 1 && !st.predict,
      why: 'Each neuron has its own coin, so a different group is dropped at each training step.' },
    { text: 'Run at least 100 steps. Where does the mean for neuron 3 settle?', check: st => st.steps >= 100 && st.p === 0.5,
      why: 'Kept half the time as 12 and dropped half the time as 0, so the mean comes close to 6, the original value.' },
    { text: 'Set the chance of keeping to 0.25 and toss. What does a kept 6 become?', check: st => st.p === 0.25 && st.steps >= 1 && st.kept3,
      why: '6 ÷ 0.25 = 24. Kept only a quarter of the time, it is made four times bigger, so the mean is still 6.' },
    { text: 'Switch to "Making predictions". What reaches the next layer?', check: st => st.predict,
      why: 'Dropout is turned off for predictions, so all four activations pass unchanged: 2, 4, 6 and 8.' },
  ]);

  function toss() {
    if (predict) { predict = false; }
    keep = A.map(() => Math.random() < p); tossed = true; lastP = p;
    third.push(keep[2] ? A[2] / p : 0); if (third.length > 2000) third.shift();
    draw();
  }
  function reset() { stop(); third = []; tossed = false; keep = [true, true, true, true]; draw(); }
  function stop() { clearInterval(timer); timer = null; play.textContent = 'Run many steps'; }
  function toggle() { if (timer) return stop(); predict = false; play.textContent = 'Pause'; timer = setInterval(() => { for (let i = 0; i < 4; i++) toss(); if (third.length >= 1000) stop(); }, 60); }

  const T_ = (x, y, str, col, size = 15, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);
  function draw() {
    const on = i => predict || !tossed || keep[i];
    const outv = A.map((a, i) => predict || !tossed ? a : keep[i] ? a / p : 0);
    const k = [], inp = [50, 100, 150].map(y => [40, y]), hid = [30, 75, 120, 165].map(y => [200, y]), outp = [75, 125].map(y => [360, y]);
    inp.forEach((a, i) => hid.forEach((b, j) => k.push(s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: (i + j) % 2 ? C.pink : C.cyan, 'stroke-width': 1.2, 'stroke-opacity': 0.45 }))));
    hid.forEach((a, i) => outp.forEach((b, j) => k.push(s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: on(i) ? ((i + j) % 2 ? C.pink : C.cyan) : '#2a3150', 'stroke-width': on(i) ? 1 + outv[i] / 6 : 1, 'stroke-opacity': on(i) ? 0.85 : 0.6, 'stroke-dasharray': on(i) ? null : '4 4' }))));
    inp.forEach(([x, y]) => k.push(s('circle', { cx: x, cy: y, r: 12, fill: C.card, stroke: C.cyan, 'stroke-width': 2 })));
    outp.forEach(([x, y]) => k.push(s('circle', { cx: x, cy: y, r: 12, fill: C.card, stroke: C.cyan, 'stroke-width': 2 })));
    hid.forEach(([x, y], i) => {
      k.push(s('circle', { cx: x, cy: y, r: 18, fill: on(i) ? C.card : '#05070f', stroke: on(i) ? C.amber : '#3a4466', 'stroke-width': 2.5 }),
        T_(x, y + 5, fmt(r(outv[i])), on(i) ? C.ink : C.muted, 15, 'middle', true),
        T_(x - 30, y + 5, `${A[i]} →`, C.muted, 14, 'end'));
      if (tossed && !predict) k.push(T_(x + 30, y + 5, keep[i] ? 'keep' : 'drop', keep[i] ? C.green : C.pink, 14, 'start'));
    });
    k.push(T_(200, 205, predict ? 'making predictions: dropout off' : 'hidden layer (training)', C.muted, 14));
    // running mean of neuron 3
    const X0 = 56, X1 = 462, Y0 = 262, Y1 = 380, n = third.length, top = Math.max(12, 6 / p * 1.05);
    const cy = v => Y1 - v / top * (Y1 - Y0);
    k.push(T_(X0, 245, 'Neuron 3: mean of its training outputs', C.ink, 15, 'start'), s('line', { x1: X0, x2: X0, y1: Y0, y2: Y1, stroke: C.muted }), s('line', { x1: X0, x2: X1, y1: Y1, y2: Y1, stroke: C.muted }),
      T_(X0 - 6, Y0 + 5, fmt(r(top, 1)), C.muted, 14, 'end'), T_(X0 - 6, Y1 + 5, '0', C.muted, 14, 'end'), T_(X0 - 6, cy(6) + 5, '6', C.green, 14, 'end'),
      s('line', { x1: X0, x2: X1, y1: cy(6), y2: cy(6), stroke: C.green, 'stroke-dasharray': '5 5' }), T_(X1, Y1 + 20, `${Math.max(n, 10)} steps`, C.muted, 14, 'end'));
    if (n) {
      let sum = 0; const pts = third.map((v, i) => { sum += v; return `${X0 + (X1 - X0) * (i + 1) / Math.max(n, 10)},${cy(sum / (i + 1))}`; });
      k.push(s('polyline', { points: `${X0},${cy(third[0])} ` + pts.join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 2.5 }));
    }
    svg.replaceChildren(...k);

    const mean = n ? third.reduce((a, b) => a + b, 0) / n : 0;
    const lines = predict ? ['Making predictions: dropout is off.', ['activations pass unchanged:', C.green], ['2, 4, 6, 8', C.green]]
      : ['kept    = activation ÷ chance of keeping', 'dropped = 0'];
    if (!predict && tossed) lines.push('', ...A.map((a, i) => [keep[i] ? `${a} ÷ ${fmt(p)} = ${fmt(r(a / p))}` : `${a} → dropped → 0`, keep[i] ? C.green : C.pink]));
    if (!predict) lines.push([`neuron 3 mean after ${n} steps = ${fmt(r(mean))}`, C.amber]);
    fbox(box, lines);
    counter.textContent = `Training steps ${n}`;
    modeBtn.textContent = predict ? 'Back to training' : 'Making predictions';
    modeBtn.className = 'sim-btn ' + (predict ? 'go' : 'ghost');
    note.textContent = predict ? 'For a new parcel label every neuron is used, so the prediction does not depend on coin tosses.'
      : p === 1 ? 'With a keeping chance of 1 nothing is ever dropped, so dropout does nothing.'
      : p === 0.25 ? 'Dropping three neurons in four on average makes learning difficult, even though the mean stays right.'
      : 'Over many steps the mean of the kept-and-scaled values stays close to the original activation.';
    chal.update({ steps: n, predict, p, kept3: tossed && keep[2] && lastP === p });
  }
  reset();
  return stop;
}
