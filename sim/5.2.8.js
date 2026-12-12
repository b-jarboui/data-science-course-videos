// 5.2.8 Try it: lognormal measurements.
// A belt would last 100 days; each shock multiplies its life by f (good) or divides by f (bad), equally likely.
// Run many belts: on the day scale the pile has a long right tail; on a doubling (log) scale it is balanced.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 440, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const slider = (label, min, max, step, val, on) => {
    const out = h('b', { style: { minWidth: '3.5em', color: C.amber } });
    const inp = h('input', { type: 'range', min, max, step, value: val, style: { flex: '1 1 8rem' } });
    inp.addEventListener('input', () => on(+inp.value));
    return { el: h('label', { class: 'sim-row', style: { marginTop: '.5rem' } }, h('span', {}, label), inp, out), inp, out };
  };
  const FS = [1.1, 1.25, 1.5, 2];
  let N = 2, fi = 3, belts = [];   // belts store the number of good shocks
  const f = () => FS[fi];
  const life = g => 100 * f() ** (2 * g - N);
  const run = m => { for (let i = 0; i < m; i++) { let g = 0; for (let j = 0; j < N; j++) if (Math.random() < 0.5) g++; belts.push(g); } draw(); };

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const sN = slider('Shocks per belt', 1, 12, 1, N, v => { N = v; belts = []; draw(); });
  const sF = slider('Shock size ×/÷', 0, 3, 1, fi, v => { fi = v; belts = []; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: shocks that multiply'),
    h('p', { class: 'sub' }, 'Every belt starts at 100 days. Each shock multiplies its life or divides it, equally likely. Compare the day ruler with the doubling ruler.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, sN.el, sF.el,
        h('div', { class: 'sim-row' },
          btn('Run 1 belt', () => run(1)), btn('Run 1000 belts', () => run(1000), 'go'),
          btn('New data (clear)', () => { belts = []; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Use 2 shocks of ×2 or ÷2 and run at least 1000 belts. Which lives appear, and how often?',
      check: st => st.N === 2 && st.f === 2 && st.n >= 1000, why: '25, 100 and 400 days, about 1/4, 1/2 and 1/4 of the belts. Lopsided on days, balanced on doublings.' },
    { text: 'Use 12 small shocks (×1.25) and run 1000 belts. Look at both rulers.',
      check: st => st.N === 12 && st.f === 1.25 && st.n >= 1000, why: 'Day ruler: early peak and a long right tail. Doubling ruler: close to a bell. With many small shocks, this is the lognormal law.' },
    { text: 'With many shocks, is the mean above or below the median?',
      check: st => st.N >= 6 && st.n >= 1000 && st.mean > st.median, why: 'Above: the few long-lived belts pull the mean up. The median stays the typical life.' },
  ]);

  const X0 = NARROW ? 14 : 24, X1 = VW - 14;
  function hist(k, y0, y1, title, xs, toX, ticks) {
    const n = belts.length, map = new Map();
    belts.forEach(g => map.set(g, (map.get(g) || 0) + 1));
    let mx = 1; map.forEach(v => mx = Math.max(mx, v));
    // bar width from the real gap between neighbouring outcomes (day-ruler outcomes are not evenly spaced)
    const xsOn = [...map.keys()].map(g => toX(life(g))).filter(x => x != null).sort((p, q) => p - q);
    let gap = 50; for (let i = 1; i < xsOn.length; i++) gap = Math.min(gap, xsOn[i] - xsOn[i - 1]);
    const bw = Math.max(2, Math.min(30, gap * 0.8));
    map.forEach((c, g) => {
      const x = toX(life(g)); if (x == null) return;
      const ht = c / mx * (y1 - y0 - 10);
      k.push(s('rect', { x: x - bw / 2, y: y1 - ht, width: bw, height: ht, fill: C.cyan, 'fill-opacity': .7, rx: 2 }));
    });
    k.push(s('line', { x1: X0, x2: X1, y1: y1, y2: y1, stroke: C.line, 'stroke-width': 2 }));
    ticks.forEach(([v, t]) => { const x = toX(v); k.push(s('line', { x1: x, x2: x, y1: y1, y2: y1 + 5, stroke: C.muted }), T(x, y1 + 22, t, C.muted, 13)); });
    k.push(T(X0, y0 - 6, title, C.muted, 13, 'start', 700));
  }
  function draw() {
    sN.out.textContent = N; sF.out.textContent = '×' + f();
    const k = [], n = belts.length;
    const maxDay = 800, dx = d => d > maxDay ? null : X0 + d / maxDay * (X1 - X0);
    hist(k, 40, 170, 'DAY RULER (0 to 800 days)', null, dx, (NARROW ? [0, 200, 400, 600, 800] : [0, 100, 200, 300, 400, 500, 600, 700, 800]).map(v => [v, v]));
    // the doubling ruler grows with the biggest possible life, so no belt is hidden
    const span = Math.max(4, Math.ceil(N * Math.log2(f()))), lmin = Math.log2(100) - span - 0.7, lmax = Math.log2(100) + span + 0.7;   // margin keeps end labels inside
    const lx = d => X0 + 8 + (Math.log2(d) - lmin) / (lmax - lmin) * (X1 - X0 - 16);
    const lstep = Math.max(1, Math.ceil(span / 4)), lt = [], tl = NARROW ? 2 * lstep : span;   // phone: 5 labels around 100
    for (let i = -Math.floor(tl / lstep) * lstep; i <= tl; i += lstep) { const v = 100 * 2 ** i; lt.push([v, v >= 10 ? fmt(Math.round(v * 10) / 10) : String(+v.toPrecision(3))]); }
    hist(k, 250, 370, lstep === 1 ? 'DOUBLING RULER (each mark × 2)' : `DOUBLING RULER (each mark × ${2 ** lstep})`, null, d => (Math.log2(d) < lmin || Math.log2(d) > lmax) ? null : lx(d), lt);
    const medOf = a => (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2;
    if (n) {
      const lv = belts.map(life).sort((a, b) => a - b), mean = lv.reduce((a, b) => a + b, 0) / n, med = medOf(lv);
      const off = lv.filter(d => d > maxDay).length;
      if (off) k.push(T(X1, 58, `${off} belts beyond 800 days →`, C.pink, 13, 'end'));
      k.push(T(X1, 422, `mean ${mean.toFixed(1)} · median ${fmt(Math.round(med * 10) / 10)} days`, C.amber, 14, 'end', 700));
    }
    svg.replaceChildren(...k);
    const lv = belts.map(life).sort((a, b) => a - b);
    const mean = n ? lv.reduce((a, b) => a + b, 0) / n : 0, median = n ? medOf(lv) : 0;
    const exact = 100 * ((f() + 1 / f()) / 2) ** N;
    const dd = x => x >= 10 ? fmt(Math.round(x * 10) / 10) : String(+x.toPrecision(3));   // tiny lives keep their digits
    fbox(box, [
      `life = 100 × ${f()}^(good − bad)`,
      `shortest: 100 ÷ ${f()}^${N} ≈ ${dd(life(0))} days`,
      `longest:  100 × ${f()}^${N} ≈ ${dd(life(N))} days`,
      [`mean of these shocks = ${exact.toFixed(1)} days`, C.amber],
      n ? [`sim (${n} belts): mean ${mean.toFixed(1)}, median ${fmt(Math.round(median * 10) / 10)}`, C.cyan] : ['sim: press “Run 1000 belts”', C.muted]]);
    note.textContent = 'On the doubling ruler, ×2 and ÷2 are equal steps, so the pile is balanced around 100. On the day ruler, the right side stretches.';
    chal.update({ N, f: f(), n, mean, median });
  }
  draw();
}
