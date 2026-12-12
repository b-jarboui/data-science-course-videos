// 14.2.6 Try it: local outlier factor of a new reading among six normal readings.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const LESSON = [2, 3, 4, 6, 7, 8], MAXX = 14;
  let xs = LESSON.slice(), q = 9, k = 2, fresh = false, seen10 = false, movedNew = false;

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const W = NARROW ? 420 : 700, F = NARROW ? 1.2 : 1, X0 = 24 * F, X1 = W - 24 * F, AX = 150 * F;
  const svg = s('svg', { viewBox: `0 0 ${W} ${AX + 70 * F}` });
  const kSel = h('select', { 'aria-label': 'Number of neighbors', style: { minHeight: '40px', fontSize: '1rem' } }, [1, 2, 3, 4].map(v => h('option', { value: v }, v)));
  kSel.addEventListener('change', () => { k = +kSel.value; draw(); });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: how unusual is the new reading?'),
    h('p', { class: 'sub' }, 'Drag the white diamond (the new reading) along the line. The score compares how closely its neighbors are surrounded with how closely it is surrounded.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('−0.5', () => setQ(q - 0.5)), btn('+0.5', () => setQ(q + 0.5)),
          btn('Reading 5', () => setQ(5)), btn('Reading 10', () => setQ(10)), btn('Reading 12', () => setQ(12))),
        h('div', { class: 'sim-row' }, h('label', {}, 'Neighbors ', kSel),
          btn('New data', () => { const pool = Array.from({ length: 19 }, (_, i) => 1 + i / 2); xs = Array.from({ length: 6 }, () => pool.splice(rnd(0, pool.length - 1), 1)[0]).sort((a, b) => a - b); fresh = true; movedNew = false; draw(); }),
          btn('Lesson data', () => { xs = LESSON.slice(); fresh = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function setQ(v) { q = Math.max(0, Math.min(MAXX, Math.round(v * 2) / 2)); if (q === 10) seen10 = true; movedNew = true; draw(); }
  // neighbors of point p among the normal readings (skip index `self`), ties for last place included
  function nbrs(p, self = -1) {
    const ds = xs.map((x, j) => [j, Math.abs(x - p)]).filter(([j]) => j !== self).sort((a, b) => a[1] - b[1]);
    const kd = ds[Math.min(k, ds.length) - 1][1];
    return { kd, list: ds.filter(d => d[1] <= kd + 1e-9) };
  }
  const kdist = j => nbrs(xs[j], j).kd;
  const reach = (p, j) => Math.max(kdist(j), Math.abs(p - xs[j]));
  const lrd = (p, self = -1) => { const L = nbrs(p, self).list; return 1 / (L.reduce((t, [j]) => t + reach(p, j), 0) / L.length); };
  const r2 = x => fmt(Math.round(x * 100) / 100);

  const chal = challenges(ch, [
    { text: 'With 2 neighbors and the lesson data, put the new reading at 5. Check that its score is 1.2.',
      check: st => st.lesson && st.q === 5, why: 'Its local density is 0.5; its neighbors 4 and 6 have 0.6. So 0.6 ÷ 0.5 = 1.2: slightly less crowded than its neighbors.' },
    { text: 'Predict: will the score go up if the reading moves from 10 to 12? Move it to 10, then to 12.',
      check: st => st.lesson && st.q === 12 && st.seen10, why: 'Yes: about 1.46 at 10 and 2.63 at 12. The farther it stands from a crowded group, the higher the score.' },
    { text: 'Keep the reading at 5 and change the number of neighbors. Does the score stay 1.2?',
      check: st => !st.fresh && st.q === 5 && st.k !== 2, why: 'No. The score depends on how many neighbors we compare with, so always say which number you used.' },
    { text: 'Press New data, then find a place where the score is above 2.',
      check: st => st.fresh && st.movedNew && st.lof > 2, why: 'Far from every group, the reading’s own density is low compared with its neighbors, so the score is high.' },
  ]);

  const T = (x, y, t, fill = C.ink, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size * F, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, t);
  const sx = x => X0 + x / MAXX * (X1 - X0);
  let drag = false;
  const toX = e => { const m = svg.createSVGPoint(); m.x = e.clientX; m.y = e.clientY; return (m.matrixTransform(svg.getScreenCTM().inverse()).x - X0) / (X1 - X0) * MAXX; };
  svg.addEventListener('pointerdown', e => { drag = true; svg.setPointerCapture(e.pointerId); setQ(toX(e)); });
  svg.addEventListener('pointermove', e => { if (drag) setQ(toX(e)); });
  svg.addEventListener('pointerup', () => { drag = false; });

  function draw() {
    kSel.value = k;
    const N = nbrs(q), own = lrd(q), nl = N.list.map(([j]) => lrd(xs[j], j)), mean = nl.reduce((t, v) => t + v, 0) / nl.length, lof = mean / own;
    const g = [];
    for (let x = 0; x <= MAXX; x++) {
      g.push(s('line', { x1: sx(x), x2: sx(x), y1: AX - 6, y2: AX + 6, stroke: C.muted }));
      if (!NARROW || x % 2 === 0) g.push(T(sx(x), AX + 26 * F, x, C.muted, 13));
    }
    g.push(s('line', { x1: X0, x2: X1, y1: AX, y2: AX, stroke: C.muted, 'stroke-width': 2 }), T(X1, AX + 52 * F, 'Vibration →', C.ink, 14, 'end'));
    N.list.forEach(([j]) => {
      const a = sx(q), b = sx(xs[j]), hgt = 22 * F + Math.abs(b - a) * 0.25;
      g.push(s('path', { d: `M${a},${AX} Q${(a + b) / 2},${AX - 2 * hgt} ${b},${AX}`, fill: 'none', stroke: C.green, 'stroke-width': 2.5 }));
    });
    xs.forEach((x, j) => {
      const isN = N.list.some(([i]) => i === j);
      g.push(s('circle', { cx: sx(x), cy: AX, r: 8 * F, fill: isN ? C.green : C.cyan, stroke: C.bg }));
    });
    const a = sx(q), d = 11 * F;
    g.push(s('polygon', { points: `${a},${AX - d} ${a + d},${AX} ${a},${AX + d} ${a - d},${AX}`, fill: C.ink, stroke: C.bg }));
    g.push(T(X0, 24 * F, `score (LOF) = ${r2(lof)}`, lof > 1.5 ? C.pink : C.amber, 18, 'start', 700));
    svg.replaceChildren(...g);
    const reachList = N.list.map(([j]) => reach(q, j));
    fbox(box, [`new reading ${fmt(q)} · ${k} neighbor${k > 1 ? 's' : ''}`,
      [`neighbors: ${N.list.map(([j]) => fmt(xs[j])).join(', ')}`, C.green],
      `adjusted distances: ${reachList.map(r2).join(', ')}`,
      `own density = 1 ÷ ${r2(reachList.reduce((t, v) => t + v, 0) / reachList.length)} = ${r2(own)}`,
      `neighbor densities: ${nl.map(r2).join(', ')} (mean ${r2(mean)})`,
      [`LOF = ${r2(mean)} ÷ ${r2(own)} = ${r2(lof)}`, C.amber]]);
    note.textContent = lof < 1.05 ? 'About 1: as crowded as its neighbors. Nothing unusual here.'
      : lof < 1.5 ? 'A little above 1: slightly less crowded than its neighbors.' : 'Well above 1: it stands apart from its neighbors. Worth a look, but not proof of a fault.';
    chal.update({ lesson: !fresh && k === 2, q, k, seen10, fresh, lof, movedNew });
  }
  draw();
}
