// 9.2.9 Try it: integrals.
// Only the slope rule is known: 4 × (step price − 2). Cut the walk into pieces; each piece adds about slope × width.
// Thinner pieces fill the area under the slope line; the total settles on the change in loss (end − start).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const F = NARROW ? 1.2 : 1, VW = NARROW ? 440 : 700, VH = NARROW ? 420 : 380;
  const P0 = NARROW ? 50 : 60, P1 = VW - 16, Q0 = 20, Q1 = VH - 50, X0 = -0.5, X1 = 5, YL = -14, YH = 14;
  const WIDTHS = [1, 0.5, 0.25, 0.1, 0.01];
  let d = 2, base = 3, a = 0, b = 2, wi = 0, newData = 0;   // loss = 2(s − d)² + base, slope = 4(s − d)

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const mk = (v, on) => { const lab = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '3ch' } });
    const el = h('input', { type: 'range', min: 0, max: 4.5, step: 0.5, value: v, style: { flex: '1 1 10rem' }, oninput: e => { on(+e.target.value); draw(); } }); return [el, lab]; };
  const [sa, la] = mk(a, v => { a = v; if (b < a) { b = a; sb.value = b; } }), [sb, lb] = mk(b, v => { b = Math.max(v, a); });
  const wl = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: add up slope × width'),
    h('p', { class: 'sub' }, 'Each bar is one piece: height = the slope at the start of the piece, width = the piece. Bars below zero count as negative.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Start'), sa, la),
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'End'), sb, lb),
        h('div', { class: 'sim-row' }, btn('Thinner pieces', () => { wi = Math.min(WIDTHS.length - 1, wi + 1); draw(); }, 'go'), btn('Wider pieces', () => { wi = Math.max(0, wi - 1); draw(); }), wl),
        h('div', { class: 'sim-row' }, btn('New data', () => { d = rnd(1, 3); base = rnd(1, 6); newData++; draw(); }),
          btn('Back to the lesson', () => { d = 2; base = 3; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const slope = x => 4 * (x - d), loss = x => 2 * (x - d) ** 2 + base;
  function pieces() { const w = WIDTHS[wi], out = []; for (let i = 0; ; i++) { const x = a + i * w; if (x >= b - 1e-9) break; out.push([x, Math.min(w, b - x)]); } return out; }
  const r4 = v => Math.round(v * 10000) / 10000;
  const lesson = () => d === 2 && base === 3;
  const chal = challenges(ch, [
    { text: 'From 0 to 2, with pieces one half wide: what total do you get?',
      check: x => x.lesson && a === 0 && b === 2 && WIDTHS[wi] === 0.5, why: '−4 − 3 − 2 − 1 = −10. Each bar hangs a bit too deep, so this overcounts.' },
    { text: 'Make the pieces as thin as they go. What number do the totals settle on?',
      check: x => x.lesson && a === 0 && b === 2 && WIDTHS[wi] === 0.01, why: '−10, −8.4, −8.04 … settling on −8, the area of the triangle: and 3 − 11 = −8.' },
    { text: 'Move the end point until the total change is exactly zero.',
      check: x => b > a && Math.abs(loss(b) - loss(a)) < 1e-9, why: 'Negative area and positive area cancel: the loss came back to where it began, though it moved in between.' },
    { text: 'Tap New data. With the thinnest pieces, does the total match end − start?',
      check: x => x.newData > 0 && WIDTHS[wi] === 0.01 && b > a, why: 'Yes: the integral of the slope equals the loss at the end minus the loss at the start.' },
  ]);

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' }, px = v => P0 + (v - X0) / (X1 - X0) * (P1 - P0), py = v => Q1 - (v - YL) / (YH - YL) * (Q1 - Q0);
    k.push(s('defs', {}, s('clipPath', { id: 'c929' }, s('rect', { x: P0, y: Q0, width: P1 - P0, height: Q1 - Q0 }))));
    k.push(s('rect', { x: P0, y: Q0, width: P1 - P0, height: Q1 - Q0, fill: C.bg, stroke: C.line }));
    for (let v = 0; v <= 5; v++) k.push(s('text', { x: px(v), y: Q1 + 20 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', ...mono }, v));
    for (let v = -10; v <= 10; v += 5) k.push(s('text', { x: P0 - 6, y: py(v) + 5, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'end', ...mono }, v),
      s('line', { x1: P0, x2: P1, y1: py(v), y2: py(v), stroke: C.line, 'stroke-opacity': v ? .4 : 1, 'stroke-width': v ? 1 : 2 }));
    const g = s('g', { 'clip-path': 'url(#c929)' }), P = pieces();
    let tot = 0;
    P.forEach(([x, w]) => { const hgt = slope(x); tot += hgt * w;
      g.append(s('rect', { x: px(x), y: Math.min(py(hgt), py(0)), width: Math.max(0.5, px(x + w) - px(x) - (P.length > 60 ? 0 : 1)), height: Math.abs(py(hgt) - py(0)),
        fill: hgt < 0 ? C.pink : C.green, 'fill-opacity': .55 })); });
    g.append(s('line', { x1: px(X0), y1: py(slope(X0)), x2: px(X1), y2: py(slope(X1)), stroke: C.amber, 'stroke-width': 3 }));
    [a, b].forEach(v => g.append(s('line', { x1: px(v), x2: px(v), y1: Q0, y2: Q1, stroke: C.ink, 'stroke-dasharray': '5 5' })));
    k.push(g);
    k.push(s('text', { x: P0 + 8, y: Q0 + 20 * F, fill: C.amber, 'font-size': 14 * F, 'font-weight': 700 }, `slope = 4 × (step price − ${d})`),
      s('text', { x: P1, y: Q1 + 40 * F, fill: C.ink, 'font-size': 13 * F, 'text-anchor': 'end' }, 'step price →'));
    svg.replaceChildren(...k);
    const w = WIDTHS[wi], show = P.length <= 4;
    fbox(box, [`${P.length} piece${P.length === 1 ? '' : 's'}, each ${fmt(w)} wide`,
      show && P.length ? P.map(([x, ww]) => fmt(r4(slope(x) * ww))).join(' + ') : `add ${P.length} × (slope × width)`,
      [`total ≈ ${fmt(r4(tot))}`, C.amber],
      [`real change: loss(${fmt(b)}) − loss(${fmt(a)}) = ${fmt(loss(b))} − ${fmt(loss(a))} = ${fmt(loss(b) - loss(a))}`, C.green]]);
    la.textContent = fmt(a); lb.textContent = fmt(b); wl.textContent = `width ${fmt(w)}`;
    note.textContent = a === b ? 'Start and end are the same: no walk, no change.'
      : 'The bars use the slope at the start of each piece. As pieces get thinner, they fill the area between the slope line and zero.';
    chal.update({ lesson: lesson(), newData });
  }
  draw();
}
