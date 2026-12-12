// 2.2.1 Try it: a scatterplot. One hour = one dot: across for temperature, up for rentals.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const START = [[10, 20], [14, 30], [18, 35], [22, 45], [26, 50], [30, 60]];
  let pts = START.map(p => p.slice()), sel = 3, drag = -1;

  const svg = s('svg', { viewBox: '0 0 480 360' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const tLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: one hour, one dot'),
    h('p', { class: 'sub' }, 'Each dot is one dry afternoon hour. Drag a dot, or tap it and use the buttons. Across = temperature (°C), up = bikes rented.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('◀ cooler', () => nudge(-1, 0)), btn('warmer ▶', () => nudge(1, 0)),
          btn('▼ fewer', () => nudge(0, -1)), btn('▲ more', () => nudge(0, 1))),
        h('div', { class: 'sim-row' }, tLab),
        h('div', { class: 'sim-row' },
          btn('New data (6 random hours)', () => { fresh = true; pts = pts.map(() => [rnd(5, 35), rnd(5, 75)]); draw(); }, 'go'),
          btn('Start again', () => { fresh = false; pts = START.map(p => p.slice()); sel = 3; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Move hour 3 (the 18-degree hour) so it shows 40 bikes.',
      check: st => st.pts[2][0] === 18 && st.pts[2][1] === 40, why: 'Across to 18, up to 40: one dot keeps both numbers of that hour together.' },
    { text: 'Make the pattern fall: the warmest hour should have fewer rentals than the coolest hour.',
      check: st => { const a = st.pts.slice().sort((p, q) => p[0] - q[0]); return a[a.length - 1][1] < a[0][1] && a[0][0] < a[a.length - 1][0]; },
      why: 'The warmest hour now has fewer rentals than the coolest. If most dots go down from left to right, warmer hours tend to have fewer rentals.' },
    { text: 'Press “New data”. Give each hour a different temperature, with more rentals at each warmer hour.',
      check: st => st.fresh && rising(st.pts), why: 'A clear rising pattern. It shows what tends to go together, not what causes it.' },
  ]);
  ch.addEventListener('click', () => draw());
  let fresh = false;
  const rising = P => { const a = P.slice().sort((p, q) => p[0] - q[0]); return a.every((p, i) => i === 0 || (p[0] > a[i - 1][0] && p[1] > a[i - 1][1])); };

  const X0 = 64, X1 = 462, Y0 = 300, Y1 = 22, TMAX = 40, RMAX = 80;
  const px = t => X0 + t / TMAX * (X1 - X0), py = r => Y0 - r / RMAX * (Y0 - Y1);
  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const pt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function nudge(dt, dr) { pts[sel][0] = clamp(pts[sel][0] + dt, 0, TMAX); pts[sel][1] = clamp(pts[sel][1] + dr, 0, RMAX); draw(); }
  svg.addEventListener('pointerdown', e => {
    const p = pt(e); let best = -1, bd = 900;
    pts.forEach((q, i) => { const d = (px(q[0]) - p.x) ** 2 + (py(q[1]) - p.y) ** 2; if (d < bd) { bd = d; best = i; } });
    if (best >= 0) { sel = best; drag = best; svg.setPointerCapture(e.pointerId); draw(); }
  });
  svg.addEventListener('pointermove', e => {
    if (drag < 0) return; const p = pt(e);
    pts[drag] = [clamp(Math.round((p.x - X0) / (X1 - X0) * TMAX), 0, TMAX), clamp(Math.round((Y0 - p.y) / (Y0 - Y1) * RMAX), 0, RMAX)];
    draw();
  });
  svg.addEventListener('pointerup', () => { drag = -1; });
  svg.addEventListener('lostpointercapture', () => { drag = -1; });

  function draw() {
    const k = [];
    for (let t = 0; t <= TMAX; t += 10) k.push(s('line', { x1: px(t), x2: px(t), y1: Y1, y2: Y0, stroke: C.line }), T(px(t), Y0 + 22, t, C.muted, 15));
    for (let r = 0; r <= RMAX; r += 20) k.push(s('line', { x1: X0, x2: X1, y1: py(r), y2: py(r), stroke: C.line }), T(X0 - 8, py(r) + 5, r, C.muted, 15, 'end'));
    k.push(T((X0 + X1) / 2, 350, 'temperature (°C) →', C.ink, 15), T(X0 + 4, 16, '↑ bikes rented', C.ink, 15, 'start'));
    const q = pts[sel];
    k.push(s('line', { x1: px(q[0]), x2: px(q[0]), y1: Y0, y2: py(q[1]), stroke: C.amber, 'stroke-dasharray': '5 5' }),
      s('line', { x1: X0, x2: px(q[0]), y1: py(q[1]), y2: py(q[1]), stroke: C.amber, 'stroke-dasharray': '5 5' }));
    pts.forEach((p, i) => k.push(s('circle', { cx: px(p[0]), cy: py(p[1]), r: i === sel ? 11 : 9, fill: i === sel ? C.amber : C.cyan, stroke: C.bg, 'stroke-width': 2, cursor: 'grab' })));
    svg.replaceChildren(...k);
    fbox(box, [`hour ${sel + 1}:`, `across: ${q[0]} °C`, `up:     ${q[1]} bikes`, [`dot at (${q[0]}, ${q[1]})`, C.amber]]);
    note.textContent = rising(pts) ? 'Warmer hours have more rentals: the dots rise from bottom left to top right.'
      : 'Read any dot two ways: down to its temperature, across to its rentals.';
    tLab.textContent = `Selected: hour ${sel + 1} (${q[0]} °C, ${q[1]} bikes)`;
    chal.update({ pts, fresh });
  }
  draw();
}
