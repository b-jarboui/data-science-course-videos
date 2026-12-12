// 7.2.12 Try it: repeated-measures ANOVA.
// Four batteries, each tested under three settings. The learner drags readings, spreads the batteries apart
// or pulls them together, and compares the repeated-measures F (settings vs leftover, 2 and 6 df) with the
// one-way F that wrongly counts battery-to-battery gaps as noise (2 and 9 df). Exact p-values throughout.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const START = [[15, 15, 18], [16, 20, 21], [19, 21, 23], [22, 24, 26]];
  const SN = ['old', 'new', 'new + saver'], LO = 6, HI = 34, NB = 4, NS = 3;
  const PC = { set: C.amber, bat: C.cyan, left: C.green };
  let data = START.map(r => r.slice()), ignore = false, spreads = 0, drag = null, pts = [];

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
  const fmtp = p => p == null ? 'cannot be worked out' : p < 0.001 ? '< 0.001' : '= ' + (p.toFixed(3) === '0.050' ? p.toFixed(4) : p.toFixed(3));   // includes the sign: 'p < 0.001' or 'p = 0.035'
  const f2 = x => x == null ? '0 ÷ 0 (none)' : x === Infinity ? '∞' : x.toFixed(2);
  const r6 = x => Math.round(x * 1e6) / 1e6;

  function stats(d) {
    const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
    const g = avg(d.flat()), sm = [0, 1, 2].map(j => avg(d.map(r => r[j]))), bm = d.map(avg);
    const ssT = r6(d.flat().reduce((a, v) => a + (v - g) ** 2, 0));
    const ssS = r6(NB * sm.reduce((a, x) => a + (x - g) ** 2, 0)), ssB = r6(NS * bm.reduce((a, x) => a + (x - g) ** 2, 0));
    const ssE = r6(ssT - ssS - ssB), msS = ssS / 2, msE = ssE / 6, msW = (ssB + ssE) / 9;
    const F = msE > 0 ? msS / msE : (msS > 0 ? Infinity : null), F1 = msW > 0 ? msS / msW : (msS > 0 ? Infinity : null);   // 0 ÷ 0: no F
    return { g, sm, bm, ssT, ssS, ssB, ssE, msS, msE, msW, F, p: F == null ? null : pF(F, 2, 6), F1, p1: F1 == null ? null : pF(F1, 2, 9) };
  }

  const svg = s('svg', { viewBox: '0 0 700 420', style: 'touch-action:none' });   // dots are dragged up and down
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const igBtn = btn('', () => { ignore = !ignore; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: repeated-measures ANOVA'),
    h('p', { class: 'sub' }, 'Each line is one battery, tested under all three settings. Drag any reading. Compare the settings within each battery, not across different batteries.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, igBtn),
        h('div', { class: 'sim-row' },
          btn('Spread batteries apart', () => shift(1)),
          btn('Pull batteries together', () => shift(-1))),
        h('div', { class: 'sim-row' },
          btn('New data (random)', fresh, 'go'),
          btn('Start again', () => { data = START.map(r => r.slice()); ignore = false; spreads = 0; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Press Start again, then turn on “Ignore that these are the same batteries”. With the lesson’s data, do the settings still look different?',
      check: st => st.ignore && st.lesson,
      why: 'With the lesson’s data, no: F falls from 24 to about 1.4 (p about 0.3), because the big gaps between batteries now count as noise.' },
    { text: 'With the repeated-measures view, press “Spread batteries apart” twice. Does F change?',
      check: st => !st.ignore && st.spreads >= 2,
      why: 'No: moving whole batteries up or down only grows the battery piece. The settings piece and the leftover stay the same, so F stays the same.' },
    { text: 'Pull the batteries together until even the one-way view (“Ignore…” on) finds the settings significant.',
      check: st => st.ignore && st.p1 != null && st.p1 < 0.05,
      why: 'With small gaps between batteries, the one-way noise shrinks, so even the ordinary ANOVA can see the settings. Real batteries rarely cooperate like that.' },
    { text: 'In the repeated-measures view, drag readings until the settings are no longer significant (p above 0.05).',
      check: st => !st.ignore && st.p != null && st.p > 0.05,
      why: 'The settings means moved closer together, or the batteries stopped agreeing on the order, so the leftover grew.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, FS = NARROW ? 1.25 : 1;
  const X0 = 16, X1 = VW - 16, AX = X0 + 30 * FS, PT = 34, PB = 240, BT = 302, BH = 26;
  svg.setAttribute('viewBox', `0 0 ${VW} 420`);
  const sx = j => AX + 40 * FS + j * (X1 - AX - 80 * FS) / 2;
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
    if (v !== data[drag.b][drag.j]) { data[drag.b][drag.j] = v; draw(); }
  });
  const stop = () => { drag = null; };
  svg.addEventListener('pointerup', stop); svg.addEventListener('pointercancel', stop);

  // move whole batteries one hour away from (or toward) the overall mean
  function shift(dir) {
    const a = stats(data), before = JSON.stringify(data);
    data = data.map((r, i) => {
      const off = Math.round(a.bm[i] - a.g), d = dir > 0 ? Math.sign(off) : -Math.sign(off);
      return r.every(v => v + d >= LO && v + d <= HI) ? r.map(v => v + d) : r;
    });
    if (dir > 0 && !ignore && JSON.stringify(data) !== before) spreads++;   // only real spreads in the repeated-measures view count
    draw();
  }
  function fresh() {
    const se = [0, 1 + Math.random() * 2, 2 + Math.random() * 3];
    data = Array.from({ length: NB }, () => { const b = 14 + Math.random() * 10; return se.map(e => Math.max(LO, Math.min(HI, Math.round(b + e + randn())))); });
    spreads = 0; draw();
  }

  function draw() {
    const a = stats(data), k = []; pts = [];
    for (let v = 10; v <= 30; v += 5) k.push(s('line', { x1: AX, x2: X1, y1: yH(v), y2: yH(v), stroke: C.line }), T(AX - 5, yH(v) + 4, v, { a: 'end', mono: 1, fs: 12 }));
    k.push(T(X0, PT - 16, 'hours', { fs: 12 }), T(X1, PT - 16, 'amber marks: setting means', { a: 'end', fill: PC.set, fs: 12 }));
    [0, 1, 2].forEach(j => {
      k.push(T(sx(j), PB + 24, SN[j], { a: 'middle', fill: C.ink, fs: 13 }));
      k.push(s('line', { x1: sx(j) + 12 * FS, x2: sx(j) + 38 * FS, y1: yH(a.sm[j]), y2: yH(a.sm[j]), stroke: PC.set, 'stroke-width': 5, opacity: .8 }));
    });
    data.forEach((r, b) => {
      k.push(s('polyline', { points: r.map((v, j) => `${sx(j)},${yH(v)}`).join(' '), fill: 'none', stroke: PC.bat, 'stroke-width': 2.5, opacity: .45 + b * 0.15 }));
      r.forEach((v, j) => { const x = sx(j), y = yH(v); pts.push({ x, y, b, j }); k.push(s('circle', { cx: x, cy: y, r: 7, fill: PC.bat, stroke: C.bg, 'stroke-width': 2, style: 'cursor:ns-resize' })); });
    });
    // battery numbers at the left end, pushed apart so they never overlap
    const labs = data.map((r, b) => ({ b, y: yH(r[0]) + 5 })).sort((p, q) => p.y - q.y), gap = 16 * FS;
    for (let i = 1; i < labs.length; i++) labs[i].y = Math.max(labs[i].y, labs[i - 1].y + gap);
    labs.forEach(l => k.push(T(sx(0) - 14, l.y, `${l.b + 1}`, { a: 'end', fill: C.ink, fs: 13, mono: 1, b: 1 })));
    // the total, shared out
    k.push(T(X0, BT - 12, `total ${fmt(a.ssT)} shared out:`, { fill: C.ink, fs: 13 }));
    const parts = ignore ? [['settings', a.ssS, PC.set], ['noise (batteries + leftover)', r6(a.ssB + a.ssE), C.violet]]
      : [['settings', a.ssS, PC.set], ['batteries (set aside)', a.ssB, PC.bat], ['leftover', a.ssE, PC.left]];
    let x = X0; const W = X1 - X0;
    if (a.ssT > 0) parts.forEach(([, v, col]) => { const w = v / a.ssT * W; if (w > 0) k.push(s('rect', { x, y: BT, width: w, height: BH, fill: col, opacity: .85 })); x += w; });
    else k.push(s('rect', { x: X0, y: BT, width: W, height: BH, fill: 'none', stroke: C.line }));
    parts.forEach(([lab, v, col], i) => {
      const ly = BT + BH + 26 + i * 24;
      k.push(s('rect', { x: X0, y: ly - 12, width: 14, height: 14, fill: col }), T(X0 + 20, ly, `${lab} ${fmt(v)}`, { fill: col, fs: 13 }));
    });
    svg.replaceChildren(...k);

    fbox(box, [
      `${fmt(a.ssT)} = ${fmt(a.ssS)} settings + ${fmt(a.ssB)} batteries + ${fmt(a.ssE)} leftover`,
      [`settings: ${fmt(a.ssS)} ÷ 2 df = ${fmt(a.msS)}`, PC.set],
      ...(ignore ? [
        [`noise: (${fmt(a.ssB)} + ${fmt(a.ssE)}) ÷ 9 df = ${fmt(a.msW)}`, C.violet],
        [`one-way F = ${fmt(a.msS)} ÷ ${fmt(a.msW)} = ${f2(a.F1)}, p ${fmtp(a.p1)}`, C.ink],
        [`(repeated measures would give F = ${f2(a.F)}, p ${fmtp(a.p)})`, C.muted]
      ] : [
        [`leftover: ${fmt(a.ssE)} ÷ 6 df = ${fmt(a.msE)}`, PC.left],
        [`F = ${fmt(a.msS)} ÷ ${fmt(a.msE)} = ${f2(a.F)}, p ${fmtp(a.p)}`, C.ink],
        [`(one-way, ignoring batteries: F = ${f2(a.F1)}, p ${fmtp(a.p1)})`, C.muted]
      ])]);
    const P = ignore ? a.p1 : a.p;
    note.textContent = !ignore && a.msE === 0 ? 'Every battery changes by exactly the same hours, so the leftover is zero. Move a reading.'
      : (P == null ? 'No spread at all: F cannot be worked out.' : P < 0.05 ? 'The settings clearly matter.' : 'Not enough evidence that the settings differ.')
        + (ignore ? ' Here the gaps between batteries are counted as noise.' : ' The battery-to-battery spread is set aside, so only the small leftover counts as noise.');
    igBtn.textContent = `Ignore that these are the same batteries: ${ignore ? 'on' : 'off'}`;
    chal.update({ ignore, spreads, p: a.p, p1: a.p1, lesson: JSON.stringify(data) === JSON.stringify(START) });
  }
  draw();
}
