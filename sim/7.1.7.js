// 7.1.7 Try it: planning sample size.
// The learner slides the number of bottles (spread 4 g), the drift that matters and the power goal.
// More bottles shrink the standard error, so the same drift is more steps and the moved hill slides past
// the cut-off. The planning rule n = ((1.96 + z_power) × 4 ÷ drift)², rounded up, is shown step by step.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const SIG = 4, ZC = 1.959964, ZP = { '0.8': 0.841621, '0.9': 1.281552 };
  let n = 16, D = 2, goal = '0.8', hist = null, anim = 0;
  const runs = {};

  const svg = s('svg', { viewBox: '0 0 700 430' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const nIn = h('input', { type: 'range', min: 2, max: 700, step: 1, value: n, 'aria-label': 'Number of bottles', style: { flex: '1 1 10rem' }, oninput: () => setN(+nIn.value) });
  const dIn = h('input', { type: 'range', min: 0.5, max: 4, step: 0.5, value: D, 'aria-label': 'Drift that matters, grams', style: { flex: '1 1 10rem' }, oninput: () => { D = +dIn.value; reset(); } });
  const nLab = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '4.5rem' } }), dLab = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '4.5rem' } });
  const gBtns = Object.keys(ZP).map(g => { const b = btn(`goal ${Math.round(+g * 100)}% power`, () => { goal = g; draw(); }); b.dataset.g = g; return b; });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: how many bottles do we need?'),
    h('p', { class: 'sub' }, 'Bottles spread with 4 grams. Slide the number of bottles and watch the drifted hill slide past the cut-off. Then let the rule plan the number for you.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Bottles'), nIn, nLab),
        h('div', { class: 'sim-row' }, btn('− 1 bottle', () => setN(n - 1)), btn('+ 1 bottle', () => setN(n + 1)), btn('Use the planned number', () => setN(plan()), 'go')),
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Drift'), dIn, dLab),
        h('div', { class: 'sim-row' }, ...gBtns),
        h('div', { class: 'sim-row' },
          btn('Run 1,000 inspections', run),
          btn('Start again', () => { goal = '0.8'; D = 2; dIn.value = 2; setN(16); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function Phi(x) {
    const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2);
    const q = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - q : q;
  }
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const steps = (m, d) => d * Math.sqrt(m) / SIG;
  const power = (m, d) => Phi(steps(m, d) - ZC) + Phi(-steps(m, d) - ZC);
  const raw = () => Math.pow((ZC + ZP[goal]) * SIG / D, 2);
  const plan = () => Math.ceil(raw() - 1e-9);
  const pc = x => (100 * x).toFixed(1) + '%';

  const chal = challenges(ch, [
    { text: 'Keep a 2-gram drift. Find the smallest number of bottles that gives at least 80% power.',
      check: st => st.D === 2 && power(st.n, 2) >= 0.8 && power(st.n - 1, 2) < 0.8,
      why: '32 bottles: power 80.7%. With 31 it is 79.5%. The rule agrees: (2.802 × 4 ÷ 2)² ≈ 31.4, rounded up to 32.' },
    { text: 'The manager now cares about a 1-gram drift. Plan the bottles for 80% power.',
      check: st => st.D === 1 && st.goal === '0.8' && st.n === 126,
      why: '126 bottles: (2.802 × 4 ÷ 1)² ≈ 125.6, rounded up. Half the drift needs about four times the bottles.' },
    { text: 'Keep 32 bottles but set the drift to 1 gram. Is the test still strong enough?',
      check: st => st.n === 32 && st.D === 1,
      why: 'No: the drift is only 1.41 steps, and power falls to about 29%. A test planned for 2 grams misses most 1-gram drifts.' },
    { text: 'Back to a 2-gram drift: plan the bottles for 90% power instead of 80%.',
      check: st => st.D === 2 && st.goal === '0.9' && st.n === 43,
      why: '43 bottles: (1.960 + 1.282) × 4 ÷ 2 = 6.484, squared ≈ 42.04, rounded up. More power costs more bottles.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 20, X1 = VW - 20, ZL = -4, ZR = 10, CB = 215, CH = 150, HB = 410, HH = 110, NB = 140;
  svg.setAttribute('viewBox', `0 0 ${VW} 430`);
  const zx = v => X0 + (Math.max(ZL, Math.min(ZR, v)) - ZL) / (ZR - ZL) * (X1 - X0);
  const cy = (v, c) => CB - CH * Math.exp(-(v - c) * (v - c) / 2);
  function area(lo, hi, c) {
    lo = Math.max(lo, ZL); hi = Math.min(hi, ZR);
    if (hi <= lo) return '';
    let d = `M${zx(lo)},${CB}`;
    for (let i = 0; i <= 60; i++) { const v = lo + (hi - lo) * i / 60; d += ` L${zx(v)},${cy(v, c)}`; }
    return d + ` L${zx(hi)},${CB} Z`;
  }
  const curve = c => { let d = ''; for (let i = 0; i <= 200; i++) { const v = ZL + (ZR - ZL) * i / 200; d += (i ? ' L' : 'M') + `${zx(v)},${cy(v, c)}`; } return d; };

  function reset() { hist = null; cancelAnimationFrame(anim); draw(); }
  function setN(v) { n = Math.max(2, Math.min(700, Math.round(v))); nIn.value = n; reset(); }

  function run() {
    cancelAnimationFrame(anim);
    const d0 = steps(n, D), key = `${n}|${D}`;
    hist = { n: 0, alarms: 0, bA: new Array(NB).fill(0), bM: new Array(NB).fill(0) };
    const step = () => {
      for (let i = 0; i < 25 && hist.n < 1000; i++) {
        const z = d0 + randn(), b = Math.max(0, Math.min(NB - 1, Math.floor((z - ZL) * 10)));
        hist.n++;
        if (Math.abs(z) > ZC) { hist.alarms++; hist.bA[b]++; } else hist.bM[b]++;
      }
      if (hist.n >= 1000) runs[key] = (runs[key] || 0) + 1000;
      draw();
      if (hist.n < 1000) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  function draw() {
    gBtns.forEach(b => { b.className = 'sim-btn ' + (b.dataset.g === goal ? 'go' : ''); });
    const se = SIG / Math.sqrt(n), st = steps(n, D), pw = power(n, D), ok = pw >= +goal, k = [];
    const mono = { 'font-family': 'Consolas', 'text-anchor': 'middle' };
    k.push(s('path', { d: curve(0), fill: 'none', stroke: C.muted, 'stroke-width': 2, 'stroke-dasharray': '5 5' }),
      s('path', { d: area(-ZC, ZC, st), fill: C.pink, 'fill-opacity': .45 }),
      s('path', { d: area(ZC, ZR, st), fill: C.green, 'fill-opacity': .6 }),
      s('path', { d: curve(st), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }),
      s('line', { x1: X0, x2: X1, y1: CB, y2: CB, stroke: C.muted, 'stroke-width': 2 }));
    for (let v = ZL; v <= ZR; v += 2) k.push(s('text', { x: zx(v), y: CB + 18 * F, fill: C.muted, 'font-size': 13 * F, ...mono }, v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0'));
    [-ZC, ZC].forEach(v => {
      const y = CB - CH - 4;
      k.push(s('line', { x1: zx(v), x2: zx(v), y1: CB, y2: y, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '6 5' }),
        s('text', { x: zx(v), y: y - 6, fill: C.amber, 'font-size': 13 * F, 'font-weight': 700, ...mono }, (v > 0 ? '+' : '−') + '1.96'));
    });
    if (st > ZR) k.push(s('text', { x: X1, y: CB - 20, fill: C.cyan, 'font-size': 13 * F, 'text-anchor': 'end', 'font-family': 'Consolas' }, `hill at ${st.toFixed(1)} →`));
    k.push(s('text', { x: X0, y: 22 * F, fill: ok ? C.green : C.pink, 'font-size': 15 * F, 'font-weight': 700, 'font-family': 'Consolas' }, `power = ${pc(pw)}`),
      s('text', { x: X1, y: 22 * F, fill: C.cyan, 'font-size': 15 * F, 'font-weight': 700, 'font-family': 'Consolas', 'text-anchor': 'end' }, `drift = ${st.toFixed(2)} steps`),
      s('text', { x: (X0 + X1) / 2, y: CB + 40 * F, fill: C.muted, 'font-size': NARROW ? 15 : 13, 'text-anchor': 'middle' }, 'dashed: perfect machine · blue: drifted machine'),
      s('text', { x: (X0 + X1) / 2, y: CB + 56 * F, fill: C.muted, 'font-size': NARROW ? 15 : 13, 'text-anchor': 'middle' }, 'green: drift caught · pink: drift missed'));

    k.push(s('line', { x1: X0, x2: X1, y1: HB, y2: HB, stroke: C.muted }));
    if (!hist) {
      k.push(s('text', { x: (X0 + X1) / 2, y: HB - 30, fill: C.muted, 'font-size': 14 * F, 'text-anchor': 'middle' }, 'Run 1,000 inspections to check the power.'));
    } else {
      const bw = (X1 - X0) / NB, top = Math.max(45, ...hist.bA.map((v, i) => v + hist.bM[i])), u = (HH - 30) / top;
      for (let i = 0; i < NB; i++) {
        const x = X0 + i * bw, a = hist.bA[i], m = hist.bM[i];
        if (m) k.push(s('rect', { x, y: HB - m * u, width: bw, height: m * u, fill: C.pink, 'fill-opacity': .8 }));
        if (a) k.push(s('rect', { x, y: HB - (m + a) * u, width: bw, height: a * u, fill: C.green, 'fill-opacity': .9 }));
      }
      k.push(s('text', { x: X0, y: HB - HH + 4, fill: C.green, 'font-size': 14 * F, 'font-weight': 700, 'font-family': 'Consolas' }, `alarms: ${hist.alarms} of ${hist.n}`));
    }
    svg.replaceChildren(...k);

    const zs = ZP[goal].toFixed(3), sum = (ZC + ZP[goal]).toFixed(3), r = raw();
    const lines = [`SE = 4 ÷ √${n} = ${se.toFixed(3)} g`, `drift = ${D} ÷ ${se.toFixed(3)} = ${st.toFixed(2)} steps`,
      [`power = ${pc(pw)} ${ok ? '≥' : '<'} goal ${Math.round(+goal * 100)}%`, ok ? C.green : C.pink],
      ['plan: 1.960 + ' + zs + ' = ' + sum, C.amber],
      [`n = (${sum} × 4 ÷ ${D})² ≈ ${r.toFixed(1)} → ${plan()} bottles`, C.amber]];
    if (hist) lines.push([`simulated: ${hist.alarms} of ${hist.n} = ${pc(hist.alarms / Math.max(1, hist.n))}`, C.cyan]);
    fbox(box, lines);
    note.textContent = n < plan() ? `Too few bottles: a real ${D}-gram drift is missed ${pc(1 - pw)} of the time. Add bottles to make the ruler finer.`
      : n === plan() ? 'This is the planned number: the smallest that reaches the goal by the rule. Decide first which drift truly matters.'
      : 'More bottles than planned: more power, but each extra bottle costs time.';
    nLab.textContent = `${n} bottles`; dLab.textContent = `${D} g`;
    chal.update({ n, D, goal, runs });
  }
  draw();
  return () => cancelAnimationFrame(anim);
}
