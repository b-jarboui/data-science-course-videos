// 13.1.8 Try it: the widest empty strip (hard-margin support vector machine).
// An upright dividing line moves step by step towards the side with more room. The margin grows,
// the objective (weight magnitude squared / 2) falls, and the two closest fruits become the support vectors.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const PLUM = C.violet, APPLE = C.amber;
  const START = [[50, 3, 0], [150, 3, 0], [100, 2, 0], [100, 4, 0], [200, 3, 1], [400, 3, 1], [300, 1, 1], [300, 5, 1]];
  let fruits = START.map(f => f.slice()), lesson = true, moved = false, sel = 4;
  let line, hist, iter, last, timer = null, stepSize = 10;

  const pic = s('svg', { viewBox: '0 0 440 300', role: 'img', 'aria-label': 'Fruits, dividing line and empty strip' });
  const curve = s('svg', { viewBox: '0 0 440 170', role: 'img', 'aria-label': 'Objective by iteration' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), chHost = h('div');
  const speed = h('input', { type: 'range', min: 0.5, max: 3, step: 0.5, value: 1, 'aria-label': 'Speed' });
  const size = h('input', { type: 'range', min: 5, max: 25, step: 5, value: 10, 'aria-label': 'Size of each move in grams' });
  const sizeLabel = h('span', {}, 'Move size 10 g');
  const playB = btn('Play', toggle);
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: find the widest empty strip'),
    h('p', { class: 'sub' }, 'Purple circles are plums, orange squares are apples. Press Step to move the upright dividing line towards the side with more room, and watch the margin grow and the objective fall. To move a fruit, tap it (or press Next fruit) and use the arrow buttons.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, pic,
        h('div', { class: 'sim-row' }, btn('Step', () => { pause(); step(); }, 'go'), playB, btn('Reset', reset),
          h('label', {}, 'Speed ', speed)),
        h('div', { class: 'sim-row' }, h('label', {}, size, ' ', sizeLabel)),
        h('div', { class: 'sim-row' }, btn('Next fruit', () => { sel = (sel + 1) % fruits.length; draw(); }),
          btn('◀ lighter', () => nudge(-25, 0)), btn('heavier ▶', () => nudge(25, 0)),
          btn('Lower hue ▼', () => nudge(0, -1)), btn('Higher hue ▲', () => nudge(0, 1))),
        h('div', { class: 'sim-row' }, btn('New data', newData), btn('Lesson fruits', () => setData(START, true))), note),
      h('div', {}, h('div', { class: 'sim-card' }, box, curve), h('div', { class: 'sim-card' }, chHost)))));

  const chal = challenges(chHost, [
    { text: 'With the lesson fruits, press Step once. Does the line move towards the plums or the apples?',
      check: st => st.lesson && st.iter >= 1, why: 'Towards the apples: the gap to the nearest plum (10 g) was smaller than the gap to the nearest apple (40 g).' },
    { text: 'Keep stepping until the objective reaches 2.',
      check: st => st.lesson && st.obj === 2, why: 'At 175 g both gaps are 25 g, so the margin is 0.5 and the objective is 2 × 2 ÷ 2 = 2. It cannot get smaller.' },
    { text: 'Press Reset, change the move size, and reach an objective of 2 in a single move.',
      check: st => st.lesson && st.iter === 1 && st.obj === 2, why: 'A move of 15 g or more is cut to half the difference of the gaps (15 g), so one move lands exactly in the middle.' },
    { text: 'Move an apple among the plums until no straight line can separate the two groups.',
      check: st => st.moved && !st.anyLine, why: 'Now every straight line leaves some fruit on the wrong side, so a hard-margin machine finds no valid boundary.' },
  ]);

  const gaps = () => {
    const pl = fruits.filter(f => !f[2]).map(f => f[0]), ap = fruits.filter(f => f[2]).map(f => f[0]);
    const maxP = Math.max(...pl), minA = Math.min(...ap);
    return { maxP, minA, left: line - maxP, right: minA - line, ok: maxP < line && line < minA };
  };
  // can ANY straight line (tilted too) separate plums from apples? exact check over candidate directions
  function anyLine() {
    const P = fruits.map(f => [f[0] / 50, f[1], f[2]]), dirs = [];
    for (const a of P) for (const b of P) if (a !== b) {
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
      if (L) dirs.push([dx / L, dy / L], [-dy / L, dx / L], [dy / L, -dx / L]);
    }
    return dirs.some(([ux, uy]) => {
      const pr = P.map(p => [p[0] * ux + p[1] * uy, p[2]]);
      return Math.min(...pr.filter(p => p[1]).map(p => p[0])) - Math.max(...pr.filter(p => !p[1]).map(p => p[0])) > 1e-9;
    });
  }
  const margin = g => Math.min(g.left, g.right) / 50;   // grid units: 50 g per grid space
  const objective = m => (1 / m) ** 2 / 2;

  function reset() {
    pause();
    const g = gaps();
    line = g.maxP < g.minA ? g.maxP + (g.minA - g.maxP) / 5 : (g.maxP + g.minA) / 2;
    iter = 0; last = null;
    const g2 = gaps();
    hist = g2.ok ? [objective(margin(g2))] : [];
    draw();
  }
  function step() {
    const g = gaps();
    if (!g.ok) { pause(); draw(); return; }
    const diff = Math.abs(g.right - g.left);
    if (diff < 1e-9) { pause(); last = { settled: true }; draw(); return; }
    const mv = Math.min(stepSize, diff / 2) * (g.right > g.left ? 1 : -1), old = line;
    line += mv; iter++;
    last = { old, mv };
    hist.push(objective(margin(gaps())));
    draw();
  }
  function pause() { clearInterval(timer); timer = null; playB.textContent = 'Play'; }
  function toggle() {
    if (timer) return pause();
    playB.textContent = 'Pause';
    timer = setInterval(() => { const g = gaps(); if (!g.ok || Math.abs(g.right - g.left) < 1e-9) { pause(); draw(); } else step(); }, 1000 / +speed.value);
  }
  speed.addEventListener('input', () => { if (timer) { pause(); toggle(); } });
  size.addEventListener('input', () => { stepSize = +size.value; sizeLabel.textContent = `Move size ${stepSize} g`; });

  function setData(d, isLesson) { fruits = d.map(f => f.slice()); lesson = isLesson; moved = false; sel = 4; reset(); }
  function newData() {
    const used = new Set(), pick = (w0, w1) => {
      for (;;) { const f = [rnd(w0, w1) * 25, rnd(1, 5)]; const k = f.join(); if (!used.has(k)) { used.add(k); return f; } }
    };
    const cut = rnd(6, 10) * 25;
    setData([0, 0, 0, 0].map(() => [...pick(0, cut / 25 - 2), 0]).concat([0, 0, 0, 0].map(() => [...pick(cut / 25 + 1, 18), 1])), false);
  }
  function nudge(dw, dh) {
    const f = fruits[sel], w = Math.max(0, Math.min(450, f[0] + dw)), hu = Math.max(0, Math.min(6, f[1] + dh));
    if (fruits.some(o => o !== f && o[2] === f[2] && o[0] === w && o[1] === hu)) return;
    f[0] = w; f[1] = hu; lesson = false; moved = true; reset();
  }

  const X = w => 44 + w / 50 * 42, Y = v => 250 - v * 36;
  const T = (x, y, t, fill = C.muted, size = 13, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, t);
  pic.addEventListener('pointerdown', e => {
    const m = pic.getScreenCTM(); if (!m) return;
    const p = pic.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(m.inverse());
    const i = fruits.findIndex(f => Math.hypot(X(f[0]) - q.x, Y(f[1]) - q.y) < 16);
    if (i >= 0) { sel = i; draw(); }
  });

  function draw() {
    const g = gaps(), ok = g.ok, m = ok ? margin(g) : 0, k = [];
    for (let w = 0; w <= 450; w += 50) k.push(s('line', { x1: X(w), x2: X(w), y1: Y(0), y2: Y(6), stroke: C.line }),
      w % 100 === 0 ? T(X(w), 270, w) : null);
    for (let v = 0; v <= 6; v++) k.push(s('line', { x1: X(0), x2: X(450), y1: Y(v), y2: Y(v), stroke: C.line }), T(X(0) - 9, Y(v) + 4, v, C.muted, 13, 'end'));
    k.push(T(X(450), 292, 'weight (g) →', C.ink, 14, 'end'), T(8, 20, 'hue ↑', C.ink, 14, 'start'));
    if (ok) {
      k.push(s('rect', { x: X(line - m * 50), y: Y(6), width: X(line + m * 50) - X(line - m * 50), height: Y(0) - Y(6), fill: C.cyan, 'fill-opacity': 0.13 }),
        s('line', { x1: X(line), x2: X(line), y1: Y(0), y2: Y(6), stroke: C.cyan, 'stroke-width': 3 }),
        T(X(line), 20, `line ${fmt(line)} g`, C.cyan, 14, 'middle', 700));
    }
    const sv = ok && Math.abs(g.left - g.right) < 1e-9;
    fruits.forEach((f, i) => {
      const x = X(f[0]), y = Y(f[1]), col = f[2] ? APPLE : PLUM;
      const isSV = sv && (f[0] === g.maxP || f[0] === g.minA);
      if (isSV) k.push(s('circle', { cx: x, cy: y, r: 15, fill: 'none', stroke: C.green, 'stroke-width': 2.5 }));
      if (i === sel) k.push(s('circle', { cx: x, cy: y, r: 19, fill: 'none', stroke: C.ink, 'stroke-dasharray': '3 3' }));
      k.push(f[2] ? s('rect', { x: x - 8, y: y - 8, width: 16, height: 16, fill: col, rx: 2 }) : s('circle', { cx: x, cy: y, r: 9, fill: col }));
    });
    pic.replaceChildren(...k);
    drawCurve();
    const lines = [`Iteration ${iter + 1}`];
    if (!ok) {
      lines.push(['No upright line has all plums on the left and all apples on the right.', C.pink]);
      lines.push(anyLine() ? 'A tilted straight line could still separate them.' : ['No straight line of any tilt can separate them.', C.pink]);
    } else {
      if (last && last.mv) lines.push(`line ${fmt(last.old)} g → ${fmt(line)} g (moved ${fmt(Math.abs(last.mv))} g)`);
      lines.push(`gap to plum ${fmt(g.left)} g, gap to apple ${fmt(g.right)} g`,
        `margin = ${fmt(Math.min(g.left, g.right))} ÷ 50 = ${fmt(m)} grid units`,
        `strip width = 2 × ${fmt(Math.min(g.left, g.right))} = ${fmt(2 * Math.min(g.left, g.right))} g`,
        `weight magnitude = 1 ÷ ${fmt(m)} = ${fmt(1 / m)}`,
        [`objective = ${fmt(1 / m)}² ÷ 2 = ${fmt(Math.round(objective(m) * 1000) / 1000)}`, C.amber]);
    }
    fbox(box, lines);
    note.textContent = !ok ? 'The groups now overlap on the weight axis. Move the fruits back, or press Lesson fruits.'
      : sv ? (lesson ? 'Both gaps are equal: moving the line either way would shrink one gap. The ringed fruits are the support vectors.' : 'Both gaps are equal: this is the widest upright strip. With these fruits a tilted line might give a wider one.')
      : 'The line moves towards the side with more room, by the move size or by half the difference of the gaps, whichever is smaller.';
    chal.update({ lesson, moved, iter, obj: ok ? Math.round(objective(m) * 1000) / 1000 : null, anyLine: anyLine() });
  }
  function drawCurve() {
    const L = 46, R = 420, TOP = 28, B = 130, k = [T(L, 17, 'Objective', C.ink, 14, 'start'), T(R, 164, 'iteration', C.muted, 13, 'end')];
    const top = Math.max(2, ...hist), n = Math.max(4, hist.length - 1);
    const x = i => L + (R - L) * i / n, y = v => B - (B - TOP) * v / top;
    [0, top / 2, top].forEach(v => k.push(s('line', { x1: L, x2: R, y1: y(v), y2: y(v), stroke: C.line }), T(L - 6, y(v) + 4, fmt(Math.round(v * 10) / 10), C.muted, 13, 'end')));
    for (let i = 0; i <= n; i += Math.ceil(n / 5)) k.push(T(x(i), B + 18, i + 1));
    if (hist.length) k.push(s('polyline', { points: hist.map((v, i) => `${x(i)},${y(v)}`).join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 2.5 }),
      ...hist.map((v, i) => s('circle', { cx: x(i), cy: y(v), r: 4, fill: C.amber })));
    curve.replaceChildren(...k);
  }
  reset();
  return pause;
}
