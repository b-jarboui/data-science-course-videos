// 5.2.4 Try it: normal standardization.
// Choose a machine (mean, SD) and a weight limit. The limit becomes z = (value − mean) / SD,
// and the tail area is read on one standard bell. Switch between "below" and "above" the limit.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 400, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const slider = (label, min, max, step, val, on) => {
    const out = h('b', { style: { minWidth: '4.5em', color: C.amber } });
    const inp = h('input', { type: 'range', min, max, step, value: val, style: { flex: '1 1 8rem' } });
    inp.addEventListener('input', () => on(+inp.value));
    return { el: h('label', { class: 'sim-row', style: { marginTop: '.5rem' } }, h('span', {}, label), inp, out), inp, out };
  };
  const erf = x => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
  const Phi = z => 0.5 * (1 + erf(z / Math.SQRT2));
  const pdf = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);

  let mu = 500, sd = 2, lim = 497, above = false;
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const sl = slider('Limit', 488, 512, 0.5, lim, v => { lim = v; draw(); });
  const sm = slider('Mean', 496, 504, 1, mu, v => { mu = v; draw(); });
  const ss = slider('SD', 1, 6, 0.5, sd, v => { sd = v; draw(); });
  const sideBtn = btn('', () => { above = !above; draw(); });
  const set = (m, d, l) => { mu = m; sd = d; lim = l; sm.inp.value = m; ss.inp.value = d; sl.inp.value = l; draw(); };
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: count the distance in standard deviations'),
    h('p', { class: 'sub' }, 'Move the limit, the mean or the SD. The top bell is in grams; the bottom bell is the same picture in steps (z). SD = standard deviation. All chances assume the weights follow a bell.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, sl.el, sm.el, ss.el,
        h('div', { class: 'sim-row' }, sideBtn,
          btn('Machine A, 496 g', () => { above = false; set(500, 2, 496); }),
          btn('Machine C, 496 g', () => { above = false; set(500, 4, 496); }),
          btn('New data (random machine)', () => set(496 + Math.floor(Math.random() * 9), 1 + Math.floor(Math.random() * 11) / 2, 488 + Math.floor(Math.random() * 49) / 2)))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Machine A (mean 500, SD 2): set the limit to 496 g. What share is underweight?',
      check: st => st.mu === 500 && st.sd === 2 && st.lim === 496 && !st.above, why: 'z = (496 − 500) ÷ 2 = −2, and the area left of −2 is about 2.3%.' },
    { text: 'Now Machine C (mean 500, SD 4), same limit 496 g.',
      check: st => st.mu === 500 && st.sd === 4 && st.lim === 496 && !st.above, why: 'z = −4 ÷ 4 = −1: about 15.9%, roughly seven times as many underweight bags.' },
    { text: 'Find a setting where exactly half the bags are below the limit.',
      check: st => st.z === 0 && !st.above, why: 'z = 0 means the limit sits on the mean: the bell is a mirror, so half is on each side.' },
    { text: 'Switch to “above” and find the chance a Machine A bag is heavier than 504 g.',
      check: st => st.mu === 500 && st.sd === 2 && st.lim === 504 && st.above, why: 'z = +2. Above means 1 minus the left area: 1 − 0.977 = about 2.3%.' },
  ]);

  const X0 = NARROW ? 16 : 24, X1 = VW - X0;
  function panel(k, y0, y1, lo, hi, m, d, cut, ticks, label, col) {
    const px = x => X0 + (x - lo) / (hi - lo) * (X1 - X0);
    const ymax = pdf(0) / d * 1.1, py = y => y1 - y / ymax * (y1 - y0);
    const f = x => pdf((x - m) / d) / d;
    const a = above ? Math.max(lo, Math.min(hi, cut)) : lo, b = above ? hi : Math.max(lo, Math.min(hi, cut)), pts = [];
    for (let i = 0; i <= 80; i++) { const x = a + (b - a) * i / 80; pts.push(`${px(x)},${py(f(x))}`); }
    if (b > a) k.push(s('polygon', { points: `${px(a)},${y1} ${pts.join(' ')} ${px(b)},${y1}`, fill: C.pink, 'fill-opacity': .5 }));
    const cp = []; for (let i = 0; i <= 160; i++) { const x = lo + (hi - lo) * i / 160; cp.push(`${px(x)},${py(f(x))}`); }
    k.push(s('polyline', { points: cp.join(' '), fill: 'none', stroke: col, 'stroke-width': 2.5 }),
      s('line', { x1: X0, x2: X1, y1: y1, y2: y1, stroke: C.line, 'stroke-width': 2 }));
    ticks.forEach(([v, t]) => k.push(s('line', { x1: px(v), x2: px(v), y1: y1, y2: y1 + 5, stroke: C.muted }), T(px(v), y1 + 22, t, C.muted, 13)));
    if (cut >= lo && cut <= hi) k.push(s('line', { x1: px(cut), x2: px(cut), y1: y1, y2: y0 - 4, stroke: C.amber, 'stroke-width': 2.5 }));
    k.push(T(X0, y0 - 10, label, col, 14, 'start', 700));
  }

  function draw() {
    sl.out.textContent = lim + ' g'; sm.out.textContent = mu + ' g'; ss.out.textContent = sd + ' g';
    sideBtn.textContent = above ? 'Side: above the limit' : 'Side: below the limit';
    const zr = (lim - mu) / sd, z = Math.round(zr * 1000) / 1000, left = Phi(zr), p = above ? 1 - left : left;   // round only for display
    const k = [];
    // both pictures widen so the limit and the tails always stay on screen
    const glo = Math.min(486, mu - 4 * sd), ghi = Math.max(514, mu + 4 * sd), gs = ghi - glo > 30 ? (NARROW ? 12 : 8) : (NARROW ? 6 : 4);
    const gt = []; for (let g = 500 - Math.floor((500 - glo - 2) / gs) * gs; g <= ghi - 2; g += gs) gt.push([g, g]);
    panel(k, 40, 170, glo, ghi, mu, sd, lim, gt, `grams: mean ${mu}, SD ${sd}`, C.cyan);
    const span = Math.max(4, Math.ceil(Math.abs(zr) + 0.5)), zs = span > 8 ? 4 : span > 4 ? 2 : 1;
    const zt = []; for (let g = -Math.floor((span - 0.5) / zs) * zs; g < span; g += zs) zt.push([g, g > 0 ? '+' + g : g]);
    panel(k, 250, 360, -span, span, 0, 1, zr, zt, `steps: z = ${fmt(z)}`, C.violet);
    svg.replaceChildren(...k);
    const pct = (p * 100).toFixed(1) + '%';
    fbox(box, [
      `z = (value − mean) ÷ SD`,
      `  = (${lim} − ${mu}) ÷ ${sd} ${z === zr ? '=' : '≈'} ${fmt(z)}`,
      `area left of z = ${left.toFixed(3)}`,
      [above ? `above: 1 − ${left.toFixed(3)} = ${p.toFixed(3)} (${pct})` : `below: ${p.toFixed(3)} (${pct})`, C.amber],
      [`≈ ${Math.round(p * 1000)} bags in 1000`, C.pink]]);
    note.textContent = Math.abs(z) > 3 ? 'More than 3 steps from the mean: almost no bags (or almost all) are on that side.'
      : 'The pink area is the same share in both pictures: grams and steps are just two rulers for one bell.';
    chal.update({ mu, sd, lim, above, z });
  }
  draw();
}
