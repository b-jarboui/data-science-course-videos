// 9.1.3 Try it: vector norms.
// Centre the map on the average listing, draw each apartment's arrow, and measure its straight length:
// square the sideways step and the upward step, add the tiles, take the square root.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 402;
  const X0 = NARROW ? 46 : 56, X1 = VW - 20, Y0 = 24, Y1 = 344, AX = 12, AY = 16;
  const COL = { A: C.cyan, B: C.amber, C: C.violet };
  const LESSON = { A: [3, 14], B: [6, 2], C: [9, 14] };
  let pos = JSON.parse(JSON.stringify(LESSON)), sel = 'B', newData = 0, selAfterNew = null, dragged = false;
  let seen = new Set(['B']);   // lengths are shown only for arrows the learner has picked (so challenge 2 stays a prediction)

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: how long is the arrow?'),
    h('p', { class: 'sub' }, 'The green cross is the average listing, the new zero. Pick an apartment to see its arrow and the squares on its two steps. Drag a dot to move it.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Arrow to A', () => pick('A')), btn('Arrow to B', () => pick('B')), btn('Arrow to C', () => pick('C'))),
        h('div', { class: 'sim-row' }, btn('New data', () => { do { pos = { A: [rnd(0, 12), rnd(0, 16)], B: [rnd(0, 12), rnd(0, 16)], C: [rnd(0, 12), rnd(0, 16)] }; }
          while (Math.hypot(pos.A[0] - pos.B[0], pos.A[1] - pos.B[1]) < 4 || Math.hypot(pos.A[0] - pos.C[0], pos.A[1] - pos.C[1]) < 4 || Math.hypot(pos.C[0] - pos.B[0], pos.C[1] - pos.B[1]) < 4);
          newData++; selAfterNew = null; seen = new Set([sel]); draw(); }, 'go'),
          btn('Back to the lesson', () => { pos = JSON.parse(JSON.stringify(LESSON)); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const mean = () => [0, 1].map(j => (pos.A[j] + pos.B[j] + pos.C[j]) / 3);
  const cen = id => { const m = mean(); return [pos[id][0] - m[0], pos[id][1] - m[1]]; };
  const norm = id => Math.hypot(...cen(id));
  const isLesson = () => ['A', 'B', 'C'].every(id => pos[id][0] === LESSON[id][0] && pos[id][1] === LESSON[id][1]);
  const chal = challenges(ch, [
    { text: 'Look at A’s arrow. How long is it?',
      check: x => x.sel === 'A' && x.lesson, why: '(−3)² + 4² = 9 + 16 = 25 tiles, and √25 = 5 steps.' },
    { text: 'Predict, then pick C: is its arrow shorter, longer, or the same length as A’s?',
      check: x => x.sel === 'C' && x.lesson, why: 'The same: C is (3, 4), a mirror image of A’s (−3, 4). Squaring removes the minus sign.' },
    { text: 'Drag one dot so that its arrow is longer than 9 steps.',
      check: x => x.dragged && ['A', 'B', 'C'].some(id => norm(id) > 9), why: 'A longer arrow means that apartment sits farther from the average listing. The green cross moved too: the average uses every dot.' },
    { text: 'Tap New data and pick the apartment farthest from the average.',
      check: x => x.newData > 0 && x.selAfterNew && norm(x.selAfterNew) >= Math.max(norm('A'), norm('B'), norm('C')) - 1e-9, why: 'Its arrow is the longest: the largest straight-line norm from the new zero.' },
  ]);

  function pick(id) { sel = id; seen.add(id); if (newData) selAfterNew = id; draw(); }
  const px = a => X0 + a / AX * (X1 - X0), py = g => Y1 - g / AY * (Y1 - Y0);
  const ux = (X1 - X0) / AX, uy = (Y1 - Y0) / AY;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  let drag = null;
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); let best = null, bd = 30;
    for (const id in pos) { const d = Math.hypot(p.x - px(pos[id][0]), p.y - py(pos[id][1])); if (d < bd) { bd = d; best = id; } }
    if (best) { drag = best; pick(best); svg.setPointerCapture(e.pointerId); }
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return;
    const p = toSvg(e);
    const np = [Math.max(0, Math.min(AX, Math.round((p.x - X0) / ux))), Math.max(0, Math.min(AY, Math.round((Y1 - p.y) / uy)))];
    if (np[0] !== pos[drag][0] || np[1] !== pos[drag][1]) dragged = true;
    pos[drag] = np;
    draw();
  });
  svg.addEventListener('pointerup', () => { drag = null; });

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' }, m = mean(), [dx, dy] = cen(sel);
    k.push(s('defs', {}, s('clipPath', { id: 'c913' }, s('rect', { x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0 }))));
    for (let a = 0; a <= AX; a++) k.push(s('line', { x1: px(a), x2: px(a), y1: Y0, y2: Y1, stroke: C.line, 'stroke-opacity': .5 }));
    for (let g = 0; g <= AY; g++) k.push(s('line', { x1: X0, x2: X1, y1: py(g), y2: py(g), stroke: C.line, 'stroke-opacity': .5 }));
    for (let a = 0; a <= AX; a += 3) k.push(s('text', { x: px(a), y: Y1 + 20 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', ...mono }, a));
    for (let g = 0; g <= AY; g += 4) k.push(s('text', { x: X0 - 8, y: py(g) + 5, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'end', ...mono }, g));
    k.push(s('text', { x: X1, y: Y1 + 40 * F, fill: C.ink, 'font-size': 13 * F, 'text-anchor': 'end' }, 'area chunks →'));
    // squares on the two steps of the selected arrow
    const g = s('g', { 'clip-path': 'url(#c913)' });
    const [ax, ay] = pos[sel];
    if (Math.abs(dx) > 1e-9) { const side = Math.abs(dx), yTop = dy >= 0 ? py(m[1]) : py(m[1]) - side * uy;
      g.append(s('rect', { x: px(Math.min(m[0], ax)), y: yTop, width: side * ux, height: side * uy, fill: C.cyan, 'fill-opacity': .12, stroke: C.cyan, 'stroke-opacity': .6 })); }
    if (Math.abs(dy) > 1e-9) { const side = Math.abs(dy), xL = dx >= 0 ? px(ax) : px(ax) - side * ux;
      g.append(s('rect', { x: xL, y: py(Math.max(m[1], ay)), width: side * ux, height: side * uy, fill: C.pink, 'fill-opacity': .12, stroke: C.pink, 'stroke-opacity': .6 })); }
    k.push(g);
    // all arrows, selected bold
    for (const id in pos) {
      const on = id === sel, [x2, y2] = [px(pos[id][0]), py(pos[id][1])], x1 = px(m[0]), y1 = py(m[1]);
      k.push(s('line', { x1, y1, x2, y2, stroke: COL[id], 'stroke-width': on ? 4 : 1.5, 'stroke-opacity': on ? 1 : .5 }));
    }
    if (Math.abs(dx) > 1e-9 && Math.abs(dy) > 1e-9) k.push(s('path', { d: `M${px(m[0])} ${py(m[1])} H${px(ax)} V${py(ay)}`, fill: 'none', stroke: C.ink, 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
    k.push(s('path', { d: `M${px(m[0]) - 9} ${py(m[1])}h18M${px(m[0])} ${py(m[1]) - 9}v18`, stroke: C.green, 'stroke-width': 3 }));
    for (const id in pos) {
      const [a, gg] = pos[id], cx = px(a), cy = py(gg);
      k.push(s('circle', { cx, cy, r: id === sel ? 11 : 9, fill: COL[id] }),
        s('text', { x: cx + (a > AX - 1 ? -14 : 14), y: cy + (gg > AY - 2 ? 22 : -10), fill: COL[id], 'font-size': 16 * F, 'font-weight': 700, 'text-anchor': a > AX - 1 ? 'end' : 'start' }, id));
    }
    svg.replaceChildren(...k);
    const r2 = x => fmt(Math.round(x * 100) / 100);
    fbox(box, [`average = (${r2(m[0])}, ${r2(m[1])})`, `${sel} centred = (${r2(dx)}, ${r2(dy)})`,
      [`(${r2(dx)})² + (${r2(dy)})² = ${r2(dx * dx)} + ${r2(dy * dy)} = ${r2(dx * dx + dy * dy)}`, C.cyan],
      [`norm = √${r2(dx * dx + dy * dy)} = ${r2(norm(sel))} steps`, C.amber]]);
    note.textContent = `Lengths: ${['A', 'B', 'C'].map(id => `${id} ${seen.has(id) ? r2(norm(id)) : '?'}`).join(', ')}. One area step counts as long as one year of age.`;
    chal.update({ sel, lesson: isLesson(), newData, selAfterNew, dragged });
  }
  draw();
}
