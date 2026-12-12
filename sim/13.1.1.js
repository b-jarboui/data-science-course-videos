// 13.1.1 Try it: a decision boundary. Drag the white diamond and the dividing line;
// the score is weight in grid units minus the line position.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const PLUM = C.violet, APPLE = '#fb923c';
  const LESSON = [[1, 3, 0], [3, 3, 0], [2, 2, 0], [2, 4, 0], [4, 3, 1], [8, 3, 1], [6, 1, 1], [6, 5, 1]];
  let fruits = LESSON.map(f => f.slice()), lesson = true, b = 3.5, d = [3, 4];
  let newSeen = 0, overlapSeen = false, lineMoved = false;

  const X0 = 50, Y0 = 380, U = 44, VW = 460;
  const px = x => X0 + x * U, py = y => Y0 - y * U;
  const svg = s('svg', { viewBox: `0 0 ${VW} 424`, role: 'img', 'aria-label': 'Fruits by weight and hue with a dividing line' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), ch = h('div');
  const line = h('input', { type: 'range', min: 0.5, max: 8.5, step: 0.5, value: b, 'aria-label': 'Dividing line position' });
  const lineLabel = h('span');
  line.addEventListener('input', () => { b = +line.value; lineMoved = true; draw(); });

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: where one label becomes another'),
    h('p', { class: 'sub' }, 'Drag the white diamond (the new fruit). Move the dividing line with the slider. Left of the line means plum, right means apple.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('label', {}, 'Dividing line ', line, ' ', lineLabel)),
        h('div', { class: 'sim-row' },
          btn('Diamond ←', () => moveD(-0.5, 0)), btn('Diamond →', () => moveD(0.5, 0)),
          btn('Diamond ↑', () => moveD(0, 0.5)), btn('Diamond ↓', () => moveD(0, -0.5))),
        h('div', { class: 'sim-row' }, btn('New data', newData, 'go'), btn('Lesson fruits', restore))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Make the score of the white diamond exactly zero.',
      check: st => st.score === 0, why: 'Right: a score of zero means the fruit sits exactly on the boundary, so we need an extra rule.' },
    { text: 'Press New data, then move the line until all eight known fruits get their correct labels.',
      check: st => !st.lesson && st.lineMoved && st.wrong === 0, why: 'Yes: every plum is left of the line and every apple is right of it.' },
    { text: 'Press New data until no position of the line gives zero wrong labels.',
      check: st => st.overlapNow, why: 'When plums and apples overlap in weight, no straight upright line can separate them.' },
  ]);

  const label = sc => sc < 0 ? 'plum' : sc > 0 ? 'apple' : 'on the line';
  const wrongAt = pos => fruits.filter(f => (f[2] === 0) !== (f[0] < pos)).length;
  const separable = () => {
    for (let p = 0.5; p <= 8.5; p += 0.5) if (wrongAt(p) === 0) return true;
    return false;
  };
  function moveD(dx, dy) { d = [Math.max(0, Math.min(9, d[0] + dx)), Math.max(0, Math.min(8, d[1] + dy))]; draw(); }
  function newData() {
    const over = Math.random() < 0.4;
    const pm = rnd(2, 4), am = rnd(5, 7);
    const pts = [], used = new Set();
    for (let i = 0; i < 8; i++) {
      let x, y, k;
      do {
        const c = i < 4 ? 0 : 1;
        x = c === 0 ? rnd(Math.max(0, pm - 2), over ? pm + 3 : pm + 1) : rnd(over ? am - 3 : am - 1, Math.min(9, am + 2));
        y = rnd(1, 7); k = x + ',' + y;
      } while (used.has(k));
      used.add(k); pts.push([x, y, i < 4 ? 0 : 1]);
    }
    fruits = pts; lesson = false; lineMoved = false; newSeen++; draw();
  }
  function restore() { fruits = LESSON.map(f => f.slice()); lesson = true; b = 3.5; line.value = b; d = [3, 4]; draw(); }

  // drag the diamond
  let drag = false;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  const place = e => { const p = toSvg(e); d = [Math.max(0, Math.min(9, Math.round((p.x - X0) / U * 2) / 2)), Math.max(0, Math.min(8, Math.round((Y0 - p.y) / U * 2) / 2))]; draw(); };
  svg.addEventListener('pointerdown', e => { drag = true; svg.setPointerCapture(e.pointerId); place(e); });
  svg.addEventListener('pointermove', e => { if (drag) place(e); });
  svg.addEventListener('pointerup', () => { drag = false; });
  svg.addEventListener('pointercancel', () => { drag = false; });

  const T = (x, y, t, fill = C.muted, size = 13, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': weight }, t);
  function shape(f, wrong) {
    const x = px(f[0]), y = py(f[1]), col = f[2] ? APPLE : PLUM, k = [];
    if (f[2]) k.push(s('rect', { x: x - 9, y: y - 9, width: 18, height: 18, fill: col, rx: 2 }));
    else k.push(s('circle', { cx: x, cy: y, r: 10, fill: col }));
    if (wrong) k.push(s('circle', { cx: x, cy: y, r: 15, fill: 'none', stroke: C.pink, 'stroke-width': 2.5 }));
    return k;
  }

  function draw() {
    const k = [], xb = px(b);
    k.push(s('rect', { x: X0, y: py(8), width: xb - X0, height: 8 * U, fill: PLUM, 'fill-opacity': 0.13 }),
      s('rect', { x: xb, y: py(8), width: px(9) - xb, height: 8 * U, fill: APPLE, 'fill-opacity': 0.13 }));
    for (let x = 0; x <= 9; x++) {
      k.push(s('line', { x1: px(x), x2: px(x), y1: py(0), y2: py(8), stroke: C.line }));
      if (x % 2 === 0) k.push(T(px(x), Y0 + 18, x * 50));
    }
    for (let y = 0; y <= 8; y++) {
      k.push(s('line', { x1: X0, x2: px(9), y1: py(y), y2: py(y), stroke: C.line }));
      if (y % 2 === 0) k.push(T(X0 - 8, py(y) + 4, y, C.muted, 13, 'end'));
    }
    k.push(T(px(9), 416, 'weight (g) →', C.ink, 14, 'end'), T(X0 - 40, 18, 'hue ↑', C.ink, 14, 'start'));
    k.push(s('line', { x1: xb, x2: xb, y1: py(8), y2: py(0), stroke: C.amber, 'stroke-width': 3, 'stroke-dasharray': '8 6' }));
    fruits.forEach(f => k.push(...shape(f, (f[2] === 0) !== (f[0] < b))));
    const dx = px(d[0]), dy = py(d[1]);
    k.push(s('polygon', { points: `${dx},${dy - 13} ${dx + 13},${dy} ${dx},${dy + 13} ${dx - 13},${dy}`, fill: '#fff', stroke: C.bg, 'stroke-width': 2 }));
    svg.replaceChildren(...k);

    const score = Math.round((d[0] - b) * 100) / 100, wrong = wrongAt(b), sep = separable();
    if (!lesson && !sep) overlapSeen = true;
    lineLabel.textContent = `${fmt(b * 50)} g (${fmt(b)} grid units)`;
    fbox(box, [
      `diamond: ${fmt(d[0] * 50)} g, hue ${fmt(d[1])}`,
      `weight in grid units = ${fmt(d[0] * 50)} ÷ 50 = ${fmt(d[0])}`,
      [`score = ${fmt(d[0])} − ${fmt(b)} = ${fmt(score)}`, C.amber],
      [`label: ${label(score)}`, score < 0 ? PLUM : score > 0 ? APPLE : C.ink],
      [`known fruits with the wrong label: ${wrong}`, wrong ? C.pink : C.green],
    ]);
    note.textContent = score === 0 ? 'Score zero: the fruit sits exactly on the decision boundary.'
      : `Negative score gives plum, positive score gives apple. Hue does not change this score.${!lesson && !sep ? ' These groups overlap in weight: no upright line can separate them.' : ''}`;
    chal.update({ score, wrong, lesson, lineMoved, overlapNow: !lesson && !sep });
  }
  draw();
}
