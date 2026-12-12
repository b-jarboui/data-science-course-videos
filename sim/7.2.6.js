// 7.2.6 Try it: the F distribution.
// Two batches on one hours line. The learner drags dots, changes sizes and spreads, and sees the ratio of the
// two variances. Chance then draws thousands of pairs of batches with the same true spread: their ratios build
// a bar chart that follows the F curve, with the exact tail chance and 5% cut-off for the learner's ratio.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const A0 = [15, 17, 17, 19], C0 = [20, 22, 24, 26], LO = 8, HI = 32, XMAX = 10, NB = 50;
  let g = { A: A0.slice(), C: C0.slice() }, ratios = [], anim = 0;

  const svg = s('svg', { viewBox: '0 0 700 530', style: 'touch-action:pan-y' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const rowFor = key => h('div', { class: 'sim-row', style: { alignItems: 'center' } },
    h('span', { style: { color: key === 'A' ? C.cyan : C.pink, fontWeight: 700, minWidth: '4.5rem' } }, `Batch ${key}`),
    btn('+ battery', () => { const a = g[key]; if (a.length < 12) { a.push(snap(mean(a) + randn() * Math.max(1, Math.sqrt(vari(a))))); clearSims(); draw(); } }),
    btn('− battery', () => { if (g[key].length > 2) { g[key].pop(); clearSims(); draw(); } }),
    btn('wider', () => scale(key, 1.25)),
    btn('narrower', () => scale(key, 0.8)));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: divide one spread by another'),
    h('p', { class: 'sub' }, 'F = batch C’s variance ÷ batch A’s variance. Drag the dots or change each batch. Then let chance draw many pairs of batches with exactly the same true spread.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, rowFor('A'), rowFor('C'),
        h('div', { class: 'sim-row' },
          btn('Run 1,000 equal-spread pairs', run, 'go'),
          btn('New data', newData),
          btn('Start again', () => { g = { A: A0.slice(), C: C0.slice() }; clearSims(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  // STATS
  const mean = a => a.reduce((p, q) => p + q, 0) / a.length;
  const vari = a => { if (a.every(v => v === a[0])) return 0; const m = mean(a); return a.reduce((p, q) => p + (q - m) ** 2, 0) / (a.length - 1); };
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const snap = v => Math.max(LO, Math.min(HI, Math.round(v * 10) / 10));
  function scale(key, f) { const m = mean(g[key]); g[key] = g[key].map(v => snap(m + (v - m) * f)); draw(); }
  function lgam(x) {
    const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgam(1 - x);
    x -= 1; let a = c[0]; const t = x + 7.5;
    for (let i = 1; i < 9; i++) a += c[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  function bcf(a, b, x) {
    const T = 1e-300; let c = 1, d = 1 - (a + b) * x / (a + 1); if (Math.abs(d) < T) d = T; d = 1 / d; let f = d;
    for (let m = 1; m <= 400; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((a - 1 + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < T) d = T; c = 1 + aa / c; if (Math.abs(c) < T) c = T; d = 1 / d; f *= d * c;
      aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + 1 + m2));
      d = 1 + aa * d; if (Math.abs(d) < T) d = T; c = 1 + aa / c; if (Math.abs(c) < T) c = T; d = 1 / d;
      const del = d * c; f *= del; if (Math.abs(del - 1) < 1e-15) break;
    }
    return f;
  }
  function ibeta(x, a, b) {   // regularized incomplete beta
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(lgam(a + b) - lgam(a) - lgam(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * bcf(a, b, x) / a : 1 - bt * bcf(b, a, 1 - x) / b;
  }
  const fUp = (f, a, b) => f <= 0 ? 1 : ibeta(b / (b + a * f), b / 2, a / 2);   // exact chance of a ratio this big or bigger
  const fPdf = (f, a, b) => f <= 0 ? 0 : Math.exp(0.5 * (a * Math.log(a * f) + b * Math.log(b) - (a + b) * Math.log(a * f + b)) - Math.log(f) - (lgam(a / 2) + lgam(b / 2) - lgam((a + b) / 2)));
  function fCrit(a, b) { let lo = 0, hi = 1e4; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (fUp(m, a, b) > 0.05) lo = m; else hi = m; } return (lo + hi) / 2; }
  const fmtp = p => p < 0.001 ? '< 0.001' : '= ' + (p.toFixed(3) === '0.050' ? p.toFixed(4) : p.toFixed(3));   // includes the sign: 'p < 0.001' or 'p = 0.035'

  function clearSims() { cancelAnimationFrame(anim); ratios = []; }
  function newData() {
    const mA = 15 + Math.random() * 4, mC = mA + 2 + Math.random() * 5, sA = 0.8 + Math.random() * 1.5, sC = 0.8 + Math.random() * 2.5;
    g = { A: g.A.map(() => snap(Math.round((mA + randn() * sA) * 2) / 2)), C: g.C.map(() => snap(Math.round((mC + randn() * sC) * 2) / 2)) };
    draw();
  }
  function run() {
    cancelAnimationFrame(anim);
    const nA = g.A.length, nC = g.C.length;
    let left = 1000;
    const step = () => {
      for (let i = 0; i < 40 && left > 0; i++, left--) {
        const a = Array.from({ length: nA }, randn), c = Array.from({ length: nC }, randn);
        ratios.push(vari(c) / vari(a));
      }
      draw();
      if (left > 0) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  function stats() {
    const nA = g.A.length, nC = g.C.length, vA = vari(g.A), vC = vari(g.C), d1 = nC - 1, d2 = nA - 1;
    const F = vA > 0 ? vC / vA : null, n = ratios.length;
    return { nA, nC, vA, vC, d1, d2, F, p: F == null ? null : fUp(F, d1, d2), crit: fCrit(d1, d2), n,
      big: F == null ? 0 : ratios.filter(r => r >= F).length, over: ratios.filter(r => r >= XMAX).length };
  }

  const chal = challenges(ch, [
    { text: 'With 4 batteries in each batch and F = 2.5, run 1,000 equal-spread pairs. How often is the ratio 2.5 or more?',
      check: st => st.nA === 4 && st.nC === 4 && st.n >= 1000 && st.F != null && Math.abs(st.F - 2.5) < 0.01,
      why: 'About 24 times in 100: a ratio of 2.5 is quite ordinary for groups of four.' },
    { text: 'Make batch C narrower than batch A, so the ratio falls below 1.',
      check: st => st.F != null && st.F < 1,
      why: 'Right: below 1 means the top spread is smaller. Ratios can sit between 0 and 1, but never below 0.' },
    { text: 'Give both batches 10 batteries and run 1,000 pairs. Does the 5% cut-off move closer to 1?',
      check: st => st.nA === 10 && st.nC === 10 && st.n >= 1000,
      why: 'Yes: with 9 and 9 degrees of freedom the cut-off is about 3.18, not 9.28. Bigger groups give steadier spreads.' },
    { text: 'Make the ratio pass the 5% cut-off, so p is below 0.05.',
      check: st => st.p != null && st.p < 0.05,
      why: 'Now batch C really looks wider than batch A: chance gives a ratio this big less than 5 times in 100.' },
  ]);

  // GEOMETRY (phone: a narrower drawing keeps the labels big)
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 22, X1 = VW - 22, LA = 110, LC = 210, HB = 470, HH = 150;
  svg.setAttribute('viewBox', `0 0 ${VW} ${Math.round(HB + 54 * F)}`);
  const hx = v => X0 + (v - LO) / (HI - LO) * (X1 - X0);
  const cx = v => X0 + Math.min(v, XMAX) / XMAX * (X1 - X0);
  const mono = { 'font-family': 'Consolas, monospace', 'text-anchor': 'middle' };

  // drag a battery along its lane
  let drag = null;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (p.y > LC + 12) return;
    const key = p.y < (LA + LC) / 2 + 8 ? 'A' : 'C';
    let best = -1, bd = 30;
    g[key].forEach((v, i) => { const d = Math.abs(hx(v) - p.x); if (d < bd) { bd = d; best = i; } });
    if (best < 0) return;
    drag = { key, i: best }; svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return;
    const v = Math.max(LO, Math.min(HI, Math.round((LO + (toSvg(e).x - X0) / (X1 - X0) * (HI - LO)) * 2) / 2));
    if (v !== g[drag.key][drag.i]) { g[drag.key][drag.i] = v; draw(); }
  });
  const stop = () => { drag = null; };
  svg.addEventListener('pointerup', stop); svg.addEventListener('pointercancel', stop);

  function draw() {
    const st = stats(), k = [], R = 8 * F;
    k.push(s('text', { x: X0, y: 22, fill: C.ink, 'font-size': 14 * F }, 'Battery life (hours) · drag the dots'));
    [['A', LA, C.cyan, st.vA], ['C', LC, C.pink, st.vC]].forEach(([key, y, col, v]) => {
      const m = mean(g[key]);
      k.push(s('line', { x1: X0, x2: X1, y1: y, y2: y, stroke: key === 'C' ? C.muted : C.line, 'stroke-width': 2 }),
        s('text', { x: X0, y: y - 56 * F + 12, fill: col, 'font-size': 14 * F, 'font-weight': 700, 'font-family': 'Consolas, monospace' }, `batch ${key} · variance ${v.toFixed(2)}`));
      const seen = {}, tall = Math.max(...g[key].map(x => g[key].filter(w => w === x).length));
      const step = Math.min(2 * R + 2, Math.max(4, (44 * F - 2 * R - 6) / Math.max(1, tall - 1)));   // tall stacks squeeze, so they stay in their lane
      g[key].forEach((x, i) => {
        const j = seen[x] = (seen[x] || 0) + 1;
        k.push(s('line', { x1: hx(m), x2: hx(x), y1: y + 6, y2: y + 6, stroke: col, 'stroke-width': 2, 'stroke-opacity': .5 }),
          s('circle', { cx: hx(x), cy: y - R - 2 - (j - 1) * step, r: R, fill: col,
            stroke: drag && drag.key === key && drag.i === i ? C.ink : 'none', 'stroke-width': 2 }));
      });
    });
    for (let v = LO; v <= HI; v += 4) k.push(s('text', { x: hx(v), y: LC + 20 * F, fill: C.muted, 'font-size': 13 * F, ...mono }, v));

    // bar chart of chance ratios, with the F curve
    k.push(s('text', { x: X0, y: HB - HH - 46, fill: C.ink, 'font-size': 14 * F, 'font-weight': 700, 'font-family': 'Consolas, monospace' },
      st.F == null ? 'F: batch A has spread 0' : `F = ${st.vC.toFixed(2)} ÷ ${st.vA.toFixed(2)} = ${st.F.toFixed(2)}`));
    const bw = XMAX / NB, bins = new Array(NB).fill(0);
    ratios.forEach(r => { if (r < XMAX) bins[Math.floor(r / bw)]++; });
    let ymax = 0; for (let i = 2; i <= 200; i++) ymax = Math.max(ymax, fPdf(XMAX * i / 200, st.d1, st.d2));
    const dens = bins.map(b => st.n ? b / (st.n * bw) : 0); ymax = Math.max(ymax, ...dens) * 1.08;
    const yy = d => HB - Math.min(HH, d / ymax * HH);
    dens.forEach((d, i) => { if (d > 0) k.push(s('rect', { x: cx(i * bw) + 0.5, y: yy(d), width: cx(bw) - X0 - 1, height: HB - yy(d), fill: C.cyan, 'fill-opacity': .45 })); });
    let path = '', tail = st.F == null ? '' : `M${cx(st.F)},${HB}`;
    for (let i = 0; i <= 200; i++) {
      const v = Math.max(1e-3, XMAX * i / 200), y = yy(fPdf(v, st.d1, st.d2));
      path += (i ? ' L' : 'M') + `${cx(v).toFixed(1)},${y.toFixed(1)}`;
      if (st.F != null && v >= st.F) tail += ` L${cx(v).toFixed(1)},${y.toFixed(1)}`;
    }
    if (st.F != null && st.F < XMAX) k.push(s('path', { d: tail + ` L${X1},${HB} Z`, fill: C.violet, 'fill-opacity': .6 }));
    k.push(s('path', { d: path, fill: 'none', stroke: C.amber, 'stroke-width': 2.5 }),
      s('line', { x1: X0, x2: X1, y1: HB, y2: HB, stroke: C.muted, 'stroke-width': 2 }),
      s('line', { x1: cx(1), x2: cx(1), y1: HB, y2: HB - HH, stroke: C.muted, 'stroke-dasharray': '3 4' }));
    for (let v = 0; v <= XMAX; v += 1) k.push(s('text', { x: cx(v), y: HB + 18 * F, fill: C.muted, 'font-size': 13 * F, ...mono }, v === XMAX ? '10+' : v));
    if (st.F != null) {
      const top = HB - HH * 0.85;
      k.push(s('line', { x1: cx(st.F), x2: cx(st.F), y1: HB, y2: top, stroke: C.green, 'stroke-width': 3 }),
        s('text', { x: Math.max(X0 + 45 * F, Math.min(X1 - 45 * F, cx(st.F))), y: top - 6, fill: C.green, 'font-size': 14 * F, 'font-weight': 700, stroke: C.card, 'stroke-width': 5, 'paint-order': 'stroke', ...mono },
          `F ${st.F.toFixed(2)}` + (st.F > XMAX ? ' →' : '')));
    }
    const cy = HB - HH * 0.45;
    if (st.crit < XMAX) k.push(s('line', { x1: cx(st.crit), x2: cx(st.crit), y1: HB, y2: cy, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '6 5' }),
      s('text', { x: Math.min(X1 - 40 * F, cx(st.crit)), y: cy - 6, fill: C.amber, 'font-size': 13 * F, 'font-weight': 700, stroke: C.card, 'stroke-width': 5, 'paint-order': 'stroke', ...mono }, `5%: ${st.crit.toFixed(2)}`));
    k.push(s('text', { x: X1, y: HB - HH - 18, fill: C.cyan, 'font-size': 13 * F, 'text-anchor': 'end' },
      st.n ? `${st.n} chance ratios` : 'Press “Run 1,000 equal-spread pairs”'));
    k.push(s('text', { x: (X0 + X1) / 2, y: HB + 42 * F, fill: C.muted, 'font-size': 12 * F, 'text-anchor': 'middle' }, `amber curve: F, df ${st.d1} and ${st.d2} · violet: p`));
    svg.replaceChildren(...k);

    const lines = [[`top C: variance ${st.vC.toFixed(2)}, df ${st.d1}`, C.pink],
      [`bottom A: variance ${st.vA.toFixed(2)}, df ${st.d2}`, C.cyan]];
    if (st.F != null) lines.push([`F = ${st.vC.toFixed(2)} ÷ ${st.vA.toFixed(2)} = ${st.F.toFixed(2)}`, C.green],
      [`p (a ratio this big) ${fmtp(st.p)}`, C.violet],
      `5% cut-off = ${st.crit.toFixed(2)} → ${st.p < 0.05 ? 'C really looks wider than A' : 'no proof that C is wider than A'}`);
    else lines.push(['batch A has spread 0: the ratio cannot be worked out', C.pink]);
    lines.push([st.n && st.F == null ? `chance: ${st.n} ratios drawn, but you have no ratio to compare` : st.n ? `chance: ${st.big} of ${st.n} ratios ≥ yours (${(100 * st.big / st.n).toFixed(1)}%), ${st.over} beyond 10` : 'chance: no ratios yet', C.cyan]);
    fbox(box, lines);
    note.textContent = st.F == null ? 'Drag one of batch A’s dots: the bottom spread must not be 0.'
      : `Equal true spreads give ratios near 1, but with ${st.d1} and ${st.d2} degrees of freedom the tail is long: 5 in 100 go beyond ${st.crit.toFixed(2)}.`;
    chal.update(st);
  }
  draw();
  return () => cancelAnimationFrame(anim);
}
