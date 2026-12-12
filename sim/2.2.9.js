// 2.2.9 Try it: Simpson's paradox. The whole picture rises, each group falls.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const START = [[8, 40, 0], [10, 38, 0], [12, 36, 0], [20, 70, 1], [22, 68, 1], [24, 66, 1]]; // [°C, rentals, group]
  let pts = START.map(p => p.slice()), groups = false, sel = 0, drag = -1;

  const svg = s('svg', { viewBox: '0 0 480 360' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const gBtn = btn('Show the two groups', () => { groups = !groups; draw(); }, 'go');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: Simpson’s paradox'),
    h('p', { class: 'sub' }, 'Six hours from two kinds of day. Drag any dot. Show the groups to colour weekday mornings amber and weekend hours pink, each with its own line.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, gBtn,
          btn('Weekend busier', () => shift(4)), btn('Weekend quieter', () => shift(-4))),
        h('div', { class: 'sim-row' },
          btn('New data', () => fresh()), btn('Start again', () => { pts = START.map(p => p.slice()); groups = false; isFresh = false; drag = -1; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const pear = P => { const n = P.length, mx = P.reduce((a, p) => a + p[0], 0) / n, my = P.reduce((a, p) => a + p[1], 0) / n;
    let c = 0, vx = 0, vy = 0; P.forEach(p => { c += (p[0] - mx) * (p[1] - my); vx += (p[0] - mx) ** 2; vy += (p[1] - my) ** 2; });
    return { r: vx && vy ? c / Math.sqrt(vx * vy) : NaN, b: vx ? c / vx : 0, vx, mx, my }; };   // r undefined with no spread
  const showR = r => Number.isFinite(r) ? (r >= 0 ? '+' : '') + r.toFixed(2) : 'not defined';

  const chal = challenges(ch, [
    { text: 'Show the groups. Which way does each group slope on its own?',
      check: st => st.groups && st.all > 0 && st.g0 < 0 && st.g1 < 0, why: 'Both groups fall on their own (in the lesson data r = −1 each), yet all six together rise (about +0.93).' },
    { text: 'Make the weekend quieter until the overall correlation turns negative.',
      check: st => st.all < 0, why: 'Once the weekend is no longer busier, the mix stops hiding the falling pattern.' },
    { text: 'Press “New data”. Is the overall pattern still the opposite of the groups?',
      check: st => st.fresh && st.all > 0 && st.g0 < 0 && st.g1 < 0, why: 'Yes: whenever the warmer group starts much busier, mixing the groups reverses the picture.' },
  ]);
  ch.addEventListener('click', () => draw());
  let isFresh = false;
  function fresh() {
    const a = rnd(5, 9), b = rnd(18, 24), la = rnd(25, 40), lb = la + rnd(25, 35), s0 = rnd(1, 2), s1 = rnd(1, 2);
    pts = [0, 1, 2].map(i => [a + 2 * i, la - s0 * 2 * i - (i === 2 ? rnd(0, 1) : 0), 0]).concat([0, 1, 2].map(i => [b + 2 * i, lb - s1 * 2 * i - (i === 1 ? rnd(0, 1) : 0), 1]));
    isFresh = true; draw();
  }
  function shift(d) { pts.forEach(p => { if (p[2] === 1) p[1] = Math.max(0, Math.min(80, p[1] + d)); }); draw(); }

  const X0 = 64, X1 = 462, Y0 = 300, Y1 = 26, TMAX = 30, RMAX = 80;
  const px = t => X0 + t / TMAX * (X1 - X0), py = r => Y0 - r / RMAX * (Y0 - Y1);
  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const pt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  svg.addEventListener('pointerdown', e => {
    const p = pt(e); let best = -1, bd = 900;
    pts.forEach((q, i) => { const d = (px(q[0]) - p.x) ** 2 + (py(q[1]) - p.y) ** 2; if (d < bd) { bd = d; best = i; } });
    if (best >= 0) { sel = best; drag = best; svg.setPointerCapture(e.pointerId); }
  });
  svg.addEventListener('pointermove', e => {
    if (drag < 0) return; const p = pt(e);
    pts[drag][0] = clamp(Math.round((p.x - X0) / (X1 - X0) * TMAX), 0, TMAX);
    pts[drag][1] = clamp(Math.round((Y0 - p.y) / (Y0 - Y1) * RMAX), 0, RMAX); draw();
  });
  svg.addEventListener('pointerup', () => { drag = -1; });
  svg.addEventListener('lostpointercapture', () => { drag = -1; });

  const fitLine = (P, col, w) => { const f = pear(P); if (!f.vx) return s('g', {});
    const xs = P.map(p => p[0]), a = Math.min(...xs) - 1.5, b = Math.max(...xs) + 1.5;
    return s('line', { x1: px(a), x2: px(b), y1: py(f.my + f.b * (a - f.mx)), y2: py(f.my + f.b * (b - f.mx)), stroke: col, 'stroke-width': w, 'stroke-dasharray': '8 6' }); };

  function draw() {
    const all = pear(pts), g0 = pear(pts.filter(p => p[2] === 0)), g1 = pear(pts.filter(p => p[2] === 1)), k = [];
    for (let t = 0; t <= TMAX; t += 10) k.push(s('line', { x1: px(t), x2: px(t), y1: Y1, y2: Y0, stroke: C.line }), T(px(t), Y0 + 22, t, C.muted, 15));
    for (let r = 0; r <= RMAX; r += 20) k.push(s('line', { x1: X0, x2: X1, y1: py(r), y2: py(r), stroke: C.line }), T(X0 - 8, py(r) + 5, r, C.muted, 15, 'end'));
    k.push(T((X0 + X1) / 2, 350, 'temperature (°C) →', C.ink, 15), T(X0 + 4, 18, '↑ bikes rented', C.ink, 15, 'start'));
    k.push(s('defs', {}, s('clipPath', { id: 'simp-clip' }, s('rect', { x: X0, y: Y1, width: X1 - X0, height: Y0 - Y1 }))));
    const lines = s('g', { 'clip-path': 'url(#simp-clip)' }, fitLine(pts, C.ink, 2));
    if (groups) lines.append(fitLine(pts.filter(p => p[2] === 0), C.amber, 3), fitLine(pts.filter(p => p[2] === 1), C.pink, 3));
    k.push(lines);
    pts.forEach(p => k.push(s('circle', { cx: px(p[0]), cy: py(p[1]), r: 10, fill: groups ? (p[2] ? C.pink : C.amber) : C.cyan, stroke: C.bg, 'stroke-width': 2 })));
    svg.replaceChildren(...k);
    fbox(box, [[`all six hours:   r = ${showR(all.r)}`, C.ink],
      groups ? [`weekday mornings: r = ${showR(g0.r)}`, C.amber] : 'weekday mornings: (show groups)',
      groups ? [`weekend hours:    r = ${showR(g1.r)}`, C.pink] : 'weekend hours:    (show groups)']);
    note.textContent = groups && all.r > 0 && g0.r < 0 && g1.r < 0 ? 'Reversal! Each group falls, but the mix rises, because the warm group is also the busy group.'
      : groups ? 'Compare each group with the whole picture.'
      : all.r > 0 ? 'Across all six hours, warmer hours tend to have more rentals. Now check each group.'
      : 'Look at all six hours: do rentals rise or fall as it gets warmer? Now check each group.';
    gBtn.textContent = groups ? 'Hide the groups' : 'Show the two groups';
    chal.update({ groups, all: all.r, g0: g0.r, g1: g1.r, fresh: isFresh });
  }
  draw();
}
