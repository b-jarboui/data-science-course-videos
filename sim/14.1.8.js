// 14.1.8 Try it: DBSCAN grows groups through crowded neighbourhoods.
// Each Step examines one station's circle: core stations bring their neighbours into the group,
// stations nobody reaches stay outside as noise. Radius and required count are the two knobs.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const ORIGINAL = [[1, 1], [2, 2], [3, 3], [7, 1], [8, 2], [9, 6]];
  const L = ['A', 'B', 'C', 'D', 'E', 'F'];
  const COLS = [C.cyan, C.amber, C.green, C.violet, C.pink, '#e2e8f0'], NAMES = ['blue', 'orange', 'green', 'violet', 'pink', 'white'];
  let st = ORIGINAL.map(p => p.slice()), radius = 1.5, need = 2, lesson = true, rand = false;
  let status, core, visited, queue, groupN, nextP, cur, last, steps, timer = null;

  const grid = s('svg', { viewBox: '0 0 380 282', role: 'img', 'aria-label': 'Stations with neighbourhood circle' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), chHost = h('div');
  const speed = h('input', { type: 'range', min: 0.5, max: 3, step: 0.5, value: 1, 'aria-label': 'Speed' });
  const rIn = h('input', { type: 'range', min: 0.5, max: 6, step: 0.1, value: 1.5, 'aria-label': 'Radius' });
  const rLab = h('span', {}, 'radius 1.5'), nLab = h('span', {}, 'need 2');
  const playB = btn('Play', toggle);
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: grow groups in crowded areas'),
    h('p', { class: 'sub' }, 'Each Step looks inside one station’s circle. A station with at least the required number of stations in its circle (itself included) is a core station and brings its neighbours into the group. Stations nobody reaches stay grey: noise.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, grid,
        h('div', { class: 'sim-row' }, btn('Step', () => { pause(); step(); }, 'go'), playB, btn('Reset', reset), h('label', {}, 'Speed ', speed)),
        h('div', { class: 'sim-row' }, h('label', {}, rIn, ' ', rLab)),
        h('div', { class: 'sim-row' }, btn('Need fewer', () => setNeed(need - 1)), nLab, btn('Need more', () => setNeed(need + 1))),
        h('div', { class: 'sim-row' }, btn('New data', newData), btn('Lesson stations', () => setData(ORIGINAL, true, false))), note),
      h('div', {}, h('div', { class: 'sim-card' }, box), h('div', { class: 'sim-card' }, chHost)))));

  const chal = challenges(chHost, [
    { text: 'With radius 1.5 and need 2, Step to the end. Which station is left out?',
      check: x => x.lesson && x.done && x.r === 1.5 && x.need === 2, why: 'F: its circle holds only F itself, and no core station reaches it, so it is noise.' },
    { text: 'Set radius 4.2 and need 3, then run to the end. Is any station left out?',
      check: x => x.lesson && x.done && x.r === 4.2 && x.need === 3,
      why: 'None: E is a core station and brings in D and F as border stations, giving two groups.' },
    { text: 'With the lesson stations, find settings that put all six stations in one group.',
      check: x => x.lesson && x.done && x.groups === 1 && x.noise === 0,
      why: 'A big enough circle lets core stations reach across the gap, so the groups join. Too large a circle can join groups you wanted apart.' },
    { text: 'Press New data. Find settings that give at least two groups and at least one noise station.',
      check: x => x.rand && x.done && x.groups >= 2 && x.noise >= 1, why: 'The radius and the required count decide what counts as crowded, so they decide both the groups and the noise.' },
  ]);

  const near = i => [0, 1, 2, 3, 4, 5].filter(j => (st[i][0] - st[j][0]) ** 2 + (st[i][1] - st[j][1]) ** 2 <= radius * radius + 1e-9);
  function reset() {
    pause();
    status = Array(6).fill(null); core = Array(6).fill(false); visited = Array(6).fill(false);
    queue = []; groupN = 0; nextP = 0; cur = -1; last = null; steps = 0; draw();
  }
  const done = () => !queue.length && visited.every(v => v);
  function examine(i, g) {
    visited[i] = true; cur = i;
    const nb = near(i), added = [];
    core[i] = nb.length >= need;
    if (core[i]) {
      if (g === null) { g = groupN++; status[i] = g; }
      for (const j of nb) if (status[j] === null || status[j] === 'noise') {
        status[j] = g; added.push(j);
        if (!visited[j] && !queue.includes(j)) queue.push(j);
      }
    } else if (status[i] === null) status[i] = 'noise';
    last = { i, nb, added, g: status[i] };
  }
  function step() {
    if (done()) { pause(); return; }
    steps++;
    if (queue.length) { const q = queue.shift(); examine(q, status[q]); }
    else { while (visited[nextP]) nextP++; examine(nextP, null); }
    if (done()) pause();
    draw();
  }
  function pause() { clearInterval(timer); timer = null; playB.textContent = 'Play'; }
  function toggle() {
    if (timer) return pause();
    if (done()) return;
    playB.textContent = 'Pause';
    timer = setInterval(step, 1100 / +speed.value);
  }
  speed.addEventListener('input', () => { if (timer) { pause(); toggle(); } });
  rIn.addEventListener('input', () => { radius = +rIn.value; reset(); });
  function setNeed(v) { need = Math.max(1, Math.min(6, v)); reset(); }
  function setData(d, isLesson, isRand) { st = d.map(p => p.slice()); lesson = isLesson; rand = isRand; reset(); }
  function newData() {
    // keep only data where some radius (0.5 to 6) and count give at least two groups and at least one noise station
    let pts;
    for (let t = 0; t < 300; t++) {
      const pool = [...Array(77).keys()].map(i => [i % 11, Math.floor(i / 11)]).sort(() => Math.random() - 0.5);
      pts = pool.slice(0, 6);
      if (feasible(pts)) break;
    }
    setData(pts, false, true);
  }
  function feasible(p) {
    for (let r10 = 5; r10 <= 60; r10++) for (let nd = 2; nd <= 6; nd++) {
      const r = r10 / 10, nb = i => [0, 1, 2, 3, 4, 5].filter(j => (p[i][0] - p[j][0]) ** 2 + (p[i][1] - p[j][1]) ** 2 <= r * r + 1e-9);
      const cr = [0, 1, 2, 3, 4, 5].map(i => nb(i).length >= nd), par = [0, 1, 2, 3, 4, 5];
      const find = i => par[i] === i ? i : find(par[i]);
      for (let i = 0; i < 6; i++) if (cr[i]) for (const j of nb(i)) if (cr[j]) par[find(j)] = find(i);
      const groups = new Set([0, 1, 2, 3, 4, 5].filter(i => cr[i]).map(find)).size;
      const noise = [0, 1, 2, 3, 4, 5].filter(i => !cr[i] && !nb(i).some(j => cr[j])).length;
      if (groups >= 2 && noise >= 1) return true;
    }
    return false;
  }

  const X0 = 44, Y0 = 241, U = 30, P = ([x, y]) => [X0 + U * x, Y0 - U * y];
  const T = (x, y, t, fill = C.muted, size = 13, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, t);

  function draw() {
    rLab.textContent = `radius ${fmt(radius)}`; nLab.textContent = `need ${need}`;
    const n = [];
    for (let x = 0; x <= 10; x++) { n.push(s('line', { x1: X0 + x * U, x2: X0 + x * U, y1: Y0, y2: Y0 - 7 * U, stroke: C.line })); if (x % 2 === 0) n.push(T(X0 + x * U, Y0 + 17, x)); }
    for (let y = 0; y <= 7; y++) { n.push(s('line', { x1: X0, x2: X0 + 10 * U, y1: Y0 - y * U, y2: Y0 - y * U, stroke: C.line })); if (y) n.push(T(X0 - 10, Y0 - y * U + 4, y, C.muted, 13, 'end')); }
    n.push(T(X0, 18, 'Returns ↑', C.ink, 15, 'start'), T(X0 + 10 * U, 276, 'Departures →', C.ink, 15, 'end'));
    if (cur >= 0) { const [x, y] = P(st[cur]);
      n.push(s('circle', { cx: x, cy: y, r: radius * U, fill: C.cyan, 'fill-opacity': 0.08, stroke: C.cyan, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' })); }
    st.forEach((p, i) => {
      const [x, y] = P(p), sv = status[i], col = sv === null ? C.bg : sv === 'noise' ? '#64748b' : COLS[sv % 6];
      if (core[i]) n.push(s('circle', { cx: x, cy: y, r: 11, fill: 'none', stroke: col, 'stroke-width': 2.5 }));
      n.push(s('circle', { cx: x, cy: y, r: 6, fill: col, stroke: sv === null ? C.ink : col, 'stroke-width': 1.5 }), T(x - 10, y - 11, L[i], C.ink, 15, 'end'));
    });
    grid.replaceChildren(...n);
    const noise = status.filter(v => v === 'noise').length, rows = [`step ${steps}   radius ${fmt(radius)}   need ${need}`];
    if (last) {
      rows.push(`circle around ${L[last.i]}: ${last.nb.map(j => L[j]).join(', ')} → count ${last.nb.length}`);
      rows.push(core[last.i] ? [`${last.nb.length} ≥ ${need}: ${L[last.i]} is a core station`, C.green]
        : [`${last.nb.length} < ${need}: ${L[last.i]} is not a core station`, C.pink]);
      rows.push(last.added.length ? `brings ${last.added.map(j => L[j]).join(', ')} into the ${NAMES[last.g % 6]} group`
        : last.g === 'noise' ? `${L[last.i]} stays outside for now (noise)`
        : core[last.i] ? 'no new stations to add' : `${L[last.i]} is a border station: it joins but does not grow the group`);
    } else rows.push('Press Step to look inside the first circle.');
    rows.push([done() ? `finished: ${groupN} group(s), ${noise} noise station(s)` : `queue: ${queue.map(j => L[j]).join(', ') || 'empty'}`, C.amber]);
    fbox(box, rows);
    note.textContent = 'Thick ring = core station. Filled without a ring = border station, reached by a core station. Grey = noise.';
    chal.update({ lesson, rand, done: done(), r: Math.round(radius * 10) / 10, need, groups: groupN, noise });
  }
  reset();
  return pause;
}
