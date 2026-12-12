// 7.4.7 Try it: optional stopping.
// The two shifts truly have the same mean, so every alarm is false. Each week the data arrive in K equal
// boxes. The peeking plan tests after every box (all data so far) and stops at the first p < 0.05; the honest
// plan tests once at the end. The learner sets K, runs many weeks, and compares both tallies with the exact
// rates (computed by numerical integration of the running z-score).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  let K = 5, week = null, weeks = 0, peek = 0, end = 0, flip = false, anim = 0;

  const svg = s('svg', { viewBox: '0 0 700 470' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const kIn = h('input', { type: 'range', min: 1, max: 10, step: 1, value: K, 'aria-label': 'Number of looks per week', oninput: () => { K = +kIn.value; clear(); draw(); } });
  const kLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: optional stopping'),
    h('p', { class: 'sub' }, 'Both shifts truly make cookies of the same average weight, so every alarm is a false alarm. The peeker tests after every new box of weights and stops at the first p below 0.05. The planner tests once, at the end.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, h('span', {}, 'Looks per week'), kIn, kLab),
        h('div', { class: 'sim-row' },
          btn('New week (random)', () => { cancelAnimationFrame(anim); run(1); }),
          btn('Run 1,000 weeks', () => animate(1000), 'go'),
          btn('Start again', () => { cancelAnimationFrame(anim); clear(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function Phi(x) {
    const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2);
    const q = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - q : q;
  }
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  // expected chance of at least one alarm in k equal looks at the 0.05 line (Armitage, McPherson and Rowe values)
  const EXACT = [0, 0.05, 0.0831178, 0.1072564, 0.1261690, 0.1416893, 0.1548349, 0.1662265, 0.1762705, 0.1852468, 0.1933566];

  function oneWeek() {
    let S = 0, stop = 0; const ps = [];
    for (let j = 1; j <= K; j++) {
      S += randn();                                    // each box adds fresh weights; z uses all boxes so far
      const p = 2 * Phi(-Math.abs(S / Math.sqrt(j)));
      ps.push(p); if (!stop && p < 0.05) stop = j;
    }
    return { ps, stop, endAlarm: ps[K - 1] < 0.05 };
  }
  function run(m) {
    for (let i = 0; i < m; i++) {
      week = oneWeek(); weeks++;
      if (week.stop) peek++; if (week.endAlarm) end++;
    }
    if (week && week.stop && !week.endAlarm) flip = true;   // only the week on screen counts
    draw();
  }
  function animate(m) {
    cancelAnimationFrame(anim);
    let left = m;
    const step = () => { const k = Math.min(25, left); run(k); left -= k; if (left > 0) anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step);
  }
  function clear() { cancelAnimationFrame(anim); anim = 0; week = null; weeks = 0; peek = 0; end = 0; flip = false; }
  const pc = x => (100 * x).toFixed(1) + '%';
  const smallest10 = () => EXACT.findIndex(r => r >= 0.10);

  const chal = challenges(ch, [
    { text: 'Set 1 look per week and run 1,000 weeks. Are both plans near 5 false alarms per 100 weeks?',
      check: st => st.K === 1 && st.weeks >= 1000,
      why: 'Yes: with one look, peeking and planning are the same test, and the 0.05 line gives about 5 in 100.' },
    { text: 'Now set 5 looks (one per day) and run 1,000 weeks. How often does the peeker raise a false alarm?',
      check: st => st.K === 5 && st.weeks >= 1000,
      why: 'About 14 weeks in 100 (expected 14.2%), nearly three times the planned 5%. The end-of-week test stays near 5%.' },
    { text: 'Find the smallest number of looks where the expected false-alarm rate of peeking reaches 10 in 100.',
      check: st => st.K === smallest10(),
      why: `${smallest10()} looks: ${pc(EXACT[smallest10()])}. Two looks give ${pc(EXACT[2])}. Every extra look is another chance.` },
    { text: 'Run weeks until you see one where the peeker stopped early but the end-of-week test found nothing.',
      check: st => st.flip,
      why: 'Stopping keeps an alarm that the full week of data would have erased. That is why early alarms pile up.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 24 + 44 * F, X1 = VW - 24, PT = 70, PB = 250, TB = 300;
  svg.setAttribute('viewBox', `0 0 ${VW} 492`);
  const lx = j => X0 + (j - 0.5) / K * (X1 - X0);
  // p = 1 at the top, small p lower down: a p-value "falls below the line" as in the lesson
  const py = p => PT + (PB - PT) * Math.min(3, -Math.log10(Math.max(p, 1e-3))) / 3;
  const mono = 'Consolas, monospace';

  function draw() {
    const k = [];
    k.push(s('text', { x: 24, y: 22, fill: C.ink, 'font-size': 14 * F }, week ? 'Latest week: p-value at each look' : 'Run a week to see its p-values'));
    // boxes of weights (pages of the notebook)
    const bw = (X1 - X0) / K;
    for (let j = 1; j <= K; j++) {
      const used = week && (!week.stop || j <= week.stop);
      k.push(s('rect', { x: X0 + (j - 1) * bw + 3, y: 32, width: bw - 6, height: 22, rx: 4, fill: used ? C.cyan : 'none', 'fill-opacity': .3, stroke: C.cyan, 'stroke-opacity': used ? 1 : .35 }),
        s('text', { x: lx(j), y: 48, fill: C.ink, 'font-size': 13 * F, 'text-anchor': 'middle', 'font-family': mono }, j));
    }
    [1, 0.2, 0.05, 0.01, 0.001].forEach(p => k.push(
      s('line', { x1: X0, x2: X1, y1: py(p), y2: py(p), stroke: p === 0.05 ? C.pink : C.line, 'stroke-dasharray': p === 0.05 ? '6 4' : null, 'stroke-width': p === 0.05 ? 2 : 1 }),
      s('text', { x: X0 - 6, y: py(p) + 4, fill: p === 0.05 ? C.pink : C.muted, 'font-size': 13 * F, 'text-anchor': 'end', 'font-family': mono }, p === 1 ? '1' : String(p).replace('0.', '.'))));
    k.push(s('text', { x: X1, y: py(0.05) + 18 * F, fill: C.pink, 'font-size': 13 * F, 'text-anchor': 'end' }, 'alarm below this line (p < 0.05)'));
    if (week) {
      const pts = week.ps.map((p, i) => `${lx(i + 1)},${py(p)}`);
      k.push(s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 2, 'stroke-opacity': .7 }));
      week.ps.forEach((p, i) => {
        const after = week.stop && i + 1 > week.stop;
        k.push(s('circle', { cx: lx(i + 1), cy: py(p), r: 6, fill: p < 0.05 ? C.pink : C.amber, 'fill-opacity': after ? .3 : 1 }));
      });
      if (week.stop) k.push(s('text', { x: Math.max(X0 + 30, Math.min(X1 - 30, lx(week.stop))), y: PB + 22 * F, fill: C.pink, 'font-size': 14 * F, 'font-weight': 700, 'text-anchor': 'middle' }, `STOP at look ${week.stop}`));
      else k.push(s('text', { x: (X0 + X1) / 2, y: PB + 22 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle' }, 'no alarm this week'));
    }
    // tallies of weeks with at least one alarm
    const rows = [['Test once at the end', weeks ? end / weeks : 0, EXACT[1], C.cyan], [`Peek at all ${K} looks`, weeks ? peek / weeks : 0, EXACT[K], C.pink]];
    const BX0 = 24, BX1 = VW - 24, sc = x => BX0 + x / 0.3 * (BX1 - BX0);
    k.push(s('text', { x: BX0, y: TB + 18, fill: C.ink, 'font-size': 14 * F }, `Weeks with an alarm (of ${weeks})`));
    rows.forEach(([name, r, ex, c], i) => {
      const y = TB + 40 + i * 58 * F;
      k.push(s('text', { x: BX0, y: y + 4, fill: c, 'font-size': 13 * F }, name),
        s('rect', { x: BX0, y: y + 12, width: BX1 - BX0, height: 18 * F, rx: 4, fill: C.bg, stroke: C.line }),
        s('rect', { x: BX0, y: y + 12, width: Math.max(0, sc(Math.min(0.3, r)) - BX0), height: 18 * F, rx: 4, fill: c, 'fill-opacity': .7 }),
        s('line', { x1: sc(ex), x2: sc(ex), y1: y + 6, y2: y + 18 * F + 18, stroke: C.amber, 'stroke-width': 3 }),
        s('text', { x: BX1, y: y + 4, fill: C.ink, 'font-size': 13 * F, 'text-anchor': 'end', 'font-family': mono }, weeks ? `${pc(r)} · expected ${pc(ex)}` : `expected ${pc(ex)}`));
    });
    k.push(s('text', { x: BX0, y: 484, fill: C.muted, 'font-size': 13 * F }, 'amber tick = expected rate · bar ends at 30%'));
    svg.replaceChildren(...k);

    fbox(box, [`looks per week: ${K}`, 'shifts truly equal → every alarm is false',
      [`end-only: ${end} of ${weeks} weeks${weeks ? ' = ' + pc(end / weeks) : ''}`, C.cyan],
      [`peeking:  ${peek} of ${weeks} weeks${weeks ? ' = ' + pc(peek / weeks) : ''}`, C.pink],
      [`expected peeking rate: ${pc(EXACT[K])} (planned 5%)`, C.amber],
      [`that is ${(EXACT[K] / 0.05).toFixed(1)} × the planned rate`, C.muted]]);
    note.textContent = K === 1 ? 'With a single look there is nothing to peek at: both plans are one test.'
      : 'Each look uses all the weights so far, so the p-values of one week are linked. Still, every look is one more chance for luck to cross the line. Faded dots show what later looks would have given after the stop.';
    kLab.textContent = `${K} look${K > 1 ? 's' : ''}`;
    chal.update({ K, weeks, flip });
  }
  draw();
  return () => cancelAnimationFrame(anim);
}
