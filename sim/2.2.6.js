// 2.2.6 Try it: covariance. Mark the two means, multiply each pair of signed gaps, add, divide by n − 1.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const START = [[10, 20], [14, 30], [18, 35], [22, 45], [26, 50], [30, 60]];
  let pts = START.map(p => p.slice()), sel = 5, drag = -1, wheels = false;

  const svg = s('svg', { viewBox: '0 0 480 370' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const wBtn = btn('Count wheels, not bikes', () => { wheels = !wheels; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: covariance'),
    h('p', { class: 'sub' }, 'Drag a dot. The dashed lines are the two means. Each box shows one hour’s two gaps multiplied: cyan boxes give a plus result, pink boxes a minus result.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('New data', () => { pts = pts.map(() => [rnd(4, 36), rnd(5, 75)]); draw(); }, 'go'),
          wBtn, btn('Start again', () => { pts = START.map(p => p.slice()); wheels = false; sel = 5; drag = -1; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Drag dots until the covariance is negative.',
      check: st => st.cov < 0, why: 'The minus results now outweigh the plus results, so their total is below zero.' },
    { text: 'Make the covariance close to zero: between −10 and +10.',
      check: st => Math.abs(st.cov) <= 10, why: 'Plus and minus results cancel out, so the total is almost zero.' },
    { text: 'Start again, then press “Count wheels”. What happens to the covariance?',
      check: st => st.wheels && st.same, why: 'It doubles from 108 to 216, yet the dots show exactly the same pattern. Size depends on the units.' },
  ]);
  ch.addEventListener('click', () => draw());

  const X0 = 64, X1 = 462, Y0 = 310, Y1 = 26, TMAX = 40;
  const RMAX = () => wheels ? 160 : 80;
  const px = t => X0 + t / TMAX * (X1 - X0), py = r => Y0 - r / RMAX() * (Y0 - Y1);
  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const pt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r2 = x => Math.round(x * 100) / 100;

  svg.addEventListener('pointerdown', e => {
    const p = pt(e); let best = -1, bd = 900;
    pts.forEach((q, i) => { const d = (px(q[0]) - p.x) ** 2 + (py(q[1] * (wheels ? 2 : 1)) - p.y) ** 2; if (d < bd) { bd = d; best = i; } });
    if (best >= 0) { sel = best; drag = best; svg.setPointerCapture(e.pointerId); draw(); }
  });
  svg.addEventListener('pointermove', e => {
    if (drag < 0) return; const p = pt(e);
    pts[drag] = [clamp(Math.round((p.x - X0) / (X1 - X0) * TMAX), 0, TMAX), clamp(Math.round((Y0 - p.y) / (Y0 - Y1) * RMAX() / (wheels ? 2 : 1)), 0, 80)];
    draw();
  });
  svg.addEventListener('pointerup', () => { drag = -1; });
  svg.addEventListener('lostpointercapture', () => { drag = -1; });

  function draw() {
    const f = wheels ? 2 : 1, n = pts.length;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1] * f);
    const mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
    const prods = xs.map((x, i) => (x - mx) * (ys[i] - my)), sum = prods.reduce((a, b) => a + b), cov = sum / (n - 1);
    const k = [], step = wheels ? 40 : 20;
    for (let t = 0; t <= TMAX; t += 10) k.push(s('line', { x1: px(t), x2: px(t), y1: Y1, y2: Y0, stroke: C.line }), T(px(t), Y0 + 22, t, C.muted, 15));
    for (let r = 0; r <= RMAX(); r += step) k.push(s('line', { x1: X0, x2: X1, y1: py(r), y2: py(r), stroke: C.line }), T(X0 - 8, py(r) + 5, r, C.muted, 15, 'end'));
    k.push(T((X0 + X1) / 2, 362, 'temperature (°C) →', C.ink, 15), T(X0 + 4, 18, wheels ? '↑ wheels rented' : '↑ bikes rented', C.ink, 15, 'start'));
    pts.forEach((p, i) => {
      const x = px(xs[i]), y = py(ys[i]), cx = px(mx), cy = py(my);
      k.push(s('rect', { x: Math.min(x, cx), y: Math.min(y, cy), width: Math.abs(x - cx), height: Math.abs(y - cy),
        fill: prods[i] >= 0 ? C.cyan : C.pink, 'fill-opacity': i === sel ? 0.28 : 0.1, stroke: prods[i] >= 0 ? C.cyan : C.pink, 'stroke-opacity': 0.5 }));
    });
    k.push(s('line', { x1: px(mx), x2: px(mx), y1: Y1, y2: Y0, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '7 6' }),
      s('line', { x1: X0, x2: X1, y1: py(my), y2: py(my), stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '7 6' }));
    pts.forEach((p, i) => k.push(s('circle', { cx: px(xs[i]), cy: py(ys[i]), r: i === sel ? 11 : 9, fill: i === sel ? C.amber : C.cyan, stroke: C.bg, 'stroke-width': 2 })));
    svg.replaceChildren(...k);
    const dx = r2(xs[sel] - mx), dy = r2(ys[sel] - my), sg = v => (v > 0 ? '+' : '') + fmt(v);
    fbox(box, [`means: ${fmt(r2(mx))} °C, ${fmt(r2(my))} ${wheels ? 'wheels' : 'bikes'}`,
      `selected: (${sg(dx)}) × (${sg(dy)}) = ${sg(r2(prods[sel]))}`,
      `all six: ${prods.map(v => sg(r2(v))).join(' ')}`.length < 46 ? `all six: ${prods.map(v => sg(r2(v))).join(' ')}` : 'all six products added:',
      `sum = ${fmt(r2(sum))}`, [`covariance = ${fmt(r2(sum))} ÷ (6 − 1) = ${fmt(r2(cov))} ${wheels ? '°C × wheels' : '°C × bikes'}`, C.amber]]);
    note.textContent = r2(cov) > 0 ? 'Plus covariance: the two numbers tend to rise together.'
      : r2(cov) < 0 ? 'Minus covariance: one tends to fall as the other rises.' : 'Zero: the plus and minus results add up to zero.';
    wBtn.textContent = wheels ? 'Count bikes again' : 'Count wheels, not bikes';
    const same = pts.every((p, i) => p[0] === START[i][0] && p[1] === START[i][1]);
    chal.update({ cov: r2(cov), wheels, same });
  }
  draw();
}
