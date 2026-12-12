// 5.2.3 Try it: the normal law.
// Slide the mean (location) and stretch the standard deviation (scale) of a fill-weight bell.
// Bands at 1, 2, 3 SD show 68 / 95 / 99.7 %. Fill 1000 bags to check the rule by counting.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 340, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const slider = (label, min, max, step, val, on) => {
    const out = h('b', { style: { minWidth: '4.5em', color: C.amber } });
    const inp = h('input', { type: 'range', min, max, step, value: val, style: { flex: '1 1 8rem' } });
    inp.addEventListener('input', () => on(+inp.value));
    return { el: h('label', { class: 'sim-row', style: { marginTop: '.5rem' } }, h('span', {}, label), inp, out), inp, out };
  };
  const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const pdf = (x, m, sd) => Math.exp(-((x - m) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));

  let mu = 500, sd = 2, bags = [];
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const sm = slider('Mean', 494, 506, 1, mu, v => { mu = v; bags = []; draw(); });
  const ss = slider('Standard deviation', 1, 5, 0.5, sd, v => { sd = v; bags = []; draw(); });
  const set = (m, d) => { mu = m; sd = d; sm.inp.value = m; ss.inp.value = d; bags = []; draw(); };
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: slide and stretch the bell'),
    h('p', { class: 'sub' }, 'The mean says where the bell sits. The standard deviation says how wide it is. The faint bell is Machine A (500 g, 2 g). SD is short for standard deviation.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, sm.el, ss.el,
        h('div', { class: 'sim-row' },
          btn('Machine A', () => set(500, 2)), btn('Machine B', () => set(504, 2)), btn('Machine C', () => set(500, 4))),
        h('div', { class: 'sim-row' },
          btn('Fill 1000 bags (new data)', () => { bags = Array.from({ length: 1000 }, () => mu + sd * gauss()); draw(); }, 'go'),
          btn('Clear bags', () => { bags = []; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Make Machine B: mean 504 g, standard deviation 2 g.',
      check: st => st.mu === 504 && st.sd === 2, why: 'Same shape as A, slid 4 g to the right. The mean is the location.' },
    { text: 'Make Machine C: mean 500 g, standard deviation 4 g. Look at the peak.',
      check: st => st.mu === 500 && st.sd === 4, why: 'Twice as wide, half as tall (about 0.1 per gram), because the total area stays 1.' },
    { text: 'Make a bell where about 95% of bags lie between 498 and 502 g.',
      check: st => st.mu === 500 && st.sd === 1, why: 'About 95% lie within 2 standard deviations, so 2 steps must be 2 g: SD = 1 g, mean 500.' },
    { text: 'Fill 1000 bags. Is about 68% of them within 1 SD of the mean?',
      check: st => st.n >= 1000, why: 'Counting the bags gives percentages close to 68%, 95% and 99.7%, as the rule says. They vary a little with each new fill.' },
  ]);

  const X0 = NARROW ? 16 : 24, X1 = VW - X0, BASE = VH - 50, TOP = 40, LO = 478, HI = 522;   // wide enough for mean ± 3 SD at every slider setting
  const px = x => X0 + (x - LO) / (HI - LO) * (X1 - X0);
  const py = y => BASE - y / 0.42 * (BASE - TOP);
  const curve = (m, d) => { const p = []; for (let i = 0; i <= 160; i++) { const x = LO + (HI - LO) * i / 160; p.push(`${px(x)},${py(pdf(x, m, d))}`); } return p.join(' '); };

  function draw() {
    sm.out.textContent = mu + ' g'; ss.out.textContent = sd + ' g';
    const k = [], cols = [C.amber, C.violet, C.pink];
    for (let j = 3; j >= 1; j--) {
      const a = Math.max(LO, mu - j * sd), b = Math.min(HI, mu + j * sd), pts = [];
      for (let i = 0; i <= 80; i++) { const x = a + (b - a) * i / 80; pts.push(`${px(x)},${py(pdf(x, mu, sd))}`); }
      k.push(s('polygon', { points: `${px(a)},${BASE} ${pts.join(' ')} ${px(b)},${BASE}`, fill: cols[j - 1], 'fill-opacity': .28 }));
    }
    k.push(s('polyline', { points: curve(500, 2), fill: 'none', stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }));
    k.push(s('polyline', { points: curve(mu, sd), fill: 'none', stroke: C.cyan, 'stroke-width': 3 }));
    k.push(s('line', { x1: X0, x2: X1, y1: BASE, y2: BASE, stroke: C.line, 'stroke-width': 2 }));
    for (let g = 480; g <= 520; g += NARROW ? 5 : 4) k.push(s('line', { x1: px(g), x2: px(g), y1: BASE, y2: BASE + 6, stroke: C.muted }), T(px(g), BASE + 24, g, C.muted, 13));
    const peak = pdf(mu, mu, sd);
    k.push(s('line', { x1: px(mu), x2: px(mu), y1: BASE, y2: py(peak), stroke: C.cyan, 'stroke-dasharray': '4 4' }));
    k.push(T(px(mu), Math.max(TOP - 8, py(peak) - 10), `peak ${fmt(Math.round(peak * 1000) / 1000)}/g`, C.cyan, 13));
    k.push(s('text', { x: X0, y: 22, 'font-size': 13 * F, 'font-family': 'Consolas, monospace' },
      s('tspan', { fill: C.amber }, '■ within 1 SD  '), s('tspan', { fill: C.violet }, '■ 2 SD  '), s('tspan', { fill: C.pink }, '■ 3 SD')));
    svg.replaceChildren(...k);
    const n = bags.length, share = j => bags.filter(x => Math.abs(x - mu) <= j * sd).length / n;
    const pct = x => (x * 100).toFixed(1) + '%';
    fbox(box, [
      `normal curve: mean ${mu} g, SD ${sd} g`,
      [`1 SD: ${mu - sd} to ${mu + sd}   ≈ 68%`, C.amber],
      [`2 SD: ${mu - 2 * sd} to ${mu + 2 * sd}   ≈ 95%`, C.violet],
      [`3 SD: ${mu - 3 * sd} to ${mu + 3 * sd}   ≈ 99.7%`, C.pink],
      n ? [`bags: ${pct(share(1))}, ${pct(share(2))}, ${pct(share(3))}`, C.green] : ['bags: press “Fill 1000 bags”', C.muted]]);
    note.textContent = `Peak height ≈ 1 ÷ (SD × 2.51) ≈ ${fmt(Math.round(peak * 1000) / 1000)} per gram. Wider bell, lower peak: the area stays 1.`;
    chal.update({ mu, sd, n });
  }
  draw();
}
