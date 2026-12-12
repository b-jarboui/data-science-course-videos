// 7.2.5 Try it: chi-square distributions.
// The learner drags tested batteries on the hours line, sees each standard score squared and stacked as blocks,
// and lets chance test healthy batteries thousands of times: the totals build a bar chart that follows the
// chi-square curve, with the exact tail chance for the learner's own total. A drifted factory shows the trap.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const MU = 20, SD = 2, LO = 10, HI = 30, START = [22, 16, 21], NB = 40, COLS = [C.cyan, C.violet, C.pink, C.amber];
  let xs = START.slice(), drift = false, totals = [], anim = 0;

  const svg = s('svg', { viewBox: '0 0 700 480', style: 'touch-action:pan-y' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const driftBtn = btn('', () => { drift = !drift; clearSims(); draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: square, add, and ask chance'),
    h('p', { class: 'sub' }, 'Healthy batteries last 20 hours on average, with a spread of 2. Drag the tested batteries. Each one’s standard score is squared and stacked. Then let chance test healthy batteries many times.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('+ battery', () => { if (xs.length < 8) { xs.push(snap((drift ? 22 : MU) + randn() * SD)); clearSims(); draw(); } }),
          btn('− battery', () => { if (xs.length > 1) { xs.pop(); clearSims(); draw(); } }),
          btn('New batteries', () => { xs = xs.map(() => snap((drift ? 22 : MU) + randn() * SD)); draw(); })),
        h('div', { class: 'sim-row' },
          btn('Run 1,000 chance tests', run, 'go'),
          driftBtn,
          btn('Start again', () => { xs = START.slice(); drift = false; clearSims(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  // STATS
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const snap = v => Math.max(LO, Math.min(HI, Math.round(v * 2) / 2));
  function lgam(x) {
    const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgam(1 - x);
    x -= 1; let a = c[0]; const t = x + 7.5;
    for (let i = 1; i < 9; i++) a += c[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  function gamP(a, x) {   // regularized lower incomplete gamma
    if (x <= 0) return 0;
    const g = Math.exp(-x + a * Math.log(x) - lgam(a));
    if (x < a + 1) { let ap = a, sum = 1 / a, del = sum; for (let n = 0; n < 500; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-15) break; } return sum * g; }
    const T = 1e-300; let b = x + 1 - a, c = 1 / T, d = 1 / b, f = d;
    for (let i = 1; i < 500; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < T) d = T; c = b + an / c; if (Math.abs(c) < T) c = T; d = 1 / d; const del = d * c; f *= del; if (Math.abs(del - 1) < 1e-15) break; }
    return 1 - g * f;
  }
  const chiUp = (x, k) => 1 - gamP(k / 2, x / 2);               // exact chance of a total this big or bigger
  const chiPdf = (x, k) => x <= 0 ? 0 : Math.exp((k / 2 - 1) * Math.log(x) - x / 2 - (k / 2) * Math.log(2) - lgam(k / 2));
  function chiCrit(k) { let lo = 0, hi = 200; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (chiUp(m, k) > 0.05) lo = m; else hi = m; } return (lo + hi) / 2; }
  const fmtp = p => p < 0.001 ? '< 0.001' : '= ' + (p.toFixed(3) === '0.050' ? p.toFixed(4) : p.toFixed(3));   // includes the sign: 'p < 0.001' or 'p = 0.035'
  // scores are multiples of 0.25 and squares multiples of 0.0625, so 4 decimals (zeros trimmed) are exact and add up
  const f2 = v => (v < 0 ? '−' : '') + Math.abs(v).toFixed(4).replace(/0+$/, '').replace(/\.$/, '');
  const hrs = v => Number.isInteger(v) ? String(v) : v.toFixed(1);

  function clearSims() { cancelAnimationFrame(anim); totals = []; }
  function run() {
    cancelAnimationFrame(anim);
    const k = xs.length, mu = drift ? 22 : MU;
    let left = 1000;
    const step = () => {
      for (let i = 0; i < 40 && left > 0; i++, left--) {
        let t = 0; for (let j = 0; j < k; j++) { const z = (mu + SD * randn() - MU) / SD; t += z * z; }
        totals.push(t);
      }
      draw();
      if (left > 0) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  function stats() {
    const k = xs.length, z = xs.map(v => (v - MU) / SD), sq = z.map(v => v * v), total = sq.reduce((p, q) => p + q, 0);
    const n = totals.length, avg = n ? totals.reduce((p, q) => p + q, 0) / n : null, big = totals.filter(t => t >= total).length;
    return { k, z, sq, total, p: chiUp(total, k), crit: chiCrit(k), n, avg, big, drift };
  }

  const chal = challenges(ch, [
    { text: 'Run at least 1,000 chance tests with 3 healthy batteries. Is the average total near 3?',
      check: st => st.k === 3 && !st.drift && st.n >= 1000,
      why: 'Yes: each squared score adds about 1 on average, so 3 pieces give about 3.' },
    { text: 'With 3 batteries, drag them until the total passes the 5% cut-off (p below 0.05).',
      check: st => st.k === 3 && st.p < 0.05,
      why: 'Right: a total above about 7.8 happens less than 5 times in 100 for healthy batteries.' },
    { text: 'Use 6 batteries and run 1,000 chance tests. Where is the hump now?',
      check: st => st.k === 6 && !st.drift && st.n >= 1000,
      why: 'The average moves to about 6, one per piece, and the hump moves right and becomes more even.' },
    { text: 'The trap: switch to the drifted factory and run 1,000 tests. Does the curve still fit the bars?',
      check: st => st.drift && st.n >= 1000,
      why: 'No: the bars sit far right of the curve. With the wrong true mean, the total is not chi-square any more.' },
  ]);

  // GEOMETRY (phone: a narrower drawing keeps the labels big)
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 22, X1 = VW - 22, AY = 110, BY = 186, HB = 420, HH = 150;
  svg.setAttribute('viewBox', `0 0 ${VW} ${Math.round(HB + 54 * F)}`);
  const hx = v => X0 + (v - LO) / (HI - LO) * (X1 - X0);
  const mono = { 'font-family': 'Consolas, monospace', 'text-anchor': 'middle' };

  // drag a battery along the hours line
  let drag = -1;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (p.y > AY + 12) return;
    let best = -1, bd = 30;
    xs.forEach((v, i) => { const d = Math.abs(hx(v) - p.x); if (d < bd) { bd = d; best = i; } });
    if (best < 0) return;
    drag = best; svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', e => { if (drag < 0) return; const v = snap(LO + (toSvg(e).x - X0) / (X1 - X0) * (HI - LO)); if (v !== xs[drag]) { xs[drag] = v; draw(); } });
  const stop = () => { drag = -1; };
  svg.addEventListener('pointerup', stop); svg.addEventListener('pointercancel', stop);

  function draw() {
    const st = stats(), k = [], R = 8 * F;
    driftBtn.textContent = drift ? 'True mean: 22 (drifted)' : 'True mean: 20 (healthy)';
    driftBtn.className = 'sim-btn ' + (drift ? 'ghost' : '');
    // axis grows for the drifted factory (totals average about 2k) and for a big total of your own
    const XMAX = 2 * Math.ceil(Math.max(2.4 * st.k + 8 + (drift ? 2 * st.k : 0), st.total + 2) / 2), cx = v => X0 + Math.min(v, XMAX) / XMAX * (X1 - X0);

    // hours line: healthy mean and steps of 2 hours
    k.push(s('text', { x: X0, y: 22, fill: C.ink, 'font-size': 14 * F }, 'Tested batteries (hours) · drag the dots'));
    k.push(s('line', { x1: X0, x2: X1, y1: AY, y2: AY, stroke: C.muted, 'stroke-width': 2 }));
    for (let v = LO; v <= HI; v += 2) k.push(s('line', { x1: hx(v), x2: hx(v), y1: AY, y2: AY + 5, stroke: C.muted }));
    for (let v = 12; v <= 28; v += 4) k.push(s('text', { x: hx(v), y: AY + 20 * F, fill: v === MU ? C.amber : C.muted, 'font-size': 13 * F, ...mono }, v));
    k.push(s('line', { x1: hx(MU), x2: hx(MU), y1: AY, y2: 40 + 6 * F, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '6 5' }),
      s('text', { x: hx(MU), y: 34 + 6 * F, fill: C.amber, 'font-size': 13 * F, ...mono }, 'healthy mean'));
    const seen = {}, tall = Math.max(...xs.map(v => xs.filter(w => w === v).length));
    const step = Math.min(2 * R + 2, (AY - 56 - 2 * R) / Math.max(1, tall - 1));   // tall stacks squeeze, so they stay on screen
    xs.forEach((v, i) => {
      const j = seen[v] = (seen[v] || 0) + 1;
      k.push(s('circle', { cx: hx(v), cy: AY - R - 2 - (j - 1) * step, r: R, fill: COLS[i % 4], stroke: i === drag ? C.ink : 'none', 'stroke-width': 2 }));
    });

    // the squared scores, stacked as blocks on the same scale as the bar chart
    k.push(s('text', { x: X0, y: BY - 10, fill: C.ink, 'font-size': 14 * F }, `squares stacked: total = ${f2(st.total)}`));
    let x0 = 0;
    st.sq.forEach((q, i) => {
      const a = cx(x0), b = cx(x0 + q); x0 += q;
      if (b - a > 0.5) k.push(s('rect', { x: a, y: BY, width: b - a, height: 26, fill: COLS[i % 4], 'fill-opacity': .85, stroke: C.card, 'stroke-width': 1.5 }));
      if (b - a > (f2(q).length * 7.5 + 8) * F) k.push(s('text', { x: (a + b) / 2, y: BY + 18, fill: '#06202a', 'font-size': 12 * F, 'font-weight': 700, ...mono }, f2(q)));
    });
    k.push(s('line', { x1: cx(st.total), x2: cx(st.total), y1: BY, y2: HB, stroke: C.green, 'stroke-width': 2.5 }));

    // bar chart of chance totals, with the chi-square curve
    const bw = XMAX / NB, bins = new Array(NB).fill(0);
    totals.forEach(t => { if (t < XMAX) bins[Math.floor(t / bw)]++; });
    let ymax = 0; for (let i = 1; i <= 200; i++) ymax = Math.max(ymax, chiPdf(XMAX * i / 200, st.k));
    const dens = bins.map(b => st.n ? b / (st.n * bw) : 0); ymax = Math.max(ymax, ...dens) * 1.08;
    const yy = d => HB - Math.min(HH, d / ymax * HH);
    dens.forEach((d, i) => { if (d > 0) k.push(s('rect', { x: cx(i * bw) + 0.5, y: yy(d), width: cx(bw) - X0 - 1, height: HB - yy(d), fill: C.cyan, 'fill-opacity': .45 })); });
    let path = '', tail = `M${cx(Math.min(st.total, XMAX))},${HB}`;
    for (let i = 0; i <= 200; i++) {
      const v = Math.max(1e-3, XMAX * i / 200), y = yy(chiPdf(v, st.k));
      path += (i ? ' L' : 'M') + `${cx(v).toFixed(1)},${y.toFixed(1)}`;
      if (v >= st.total) tail += ` L${cx(v).toFixed(1)},${y.toFixed(1)}`;
    }
    if (st.total < XMAX) k.push(s('path', { d: tail + ` L${X1},${HB} Z`, fill: C.violet, 'fill-opacity': .6 }));
    k.push(s('path', { d: path, fill: 'none', stroke: C.amber, 'stroke-width': 2.5 }),
      s('line', { x1: X0, x2: X1, y1: HB, y2: HB, stroke: C.muted, 'stroke-width': 2 }));
    const tstep = XMAX <= 16 ? 2 : XMAX <= 40 ? 4 : XMAX <= 100 ? 10 : 20;
    for (let v = 0; v <= XMAX; v += tstep) k.push(s('text', { x: cx(v), y: HB + 18 * F, fill: C.muted, 'font-size': 13 * F, ...mono }, v));
    if (st.crit < XMAX) k.push(s('line', { x1: cx(st.crit), x2: cx(st.crit), y1: HB, y2: HB - HH * 0.6, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '6 5' }),
      s('text', { x: Math.min(X1 - 40 * F, cx(st.crit)), y: HB - HH * 0.6 - 6, fill: C.amber, 'font-size': 13 * F, 'font-weight': 700, stroke: C.card, 'stroke-width': 5, 'paint-order': 'stroke', ...mono }, `5%: ${st.crit.toFixed(2)}`));
    k.push(s('text', { x: X1, y: HB - HH - 10, fill: C.cyan, 'font-size': 13 * F, 'text-anchor': 'end' },
      st.n ? `${st.n} chance totals` : 'Press “Run 1,000 chance tests”'));
    k.push(s('text', { x: (X0 + X1) / 2, y: HB + 42 * F, fill: C.muted, 'font-size': 12 * F, 'text-anchor': 'middle' }, `amber curve: chi-square, df = ${st.k} · violet: p`));
    svg.replaceChildren(...k);

    fbox(box, [
      `z = (hours − 20) ÷ 2: ${st.z.map(f2).join(', ')}`,
      `squares: ${st.sq.map(q => f2(q)).join(' + ')}`,
      [`total = ${f2(st.total)} · df = ${st.k} pieces`, C.green],
      [`p (a total this big) ${fmtp(st.p)}`, C.violet],
      `5% cut-off = ${st.crit.toFixed(2)} → ${st.p < 0.05 ? 'unusual for healthy batteries' : 'looks normal for a healthy batch'}`,
      [st.n ? `chance: ${st.big} of ${st.n} totals ≥ yours (${(100 * st.big / st.n).toFixed(1)}%) · average ${st.avg.toFixed(2)}` : 'chance: no totals yet', C.cyan]]);
    note.textContent = st.drift ? 'Drifted factory: batteries really average 22, but we still score them against 20. The totals no longer follow the curve.'
      : `Each healthy square adds about 1 on average, so the totals average about ${st.k}. Nothing falls left of zero, and the tail stretches right.`;
    chal.update(st);
  }
  draw();
  return () => cancelAnimationFrame(anim);
}
