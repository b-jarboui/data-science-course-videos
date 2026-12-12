// 14.2.7 Try it: isolation forests. Build random trees, count cuts per reading, and watch anomaly scores settle.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const NORMAL = [[2, 20], [3, 21], [4, 22], [6, 22], [7, 23], [8, 24]];
  const NEWR = [[5, 22], [10, 25], [12, 30]];
  const COL = [C.violet, C.pink, C.amber], f2 = x => String(+x.toFixed(2));
  const N = 9, HARM = Array.from({ length: N - 1 }, (_, i) => 1 / (i + 1)).reduce((a, b) => a + b, 0);
  const REF = 2 * HARM - 2 * (N - 1) / N;          // reference length for 9 readings, about 3.66
  let normal = NORMAL.map(p => [...p]), news = NEWR.map(p => [...p]), sel = 0;
  let trees = 0, sums = [0, 0, 0], last = null, cuts = [], hist = [], timer = null, lessonData = true;

  const plot = s('svg', { viewBox: '0 0 380 300', role: 'img', 'aria-label': 'Readings and the cuts of the latest tree' });
  const curve = s('svg', { viewBox: '0 0 380 190', role: 'img', 'aria-label': 'Anomaly score after each tree' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), ch = h('div'), selLb = h('span', { class: 'sim-note', style: { margin: 0 } });
  const speed = h('input', { type: 'range', min: 1, max: 10, step: 1, value: 3, 'aria-label': 'Speed' });
  const playB = btn('Play', toggle);

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: how quickly can a reading stand alone?'),
    h('p', { class: 'sub' }, 'Each tree cuts the readings at random until every reading stands alone. Fewer cuts on average means a higher anomaly score.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, plot,
        h('div', { class: 'sim-row' }, btn('Step (one tree)', () => { pause(); step(); draw(); }, 'go'), playB, btn('Reset', reset), h('label', {}, 'Speed ', speed)),
        h('div', { class: 'sim-row' }, btn('Select next new reading', () => { sel = (sel + 1) % 3; draw(); }), selLb),
        h('div', { class: 'sim-row' }, btn('←', () => move(-1, 0)), btn('→', () => move(1, 0)), btn('↓', () => move(0, -1)), btn('↑', () => move(0, 1))),
        h('div', { class: 'sim-row' }, btn('New data', newData), btn('Lesson data', lesson)), note),
      h('div', {}, h('div', { class: 'sim-card' }, box, curve), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Predict which new reading is easiest to isolate. Then build three trees with the lesson data.',
      check: st => st.lessonData && st.trees >= 3, why: 'Usually the reading at (12, 30): it sits alone in a corner, so one or two cuts often isolate it.' },
    { text: 'Keep going until the forest has at least 100 trees. Do the scores still jump?',
      check: st => st.lessonData && st.trees >= 100, why: 'With many trees the mean path lengths settle, so the scores become stable.' },
    { text: 'Move the reading at (5, 22) so that, after at least 50 trees, it has the highest score of the three.',
      check: st => st.trees >= 50 && st.moved0 && st.sc[0] > st.sc[1] && st.sc[0] > st.sc[2], why: 'Far from the crowd, a reading needs fewer random cuts to stand alone.' },
  ]);

  const all = () => [...normal, ...news];
  function isolate(idx, depth, bx, out) {
    if (idx.length <= 1) { idx.forEach(i => (out[i] = depth)); return; }
    const pts = all(), axes = [0, 1].filter(a => new Set(idx.map(i => pts[i][a])).size > 1);
    if (!axes.length) { idx.forEach(i => (out[i] = depth)); return; }
    const a = axes[Math.floor(Math.random() * axes.length)];
    const vals = idx.map(i => pts[i][a]), lo = Math.min(...vals), hi = Math.max(...vals);
    let v; do { v = lo + Math.random() * (hi - lo); } while (v <= lo || v >= hi);
    cuts.push({ a, v, bx, depth: depth + 1 });
    const left = idx.filter(i => pts[i][a] < v), right = idx.filter(i => pts[i][a] >= v);
    const bl = bx.slice(), br = bx.slice();
    if (a === 0) { bl[2] = v; br[0] = v; } else { bl[3] = v; br[1] = v; }
    isolate(left, depth + 1, bl, out); isolate(right, depth + 1, br, out);
  }
  function step() {
    if (trees >= 500) return pause();
    cuts = []; const out = [];
    isolate([...Array(N).keys()], 0, [0, 18, 14, 32], out);
    last = out.slice(6); trees++;
    last.forEach((d, i) => (sums[i] += d));
    hist.push(scores());
  }
  const means = () => sums.map(v => trees ? v / trees : 0);
  const scores = () => means().map(m => 2 ** (-m / REF));
  function reset() { pause(); trees = 0; sums = [0, 0, 0]; last = null; cuts = []; hist = []; draw(); }
  let moved0 = false;
  function move(dx, dy) {
    const p = news[sel], q = [Math.max(0, Math.min(14, p[0] + dx)), Math.max(18, Math.min(32, p[1] + dy))];
    if (all().some(r => r[0] === q[0] && r[1] === q[1])) return;
    news[sel] = q; if (sel === 0) moved0 = true; reset();
  }
  function newData() {
    const cx1 = rnd(1, 4), cy1 = rnd(19, 22), cx2 = rnd(7, 10), cy2 = rnd(21, 25);
    normal = [[cx1, cy1], [cx1 + 1, cy1 + 1], [cx1 + 2, cy1 + rnd(0, 2)], [cx2, cy2], [cx2 + 1, cy2 + 1], [cx2 + 2, cy2 + rnd(0, 2)]];
    news = [];
    while (news.length < 3) { const q = [rnd(0, 14), rnd(18, 32)]; if (!all().some(r => r[0] === q[0] && r[1] === q[1])) news.push(q); }
    lessonData = false; moved0 = false; reset();
  }
  function lesson() { normal = NORMAL.map(p => [...p]); news = NEWR.map(p => [...p]); lessonData = true; moved0 = false; reset(); }
  function pause() { clearInterval(timer); timer = null; playB.textContent = 'Play'; }
  function toggle() {
    if (timer) return pause();
    playB.textContent = 'Pause'; timer = setInterval(() => { step(); draw(); }, 700 / +speed.value);
  }
  speed.addEventListener('input', () => { if (timer) { pause(); toggle(); } });

  const T = (x, y, t, fill = C.ink, size = 15, anchor = 'middle', w = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': w, 'font-family': 'Consolas, monospace' }, t);
  const L = 46, R = 366, TOP = 30, B = 254, px = v => L + (R - L) * v / 14, py = v => B - (B - TOP) * (v - 18) / 14;

  function drawPlot() {
    const k = [];
    for (let v = 0; v <= 14; v += 2) k.push(s('line', { x1: px(v), x2: px(v), y1: TOP, y2: B, stroke: C.line }), T(px(v), B + 17, String(v), C.muted, 13));
    for (let v = 18; v <= 32; v += 2) k.push(s('line', { x1: L, x2: R, y1: py(v), y2: py(v), stroke: C.line }), T(L - 6, py(v) + 4, String(v), C.muted, 13, 'end'));
    k.push(T(L, 18, 'Temperature ↑', C.ink, 14, 'start'), T(R, 294, 'Vibration →', C.ink, 14, 'end'));
    cuts.forEach(c => {
      const [x0, y0, x1, y1] = c.bx;
      k.push(c.a === 0 ? s('line', { x1: px(c.v), x2: px(c.v), y1: py(y0), y2: py(y1), stroke: C.green, 'stroke-width': 1.6, 'stroke-opacity': .75 })
        : s('line', { x1: px(x0), x2: px(x1), y1: py(c.v), y2: py(c.v), stroke: C.green, 'stroke-width': 1.6, 'stroke-opacity': .75 }));
    });
    normal.forEach(p => k.push(s('circle', { cx: px(p[0]), cy: py(p[1]), r: 6, fill: C.cyan })));
    news.forEach((p, i) => {
      const x = px(p[0]), y = py(p[1]);
      k.push(s('polygon', { points: `${x},${y - 9} ${x + 9},${y} ${x},${y + 9} ${x - 9},${y}`, fill: COL[i], stroke: i === sel ? C.ink : 'none', 'stroke-width': 2 }));
      if (last) k.push(T(x + (p[0] > 11 ? -14 : 14), y - 10, String(last[i]), COL[i], 15, p[0] > 11 ? 'end' : 'start', 700));
    });
    plot.replaceChildren(...k);
  }
  function drawCurve() {
    const l = 48, r = 365, t = 28, b = 150, n = Math.max(10, hist.length), x = i => l + (r - l) * i / n, y = v => b - (b - t) * v;
    const k = [T(l, 14, 'Anomaly score', C.ink, 14, 'start'), T(r, 184, 'Trees ' + trees, C.muted, 13, 'end')];
    [0, 0.5, 1].forEach(v => k.push(s('line', { x1: l, x2: r, y1: y(v), y2: y(v), stroke: C.line }), T(l - 6, y(v) + 4, String(v), C.muted, 13, 'end')));
    [0, 1, 2].forEach(j => { if (hist.length) k.push(s('polyline', { points: hist.map((sc, i) => `${x(i + 1)},${y(sc[j])}`).join(' '), fill: 'none', stroke: COL[j], 'stroke-width': 2.5 })); });
    curve.replaceChildren(...k);
  }
  function draw() {
    const m = means(), sc = scores(), name = p => `(${p[0]}, ${p[1]})`;
    selLb.textContent = 'Selected: ' + name(news[sel]);
    drawPlot(); drawCurve();
    const lines = [`Trees built: ${trees}`];
    lines.push(last ? 'Path lengths in this tree: ' + news.map((p, i) => `${name(p)} ${last[i]}`).join(', ') : 'Press Step to build one tree.');
    news.forEach((p, i) => lines.push([`${name(p)}: mean ${trees ? f2(m[i]) : '-'} → score ${trees ? f2(sc[i]) : '-'}`, COL[i]]));
    lines.push(`score = 2^(−mean path ÷ ${f2(REF)})`);
    fbox(box, lines);
    note.textContent = 'Green lines are the cuts of the latest tree. The number beside each new reading is its path length in that tree. A high score means easy to isolate, not a proven fault.';
    chal.update({ lessonData, trees, sc, moved0 });
  }
  draw();
  return pause;
}
