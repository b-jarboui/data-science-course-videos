// 11.1.8 Try it: seasonal decomposition.
// The learner taps a day to split its sales into trend + weekday effect + remainder,
// changes a weekday effect to see the remainder pick up a pattern, and makes new bakeries.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const START = [37, 39, 43, 52, 54, 67, 58, 44, 44, 52, 56, 63, 75, 65, 51, 53, 58, 63, 71, 80, 72, 58, 58, 65, 71, 78, 88, 79];
  let y = START.slice(), sel = 0, a = 0, b = 0, meas = [], eff = [], newCount = 0;
  const r1 = x => Math.round(x * 10) / 10;
  const pm = x => (x < 0 ? '− ' : '+ ') + Math.abs(r1(x));
  const sg = x =>(x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(r1(x));

  function fit() {   // straight line through the four weekly averages, then the average gap for each weekday
    const xs = [4, 11, 18, 25], av = [0, 1, 2, 3].map(w => y.slice(7 * w, 7 * w + 7).reduce((p, q) => p + q, 0) / 7);
    const mx = 14.5, my = av.reduce((p, q) => p + q, 0) / 4;
    b = xs.reduce((p, x, i) => p + (x - mx) * (av[i] - my), 0) / xs.reduce((p, x) => p + (x - mx) ** 2, 0);
    a = my - b * mx;
    meas = DAYS.map((_, k) => r1([0, 1, 2, 3].reduce((p, w) => p + y[7 * w + k] - trend(7 * w + k + 1), 0) / 4));
    eff = meas.slice();
  }
  const trend = d => a + b * d;
  const rem = i => y[i] - trend(i + 1) - eff[i % 7];

  const svg = s('svg', { viewBox: '0 0 700 470' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: split each day into three parts'),
    h('p', { class: 'sub' }, 'Tap a day. Its sales split into the trend, the weekday effect and the remainder. Use −1 / +1 to change the effect of that weekday and watch the remainder.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('◀ Day', () => pick(sel - 1)), btn('Day ▶', () => pick(sel + 1)), selLabel),
        h('div', { class: 'sim-row' }, btn('Effect −1', () => bump(-1)), btn('Effect +1', () => bump(1)),
          btn('Use the measured effects', () => { eff = meas.slice(); draw(); }, 'go')),
        h('div', { class: 'sim-row' },
          btn('New bakery (random)', () => { newBakery(); newCount++; fit(); draw(); }),
          btn('Start again', () => { y = START.slice(); sel = 0; fit(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Tap Saturday of week 3 and read its three parts.',
      check: st => st.sel === 19, why: 'On the lesson data: trend 66 + Saturday effect 15 + remainder −1 = 80 loaves. Every loaf is counted.' },
    { text: 'Tap any Saturday and raise the Saturday effect by 10 loaves.',
      check: st => st.eff[5] >= st.meas[5] + 10 - 1e-9,
      why: 'Now every Saturday leaves about −10 in the remainder. Leftovers that repeat each week mean the split is wrong.' },
    { text: 'Press “Use the measured effects”. Is the remainder small wiggles again?',
      check: st => st.eff.every((e, k) => e === st.meas[k]),
      why: 'Yes: with the average weekday gaps, no weekly pattern is left in the remainder. It looks like noise.' },
    { text: 'Press “New bakery” twice. Do the seven measured effects still add up to zero?',
      check: st => st.newCount >= 2,
      why: 'Always (up to rounding): the effects only move sales around inside the week. The trend carries the level.' },
  ]);

  function newBakery() {
    const base = rnd(30, 55), slope = rnd(0, 2) * 0.5 + 0.5;
    let e;
    do { e = DAYS.slice(0, 6).map(() => rnd(-12, 15)); e.push(-e.reduce((p, q) => p + q, 0)); } while (Math.abs(e[6]) > 15);
    y = Array.from({ length: 28 }, (_, i) => Math.round(base + slope * (i + 1) + e[i % 7] + rnd(-2, 2)));
  }
  function pick(i) { sel = (i + 28) % 28; draw(); }
  function bump(d) { eff[sel % 7] = r1(eff[sel % 7] + d); draw(); }

  // geometry: three panels, one under the other
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 420 : 700, F = NARROW ? 1.15 : 1, X0 = NARROW ? 48 : 70, X1 = VW - 12;
  svg.setAttribute('viewBox', `0 0 ${VW} 470`);
  const P1 = [30, 210], P2 = [250, 330], P3 = [370, 440];   // top/bottom of each panel
  const xd = i => X0 + (X1 - X0) * (i + 0.5) / 28;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const i = Math.floor((toSvg(e).x - X0) / ((X1 - X0) / 28));
    if (i >= 0 && i < 28) pick(i);
  });

  function draw() {
    const k = [], T = (x, yy, txt, col, size = 14, anchor = 'start', w = 400) =>
      k.push(s('text', { x, y: yy, fill: col, 'font-size': size * F, 'font-weight': w, 'text-anchor': anchor, 'font-family': 'Consolas, monospace' }, txt));
    const R = y.map((_, i) => rem(i)), maxRem = Math.max(...R.map(Math.abs));
    // top panel: sales, trend, trend + season
    const lo = Math.min(...y, trend(1)) - 4, hi = Math.max(...y, trend(28)) + 4;
    const yv = v => P1[1] - (v - lo) / (hi - lo) * (P1[1] - P1[0]);
    k.push(s('rect', { x: xd(sel) - (X1 - X0) / 56, y: P1[0] - 8, width: (X1 - X0) / 28, height: P3[1] - P1[0] + 14, fill: '#fff', 'fill-opacity': .07, rx: 4 }));
    for (let w = 1; w < 4; w++) k.push(s('line', { x1: X0 + (X1 - X0) * w / 4, x2: X0 + (X1 - X0) * w / 4, y1: P1[0], y2: P3[1], stroke: C.line }));
    const step = hi - lo > 60 ? 20 : 10;
    for (let g = Math.ceil(lo / step) * step; g <= hi; g += step) {
      k.push(s('line', { x1: X0, x2: X1, y1: yv(g), y2: yv(g), stroke: C.line, 'stroke-dasharray': '3 5' })); T(X0 - 6, yv(g) + 5, g, C.muted, 13, 'end');
    }
    k.push(s('polyline', { points: y.map((v, i) => `${xd(i)},${yv(trend(i + 1) + eff[i % 7])}`).join(' '), fill: 'none', stroke: C.violet, 'stroke-width': 2, 'stroke-dasharray': '6 4' }),
      s('line', { x1: xd(0), x2: xd(27), y1: yv(trend(1)), y2: yv(trend(28)), stroke: C.amber, 'stroke-width': 3 }));
    y.forEach((v, i) => k.push(s('circle', { cx: xd(i), cy: yv(v), r: i === sel ? 6 : 4, fill: C.cyan })));
    T(X0 + 4, P1[0] - 12, 'sales', C.cyan, 14, 'start', 700); T(X0 + 70 * F, P1[0] - 12, 'trend', C.amber, 14, 'start', 700);
    T(X0 + 135 * F, P1[0] - 12, 'trend + weekday', C.violet, 14, 'start', 700);
    // middle panel: weekday effect
    const m2 = (P2[0] + P2[1]) / 2, se = Math.max(15, ...eff.map(Math.abs)), ys = v => m2 - v / se * (P2[1] - P2[0]) / 2;
    k.push(s('line', { x1: X0, x2: X1, y1: m2, y2: m2, stroke: C.muted }));
    y.forEach((_, i) => { const e = eff[i % 7]; k.push(s('rect', { x: xd(i) - 5, y: Math.min(m2, ys(e)), width: 10, height: Math.abs(ys(e) - m2), fill: C.green, 'fill-opacity': i === sel ? 1 : .6 })); });
    T(X0 + 4, P2[0] - 8, 'weekday effect', C.green, 14, 'start', 700); T(X0 - 6, m2 + 5, 0, C.muted, 13, 'end');
    // bottom panel: remainder
    const m3 = (P3[0] + P3[1]) / 2, sr = Math.max(4, maxRem), yr = v => m3 - v / sr * (P3[1] - P3[0]) / 2;
    k.push(s('rect', { x: X0, y: yr(2), width: X1 - X0, height: yr(-2) - yr(2), fill: C.green, 'fill-opacity': .07 }), s('line', { x1: X0, x2: X1, y1: m3, y2: m3, stroke: C.muted }));
    R.forEach((r, i) => k.push(s('rect', { x: xd(i) - 5, y: Math.min(m3, yr(r)), width: 10, height: Math.max(1, Math.abs(yr(r) - m3)), fill: Math.abs(r) > 2.05 ? C.pink : C.cyan, 'fill-opacity': i === sel ? 1 : .7 })));
    T(X0 + 4, P3[0] - 8, 'remainder', C.pink, 14, 'start', 700); T(X0 - 6, m3 + 5, 0, C.muted, 13, 'end');
    for (let w = 0; w < 4; w++) T(X0 + (X1 - X0) * (w + 0.5) / 4, 464, NARROW ? `wk ${w + 1}` : `week ${w + 1}`, C.muted, 13, 'middle');
    svg.replaceChildren(...k);

    const t = r1(trend(sel + 1)), e = eff[sel % 7], r = r1(y[sel] - t - e), sum = r1(eff.reduce((p, q) => p + q, 0));
    fbox(box, [`${DAYS[sel % 7]}, week ${Math.floor(sel / 7) + 1} (day ${sel + 1}): ${y[sel]} loaves`,
      [`trend      ${r1(t)}`, C.amber], [`weekday    ${sg(e)}`, C.green], [`remainder  ${sg(r)}`, C.pink],
      `${r1(t)} ${pm(e)} ${pm(r)} = ${y[sel]}`,
      [`effects: ${eff.map((v, j) => DAYS[j][0] + DAYS[j][1] + sg(v)).join(' ')}`, C.muted],
      [`effects add up to ${sum}`, Math.abs(sum) < 0.25 ? C.green : C.pink]]);
    note.textContent = maxRem > 2.6
      ? `The biggest remainder is ${r1(maxRem)} loaves. If it repeats on the same weekday, the split missed something.`
      : 'The remainder is small wiggles around zero with no weekly pattern: it looks like noise.';
    selLabel.textContent = `${DAYS[sel % 7]} week ${Math.floor(sel / 7) + 1}`;
    chal.update({ sel, eff, meas, newCount });
  }
  fit(); draw();
  return () => {};
}
