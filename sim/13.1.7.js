// 13.1.7 Try it: QDA. Each group keeps its own spread; the higher mound score wins,
// so the boundary can curve. Drag known fruits (grid) or the white diamond (half steps).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const COLS = [C.violet, '#fb923c'], NAMES = ['plum', 'apple'];
  const LESSON = [[1, 3, 0], [3, 3, 0], [2, 2, 0], [2, 4, 0], [4, 3, 1], [8, 3, 1], [6, 1, 1], [6, 5, 1]];
  let fruits = LESSON.map(f => f.slice()), d = [7, 7], lesson = true, random = false;

  const X0 = 46, Y0 = 380, U = 44, XM = 9, YM = 8;
  const px = x => X0 + x * U, py = y => Y0 - y * U;
  const svg = s('svg', { viewBox: '0 0 460 424', role: 'img', 'aria-label': 'Plums, apples and the regions where each mound is higher' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), ch = h('div');

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: let each group keep its own spread'),
    h('p', { class: 'sub' }, 'The colour shows which mound is higher at each place. Drag the white diamond (or use the arrows), or drag a plum or an apple to change a group’s spread.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('←', () => moveD(-0.5, 0)), btn('→', () => moveD(0.5, 0)), btn('↑', () => moveD(0, 0.5)), btn('↓', () => moveD(0, -0.5))),
        h('div', { class: 'sim-row' }, btn('New data', newData, 'go'), btn('Lesson fruits', restore))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With the lesson fruits, place the diamond at 175 g and hue 3. Which mound wins?',
      check: st => st.lesson && st.d === '3.5,3', why: 'Plum: about −1.56 beats −2.26, because the fruit is close to the tight plum group.' },
    { text: 'Keep the weight at 175 g and move the diamond up until apple wins.',
      check: st => st.lesson && st.d0 === 3.5 && st.best === 1,
      why: 'The narrow plum mound drops fast; the wide apple mound drops slowly, so apple wins although its centre is farther.' },
    { text: 'Drag fruits so both groups have the same spread. What happens to the boundary?',
      check: st => st.sameSpread, why: 'With equal spreads the squared terms cancel, and the boundary becomes a straight line.' },
    { text: 'Press New data and look at the shape of the boundary.',
      check: st => st.random, why: 'Different spreads give curved boundaries; similar spreads give nearly straight ones.' },
  ]);

  function moveD(dx, dy) { d = [Math.max(0, Math.min(XM, d[0] + dx)), Math.max(0, Math.min(YM, d[1] + dy))]; draw(); }
  function newData() {
    const used = new Set(), out = [], cx = [rnd(1, 3), rnd(5, 7)], cy = [rnd(2, 6), rnd(2, 6)], sp = [rnd(1, 2), rnd(1, 3)];
    for (let g = 0; g < 2; g++) for (let i = 0; i < 4; i++) {
      let x, y;
      do { x = Math.max(0, Math.min(XM, cx[g] + rnd(-sp[g], sp[g]))); y = Math.max(0, Math.min(YM, cy[g] + rnd(-sp[g], sp[g]))); } while (used.has(x + ',' + y));
      used.add(x + ',' + y); out.push([x, y, g]);
    }
    fruits = out; lesson = false; random = true; draw();
  }
  function restore() { fruits = LESSON.map(f => f.slice()); lesson = true; d = [7, 7]; draw(); }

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

  const T = (x, y, t, fill = C.muted, size = 13, anchor = 'middle') =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace' }, t);
  const r2 = x => Math.round(x * 100) / 100;

  function fit() {
    return [0, 1].map(g => {
      const f = fruits.filter(q => q[2] === g), n = f.length;
      const mx = f.reduce((a, q) => a + q[0], 0) / n, my = f.reduce((a, q) => a + q[1], 0) / n;
      let vx = Math.max(f.reduce((a, q) => a + (q[0] - mx) ** 2, 0) / n, 0.1), vy = Math.max(f.reduce((a, q) => a + (q[1] - my) ** 2, 0) / n, 0.1);
      const cv = f.reduce((a, q) => a + (q[0] - mx) * (q[1] - my), 0) / n;
      if (vx * vy - cv * cv < 0.01) { vx += 0.1; vy += 0.1; }    // guard: a group lying on one line
      return { mx, my, vx, vy, cv, det: vx * vy - cv * cv };
    });
  }
  // log of the mound height (up to a constant shared by both groups); uses each group's own variances and covariance
  const score = (G, x, y) => { const a = x - G.mx, b = y - G.my;
    return -0.5 * Math.log(G.det) - 0.5 * (G.vy * a * a - 2 * G.cv * a * b + G.vx * b * b) / G.det; };

  function draw() {
    const Gs = fit(), k = [], R = 0.25;
    for (let x = 0; x < XM; x += R) for (let y = 0; y < YM; y += R) {
      const a = score(Gs[0], x + R / 2, y + R / 2), b = score(Gs[1], x + R / 2, y + R / 2);
      k.push(s('rect', { x: px(x), y: py(y + R), width: R * U + 0.5, height: R * U + 0.5, fill: COLS[a >= b ? 0 : 1], 'fill-opacity': 0.14 }));
    }
    for (let x = 0; x <= XM; x++) { k.push(s('line', { x1: px(x), x2: px(x), y1: py(0), y2: py(YM), stroke: C.line })); if (x % 2 === 0) k.push(T(px(x), Y0 + 18, x * 50)); }
    for (let y = 0; y <= YM; y++) { k.push(s('line', { x1: X0, x2: px(XM), y1: py(y), y2: py(y), stroke: C.line })); if (y % 2 === 0) k.push(T(X0 - 8, py(y) + 4, y, C.muted, 13, 'end')); }
    k.push(T(px(XM), 416, 'weight (g) →', C.ink, 14, 'end'), T(8, 18, 'hue ↑', C.ink, 14, 'start'));
    // one-standard-deviation rings show each mound's width
    Gs.forEach((G, g) => k.push(s('ellipse', { cx: px(G.mx), cy: py(G.my), rx: Math.sqrt(G.vx) * U, ry: Math.sqrt(G.vy) * U, fill: 'none', stroke: COLS[g], 'stroke-width': 2, 'stroke-dasharray': '4 4' })));
    fruits.forEach(f => {
      const x = px(f[0]), y = py(f[1]);
      k.push(f[2] ? s('rect', { x: x - 9, y: y - 9, width: 18, height: 18, fill: COLS[1], rx: 2 }) : s('circle', { cx: x, cy: y, r: 10, fill: COLS[0] }));
    });
    Gs.forEach((G, g) => { const x = px(G.mx), y = py(G.my); k.push(s('path', { d: `M${x - 9},${y}H${x + 9}M${x},${y - 9}V${y + 9}`, stroke: '#fff', 'stroke-width': 2 })); });
    const dx = px(d[0]), dy = py(d[1]);
    k.push(s('polygon', { points: `${dx},${dy - 12} ${dx + 12},${dy} ${dx},${dy + 12} ${dx - 12},${dy}`, fill: '#fff', stroke: C.bg, 'stroke-width': 2 }));
    svg.replaceChildren(...k);

    const S = Gs.map(G => score(G, d[0], d[1]));
    const best = S[0] >= S[1] ? 0 : 1;
    const lines = ['score = −log(variance) − squared distance ÷ (2 × variance)'];
    Gs.forEach((G, g) => {
      const ax = d[0] - G.mx, ay = d[1] - G.my, sq = r2(ax * ax + ay * ay);
      if (Math.abs(G.vx - G.vy) < 1e-9 && Math.abs(G.cv) < 1e-9) {
        lines.push([`${NAMES[g]}: variance ${fmt(r2(G.vx))}, start ${fmt(r2(-Math.log(G.vx)))}`, COLS[g]],
          [`  ${fmt(r2(-Math.log(G.vx)))} − ${fmt(sq)} ÷ ${fmt(r2(2 * G.vx))} = ${fmt(r2(S[g]))}`, COLS[g]]);
      } else {
        lines.push([`${NAMES[g]}: variance across ${fmt(r2(G.vx))}, up ${fmt(r2(G.vy))}${Math.abs(G.cv) < 1e-9 ? '' : `, covariance ${fmt(r2(G.cv))}`}`, COLS[g]],
          [`  score = ${fmt(r2(S[g]))} (uses this group’s own spread)`, COLS[g]]);
      }
    });
    lines.push(Math.abs(S[0] - S[1]) < 1e-9 ? ['equal heights: on the boundary', C.amber] : [`prediction: ${NAMES[best]} (higher score)`, COLS[best]]);
    fbox(box, lines);
    note.textContent = 'Dashed rings show each group’s spread. A tight group makes a narrow, tall mound; a spread-out group makes a wide, low one.';
    const sameSpread = Math.abs(Gs[0].vx - Gs[1].vx) < 1e-9 && Math.abs(Gs[0].vy - Gs[1].vy) < 1e-9 && Math.abs(Gs[0].cv - Gs[1].cv) < 1e-9;
    chal.update({ lesson, random, d: d.join(), d0: d[0], best, sameSpread });
  }
  draw();
}
