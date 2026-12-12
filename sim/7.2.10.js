// 7.2.10 Try it: two-way ANOVA.
// Eight batteries: batch A or B, light or heavy use, two per cell. The learner drags battery dots and sees
// the variation split into pieces (batch, mode, interaction, leftover), each factor's F against the leftover
// with exact p-values, and what happens to the batch test if the mode effect is left inside the noise.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const START = [[[19, 21], [11, 13]], [[22, 24], [14, 16]]];     // [batch][mode][battery]
  const BCOL = [C.cyan, C.pink], BN = ['A', 'B'], MN = ['light', 'heavy'], LO = 6, HI = 30;
  const PC = { batch: C.violet, mode: C.amber, inter: C.muted, left: C.green };
  let data = clone(START), ignore = false, drag = null, pts = [];
  function clone(d) { return d.map(b => b.map(c => c.slice())); }

  // exact F distribution through the regularized incomplete beta function
  function lgam(x) {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = x, t = x + 5.5, sum = 1.000000000190015; t -= (x + 0.5) * Math.log(t);
    for (const q of c) sum += q / ++y;
    return -t + Math.log(2.5066282746310005 * sum / x);
  }
  function betacf(a, b, x) {
    const T = 1e-300; let c = 1, d = 1 - (a + b) * x / (a + 1); if (Math.abs(d) < T) d = T; d = 1 / d; let f = d;
    for (let m = 1; m <= 300; m++) {
      const m2 = 2 * m; let aa = m * (b - m) * x / ((a - 1 + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < T) d = T; c = 1 + aa / c; if (Math.abs(c) < T) c = T; d = 1 / d; f *= d * c;
      aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + 1 + m2));
      d = 1 + aa * d; if (Math.abs(d) < T) d = T; c = 1 + aa / c; if (Math.abs(c) < T) c = T; d = 1 / d;
      const del = d * c; f *= del; if (Math.abs(del - 1) < 1e-14) break;
    }
    return f;
  }
  function ibeta(x, a, b) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(lgam(a + b) - lgam(a) - lgam(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  const pF = (f, d1, d2) => f == null ? null : f <= 0 ? 1 : f === Infinity ? 0 : ibeta(d2 / (d2 + d1 * f), d2 / 2, d1 / 2);
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const fmtp = p => p == null ? 'cannot be worked out' : p < 0.001 ? '< 0.001' : '= ' + (p.toFixed(3) === '0.050' ? p.toFixed(4) : p.toFixed(3));   // includes the sign: 'p < 0.001' or 'p = 0.035'
  const f2 = x => x == null ? '0 ÷ 0 (none)' : x === Infinity ? '∞' : x.toFixed(2);
  const r6 = x => Math.round(x * 1e6) / 1e6;

  function anova(d) {
    const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
    const cell = d.map(b => b.map(avg)), all = d.flat(2), g = avg(all);
    const bm = d.map(b => avg(b.flat())), mm = [0, 1].map(m => avg([...d[0][m], ...d[1][m]]));
    const ssB = r6(4 * bm.reduce((a, x) => a + (x - g) ** 2, 0)), ssM = r6(4 * mm.reduce((a, x) => a + (x - g) ** 2, 0));
    let ssI = 0, ssE = 0;
    d.forEach((b, i) => b.forEach((c, m) => { ssI += 2 * (cell[i][m] - bm[i] - mm[m] + g) ** 2; c.forEach(v => { ssE += (v - cell[i][m]) ** 2; }); }));
    ssI = r6(ssI); ssE = r6(ssE);
    const ssT = r6(all.reduce((a, v) => a + (v - g) ** 2, 0)), msE = ssE / 4;
    const F = ss => msE > 0 ? ss / msE : (ss > 0 ? Infinity : null);   // 0 ÷ 0: no F
    const ow = (ssT - ssB) / 6, F1 = ow > 0 ? ssB / ow : (ssB > 0 ? Infinity : null);
    return { cell, g, bm, mm, ssB, ssM, ssI, ssE, ssT, msE, FB: F(ssB), FM: F(ssM), FI: F(ssI), pB: pF(F(ssB), 1, 4), pM: pF(F(ssM), 1, 4), pI: pF(F(ssI), 1, 4), ow, F1, p1: pF(F1, 1, 6) };
  }

  const svg = s('svg', { viewBox: '0 0 700 420', style: 'touch-action:none' });   // dots are dragged up and down
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const igBtn = btn('', () => { ignore = !ignore; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: two-way ANOVA'),
    h('p', { class: 'sub' }, 'Two factors: batch (A or B) and mode (light or heavy use). Drag any battery dot. The bar below shares out all the variation: a piece for batch, a piece for mode, and the leftover noise.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, igBtn),
        h('div', { class: 'sim-row' },
          btn('New data (random)', fresh, 'go'),
          btn('Start again', () => { data = clone(START); ignore = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Drag dots until the two batch lines have the same average height: the batch F becomes 0.',
      check: st => st.ssB === 0,
      why: 'Both batches now average the same, so the batch piece is zero: nothing to explain by batch.' },
    { text: 'With “Leave mode in the noise” off, make the mode effect not significant (its p-value above 0.05).',
      check: st => !st.ignore && st.pM != null && st.pM > 0.05,
      why: 'Light and heavy now average close together, or the noise is large, so the mode piece no longer stands out from the leftover.' },
    { text: 'Press Start again, then turn on “Leave mode in the noise”. With the lesson’s data, is the batch effect still significant?',
      check: st => st.ignore && st.lesson,
      why: 'With the lesson’s data, no: F falls from 9 to about 0.8, because the big mode effect now counts as noise. Two-way ANOVA takes it out, so the batch test is sharper.' },
    { text: 'Make the lines not parallel. Which piece stops being zero?',
      check: st => st.ssI > 0,
      why: 'The interaction piece: the batch gap is now different in light and heavy use. That piece is the next lesson.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, FS = NARROW ? 1.25 : 1;
  const X0 = 16, X1 = VW - 16, AX = X0 + 30 * FS, PT = 34, PB = 240, BT = 300, BH = 26;
  svg.setAttribute('viewBox', `0 0 ${VW} 420`);
  const mx = m => AX + (X1 - AX) * (m ? 0.72 : 0.28), DX = NARROW ? 20 : 28;
  const dotX = (b, m, i) => mx(m) + (b ? 1 : -1) * DX + (i ? 1 : -1) * DX * 0.4;
  const yH = v => PB - (v - LO) / (HI - LO) * (PB - PT), hY = y => LO + (PB - y) / (PB - PT) * (HI - LO);
  const mono = 'Consolas, monospace', sans = 'Segoe UI, Arial, sans-serif';
  const T = (x, y, str, o = {}) => s('text', { x, y, fill: o.fill || C.muted, 'font-size': (o.fs || 13) * FS, 'text-anchor': o.a || 'start', 'font-family': o.mono ? mono : sans, 'font-weight': o.b ? 700 : null }, str);

  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); let best = null, bd = 22;
    pts.forEach(q => { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = q; } });
    if (best) { drag = best; svg.setPointerCapture(e.pointerId); e.preventDefault(); }
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return;
    const v = Math.max(LO, Math.min(HI, Math.round(hY(toSvg(e).y))));
    if (v !== data[drag.b][drag.m][drag.i]) { data[drag.b][drag.m][drag.i] = v; draw(); }
  });
  const stop = () => { drag = null; };
  svg.addEventListener('pointerup', stop); svg.addEventListener('pointercancel', stop);

  function fresh() {
    const g = 15 + Math.random() * 6, be = (Math.random() - 0.5) * 6, me = 2 + Math.random() * 8, ie = (Math.random() - 0.5) * 2;
    data = [0, 1].map(b => [0, 1].map(m => {
      const mu = g + (b ? be : -be) / 2 + (m ? -me : me) / 2 + ((b === m) ? ie : -ie) / 2;
      return [0, 1].map(() => Math.max(LO, Math.min(HI, Math.round(mu + 1.3 * randn()))));
    }));
    draw();
  }

  function draw() {
    const a = anova(data), k = []; pts = [];
    for (let v = 10; v <= HI; v += 5) k.push(s('line', { x1: AX, x2: X1, y1: yH(v), y2: yH(v), stroke: C.line }), T(AX - 5, yH(v) + 4, v, { a: 'end', mono: 1, fs: 12 }));
    k.push(T(X0, PT - 16, 'hours', { fs: 12 }));
    [0, 1].forEach(m => k.push(T(mx(m), PB + 24, NARROW ? `${MN[m]} · ${fmt(a.mm[m])}` : `${MN[m]} use · mean ${fmt(a.mm[m])}`, { a: 'middle', fill: C.ink, fs: 13 })));
    [0, 1].forEach(b => {
      const ln = [0, 1].map(m => [mx(m) + (b ? 1 : -1) * DX, yH(a.cell[b][m])]);
      k.push(s('line', { x1: ln[0][0], y1: ln[0][1], x2: ln[1][0], y2: ln[1][1], stroke: BCOL[b], 'stroke-width': 3, opacity: .85 }));
      [0, 1].forEach(m => {
        k.push(s('line', { x1: mx(m) + (b ? 1 : -1) * DX - DX * 0.7, x2: mx(m) + (b ? 1 : -1) * DX + DX * 0.7, y1: yH(a.cell[b][m]), y2: yH(a.cell[b][m]), stroke: BCOL[b], 'stroke-width': 2 }));
        data[b][m].forEach((v, i) => { const x = dotX(b, m, i), y = yH(v); pts.push({ x, y, b, m, i }); k.push(s('circle', { cx: x, cy: y, r: 7, fill: BCOL[b], stroke: C.bg, 'stroke-width': 2, style: 'cursor:ns-resize' })); });
      });
    });
    k.push(T(X1 - 120 * FS, PT - 16, `batch A ${fmt(a.bm[0])}`, { a: 'end', fill: BCOL[0], fs: 13, b: 1 }));
    k.push(T(X1, PT - 16, `batch B ${fmt(a.bm[1])}`, { a: 'end', fill: BCOL[1], fs: 13, b: 1 }));
    // the total variation, shared out
    k.push(T(X0, BT - 12, `total variation ${fmt(a.ssT)} shared out:`, { fill: C.ink, fs: 13 }));
    const parts = [['batch', a.ssB, PC.batch], ['mode', a.ssM, PC.mode], ['interaction', a.ssI, PC.inter], ['leftover', a.ssE, PC.left]];
    let x = X0; const W = X1 - X0;
    if (a.ssT > 0) parts.forEach(([, v, col]) => { const w = v / a.ssT * W; if (w > 0) k.push(s('rect', { x, y: BT, width: w, height: BH, fill: col, opacity: .85 })); x += w; });
    else k.push(s('rect', { x: X0, y: BT, width: W, height: BH, fill: 'none', stroke: C.line }));
    parts.forEach(([lab, v, col], i) => {
      const lx = X0 + (i % 2) * W / 2, ly = BT + BH + 26 + Math.floor(i / 2) * 26;
      k.push(s('rect', { x: lx, y: ly - 12, width: 14, height: 14, fill: col }), T(lx + 20, ly, `${lab} ${fmt(v)}${ignore && (lab === 'mode' || lab === 'interaction') ? ' (noise)' : ''}`, { fill: col === C.muted ? C.ink : col, fs: 13 }));
    });
    svg.replaceChildren(...k);

    const lines = ignore ? [
      ['mode left inside the noise (one-way on batch):', C.muted],
      `noise = (${fmt(a.ssT)} − ${fmt(a.ssB)}) ÷ 6 df = ${fmt(a.ow)}`,
      [`batch: F = ${fmt(a.ssB)} ÷ ${fmt(a.ow)} = ${f2(a.F1)}, p ${fmtp(a.p1)}`, PC.batch],
    ] : [
      `leftover = ${fmt(a.ssE)} ÷ 4 df = ${fmt(a.msE)}`,
      [`batch: F = ${fmt(a.ssB)} ÷ ${fmt(a.msE)} = ${f2(a.FB)}, p ${fmtp(a.pB)}`, PC.batch],
      [`mode:  F = ${fmt(a.ssM)} ÷ ${fmt(a.msE)} = ${f2(a.FM)}, p ${fmtp(a.pM)}`, PC.mode],
      [`interaction: ${fmt(a.ssI)}${a.ssI > 0 ? `, F = ${f2(a.FI)}, p ${fmtp(a.pI)}` : ' (lines parallel)'}`, C.ink],
    ];
    fbox(box, [`${fmt(a.ssT)} = ${fmt(a.ssB)} + ${fmt(a.ssM)} + ${fmt(a.ssI)} + ${fmt(a.ssE)}`, ...lines, [ignore ? 'batch: 1 df · 5% cut for F(1, 6) = 5.99' : 'each factor: 1 df · 5% cut for F(1, 4) = 7.71', C.muted]]);
    note.textContent = a.msE === 0 && !ignore ? 'Both batteries in every cell are equal, so there is no leftover noise to compare with. Move a dot.'
      : ignore ? (a.p1 == null ? 'Every battery is equal: there is no noise to compare with. Move a dot.' : a.p1 < 0.05 ? 'Even with mode inside the noise, batch stands out.' : 'With mode inside the noise, the batch gap does not stand out: the mode effect now counts as noise.')
      : `Batch ${a.pB < 0.05 ? 'stands out (p below 0.05)' : 'could be chance'}; mode ${a.pM < 0.05 ? 'stands out (p below 0.05)' : 'could be chance'}.${a.ssI > 0 ? ' The lines are not parallel: an interaction piece appears.' : ''}`;
    igBtn.textContent = `Leave mode in the noise: ${ignore ? 'on' : 'off'}`;
    chal.update({ ssB: a.ssB, pM: a.pM, ignore, ssI: a.ssI, lesson: JSON.stringify(data) === JSON.stringify(START) });
  }
  draw();
}
