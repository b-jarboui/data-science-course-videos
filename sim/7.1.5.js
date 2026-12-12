// 7.1.5 Try it: type I error (false alarm).
// A perfect machine (mean 500, spread 4 g, 16 bottles) is inspected again and again with the two-sided rule.
// Every alarm is a false alarm; the share settles near alpha. Then many days of checks: the chance of at
// least one false alarm in k days is 1 − (1 − alpha)^k, checked by simulating 1,000 stretches of k days.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const CUT = { 0.1: 1.645, 0.05: 1.96, 0.01: 2.576 };
  const NB = 40, KMAX = 40;
  let alpha = 0.05, days = 20, insp = null, stretch = null, anim = 0;
  const done = { 0.1: 0, 0.05: 0, 0.01: 0 }, stretchDone = {};

  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const inspect = () => { let t = 0; for (let i = 0; i < 16; i++) t += 500 + 4 * randn(); return (t / 16 - 500) / 1; };
  const alarm = v => Math.abs(v) > CUT[alpha];
  const pct = x => (100 * x).toFixed(1) + '%';

  const svg = s('svg', { viewBox: '0 0 700 470' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const slider = h('input', { type: 'range', min: 1, max: KMAX, step: 1, value: 20, 'aria-label': 'Number of days',
    style: { flex: '1 1 12rem' }, oninput: () => { days = +slider.value; stretch = null; cancelAnimationFrame(anim); draw(); } });
  const sLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  const aBtns = [0.1, 0.05, 0.01].map(a => { const b = btn(`alpha ${a.toFixed(2)}`, () => { alpha = a; insp = null; stretch = null; cancelAnimationFrame(anim); draw(); }); b.dataset.a = a; return b; });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: count the false alarms'),
    h('p', { class: 'sub' }, 'The machine on the computer is perfect: its long-run mean is exactly 500 g. Every alarm is a false alarm. Run many inspections, then many days of checks.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...aBtns),
        h('div', { class: 'sim-row' },
          btn('Run 1 inspection', () => runInsp(1)),
          btn('Run 1,000 inspections', () => runInsp(1000), 'go')),
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Days of checks'), slider, sLabel),
        h('div', { class: 'sim-row' },
          btn('Run 1,000 stretches of these days', runStretch, 'go'),
          btn('Start again', () => { cancelAnimationFrame(anim); alpha = 0.05; days = 20; insp = null; stretch = null; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With alpha 0.05, run at least 1,000 inspections. About how many are red?', check: x => x.done[0.05] >= 1000,
      why: 'About 50 in 1,000, one in twenty: exactly the two tails beyond ±1.96 hold 5% of the curve.' },
    { text: 'Switch to alpha 0.01 and run 1,000 inspections. What happens to the false alarms?', check: x => x.done[0.01] >= 1000,
      why: 'About 10 in 1,000. A smaller alpha moves the cut-off out to ±2.58, so fewer false alarms.' },
    { text: 'With alpha 0.05, set 20 days and run 1,000 stretches. How often is the perfect machine blamed at least once?', check: x => (x.stretchDone['0.05|20'] || 0) >= 1000,
      why: 'About 64%: no alarm on all 20 days is 0.95 multiplied 20 times ≈ 0.358, and 1 − 0.358 ≈ 0.642.' },
    { text: 'With alpha 0.05, find the fewest days where a perfect machine is more likely than not to get at least one false alarm.', check: x => x.alpha === 0.05 && x.days === 14,
      why: '14 days: 0.95 multiplied 13 times ≈ 0.513 (still above half), but 14 times ≈ 0.488, so at least one alarm ≈ 51.2%.' },
  ]);

  function runInsp(nRun) {
    cancelAnimationFrame(anim);
    if (!insp) insp = { n: 0, a: 0, bn: new Array(NB).fill(0), ba: new Array(NB).fill(0), last: null };
    let left = nRun;
    const step = () => {
      for (let i = 0; i < 40 && left > 0; i++, left--) {
        const v = inspect(), b = Math.max(0, Math.min(NB - 1, Math.floor((v + 4) / 8 * NB)));
        insp.n++; insp.last = v; done[alpha]++;
        if (alarm(v)) { insp.a++; insp.ba[b]++; } else insp.bn[b]++;
      }
      draw();
      if (left > 0) anim = requestAnimationFrame(step);
    };
    if (nRun === 1) step(); else anim = requestAnimationFrame(step);
  }
  function runStretch() {
    cancelAnimationFrame(anim);
    stretch = { n: 0, hit: 0 };
    const key = `${alpha}|${days}`;
    const step = () => {
      for (let i = 0; i < 25 && stretch.n < 1000; i++) {
        let any = false;
        for (let d = 0; d < days; d++) if (alarm(inspect())) { any = true; break; }
        stretch.n++; if (any) stretch.hit++;
      }
      if (stretch.n >= 1000) stretchDone[key] = (stretchDone[key] || 0) + 1000;
      draw();
      if (stretch.n < 1000) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 20, X1 = VW - 20, HB = 190, HH = 140;
  const PX0 = 50 * F, PX1 = VW - 20, PB = 430, PH = 150;
  svg.setAttribute('viewBox', `0 0 ${VW} 470`);
  const zx = v => X0 + (v + 4) / 8 * (X1 - X0);
  const kx = k => PX0 + (k - 1) / (KMAX - 1) * (PX1 - PX0);
  const py = q => PB - q * PH;

  function draw() {
    aBtns.forEach(b => { b.className = 'sim-btn ' + (+b.dataset.a === alpha ? 'go' : ''); });
    const c = CUT[alpha], q0 = 1 - alpha, atLeast = 1 - Math.pow(q0, days), k = [];
    const mono = { 'font-family': 'Consolas', 'text-anchor': 'middle' };
    // inspections: pile of z values, alarms red
    k.push(s('rect', { x: X0, y: HB - HH, width: zx(-c) - X0, height: HH, fill: C.pink, 'fill-opacity': .08 }),
      s('rect', { x: zx(c), y: HB - HH, width: X1 - zx(c), height: HH, fill: C.pink, 'fill-opacity': .08 }),
      s('line', { x1: X0, x2: X1, y1: HB, y2: HB, stroke: C.muted, 'stroke-width': 2 }));
    [-c, c].forEach(v => k.push(s('line', { x1: zx(v), x2: zx(v), y1: HB, y2: HB - HH + 20, stroke: C.pink, 'stroke-width': 2, 'stroke-dasharray': '6 4' }),
      s('text', { x: zx(v), y: HB - HH + 14, fill: C.pink, 'font-size': 13 * F, 'font-weight': 700, ...mono }, (v > 0 ? '+' : '−') + c)));
    for (let v = -4; v <= 4; v += NARROW ? 2 : 1) k.push(s('text', { x: zx(v), y: HB + 18, fill: C.muted, 'font-size': 13 * F, ...mono }, v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0'));
    if (insp && insp.n) {
      const bw = (X1 - X0) / NB, top = Math.max(12, ...insp.bn.map((x, i) => x + insp.ba[i])), u = (HH - 30) / top;
      insp.bn.forEach((x, i) => {
        const xx = X0 + i * bw;
        if (x) k.push(s('rect', { x: xx + 0.5, y: HB - x * u, width: bw - 1, height: x * u, fill: C.cyan, 'fill-opacity': .65 }));
        if (insp.ba[i]) k.push(s('rect', { x: xx + 0.5, y: HB - (x + insp.ba[i]) * u, width: bw - 1, height: insp.ba[i] * u, fill: C.pink, 'fill-opacity': .95 }));
      });
      if (insp.last != null) k.push(s('circle', { cx: zx(Math.max(-4, Math.min(4, insp.last))), cy: HB + 30, r: 6, fill: alarm(insp.last) ? C.pink : C.green }));
    } else k.push(s('text', { x: (X0 + X1) / 2, y: HB - 60, fill: C.muted, 'font-size': 14 * F, 'text-anchor': 'middle' }, 'Run inspections of the perfect machine'));
    k.push(s('text', { x: X0, y: 18, fill: C.pink, 'font-size': 15 * F, 'font-weight': 700, 'font-family': 'Consolas' },
      insp ? `false alarms: ${insp.a} of ${insp.n}` : 'false alarms: 0 of 0'));

    // days: chance of at least one false alarm
    k.push(s('line', { x1: PX0, x2: PX1, y1: PB, y2: PB, stroke: C.muted, 'stroke-width': 2 }),
      s('line', { x1: PX0, x2: PX0, y1: PB, y2: PB - PH, stroke: C.muted }),
      s('line', { x1: PX0, x2: PX1, y1: py(0.5), y2: py(0.5), stroke: C.muted, 'stroke-dasharray': '4 4' }));
    [0, 0.5, 1].forEach(q => k.push(s('text', { x: PX0 - 6, y: py(q) + 5, fill: C.muted, 'font-size': 13 * F, 'font-family': 'Consolas', 'text-anchor': 'end' }, `${q * 100}%`)));
    for (let d = 10; d <= KMAX; d += 10) k.push(s('text', { x: kx(d), y: PB + 18 * F, fill: C.muted, 'font-size': 13 * F, ...mono }, String(d)));
    k.push(s('text', { x: kx(1), y: PB + 18 * F, fill: C.muted, 'font-size': 13 * F, ...mono }, '1'));
    let d = '';
    for (let j = 1; j <= KMAX; j++) d += (j > 1 ? ' L' : 'M') + `${kx(j)},${py(1 - Math.pow(q0, j))}`;
    k.push(s('path', { d, fill: 'none', stroke: C.amber, 'stroke-width': 2.5 }),
      s('line', { x1: kx(days), x2: kx(days), y1: PB, y2: py(atLeast), stroke: C.amber, 'stroke-dasharray': '4 3' }),
      s('circle', { cx: kx(days), cy: py(atLeast), r: 6, fill: C.amber }));
    if (stretch && stretch.n) k.push(s('circle', { cx: kx(days), cy: py(stretch.hit / stretch.n), r: 7, fill: 'none', stroke: C.pink, 'stroke-width': 3 }));
    k.push(s('text', { x: PX0 + 6, y: PB - PH - 12, fill: C.amber, 'font-size': 14 * F, 'font-weight': 700, 'font-family': 'Consolas' },
      `${days} day${days > 1 ? 's' : ''}: at least one alarm ${pct(atLeast)}`));
    svg.replaceChildren(...k);

    const L = [`alpha = ${alpha.toFixed(2)} → alarm if z beyond ±${c}`];
    if (insp && insp.n) L.push([`false alarms: ${insp.a} of ${insp.n} = ${pct(insp.a / insp.n)}`, C.pink]);
    L.push([`no alarm in ${days} day${days > 1 ? 's' : ''} = ${q0.toFixed(2)}^${days} = ${pct(1 - atLeast)}`, C.cyan],
      [`at least one = 1 − ${(1 - atLeast).toFixed(3)} = ${pct(atLeast)}`, C.amber]);
    if (stretch) L.push([`simulated: ${stretch.hit} of ${stretch.n} stretches = ${pct(stretch.hit / Math.max(1, stretch.n))}`, C.pink]);
    fbox(box, L);
    note.textContent = insp && insp.n >= 200
      ? `Every red bar is a type I error: the machine was perfect, yet we said it drifted. The share settles near alpha, ${pct(alpha)}.`
      : 'A type I error is rejecting a true no-change claim: a false alarm. Its chance is alpha, the cut-off you choose.';
    sLabel.textContent = `${days} day${days > 1 ? 's' : ''}`;
    slider.value = days;
    chal.update({ alpha, days, done, stretchDone });
  }
  draw();
  return () => cancelAnimationFrame(anim);
}
