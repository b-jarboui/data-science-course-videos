// 6.2.3 Try it: Student's t distribution.
// Distances (sample mean − truth) ÷ (guessed SE) follow a t curve with n − 1 degrees of freedom:
// lower in the middle, thicker in the tails than the normal curve. Find the 95% cut-off, and simulate distances.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 360, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const lgamma = z => { const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgamma(1 - z);
    z -= 1; let x = c[0]; for (let i = 1; i < g + 2; i++) x += c[i] / (z + i); const t = z + g + 0.5; return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x); };
  const tpdf = (x, v) => Math.exp(lgamma((v + 1) / 2) - lgamma(v / 2) - 0.5 * Math.log(v * Math.PI) - (v + 1) / 2 * Math.log(1 + x * x / v));
  const npdf = x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
  const area0 = (f, b) => { const m = 400, hh = b / m; let sum = f(0) + f(b); for (let i = 1; i < m; i++) sum += f(i * hh) * (i % 2 ? 4 : 2); return sum * hh / 3; };   // ∫0..b
  const tail2 = (f, c) => 1 - 2 * area0(f, c);
  const cut95 = f => { let lo = 1, hi = 20; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (tail2(f, mid) > 0.05) lo = mid; else hi = mid; } return (lo + hi) / 2; };

  let df = 8, sims = [], simDf = null;
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const dOut = h('b', { style: { color: C.amber, minWidth: '2.5em' } });
  const dIn = h('input', { type: 'range', min: 1, max: 30, step: 1, value: df, style: { flex: '1 1 8rem' } });
  dIn.addEventListener('input', () => { df = +dIn.value; sims = []; draw(); });
  const simulate = m => {
    const n = df + 1;
    for (let r = 0; r < m; r++) { const d = Array.from({ length: n }, gauss), mean = d.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(d.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)); sims.push(mean / (sd / Math.sqrt(n))); }
    simDf = df; draw();
  };
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the t curve has thicker tails'),
    h('p', { class: 'sub' }, 'Degrees of freedom = sample size − 1. Fewer degrees of freedom: a shakier spread guess, thicker tails, and a bigger 95% cut-off.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('label', { class: 'sim-row' }, h('span', {}, 'Degrees of freedom'), dIn, dOut),
        h('div', { class: 'sim-row' },
          btn('Simulate 1000 samples', () => simulate(1000), 'go'),
          btn('New data (clear)', () => { sims = []; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Sami has 16 deliveries. Set the degrees of freedom and read the 95% cut-off.',
      check: st => st.df === 15, why: '15 degrees of freedom: 2.13 replaces 1.96.' },
    { text: 'Set 3 degrees of freedom (only 4 deliveries). What is the cut-off now?',
      check: st => st.df === 3, why: 'About 3.18: much bigger, because a spread guessed from 4 values is shaky.' },
    { text: 'Set 30 degrees of freedom. How close is t to the normal curve?',
      check: st => st.df === 30, why: 'Cut-off 2.04, almost 1.96: more data, better spread guess, nearly normal.' },
    { text: 'With 5 or fewer degrees of freedom, simulate 1000 samples. How often is a distance beyond ±2?',
      check: st => st.simDf != null && st.simDf <= 5 && st.n >= 1000, why: 'Clearly more than 5 in 100: guessed spreads that are too small push distances far out.' },
  ]);

  const X0 = NARROW ? 18 : 28, X1 = VW - 18, LO = -5, HI = 5, BB = 270, BT = 50;
  const px = v => X0 + (v - LO) / (HI - LO) * (X1 - X0);
  function draw() {
    dOut.textContent = df;
    const f = x => tpdf(x, df), c = cut95(f), k = [];
    const ymax = 0.45, py = y => BB - y / ymax * (BB - BT);
    // histogram of simulated distances (density scale)
    const bw = 0.25, cnt = new Map(), n = sims.length;
    sims.forEach(v => { if (v >= LO && v < HI) { const b = Math.floor((v - LO) / bw); cnt.set(b, (cnt.get(b) || 0) + 1); } });
    cnt.forEach((cc, b) => { const d = cc / (n * bw), x = LO + b * bw; k.push(s('rect', { x: px(x) + .5, y: py(Math.min(d, ymax)), width: px(bw) - px(0) - 1, height: BB - py(Math.min(d, ymax)), fill: Math.abs(x + bw / 2) > 2 ? C.pink : C.cyan, 'fill-opacity': .35 })); });
    // shaded t tails beyond cut-off
    (c < HI ? [[LO, -c], [c, HI]] : []).forEach(([a, b]) => { const pts = []; for (let i = 0; i <= 40; i++) { const x = a + (b - a) * i / 40; pts.push(`${px(x)},${py(f(x))}`); } k.push(s('polygon', { points: `${px(a)},${BB} ${pts.join(' ')} ${px(b)},${BB}`, fill: C.violet, 'fill-opacity': .35 })); });
    const curve = g => { const p = []; for (let i = 0; i <= 200; i++) { const x = LO + (HI - LO) * i / 200; p.push(`${px(x)},${py(g(x))}`); } return p.join(' '); };
    k.push(s('polyline', { points: curve(npdf), fill: 'none', stroke: C.muted, 'stroke-width': 2, 'stroke-dasharray': '6 5' }));
    k.push(s('polyline', { points: curve(f), fill: 'none', stroke: C.violet, 'stroke-width': 3 }));
    if (c < HI) [-c, c].forEach(v => k.push(s('line', { x1: px(v), x2: px(v), y1: BB, y2: BT, stroke: C.amber, 'stroke-width': 2 })));
    k.push(T(X1, BT - 4, c < HI ? `cut-off ±${c.toFixed(2)}` : `cut-off ±${c.toFixed(2)} (off the chart)`, C.amber, 14, 'end', 700));
    k.push(s('line', { x1: X0, x2: X1, y1: BB, y2: BB, stroke: C.line, 'stroke-width': 2 }));
    for (let g = -4; g <= 4; g += NARROW ? 2 : 1) k.push(T(px(g), BB + 22, g, C.muted, 13));
    k.push(T(X1, BB + 44, 'distance in standard errors', C.muted, 13, 'end'));
    k.push(s('text', { x: X0, y: 24, 'font-size': 13 * F, 'font-family': 'Consolas, monospace' },
      s('tspan', { fill: C.violet }, `— t, ${df} df   `), s('tspan', { fill: C.muted }, '- - normal')));
    svg.replaceChildren(...k);
    const tt = tail2(f, 2), nt = tail2(npdf, 2), beyond = n ? sims.filter(v => Math.abs(v) > 2).length / n : 0;
    fbox(box, [
      `df = n − 1 = ${df + 1} − 1 = ${df}`,
      [`95% cut-off: t ${c.toFixed(2)}  (normal 1.96)`, C.amber],
      `beyond ±2: t ${(tt * 100).toFixed(1)}%, normal ${(nt * 100).toFixed(1)}%`,
      n ? [`sim (${n}): beyond ±2 = ${(beyond * 100).toFixed(1)}%`, C.pink] : ['sim: press “Simulate 1000 samples”', C.muted]]);
    note.textContent = 'Thicker tails pay for guessing the spread. They cannot fix an unfair sample.';
    chal.update({ df, simDf, n });
  }
  draw();
}
