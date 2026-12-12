// 5.3.8 Try it: Monte Carlo error.
// A simulated chance is the mean of 0/1 scores. Its error = √(p(1−p)) ÷ √runs.
// Run one simulation (estimate ± 2 errors), or repeat 100 simulations and count how many land within 2 errors.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 380, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const RUNS = [100, 400, 900, 2500, 10000];
  let R = 100, P = 0.1, ests = [], seen = new Set();
  const sim = () => { let late = 0; for (let i = 0; i < R; i++) if (Math.random() < P) late++; return late / R; };
  const err = () => Math.sqrt(P * (1 - P)) / Math.sqrt(R);

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const rBtns = RUNS.map(r => btn(`${r} runs`, () => { R = r; ests = []; draw(); }));
  const pOut = h('b', { style: { color: C.amber, minWidth: '3em' } });
  const pIn = h('input', { type: 'range', min: 0.05, max: 0.5, step: 0.05, value: P, style: { flex: '1 1 8rem' } });
  pIn.addEventListener('input', () => { P = +pIn.value; ests = []; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: how sure is a simulated chance?'),
    h('p', { class: 'sub' }, 'Each simulation runs many pretend parcels and estimates the chance of a late one. Repeat it to see how much the estimate wobbles.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...rBtns),
        h('div', { class: 'sim-row' },
          btn('Run 1 simulation', () => { ests.push(sim()); draw(); }, 'go'),
          btn('Repeat 100 simulations', () => { for (let i = 0; i < 100; i++) ests.push(sim()); draw(); }, 'go'),
          btn('New data (clear)', () => { ests = []; draw(); })),
        h('label', { class: 'sim-row' }, h('span', {}, 'True chance p'), pIn, pOut)),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With p = 0.1 and 100 runs, run 1 simulation. What is the Monte Carlo error?',
      check: st => st.P === 0.1 && st.R === 100 && st.n >= 1, why: '√(0.1 × 0.9) = 0.3, divided by √100 = 10: an error of 0.03.' },
    { text: 'How many runs give an error of about 0.01?',
      check: st => st.P === 0.1 && st.R === 900, why: '900 runs: 0.3 ÷ 30 = 0.01.' },
    { text: 'Go from 100 to 10,000 runs. How much smaller is the error?',
      check: st => st.P === 0.1 && st.seen.has(100) && st.R === 10000, why: 'A hundred times more runs, ten times smaller error: 0.03 → 0.003.' },
    { text: 'Repeat 100 simulations. About how many land within 2 errors of the truth?',
      check: st => st.n >= 100, why: 'About 95 in 100, as the bell rule says: estimate ± 2 errors usually holds the truth.' },
  ]);

  const X0 = NARROW ? 32 : 40, X1 = VW - X0, AY = 300;
  function draw() {
    rBtns.forEach((e, i) => e.className = 'sim-btn ' + (RUNS[i] === R ? 'go' : '')); pOut.textContent = P.toFixed(2);
    seen.add(R);
    const e = err(), lo = Math.max(0, P - 5 * Math.sqrt(P * (1 - P)) / 10), hi = Math.min(1, P + 5 * Math.sqrt(P * (1 - P)) / 10);
    const px = v => X0 + (v - lo) / (hi - lo) * (X1 - X0), k = [];
    k.push(s('rect', { x: px(P - 2 * e), y: 60, width: px(P + 2 * e) - px(P - 2 * e), height: AY - 60, fill: C.green, 'fill-opacity': .12 }));
    k.push(s('line', { x1: px(P), x2: px(P), y1: 50, y2: AY, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '7 5' }));
    k.push(T(px(P), 40, `true ${P.toFixed(2)}`, C.amber, 13, 'middle', 700));
    // dot stack of estimates
    const bin = (hi - lo) / 100, stacks = new Map();
    ests.forEach(v => {
      const b = Math.round((v - lo) / bin), c = stacks.get(b) || 0; stacks.set(b, c + 1);
      const cy = AY - 5 - c * 6; if (cy > 60) k.push(s('circle', { cx: px(lo + b * bin), cy, r: 2.8, fill: Math.abs(v - P) <= 2 * e ? C.cyan : C.pink }));
    });
    k.push(s('line', { x1: X0, x2: X1, y1: AY, y2: AY, stroke: C.line, 'stroke-width': 2 }));
    const step = (hi - lo) / (NARROW ? 4 : 6);
    for (let i = 0; i <= (NARROW ? 4 : 6); i++) { const v = lo + i * step; k.push(T(px(v), AY + 22, v.toFixed(3), C.muted, 13)); }
    k.push(T(X1, AY + 44, 'estimated chance', C.muted, 13, 'end'));
    k.push(T(X0, 22, `green band: true ± 2 errors (${R} runs)`, C.muted, 13, 'start'));
    if (ests.length) {
      const last = ests[ests.length - 1];
      k.push(s('line', { x1: px(Math.max(lo, last - 2 * e)), x2: px(Math.min(hi, last + 2 * e)), y1: AY + 58 - 4, y2: AY + 58 - 4, stroke: C.violet, 'stroke-width': 4 }), s('circle', { cx: px(last), cy: AY + 54, r: 6, fill: C.violet }));
    }
    svg.replaceChildren(...k);
    const n = ests.length, inside = ests.filter(v => Math.abs(v - P) <= 2 * e).length;
    const last = ests[n - 1];
    fbox(box, [
      `spread of one run = √(${P.toFixed(2)} × ${(1 - P).toFixed(2)}) = ${Math.sqrt(P * (1 - P)).toFixed(3)}`,
      [`error = ${Math.sqrt(P * (1 - P)).toFixed(3)} ÷ √${R} = ${e.toFixed(4)}`, C.amber],
      n ? [`last: ${last.toFixed(3)} ± ${(2 * e).toFixed(3)} → ${(last - 2 * e).toFixed(3)} to ${(last + 2 * e).toFixed(3)}`, C.violet] : ['last: run a simulation', C.muted],
      n ? [`within 2 errors: ${inside} of ${n}`, C.cyan] : ['within 2 errors: …', C.muted]]);
    note.textContent = 'More runs shrink only the chance error inside the simulation. If the model is wrong, a million runs give the wrong answer very precisely.';
    chal.update({ P: Math.round(P * 100) / 100, R, seen, n });
  }
  draw();
}
