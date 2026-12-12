// 5.2.2 Try it: the continuous uniform law.
// A blade cut lands anywhere from 0 to b mm (b = 20 in the lesson). Density = flat rectangle of height 1/b.
// The learner shades a range c..d, reads chance = (d - c) / (b - a), and drops many cuts to compare.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 330, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const slider = (label, min, max, step, val, on) => {
    const out = h('b', { style: { minWidth: '4.5em', color: C.amber } });
    const inp = h('input', { type: 'range', min, max, step, value: val, style: { flex: '1 1 8rem' } });
    inp.addEventListener('input', () => on(+inp.value));
    return { el: h('label', { class: 'sim-row', style: { marginTop: '.5rem' } }, h('span', {}, label), inp, out), inp, out };
  };
  const f4 = x => String(Math.round(x * 1e4) / 1e4);

  let B = 20, c = 0, d = 5, cuts = [];
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const sc = slider('From c', 0, 20, 1, c, v => { c = v; draw(); });
  const sd = slider('To d', 0, 20, 1, d, v => { d = v; draw(); });
  const sb = slider('Whole line b', 10, 40, 5, B, v => {
    B = v; [sc, sd].forEach(q => { q.inp.max = B; }); c = Math.min(c, B); d = Math.min(d, B);
    sc.inp.value = c; sd.inp.value = d; cuts = []; draw();
  });
  const drop = m => { for (let i = 0; i < m; i++) cuts.push(Math.random() * B); draw(); };
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the flat density'),
    h('p', { class: 'sub' }, 'Every cut position from 0 to b is equally likely. Shade a range with the sliders, then drop cuts and count.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, sc.el, sd.el, sb.el,
        h('div', { class: 'sim-row' },
          btn('Drop 10 cuts', () => drop(10), 'go'),
          btn('Drop 500 cuts', () => drop(500), 'go'),
          btn('New data (20 fresh cuts)', () => { cuts = []; drop(20); }),
          btn('Start again', () => { B = 20; c = 0; d = 5; cuts = []; sb.inp.value = 20; [sc, sd].forEach(q => q.inp.max = 20); sc.inp.value = 0; sd.inp.value = 5; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With the whole line 0 to 20, shade 5 to 15 mm. What share of cuts land there?',
      check: st => st.B === 20 && st.a === 5 && st.b === 15, why: 'One half: 10 mm wide out of 20, so 10 × 1/20 = 1/2.' },
    { text: 'Shade the spoiled range: more than 15 mm, up to 20.',
      check: st => st.B === 20 && st.a === 15 && st.b === 20, why: 'One quarter: 5 wide out of 20. One bag in four is spoiled.' },
    { text: 'Find a different range, not 5 to 15, whose chance is also one half.',
      check: st => st.p === 0.5 && !(st.B === 20 && st.a === 5 && st.b === 15), why: 'Only the width counts, not where the range sits: half the whole width gives one half.' },
    { text: 'Drop at least 500 cuts. Is the share in your range close to width ÷ whole width?',
      check: st => st.n >= 500 && st.p > 0 && st.p < 1, why: 'In the long run, yes. With only 10 or 20 cuts the dots clump by chance; the law is about many cuts.' },
  ]);

  const X0 = NARROW ? 22 : 30, X1 = VW - X0, BASE = 210, TOP = 70;
  function draw() {
    const a = Math.min(c, d), b = Math.max(c, d), p = (b - a) / B;
    sc.out.textContent = c + ' mm'; sd.out.textContent = d + ' mm'; sb.out.textContent = B + ' mm';
    const px = x => X0 + x / B * (X1 - X0);
    const k = [];
    k.push(T(X0, 24, `height = 1/${B} per mm   (width ${B} × 1/${B} = 1)`, C.muted, 13, 'start'));
    k.push(s('rect', { x: px(0), y: TOP, width: px(B) - px(0), height: BASE - TOP, fill: C.cyan, 'fill-opacity': .12, stroke: C.cyan, 'stroke-width': 2 }));
    if (b > a) k.push(s('rect', { x: px(a), y: TOP, width: px(b) - px(a), height: BASE - TOP, fill: C.amber, 'fill-opacity': .5 }));
    k.push(T(Math.max(X0 + 50, Math.min(X1 - 50, (px(a) + px(b)) / 2)), TOP - 12, b > a ? `${b - a} mm wide` : 'no width', C.amber, 14, 'middle', 700));
    const step = B <= 20 ? (NARROW ? 5 : 2) : (NARROW ? 10 : 5);
    const ticks = []; for (let g = 0; g < B; g += step) ticks.push(g); ticks.push(B);   // always label the end of the line
    for (const g of ticks) k.push(s('line', { x1: px(g), x2: px(g), y1: BASE, y2: BASE + 6, stroke: C.muted }), T(px(g), BASE + 24, g, C.muted, 13));
    // cuts as dots in a strip below the axis
    const show = cuts.slice(-600);
    show.forEach((x, i) => k.push(s('circle', { cx: px(x), cy: BASE + 44 + ((i * 37) % 60), r: 3, fill: x >= a && x <= b ? C.amber : C.cyan, 'fill-opacity': .85 })));
    svg.replaceChildren(...k);
    const n = cuts.length, inR = cuts.filter(x => x >= a && x <= b).length;
    fbox(box, [
      `chance = (d − c) ÷ (b − a)`,
      `       = (${b} − ${a}) ÷ (${B} − 0)`,
      [`       = ${b - a}/${B} ${((b - a) * 1e4) % B === 0 ? '=' : '≈'} ${f4(p)}`, C.amber],
      n ? [`cuts:  ${inR} of ${n} ${(inR * 1e4) % n === 0 ? '=' : '≈'} ${f4(inR / n)}`, C.cyan] : ['cuts:  press “Drop 10 cuts”', C.muted],
      `mean = middle = ${fmt(B / 2)} mm`]);
    note.textContent = n && n < 50 ? 'Few cuts clump here and there just by chance. Drop more and the share settles near the width ratio.'
      : 'Only widths matter: the shaded width divided by the whole width.';
    chal.update({ a, b, B, p, n });
  }
  draw();
}
