// 19.1.7 Try it: word embeddings as points on a map. Move words and measure the straight-line distance.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NAMES = ['plot', 'ending', 'great', 'slow', 'boring'];
  const START = { plot: [1, 3], ending: [2, 3], great: [2, -1], slow: [-2, -1], boring: [-3, -1] };
  const COL = { plot: C.cyan, ending: C.cyan, great: C.green, slow: C.pink, boring: C.pink };
  const cp = o => Object.fromEntries(NAMES.map(n => [n, o[n].slice()]));
  let P = cp(START), A = 'slow', B = 'great', random = false;

  const G = 50, O = 230, V = 460;          // 50 units per step, (0,0) at the centre
  const NARROW = (root.clientWidth || innerWidth) < 600, FW = NARROW ? 19 : 16, FT = NARROW ? 17 : 14;
  const labY = (n, x, y) => y > -4 && NAMES.some(o => o !== n && P[o][0] === x - 1 && P[o][1] === y) ? Y(y) + 32 : Math.max(19, Y(y) - 15);
  const X = x => O + x * G, Y = y => O - y * G;
  const svg = s('svg', { viewBox: `0 0 ${V} ${V}` });
  const aRow = h('div', { class: 'sim-row' }), bRow = h('div', { class: 'sim-row' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: measure distances on the word map'),
    h('p', { class: 'sub' }, 'Choose two words, A and B. Drag a word on the map, or move word B with the arrows. The formula box finds the distance.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, aRow, bRow,
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Move B:'),
          btn('← left', () => move(-1, 0)), btn('→ right', () => move(1, 0)), btn('↑ up', () => move(0, 1)), btn('↓ down', () => move(0, -1))),
        h('div', { class: 'sim-row' }, btn('New data (random map)', newData, 'go'), btn('Start again', () => { P = cp(START); A = 'slow'; B = 'great'; random = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const free = (x, y, skip) => NAMES.every(n => n === skip || !P[n] || P[n][0] !== x || P[n][1] !== y);
  function move(dx, dy) { const [x, y] = P[B], nx = x + dx, ny = y + dy; if (Math.abs(nx) <= 4 && Math.abs(ny) <= 4 && free(nx, ny, B)) { P[B] = [nx, ny]; draw(); } }
  function newData() {
    do { P = {}; for (const n of NAMES) { let x, y; do { x = rnd(-4, 4); y = rnd(-4, 4); } while (!free(x, y)); P[n] = [x, y]; } }
    while (eq(dist(A, B), Math.max(...pairs())));   // do not start with the answer already chosen
    random = true; draw();
  }
  const dist = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
  const pairs = () => NAMES.flatMap((a, i) => NAMES.slice(i + 1).map(b => dist(a, b)));
  const eq = (a, b) => Math.abs(a - b) < 1e-9;

  // drag a word: it snaps to the nearest crossing
  let drag = null;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); let best = null, bd = 30;
    for (const n of NAMES) { const d = Math.hypot(X(P[n][0]) - p.x, Y(P[n][1]) - p.y); if (d < bd) { bd = d; best = n; } }
    if (!best) return;
    drag = best; if (best !== A) B = best; svg.setPointerCapture(e.pointerId); draw();
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return;
    const p = toSvg(e), x = Math.max(-4, Math.min(4, Math.round((p.x - O) / G))), y = Math.max(-4, Math.min(4, Math.round((O - p.y) / G)));
    if ((x !== P[drag][0] || y !== P[drag][1]) && free(x, y, drag)) { P[drag] = [x, y]; draw(); }
  });
  svg.addEventListener('pointerup', () => { drag = null; });

  const chal = challenges(ch, [
    { text: 'Choose as A and B two words that sit closest together.',
      check: st => eq(st.d, st.min), why: 'Distance 1: words used in similar contexts, like slow and boring, sit near each other.' },
    { text: 'On the lesson map, choose slow and plot. What is their distance?',
      check: st => !st.random && st.pair === 'plot,slow' && st.lesson, why: '3 steps right and 4 up: 3×3 + 4×4 = 25, and √25 = 5.' },
    { text: 'Move boring so it is exactly 5 away from great, but not in the same row or column.',
      check: st => eq(st.bg, 5) && st.bgdx !== 0 && st.bgdy !== 0, why: 'For example 3 steps one way and 4 the other: √(9 + 16) = 5.' },
    { text: 'Press New data and choose the two words that are farthest apart.',
      check: st => st.random && eq(st.d, st.max), why: 'The longest line has the biggest sum of squared differences.' },
  ]);
  ch.addEventListener('click', () => draw());

  function draw() {
    const k = [];
    for (let i = -4; i <= 4; i++) {
      k.push(s('line', { x1: X(i), x2: X(i), y1: Y(4), y2: Y(-4), stroke: i ? C.line : C.muted, 'stroke-width': i ? 1 : 2 }),
        s('line', { x1: X(-4), x2: X(4), y1: Y(i), y2: Y(i), stroke: i ? C.line : C.muted, 'stroke-width': i ? 1 : 2 }));
      if (i && i % 2 === 0) k.push(s('text', { x: X(i), y: Y(-4) + 22, fill: C.muted, 'font-size': FT, 'text-anchor': 'middle' }, i),
        s('text', { x: X(-4) - 8, y: Y(i) + 5, fill: C.muted, 'font-size': FT, 'text-anchor': 'end' }, i));
    }
    const [ax, ay] = P[A], [bx, by] = P[B];
    k.push(s('line', { x1: X(ax), y1: Y(ay), x2: X(bx), y2: Y(ay), stroke: C.violet, 'stroke-width': 2, 'stroke-dasharray': '6 5' }),
      s('line', { x1: X(bx), y1: Y(ay), x2: X(bx), y2: Y(by), stroke: C.violet, 'stroke-width': 2, 'stroke-dasharray': '6 5' }),
      s('line', { x1: X(ax), y1: Y(ay), x2: X(bx), y2: Y(by), stroke: C.amber, 'stroke-width': 4 }));
    for (const n of NAMES) {
      const [x, y] = P[n], on = n === A || n === B;
      k.push(s('circle', { cx: X(x), cy: Y(y), r: on ? 10 : 8, fill: COL[n], stroke: on ? C.amber : 'none', 'stroke-width': 3 }),
        s('text', { x: Math.max(n.length * FW * 0.32 + 4, Math.min(V - n.length * FW * 0.32 - 4, X(x))), y: labY(n, x, y), fill: COL[n], 'font-size': FW, 'font-weight': 700, 'text-anchor': 'middle', 'paint-order': 'stroke', stroke: C.card, 'stroke-width': 4 }, n));
    }
    svg.replaceChildren(...k);
    const row = (label, cur, other, set) => [h('span', { class: 'sim-note', style: { margin: 0 } }, label),
      ...NAMES.map(n => btn(n, () => { if (n !== other) { set(n); draw(); } }, n === cur ? 'go' : n === other ? 'ghost' : ''))];
    aRow.replaceChildren(...row('A:', A, B, n => { A = n; }));
    bRow.replaceChildren(...row('B:', B, A, n => { B = n; }));
    const dx = bx - ax, dy = by - ay, d = dist(A, B);
    const root2 = Number.isInteger(d) ? fmt(d) : d.toFixed(2);
    fbox(box, [`${A} = (${ax}, ${ay})   ${B} = (${bx}, ${by})`, `across: ${bx} − (${ax}) = ${dx}`, `up:     ${by} − (${ay}) = ${dy}`,
      `${dx}×${dx} + ${dy}×${dy} = ${dx * dx + dy * dy}`, [`distance = √${dx * dx + dy * dy} = ${root2}`, C.amber]]);
    note.textContent = 'Distance = √(across² + up²). Near words were used in similar places, but they do not always mean the same thing.';
    const lesson = NAMES.every(n => P[n][0] === START[n][0] && P[n][1] === START[n][1]);
    const bg = dist('boring', 'great');
    chal.update({ d, min: Math.min(...pairs()), max: Math.max(...pairs()), random, lesson, pair: [A, B].sort().join(), bg,
      bgdx: P.boring[0] - P.great[0], bgdy: P.boring[1] - P.great[1] });
  }
  draw();
}
