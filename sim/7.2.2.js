// 7.2.2 Try it: paired t-test.
// Each battery is a before dot and an after dot joined by a line. The learner drags the dots, adds batteries
// or draws new data, and sees the differences, the paired t and p, next to the wrong separate-groups test.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const B0 = [15, 17, 17, 19], A0 = [16, 19, 19, 22], LO = 10, HI = 28;
  let DLO = -8, DHI = 10;   // difference axis; widens when a difference falls outside it
  let bef = B0.slice(), aft = A0.slice(), fresh = 0;

  const svg = s('svg', { viewBox: '0 0 700 400', style: 'touch-action:none' });   // dots are dragged up and down
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: test the differences'),
    h('p', { class: 'sub' }, 'Each battery is tested before and after the update. Drag any dot up or down. The right side shows after minus before for each battery.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('+ battery', () => { if (bef.length < 8) { const b = snap(17 + randn() * 2.5); bef.push(b); aft.push(snap(b + mean(diffs()) + randn())); draw(); } }),
          btn('− battery', () => { if (bef.length > 2) { bef.pop(); aft.pop(); draw(); } }),
          btn('New data', newData, 'go'),
          btn('Start again', () => { bef = B0.slice(); aft = A0.slice(); fresh = 0; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  // STATS
  const mean = a => a.reduce((p, q) => p + q, 0) / a.length;
  const vari = a => { const m = mean(a); return a.reduce((p, q) => p + (q - m) ** 2, 0) / (a.length - 1); };
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const snap = v => Math.max(LO, Math.min(HI, Math.round(v * 2) / 2));
  const diffs = () => aft.map((a, i) => a - bef[i]);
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
  const tP2 = (t, v) => ibeta(v / (v + t * t), v / 2, 0.5);      // exact two-sided p-value of t
  const neg = v => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
  const fmtp = p => p < 0.001 ? '< 0.001' : '= ' + (p.toFixed(3) === '0.050' ? p.toFixed(4) : p.toFixed(3));   // includes the sign: 'p < 0.001' or 'p = 0.035'
  const hrs = v => (v < 0 ? '−' : '') + (Number.isInteger(v) ? String(Math.abs(v)) : Math.abs(v).toFixed(1));

  function newData() {
    const n = bef.length, up = Math.random() * 2.5, wob = 0.4 + Math.random() * 1.1;
    bef = Array.from({ length: n }, () => snap(17 + randn() * 2.5));
    aft = bef.map(b => snap(b + up + randn() * wob));
    fresh++; draw();
  }

  function stats() {
    const d = diffs(), n = d.length, md = mean(d), sdd = Math.sqrt(vari(d)), se = sdd / Math.sqrt(n);
    const tP = se > 0 ? md / se : null;
    // the wrong way: two separate groups (Welch)
    const va = vari(bef), vb = vari(aft), a = va / n, b = vb / n, seW = Math.sqrt(a + b);
    const tW = seW > 0 ? (mean(aft) - mean(bef)) / seW : null, dfW = (a + b) ** 2 / (a * a / (n - 1) + b * b / (n - 1));
    return { d, n, md, sdd, se, tP, pP: tP == null ? null : tP2(tP, n - 1), tW, dfW, pW: tW == null ? null : tP2(tW, dfW),
      down: d.some(x => x < 0), range: Math.max(...bef) - Math.min(...bef), fresh };
  }

  const chal = challenges(ch, [
    { text: 'Drag one “after” dot below its “before” dot, so that battery gets worse.',
      check: st => st.down,
      why: 'Its line now points down and its difference is below zero, so the mean difference drops.' },
    { text: 'Make the paired p-value rise above 0.05.',
      check: st => st.pP != null && st.pP >= 0.05,
      why: 'Right: with a smaller or more uneven change, chance can explain the mean difference.' },
    { text: 'Keep the paired p below 0.05 while the before dots spread over at least 8 hours.',
      check: st => st.pP != null && st.pP < 0.05 && st.range >= 8,
      why: 'Yes: battery-to-battery spread does not matter to the paired test. It only looks at the differences.' },
    { text: 'Press “New data” until the paired test finds a change (p below 0.05) but the separate-groups test does not.',
      check: st => st.fresh > 0 && st.pP != null && st.pP < 0.05 && st.pW != null && st.pW >= 0.05,
      why: 'That is the trap: as two separate groups, the battery-to-battery spread hides the real change.' },
  ]);

  // GEOMETRY (phone: a narrower drawing keeps the labels big)
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const AX = NARROW ? 42 : 60, BX = NARROW ? 100 : 170, FX = NARROW ? 190 : 320, DX = NARROW ? 262 : 470;
  const Y0 = 50, Y1 = 300, U = (Y1 - Y0) / (HI - LO);
  svg.setAttribute('viewBox', `0 0 ${VW} ${Math.round(Y1 + 92 * F)}`);
  const hy = v => Y1 - (v - LO) * U;
  const dy = v => Y1 - (v - DLO) * (Y1 - Y0) / (DHI - DLO);
  const off = i => (i - (bef.length - 1) / 2) * 5 * F;
  const mono = { 'font-family': 'Consolas, monospace' };

  // drag a dot up or down
  let drag = null;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); let best = null, bd = 26;
    bef.forEach((v, i) => {
      [['b', BX, v], ['a', FX, aft[i]]].forEach(([col, x, val]) => {
        const d = Math.hypot(x + off(i) - p.x, hy(val) - p.y); if (d < bd) { bd = d; best = { col, i }; }
      });
    });
    if (!best) return;
    drag = best; svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return;
    const v = snap(LO + (Y1 - toSvg(e).y) / U), arr = drag.col === 'b' ? bef : aft;
    if (v !== arr[drag.i]) { arr[drag.i] = v; draw(); }
  });
  const stop = () => { drag = null; };
  svg.addEventListener('pointerup', stop); svg.addEventListener('pointercancel', stop);

  function draw() {
    const st = stats(), k = [], R = 8 * F;
    const dmin = Math.min(...st.d), dmax = Math.max(...st.d), wide = dmin < -8 || dmax > 10, dstep = wide ? 4 : 2;
    DLO = wide ? Math.min(-8, 4 * Math.floor(dmin / 4)) : -8; DHI = wide ? Math.max(12, 4 * Math.ceil(dmax / 4)) : 10;
    // hours axis and the two columns
    k.push(s('line', { x1: AX, x2: AX, y1: Y0, y2: Y1, stroke: C.muted, 'stroke-width': 2 }));
    for (let v = LO; v <= HI; v += 2) k.push(s('text', { x: AX - 6, y: hy(v) + 4 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'end', ...mono }, v));
    k.push(s('text', { x: BX, y: 30, fill: C.cyan, 'font-size': 14 * F, 'font-weight': 700, 'text-anchor': 'middle' }, 'before'),
      s('text', { x: FX, y: 30, fill: C.violet, 'font-size': 14 * F, 'font-weight': 700, 'text-anchor': 'middle' }, 'after'),
      s('text', { x: (BX + FX) / 2, y: Y1 + 26 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle' }, 'hours'));
    bef.forEach((b, i) => {
      const a = aft[i], col = a > b ? C.green : a < b ? C.pink : C.muted;
      k.push(s('line', { x1: BX + off(i), x2: FX + off(i), y1: hy(b), y2: hy(a), stroke: col, 'stroke-width': 2 }));
    });
    bef.forEach((b, i) => {
      const hl = d => drag && drag.i === i && drag.col === d ? C.ink : 'none';
      k.push(s('circle', { cx: BX + off(i), cy: hy(b), r: R, fill: C.cyan, stroke: hl('b'), 'stroke-width': 2 }),
        s('circle', { cx: FX + off(i), cy: hy(aft[i]), r: R, fill: C.violet, stroke: hl('a'), 'stroke-width': 2 }));
    });

    // the differences
    k.push(s('line', { x1: DX, x2: DX, y1: Y0, y2: Y1, stroke: C.muted, 'stroke-width': 2 }),
      s('line', { x1: DX, x2: VW - 12, y1: dy(0), y2: dy(0), stroke: C.amber, 'stroke-width': 1.5, 'stroke-dasharray': '6 5' }),
      s('text', { x: (DX + VW) / 2, y: 30, fill: C.ink, 'font-size': 14 * F, 'font-weight': 700, 'text-anchor': 'middle' }, 'after − before'));
    for (let v = DLO; v <= DHI; v += dstep) k.push(s('text', { x: DX - 6, y: dy(v) + 4 * F, fill: v === 0 ? C.amber : C.muted, 'font-size': 13 * F, 'text-anchor': 'end', ...mono }, hrs(v)));
    const seen = {}, tall = Math.max(...st.d.map(v => st.d.filter(w => w === v).length));
    const step = Math.min(2 * R + 3, (VW - DX - 18 * F - R - 6) / Math.max(1, tall - 1));   // equal differences stay inside the drawing
    st.d.forEach(v => {
      const j = seen[v] = (seen[v] || 0) + 1;
      k.push(s('circle', { cx: DX + 18 * F + (j - 1) * step, cy: dy(v), r: R, fill: v > 0 ? C.green : v < 0 ? C.pink : C.muted }));
    });
    k.push(s('line', { x1: DX, x2: VW - 12, y1: dy(st.md), y2: dy(st.md), stroke: C.green, 'stroke-width': 3 }),
      s('text', { x: (DX + VW) / 2, y: Y1 + 26 * F, fill: C.green, 'font-size': 13 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, `mean ${neg(st.md)}`));

    // the two verdicts
    const res = (lab, t, p, y, col) => k.push(s('text', { x: 16, y, fill: col, 'font-size': 15 * F, 'font-weight': 700, ...mono },
      t == null ? `${lab}: spread 0, no t` : `${lab}: t = ${neg(t)}, p ${fmtp(p)}`));
    res('paired', st.tP, st.pP, Y1 + 56 * F, st.pP != null && st.pP < 0.05 ? C.green : C.ink);
    res('separate', st.tW, st.pW, Y1 + 78 * F, C.muted);
    svg.replaceChildren(...k);

    const lines = [`differences: ${st.d.map(hrs).join(', ')}`,
      `mean difference = ${neg(st.md)} · SD = ${st.sdd.toFixed(2)}`,
      `SE = ${st.sdd.toFixed(2)} ÷ √${st.n} ≈ ${st.se.toFixed(2)}`];
    if (st.tP == null) lines.push(['all differences equal: spread 0, so t cannot be worked out', C.pink]);
    else lines.push([`paired t = ${neg(st.md)} ÷ ${st.se.toFixed(2)} ≈ ${neg(st.tP)}`, C.green],
      `df = ${st.n} − 1 = ${st.n - 1} · p ${fmtp(st.pP)}`,
      [st.pP < 0.05 ? 'p < 0.05 → reject “the update changes nothing”' : 'p ≥ 0.05 → chance can explain the change', st.pP < 0.05 ? C.green : C.muted]);
    if (st.tW != null) lines.push([`as separate groups: t = ${neg(st.tW)}, df ≈ ${st.dfW.toFixed(1)}, p ${fmtp(st.pW)}`, C.muted]);
    fbox(box, lines);
    note.textContent = st.tP == null ? 'Drag one dot: the differences need some spread.'
      : st.pP < 0.05 && st.pW != null && st.pW >= 0.05 ? 'The paired test sees the change; the separate-groups test misses it, because the battery-to-battery spread stays in its wobble.'
      : 'The paired test uses only the differences on the right. Battery-to-battery spread on the left does not enter it.';
    chal.update(st);
  }
  draw();
}
