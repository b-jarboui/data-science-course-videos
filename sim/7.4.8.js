// 7.4.8 Try it: reporting a test.
// The learner sets the estimated gap (how much lighter the night cookies are) and the number of cookies
// weighed per shift. The ruler shows the dot (estimate), its 95% confidence interval, zero and the 2-gram
// action line; the app writes the report in order: gap, interval, p-value, decision.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const SD = 1.28, TARGET = 30, ACT = 2;              // spread of one cookie's weight (g), target, action rule
  let est = 0.8, n = 50;

  const svg = s('svg', { viewBox: '0 0 700 300' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const gIn = h('input', { type: 'range', min: -1, max: 4, step: 0.1, value: est, 'aria-label': 'Night cookies lighter by (grams)', oninput: () => { est = +gIn.value; draw(); } });
  const nIn = h('input', { type: 'range', min: 10, max: 400, step: 10, value: n, 'aria-label': 'Cookies weighed per shift', oninput: () => { n = +nIn.value; draw(); } });
  const gLab = h('span', { class: 'sim-note', style: { margin: 0 } }), nLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: report the size, the range and the decision'),
    h('p', { class: 'sub' }, 'The target is 30 g per cookie. The team only changes the night line for a gap bigger than 2 g. Move the sliders: the dot is the estimated gap, the line is its 95% confidence interval. Negative numbers mean night cookies are heavier.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, h('span', {}, 'Night lighter by'), gIn, gLab),
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, h('span', {}, 'Cookies per shift'), nIn, nLab),
        h('div', { class: 'sim-row' },
          btn('New sample (random)', fresh, 'go'),
          btn('Back to the lesson example', () => { est = 0.8; n = 50; sync(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function Phi(x) {
    const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2);
    const q = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - q : q;
  }
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const r1 = x => Math.round(x * 10) / 10;
  function stats() {
    const se = SD * Math.sqrt(2 / n), lo = est - 1.96 * se, hi = est + 1.96 * se, p = 2 * Phi(-Math.abs(est) / se);
    let dec, col;
    const adjust = lo > ACT || hi < -ACT, leave = lo >= -ACT && hi <= ACT;   // a gap over 2 g either way
    if (adjust) { dec = 'The whole range is beyond 2 g: adjust the night line.'; col = C.pink; }
    else if (leave && (lo > 0 || hi < 0)) { dec = 'There is evidence of a gap, but the whole range is within 2 g: leave the line, keep checking.'; col = C.green; }
    else if (leave) { dec = 'No clear gap, and the whole range is within 2 g: leave the line, keep checking.'; col = C.green; }
    else if (lo > 0 || hi < 0) { dec = 'There is evidence of a gap, but the range crosses 2 g: weigh more cookies before deciding.'; col = C.amber; }
    else { dec = 'Too uncertain: the range covers zero and 2 g. Weigh more cookies.'; col = C.amber; }
    const short = adjust ? 'Adjust the night line.' : leave ? 'Leave the line, keep checking.' : 'Weigh more cookies first.';
    return { se, lo, hi, p, dec, col, short };
  }
  const fp = p => p < 0.001 ? '< 0.001' : p.toFixed(p > 0.04 && p < 0.06 ? 4 : 3);   // 0.0499 must not read 0.050
  const g = x => (x < 0 ? '−' : '') + Math.abs(r1(x)).toFixed(1);
  const g2 = x => (x < 0 ? '−' : '') + Math.abs(x).toFixed(2);           // interval ends: 2.04 must not read 2.0
  function sync() { gIn.value = est; nIn.value = n; draw(); }
  function fresh() {                                   // a fresh sample: some true gap, plus sampling noise
    const truth = Math.random() * 3; n = 10 * (2 + Math.floor(Math.random() * 30));
    est = Math.max(-1, Math.min(4, r1(truth + SD * Math.sqrt(2 / n) * randn()))); sync();
  }

  const chal = challenges(ch, [
    { text: 'Find a result with a tiny p-value (below 0.001) where the team still should not change the line.',
      check: st => st.p < 0.001 && st.lo >= -ACT && st.hi <= ACT,
      why: 'Many cookies make p tiny even for a small gap. A small p is evidence of a gap, not of a large gap.' },
    { text: 'Find a result where the team should adjust the night line.',
      check: st => st.lo > ACT || st.hi < -ACT,
      why: 'Right: even the end of the interval nearest zero is beyond 2 g, so the gap is big enough to act on.' },
    { text: 'Find a result with p above 0.05. Where is zero compared with the interval?',
      check: st => st.p >= 0.05,
      why: 'Inside it: when the 95% interval covers zero, the two-sided p-value is above 0.05. Equal means are still plausible.' },
    { text: 'Find a result where p is below 0.05 but the team still cannot decide.',
      check: st => st.p < 0.05 && !(st.lo > ACT || st.hi < -ACT) && !(st.lo >= -ACT && st.hi <= ACT),
      why: 'There is evidence of a gap, but the interval crosses the 2 g line. More cookies would narrow it.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 30, X1 = VW - 30, RY = 170;
  svg.setAttribute('viewBox', `0 0 ${VW} 300`);
  const gx = x => X0 + (x + 1) / 5 * (X1 - X0);
  const cl = x => Math.max(X0 + 18 * F, Math.min(X1 - 18 * F, x));
  const mono = 'Consolas, monospace';

  function draw() {
    const st = stats(), k = [];
    k.push(s('text', { x: X0 - 10, y: 24, fill: C.ink, 'font-size': 14 * F }, NARROW ? 'Night cookies lighter by (g)' : 'How much lighter are night cookies? (grams)'));
    k.push(s('rect', { x: gx(ACT), y: 50, width: X1 - gx(ACT), height: RY + 30 - 50, fill: C.pink, 'fill-opacity': .08 }));
    k.push(s('line', { x1: X0, x2: X1, y1: RY, y2: RY, stroke: C.muted, 'stroke-width': 2 }));
    for (let x = -1; x <= 4; x++) k.push(s('line', { x1: gx(x), x2: gx(x), y1: RY - 6, y2: RY + 6, stroke: C.muted }),
      s('text', { x: gx(x), y: RY + 26 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', 'font-family': mono }, x < 0 ? '−' + -x : x));
    k.push(s('line', { x1: gx(0), x2: gx(0), y1: 56, y2: RY, stroke: C.cyan, 'stroke-dasharray': '4 4' }),
      s('text', { x: gx(0) + 6, y: 66, fill: C.cyan, 'font-size': 13 * F }, 'equal'),
      s('line', { x1: gx(ACT), x2: gx(ACT), y1: 56, y2: RY + 8, stroke: C.pink, 'stroke-width': 2 }),
      s('text', { x: gx(ACT) + 6, y: 66, fill: C.pink, 'font-size': 13 * F }, 'action line'));
    // interval and dot
    const ly = RY - 50, a = Math.max(X0, gx(st.lo)), b = Math.min(X1, gx(st.hi));
    k.push(s('line', { x1: a, x2: b, y1: ly, y2: ly, stroke: C.amber, 'stroke-width': 5, 'stroke-linecap': 'round' }));
    [[st.lo, a], [st.hi, b]].forEach(([v, x]) => { if (x === gx(v)) k.push(s('line', { x1: x, x2: x, y1: ly - 9, y2: ly + 9, stroke: C.amber, 'stroke-width': 3 })); });
    k.push(s('circle', { cx: gx(est), cy: ly, r: 8, fill: C.ink, stroke: C.amber, 'stroke-width': 3 }),
      s('text', { x: cl(gx(est)), y: ly - 18, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': mono }, `${g(est)} g`));
    const wide = b - a > 54 * F;
    if (wide) k.push(s('text', { x: cl(a), y: ly + 26 * F, fill: C.amber, 'font-size': 13 * F, 'text-anchor': 'middle', 'font-family': mono }, g2(st.lo)),
      s('text', { x: cl(b), y: ly + 26 * F, fill: C.amber, 'font-size': 13 * F, 'text-anchor': 'middle', 'font-family': mono }, g2(st.hi)));
    k.push(s('text', { x: X0 - 10, y: RY + 58 * F, fill: st.col, 'font-size': 14 * F, 'font-weight': 700 }, NARROW ? st.short : st.dec));
    k.push(s('text', { x: X0 - 10, y: RY + 82 * F, fill: C.muted, 'font-size': 13 * F }, NARROW ? 'dot = gap · line = 95% interval' : 'dot = estimated gap · amber line = 95% interval'));
    svg.replaceChildren(...k);

    const dir = est >= 0 ? 'lighter' : 'heavier';
    fbox(box, [
      `night mean is ${g(Math.abs(est))} g ${dir} (${(Math.abs(est) / TARGET * 100).toFixed(1)}% of 30 g)`,
      `standard error = 1.28 × √(2/${n}) = ${st.se.toFixed(3)} g`,
      [`95% confidence interval: ${g2(st.lo)} to ${g2(st.hi)} g lighter`, C.amber],
      [`p-value = ${fp(st.p)}`, C.violet],
      [st.dec, st.col],
      [`Report: night cookies ${g(Math.abs(est))} g ${dir} (95% interval ${g2(st.lo)} to ${g2(st.hi)} g lighter; p-value ${st.p < 0.001 ? '< 0.001' : '= ' + fp(st.p)}). Action rule: change the line only for a gap over 2 g.`, C.muted]]);
    note.textContent = st.p < 0.05 && st.hi < ACT ? 'The trap: a small p-value gives evidence that the means differ, not that the gap is large. The ruler shows the size.'
      : 'Order of the report: the size and direction of the gap, its range, the p-value, then the decision.';
    gLab.textContent = `${g(est)} g`; nLab.textContent = `${n}`;
    chal.update({ p: st.p, lo: st.lo, hi: st.hi });
  }
  draw();
}
