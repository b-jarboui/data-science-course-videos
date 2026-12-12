// 9.2.1 Try it: functions and slope.
// The rent line has middle rent 10 (held fixed) and a step price you choose. Its loss is the total of squared misses.
// The loss over the step price is a U. The average change between two step prices = change in loss ÷ change in step price.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const F = NARROW ? 1.2 : 1, MID = 10, X = [-1, 0, 1], DOT = [C.cyan, C.ink, C.pink];
  const G = NARROW ? { VW: 440, VH: 580, R: [52, 20, 420, 230], L: [52, 310, 420, 520] }
                   : { VW: 700, VH: 370, R: [50, 20, 320, 320], L: [400, 20, 690, 320] };
  let rent = [9, 11, 13], a = 0, b = 1, newData = 0;

  const svg = s('svg', { viewBox: `0 0 ${G.VW} ${G.VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const mk = (v, on) => { const lab = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '3ch' } });
    const el = h('input', { type: 'range', min: -1, max: 6, step: 0.5, value: v, style: { flex: '1 1 10rem' }, oninput: e => { on(+e.target.value); draw(); } }); return [el, lab]; };
  const [sa, la] = mk(a, v => { a = v; }), [sb, lb] = mk(b, v => { b = v; });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: how fast does the loss change?'),
    h('p', { class: 'sub' }, 'The rent line guesses rent (hundreds of $) from size steps. Drag the step price: the loss dot slides along the U. The second step price sets the other end of the path.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Step price'), sa, la),
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Second step price'), sb, lb),
        h('div', { class: 'sim-row' }, btn('New data', () => { const d = rnd(1, 3), e = rnd(-1, 1), m = rnd(10, 12); rent = [m - d + e, m - 2 * e, m + d + e]; newData++; draw(); }, 'go'),
          btn('Back to the lesson', () => { rent = [9, 11, 13]; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const guess = sp => X.map(x => MID + sp * x);
  const miss = sp => guess(sp).map((g, i) => g - rent[i]);
  const loss = sp => miss(sp).reduce((t, d) => t + d * d, 0);
  const avg = () => a === b ? null : (loss(b) - loss(a)) / (b - a);
  const best = () => (rent[2] - rent[0]) / 2;
  const chal = challenges(ch, [
    { text: 'Drag the step price to where the loss is smallest.',
      check: x => x.a === best(), why: 'The bottom of the U. In the lesson the lowest loss is 3, not 0, because a middle rent of 10 is still one too low.' },
    { text: 'Find two different step prices whose average change is exactly zero.',
      check: x => x.avg === 0, why: 'They sit at the same height on either side of the bottom. Zero on average, yet the loss dipped in between.' },
    { text: 'Make the average change exactly −6.',
      check: x => x.avg !== null && Math.abs(x.avg + 6) < 1e-9, why: 'The loss drops 6 for each one added to the step price: steep downhill, far from the bottom.' },
    { text: 'Now make it a positive average change: uphill.',
      check: x => x.avg !== null && x.avg > 0, why: 'A plus sign means the loss goes up: you have passed the bottom of the U.' },
  ]);

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' };
    const [r0, r1, r2, r3] = G.R, rx = v => r0 + (v + 1.5) / 3 * (r2 - r0), ry = v => r3 - (v - 4) / 14 * (r3 - r1);
    k.push(s('defs', {}, s('clipPath', { id: 'c921' }, s('rect', { x: r0, y: r1, width: r2 - r0, height: r3 - r1 })),
      s('clipPath', { id: 'l921' }, s('rect', { x: G.L[0], y: G.L[1], width: G.L[2] - G.L[0], height: G.L[3] - G.L[1] }))));
    k.push(s('rect', { x: r0, y: r1, width: r2 - r0, height: r3 - r1, fill: C.bg, stroke: C.line }));
    [5, 10, 15].forEach(v => k.push(s('line', { x1: r0, x2: r2, y1: ry(v), y2: ry(v), stroke: C.line }),
      s('text', { x: r0 - 6, y: ry(v) + 5, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'end', ...mono }, v)));
    const gr = s('g', { 'clip-path': 'url(#c921)' }), gs = guess(a);
    X.forEach((x, i) => gr.append(s('line', { x1: rx(x), x2: rx(x), y1: ry(rent[i]), y2: ry(gs[i]), stroke: DOT[i], 'stroke-width': 2, 'stroke-dasharray': '4 4' })));
    gr.append(s('line', { x1: rx(-1.5), y1: ry(MID - 1.5 * a), x2: rx(1.5), y2: ry(MID + 1.5 * a), stroke: C.amber, 'stroke-width': 3.5 }));
    X.forEach((x, i) => gr.append(s('circle', { cx: rx(x), cy: ry(rent[i]), r: 7, fill: DOT[i] })));
    k.push(gr);
    ['−1', '0', '+1'].forEach((t, i) => k.push(s('text', { x: rx(X[i]), y: r3 + 18 * F, fill: DOT[i], 'font-size': 13 * F, 'text-anchor': 'middle', ...mono }, t)));
    k.push(s('text', { x: r0 + 6, y: r1 + 18 * F, fill: C.ink, 'font-size': 13 * F }, 'rent line'));
    // loss U
    const [l0, l1, l2, l3] = G.L, top = Math.max(loss(-1), loss(6), 12), lx = v => l0 + (v + 1) / 7 * (l2 - l0), ly = v => l3 - v / top * (l3 - l1);
    k.push(s('rect', { x: l0, y: l1, width: l2 - l0, height: l3 - l1, fill: C.bg, stroke: C.line }));
    for (let v = 0; v <= 6; v += 2) k.push(s('text', { x: lx(v), y: l3 + 18 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', ...mono }, v));
    const gl = s('g', { 'clip-path': 'url(#l921)' }), pts = [];
    for (let v = -1; v <= 6.001; v += 0.1) pts.push(`${lx(v)},${ly(loss(v))}`);
    gl.append(s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5, 'stroke-opacity': .7 }));
    gl.append(s('line', { x1: lx(a), y1: ly(loss(a)), x2: lx(b), y2: ly(loss(b)), stroke: C.amber, 'stroke-width': 3 }));
    gl.append(s('circle', { cx: lx(b), cy: ly(loss(b)), r: 7, fill: C.violet }), s('circle', { cx: lx(a), cy: ly(loss(a)), r: 8, fill: C.amber }));
    k.push(gl);
    k.push(s('text', { x: l0 + 6, y: l1 + 18 * F, fill: C.ink, 'font-size': 13 * F }, 'loss'),
      s('text', { x: l2, y: l3 + 38 * F, fill: C.ink, 'font-size': 13 * F, 'text-anchor': 'end' }, 'step price →'));
    svg.replaceChildren(...k);
    const d = miss(a), av = avg();
    fbox(box, [`guesses ${guess(a).map(fmt).join(', ')}`, `misses  ${d.map(fmt).join(', ')}`,
      [`loss(${fmt(a)}) = ${d.map(v => fmt(v * v)).join(' + ')} = ${fmt(loss(a))}`, C.amber],
      [`loss(${fmt(b)}) = ${fmt(loss(b))}`, C.violet],
      av === null ? ['pick two different step prices', C.muted] : [`average change = (${fmt(loss(b))} − ${fmt(loss(a))}) ÷ (${fmt(b)} − ${fmt(a)}) = ${fmt(av)}`, C.green]]);
    la.textContent = fmt(a); lb.textContent = fmt(b);
    note.textContent = av === null ? 'The two step prices are the same: there is no path to measure.'
      : av < 0 ? 'Minus: the loss goes down along this path.' : av > 0 ? 'Plus: the loss goes up along this path.' : 'Zero on average, but look: the U dips in between.';
    chal.update({ a, avg: av, newData });
  }
  draw();
}
