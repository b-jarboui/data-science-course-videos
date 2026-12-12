// 5.2.6 Try it: gamma waiting times.
// A box holds k sealing heads; each head's life is an exponential gap with mean θ weeks.
// The box life is the sum of the k gaps (gamma law, shape k, scale θ). Simulate boxes and compare
// with the model, read P(box used up within t weeks), and compare with the trap "k × one gap".
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 400, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const slider = (label, min, max, step, val, on) => {
    const out = h('b', { style: { minWidth: '4.5em', color: C.amber } });
    const inp = h('input', { type: 'range', min, max, step, value: val, style: { flex: '1 1 8rem' } });
    inp.addEventListener('input', () => on(+inp.value));
    return { el: h('label', { class: 'sim-row', style: { marginTop: '.5rem' } }, h('span', {}, label), inp, out), inp, out };
  };
  const expo = th => -th * Math.log(1 - Math.random());
  const fact = n => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };

  let K = 3, TH = 10, tq = 50, mode = 'sum', lives = [], last = null;
  const clear = () => { lives = []; last = null; };
  const oneBox = () => {
    if (mode === 'sum') { const g = Array.from({ length: K }, () => expo(TH)); last = g; return g.reduce((a, b) => a + b, 0); }
    const g = expo(TH); last = [g * K]; return g * K;
  };
  const run = m => { for (let i = 0; i < m; i++) lives.push(oneBox()); draw(); };

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const sK = slider('Heads (shape)', 1, 6, 1, K, v => { K = v; clear(); draw(); });
  const sTh = slider('Mean gap', 5, 20, 5, TH, v => { TH = v; clear(); draw(); });
  const sT = slider('Within', 0, 100, 1, tq, v => { tq = v; draw(); });
  const modeBtn = btn('', () => { mode = mode === 'sum' ? 'times' : 'sum'; clear(); draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: add the waiting gaps'),
    h('p', { class: 'sub' }, 'Each box life is several exponential gaps laid end to end. Simulate many boxes and watch the gamma shape grow.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Simulate 1 box', () => run(1), 'go'), btn('Simulate 1000 boxes', () => run(1000), 'go'),
          btn('New data (clear)', () => { clear(); draw(); })),
        h('div', { class: 'sim-row' }, modeBtn), sK.el, sTh.el, sT.el),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Box of 3 heads, mean gap 10 weeks: what is the chance it is used up within 30 weeks?',
      check: st => st.mode === 'sum' && st.K === 3 && st.TH === 10 && st.tq === 30, why: 'About 58%: the area left of 30. Three or more failures in 30 weeks, as the Poisson check says.' },
    { text: 'With 3 heads, simulate at least 1000 boxes. Where is the peak? Where is the average?',
      check: st => st.mode === 'sum' && st.K === 3 && st.TH === 10 && st.n >= 1000, why: 'The peak is near 20 weeks, the average near 30: the long right tail pulls the average right.' },
    { text: 'Set the box to 1 head and simulate 1000 boxes. Which law is this?',
      check: st => st.mode === 'sum' && st.K === 1 && st.n >= 1000, why: 'With one gap, the gamma law is just the exponential law: highest at zero.' },
    { text: 'Switch to the trap “3 × one gap” and simulate 1000 boxes. Compare the spread.',
      check: st => st.mode === 'times' && st.K === 3 && st.TH === 10 && st.n >= 1000, why: 'Same average, 30 weeks, but the spread is about 30, not 17. Separate gaps partly cancel; one gap tripled does not.' },
  ]);

  const X0 = NARROW ? 14 : 24, X1 = VW - 14, LO = 0, HI = 120, BW = 4, HB = 340, HT = 110;
  const px = x => X0 + (x - LO) / (HI - LO) * (X1 - X0);
  const dens = x => mode === 'sum' ? (x <= 0 ? (K === 1 ? 1 / TH : 0) : x ** (K - 1) * Math.exp(-x / TH) / (fact(K - 1) * TH ** K)) : Math.exp(-x / (K * TH)) / (K * TH);
  const cdf = t => mode === 'sum' ? 1 - Array.from({ length: K }, (_, j) => Math.exp(-t / TH) * (t / TH) ** j / fact(j)).reduce((a, b) => a + b, 0) : 1 - Math.exp(-t / (K * TH));

  function draw() {
    sK.out.textContent = K; sTh.out.textContent = TH + ' wk'; sT.out.textContent = tq + ' wk';
    modeBtn.textContent = mode === 'sum' ? 'Box life = sum of separate gaps (switch to trap)' : 'Trap: box life = ' + K + ' × one gap (switch back)';
    const k = [];
    // last box timeline
    const tot = last ? last.reduce((a, b) => a + b, 0).toFixed(1) : '';
    const lbl = !last ? 'press “Simulate 1 box”' : (NARROW && last.length > 2) ? `last box: ${last.length} gaps, total ${tot} wk`
      : 'last box: ' + last.map(g => g.toFixed(1)).join(' + ') + (last.length > 1 ? ' = ' + tot : '') + ' wk';
    k.push(T(X0, 24, lbl, C.muted, 13, 'start'));
    let t0 = 0; const cols = [C.cyan, C.violet, C.green, C.amber, C.pink, '#ff9f6b'];
    (last || []).forEach((g, i) => { const a = Math.min(HI, t0), b = Math.min(HI, t0 + g); if (b > a) k.push(s('rect', { x: px(a), y: 40, width: Math.max(1, px(b) - px(a)), height: 18, fill: cols[i % 6], 'fill-opacity': .8, stroke: C.bg })); t0 += g; });
    k.push(s('line', { x1: px(0), x2: px(HI), y1: 64, y2: 64, stroke: C.line }));
    // histogram (density scale) + model
    const nb = (HI - LO) / BW, cnt = new Array(nb).fill(0), n = lives.length;
    lives.forEach(x => { if (x < HI) cnt[Math.floor(x / BW)]++; });
    const hs = cnt.map(c => n ? c / (n * BW) : 0);
    const mx = dens(mode === 'sum' ? (K - 1) * TH : 0);   // exact peak of the model curve
    const ymax = Math.max(mx, ...hs) * 1.1, py = y => HB - y / ymax * (HB - HT);
    const a = 0, b = Math.min(HI, tq), sh = [];
    for (let i = 0; i <= 80; i++) { const x = a + (b - a) * i / 80; sh.push(`${px(x)},${py(Math.min(ymax, dens(Math.max(x, 0.01))))}`); }
    if (b > 0) k.push(s('polygon', { points: `${px(0)},${HB} ${sh.join(' ')} ${px(b)},${HB}`, fill: C.amber, 'fill-opacity': .25 }));
    hs.forEach((v, i) => { if (v > 0) k.push(s('rect', { x: px(i * BW) + .5, y: py(v), width: px(BW) - px(0) - 1, height: HB - py(v), fill: C.cyan, 'fill-opacity': .45 })); });
    const cp = []; for (let i = 0; i <= 200; i++) { const x = Math.max(0.01, HI * i / 200); cp.push(`${px(x)},${py(Math.min(ymax, dens(x)))}`); }
    k.push(s('polyline', { points: cp.join(' '), fill: 'none', stroke: C.ink, 'stroke-width': 2.5 }));
    k.push(s('line', { x1: px(tq), x2: px(tq), y1: HB, y2: HT - 8, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
    k.push(s('line', { x1: X0, x2: X1, y1: HB, y2: HB, stroke: C.line, 'stroke-width': 2 }));
    for (let g = 0; g <= HI; g += NARROW ? 30 : 20) k.push(s('line', { x1: px(g), x2: px(g), y1: HB, y2: HB + 5, stroke: C.muted }), T(Math.min(px(g), X1 - 16), HB + 22, g, C.muted, 13));
    k.push(T(X1, HB + 44, 'weeks', C.muted, 13, 'end'));
    const beyond = n - cnt.reduce((p, q) => p + q, 0);
    k.push(T(X1, HT - 16, beyond ? `${n} boxes (${beyond} beyond ${HI} wk)` : `${n} boxes`, C.cyan, 14, 'end', 700));
    svg.replaceChildren(...k);
    const P = cdf(tq);
    const mean = n ? lives.reduce((x, y) => x + y, 0) / n : 0;
    const sdv = n > 1 ? Math.sqrt(lives.reduce((x, y) => x + (y - mean) ** 2, 0) / (n - 1)) : NaN;   // needs 2+ boxes
    const within = n ? lives.filter(x => x <= tq).length / n : 0;
    const msd = mode === 'sum' ? Math.sqrt(K) * TH : K * TH;
    fbox(box, [
      mode === 'sum' ? (K === 1 ? 'T = one gap' : `T = gap₁ + … + gap${K}`) : `T = ${K} × one gap  (trap)`,
      `model mean = ${K} × ${TH} = ${K * TH} wk`,
      `model SD   = ${fmt(Math.round(msd * 10) / 10)} wk`,
      [`chance used up within ${tq} wk ≈ ${(P * 100).toFixed(1)}%`, C.amber],
      n ? [`sim: mean ${mean.toFixed(1)}, SD ${n > 1 ? sdv.toFixed(1) : 'needs 2+ boxes'}, ≤${tq}: ${(within * 100).toFixed(1)}%`, C.cyan] : ['sim: no boxes yet', C.muted]]);
    note.textContent = K === 1 ? 'One gap: this is the exponential law, highest at zero.'
      : mode === 'sum' ? 'Hardly any box ends near zero: all its heads would have to fail almost at once.'
      : 'One gap times ' + K + ' has the same average, but nothing cancels, so it swings much more.';
    chal.update({ mode, K, TH, tq, n });
  }
  draw();
}
