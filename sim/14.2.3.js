// 14.2.3 Try it: soft assignment. Drag the reading; its belief is shared between the slow (blue) and fast (orange) mode.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const LESSON = { xs: [2, 3, 4, 6, 7, 8], m1: 2, m2: 8, s1: 2, s2: 2, w: 0.5 };
  let d = { ...LESSON }, at = 4, fresh = false, seen4 = true;

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const W = NARROW ? 420 : 700, F = NARROW ? 1.2 : 1, X0 = 54 * F, X1 = W - 18 * F, TOP = 40 * F, BASE = 240 * F, BAR = BASE + 62 * F;
  const svg = s('svg', { viewBox: `0 0 ${W} ${BAR + 60 * F}` });
  const pos = h('input', { type: 'range', min: 0, max: 10, step: 0.01, value: at, 'aria-label': 'Reading', style: { flex: '1 1 12rem', minWidth: 0 } });
  const posOut = h('strong', {});
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: share a reading between two modes'),
    h('p', { class: 'sub' }, 'Drag the white line (or use the slider) to move the reading. The bar at the bottom shows how our belief is shared: slow mode (blue) and fast mode (orange).'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('label', { style: { display: 'flex', gap: '.5rem', alignItems: 'center', flex: '1 1 100%' } }, 'Reading ', pos, posOut)),
        h('div', { class: 'sim-row' }, btn('−0.1', () => setAt(at - 0.1)), btn('+0.1', () => setAt(at + 0.1)),
          btn('Reading 4', () => setAt(4)), btn('Reading 6', () => setAt(6))),
        h('div', { class: 'sim-row' }, btn('New data', newData), btn('Lesson data', () => { d = { ...LESSON }; fresh = false; setAt(4); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  pos.addEventListener('input', () => setAt(+pos.value));
  function setAt(v) { at = Math.round(Math.max(0, Math.min(10, v)) * 100) / 100; if (at === 4) seen4 = true; draw(); }
  function newData() {
    const m1 = rnd(1, 4), m2 = rnd(6, 9), g = c => Math.max(0, Math.min(10, c + rnd(-3, 3) / 2));
    d = { xs: [g(m1), g(m1), g(m1), g(m2), g(m2), g(m2)], m1, m2, s1: rnd(2, 5) / 2, s2: rnd(2, 5) / 2, w: rnd(3, 7) / 10 };
    if (Math.abs(b1(at) / (b1(at) + b2(at)) - 0.5) < 0.05) return newData(); // do not start on the 50% point
    fresh = true; seen4 = false; draw();
  }
  const N = (x, m, sd) => Math.exp(-((x - m) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
  const b1 = x => d.w * N(x, d.m1, d.s1), b2 = x => (1 - d.w) * N(x, d.m2, d.s2);
  const r4 = x => String(Math.round(x * 10000) / 10000), pc = x => Math.round(x * 100);

  const chal = challenges(ch, [
    { text: 'Find a reading that gives both modes exactly 50%.',
      check: st => !st.fresh && Math.round(st.r * 100) === 50, why: 'At 5 the two weighted curves have the same height, so the model cannot favour either mode.' },
    { text: 'Find a reading that gives the slow mode more than 90%.',
      check: st => !st.fresh && st.r > 0.9, why: 'Close to the blue center, the orange curve is very low, so almost all the belief goes to the slow mode.' },
    { text: 'Predict which share grows when the reading moves from 4 to 6. Then move it to 6.',
      check: st => !st.fresh && st.at === 6 && st.seen4, why: 'The fast share grows: at 6 the orange curve is higher, so the shares flip to about 18% slow and 82% fast.' },
    { text: 'Press New data, then find the reading where the two shares are about 50% each.',
      check: st => st.fresh && Math.abs(st.r - 0.5) < 0.02, why: 'With different spreads and shares, the 50% point is no longer halfway between the centers.' },
  ]);

  const T = (x, y, t, fill = C.ink, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size * F, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, t);
  const sx = x => X0 + x / 10 * (X1 - X0);
  let drag = false;
  const toX = e => { const m = svg.createSVGPoint(); m.x = e.clientX; m.y = e.clientY; const q = m.matrixTransform(svg.getScreenCTM().inverse()); return (q.x - X0) / (X1 - X0) * 10; };
  svg.addEventListener('pointerdown', e => { drag = true; svg.setPointerCapture(e.pointerId); setAt(toX(e)); });
  svg.addEventListener('pointermove', e => { if (drag) setAt(toX(e)); });
  svg.addEventListener('pointerup', () => { drag = false; });

  function draw() {
    pos.value = at; posOut.textContent = fmt(at);
    const grid = Array.from({ length: 401 }, (_, i) => i / 40);
    const top = Math.max(...grid.map(x => Math.max(b1(x), b2(x)))) * 1.15;
    const sy = v => BASE - v / top * (BASE - TOP), k = [];
    for (let x = 0; x <= 10; x++) {
      k.push(s('line', { x1: sx(x), x2: sx(x), y1: TOP, y2: BASE, stroke: C.line }));
      if (!NARROW || x % 2 === 0) k.push(T(sx(x), BASE + 22 * F, x, C.muted, 13));
    }
    k.push(T(X0 - 44 * F, 22 * F, 'Weighted density ↑', C.ink, 14, 'start'), T(X1, 22 * F, 'Vibration →', C.ink, 14, 'end'));
    const path = f => grid.map(x => `${sx(x)},${sy(f(x))}`).join(' ');
    k.push(s('polyline', { points: path(b1), fill: 'none', stroke: C.cyan, 'stroke-width': 3 }),
      s('polyline', { points: path(b2), fill: 'none', stroke: C.amber, 'stroke-width': 3 }));
    d.xs.forEach(r => k.push(s('circle', { cx: sx(r), cy: BASE, r: 6 * F, fill: C.violet, stroke: C.bg })));
    const ax = sx(at), v1 = b1(at), v2 = b2(at), r = v1 / (v1 + v2);
    k.push(s('line', { x1: ax, x2: ax, y1: TOP, y2: BASE, stroke: C.ink, 'stroke-width': 2.5 }),
      s('circle', { cx: ax, cy: sy(v1), r: 6 * F, fill: C.cyan, stroke: C.ink }), s('circle', { cx: ax, cy: sy(v2), r: 6 * F, fill: C.amber, stroke: C.ink }),
      s('circle', { cx: ax, cy: BASE, r: 9 * F, fill: C.ink }));
    const bw = X1 - X0, cut = X0 + r * bw, bh = 30 * F;
    k.push(s('rect', { x: X0, y: BAR, width: Math.max(0, cut - X0), height: bh, fill: C.cyan, rx: 4 }),
      s('rect', { x: cut, y: BAR, width: Math.max(0, X1 - cut), height: bh, fill: C.amber, rx: 4 }),
      T(X0, BAR - 10 * F, `slow ${pc(r)}%`, C.cyan, 15, 'start', 700), T(X1, BAR - 10 * F, `fast ${100 - pc(r)}%`, C.amber, 15, 'end', 700),
      T((X0 + X1) / 2, BAR + bh + 22 * F, '100% of our belief', C.muted, 13));
    svg.replaceChildren(...k);
    fbox(box, [`reading = ${fmt(at)}`, [`blue (slow) weighted = ${r4(v1)}`, C.cyan], [`orange (fast) weighted = ${r4(v2)}`, C.amber],
      `combined = ${r4(v1 + v2)}`, [`slow share = ${r4(v1)} ÷ ${r4(v1 + v2)} = ${pc(r)}%`, C.cyan],
      [`fast share = ${r4(v2)} ÷ ${r4(v1 + v2)} = ${100 - pc(r)}%`, C.amber], `curves: centers ${fmt(d.m1)}, ${fmt(d.m2)} · spreads ${fmt(d.s1)}, ${fmt(d.s2)} · shares ${pc(d.w)}%, ${100 - pc(d.w)}%`]);
    note.textContent = Math.abs(r - 0.5) < 0.005 ? 'Both weighted curves are equally high here: 50% each.'
      : `The ${r > 0.5 ? 'blue' : 'orange'} curve is higher here, but the other mode still keeps a share. These shares are membership probabilities.`;
    chal.update({ fresh, r, at, seen4 });
  }
  draw();
}
