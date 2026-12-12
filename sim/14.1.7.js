// 14.1.7 Try it: single versus complete linkage.
// Step through the merges with either rule, see which connecting line sets the group distance,
// grow the tree (dendrogram), and cut it at a height to read off the groups.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const ORIGINAL = [[1, 1], [2, 2], [3, 3], [7, 1], [8, 2], [9, 6]];
  const L = ['A', 'B', 'C', 'D', 'E', 'F'];
  const COLS = [C.cyan, C.amber, C.green, C.violet, C.pink, '#e2e8f0'];
  let st = ORIGINAL.map(p => p.slice()), rule = 'complete', lesson = true, rand = false;
  let runs, round = 0, cut = 5, timer = null;
  const d2 = (i, j) => (st[i][0] - st[j][0]) ** 2 + (st[i][1] - st[j][1]) ** 2;
  const D = v => fmt(Math.round(Math.sqrt(v) * 100) / 100);

  const grid = s('svg', { viewBox: '0 0 380 282', role: 'img', 'aria-label': 'Stations and the connection used' });
  const tree = s('svg', { viewBox: '0 0 380 230', role: 'img', 'aria-label': 'Tree of merges with cutting line' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), chHost = h('div');
  const speed = h('input', { type: 'range', min: 0.5, max: 3, step: 0.5, value: 1, 'aria-label': 'Speed' });
  const cutIn = h('input', { type: 'range', min: 0, max: 10, step: 0.1, value: 5, 'aria-label': 'Cutting height' });
  const cutLab = h('span', {}, 'cut at 5');
  const playB = btn('Play', toggle);
  const ruleB = { single: btn('Single linkage', () => setRule('single')), complete: btn('Complete linkage', () => setRule('complete')) };
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: closest pair or farthest pair?'),
    h('p', { class: 'sub' }, 'Choose a linkage rule, then press Step to join the two closest groups. The bright line on the grid is the connection the rule uses. Move the cutting line to read off the groups.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, grid, tree,
        h('div', { class: 'sim-row' }, ruleB.single, ruleB.complete),
        h('div', { class: 'sim-row' }, btn('Step', () => { pause(); step(); }, 'go'), playB, btn('Reset', reset), h('label', {}, 'Speed ', speed)),
        h('div', { class: 'sim-row' }, h('label', {}, cutIn, ' ', cutLab)),
        h('div', { class: 'sim-row' }, btn('New data', newData), btn('Lesson stations', () => setData(ORIGINAL, true, false))), note),
      h('div', {}, h('div', { class: 'sim-card' }, box), h('div', { class: 'sim-card' }, chHost)))));

  const chal = challenges(chHost, [
    { text: 'With complete linkage, Step until C joins A and B. At what height does it join?',
      check: x => x.lesson && x.rule === 'complete' && x.round >= 3, why: '2.83: complete linkage uses the farthest pair, A and C, not the close pair B and C.' },
    { text: 'Finish the complete linkage tree and set the cut at 5. How many groups?',
      check: x => x.lesson && x.rule === 'complete' && x.round === 5 && Math.abs(x.cut - 5) < 0.05,
      why: 'Three: A B C, D E, and F. F only joins at 5.39, above the cut.' },
    { text: 'Keep the cut at 5, switch to single linkage, and finish the tree. How many groups now?',
      check: x => x.lesson && x.rule === 'single' && x.round === 5 && Math.abs(x.cut - 5) < 0.05,
      why: 'One group: with the closest pairs, every merge happens below 5 (the highest is 4.47).' },
    { text: 'Press New data, finish a tree, and move the cut until you get exactly two groups.',
      check: x => x.rand && x.round === 5 && x.groups === 2, why: 'Any cut between the last two merge heights leaves exactly two groups.' },
  ]);

  // full run of merges for one rule; ties go to the pair that comes first alphabetically
  function run(r) {
    let groups = [0, 1, 2, 3, 4, 5].map(i => ({ m: [i], id: i, h: 0 })), merges = [], next = 6;
    while (groups.length > 1) {
      let best = null;
      for (let a = 0; a < groups.length; a++) for (let b = a + 1; b < groups.length; b++) {
        let pick = null;
        for (const i of groups[a].m) for (const j of groups[b].m) {
          const v = d2(i, j);
          if (!pick || (r === 'single' ? v < pick.v : v > pick.v)) pick = { v, i, j };
        }
        if (!best || pick.v < best.pick.v) best = { a, b, pick };
      }
      const A = groups[best.a], B = groups[best.b], node = { m: [...A.m, ...B.m].sort(), id: next++, h: best.pick.v, kids: [A, B] };
      merges.push({ A, B, node, ...best.pick });
      groups = groups.filter(g => g !== A && g !== B); groups.push(node);
      groups.sort((x, y) => Math.min(...x.m) - Math.min(...y.m));
    }
    return merges;
  }
  const groupsAt = (r, upto, hc) => {
    const parent = [0, 1, 2, 3, 4, 5];
    const find = i => parent[i] === i ? i : find(parent[i]);
    runs[r].slice(0, upto).forEach(m => { if (Math.sqrt(m.v) <= hc + 1e-9) parent[find(m.j)] = find(m.i); });
    const roots = [...new Set([0, 1, 2, 3, 4, 5].map(find))];
    return roots.map(rt => [0, 1, 2, 3, 4, 5].filter(i => find(i) === rt));
  };

  function setData(d, isLesson, isRand) { st = d.map(p => p.slice()); lesson = isLesson; rand = isRand; runs = { single: run('single'), complete: run('complete') }; reset(); }
  function setRule(r) { rule = r; reset(); }
  function newData() {
    // keep only data where, for both rules, a cut on the slider (steps of 0.1) can give exactly two groups
    let pts, ok = false;
    for (let t = 0; t < 200 && !ok; t++) {
      const pool = [...Array(77).keys()].map(i => [i % 11, Math.floor(i / 11)]).sort(() => Math.random() - 0.5);
      pts = pool.slice(0, 6); st = pts;
      ok = ['single', 'complete'].every(r => {
        const hs = run(r).map(m => Math.sqrt(m.v)), c = Math.ceil(hs[3] * 10 - 1e-9) / 10;
        return c <= 10 && c < hs[4] - 1e-9;
      });
    }
    setData(pts, false, true);
  }
  function reset() { pause(); round = 0; draw(); }
  function step() { if (round < 5) round++; if (round === 5) pause(); draw(); }
  function pause() { clearInterval(timer); timer = null; playB.textContent = 'Play'; }
  function toggle() {
    if (timer) return pause();
    if (round === 5) return;
    playB.textContent = 'Pause';
    timer = setInterval(step, 1100 / +speed.value);
  }
  speed.addEventListener('input', () => { if (timer) { pause(); toggle(); } });
  cutIn.addEventListener('input', () => { cut = +cutIn.value; draw(); });

  const X0 = 44, Y0 = 241, U = 30, P = ([x, y]) => [X0 + U * x, Y0 - U * y];
  const T = (x, y, t, fill = C.muted, size = 13, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, t);

  function draw() {
    const ms = runs[rule], done = ms.slice(0, round), last = done.at(-1), gs = groupsAt(rule, round, cut);
    const gOf = i => gs.findIndex(g => g.includes(i)), n = [];
    for (let x = 0; x <= 10; x++) { n.push(s('line', { x1: X0 + x * U, x2: X0 + x * U, y1: Y0, y2: Y0 - 7 * U, stroke: C.line })); if (x % 2 === 0) n.push(T(X0 + x * U, Y0 + 17, x)); }
    for (let y = 0; y <= 7; y++) { n.push(s('line', { x1: X0, x2: X0 + 10 * U, y1: Y0 - y * U, y2: Y0 - y * U, stroke: C.line })); if (y) n.push(T(X0 - 10, Y0 - y * U + 4, y, C.muted, 13, 'end')); }
    n.push(T(X0, 18, 'Returns ↑', C.ink, 15, 'start'), T(X0 + 10 * U, 276, 'Departures →', C.ink, 15, 'end'));
    if (last) {
      for (const i of last.A.m) for (const j of last.B.m) { const [x1, y1] = P(st[i]), [x2, y2] = P(st[j]);
        n.push(s('line', { x1, y1, x2, y2, stroke: C.muted, 'stroke-opacity': 0.5, 'stroke-dasharray': '3 4' })); }
      const [x1, y1] = P(st[last.i]), [x2, y2] = P(st[last.j]);
      n.push(s('line', { x1, y1, x2, y2, stroke: C.amber, 'stroke-width': 3 }));
    }
    st.forEach((p, i) => { const [x, y] = P(p), c = COLS[gOf(i)];
      n.push(s('circle', { cx: x, cy: y, r: 9, fill: c, 'fill-opacity': 0.25 }), s('circle', { cx: x, cy: y, r: 4.5, fill: c }), T(x - 9, y - 10, L[i], C.ink, 15, 'end')); });
    grid.replaceChildren(...n);
    drawTree(ms);
    Object.entries(ruleB).forEach(([r, b]) => b.className = 'sim-btn ' + (r === rule ? 'go' : ''));
    cutLab.textContent = `cut at ${fmt(cut)}`;
    const name = g => g.m.map(i => L[i]).join(' ');
    const rows = [`${rule === 'single' ? 'Single' : 'Complete'} linkage · round ${round} of 5`];
    if (last) rows.push(`joined ${name(last.A)} with ${name(last.B)}`,
      `${rule === 'single' ? 'closest' : 'farthest'} pair: ${L[last.i]}–${L[last.j]} = ${D(last.v)}`,
      [`merge height = ${D(last.v)}`, C.amber]);
    else rows.push('Every station starts as its own group.');
    rows.push([`groups below the cut at ${fmt(cut)}: ${gs.map(g => g.map(i => L[i]).join('')).join(', ')} (${gs.length})`, C.green]);
    const other = rule === 'single' ? 'complete' : 'single';
    rows.push(`finished ${other} tree, same cut: ${groupsAt(other, 5, cut).length} group(s)`);
    fbox(box, rows);
    note.textContent = rule === 'single' ? 'Single linkage: group distance = the smallest distance between a station in one group and a station in the other.'
      : 'Complete linkage: group distance = the largest distance between a station in one group and a station in the other.';
    chal.update({ lesson, rand, rule, round, cut, groups: gs.length });
  }
  function drawTree(ms) {
    const order = [], walk = g => g.kids ? (walk(g.kids[0]), walk(g.kids[1])) : order.push(g.id);
    walk(ms[4].node);
    const top = Math.max(1, Math.ceil(Math.sqrt(Math.max(...ms.map(m => m.v))))), Lx = 46, Rx = 360, B = 196, TOPY = 24;
    const y = v => B - (B - TOPY) * v / top, pos = {};
    order.forEach((id, k) => { pos[id] = [Lx + 25 + k * (Rx - Lx - 50) / 5, B]; });
    const n = [T(Lx, 14, 'Merge height', C.ink, 14, 'start')];
    for (let v = 0; v <= top; v += Math.ceil(top / 5)) n.push(s('line', { x1: Lx, x2: Rx, y1: y(v), y2: y(v), stroke: C.line }), T(Lx - 6, y(v) + 4, v, C.muted, 13, 'end'));
    ms.slice(0, round).forEach((m, k) => {
      const a = pos[m.A.id], b = pos[m.B.id], hy = y(Math.sqrt(m.v)), c = k === round - 1 ? C.amber : C.cyan;
      n.push(s('polyline', { points: `${a[0]},${a[1]} ${a[0]},${hy} ${b[0]},${hy} ${b[0]},${b[1]}`, fill: 'none', stroke: c, 'stroke-width': 2.5 }));
      pos[m.node.id] = [(a[0] + b[0]) / 2, hy];
    });
    order.forEach((id, k) => n.push(T(Lx + 25 + k * (Rx - Lx - 50) / 5, B + 20, L[id], C.ink, 15, 'middle', 700)));
    const cy = y(Math.min(cut, top));
    n.push(s('line', { x1: Lx, x2: Rx, y1: cy, y2: cy, stroke: C.pink, 'stroke-width': 2, 'stroke-dasharray': '7 5' }),
      T(Rx + 2, cy - 5, 'cut', C.pink, 13, 'end'));
    tree.replaceChildren(...n);
  }
  setData(ORIGINAL, true, false);
  return pause;
}
