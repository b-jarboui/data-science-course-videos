// 9.2.2 Try it: derivatives.
// The loss U over the step price (middle rent held at 10). A secant joins your point to a second point one gap away.
// Shrink the gap: the average change settles on one number, the derivative, and the secant becomes the tangent.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const F = NARROW ? 1.2 : 1, VW = NARROW ? 440 : 700, VH = NARROW ? 420 : 380, MID = 10, X = [-1, 0, 1];
  const P0 = NARROW ? 50 : 60, P1 = VW - 16, Q0 = 20, Q1 = VH - 50, S0 = -1, S1 = 5;
  const GAPS = [2, 1, 0.5, 0.1, 0.01];
  let rent = [9, 11, 13], s0 = 0, gi = 1, trap = false, trapSeen = false, newData = 0, hist = [], movedAfterNew = false;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const pl = h('span', { class: 'sim-note', style: { margin: 0 } });
  const ps = h('input', { type: 'range', min: S0, max: 4, step: 0.5, value: 0, style: { flex: '1 1 10rem' }, oninput: e => { s0 = +e.target.value; hist = []; if (newData) movedAfterNew = true; draw(); } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: shrink the gap'),
    h('p', { class: 'sub' }, 'The amber dot is where you stand. The violet dot is one gap to the right. Shrink the gap and watch the average change settle.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Stand at step price'), ps, pl),
        h('div', { class: 'sim-row' }, btn('Shrink the gap', () => { gi = Math.min(GAPS.length - 1, gi + 1); draw(); }, 'go'), btn('Widen the gap', () => { gi = Math.max(0, gi - 1); draw(); }),
          btn('Trust it for a long move', () => { trap = !trap; if (trap) trapSeen = true; draw(); })),
        h('div', { class: 'sim-row' }, btn('New data', () => { const d = rnd(1, 3), e = rnd(-1, 1), m = rnd(10, 12); rent = [m - d + e, m - 2 * e, m + d + e]; newData++; movedAfterNew = false; hist = []; draw(); }),
          btn('Back to the lesson', () => { rent = [9, 11, 13]; hist = []; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const loss = sp => X.reduce((t, x, i) => { const d = MID + sp * x - rent[i]; return t + d * d; }, 0);
  const deriv = sp => 4 * sp - 2 * (rent[2] - rent[0]);   // 2 × Σ x·miss, with Σ x² = 2
  const r4 = v => Math.round(v * 10000) / 10000;
  const chal = challenges(ch, [
    { text: 'Stand at step price 0 and shrink the gap to one hundredth. What number is it settling on?',
      check: x => x.lesson && x.s0 === 0 && x.gap === 0.01, why: '−6, −7, −7.8, −7.98 … settling on −8: the derivative at step price 0.' },
    { text: 'Find the step price where the derivative is zero.',
      check: x => x.lesson && x.d === 0, why: 'Step price 2, the bottom of the U: the tangent lies flat.' },
    { text: 'At step price 0, press “Trust it for a long move”. Is the prediction right?',
      check: x => x.lesson && x.trapSeen && x.s0 === 0, why: 'It predicts 11 − 8 = 3, but the real loss at 1 is 5: the curve bends. A derivative is a local reading.' },
    { text: 'Tap New data and find the flat spot again.',
      check: x => x.newData > 0 && x.moved && x.d === 0, why: 'Wherever the derivative is zero, the U is flat: that is its bottom.' },
  ]);

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' }, gap = GAPS[gi], s1 = s0 + gap;
    const top = Math.max(loss(S0), loss(S1), 12), px = v => P0 + (v - S0) / (S1 - S0) * (P1 - P0), py = v => Q1 - v / top * (Q1 - Q0);
    k.push(s('defs', {}, s('clipPath', { id: 'c922' }, s('rect', { x: P0, y: Q0, width: P1 - P0, height: Q1 - Q0 }))));
    k.push(s('rect', { x: P0, y: Q0, width: P1 - P0, height: Q1 - Q0, fill: C.bg, stroke: C.line }));
    for (let v = 0; v <= 5; v++) k.push(s('text', { x: px(v), y: Q1 + 20 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', ...mono }, v));
    const step = top > 30 ? 10 : 5;
    for (let v = 0; v <= top; v += step) k.push(s('text', { x: P0 - 6, y: py(v) + 5, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'end', ...mono }, v),
      s('line', { x1: P0, x2: P1, y1: py(v), y2: py(v), stroke: C.line, 'stroke-opacity': .5 }));
    const g = s('g', { 'clip-path': 'url(#c922)' }), pts = [];
    for (let v = S0; v <= S1 + 1e-9; v += 0.05) pts.push(`${px(v)},${py(loss(v))}`);
    g.append(s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }));
    const m = (loss(s1) - loss(s0)) / gap, L0 = loss(s0), ext = 6;
    g.append(s('line', { x1: px(s0 - ext), y1: py(L0 - m * ext), x2: px(s0 + ext), y2: py(L0 + m * ext), stroke: C.amber, 'stroke-width': 2.5 }));
    if (trap) { const pr = L0 + deriv(s0);
      g.append(s('line', { x1: px(s0 + 1), x2: px(s0 + 1), y1: py(pr), y2: py(loss(s0 + 1)), stroke: C.pink, 'stroke-width': 3 }),
        s('circle', { cx: px(s0 + 1), cy: py(pr), r: 7, fill: 'none', stroke: C.pink, 'stroke-width': 3 }),
        s('line', { x1: px(s0), y1: py(L0), x2: px(s0 + 1), y2: py(pr), stroke: C.pink, 'stroke-width': 2, 'stroke-dasharray': '5 4' })); }
    g.append(s('circle', { cx: px(s1), cy: py(loss(s1)), r: 6, fill: C.violet }), s('circle', { cx: px(s0), cy: py(L0), r: 8, fill: C.amber }));
    k.push(g);
    k.push(s('text', { x: P1, y: Q1 + 40 * F, fill: C.ink, 'font-size': 13 * F, 'text-anchor': 'end' }, 'step price →'),
      s('text', { x: P0 + 8, y: Q0 + 20 * F, fill: C.ink, 'font-size': 14 * F, 'font-weight': 700 }, gap <= 0.01 ? 'almost a tangent line' : 'secant line'));
    svg.replaceChildren(...k);
    const key = `${fmt(gap)}: ${fmt(r4(m))}`;
    if (!hist.includes(key)) hist.push(key);
    hist = hist.slice(-5);
    fbox(box, [`loss(${fmt(s0)}) = ${fmt(r4(L0))}   loss(${fmt(r4(s1))}) = ${fmt(r4(loss(s1)))}`,
      [`average change = ${fmt(r4(loss(s1) - L0))} ÷ ${fmt(gap)} = ${fmt(r4(m))}`, C.amber],
      ['gap: average change', C.muted], ...hist.map(t => [t, C.muted]),
      gap <= 0.01 ? [`derivative at ${fmt(s0)} = 4 × (${fmt(s0)} − ${fmt((rent[2] - rent[0]) / 2)}) = ${fmt(deriv(s0))}`, C.green]
        : ['derivative = ?  (shrink the gap to see what it settles on)', C.muted],
      ...(trap ? [[`long move: predicted ${fmt(L0 + deriv(s0))}, real ${fmt(loss(s0 + 1))}`, C.pink]] : [])]);
    pl.textContent = fmt(s0);
    note.textContent = deriv(s0) === 0 ? 'Derivative 0: a flat spot, the bottom of the U.'
      : deriv(s0) < 0 ? 'Negative derivative: moving right goes downhill here.' : 'Positive derivative: moving right goes uphill here.';
    const lesson = rent[0] === 9 && rent[1] === 11 && rent[2] === 13;
    chal.update({ lesson, s0, gap, d: deriv(s0), trapSeen, newData, moved: movedAfterNew });
  }
  draw();
}
