// 17.2.3 Try it: a loss landscape with a saddle point.
// Loss = 4 + x² − y² + y⁴ (the lesson's example). Tap the map to choose a start, then run gradient descent.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, fmt, challenges } = kit;
  const L = (x, y) => 4 + x * x - y * y + y ** 4;
  const gx = x => 2 * x, gy = y => -2 * y + 4 * y ** 3;
  const r = (v, d = 4) => { const p = 10 ** d; return Math.round(v * p) / p; };
  const sgn = v => (v < 0 ? '−' : '') + fmt(Math.abs(r(v)));
  const R = 1.2, MX = 30, MY = 30, MS = 260;              // map covers −1.2..1.2 in x and y
  const px = x => MX + (x + R) / (2 * R) * MS, py = y => MY + (R - y) / (2 * R) * MS;

  let sx = 0, sy = 0, x, y, losses, path, last, rose = false, fromSaddle = true, timer = null;
  const svg = s('svg', { viewBox: '0 0 480 470' });
  const heat = s('g'), over = s('g');
  svg.append(heat, over);
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div'), counter = pill('Step 0', C.green);
  const lr = h('input', { type: 'range', min: 0.05, max: 1.2, step: 0.05, value: 0.2, 'aria-label': 'Learning rate', oninput: () => { lrOut.textContent = lr.value; } });
  const lrOut = h('output', {}, '0.2');
  const speed = h('input', { type: 'range', min: 1, max: 10, step: 1, value: 4, 'aria-label': 'Speed', oninput: () => { if (timer) { stop(); toggle(); } } });
  const play = btn('Play', toggle);

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the loss landscape'),
    h('p', { class: 'sub' }, 'Light places mean high loss, dark places mean low loss. Tap the map to place the weights, then let gradient descent walk downhill.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Step', step, 'go'), play, btn('Reset', reset), counter),
        h('div', { class: 'sim-row' }, btn('Start at the saddle', () => start(0, 0)), btn('Push x by +0.1', () => start(r(x + 0.1, 6), y)), btn('Push y by +0.1', () => start(x, r(y + 0.1, 6))), btn('New start (random)', () => start(rnd(-10, 10) / 10, rnd(-10, 10) / 10))),
        h('div', { class: 'sim-row' }, h('label', {}, 'Learning rate ', lr, ' ', lrOut), h('label', {}, 'Speed ', speed))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Start at the saddle and press Step three times. Does the loss change?', check: st => st.fromSaddle && st.steps >= 3 && st.loss === 4,
      why: 'Both gradients are zero at the saddle, so every step changes nothing and the loss stays at 4.' },
    { text: 'From the saddle, push y by +0.1. What is the loss now?', check: st => st.x === 0 && Math.abs(st.y - 0.1) < 1e-9 && st.steps === 0,
      why: 'Loss = 4 + 0 − 0.01 + 0.0001 ≈ 3.99: lower than at the saddle, so downhill exists.' },
    { text: 'Now train until the loss is below 3.76.', check: st => st.loss < 3.76,
      why: 'Away from the saddle the gradient is not zero, so steps carry the weights to the valley at 3.75.' },
    { text: 'Find a learning rate where one step makes the loss go UP.', check: st => st.rose,
      why: 'A step that is too big jumps over the valley and lands higher up on the other side.' },
  ]);

  // static heat map
  const N = 24, cell = MS / N;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const xv = -R + (i + 0.5) * 2 * R / N, yv = R - (j + 0.5) * 2 * R / N, t = Math.min(1, (L(xv, yv) - 3.75) / 2.2);
    heat.append(s('rect', { x: MX + i * cell, y: MY + j * cell, width: cell + 0.5, height: cell + 0.5, fill: `rgb(${Math.round(15 + 230 * t)},${Math.round(30 + 160 * t)},${Math.round(70 + 40 * t)})` }));
  }
  heat.append(s('line', { x1: MX, x2: MX + MS, y1: py(0), y2: py(0), stroke: C.cyan, 'stroke-dasharray': '5 4', 'stroke-opacity': .7 }),
    s('line', { x1: px(0), x2: px(0), y1: MY, y2: MY + MS, stroke: C.pink, 'stroke-dasharray': '5 4', 'stroke-opacity': .7 }),
    s('rect', { x: MX, y: MY, width: MS, height: MS, fill: 'none', stroke: C.line }));
  const T_ = (xx, yy, str, col, size = 15, anchor = 'middle', bold) => s('text', { x: xx, y: yy, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);
  heat.append(T_(MX + MS / 2, 20, 'x track (dashed cyan)  ·  y track (pink)', C.muted, 14),
    T_(MX + MS - 8, py(0) - 8, 'x', C.cyan, 15, 'end'), T_(px(0) + 6, MY + MS + 18, 'y', C.pink, 15, 'start'));

  const toSvg = e => { const m = svg.getScreenCTM(); if (!m) return null; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(m.inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (!p || p.x < MX || p.x > MX + MS || p.y < MY || p.y > MY + MS) return;
    start(r((p.x - MX) / MS * 2 * R - R, 1), r(R - (p.y - MY) / MS * 2 * R, 1));
  });

  function start(a, b) { sx = a; sy = b; reset(); }
  function reset() { stop(); rose = false; x = sx; y = sy; fromSaddle = x === 0 && y === 0; losses = [L(x, y)]; path = [[x, y]]; last = null; draw(); }
  function step() {
    if (losses.length > 300 || Math.abs(x) > R || Math.abs(y) > R) return stop();
    const a = gx(x), b = gy(y), rate = +lr.value, old = [x, y], oldL = L(x, y);
    x = r(x - rate * a, 9); y = r(y - rate * b, 9);
    last = { old, a, b, rate };
    losses.push(L(x, y)); path.push([x, y]);
    if (L(x, y) > oldL + 1e-9) rose = true;
    if (Math.abs(x) > R || Math.abs(y) > R) stop();
    draw();
  }
  function stop() { clearInterval(timer); timer = null; play.textContent = 'Play'; }
  function toggle() { if (timer) return stop(); play.textContent = 'Pause'; timer = setInterval(step, 1000 / +speed.value); }

  function draw() {
    const cl = v => Math.max(-R, Math.min(R, v));
    const k = [s('polyline', { points: path.map(([a, b]) => `${px(cl(a))},${py(cl(b))}`).join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 2 }),
      s('circle', { cx: px(cl(x)), cy: py(cl(y)), r: 8, fill: C.amber, stroke: C.bg, 'stroke-width': 2 })];
    // readouts on the right
    const lv = L(x, y);
    k.push(T_(305, 60, 'x', C.cyan, 15, 'start'), T_(305, 82, sgn(x), C.ink, 17, 'start', true),
      T_(305, 115, 'y', C.pink, 15, 'start'), T_(305, 137, sgn(y), C.ink, 17, 'start', true),
      T_(305, 170, 'loss', C.green, 15, 'start'), T_(305, 192, Math.abs(lv) > 1e4 ? 'huge' : fmt(r(lv)), C.green, 17, 'start', true),
      T_(305, 225, 'gradients', C.muted, 15, 'start'), T_(305, 247, `${sgn(gx(x))}, ${sgn(gy(y))}`, C.ink, 15, 'start'));
    // loss chart
    const X0 = 50, X1 = 462, Y0 = 345, Y1 = 430, n = Math.max(10, losses.length - 1);
    const fin = losses.map(v => Math.min(v, 7)), top = Math.max(4.1, ...fin), lo = 3.7;
    const cy = v => Y1 - (Math.min(v, top) - lo) / (top - lo) * (Y1 - Y0);
    k.push(T_(X0, 330, 'Loss at each step (above 7 cut off)', C.ink, 15, 'start'), s('line', { x1: X0, x2: X0, y1: Y0, y2: Y1, stroke: C.muted }), s('line', { x1: X0, x2: X1, y1: Y1, y2: Y1, stroke: C.muted }),
      T_(X0 - 6, Y0 + 5, fmt(r(top, 2)), C.muted, 14, 'end'), T_(X0 - 6, Y1 + 5, '3.7', C.muted, 14, 'end'),
      T_(X0, Y1 + 22, '0', C.muted, 14, 'start'), T_(X1, Y1 + 22, `step ${n}`, C.muted, 14, 'end'),
      s('polyline', { points: losses.map((v, i) => `${X0 + (X1 - X0) * i / n},${cy(v)}`).join(' '), fill: 'none', stroke: C.green, 'stroke-width': 2.5 }));
    over.replaceChildren(...k);

    const lines = ['Loss = 4 + x² − y² + y⁴', `     = ${Math.abs(lv) > 1e4 ? 'huge' : fmt(r(lv))}`, `x gradient = 2x = ${sgn(gx(x))}`, `y gradient = −2y + 4y³ = ${sgn(gy(y))}`, [`downhill push along y = −(y gradient) = ${sgn(-gy(y))}`, C.muted]];
    if (last) lines.push('', [`x: ${sgn(last.old[0])} − ${fmt(last.rate)} × ${sgn(last.a)} = ${sgn(x)}`, C.cyan], [`y: ${sgn(last.old[1])} − ${fmt(last.rate)} × ${sgn(last.b)} = ${sgn(y)}`, C.pink]);
    fbox(box, lines);
    counter.textContent = `Step ${losses.length - 1}`;
    const flat = Math.abs(gx(x)) < 1e-4 && Math.abs(gy(y)) < 1e-4;
    note.textContent = Math.abs(x) > R || Math.abs(y) > R ? 'The steps were so big that the weights left the map. Lower the learning rate and press Reset.'
      : flat && Math.abs(lv - 4) < 1e-6 ? 'Saddle point: both gradients are zero, so gradient descent cannot move, even though lower places are nearby.'
      : flat ? 'Both gradients are nearly zero here: we are at the bottom of a valley.'
      : 'Each step moves against the gradients. Near the valley floor the gradients shrink, so the steps get smaller.';
    chal.update({ fromSaddle, steps: losses.length - 1, loss: r(lv), x, y, rose });
  }
  reset();
  return stop;
}
