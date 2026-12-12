// 9.1.8 Try it: eigenvectors.
// A 2 × 2 matrix stretches the grid. Turn a test arrow (cyan) and watch where the matrix sends it (amber).
// When the output stays on the input's line, the arrow is an eigenvector and the length multiplier is its eigenvalue.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, VH = NARROW ? 440 : 420, F = NARROW ? 1.2 : 1;
  const R = 4, PX0 = NARROW ? 30 : 160, SZ = NARROW ? 390 : 380, PY0 = 12;
  const LESSON = [[2, 1], [1, 2]];
  const PAIRS = [[[1, 1], [1, -1]], [[1, 2], [2, -1]], [[2, 1], [1, -2]], [[1, 0], [0, 1]], [[1, 3], [3, -1]]];
  const LAMS = [-1, 0.5, 1, 1.5, 2, 3];
  let M = LESSON.map(r => r.slice()), ang = 0, found = new Set(), newData = 0, foundNew = false;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const al = h('span', { class: 'sim-note', style: { margin: 0 } });
  const as = h('input', { type: 'range', min: -90, max: 89.5, step: 0.5, value: 0, style: { flex: '1 1 12rem' }, oninput: e => { ang = +e.target.value; draw(); } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: which arrows keep their line?'),
    h('p', { class: 'sub' }, 'Turn the test arrow. The faint grid shows how the matrix stretches the sheet. Look for arrows whose output stays on the dashed line.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Arrow direction:'), as, al),
        h('div', { class: 'sim-row' }, btn('Right (1, 0)', () => setA(0)), btn('Up-right (1, 1)', () => setA(45)), btn('Down-right (1, −1)', () => setA(-45))),
        h('div', { class: 'sim-row' }, btn('New data', () => {
          const [u, v] = PAIRS[Math.floor(Math.random() * PAIRS.length)], l1 = LAMS[Math.floor(Math.random() * LAMS.length)];
          let l2; do { l2 = LAMS[Math.floor(Math.random() * LAMS.length)]; } while (l2 === l1);
          const uu = u[0] * u[0] + u[1] * u[1], vv = v[0] * v[0] + v[1] * v[1];
          M = [0, 1].map(i => [0, 1].map(j => Math.round((l1 * u[i] * u[j] / uu + l2 * v[i] * v[j] / vv) * 100) / 100));
          newData++; foundNew = false; draw(); }, 'go'),
          btn('Back to the lesson', () => { M = LESSON.map(r => r.slice()); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const mul = v => [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
  const isLesson = () => M[0][0] === 2 && M[0][1] === 1 && M[1][0] === 1 && M[1][1] === 2;
  const chal = challenges(ch, [
    { text: 'Find the arrow that grows three times as long.',
      check: x => x.lesson && x.eig && Math.abs(x.lam - 3) < 0.05, why: 'Up-right: (1, 1) becomes (3, 3). Same line, three times as long: eigenvalue 3.' },
    { text: 'Now find the arrow that stays put.',
      check: x => x.lesson && x.eig && Math.abs(x.lam - 1) < 0.05, why: 'Down-right: (1, −1) becomes (1, −1). Same line, same length: eigenvalue 1.' },
    { text: 'Point the arrow straight right. Is it an eigenvector?',
      check: x => x.lesson && x.ang === 0, why: 'No: (1, 0) becomes (2, 1), which leaves its line.' },
    { text: 'Tap New data and find a direction that keeps its line on the new grid.',
      check: x => x.newData > 0 && x.eig, why: 'Every grid like this has such directions; along them the matrix just multiplies by a number.' },
  ]);

  function setA(a) { ang = a; as.value = a; draw(); }
  const U = SZ / (2 * R), px = x => PX0 + (x + R) * U, py = y => PY0 + (R - y) * U;
  const f2 = x => String(Math.round(x * 100) / 100);

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' };
    // test arrow scaled so its longer step is 1: 45° is (1, 1) and −45° is (1, −1), as in the lesson
    const th = ang * Math.PI / 180, c0 = Math.cos(th), s0 = Math.sin(th), mx = Math.max(Math.abs(c0), Math.abs(s0));
    const v = [c0 / mx, s0 / mx], w = mul(v);
    const cross = v[0] * w[1] - v[1] * w[0], lw = Math.hypot(...w), eig = Math.abs(cross) <= Math.max(lw, 1e-9) * Math.sin(Math.PI / 180);
    const lam = eig ? (w[0] * v[0] + w[1] * v[1]) / (v[0] * v[0] + v[1] * v[1]) : null;
    k.push(s('defs', {}, s('clipPath', { id: 'c918' }, s('rect', { x: PX0, y: PY0, width: SZ, height: SZ }))));
    k.push(s('rect', { x: PX0, y: PY0, width: SZ, height: SZ, fill: C.bg, stroke: C.line }));
    const g = s('g', { 'clip-path': 'url(#c918)' });
    for (let a = -R; a <= R; a++) g.append(s('line', { x1: px(a), x2: px(a), y1: PY0, y2: PY0 + SZ, stroke: C.line, 'stroke-opacity': a ? .45 : 1 }),
      s('line', { x1: PX0, x2: PX0 + SZ, y1: py(a), y2: py(a), stroke: C.line, 'stroke-opacity': a ? .45 : 1 }));
    // stretched grid
    for (let a = -8; a <= 8; a++) {
      const p1 = mul([a, -12]), p2 = mul([a, 12]), q1 = mul([-12, a]), q2 = mul([12, a]);
      g.append(s('line', { x1: px(p1[0]), y1: py(p1[1]), x2: px(p2[0]), y2: py(p2[1]), stroke: C.violet, 'stroke-opacity': .25 }),
        s('line', { x1: px(q1[0]), y1: py(q1[1]), x2: px(q2[0]), y2: py(q2[1]), stroke: C.violet, 'stroke-opacity': .25 }));
    }
    g.append(s('line', { x1: px(-9 * v[0]), y1: py(-9 * v[1]), x2: px(9 * v[0]), y2: py(9 * v[1]), stroke: eig ? C.green : C.muted, 'stroke-width': 2, 'stroke-dasharray': '7 6' }));
    const arrow = (vec, col, wd) => {
      const x2 = px(vec[0]), y2 = py(vec[1]), x1 = px(0), y1 = py(0), L = Math.hypot(x2 - x1, y2 - y1);
      if (L < 3) { g.append(s('circle', { cx: x1, cy: y1, r: 6, fill: col })); return; }
      const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      g.append(s('line', { x1, y1, x2: x2 - ux * 12, y2: y2 - uy * 12, stroke: col, 'stroke-width': wd }),
        s('path', { d: `M${x2} ${y2} L${x2 - ux * 16 - uy * 8} ${y2 - uy * 16 + ux * 8} L${x2 - ux * 16 + uy * 8} ${y2 - uy * 16 - ux * 8} Z`, fill: col }));
    };
    arrow(w, C.amber, 5);
    arrow(v, C.cyan, 5);
    k.push(g);
    k.push(s('text', { x: PX0 + 8, y: PY0 + 22, fill: eig ? C.green : C.ink, 'font-size': 15 * F, 'font-weight': 700 }, eig ? `stays on its line: × ${f2(lam)}` : 'leaves its line'));
    svg.replaceChildren(...k);
    fbox(box, [`matrix  [${f2(M[0][0])}  ${f2(M[0][1])}]`, `        [${f2(M[1][0])}  ${f2(M[1][1])}]`,
      [`arrow   (${f2(v[0])}, ${f2(v[1])})`, C.cyan],
      `across: ${f2(M[0][0])}×${f2(v[0])} + ${f2(M[0][1])}×${f2(v[1])} = ${f2(w[0])}`, `up:     ${f2(M[1][0])}×${f2(v[0])} + ${f2(M[1][1])}×${f2(v[1])} = ${f2(w[1])}`,
      [`output  (${f2(w[0])}, ${f2(w[1])})`, C.amber],
      eig ? [`eigenvector, eigenvalue ${f2(lam)}`, C.green] : ['not an eigenvector', C.muted]]);
    al.textContent = `${ang}°`;
    note.textContent = eig && lam < 0 ? 'A negative eigenvalue flips the arrow to point the other way along the same line.'
      : 'Matrix × eigenvector = eigenvalue × the same vector. The zero arrow has no direction, so it never counts.';
    chal.update({ lesson: isLesson(), eig, lam, ang, newData });
  }
  draw();
}
