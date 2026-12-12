// 14.2.2 Try it: a Gaussian mixture = weighted blue curve + weighted orange curve.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const LESSON = [2, 3, 4, 6, 7, 8];
  const START = { m1: 2, m2: 8, s1: 2, s2: 2, w: 50, at: 5 };
  let xs = LESSON.slice(), p = { ...START }, fresh = null, moved = false;

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const W = NARROW ? 420 : 700, F = NARROW ? 1.2 : 1, X0 = 54 * F, X1 = W - 18 * F, TOP = 40 * F, BASE = 250 * F;
  const svg = s('svg', { viewBox: `0 0 ${W} ${BASE + 56 * F}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const ctl = {};
  const slider = (key, label, min, max, step, unit = '') => {
    const out = h('strong', {}), inp = h('input', { type: 'range', min, max, step, value: p[key], 'aria-label': label, style: { flex: '1 1 8rem', minWidth: 0 } });
    inp.addEventListener('input', () => { p[key] = +inp.value; if (key === 'm1' || key === 'm2') moved = true; draw(); });
    ctl[key] = { inp, out, unit };
    return h('label', { style: { display: 'flex', gap: '.5rem', alignItems: 'center', flex: '1 1 15rem' } }, label + ' ', inp, out);
  };
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: build a Gaussian mixture'),
    h('p', { class: 'sub' }, 'Move the centers, change the widths and share the readings between the two modes. The green curve is the mixture: the two weighted curves added together.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, slider('m1', 'Blue center', 0, 10, 0.5), slider('m2', 'Orange center', 0, 10, 0.5)),
        h('div', { class: 'sim-row' }, slider('s1', 'Blue spread', 0.5, 4, 0.5), slider('s2', 'Orange spread', 0.5, 4, 0.5)),
        h('div', { class: 'sim-row' }, slider('w', 'Blue share', 0, 100, 10, '%'), slider('at', 'Check at', 0, 10, 0.5)),
        h('div', { class: 'sim-row' },
          btn('New data', newData), btn('Lesson data', () => { xs = LESSON.slice(); fresh = null; draw(); }),
          btn('Lesson curves', () => { p = { ...START }; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function newData() {
    let a = rnd(1, 4), b = rnd(6, 9);
    const g = c => Math.max(0, Math.min(10, c + rnd(-2, 2) / 2));
    xs = [g(a), g(a), g(a), g(b), g(b), g(b)].sort((u, v) => u - v);
    fresh = [(xs[0] + xs[1] + xs[2]) / 3, (xs[3] + xs[4] + xs[5]) / 3];
    moved = false; draw();
  }
  const N = (x, m, sd) => Math.exp(-((x - m) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
  const b1 = x => p.w / 100 * N(x, p.m1, p.s1), b2 = x => (1 - p.w / 100) * N(x, p.m2, p.s2);
  const r3 = x => String(Math.round(x * 1000) / 1000), r4 = x => String(Math.round(x * 10000) / 10000);

  const chal = challenges(ch, [
    { text: 'Make the two curves identical: same center and same spread.',
      check: st => st.m1 === st.m2 && st.s1 === st.s2, why: 'Two identical curves add up to one bell, the same shape. Two curves do not always mean two peaks.' },
    { text: 'Give the blue curve 80% of the share and the orange curve 20%.',
      check: st => st.w === 80, why: 'The blue curve now holds most of the area, so it is taller; the orange curve shrinks but keeps its width.' },
    { text: 'With the lesson curves (centers 2 and 8, spread 2, 50%), check the mixture height at vibration 4.',
      check: st => st.lessonCurves && st.at === 4, why: 'Half of 0.121 plus half of 0.027 gives about 0.074, the height of the mixture at 4.' },
    { text: 'Press New data, then move each center into the middle of one gathering of readings.',
      check: st => st.fit, why: 'Now each curve sits over one group of readings, and the mixture describes both modes together.' },
  ]);

  const T = (x, y, t, fill = C.ink, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size * F, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, t);
  const sx = x => X0 + x / 10 * (X1 - X0);

  function draw() {
    for (const [k, c] of Object.entries(ctl)) { c.inp.value = p[k]; c.out.textContent = k === 'w' ? `${p.w}% / ${100 - p.w}%` : fmt(p[k]); }
    const grid = Array.from({ length: 401 }, (_, i) => i / 40);
    const top = Math.max(0.05, ...grid.map(x => b1(x) + b2(x))) * 1.12;
    const sy = v => BASE - v / top * (BASE - TOP), k = [];
    for (let x = 0; x <= 10; x++) {
      k.push(s('line', { x1: sx(x), x2: sx(x), y1: TOP, y2: BASE, stroke: C.line }));
      if (!NARROW || x % 2 === 0) k.push(T(sx(x), BASE + 22 * F, x, C.muted, 13));
    }
    k.push(T(X1, BASE + 46 * F, 'Vibration →', C.ink, 14, 'end'), T(X0 - 44 * F, 22 * F, 'Density ↑', C.ink, 14, 'start'),
      T(X0 - 6, BASE + 5, 0, C.muted, 13, 'end'));
    const tick = Math.round(top / 1.12 * 100) / 100;
    k.push(s('line', { x1: X0, x2: X1, y1: sy(tick), y2: sy(tick), stroke: C.line, 'stroke-dasharray': '4 4' }), T(X0 - 6, sy(tick) + 5, fmt(tick), C.muted, 13, 'end'));
    const path = f => grid.map(x => `${sx(x)},${sy(f(x))}`).join(' ');
    k.push(s('polyline', { points: path(b1), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5, 'stroke-dasharray': '7 5' }),
      s('polyline', { points: path(b2), fill: 'none', stroke: C.amber, 'stroke-width': 2.5, 'stroke-dasharray': '7 5' }),
      s('polyline', { points: path(x => b1(x) + b2(x)), fill: 'none', stroke: C.green, 'stroke-width': 3.5 }));
    const ax = sx(p.at);
    k.push(s('line', { x1: ax, x2: ax, y1: TOP, y2: BASE, stroke: C.ink, 'stroke-width': 1.5, 'stroke-opacity': .6 }),
      s('circle', { cx: ax, cy: sy(b1(p.at)), r: 5 * F, fill: C.cyan }), s('circle', { cx: ax, cy: sy(b2(p.at)), r: 5 * F, fill: C.amber }),
      s('circle', { cx: ax, cy: sy(b1(p.at) + b2(p.at)), r: 6 * F, fill: C.green }));
    xs.forEach(r => k.push(s('circle', { cx: sx(r), cy: BASE, r: 7 * F, fill: C.violet, stroke: C.bg })));
    svg.replaceChildren(...k);
    const h1 = N(p.at, p.m1, p.s1), h2 = N(p.at, p.m2, p.s2), w1 = p.w / 100, w2 = 1 - w1;
    fbox(box, [`at vibration ${fmt(p.at)}:`,
      [`blue   height ${r3(h1)} × ${fmt(w1)} = ${r4(w1 * h1)}`, C.cyan],
      [`orange height ${r3(h2)} × ${fmt(w2)} = ${r4(w2 * h2)}`, C.amber],
      [`mixture = ${r4(w1 * h1)} + ${r4(w2 * h2)} = ${r3(w1 * h1 + w2 * h2)}`, C.green]]);
    note.textContent = 'Dashed curves: each Gaussian curve after taking its share. Green: their sum. The purple dots are the readings.';
    const near = (a, b) => Math.abs(a - b) <= 1;
    chal.update({ ...p, lessonCurves: p.m1 === 2 && p.m2 === 8 && p.s1 === 2 && p.s2 === 2 && p.w === 50,
      fit: !!fresh && moved && ((near(p.m1, fresh[0]) && near(p.m2, fresh[1])) || (near(p.m1, fresh[1]) && near(p.m2, fresh[0]))) });
  }
  draw();
}
