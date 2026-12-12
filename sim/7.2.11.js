// 7.2.11 Try it: interactions.
// Eight batteries: old or new firmware, light or heavy use, two per cell. The learner drags battery dots and
// sees the firmware effect in each mode, the difference of differences, the interaction piece with its F
// (1 and 4 df, exact p-value), and how the average effect can hide very different effects per mode.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const START = [[[19, 21], [11, 13]], [[20, 22], [18, 20]]];     // [firmware][mode][battery]
  const FCOL = [C.cyan, C.amber], FN = ['old', 'new'], MN = ['light', 'heavy'], LO = 6, HI = 30;
  let data = clone(START), drag = null, pts = [];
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
  const pF = (f, d1, d2) => f <= 0 ? 1 : f === Infinity ? 0 : ibeta(d2 / (d2 + d1 * f), d2 / 2, d1 / 2);
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const fmtp = p => p < 0.001 ? '< 0.001' : '= ' + (p.toFixed(3) === '0.050' ? p.toFixed(4) : p.toFixed(3));   // includes the sign: 'p < 0.001' or 'p = 0.035'
  const f2 = x => x === Infinity ? '∞' : x.toFixed(2);
  const sg = x => (x > 0 ? '+' : x < 0 ? '−' : '') + fmt(Math.abs(x));
  const r6 = x => Math.round(x * 1e6) / 1e6;

  function stats(d) {
    const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
    const cell = d.map(f => f.map(avg));
    const eL = r6(cell[1][0] - cell[0][0]), eH = r6(cell[1][1] - cell[0][1]), dd = r6(eH - eL), av = r6((eL + eH) / 2);
    const ssI = r6(2 * dd * dd / 4);
    let ssE = 0; d.forEach((f, i) => f.forEach((c, m) => c.forEach(v => { ssE += (v - cell[i][m]) ** 2; })));
    ssE = r6(ssE); const msE = ssE / 4, F = msE > 0 ? ssI / msE : null;   // no leftover noise: no F test
    return { cell, eL, eH, dd, av, ssI, ssE, msE, F, p: F == null ? null : pF(F, 1, 4) };
  }

  const svg = s('svg', { viewBox: '0 0 700 450', style: 'touch-action:none' });   // dots are dragged up and down
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: interactions'),
    h('p', { class: 'sub' }, 'One line per firmware, across light and heavy use. Drag any battery dot. If the lines are not parallel, the firmware effect depends on the mode: an interaction.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('New data (random)', fresh, 'go'),
          btn('Start again', () => { data = clone(START); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Drag dots until the two lines are parallel: the difference of differences is 0.',
      check: st => st.dd === 0,
      why: 'Parallel lines: the update changes battery life by the same hours in both modes, so the interaction piece is zero.' },
    { text: 'Make the lines cross: the new firmware is worse in light use but better in heavy use.',
      check: st => st.eL < 0 && st.eH > 0,
      why: 'Crossing lines mean the effect even changes direction: the update helps in one mode and hurts in the other.' },
    { text: 'Make the interaction significant (p below 0.05) while the average firmware effect is exactly 0.',
      check: st => st.p != null && st.p < 0.05 && st.av === 0,
      why: 'The average says “no effect”, yet the update clearly helps in one mode and hurts in the other. With an interaction, report each mode separately.' },
    { text: 'Keep a difference of differences of at least 6 (either sign), but make the interaction not significant.',
      check: st => Math.abs(st.dd) >= 6 && st.p != null && st.p > 0.05,
      why: 'Spread the two batteries in each cell apart: the leftover noise grows, so the same difference of differences could now be chance.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, FS = NARROW ? 1.25 : 1;
  const X0 = 16, X1 = VW - 16, AX = X0 + 30 * FS, PT = 34, PB = 240, ET = 300, ER = 34;
  svg.setAttribute('viewBox', `0 0 ${VW} 450`);
  const mx = m => AX + (X1 - AX) * (m ? 0.7 : 0.3), DX = NARROW ? 18 : 26;
  const dotX = (f, m, i) => mx(m) + (f ? 1 : -1) * DX + (i ? 1 : -1) * DX * 0.4;
  const yH = v => PB - (v - LO) / (HI - LO) * (PB - PT), hY = y => LO + (PB - y) / (PB - PT) * (HI - LO);
  let EMAX = 12;   // effect axis; grows so no effect bar is cut off
  const EX0 = X0 + 92 * FS, ez = (EX0 + X1) / 2, ex = e => ez + Math.max(-EMAX, Math.min(EMAX, e)) / EMAX * (X1 - EX0) / 2;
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
    if (v !== data[drag.f][drag.m][drag.i]) { data[drag.f][drag.m][drag.i] = v; draw(); }
  });
  const stop = () => { drag = null; };
  svg.addEventListener('pointerup', stop); svg.addEventListener('pointercancel', stop);

  function fresh() {
    const base = [20 + (Math.random() - 0.5) * 4, 12 + (Math.random() - 0.5) * 4], eL = (Math.random() - 0.3) * 4, eH = (Math.random() - 0.2) * 10;
    data = [0, 1].map(f => [0, 1].map(m => {
      const mu = base[m] + (f ? (m ? eH : eL) : 0);
      return [0, 1].map(() => Math.max(LO, Math.min(HI, Math.round(mu + 1.2 * randn()))));
    }));
    draw();
  }

  function draw() {
    const a = stats(data), k = []; pts = [];
    EMAX = 6 * Math.max(2, Math.ceil(Math.max(Math.abs(a.eL), Math.abs(a.eH)) / 6));
    for (let v = 10; v <= HI; v += 5) k.push(s('line', { x1: AX, x2: X1, y1: yH(v), y2: yH(v), stroke: C.line }), T(AX - 5, yH(v) + 4, v, { a: 'end', mono: 1, fs: 12 }));
    k.push(T(X0, PT - 16, 'hours', { fs: 12 }));
    k.push(T(X1 - 130 * FS, PT - 16, 'old firmware', { a: 'end', fill: FCOL[0], fs: 13, b: 1 }), T(X1, PT - 16, 'new firmware', { a: 'end', fill: FCOL[1], fs: 13, b: 1 }));
    [0, 1].forEach(m => k.push(T(mx(m), PB + 24, `${MN[m]} use`, { a: 'middle', fill: C.ink, fs: 13 })));
    // effect brackets between the two cell means of each mode
    [0, 1].forEach(m => {
      const y0 = yH(a.cell[0][m]), y1 = yH(a.cell[1][m]), e = m ? a.eH : a.eL, bx = mx(m) + (m ? 1 : -1) * DX * 2.6;
      k.push(s('line', { x1: bx, x2: bx, y1: y0, y2: y1, stroke: C.pink, 'stroke-width': 3 }));
      k.push(T(bx + (m ? 6 : -6), (y0 + y1) / 2 + 5, sg(e), { a: m ? 'start' : 'end', fill: C.pink, b: 1, fs: 14, mono: 1 }));
    });
    [0, 1].forEach(f => {
      const ln = [0, 1].map(m => [mx(m) + (f ? 1 : -1) * DX, yH(a.cell[f][m])]);
      k.push(s('line', { x1: ln[0][0], y1: ln[0][1], x2: ln[1][0], y2: ln[1][1], stroke: FCOL[f], 'stroke-width': 3, opacity: .85 }));
      [0, 1].forEach(m => {
        k.push(s('line', { x1: ln[m][0] - DX * 0.7, x2: ln[m][0] + DX * 0.7, y1: ln[m][1], y2: ln[m][1], stroke: FCOL[f], 'stroke-width': 2 }));
        data[f][m].forEach((v, i) => { const x = dotX(f, m, i), y = yH(v); pts.push({ x, y, f, m, i }); k.push(s('circle', { cx: x, cy: y, r: 7, fill: FCOL[f], stroke: C.bg, 'stroke-width': 2, style: 'cursor:ns-resize' })); });
      });
    });
    // effect of the update: per mode and averaged
    k.push(T(X0, ET - 14, 'Hours the update adds', { fill: C.ink, fs: 13 }));
    const rows = [['light', a.eL, C.pink], ['heavy', a.eH, C.pink], ['average', a.av, C.muted]];
    const eb = ET + ER * 2 + 14;
    k.push(s('line', { x1: ez, x2: ez, y1: ET - 4, y2: eb, stroke: C.ink, 'stroke-dasharray': '5 4', opacity: .7 }));
    rows.forEach(([lab, e, col], r) => {
      const y = ET + 8 + r * ER;
      k.push(T(X0, y + 5, lab, { fill: col === C.muted ? C.ink : col, fs: 13 }));
      k.push(s('rect', { x: Math.min(ex(0), ex(e)), y: y - 9, width: Math.max(2, Math.abs(ex(e) - ex(0))), height: 18, fill: col, opacity: .75 }));
      const right = e >= 0, tx = ex(e) + (right ? 6 : -6), inside = right ? tx > X1 - 40 * FS : tx < EX0 + 40 * FS;
      k.push(T(inside ? ex(e) + (right ? -6 : 6) : tx, y + 5, sg(e), { a: right !== inside ? 'start' : 'end', fill: C.ink, b: 1, mono: 1, fs: 13 }));
    });
    for (let e = -EMAX; e <= EMAX; e += EMAX / 2) k.push(T(ex(e), eb + 18, e, { a: 'middle', mono: 1, fs: 12 }));
    svg.replaceChildren(...k);

    fbox(box, [
      [`light: ${fmt(a.cell[1][0])} − ${fmt(a.cell[0][0])} = ${sg(a.eL)}`, C.pink],
      [`heavy: ${fmt(a.cell[1][1])} − ${fmt(a.cell[0][1])} = ${sg(a.eH)}`, C.pink],
      [`difference of differences = ${sg(a.eH)} − (${sg(a.eL)}) = ${sg(a.dd)}`, C.ink],
      `interaction SS = 2 × ${fmt(Math.abs(a.dd))}² ÷ 4 = ${fmt(a.ssI)}, df = 1`,
      `leftover = ${fmt(a.ssE)} ÷ 4 df = ${fmt(a.msE)}`,
      [a.F == null ? 'F and p cannot be worked out: no leftover noise' : `F = ${fmt(a.ssI)} ÷ ${fmt(a.msE)} = ${f2(a.F)}, p ${fmtp(a.p)}`, C.amber],
      [`average effect = (${sg(a.eL)} ${a.eH < 0 ? '−' : '+'} ${fmt(Math.abs(a.eH))}) ÷ 2 = ${sg(a.av)}`, C.muted]]);
    note.textContent = a.msE === 0 ? 'Both batteries in every cell are equal, so there is no leftover noise to compare with. Move a dot.'
      : a.dd === 0 ? 'Parallel lines: the update has the same effect in both modes. No interaction.'
      : a.p < 0.05 ? 'The lines are clearly not parallel: the update’s effect depends on the mode. Report each mode separately.'
      : 'The lines are not quite parallel, but with this noise the difference could be chance.';
    chal.update({ dd: a.dd, eL: a.eL, eH: a.eH, av: a.av, p: a.p });
  }
  draw();
}
