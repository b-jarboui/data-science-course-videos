// 14.2.1 Try it: bandwidth controls how much detail the density picture shows.
// A triangular hill of sand (area 1/6) sits over each reading; the slider sets how far each hill reaches.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const LESSON = [2, 3, 4, 6, 7, 8];
  let xs = LESSON.slice(), bw = 2, fresh = false, moved = false;

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const W = NARROW ? 420 : 700, F = NARROW ? 1.2 : 1, X0 = 54 * F, X1 = W - 18 * F, TOP = 40 * F, BASE = 250 * F;
  const svg = s('svg', { viewBox: `0 0 ${W} ${BASE + 56 * F}` });
  const slider = h('input', { type: 'range', min: 0.25, max: 6, step: 0.25, value: bw, 'aria-label': 'Bandwidth', style: { flex: '1 1 12rem' } });
  const bwLabel = h('strong', {}, '');
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: choose the bandwidth'),
    h('p', { class: 'sub' }, 'Each reading carries one hill of sand. Move the slider to make the hills narrow or wide. The readings stay still; only the picture changes.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('label', { style: { display: 'flex', gap: '.5rem', alignItems: 'center', flex: '1 1 100%' } }, 'Bandwidth ', slider, bwLabel)),
        h('div', { class: 'sim-row' },
          btn('Bandwidth 0.5', () => setBw(0.5)), btn('Bandwidth 2', () => setBw(2)), btn('Bandwidth 6', () => setBw(6))),
        h('div', { class: 'sim-row' },
          btn('New data', () => { xs = Array.from({ length: 6 }, () => rnd(0, 20) / 2).sort((a, b) => a - b); fresh = true; moved = false; draw(); }),
          btn('Lesson data', () => { xs = LESSON.slice(); fresh = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  slider.addEventListener('input', () => { bw = +slider.value; if (fresh) moved = true; draw(); });
  function setBw(v) { if (fresh && v !== bw) moved = true; bw = v; slider.value = v; draw(); }

  const hill = (x, r) => Math.max(0, 1 - Math.abs(x - r) / bw) / (6 * bw);
  const dens = x => xs.reduce((t, r) => t + hill(x, r), 0);
  function peaks() {
    let dir = 0, n = 0, prev = dens(-8);
    for (let x = -8; x <= 18; x += 0.01) {
      const v = dens(x);
      if (v > prev + 1e-9) dir = 1;
      else if (v < prev - 1e-9) { if (dir === 1) n++; dir = -1; }
      prev = v;
    }
    return n;
  }

  const chal = challenges(ch, [
    { text: 'With the lesson data, find a bandwidth that shows six separate peaks.',
      check: st => !st.fresh && st.peaks === 6, why: 'The hills are narrow enough for every reading to make its own peak. That may be too much detail.' },
    { text: 'Now find a bandwidth that shows exactly two peaks.',
      check: st => !st.fresh && st.peaks === 2, why: 'The hills of 2, 3, 4 join into one peak and the hills of 6, 7, 8 into another: the slow and fast modes.' },
    { text: 'Spread the hills until the two peaks merge into one.',
      check: st => !st.fresh && st.peaks === 1, why: 'Wide hills overlap so much that the gap at 5 fills in. Too little detail hides the two modes.' },
    { text: 'Press New data, then change the bandwidth and explore where the new readings gather.',
      check: st => st.fresh && st.moved, why: 'New readings may need a different bandwidth. There is no single right width for every collection.' },
  ]);

  const T = (x, y, t, fill = C.ink, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size * F, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, t);
  const XL = -6, XR = 16, sx = x => X0 + (x - XL) / (XR - XL) * (X1 - X0);   // wide enough to show whole hills at bandwidth 6

  function draw() {
    bwLabel.textContent = fmt(bw);
    const top = Math.max(0.1, ...Array.from({ length: 441 }, (_, i) => dens(XL + i / 20))) * 1.1;
    const sy = v => BASE - v / top * (BASE - TOP), k = [];
    for (let x = XL; x <= XR; x++) {
      k.push(s('line', { x1: sx(x), x2: sx(x), y1: TOP, y2: BASE, stroke: C.line }));
      if (x % 2 === 0) k.push(T(sx(x), BASE + 22 * F, x, C.muted, 13));
    }
    k.push(T(X1, BASE + 46 * F, 'Vibration (mm/s) →', C.ink, 14, 'end'), T(X0 - 44 * F, 22 * F, 'Density ↑', C.ink, 14, 'start'));
    const tick = top / 1.1;
    k.push(s('line', { x1: X0, x2: X1, y1: sy(tick), y2: sy(tick), stroke: C.line, 'stroke-dasharray': '4 4' }),
      T(X0 - 6, sy(tick) + 5, fmt(Math.round(tick * 100) / 100), C.muted, 13, 'end'), T(X0 - 6, BASE + 5, 0, C.muted, 13, 'end'));
    const clip = x => Math.max(XL, Math.min(XR, x));
    xs.forEach(r => {
      const a = clip(r - bw), b = clip(r + bw);
      k.push(s('polyline', { points: [a, clip(r), b].map(x => `${sx(x)},${sy(hill(x, r))}`).join(' '), fill: 'none', stroke: C.violet, 'stroke-width': 1.5, 'stroke-opacity': .7 }));
    });
    const pts = [];
    for (let i = 0; i <= 880; i++) { const x = XL + i / 40; pts.push(`${sx(x)},${sy(dens(x))}`); }
    k.push(s('polygon', { points: `${sx(XL)},${BASE} ${pts.join(' ')} ${sx(XR)},${BASE}`, fill: C.cyan, 'fill-opacity': .14 }),
      s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 3 }));
    xs.forEach(r => k.push(s('circle', { cx: sx(r), cy: BASE, r: 5.5 * F, fill: C.amber })));
    const sb = sx(xs[0] + bw);
    k.push(s('line', { x1: sx(xs[0]), x2: sb, y1: BASE - 12 * F, y2: BASE - 12 * F, stroke: C.pink, 'stroke-width': 3 }));
    svg.replaceChildren(...k);
    const p = peaks();
    fbox(box, ['bandwidth = full width ÷ 2', `          = ${fmt(2 * bw)} ÷ 2 = ${fmt(bw)}`,
      [`peaks in the picture: ${p}`, C.cyan],
      `readings: ${xs.map(x => fmt(x)).join(', ')}`]);
    note.textContent = (p >= 6 ? 'Very detailed: each reading shows as its own peak.' : p === 1 ? 'One peak: a wide bandwidth may hide separate groups.' : `${p} peaks: the hills of nearby readings join together.`)
      + ' The pink bar shows the bandwidth: how far one hill reaches from its reading.';
    chal.update({ fresh, moved, peaks: p });
  }
  draw();
}
