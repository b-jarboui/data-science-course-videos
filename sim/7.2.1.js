// 7.2.1 Try it: one-sample t-test.
// The learner drags the battery results on the hours line, moves the claim, adds or removes batteries,
// and sees the gap, the standard error, t, the t curve with its 5% cut-offs, and the exact p-value.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const START = [15, 17, 17, 19], LO = 10, HI = 28;
  let xs = START.slice(), claim = 20;

  const svg = s('svg', { viewBox: '0 0 700 480', style: 'touch-action:pan-y' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const slider = h('input', { type: 'range', min: 12, max: 26, step: 0.5, value: claim, 'aria-label': 'Claimed hours',
    style: { flex: '1 1 10rem' }, oninput: () => { claim = +slider.value; draw(); } });
  const slLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: does the batch match the box?'),
    h('p', { class: 'sub' }, 'Each dot is one battery. Drag the dots, move the claim, add or remove batteries. Watch the gap turn into t, and t turn into a p-value on the t curve.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, h('span', {}, 'Claim on the box'), slider, slLab),
        h('div', { class: 'sim-row' },
          btn('+ battery', () => { if (xs.length < 10) { const m = mean(xs); xs.push(snap(m + randn() * Math.max(1, sd(xs)))); draw(); } }),
          btn('− battery', () => { if (xs.length > 2) { xs.pop(); draw(); } }),
          btn('New data', fresh, 'go'),
          btn('Start again', () => { xs = START.slice(); claim = 20; slider.value = 20; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  // STATS
  const mean = a => a.reduce((p, q) => p + q, 0) / a.length;
  const sd = a => { const m = mean(a); return Math.sqrt(a.reduce((p, q) => p + (q - m) ** 2, 0) / (a.length - 1)); };
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const snap = v => Math.max(LO, Math.min(HI, Math.round(v * 2) / 2));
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
  const tPdf = (t, v) => Math.exp(lgam((v + 1) / 2) - lgam(v / 2) - 0.5 * Math.log(v * Math.PI) - (v + 1) / 2 * Math.log(1 + t * t / v));
  function tCrit(v) { let lo = 0, hi = 100; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (tP2(m, v) > 0.05) lo = m; else hi = m; } return (lo + hi) / 2; }
  const neg = v => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
  const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
  const fmtp = p => p < 0.001 ? '< 0.001' : '= ' + (p.toFixed(3) === '0.050' ? p.toFixed(4) : p.toFixed(3));   // includes the sign: 'p < 0.001' or 'p = 0.035'
  const hrs = v => Number.isInteger(v) ? String(v) : v.toFixed(1);

  function fresh() {
    const n = xs.length, mu = 15 + Math.random() * 6, spread = 0.8 + Math.random() * 2;
    xs = Array.from({ length: n }, () => snap(mu + randn() * spread));
    draw();
  }

  function stats() {
    const n = xs.length, m = mean(xs), d = sd(xs), se = d / Math.sqrt(n), gap = m - claim, df = n - 1;
    const t = se > 0 ? gap / se : null;
    return { n, m, d, se, gap, df, t, p: t == null ? null : tP2(t, df), crit: tCrit(df) };
  }

  const chal = challenges(ch, [
    { text: 'Drag one battery so the p-value rises above 0.05: the claim no longer looks doubtful.',
      check: st => st.p != null && st.p >= 0.05,
      why: 'Right: a smaller gap or a wider spread makes t shorter, so chance can explain the gap.' },
    { text: 'Move the claim until t is between −0.5 and +0.5.',
      check: st => st.t != null && Math.abs(st.t) < 0.5,
      why: 'Yes: the claim now sits almost on the mean. The gap is tiny, so the p-value is large.' },
    { text: 'Add batteries until there are 8. Is the amber 5% cut-off now nearer to zero than 3.18?',
      check: st => st.n === 8,
      why: 'Yes: with 8 − 1 = 7 degrees of freedom the cut-off is 2.36. More batteries make the t curve’s tails thinner.' },
    { text: 'The trap: get p below 0.05 while the gap is smaller than 1 hour.',
      check: st => st.p != null && st.p < 0.05 && Math.abs(st.gap) < 1,
      why: 'Well found: when the batteries hardly spread, even a small gap is many standard errors. A small p-value does not mean a big gap.' },
  ]);

  // GEOMETRY (phone: a narrower drawing keeps the labels big)
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 22, X1 = VW - 22, AY = 160, CB = 420, CH = 140;
  svg.setAttribute('viewBox', `0 0 ${VW} 480`);
  const hx = v => X0 + (v - LO) / (HI - LO) * (X1 - X0);
  const tx = v => X0 + (v + 6) / 12 * (X1 - X0);
  const ty = d => CB - CH * d / 0.3989;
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

  function curve(fn, lo, hi) {
    let d = ''; for (let i = 0; i <= 120; i++) { const v = lo + (hi - lo) * i / 120; d += (i ? ' L' : 'M') + `${tx(v).toFixed(1)},${ty(fn(v)).toFixed(1)}`; }
    return d;
  }
  function area(fn, lo, hi) {
    lo = Math.max(-6, lo); hi = Math.min(6, hi); if (hi <= lo) return '';
    return curve(fn, lo, hi) + ` L${tx(hi)},${CB} L${tx(lo)},${CB} Z`;
  }

  function draw() {
    const st = stats(), k = [], R = 9 * F;
    // hours line with the batteries
    k.push(s('text', { x: X0, y: 24, fill: C.ink, 'font-size': 14 * F, 'font-family': 'Segoe UI, Arial, sans-serif' }, 'Battery life (hours) · drag the dots'));
    k.push(s('line', { x1: X0, x2: X1, y1: AY, y2: AY, stroke: C.muted, 'stroke-width': 2 }));
    for (let v = LO; v <= HI; v += 2) k.push(s('line', { x1: hx(v), x2: hx(v), y1: AY, y2: AY + 5, stroke: C.muted }),
      s('text', { x: hx(v), y: AY + 20 * F, fill: C.muted, 'font-size': 13 * F, ...mono }, v));
    k.push(s('line', { x1: hx(claim), x2: hx(claim), y1: AY, y2: 46, stroke: C.amber, 'stroke-width': 2.5, 'stroke-dasharray': '6 5' }),
      s('text', { x: Math.max(X0 + 40 * F, Math.min(X1 - 40 * F, hx(claim))), y: 42 + 4 * F, fill: C.amber, 'font-size': 14 * F, 'font-weight': 700, ...mono }, `claim ${hrs(claim)}`));
    k.push(s('line', { x1: hx(st.m), x2: hx(claim), y1: 62 + 4 * F, y2: 62 + 4 * F, stroke: C.pink, 'stroke-width': 4 }));
    const seen = {}, tall = Math.max(...xs.map(v => xs.filter(w => w === v).length));
    const step = Math.min(2 * R + 3, (AY - 72 - 2 * R) / Math.max(1, tall - 1));   // squeeze tall stacks so they stay on screen
    xs.forEach((v, i) => {
      const j = seen[v] = (seen[v] || 0) + 1;
      k.push(s('circle', { cx: hx(v), cy: AY - R - 2 - (j - 1) * step, r: R, fill: C.cyan, stroke: i === drag ? C.ink : 'none', 'stroke-width': 2 }));
    });
    k.push(s('line', { x1: hx(st.m), x2: hx(st.m), y1: AY - 4, y2: AY + 26 * F, stroke: C.green, 'stroke-width': 3 }),
      s('text', { x: Math.max(X0 + 50 * F, Math.min(X1 - 50 * F, hx(st.m))), y: AY + 42 * F, fill: C.green, 'font-size': 14 * F, 'font-weight': 700, ...mono }, `mean ${st.m.toFixed(2)}`));

    // the t curve
    k.push(s('text', { x: X0, y: CB - CH - 34, fill: C.ink, 'font-size': 14 * F, 'font-family': 'Segoe UI, Arial, sans-serif' },
      `t curve, df = ${st.df}` + (st.p == null ? '' : ` · p ${fmtp(st.p)}`)));
    const f = v => tPdf(v, st.df);
    k.push(s('path', { d: area(f, -6, 6), fill: C.cyan, 'fill-opacity': .1 }));
    if (st.t != null) {
      const a = Math.abs(st.t);
      k.push(s('path', { d: area(f, -6, -a), fill: C.violet, 'fill-opacity': .8 }), s('path', { d: area(f, a, 6), fill: C.violet, 'fill-opacity': .8 }));
    }
    k.push(s('path', { d: curve(v => Math.exp(-v * v / 2) / Math.sqrt(2 * Math.PI), -6, 6), fill: 'none', stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }),
      s('path', { d: curve(f, -6, 6), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }),
      s('line', { x1: X0, x2: X1, y1: CB, y2: CB, stroke: C.muted, 'stroke-width': 2 }));
    for (let v = -6; v <= 6; v += 2) k.push(s('text', { x: tx(v), y: CB + 18 * F, fill: C.muted, 'font-size': 13 * F, ...mono }, v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0'));
    if (st.t != null) {
      const tc = Math.max(-6, Math.min(6, st.t)), top = CB - CH - 4;
      k.push(s('line', { x1: tx(tc), x2: tx(tc), y1: CB, y2: top, stroke: C.green, 'stroke-width': 3 }),
        s('text', { x: Math.max(X0 + 55 * F, Math.min(X1 - 55 * F, tx(tc))), y: top - 6, fill: C.green, 'font-size': 15 * F, 'font-weight': 700, ...mono },
          `t = ${neg(st.t)}` + (Math.abs(st.t) > 6 ? (st.t > 0 ? ' →' : ' ←') : '')));
    }
    [-st.crit, st.crit].forEach(c => {   // drawn last, with a dark outline, so the t line never hides them
      if (Math.abs(c) > 6) return;
      const y = CB - CH * 0.5;
      k.push(s('line', { x1: tx(c), x2: tx(c), y1: CB, y2: y, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '6 5' }),
        s('text', { x: tx(c), y: y - 6, fill: C.amber, 'font-size': 13 * F, 'font-weight': 700, stroke: C.card, 'stroke-width': 5, 'paint-order': 'stroke', ...mono }, sg(c)));
    });
    k.push(s('text', { x: (X0 + X1) / 2, y: CB + 44 * F, fill: C.muted, 'font-size': 12 * F, 'text-anchor': 'middle' }, 'violet = p-value · amber = 5% cut-offs'));
    svg.replaceChildren(...k);

    const lines = [`data: ${xs.map(hrs).join(', ')} (n = ${st.n})`,
      `mean = ${st.m.toFixed(2)} · claim = ${hrs(claim)} · gap = ${neg(st.gap)}`,
      `SD = ${st.d.toFixed(2)} · SE = ${st.d.toFixed(2)} ÷ √${st.n} ≈ ${st.se.toFixed(2)}`];
    if (st.t == null) {
      lines.push(['all batteries equal: spread 0, so t cannot be worked out', C.pink]);
    } else {
      lines.push([`t = ${neg(st.gap)} ÷ ${st.se.toFixed(2)} ≈ ${neg(st.t)}`, C.green],
        `df = ${st.n} − 1 = ${st.df} · 5% cut-off ±${st.crit.toFixed(2)}`,
        [`p ${fmtp(st.p)} ${st.p < 0.05 ? '< 0.05 → reject: the claim looks doubtful' : '≥ 0.05 → chance can explain the gap'}`, st.p < 0.05 ? C.green : C.muted]);
    }
    fbox(box, lines);
    note.textContent = st.t == null ? 'Drag one dot away: we need some spread to measure the wobble.'
      : `The gap is ${Math.abs(st.t).toFixed(2)} standard errors. The dashed grey bell is the normal curve: the t curve (cyan) has fatter tails, so the cut-off is wider than 1.96.`;
    slLab.textContent = `${hrs(claim)} h`;
    chal.update(st);
  }
  draw();
}
