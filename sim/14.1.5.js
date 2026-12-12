// 14.1.5 Try it: choosing k with the elbow method.
// For every k from 1 to 6 the sim tries all ways of grouping the six stations and keeps the smallest inertia.
// The learner picks k, sees the groups and the error, moves stations, and looks for the elbow.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const ORIGINAL = [[1, 1], [2, 2], [3, 3], [7, 1], [8, 2], [9, 6]];
  const L = ['A', 'B', 'C', 'D', 'E', 'F'];
  const COLS = [C.cyan, C.amber, C.green, C.violet, C.pink, '#e2e8f0'];
  let st = ORIGINAL.map(p => p.slice()), k = 1, sel = 5, lesson = true, rand = false, best = [], kSet = false;
  const r3 = x => Math.round(x * 1000) / 1000;

  const grid = s('svg', { viewBox: '0 0 380 282', role: 'img', 'aria-label': 'Stations, groups and centres' });
  const graph = s('svg', { viewBox: '0 0 380 200', role: 'img', 'aria-label': 'Smallest inertia for each k' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), chHost = h('div');
  const kBtns = [1, 2, 3, 4, 5, 6].map(v => btn(`k = ${v}`, () => { k = v; kSet = true; draw(); }));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: how many groups?'),
    h('p', { class: 'sub' }, 'Choose k, the number of groups. For each k the sim tries every way of grouping the stations and keeps the one with the smallest inertia. Drag a station, or tap it and use the arrows, and watch the elbow graph change.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, grid,
        h('div', { class: 'sim-row' }, ...kBtns),
        h('div', { class: 'sim-row' }, btn('←', () => nudge(-1, 0)), btn('→', () => nudge(1, 0)), btn('↓', () => nudge(0, -1)), btn('↑', () => nudge(0, 1)),
          btn('Next station', () => { sel = (sel + 1) % 6; draw(); })),
        h('div', { class: 'sim-row' }, btn('New data', newData, 'go'), btn('Lesson stations', () => setData(ORIGINAL, true, false))), note),
      h('div', {}, h('div', { class: 'sim-card' }, box, graph), h('div', { class: 'sim-card' }, chHost)))));

  const chal = challenges(chHost, [
    { text: 'With the lesson stations, set k = 2. How much does the inertia fall from k = 1?',
      check: s2 => s2.lesson && s2.k === 2, why: 'From 75.5 to 20, a fall of 55.5. A second centre helps a lot.' },
    { text: 'Look at the graph and choose the k at the elbow for the lesson stations.',
      check: s2 => s2.lesson && s2.k === 3, why: 'Yes, k = 3: after it, each extra group gains only 3, 1 and 1.' },
    { text: 'Move station F close to D and E. Where is the elbow now? Choose that k.',
      check: s2 => !s2.rand && !s2.lesson && s2.elbow === 2 && s2.k === 2,
      why: 'With F near D and E there are only two crowds, so after k = 2 the gains become small.' },
    { text: 'Press New data and set k = 6. Is the inertia zero again?',
      check: s2 => s2.rand && s2.kSet && s2.k === 6, why: 'Always: each station is its own centre. Zero error, but no useful grouping.' },
  ]);

  // all set partitions of 6 stations (restricted growth strings), smallest inertia for each number of groups
  const PARTS = [];
  (function gen(a, m) { if (a.length === 6) { PARTS.push(a.slice()); return; }
    for (let g = 0; g <= m + 1; g++) { a.push(g); gen(a, Math.max(m, g)); a.pop(); } })([0], 0);
  function solve() {
    best = [];
    for (const p of PARTS) {
      const n = Math.max(...p) + 1, groups = [...Array(n)].map((_, g) => p.map((v, i) => v === g ? i : -1).filter(i => i >= 0));
      const centres = groups.map(g => [0, 1].map(a => g.reduce((t, i) => t + st[i][a], 0) / g.length));
      const parts = groups.map((g, j) => g.reduce((t, i) => t + (st[i][0] - centres[j][0]) ** 2 + (st[i][1] - centres[j][1]) ** 2, 0));
      const tot = parts.reduce((a, b) => a + b, 0);
      if (!best[n] || tot < best[n].tot - 1e-9) best[n] = { groups, centres, parts, tot };
    }
  }
  const elbow = () => { const t1 = best[1].tot; for (let j = 1; j < 6; j++) if (best[j].tot - best[j + 1].tot < 0.1 * t1) return j; return 6; };

  function setData(d, isLesson, isRand) { st = d.map(p => p.slice()); lesson = isLesson; rand = isRand; solve(); draw(); }
  function newData() {
    const pool = [...Array(77).keys()].map(i => [i % 11, Math.floor(i / 11)]).sort(() => Math.random() - 0.5);
    kSet = false; setData(pool.slice(0, 6), false, true);
  }
  function nudge(dx, dy) { move(sel, st[sel][0] + dx, st[sel][1] + dy); }
  function move(i, x, y) {
    x = Math.max(0, Math.min(10, x)); y = Math.max(0, Math.min(7, y));
    if (st.some((q, j) => j !== i && q[0] === x && q[1] === y) || (st[i][0] === x && st[i][1] === y)) return;
    st[i] = [x, y]; lesson = st.every((q, j) => q[0] === ORIGINAL[j][0] && q[1] === ORIGINAL[j][1]); rand = false; solve(); draw();
  }

  const X0 = 44, Y0 = 241, U = 30, P = ([x, y]) => [X0 + U * x, Y0 - U * y];
  const T = (x, y, t, fill = C.muted, size = 13, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, t);
  const loc = e => { const p = grid.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(grid.getScreenCTM().inverse()); };
  let drag = null;
  grid.addEventListener('pointerdown', e => {
    const q = loc(e), i = st.findIndex(p => { const [x, y] = P(p); return Math.hypot(q.x - x, q.y - y) < 15; });
    if (i < 0) return; sel = i; drag = e.pointerId; grid.setPointerCapture(e.pointerId); draw();
  });
  grid.addEventListener('pointermove', e => { if (e.pointerId !== drag) return; const q = loc(e); move(sel, Math.round((q.x - X0) / U), Math.round((Y0 - q.y) / U)); });
  ['pointerup', 'pointercancel'].forEach(ev => grid.addEventListener(ev, () => { drag = null; }));

  function draw() {
    const b = best[k], gOf = i => b.groups.findIndex(g => g.includes(i)), n = [];
    for (let x = 0; x <= 10; x++) { n.push(s('line', { x1: X0 + x * U, x2: X0 + x * U, y1: Y0, y2: Y0 - 7 * U, stroke: C.line })); if (x % 2 === 0) n.push(T(X0 + x * U, Y0 + 17, x)); }
    for (let y = 0; y <= 7; y++) { n.push(s('line', { x1: X0, x2: X0 + 10 * U, y1: Y0 - y * U, y2: Y0 - y * U, stroke: C.line })); if (y) n.push(T(X0 - 10, Y0 - y * U + 4, y, C.muted, 13, 'end')); }
    n.push(T(X0, 18, 'Returns ↑', C.ink, 15, 'start'), T(X0 + 10 * U, 276, 'Departures →', C.ink, 15, 'end'));
    st.forEach((p, i) => { const [x, y] = P(p), [cx, cy] = P(b.centres[gOf(i)]);
      n.push(s('line', { x1: x, y1: y, x2: cx, y2: cy, stroke: COLS[gOf(i)], 'stroke-opacity': 0.6, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' })); });
    st.forEach((p, i) => { const [x, y] = P(p), c = COLS[gOf(i)];
      n.push(s('circle', { cx: x, cy: y, r: 9, fill: c, 'fill-opacity': 0.25 }), s('circle', { cx: x, cy: y, r: 4.5, fill: c }), T(x - 9, y - 10, L[i], C.ink, 15, 'end'));
      if (i === sel) n.push(s('circle', { cx: x, cy: y, r: 13, fill: 'none', stroke: C.ink, 'stroke-dasharray': '2 3' })); });
    b.centres.forEach((p, j) => { const [x, y] = P(p);
      n.push(s('polygon', { points: `${x},${y - 9} ${x + 9},${y} ${x},${y + 9} ${x - 9},${y}`, fill: 'none', stroke: COLS[j], 'stroke-width': 2.4 })); });
    grid.replaceChildren(...n);
    drawGraph();
    kBtns.forEach((bt, j) => bt.className = 'sim-btn ' + (j + 1 === k ? 'go' : ''));
    const rows = [`k = ${k} groups`];
    b.groups.forEach((g, j) => rows.push([`${g.map(i => L[i]).join(' ')}: centre (${fmt(r3(b.centres[j][0]))}, ${fmt(r3(b.centres[j][1]))}), squared distances ${fmt(r3(b.parts[j]))}`, COLS[j]]));
    rows.push([`inertia = ${b.parts.map(v => fmt(r3(v))).join(' + ')} = ${fmt(r3(b.tot))}`, C.amber]);
    rows.push(k > 1 ? `improvement = ${fmt(r3(best[k - 1].tot))} − ${fmt(r3(b.tot))} = ${fmt(r3(best[k - 1].tot - b.tot))}` : 'improvement: none yet (one group)');
    fbox(box, rows);
    note.textContent = `Selected station: ${L[sel]} (${st[sel][0]}, ${st[sel][1]}). Each k shows the best grouping found by trying all ${PARTS.length} ways to group six stations.`;
    chal.update({ lesson, rand, k, kSet, elbow: elbow() });
  }
  function drawGraph() {
    const Lx = 48, Rx = 360, TOP = 46, B = 160, n = [T(Lx, 16, 'Smallest inertia', C.ink, 14, 'start'), T(Rx, 194, 'k (number of groups)', C.muted, 13, 'end')];
    const top = Math.max(1, Math.ceil(best[1].tot / 10) * 10), x = j => Lx + (Rx - Lx) * (j - 1) / 5, y = v => B - (B - TOP) * v / top;
    [0, top / 2, top].forEach(v => n.push(s('line', { x1: Lx, x2: Rx, y1: y(v), y2: y(v), stroke: C.line }), T(Lx - 6, y(v) + 4, fmt(v), C.muted, 13, 'end')));
    for (let j = 1; j <= 6; j++) n.push(T(x(j), B + 17, j));
    n.push(s('polyline', { points: [1, 2, 3, 4, 5, 6].map(j => `${x(j)},${y(best[j].tot)}`).join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }));
    for (let j = 1; j <= 6; j++) n.push(s('circle', { cx: x(j), cy: y(best[j].tot), r: j === k ? 7 : 4, fill: j === k ? C.amber : C.cyan }));
    n.push(T(x(k) + (k > 4 ? -10 : 10), y(best[k].tot) - 10, fmt(r3(best[k].tot)), C.amber, 14, k > 4 ? 'end' : 'start', 700));
    graph.replaceChildren(...n);
  }
  setData(ORIGINAL, true, false);
}
