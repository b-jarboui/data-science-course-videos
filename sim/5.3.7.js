// 5.3.7 Try it: the central limit theorem.
// Single parcel delays are lopsided (0/10/20/30 with 0.4/0.3/0.2/0.1). Means of batches of n parcels
// grow into a bell centred at 10 with SE = 10/√n. Standardize a batch mean: z = (mean − 10) ÷ SE.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 360, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const slider = (label, min, max, step, val, on) => {
    const out = h('b', { style: { minWidth: '3.5em', color: C.amber } });
    const inp = h('input', { type: 'range', min, max, step, value: val, style: { flex: '1 1 8rem' } });
    inp.addEventListener('input', () => on(+inp.value));
    return { el: h('label', { class: 'sim-row', style: { marginTop: '.5rem' } }, h('span', {}, label), inp, out), inp, out };
  };
  const erf = x => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
  const Phi = z => 0.5 * (1 + erf(z / Math.SQRT2));
  const delay = () => { const u = Math.random(); return u < .4 ? 0 : u < .7 ? 10 : u < .9 ? 20 : 30; };
  let B = 1, cut = 12, means = [];
  const run = () => { means = []; for (let i = 0; i < 2000; i++) { let t = 0; for (let j = 0; j < B; j++) t += delay(); means.push(t / B); } draw(); };

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const sB = slider('Batch size n', 1, 30, 1, B, v => { B = v; means = []; draw(); });
  const sC = slider('Batch mean above', 0, 30, 0.5, cut, v => { cut = v; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: lopsided parcels, bell-shaped means'),
    h('p', { class: 'sub' }, 'Pick a batch size and make 2000 batches. The white curve is the normal bell with centre 10 and width 10 ÷ √n.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, sB.el,
        h('div', { class: 'sim-row' }, btn('Make 2000 batches', run, 'go'), btn('New data (clear)', () => { means = []; draw(); })),
        sC.el),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With batch size 1, make 2000 batches. Is the pile a bell?',
      check: st => st.B === 1 && st.n, why: 'No: these are single parcels, tallest at 0 with a long tail. Lopsided, or skewed.' },
    { text: 'Now batch size 25. Make 2000 batches.',
      check: st => st.B === 25 && st.n, why: 'A smooth, even bell around 10: means of many values form a bell, whatever the single shape.' },
    { text: 'With size 25, how often is a batch mean above 14? Set the cut-off to 14.',
      check: st => st.B === 25 && st.cut === 14, why: 'z = (14 − 10) ÷ 2 = 2. The bell says about 2.3%: about two batches in a hundred.' },
    { text: 'Try batch size 4. Is it a perfect bell yet?',
      check: st => st.B === 4 && st.n, why: 'Fuller in the middle but still a little lopsided: the bell gets closer as n grows.' },
  ]);

  const X0 = NARROW ? 18 : 28, X1 = VW - 18, HB = 290, HT = 50;
  const px = v => X0 + v / 30 * (X1 - X0);
  function draw() {
    sB.out.textContent = B; sC.out.textContent = cut;
    const se = 10 / Math.sqrt(B), bw = 10 / B, n = means.length, k = [];
    const map = new Map(); means.forEach(m => { const key = Math.round(m / bw); map.set(key, (map.get(key) || 0) + 1); });
    const dens = c => c / (n * bw), pdf = x => Math.exp(-((x - 10) ** 2) / (2 * se * se)) / (se * Math.sqrt(2 * Math.PI));
    let ymax = pdf(10); map.forEach(c => ymax = Math.max(ymax, dens(c))); ymax *= 1.08;
    const py = y => HB - y / ymax * (HB - HT);
    const barW = Math.max(2, (px(bw) - px(0)) * 0.85);
    map.forEach((c, key) => { const v = key * bw; k.push(s('rect', { x: px(v) - barW / 2, y: py(dens(c)), width: barW, height: HB - py(dens(c)), fill: v > cut ? C.pink : C.cyan, 'fill-opacity': .7 })); });
    const cp = []; for (let i = 0; i <= 200; i++) { const x = 30 * i / 200; cp.push(`${px(x)},${py(pdf(x))}`); }
    k.push(s('polyline', { points: cp.join(' '), fill: 'none', stroke: C.ink, 'stroke-width': 2.5 }));
    k.push(s('line', { x1: px(cut), x2: px(cut), y1: HB, y2: HT - 10, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '6 5' }));
    k.push(s('line', { x1: X0, x2: X1, y1: HB, y2: HB, stroke: C.line, 'stroke-width': 2 }));
    for (let g = 0; g <= 30; g += 5) k.push(s('line', { x1: px(g), x2: px(g), y1: HB, y2: HB + 5, stroke: C.muted }), T(px(g), HB + 22, g, C.muted, 13));
    k.push(T(X1, HB + 44, 'batch mean (min)', C.muted, 13, 'end'));
    k.push(T(X0, 26, n ? `2000 batches of ${B}` : 'press “Make 2000 batches”', C.muted, 13, 'start', 700));
    svg.replaceChildren(...k);
    const z = (cut - 10) / se, bell = 1 - Phi(z), simShare = n ? means.filter(m => m > cut).length / n : 0;
    fbox(box, [
      `SE = 10 ÷ √${B} = ${se.toFixed(2)}`,
      `z = (${cut} − 10) ÷ ${se.toFixed(2)} = ${z.toFixed(2)}`,
      [`bell: above ${cut} ≈ ${(bell * 100).toFixed(1)}%`, C.amber],
      n ? [`sim:  above ${cut} = ${(simShare * 100).toFixed(1)}%`, C.pink] : ['sim:  make batches to compare', C.muted]]);
    note.textContent = B < 5 ? 'Small batches: the pile is still lopsided, so the bell is only rough.' : 'The theorem is about means. Single parcels stay lopsided however many you collect.';
    chal.update({ B, n, cut });
  }
  draw();
}
