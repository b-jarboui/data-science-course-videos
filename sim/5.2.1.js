// 5.2.1 Try it: densities and area.
// Rice bags weigh 496 to 504 g; the tent density peaks at 500 g with height 1/4 per gram.
// The learner picks a range, reads the chance as the shaded area, and weighs bags to compare.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = NARROW ? 340 : 330, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const slider = (label, min, max, step, val, on) => {
    const out = h('b', { style: { minWidth: '4.5em', color: C.amber } });
    const inp = h('input', { type: 'range', min, max, step, value: val, style: { flex: '1 1 8rem' } });
    inp.addEventListener('input', () => on(+inp.value));
    return { el: h('label', { class: 'sim-row', style: { marginTop: '.5rem' } }, h('span', {}, label), inp, out), inp, out };
  };

  const LO = 496, HI = 504;
  const pdf = x => x <= LO || x >= HI ? 0 : x <= 500 ? (x - LO) / 16 : (HI - x) / 16;
  const cdf = x => x <= LO ? 0 : x >= HI ? 1 : x <= 500 ? (x - LO) ** 2 / 32 : 1 - (HI - x) ** 2 / 32;
  const bag = () => LO + 4 * (Math.random() + Math.random());
  const f4 = x => String(Math.round(x * 1e4) / 1e4);
  let c = 497, d = 501, bags = [], bw = 2;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const sc = slider('From', 495, 505, 0.5, c, v => { c = v; draw(); });
  const sd = slider('To', 495, 505, 0.5, d, v => { d = v; draw(); });
  const bwBtns = [2, 1, 0.5].map(w => btn(`${w} g boxes`, () => { bw = w; draw(); }));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: chance is area'),
    h('p', { class: 'sub' }, 'Pick a range of weights with the two sliders. The shaded area under the tent is the chance. Weigh bags to see the histogram agree.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, sc.el, sd.el,
        h('div', { class: 'sim-row' },
          btn('Weigh 200 bags (new data)', () => { bags = Array.from({ length: 200 }, bag); draw(); }, 'go'),
          btn('Weigh 2000 more', () => { for (let i = 0; i < 2000; i++) bags.push(bag()); draw(); }),
          btn('Clear bags', () => { bags = []; draw(); })),
        h('div', { class: 'sim-row' }, ...bwBtns)),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Set the range from 498 to 502 grams. What is the chance?',
      check: st => st.a === 498 && st.b === 502, why: 'Three quarters: the whole area 1, minus two corners of one eighth each.' },
    { text: 'Find a range whose chance is exactly one half.',
      check: st => Math.abs(st.area - 0.5) < 1e-9, why: 'Yes. The tent is a mirror, so each side of 500 holds half the area.' },
    { text: 'Make the range a single point (From = To). What is the chance?',
      check: st => st.a === st.b, why: 'Zero. A single point has no width, so it has no area. We always ask about a range.' },
    { text: 'Use 0.5 g boxes and weigh at least 2000 bags. Do the bar tops follow the tent?',
      check: st => st.bw === 0.5 && st.n >= 2000, why: 'With narrow boxes and many bags, the bar tops trace the smooth density.' },
  ]);

  const X0 = NARROW ? 16 : 24, X1 = VW - X0, BASE = VH - 48, TOP = 46;
  const px = x => X0 + (x - 495) / 10 * (X1 - X0);

  function draw() {
    const a = Math.min(c, d), b = Math.max(c, d), area = cdf(b) - cdf(a);
    sc.out.textContent = c + ' g'; sd.out.textContent = d + ' g';
    bwBtns.forEach((e, i) => e.className = 'sim-btn ' + ([2, 1, 0.5][i] === bw ? 'go' : ''));
    const n = bags.length, nb = Math.round((HI - LO) / bw), cnt = new Array(nb).fill(0);
    bags.forEach(x => { const i = Math.min(nb - 1, Math.floor((x - LO) / bw)); cnt[i]++; });
    const heights = cnt.map(k => n ? k / (n * bw) : 0);
    const ymax = Math.max(0.3, ...heights) * 1.05;
    const py = y => BASE - y / ymax * (BASE - TOP);
    const k = [];
    for (let g = NARROW ? 496 : 495; g <= 505; g += NARROW ? 2 : 1) {   // phone: even weights so 498, 500, 502 show
      k.push(s('line', { x1: px(g), x2: px(g), y1: BASE, y2: BASE + 6, stroke: C.muted }), T(px(g), BASE + 24, g, C.muted, 13));
    }
    heights.forEach((v, i) => { if (v > 0) k.push(s('rect', { x: px(LO + i * bw) + 0.5, y: py(v), width: px(LO + bw) - px(LO) - 1, height: BASE - py(v), fill: C.cyan, 'fill-opacity': .3, stroke: C.cyan, 'stroke-opacity': .6 })); });
    // shaded area under tent between a and b
    const pts = [a, ...[LO, 500, HI].filter(x => x > a && x < b), b].map(x => `${px(x)},${py(pdf(x))}`);   // the tent is straight lines: exact corners
    if (b > a) k.push(s('polygon', { points: `${px(a)},${BASE} ${pts.join(' ')} ${px(b)},${BASE}`, fill: C.amber, 'fill-opacity': .45 }));
    k.push(s('polyline', { points: `${px(495)},${BASE} ${px(LO)},${BASE} ${px(500)},${py(0.25)} ${px(HI)},${BASE} ${px(505)},${BASE}`, fill: 'none', stroke: C.ink, 'stroke-width': 3 }));
    k.push(s('line', { x1: X0, x2: X1, y1: BASE, y2: BASE, stroke: C.line, 'stroke-width': 2 }));
    [a, b].forEach(x => k.push(s('line', { x1: px(x), x2: px(x), y1: BASE, y2: TOP - 6, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '5 4' })));
    k.push(T(px(500), py(0.25) - 10, 'peak: 1/4 per gram', C.ink, 13));
    k.push(T(X0, 22, `area from ${a} to ${b} g = ${f4(area)}`, C.amber, 15, 'start', 700));
    svg.replaceChildren(...k);
    const inR = bags.filter(x => x >= a && x <= b).length;
    fbox(box, [
      `chance = area from ${a} to ${b}`,
      `       = (area left of ${b}) − (area left of ${a})`,
      [`       = ${f4(cdf(b))} − ${f4(cdf(a))} ${Number.isInteger(Math.round(area * 1e8) / 1e4) ? '=' : '≈'} ${f4(area)}`, C.amber],
      n ? [`bags:  ${inR} of ${n} ≈ ${f4(inR / n)}`, C.cyan] : ['bags:  press “Weigh 200 bags”', C.muted]]);
    note.textContent = a === b ? 'A single point has no width, so its area, and its chance, is zero.'
      : 'Bar area (not height) shows the share of bags, so the bars and the tent use the same scale: chance per gram.';
    chal.update({ a, b, area, n, bw });
  }
  draw();
}
