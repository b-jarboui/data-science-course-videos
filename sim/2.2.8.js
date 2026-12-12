// 2.2.8 Try it: Spearman rank correlation = Pearson correlation of the ranks.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const TEMPS = [0, 5, 10, 15, 20, 25, 30], START = [2, 10, 30, 45, 52, 55, 56];
  let y = START.slice(), sel = 6, drag = -1;

  const svg = s('svg', { viewBox: '0 0 480 560' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lab = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: rank correlation'),
    h('p', { class: 'sub' }, 'Top: the real hours. Drag a dot up or down (or tap it and use the buttons). Bottom: the same hours drawn by their ranks, place 1 to 7 on each list.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('▼ fewer', () => nudge(-1)), btn('▲ more', () => nudge(1)), lab),
        h('div', { class: 'sim-row' },
          btn('New data', () => { y = y.map(() => rnd(0, 70)); draw(); }, 'go'),
          btn('Steady curve', () => { y = [5, 30, 45, 54, 60, 64, 67]; draw(); }),
          btn('Start again', () => { y = START.slice(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  // average ranks for ties
  const ranks = a => { const o = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]), r = Array(a.length);
    for (let i = 0; i < o.length;) { let j = i; while (j + 1 < o.length && o[j + 1][0] === o[i][0]) j++;
      for (let k = i; k <= j; k++) r[o[k][1]] = (i + j) / 2 + 1; i = j + 1; } return r; };
  const pear = (a, b) => { const n = a.length, ma = a.reduce((p, q) => p + q) / n, mb = b.reduce((p, q) => p + q) / n;
    let c = 0, va = 0, vb = 0; a.forEach((v, i) => { c += (v - ma) * (b[i] - mb); va += (v - ma) ** 2; vb += (b[i] - mb) ** 2; });
    return va && vb ? c / Math.sqrt(va * vb) : NaN; };   // undefined when one list has no spread
  const f3 = v => Number.isFinite(v) ? v.toFixed(3) : 'undefined';

  const chal = challenges(ch, [
    { text: 'Swap the order of two hours, so a warmer hour has fewer rentals. What happens to Spearman?',
      check: st => st.inverted && st.sp < 1, why: 'The order no longer matches on both lists, so Spearman drops below +1.' },
    { text: 'Keep Spearman at exactly +1 but push Pearson below 0.85.',
      check: st => st.sp === 1 && st.pe < 0.85, why: 'Any steady rise keeps the order, even with very uneven jumps. Pearson wants a straight line.' },
    { text: 'Make Spearman exactly −1.',
      check: st => st.sp === -1, why: 'Every warmer hour has fewer rentals: the ranks fall in a perfect line.' },
  ]);
  ch.addEventListener('click', () => draw());

  const X0 = 64, X1 = 462, A0 = 230, A1 = 30, B0 = 500, B1 = 300, YMAX = 70;
  const px = t => X0 + t / 30 * (X1 - X0), py = v => A0 - v / YMAX * (A0 - A1);
  const rx = r => X0 + (r - 1) / 6 * (X1 - X0), ry = r => B0 - (r - 1) / 6 * (B0 - B1);
  const T = (x, yy, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y: yy, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const pt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  function nudge(d) { y[sel] = Math.max(0, Math.min(YMAX, y[sel] + d)); draw(); }
  svg.addEventListener('pointerdown', e => {
    const p = pt(e); if (p.y > A0 + 10) return;
    let best = 0; TEMPS.forEach((t, i) => { if (Math.abs(px(t) - p.x) < Math.abs(px(TEMPS[best]) - p.x)) best = i; });
    sel = best; drag = best; svg.setPointerCapture(e.pointerId); draw();
  });
  const move = e => { if (drag < 0) return; const p = pt(e); y[drag] = Math.max(0, Math.min(YMAX, Math.round((A0 - p.y) / (A0 - A1) * YMAX))); draw(); };
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerup', () => { drag = -1; });
  svg.addEventListener('lostpointercapture', () => { drag = -1; });

  function draw() {
    const rt = ranks(TEMPS), ryv = ranks(y), sp = pear(rt, ryv), pe = pear(TEMPS, y), k = [];
    k.push(T(X0, 18, 'real values: rentals ↑, temperature °C →', C.ink, 15, 'start'));
    TEMPS.forEach(t => k.push(s('line', { x1: px(t), x2: px(t), y1: A1, y2: A0, stroke: C.line }), T(px(t), A0 + 20, t, C.muted, 15)));
    [0, 35, 70].forEach(v => k.push(s('line', { x1: X0, x2: X1, y1: py(v), y2: py(v), stroke: C.line }), T(X0 - 8, py(v) + 5, v, C.muted, 15, 'end')));
    k.push(s('polyline', { points: TEMPS.map((t, i) => `${px(t)},${py(y[i])}`).join(' '), fill: 'none', stroke: C.cyan, 'stroke-opacity': 0.35 }));
    TEMPS.forEach((t, i) => k.push(s('circle', { cx: px(t), cy: py(y[i]), r: i === sel ? 11 : 9, fill: i === sel ? C.amber : C.cyan, stroke: C.bg, 'stroke-width': 2 })));
    k.push(T(X0, 288, 'ranks: rentals rank ↑, temperature rank →', C.ink, 15, 'start'));
    for (let r = 1; r <= 7; r++) k.push(s('line', { x1: rx(r), x2: rx(r), y1: B1, y2: B0, stroke: C.line }), T(rx(r), B0 + 20, r, C.muted, 15),
      s('line', { x1: X0, x2: X1, y1: ry(r), y2: ry(r), stroke: C.line }), T(X0 - 8, ry(r) + 5, r, C.muted, 15, 'end'));
    TEMPS.forEach((t, i) => k.push(s('circle', { cx: rx(rt[i]), cy: ry(ryv[i]), r: i === sel ? 11 : 9, fill: i === sel ? C.amber : C.violet, stroke: C.bg, 'stroke-width': 2 })));
    k.push(T(240, 548, `Pearson ${f3(pe)}   Spearman ${f3(sp)}`, C.amber, 16, 'middle', true));
    svg.replaceChildren(...k);
    const fr = v => Number.isInteger(v) ? String(v) : v.toFixed(1);
    fbox(box, [`temperature ranks: ${rt.map(fr).join(' ')}`, `rentals ranks:     ${ryv.map(fr).join(' ')}`,
      `Pearson on real values = ${f3(pe)}`, [`Spearman = Pearson on ranks = ${f3(sp)}`, C.amber]]);
    const ties = ryv.some(v => !Number.isInteger(v));
    note.textContent = !Number.isFinite(sp) ? 'All rental counts are equal, so the correlation cannot be calculated.'
      : sp > 0.999 ? 'Same order on both lists: the rank dots lie on one rising straight line.'
      : ties ? 'Tied values share the average of their places (for example, two hours tied for places 2 and 3 both get rank 2.5).'
      : 'The order changed, so the rank dots no longer lie on one rising straight line.';
    lab.textContent = `Selected: ${TEMPS[sel]} °C, ${y[sel]} rentals (rank ${fr(ryv[sel])})`;
    chal.update({ sp: Math.round(sp * 1000) / 1000, pe, inverted: y.some((v, i) => i > 0 && v < y[i - 1]) });
  }
  draw();
}
