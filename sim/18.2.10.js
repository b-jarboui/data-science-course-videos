// 18.2.10 Try it: diffusion sampling. Part 1 trains the weight w of reverse step 1 (loss = 1 − 2w + 2w², best w = 0.5).
// Part 2 starts from a random noisy rim and runs reverse steps: predicted mean = 3 + weight × (x − 3), plus fresh noise with variance = weight.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, challenges } = kit;
  const fmt = x => { const v = Math.round(x * 1e4) / 1e4; return (v < 0 ? '−' : '') + String(Math.abs(v)); };
  const r = (x, d = 3) => Math.round(x * 10 ** d) / 10 ** d;
  const gauss = () => { const u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  let w = 0, lr = 0.125, hist = [], last = null, timer = null, flash = 0, flashT = null, fromZero = true;
  let path = [], notes = [], lessonDone = false, gen = null;

  const svg = s('svg', { viewBox: '0 0 500 520' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div'), counter = pill('Training step 0', C.green);
  const lrIn = h('input', { type: 'range', min: 0.025, max: 0.6, step: 0.025, value: 0.125, 'aria-label': 'Learning rate' }), lrOut = h('output', {}, '0.125');
  lrIn.oninput = () => { lr = r(+lrIn.value); lrOut.textContent = fmt(lr); draw(); };
  const playB = btn('Play', () => timer ? stop() : play());

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: diffusion sampling'),
    h('p', { class: 'sub' }, 'First train the denoising network’s weight for reverse step 1. Then start from random noise and walk back three reverse steps to a new rim.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Train one step', step, 'go'), playB, btn('Reset training', resetTrain), counter),
        h('div', { class: 'sim-row' }, h('label', {}, 'Learning rate ', lrIn, ' ', lrOut)),
        h('div', { class: 'sim-row' },
          btn('Reverse one step', reverseOne, 'go'),
          btn('Lesson numbers (start at 7)', lessonPath),
          btn('Generate 1000 shapes', genMany))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const loss = v => 1 - 2 * v + 2 * v * v, grad = v => -2 + 4 * v;
  const weight = t => t === 3 ? 0.75 : t === 2 ? 2 / 3 : w;
  const wName = t => t === 3 ? '3/4' : t === 2 ? '2/3' : fmt(r(w, 4));

  const chal = challenges(ch, [
    { text: 'With learning rate 0.125, train 3 steps from weight 0. Read the weight and the loss.', check: st => st.n >= 3 && st.lr === 0.125 && st.fromZero,
      why: 'The weight goes 0 → 0.25 → 0.375 → 0.4375 and the loss falls 1 → 0.63 → 0.53 → 0.51.' },
    { text: 'Press Play until the weight settles. What are the weight and the loss?', check: st => Math.abs(st.w - 0.5) < 0.001,
      why: 'Both reach 0.5: keep half the distance from 3. That is the best weight for reverse step 1.' },
    { text: 'Press “Lesson numbers” and follow 7 back to a new shape.', check: st => st.lessonDone,
      why: '7 → 4.5 → 3.5 → 3.75. The new shape 1, 3, 3.75 is not one of the original shapes.' },
    { text: 'Reset the training to weight 0, then generate 1000 shapes. What happens to the variety?', check: st => st.gen && st.gen.w === 0,
      why: 'The untrained last step always predicts 3 and adds no noise, so every new rim is 3: no variety at all.' },
  ]);

  function resetTrain() { stop(); w = 0; fromZero = true; last = null; hist = [loss(w)]; gen = null; draw(); }
  function step() {
    if (Math.abs(w) > 1e3) return stop();
    const g = grad(w), old = w; w = w - lr * g; last = { old, g, d: -lr * g };
    if (lr !== 0.125) fromZero = false;
    hist.push(loss(w)); if (hist.length > 300) hist.splice(1, 1);
    flash = 1; clearTimeout(flashT); flashT = setTimeout(() => { flash = 0; draw(); }, 350);
    draw();
  }
  function play() { playB.textContent = 'Pause'; timer = setInterval(() => { step(); if (Math.abs(w) > 1e3 || (last && Math.abs(last.d) < 1e-6)) stop(); }, 450); }
  function stop() { clearInterval(timer); timer = null; playB.textContent = 'Play'; }
  function reverseOne() {
    if (!path.length || path.length === 4) { path = [r(3 + 2 * gauss(), 1)]; notes = []; draw(); return; }
    const t = 4 - path.length, x = path[path.length - 1], pred = 3 + weight(t) * (x - 3), e = r(Math.sqrt(Math.max(0, weight(t))) * gauss(), 1);
    notes.push({ t, x, pred, e }); path.push(r(pred + e, 4)); draw();
  }
  function lessonPath() {
    path = [7]; notes = []; const E = [-1.5, -0.5, 0.5], W = [0.75, 2 / 3, 0.5];
    for (let i = 0; i < 3; i++) { const x = path[i], pred = 3 + W[i] * (x - 3); notes.push({ t: 3 - i, x, pred, e: E[i], lessonW: i === 2 }); path.push(r(pred + E[i], 4)); }
    lessonDone = true; draw();
  }
  function genMany() {
    const out = [];
    for (let i = 0; i < 1000; i++) { let x = 3 + 2 * gauss(); for (let t = 3; t >= 1; t--) x = 3 + weight(t) * (x - 3) + Math.sqrt(Math.max(0, weight(t))) * gauss(); out.push(x); }
    const m = out.reduce((a, b) => a + b, 0) / 1000; gen = { w: r(w, 4), m, v: out.reduce((a, b) => a + (b - m) ** 2, 0) / 1000 }; draw();
  }

  const T = (x, y, str, col, size = 15, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);
  const node = (x, y, label, col, rad = 18) => [s('circle', { cx: x, cy: y, r: rad, fill: C.card, stroke: col, 'stroke-width': 2.5 }), T(x, y + 5, label, C.ink, 14, 'middle', true)];
  const show = v => Math.abs(v) >= 1000 ? 'very big' : fmt(r(v, 4));

  function draw() {
    const k = [], n = hist.length - 1;
    // denoising network: noisy rim and step number -> hidden -> predicted mean
    const IN = [[40, 50], [40, 120]], HID = [[150, 40], [150, 85], [150, 130]], OUT = [260, 85];
    IN.forEach((a, i) => HID.forEach((b, j) => k.push(s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: flash ? C.violet : (i + j) % 2 ? C.pink : C.cyan, 'stroke-width': flash ? 3 : 1.5, 'stroke-opacity': flash ? 0.95 : 0.6 }))));
    HID.forEach((a, j) => k.push(s('line', { x1: a[0], y1: a[1], x2: OUT[0], y2: OUT[1], stroke: flash ? C.violet : j % 2 ? C.pink : C.cyan, 'stroke-width': flash ? 3 : 1.5, 'stroke-opacity': flash ? 0.95 : 0.6 })));
    k.push(...node(...IN[0], 'x', C.cyan), ...node(...IN[1], 't', C.cyan), ...HID.flatMap(p => node(...p, '', C.muted, 13)), ...node(...OUT, 'mean', C.amber, 26));
    k.push(T(40, 162, 'noisy rim, step', C.muted, 14, 'start'), T(300, 80, 'predicted mean', C.amber, 14, 'start'), T(300, 102, '= 3 + w × (x − 3)', C.amber, 14, 'start'),
      T(300, 135, `w = ${show(w)}`, C.green, 16, 'start', true), flash ? T(205, 22, '← gradient', C.violet, 14, 'middle', true) : null);
    // loss curve for reverse step 1
    const GX0 = 46, GX1 = 485, GY0 = 200, GY1 = 290, top = Math.max(1.1, ...hist.map(v => Math.min(v, 5)));
    const N = Math.max(10, n), gx = i => GX0 + (GX1 - GX0) * i / N, gy = v => GY1 - Math.min(1, v / top) * (GY1 - GY0);
    k.push(s('line', { x1: GX0, x2: GX0, y1: GY0, y2: GY1, stroke: C.muted }), s('line', { x1: GX0, x2: GX1, y1: GY1, y2: GY1, stroke: C.muted }),
      s('line', { x1: GX0, x2: GX1, y1: gy(0.5), y2: gy(0.5), stroke: C.green, 'stroke-dasharray': '4 5', 'stroke-opacity': 0.6 }),
      T(GX0 - 6, GY0 + 5, fmt(r(top, 1)), C.muted, 14, 'end'), T(GX0 - 6, gy(0.5) + 5, '0.5', C.green, 14, 'end'), T(GX0 - 6, GY1 + 5, '0', C.muted, 14, 'end'),
      T(GX0, 186, 'loss for reverse step 1', C.amber, 14, 'start'), T(GX1, GY1 + 20, `${N} steps`, C.muted, 14, 'end'),
      s('polyline', { points: hist.map((v, i) => `${gx(i)},${gy(v)}`).join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 3 }));
    // sampling path: reverse steps 3 -> 0
    const SX0 = 60, SX1 = 330, SY0 = 345, SY1 = 485, sx = i => SX0 + (SX1 - SX0) * i / 3, sy = v => SY1 - (Math.max(-1, Math.min(9, v)) + 1) / 10 * (SY1 - SY0);
    k.push(T(SX0 - 30, 330, 'reverse sampling', C.violet, 14, 'start'), s('line', { x1: SX0, x2: SX0, y1: SY0, y2: SY1, stroke: C.muted }), s('line', { x1: SX0, x2: SX1, y1: SY1, y2: SY1, stroke: C.muted }),
      s('line', { x1: SX0, x2: SX1, y1: sy(3), y2: sy(3), stroke: C.cyan, 'stroke-dasharray': '4 5', 'stroke-opacity': 0.5 }), T(SX0 - 6, sy(3) + 5, '3', C.cyan, 14, 'end'),
      T(SX0 - 6, sy(9) + 5, '9', C.muted, 14, 'end'), T(SX0 - 6, sy(-1) + 5, '−1', C.muted, 14, 'end'));
    ['start', 'step 3', 'step 2', 'step 1'].forEach((lab, i) => k.push(T(sx(i), SY1 + 20, lab, C.muted, 14)));
    notes.forEach((o, i) => k.push(s('circle', { cx: sx(i + 1), cy: sy(o.pred), r: 4, fill: 'none', stroke: C.amber, 'stroke-width': 2 })));
    if (path.length > 1) k.push(s('polyline', { points: path.map((v, i) => `${sx(i)},${sy(v)}`).join(' '), fill: 'none', stroke: C.violet, 'stroke-width': 2.5 }));
    path.forEach((v, i) => k.push(s('circle', { cx: sx(i), cy: sy(v), r: 6, fill: i === 3 ? C.green : C.violet })));
    if (!path.length) k.push(T((SX0 + SX1) / 2, 420, 'press “Reverse one step”', C.muted, 14));
    // the new pottery shape
    if (path.length === 4) {
      const cx = 420, u = 12, by = 480, m = [1, 3, Math.max(0, Math.min(6, path[3]))];
      const R = m.map((v, i) => `${cx + v * u},${by - i * 50}`), Lf = m.map((v, i) => `${cx - v * u},${by - i * 50}`).reverse();
      k.push(s('polygon', { points: [...R, ...Lf].join(' '), fill: C.green, 'fill-opacity': 0.15, stroke: C.green, 'stroke-width': 3, 'stroke-linejoin': 'round' }), T(cx, 350, `1, 3, ${fmt(r(path[3], 2))}`, C.green, 15, 'middle', true));
    }
    svg.replaceChildren(...k);

    const lines = last ? [`weight ${show(last.old)} − ${fmt(lr)} × (${show(last.g)})`, [`  = ${show(w)}   loss ${show(loss(w))}`, C.amber]] : [[`weight ${show(w)}   loss ${show(loss(w))}`, C.amber]];
    if (path.length) lines.push('', [`start: random rim ${fmt(path[0])}`, C.violet]);
    notes.forEach(o => lines.push(`step ${o.t}: 3 + ${o.lessonW ? '1/2' : wName(o.t)} × (${fmt(r(o.x, 2))} − 3) = ${fmt(r(o.pred, 2))}`, [`  + noise ${o.e < 0 ? '(' + fmt(o.e) + ')' : fmt(o.e)} = ${fmt(r(o.pred + o.e, 2))}`, C.violet]));
    if (gen) lines.push('', [`1000 new rims: mean ${fmt(r(gen.m, 2))}`, C.green], [`variance ${fmt(r(gen.v, 2))} (originals: 1)`, C.green]);
    fbox(box, lines);
    counter.textContent = `Training step ${n}`;
    note.textContent = Math.abs(w) > 5 ? 'The learning rate is too big: the weight jumps further away each step. Lower it and reset.'
      : gen && gen.w === 0 ? 'With weight 0 the last step ignores the noisy rim and adds no noise: every new rim is 3.'
      : path.length === 4 ? 'A new shape made from random noise. Reverse step 1 uses the weight you trained.'
      : 'Each reverse step keeps part of the distance from 3, then adds fresh random noise.';
    chal.update({ n, lr, fromZero, w, lessonDone, gen });
  }
  resetTrain();
  return () => { stop(); clearTimeout(flashT); };
}
