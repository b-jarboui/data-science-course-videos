// 7.3.2 Try it: two-proportion z-test.
// The learner sets the size and resolved count of two groups (old and new script), sees the two rates,
// the pooled rate, the pooled standard error, z and the two-sided p-value on the bell curve, and can run
// many trials with two equal scripts to watch the gaps bounce around zero.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  let n1 = 100, x1 = 45, n2 = 100, x2 = 60, bins = null, runs = 0, hits = 0, out196 = 0, anim = 0;

  const svg = s('svg', { viewBox: '0 0 700 440' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lab = () => h('span', { class: 'sim-note', style: { margin: 0, minWidth: '5.5rem' } });
  const range = (min, max, step, val, aria, fn) => h('input', { type: 'range', min, max, step, value: val, 'aria-label': aria, style: { flex: '1 1 9rem' }, oninput: fn });
  const n1In = range(10, 200, 10, n1, 'Old script tickets', () => { n1 = +n1In.value; x1In.max = n1; x1 = Math.min(x1, n1); x1In.value = x1; changed(); });
  const x1In = range(0, n1, 1, x1, 'Old script resolved', () => { x1 = +x1In.value; changed(); });
  const n2In = range(10, 200, 10, n2, 'New script tickets', () => { n2 = +n2In.value; x2In.max = n2; x2 = Math.min(x2, n2); x2In.value = x2; changed(); });
  const x2In = range(0, n2, 1, x2, 'New script resolved', () => { x2 = +x2In.value; changed(); });
  const L = [lab(), lab(), lab(), lab()];
  const row = (t, inp, l, col) => h('div', { class: 'sim-row' }, h('span', { style: { color: col, minWidth: '7.5rem' } }, t), inp, l);
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: compare two shares with z'),
    h('p', { class: 'sub' }, 'Old script (amber) and new script (cyan) each answer their own group of tickets. Change the groups and watch the gap, the pooled rate, the typical luck wobble (standard error) and z.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        row('Old: tickets', n1In, L[0], C.amber), row('Old: resolved', x1In, L[1], C.amber),
        row('New: tickets', n2In, L[2], C.cyan), row('New: resolved', x2In, L[3], C.cyan),
        h('div', { class: 'sim-row' },
          btn('Run 1,000 equal-script trials', () => animate(1000), 'go'),
          btn('New data (random)', fresh),
          btn('Start again', reset))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  // normal curve (erfc accurate to about 1 part in 10 million)
  function erfc(x) {
    const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
    const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  }
  const Phi = x => 0.5 * erfc(-x / Math.SQRT2);
  const phi = x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
  function stats(a, m, b, k) {
    const p1 = a / m, p2 = b / k, pp = (a + b) / (m + k), se = Math.sqrt(pp * (1 - pp) * (1 / m + 1 / k));
    const z = se > 0 ? (p2 - p1) / se : 0;
    return { p1, p2, pp, se, z, p: se > 0 ? Math.min(1, 2 * Phi(-Math.abs(z))) : 1 };
  }
  const pc = x => (x * 100).toFixed(1).replace(/\.0$/, '') + '%';
  const fp = p => p < 0.001 ? '< 0.001' : p.toFixed(3) === '0.050' ? p.toFixed(4) : p.toFixed(3);
  const sg = v => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2);

  const chal = challenges(ch, [
    { text: 'The lesson example is set (45 of 100 against 60 of 100). Now give each group only 40 tickets, with 18 and 24 resolved: still 45% and 60%. Is p still below 0.05?',
      check: st => st.n1 === 40 && st.n2 === 40 && st.x1 === 18 && st.x2 === 24,
      why: 'No: z ≈ 1.34 and p ≈ 0.18. The same 15-point gap, but with fewer tickets the luck wobble grows to about 11 points.' },
    { text: 'Give the two scripts exactly the same rate (any group sizes, but not 0% or 100%). What are the gap and z?',
      check: st => st.x1 * st.n2 === st.x2 * st.n1 && st.se > 0,
      why: 'Both are zero: no gap means no evidence of a difference, whatever the sizes.' },
    { text: 'Keep 45 of 100 for the old script and 100 new tickets. Find the smallest new resolved count above 45 with p below 0.05.',
      check: st => st.n1 === 100 && st.x1 === 45 && st.n2 === 100 && st.x2 === 59,
      why: '59: z ≈ 1.98, p ≈ 0.048. With 58, z ≈ 1.84 and p ≈ 0.066, just above the line.' },
    { text: 'Press “Run 1,000 equal-script trials”. About what share of the luck gaps lands beyond ±1.96?',
      check: st => st.runs >= 1000,
      why: 'About 5 in 100: with two equal scripts, z still lands beyond ±1.96 by luck about 5% of the time. That is the 5% line.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  svg.setAttribute('viewBox', `0 0 ${VW} 440`);
  const X0 = 20, X1 = VW - 20, CT = 210, CB = 370, ZM = 4;
  const zx = z => X0 + (Math.max(-ZM, Math.min(ZM, z)) + ZM) / (2 * ZM) * (X1 - X0);
  const sans = 'Segoe UI, Arial, sans-serif', mono = 'Consolas, monospace';

  // binomial draw by counting coins (groups are at most 200)
  const binom = (m, p) => { let c = 0; for (let i = 0; i < m; i++) if (Math.random() < p) c++; return c; };
  function clearSims() { cancelAnimationFrame(anim); bins = null; runs = 0; hits = 0; out196 = 0; }
  function changed() { clearSims(); draw(); }
  function animate(total) {
    cancelAnimationFrame(anim);
    const st = stats(x1, n1, x2, n2); if (st.se === 0) return;
    if (!bins) bins = new Array(32).fill(0);
    let left = total;
    const step = () => {
      const m = Math.min(25, left);
      for (let i = 0; i < m; i++) {
        const t = stats(binom(n1, st.pp), n1, binom(n2, st.pp), n2);
        runs++; if (Math.abs(t.z) >= Math.abs(st.z) - 1e-9) hits++; if (Math.abs(t.z) > 1.96) out196++;
        const b = Math.floor((t.z + ZM) / 0.25); if (b >= 0 && b < 32) bins[b]++;
      }
      left -= m; draw();
      if (left > 0) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  function setAll(a, m, b, k) {
    n1 = m; n2 = k; x1 = a; x2 = b;
    n1In.value = m; n2In.value = k; x1In.max = m; x2In.max = k; x1In.value = a; x2In.value = b; changed();
  }
  function fresh() {
    const m = 10 * (3 + Math.floor(Math.random() * 18)), k = 10 * (3 + Math.floor(Math.random() * 18));
    const base = 0.3 + Math.random() * 0.4, lift = (Math.random() - 0.3) * 0.25;
    setAll(binom(m, base), m, binom(k, Math.min(0.95, Math.max(0.05, base + lift))), k);
  }
  function reset() { setAll(45, 100, 60, 100); }

  function draw() {
    const st = stats(x1, n1, x2, n2), out = [];
    // the two rates as bars on one 0-100% scale
    const BX0 = X0, BX1 = X1, bx = r => BX0 + r * (BX1 - BX0);
    [[st.p1, `Old: ${x1} of ${n1} = ${pc(st.p1)}`, C.amber, 38], [st.p2, `New: ${x2} of ${n2} = ${pc(st.p2)}`, C.cyan, 98]].forEach(([r, t, col, y]) => {
      out.push(s('text', { x: X0, y, fill: col, 'font-size': 14 * F, 'font-weight': 700, 'font-family': sans }, t));
      out.push(s('rect', { x: BX0, y: y + 8, width: BX1 - BX0, height: 18, rx: 4, fill: C.bg, stroke: C.line }));
      out.push(s('rect', { x: BX0, y: y + 8, width: Math.max(0, bx(r) - BX0), height: 18, rx: 4, fill: col, 'fill-opacity': 0.85 }));
    });
    out.push(s('line', { x1: bx(st.pp), x2: bx(st.pp), y1: 42, y2: 132, stroke: C.ink, 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
    out.push(s('text', { x: Math.min(X1, Math.max(X0, bx(st.pp))), y: 152, fill: C.ink, 'font-size': 13 * F, 'font-family': sans, 'text-anchor': st.pp < 0.25 ? 'start' : st.pp > 0.75 ? 'end' : 'middle' }, `pooled rate ${pc(st.pp)}`));

    // the bell curve of z for two equal scripts
    const ymax = 0.45, cy = d => CB - d / ymax * (CB - CT);
    out.push(s('text', { x: X0, y: CT - 22, fill: C.muted, 'font-size': 12 * F, 'font-family': sans }, 'Where z lands by luck when both scripts are equal'));
    const az = Math.abs(st.z), pts = [], tailL = [], tailR = [];
    for (let i = 0; i <= 160; i++) {
      const z = -ZM + i * 0.05, P = `${zx(z)},${cy(phi(z))}`; pts.push(P);
      if (st.se > 0 && z <= -az + 1e-9) tailL.push(P);
      if (st.se > 0 && z >= az - 1e-9) tailR.push(P);
    }
    if (tailL.length > 1) out.push(s('polygon', { points: `${zx(-ZM)},${CB} ${tailL.join(' ')} ${zx(-az)},${CB}`, fill: C.pink, 'fill-opacity': 0.55 }));
    if (tailR.length > 1) out.push(s('polygon', { points: `${zx(az)},${CB} ${tailR.join(' ')} ${zx(ZM)},${CB}`, fill: C.pink, 'fill-opacity': 0.55 }));
    if (bins && runs) bins.forEach((c, i) => {
      const d = c / runs / 0.25; if (!c) return;
      out.push(s('rect', { x: zx(-ZM + i * 0.25), y: cy(Math.min(ymax, d)), width: zx(0.25) - zx(0), height: CB - cy(Math.min(ymax, d)), fill: 'none', stroke: C.amber, 'stroke-width': 1.5 }));
    });
    out.push(s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }));
    out.push(s('line', { x1: X0, x2: X1, y1: CB, y2: CB, stroke: C.line }));
    [-4, -2, 0, 2, 4].forEach(z => out.push(s('text', { x: zx(z), y: CB + 18 * F, fill: C.muted, 'font-size': 12 * F, 'font-family': mono, 'text-anchor': z === -4 ? 'start' : z === 4 ? 'end' : 'middle' }, z === 0 ? '0' : sg(z).replace('.00', ''))));
    [-1.96, 1.96].forEach(z => out.push(s('line', { x1: zx(z), x2: zx(z), y1: CT, y2: CB, stroke: C.muted, 'stroke-dasharray': '3 4' })));
    if (st.se > 0) {
      const mx = zx(st.z);
      out.push(s('line', { x1: mx, x2: mx, y1: CT, y2: CB, stroke: C.pink, 'stroke-width': 3 }));
      out.push(s('text', { x: Math.min(X1, Math.max(X0, mx)), y: CT - 6, fill: C.pink, 'font-size': 13 * F, 'font-weight': 700, 'font-family': mono, 'text-anchor': mx < X0 + 70 ? 'start' : mx > X1 - 70 ? 'end' : 'middle', dy: '-0.1em' },
        `z = ${sg(st.z)}` + (az > ZM ? (st.z > 0 ? ' →' : ' ←') : '')));
    }
    out.push(s('text', { x: X1, y: CB + 42 * F, fill: C.muted, 'font-size': 12 * F, 'font-family': sans, 'text-anchor': 'end' }, 'dashed lines: ±1.96'));
    if (bins && runs) out.push(s('text', { x: X0, y: CB + 42 * F, fill: C.amber, 'font-size': 12 * F, 'font-family': sans }, 'amber: luck trials'));
    svg.replaceChildren(...out);

    const gap = (st.p2 - st.p1) * 100, lines = [
      `gap = ${pc(st.p2)} − ${pc(st.p1)} = ${sg(gap)} points`,
      `pooled = ${x1 + x2} / ${n1 + n2} = ${pc(st.pp)}`,
      `SE = √(${st.pp.toFixed(3)}×${(1 - st.pp).toFixed(3)}×(1/${n1}+1/${n2}))`,
      `   = ${(st.se * 100).toFixed(2)} points`,
    ];
    if (st.se > 0) lines.push([`z = ${sg(gap)} / ${(st.se * 100).toFixed(2)} = ${sg(st.z)}`, C.ink], [`p (either way) = ${fp(st.p)}`, C.pink]);
    else lines.push(['z cannot be found: no luck wobble', C.pink]);
    if (runs) lines.push([`luck trials: ${hits} of ${runs.toLocaleString('en-US')} as far out as yours (${(hits / runs).toFixed(3)})`, C.amber],
      [`             ${out196} beyond ±1.96 (${(out196 / runs).toFixed(3)})`, C.amber]);
    else lines.push(['luck trials: none yet', C.muted]);
    fbox(box, lines);
    const small = Math.min(n1 * st.pp, n1 * (1 - st.pp), n2 * st.pp, n2 * (1 - st.pp)) < 5;
    note.textContent = st.se === 0 ? 'All tickets resolved, or none: both groups agree completely, so there is nothing to test.'
      : (st.p < 0.05 ? 'p is below 0.05: a gap this big is rare for two equal scripts, so we reject the claim of no difference.' : 'p is not below 0.05: two equal scripts often give a gap like this, so there is not enough evidence to reject the claim of no difference.')
        + (small ? ' Careful: fewer than about 5 expected resolved or not resolved in a group, so the bell curve is a poor guide here.' : '');
    L[0].textContent = `${n1} tickets`; L[1].textContent = `${x1} resolved`; L[2].textContent = `${n2} tickets`; L[3].textContent = `${x2} resolved`;
    chal.update({ n1, x1, n2, x2, se: st.se, runs });
  }
  reset();
  return () => cancelAnimationFrame(anim);
}
