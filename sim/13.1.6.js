// 13.1.6 Try it: LDA. Group centres + one shared spread give a straight boundary.
// Drag known fruits (snap to the grid) or the white diamond (half steps).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const COLS = [C.violet, '#fb923c'], NAMES = ['plum', 'apple'];
  const LESSON = [[1, 3, 0], [3, 3, 0], [2, 2, 0], [2, 4, 0], [4, 3, 1], [8, 3, 1], [6, 1, 1], [6, 5, 1]];
  let fruits = LESSON.map(f => f.slice()), d = [7, 7], lesson = true;

  const X0 = 46, Y0 = 380, U = 44, XM = 9, YM = 8;
  const px = x => X0 + x * U, py = y => Y0 - y * U;
  const svg = s('svg', { viewBox: '0 0 460 424', role: 'img', 'aria-label': 'Plums, apples, centres and the learned boundary' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), ch = h('div');

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: learn a straight boundary'),
    h('p', { class: 'sub' }, 'Drag a plum or an apple and watch the centres (crosses), the shared spread and the boundary. Drag empty space, or use the arrows, to move the white diamond.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('←', () => moveD(-0.5, 0)), btn('→', () => moveD(0.5, 0)), btn('↑', () => moveD(0, 0.5)), btn('↓', () => moveD(0, -0.5))),
        h('div', { class: 'sim-row' }, btn('New data', newData, 'go'), btn('Lesson fruits', restore))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With the lesson fruits, place the diamond at 150 g and hue 4. What label does it get?',
      check: st => st.lesson && st.d === '3,4', why: 'Plum: 2 ÷ 1.25 = 1.6 is smaller than 10 ÷ 1.25 = 8.' },
    { text: 'Move the diamond until its adjusted distances from both centres are equal.',
      check: st => Math.abs(st.D[0] - st.D[1]) < 1e-6, why: 'Equal adjusted distances means the diamond sits on the boundary.' },
    { text: 'Start from the lesson fruits and drag one apple farther right. Which way does the boundary move?',
      check: st => st.fromLesson && st.appleShiftRight, why: 'The apple centre moves right, so the line halfway between the centres moves right too.' },
    { text: 'Press New data and see the boundary learned from fresh groups.',
      check: st => st.random, why: 'Whatever the groups, LDA draws a straight line from the centres and the shared spread.' },
  ]);

  let random = false, fromLesson = true;
  function moveD(dx, dy) { d = [Math.max(0, Math.min(XM, d[0] + dx)), Math.max(0, Math.min(YM, d[1] + dy))]; draw(); }
  function newData() {
    const used = new Set(), out = [], cx = [rnd(1, 3), rnd(5, 7)], cy = [rnd(2, 6), rnd(2, 6)];
    for (let g = 0; g < 2; g++) for (let i = 0; i < 4; i++) {
      let x, y;
      do { x = Math.max(0, Math.min(XM, cx[g] + rnd(-2, 2))); y = Math.max(0, Math.min(YM, cy[g] + rnd(-2, 2))); } while (used.has(x + ',' + y));
      used.add(x + ',' + y); out.push([x, y, g]);
    }
    fruits = out; lesson = false; random = true; fromLesson = false; draw();
  }
  function restore() { fruits = LESSON.map(f => f.slice()); lesson = true; fromLesson = true; d = [7, 7]; draw(); }

  let drag = null;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  const grid = (p, st) => [Math.max(0, Math.min(XM, Math.round((p.x - X0) / U / st) * st)), Math.max(0, Math.min(YM, Math.round((Y0 - p.y) / U / st) * st))];
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e), i = fruits.findIndex(f => Math.hypot(px(f[0]) - p.x, py(f[1]) - p.y) < 16);
    drag = i >= 0 ? i : 'd'; svg.setPointerCapture(e.pointerId); move(e);
  });
  const move = e => {
    if (drag === null) return;
    const p = toSvg(e);
    if (drag === 'd') d = grid(p, 0.5);
    else {
      const [x, y] = grid(p, 1);
      if (fruits.some((f, j) => j !== drag && f[0] === x && f[1] === y)) return;
      if (fruits[drag][0] === x && fruits[drag][1] === y) return;
      fruits[drag] = [x, y, fruits[drag][2]]; lesson = false;
    }
    draw();
  };
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerup', () => { drag = null; });
  svg.addEventListener('pointercancel', () => { drag = null; });

  const T = (x, y, t, fill = C.muted, size = 13, anchor = 'middle', w = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': w }, t);
  const r2 = x => Math.round(x * 100) / 100;

  function fit() {
    const m = [0, 1].map(g => { const f = fruits.filter(q => q[2] === g); return [f.reduce((a, q) => a + q[0], 0) / f.length, f.reduce((a, q) => a + q[1], 0) / f.length]; });
    const sx = fruits.reduce((a, q) => a + (q[0] - m[q[2]][0]) ** 2, 0), sy = fruits.reduce((a, q) => a + (q[1] - m[q[2]][1]) ** 2, 0);
    const sxy = fruits.reduce((a, q) => a + (q[0] - m[q[2]][0]) * (q[1] - m[q[2]][1]), 0);
    let vx = Math.max(sx / 8, 0.05), vy = Math.max(sy / 8, 0.05), cv = sxy / 8;
    if (vx * vy - cv * cv < 0.01) { vx += 0.05; vy += 0.05; }    // guard: fruits all on one line
    const det = vx * vy - cv * cv;
    // adjusted (squared) distance of point (x, y) from centre c, using the shared variances and covariance
    const adj = (x, y, c) => { const a = x - c[0], b = y - c[1]; return (vy * a * a - 2 * cv * a * b + vx * b * b) / det; };
    return { m, sx, sy, sxy, vx, vy, cv, adj };
  }

  function draw() {
    const F = fit(), { m, vx, vy, cv, adj } = F;
    const D = m.map(c => adj(d[0], d[1], c));
    const k = [];
    // shaded regions
    const R = 0.25;
    for (let x = 0; x < XM; x += R) for (let y = 0; y < YM; y += R) {
      const cx = x + R / 2, cy = y + R / 2;
      const a = adj(cx, cy, m[0]), b = adj(cx, cy, m[1]);
      k.push(s('rect', { x: px(x), y: py(y + R), width: R * U + 0.5, height: R * U + 0.5, fill: COLS[a <= b ? 0 : 1], 'fill-opacity': 0.12 }));
    }
    for (let x = 0; x <= XM; x++) { k.push(s('line', { x1: px(x), x2: px(x), y1: py(0), y2: py(YM), stroke: C.line })); if (x % 2 === 0) k.push(T(px(x), Y0 + 18, x * 50)); }
    for (let y = 0; y <= YM; y++) { k.push(s('line', { x1: X0, x2: px(XM), y1: py(y), y2: py(y), stroke: C.line })); if (y % 2 === 0) k.push(T(X0 - 8, py(y) + 4, y, C.muted, 13, 'end')); }
    k.push(T(px(XM), 416, 'weight (g) →', C.ink, 14, 'end'), T(8, 18, 'hue ↑', C.ink, 14, 'start'));
    // boundary line: f(x, y) = adj(plum) − adj(apple) = 0 is straight, A x + B y = c0
    const f = (x, y) => adj(x, y, m[0]) - adj(x, y, m[1]), f0 = f(0, 0);
    const A = f(1, 0) - f0, B = f(0, 1) - f0, c0 = -f0;
    const pts = [];
    if (Math.abs(B) > 1e-9) [0, XM].forEach(x => pts.push([x, (c0 - A * x) / B]));
    else if (Math.abs(A) > 1e-9) [0, YM].forEach(y => pts.push([c0 / A, y]));
    k.push(s('defs', {}, s('clipPath', { id: 'lda-clip' }, s('rect', { x: X0, y: py(YM), width: XM * U, height: YM * U }))));
    if (pts.length) k.push(s('line', { x1: px(pts[0][0]), y1: py(pts[0][1]), x2: px(pts[1][0]), y2: py(pts[1][1]), stroke: C.amber, 'stroke-width': 3, 'stroke-dasharray': '8 6', 'clip-path': 'url(#lda-clip)' }));
    fruits.forEach(f => {
      const x = px(f[0]), y = py(f[1]);
      k.push(f[2] ? s('rect', { x: x - 9, y: y - 9, width: 18, height: 18, fill: COLS[1], rx: 2 }) : s('circle', { cx: x, cy: y, r: 10, fill: COLS[0] }));
    });
    m.forEach((c, g) => {
      const x = px(c[0]), y = py(c[1]);
      k.push(s('path', { d: `M${x - 11},${y}H${x + 11}M${x},${y - 11}V${y + 11}`, stroke: COLS[g], 'stroke-width': 4 }),
        s('path', { d: `M${x - 11},${y}H${x + 11}M${x},${y - 11}V${y + 11}`, stroke: '#fff', 'stroke-width': 1.5 }));
    });
    const dx = px(d[0]), dy = py(d[1]);
    k.push(s('polygon', { points: `${dx},${dy - 12} ${dx + 12},${dy} ${dx},${dy + 12} ${dx - 12},${dy}`, fill: '#fff', stroke: C.bg, 'stroke-width': 2 }));
    svg.replaceChildren(...k);

    const noCov = Math.abs(cv) < 1e-9, same = noCov && Math.abs(vx - vy) < 1e-9;
    const lines = [
      [`plum centre (${fmt(r2(m[0][0] * 50))} g, hue ${fmt(r2(m[0][1]))})`, COLS[0]],
      [`apple centre (${fmt(r2(m[1][0] * 50))} g, hue ${fmt(r2(m[1][1]))})`, COLS[1]],
      same ? `shared variance = ${fmt(F.sx)} ÷ 8 = ${fmt(r2(vx))}` : `shared variance: across ${fmt(r2(vx))}, up ${fmt(r2(vy))}`,
    ];
    if (!noCov) lines.push(`shared covariance = ${fmt(r2(cv))} (weight and hue move together)`);
    m.forEach((c, g) => {
      const ax = r2(d[0] - c[0]), ay = r2(d[1] - c[1]), sq = r2(ax * ax + ay * ay);
      lines.push([same ? `${NAMES[g]}: (${fmt(ax)}² + ${fmt(ay)}²) ÷ ${fmt(r2(vx))} = ${fmt(sq)} ÷ ${fmt(r2(vx))} = ${fmt(r2(D[g]))}`
        : noCov ? `${NAMES[g]}: ${fmt(ax)}²÷${fmt(r2(vx))} + ${fmt(ay)}²÷${fmt(r2(vy))} = ${fmt(r2(D[g]))}`
          : `${NAMES[g]}: adjusted distance (using covariance) = ${fmt(r2(D[g]))}`, COLS[g]]);
    });
    const tie = Math.abs(D[0] - D[1]) < 1e-6;
    lines.push(tie ? ['equal: on the boundary', C.amber] : [`prediction: ${NAMES[D[0] < D[1] ? 0 : 1]} (smaller adjusted distance)`, COLS[D[0] < D[1] ? 0 : 1]]);
    fbox(box, lines);
    note.textContent = 'The shared variance pools the squared distances of all eight fruits from their own centres. Here both fruit types are equally common.';
    const appleCx = m[1][0];
    chal.update({ lesson, d: d.join(), D, random, fromLesson, appleShiftRight: !lesson && appleCx > 6 + 1e-9 && Math.abs(m[0][0] - 2) < 1e-9 });
  }
  draw();
}
