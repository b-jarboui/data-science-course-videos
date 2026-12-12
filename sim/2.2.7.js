// 2.2.7 Try it: Pearson correlation = covariance ÷ (sd of temperature × sd of rentals).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const START = [[10, 20], [14, 30], [18, 35], [22, 45], [26, 50], [30, 60]];
  let pts = START.map(p => p.slice()), sel = 5, drag = -1, wheels = false;

  const svg = s('svg', { viewBox: '0 0 480 420' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const wBtn = btn('Count wheels, not bikes', () => { wheels = !wheels; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: Pearson correlation'),
    h('p', { class: 'sub' }, 'Drag the dots. The gauge under the chart shows how close they are to one straight line: +1 rising, −1 falling, 0 no straight-line pattern.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('New data', () => { pts = pts.map(() => [rnd(4, 36), rnd(5, 75)]); draw(); }, 'go'),
          wBtn, btn('Start again', () => { pts = START.map(p => p.slice()); wheels = false; sel = 5; drag = -1; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Drag dots to make the correlation below −0.9.',
      check: st => st.r < -0.9, why: 'The dots now lie close to one falling straight line.' },
    { text: 'Make the correlation close to zero: between −0.1 and +0.1.',
      check: st => Math.abs(st.r) <= 0.1, why: 'Little straight-line association: no single line fits the dots.' },
    { text: 'Press “Count wheels”. Does the correlation change?',
      check: st => st.wheels, why: 'No. The covariance and the rental step both double, so the division gives the same answer.' },
    { text: 'Make a hill: middle hours busy, the coolest and warmest quiet, with correlation between −0.3 and +0.3.',
      check: st => st.hill && Math.abs(st.r) <= 0.3, why: 'A clear curved pattern with a small number: always look at the dots too.' },
  ]);
  ch.addEventListener('click', () => draw());

  const X0 = 64, X1 = 462, Y0 = 300, Y1 = 26, TMAX = 40;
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
    const cov = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / (n - 1);
    const sx = Math.sqrt(xs.reduce((a, x) => a + (x - mx) ** 2, 0) / (n - 1));
    const sy = Math.sqrt(ys.reduce((a, y) => a + (y - my) ** 2, 0) / (n - 1));
    const ok = sx > 0 && sy > 0, r = ok ? clamp(cov / (sx * sy), -1, 1) : NaN;   // undefined if one step is zero
    const k = [], step = wheels ? 40 : 20;
    for (let t = 0; t <= TMAX; t += 10) k.push(s('line', { x1: px(t), x2: px(t), y1: Y1, y2: Y0, stroke: C.line }), T(px(t), Y0 + 22, t, C.muted, 15));
    for (let v = 0; v <= RMAX(); v += step) k.push(s('line', { x1: X0, x2: X1, y1: py(v), y2: py(v), stroke: C.line }), T(X0 - 8, py(v) + 5, v, C.muted, 15, 'end'));
    k.push(T((X0 + X1) / 2, 346, 'temperature (°C) →', C.ink, 15), T(X0 + 4, 18, wheels ? '↑ wheels rented' : '↑ bikes rented', C.ink, 15, 'start'));
    // one-step bands around the means (standard deviation)
    k.push(s('rect', { x: px(mx - sx), y: Y1, width: px(mx + sx) - px(mx - sx), height: Y0 - Y1, fill: C.violet, 'fill-opacity': 0.07 }),
      s('rect', { x: X0, y: py(my + sy), width: X1 - X0, height: py(my - sy) - py(my + sy), fill: C.violet, 'fill-opacity': 0.07 }),
      s('line', { x1: px(mx), x2: px(mx), y1: Y1, y2: Y0, stroke: C.amber, 'stroke-dasharray': '7 6' }),
      s('line', { x1: X0, x2: X1, y1: py(my), y2: py(my), stroke: C.amber, 'stroke-dasharray': '7 6' }));
    pts.forEach((p, i) => k.push(s('circle', { cx: px(xs[i]), cy: py(ys[i]), r: i === sel ? 11 : 9, fill: i === sel ? C.amber : C.cyan, stroke: C.bg, 'stroke-width': 2 })));
    // gauge
    const G0 = 60, G1 = 420, GY = 384, gx = v => G0 + (v + 1) / 2 * (G1 - G0);
    k.push(s('line', { x1: G0, x2: G1, y1: GY, y2: GY, stroke: C.muted, 'stroke-width': 4, 'stroke-linecap': 'round' }));
    [-1, 0, 1].forEach(v => k.push(s('line', { x1: gx(v), x2: gx(v), y1: GY - 8, y2: GY + 8, stroke: C.muted }), T(gx(v), GY + 28, v > 0 ? '+1' : String(v), C.muted, 15)));
    if (ok) k.push(s('circle', { cx: gx(r), cy: GY, r: 10, fill: C.amber }), T(gx(r), GY - 16, r.toFixed(3), C.amber, 16, r > 0.6 ? 'end' : r < -0.6 ? 'start' : 'middle', true));
    svg.replaceChildren(...k);
    const u = wheels ? 'wheels' : 'bikes';
    fbox(box, [`means: ${fmt(r2(mx))} °C, ${fmt(r2(my))} ${u}`, `covariance = ${fmt(r2(cov))}`,
      `temperature step (standard deviation) = ${sx.toFixed(2)} °C`, `rental step (standard deviation) = ${sy.toFixed(2)} ${u}`,
      `product of steps ≈ ${(sx * sy).toFixed(2)}`,
      ok ? [`correlation = ${fmt(r2(cov))} ÷ ${(sx * sy).toFixed(2)} ≈ ${r.toFixed(3)}`, C.amber] : ['correlation: cannot divide by a zero step', C.pink]]);
    note.textContent = !ok ? 'One step is zero (all dots share the same temperature or rentals), so the correlation cannot be calculated.' :
      'The violet bands are one step (one standard deviation) from each mean. ' + (Math.abs(r) > 0.9 ? 'The dots lie close to a straight line.' : Math.abs(r) < 0.3 ? 'Little straight-line pattern. Check the dots for a curve.' : 'A loose straight-line pattern.');
    wBtn.textContent = wheels ? 'Count bikes again' : 'Count wheels, not bikes';
    const a = pts.slice().sort((p, q) => p[0] - q[0]);
    const hill = a[0][0] < a[2][0] && a[3][0] < a[5][0] && Math.min(a[2][1], a[3][1]) >= Math.max(a[0][1], a[5][1]) + 20;
    chal.update({ r: ok ? Math.round(r * 1000) / 1000 : NaN, wheels, hill });
  }
  draw();
}
