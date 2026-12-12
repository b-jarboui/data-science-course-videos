// 13.1.3 Try it: k-nearest neighbors. Drag the diamond, change k, watch the queue and the vote.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NAMES = ['plum', 'apple', 'pear'], COLS = [C.violet, '#fb923c', C.green];
  const LESSON = [[1, 3, 0], [3, 3, 0], [2, 2, 0], [2, 4, 0], [4, 3, 1], [8, 3, 1], [6, 1, 1], [6, 5, 1],
    [3, 7, 2], [5, 7, 2], [4, 6, 2], [4, 8, 2]];
  let fruits = LESSON.map(f => f.slice()), d = [3, 4], k = 3, lesson = true;

  const X0 = 50, Y0 = 380, U = 40, VW = 460;
  const px = x => X0 + x * U, py = y => Y0 - y * U;
  const svg = s('svg', { viewBox: `0 0 ${VW} 424`, role: 'img', 'aria-label': 'Known fruits, the new fruit and its nearest neighbors' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), ch = h('div');
  const kIn = h('input', { type: 'range', min: 1, max: 12, step: 1, value: k, 'aria-label': 'Number of neighbors k' });
  const kLab = h('strong');
  kIn.addEventListener('input', () => { k = +kIn.value; draw(); });

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: let the neighbors vote'),
    h('p', { class: 'sub' }, 'Drag the white diamond, or use the arrows. Change k, the number of neighbors who vote. Each grid space is 50 g across and one hue step up.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('label', {}, 'Neighbors k ', kIn, ' ', kLab)),
        h('div', { class: 'sim-row' },
          btn('←', () => moveD(-0.5, 0)), btn('→', () => moveD(0.5, 0)), btn('↑', () => moveD(0, 0.5)), btn('↓', () => moveD(0, -0.5))),
        h('div', { class: 'sim-row' }, btn('New data', newData, 'go'), btn('Lesson fruits', restore))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With k = 3, find a position where all three neighbors vote for plum.',
      check: st => st.k === 3 && st.votes[0] === 3, why: 'Yes: deep inside the plums, every nearby fruit is a plum.' },
    { text: 'With the lesson fruits, predict what happens when all twelve vote. Then set k to 12.',
      check: st => st.lesson && st.k === 12, why: 'Every type gets four votes, so nobody wins: too many neighbors hide what is close by.' },
    { text: 'Choose k = 1 and move the diamond onto a known apple.',
      check: st => st.k === 1 && st.onApple, why: 'With one neighbor at distance zero, that apple alone decides the label.' },
  ]);

  const dist = f => Math.hypot(f[0] - d[0], f[1] - d[1]);
  function moveD(dx, dy) { d = [Math.max(0, Math.min(10, d[0] + dx)), Math.max(0, Math.min(8.5, d[1] + dy))]; draw(); }
  function newData() {
    const used = new Set(), out = [];
    const centres = [[rnd(1, 4), rnd(1, 4)], [rnd(5, 9), rnd(1, 4)], [rnd(2, 8), rnd(5, 7)]];
    for (let g = 0; g < 3; g++) for (let i = 0; i < 4; i++) {
      let x, y;
      do { x = Math.max(0, Math.min(10, centres[g][0] + rnd(-2, 2))); y = Math.max(0, Math.min(8, centres[g][1] + rnd(-1, 1))); }
      while (used.has(x + ',' + y));
      used.add(x + ',' + y); out.push([x, y, g]);
    }
    fruits = out; lesson = false; draw();
  }
  function restore() { fruits = LESSON.map(f => f.slice()); d = [3, 4]; lesson = true; draw(); }

  let drag = false;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  const place = e => { const p = toSvg(e); d = [Math.max(0, Math.min(10, Math.round((p.x - X0) / U * 2) / 2)), Math.max(0, Math.min(8.5, Math.round((Y0 - p.y) / U * 2) / 2))]; draw(); };
  svg.addEventListener('pointerdown', e => { drag = true; svg.setPointerCapture(e.pointerId); place(e); });
  svg.addEventListener('pointermove', e => { if (drag) place(e); });
  svg.addEventListener('pointerup', () => { drag = false; });
  svg.addEventListener('pointercancel', () => { drag = false; });

  const T = (x, y, t, fill = C.muted, size = 13, anchor = 'middle') =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace' }, t);
  function shape(x, y, g, r = 9) {
    if (g === 0) return s('circle', { cx: x, cy: y, r, fill: COLS[0] });
    if (g === 1) return s('rect', { x: x - r, y: y - r, width: 2 * r, height: 2 * r, fill: COLS[1], rx: 2 });
    return s('polygon', { points: `${x},${y - r - 2} ${x + r + 1},${y + r} ${x - r - 1},${y + r}`, fill: COLS[2] });
  }

  function draw() {
    const order = fruits.map((f, i) => ({ f, i, dd: dist(f) })).sort((a, b) => a.dd - b.dd || a.i - b.i);
    const near = order.slice(0, k), votes = [0, 0, 0];
    near.forEach(o => votes[o.f[2]]++);
    const top = Math.max(...votes), winners = votes.map((v, g) => v === top ? g : -1).filter(g => g >= 0);
    const kk = [];
    for (let x = 0; x <= 10; x++) {
      kk.push(s('line', { x1: px(x), x2: px(x), y1: py(0), y2: py(8.5), stroke: C.line }));
      if (x % 2 === 0) kk.push(T(px(x), Y0 + 18, x * 50));
    }
    for (let y = 0; y <= 8; y++) {
      kk.push(s('line', { x1: X0, x2: px(10), y1: py(y), y2: py(y), stroke: C.line }));
      if (y % 2 === 0) kk.push(T(X0 - 8, py(y) + 4, y, C.muted, 13, 'end'));
    }
    kk.push(T(px(10), 416, 'weight (g) →', C.ink, 14, 'end'), T(10, 18, 'hue ↑', C.ink, 14, 'start'));
    const dx = px(d[0]), dy = py(d[1]);
    const rad = near[near.length - 1].dd * U;
    kk.push(s('circle', { cx: dx, cy: dy, r: Math.max(rad, 1), fill: C.amber, 'fill-opacity': 0.06, stroke: C.amber, 'stroke-dasharray': '5 5' }));
    near.forEach(o => kk.push(s('line', { x1: dx, y1: dy, x2: px(o.f[0]), y2: py(o.f[1]), stroke: COLS[o.f[2]], 'stroke-width': 2 })));
    fruits.forEach(f => kk.push(shape(px(f[0]), py(f[1]), f[2])));
    near.forEach(o => kk.push(s('circle', { cx: px(o.f[0]), cy: py(o.f[1]), r: 14, fill: 'none', stroke: C.ink, 'stroke-width': 1.5 })));
    kk.push(s('polygon', { points: `${dx},${dy - 12} ${dx + 12},${dy} ${dx},${dy + 12} ${dx - 12},${dy}`, fill: '#fff', stroke: C.bg, 'stroke-width': 2 }));
    svg.replaceChildren(...kk);
    kLab.textContent = k;

    const lines = [`diamond: ${fmt(d[0] * 50)} g, hue ${fmt(d[1])}`, 'distance = √(across² + up²)'];
    near.slice(0, 4).forEach((o, j) => {
      const ax = Math.abs(o.f[0] - d[0]), ay = Math.abs(o.f[1] - d[1]);
      lines.push([`${j + 1}. ${NAMES[o.f[2]]}: √(${fmt(ax)}² + ${fmt(ay)}²) = ${fmt(Math.round(o.dd * 100) / 100)}`, COLS[o.f[2]]]);
    });
    if (k > 4) lines.push(`… and ${k - 4} more neighbors`);
    lines.push(`votes: plum ${votes[0]}, apple ${votes[1]}, pear ${votes[2]}`);
    lines.push(winners.length > 1 ? ['prediction: a tie, nobody wins', C.pink] : [`prediction: ${NAMES[winners[0]]}`, COLS[winners[0]]]);
    fbox(box, lines);
    const kth = near[k - 1].dd, tied = k < 12 && Math.abs(order[k].dd - kth) < 1e-9;
    note.textContent = tied ? 'Another fruit is just as far as the last neighbor; the app keeps the one listed first.'
      : 'The dashed circle reaches the k closest fruits. Ringed fruits vote.';
    const onApple = fruits.some(f => f[2] === 1 && f[0] === d[0] && f[1] === d[1]);
    chal.update({ k, votes, lesson, onApple });
  }
  draw();
}
