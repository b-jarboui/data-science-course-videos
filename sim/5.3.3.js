// 5.3.3 Try it: Monte Carlo estimates.
// Each run is one pretend parcel; it is late (30 min) with chance 0.1. Count late runs and divide by runs.
// The estimate is plotted against the number of runs (log scale) and settles near the true chance.
// A "mystery chance" mode hides the truth until the learner reveals it.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 420, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  let P = 0.1, mystery = false, revealed = false, revealedAt = 0, runs = 0, late = 0, recent = [], path = [], zeroTen = false;
  const RED = '#ef4444', MAXR = 100000;   // the graph's x axis ends at 100,000 runs
  const reset = () => { runs = 0; late = 0; recent = []; path = []; };
  const run = m => {
    m = Math.min(m, MAXR - runs);
    for (let i = 0; i < m; i++) {
      const u = Math.random(), isLate = u >= 1 - P;   // last piece of the ruler
      runs++; if (isLate) late++; recent.push(isLate); if (recent.length > 100) recent.shift();
      if (runs <= 100 || runs % Math.floor(runs / 50) === 0) path.push([runs, late / runs]);
    }
    if (!mystery && runs === 10 && late === 0) zeroTen = true;
    draw();
  };
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const revBtn = btn('Reveal the truth', () => { revealed = true; revealedAt = runs; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: simulate, count, divide'),
    h('p', { class: 'sub' }, 'Each run is one pretend parcel. Late ones glow red. The estimate is late runs ÷ all runs. In the video: 12 ÷ 100 = 0.12, 99 ÷ 1000 = 0.099, 991 ÷ 10000 = 0.0991. Your runs are random, so yours will differ.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('+10 runs', () => run(10), 'go'), btn('+100 runs', () => run(100), 'go'),
          btn('+1000 runs', () => run(1000), 'go'), btn('+10000 runs', () => run(10000), 'go')),
        h('div', { class: 'sim-row' },
          btn('Reset runs', () => { reset(); draw(); }),
          btn('New data: mystery chance', () => { P = Math.round((0.03 + Math.random() * 0.4) * 100) / 100; mystery = true; revealed = false; revealedAt = 0; reset(); draw(); }),
          revBtn,
          btn('Back to the depot (0.1)', () => { P = 0.1; mystery = false; reset(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Reset, then run exactly 100 parcels. What is your estimate?',
      check: st => !st.mystery && st.runs === 100, why: 'Late runs ÷ 100: often near 0.1, but rarely exactly 0.1. That gap is chance error.' },
    { text: 'Keep going to at least 10,000 runs. How close is the estimate now?',
      check: st => !st.mystery && st.runs >= 10000, why: 'Usually within about 0.006 of 0.1: more runs usually give a better estimate.' },
    { text: 'The trap: reset and run only 10 parcels, again and again, until you see no late parcel at all.',
      check: st => st.zeroTen, why: 'This happens about 1 time in 3. With few runs you could wrongly think late parcels never happen.' },
    { text: 'Press “mystery chance”, run at least 10,000 parcels, guess, then reveal the truth.',
      check: st => st.mystery && st.revealedAt >= 10000, why: 'With 10,000 runs your estimate usually lands close to the hidden chance: that is why Monte Carlo works.' },
  ]);

  const X0 = NARROW ? 50 : 60, X1 = VW - 26;
  function draw() {
    revBtn.style.display = mystery && !revealed ? '' : 'none';
    const k = [], est = runs ? late / runs : 0, showTruth = !mystery || revealed;
    // last 100 parcels grid
    k.push(T(16, 22, recent.length ? `LAST ${recent.length} RUNS` : 'NO RUNS YET', C.muted, 13, 'start', 700));
    const cols = 25, gw = (VW - 32) / cols;
    recent.forEach((l, i) => k.push(s('circle', { cx: 16 + gw * (i % cols + .5), cy: 40 + 18 * Math.floor(i / cols), r: Math.min(6, gw * .35), fill: l ? RED : C.cyan, 'fill-opacity': l ? 1 : .45 })));
    // estimate vs runs, log x from 1 to 100000
    const PT = 150, PB = 360, ymax = mystery ? 1 : 0.5;   // fixed axis, so it does not give away the mystery chance
    const lx = n => X0 + Math.log10(Math.min(n, 1e5)) / 5 * (X1 - X0), py = v => PB - Math.min(v, ymax) / ymax * (PB - PT);
    [1, 10, 100, 1000, 10000, 100000].forEach(n => k.push(s('line', { x1: lx(n), x2: lx(n), y1: PT, y2: PB, stroke: C.line }), T(lx(n), PB + 22, n >= 1000 ? (n / 1000) + 'k' : n, C.muted, 13)));
    k.push(T(X1, PB + 44, 'number of runs', C.muted, 13, 'end'));
    [0, ymax / 2, ymax].forEach(v => k.push(T(X0 - 6, py(v) + 5, fmt(Math.round(v * 100) / 100), C.muted, 13, 'end')));
    if (showTruth) k.push(s('line', { x1: X0, x2: X1, y1: py(P), y2: py(P), stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '7 5' }), T(X1, py(P) - 8, `true ${P}`, C.amber, 13, 'end', 700));
    if (path.length) k.push(s('polyline', { points: path.map(([n, v]) => `${lx(n)},${py(v)}`).join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }),
      s('circle', { cx: lx(runs), cy: py(est), r: 6, fill: C.cyan }));
    k.push(s('line', { x1: X0, x2: X1, y1: PB, y2: PB, stroke: C.line, 'stroke-width': 2 }));
    svg.replaceChildren(...k);
    fbox(box, [
      `runs: ${runs}`,
      `late: ${late}`,
      [`estimate = ${late} ÷ ${runs || 'runs'} = ${runs ? est.toFixed(4) : '…'}`, C.cyan],
      [showTruth ? `true chance = ${P}` : 'true chance = hidden', C.amber]]);
    note.textContent = runs >= MAXR ? 'You reached 100,000 runs, the end of the graph. Reset to start again.' : runs && runs < 50 ? 'With few runs the estimate can be far off. Never trust it without asking how many runs it used.'
      : 'Each run is independent: one pretend parcel does not affect another.';
    chal.update({ runs, mystery, revealed, revealedAt, zeroTen });
  }
  draw();
}
