// 6.1.6 Try it: likelihood.
// Monday's four fills stay fixed: 499, 500, 502, 503 ml. Slide a candidate average; the bell (SD 2, peak = 1)
// gives a height above each dot. Likelihood = the four heights multiplied. Tried candidates are kept as bars.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 420, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const MON = [499, 500, 502, 503];
  let data = MON.slice(), cand = 497, tried = new Map(), fresh = false;
  const ht = (x, c) => Math.exp(-((x - c) ** 2) / 8);
  const like = c => data.reduce((p, x) => p * ht(x, c), 1);

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const cOut = h('b', { style: { color: C.amber, minWidth: '4.5em' } });
  const cIn = h('input', { type: 'range', min: 496, max: 506, step: 0.5, value: cand, style: { flex: '1 1 8rem' } });
  cIn.addEventListener('input', () => { cand = +cIn.value; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the data stay, the bell moves'),
    h('p', { class: 'sub' }, 'Slide the candidate average. Read the bell’s height above each fill, then multiply: that is the likelihood of the candidate.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('label', { class: 'sim-row' }, h('span', {}, 'Candidate'), cIn, cOut),
        h('div', { class: 'sim-row' },
          btn('Monday’s data', () => { data = MON.slice(); tried = new Map(); fresh = false; draw(); }),
          btn('New data (4 new fills)', () => { const m = 498 + Math.floor(Math.random() * 7); data = Array.from({ length: 4 }, () => Math.round(m + 2 * gauss())); tried = new Map(); fresh = true; cand = 496; cIn.value = 496; draw(); }, 'go'))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'On Monday’s data, try the candidate 500. What is its score?',
      check: st => !st.fresh && st.cand === 500, why: 'About 0.88 × 1 × 0.61 × 0.32 ≈ 0.17.' },
    { text: 'Find the candidate that scores about 0.29.',
      check: st => !st.fresh && st.cand === 501, why: '501: the dots are 2, 1, 1 and 2 away, so the heights are all high.' },
    { text: 'Try 499. Why is its score so poor?',
      check: st => !st.fresh && st.cand === 499, why: 'About 0.04: the dot at 503 is 4 ml away, where the bell is almost flat on the floor.' },
    { text: 'Press “New data”, then find the candidate with the highest score.',
      check: st => st.fresh && st.best, why: 'The best candidate moved with the data: the data vote on the hidden average.' },
  ]);

  const X0 = NARROW ? 18 : 28, X1 = VW - 18, LO = 494, HI = 508, BB = 210, BT = 50;
  const px = v => X0 + (v - LO) / (HI - LO) * (X1 - X0), py = y => BB - y * (BB - BT);
  function draw() {
    cOut.textContent = cand + ' ml'; tried.set(cand, like(cand));
    const k = [];
    const cp = []; for (let i = 0; i <= 200; i++) { const x = LO + (HI - LO) * i / 200; cp.push(`${px(x)},${py(ht(x, cand))}`); }
    k.push(s('polyline', { points: cp.join(' '), fill: 'none', stroke: C.violet, 'stroke-width': 3 }));
    k.push(s('line', { x1: px(cand), x2: px(cand), y1: BB, y2: BT - 6, stroke: C.violet, 'stroke-dasharray': '4 4' }));
    k.push(T(px(cand), BT - 14, `candidate ${cand}`, C.violet, 13, 'middle', 700));
    const sorted = data.slice().sort((a, b) => a - b);
    sorted.forEach((x, i) => {
      const y = py(ht(x, cand));
      k.push(s('line', { x1: px(x), x2: px(x), y1: BB, y2: y, stroke: C.amber, 'stroke-width': 2.5 }), s('circle', { cx: px(x), cy: y, r: 5, fill: C.amber }));
      k.push(s('circle', { cx: px(x), cy: BB, r: 7, fill: C.cyan }));
    });
    k.push(s('line', { x1: X0, x2: X1, y1: BB, y2: BB, stroke: C.line, 'stroke-width': 2 }));
    for (let g = 496; g <= 506; g += 2) k.push(T(px(g), BB + 22, g, C.muted, 13));
    // tried candidates
    const LB = 380, LT = 270, best = Math.max(...tried.values());
    k.push(T(X0, LT - 16, 'SCORES OF CANDIDATES YOU TRIED', C.muted, 13, 'start', 700));
    const sc = Math.max(0.4, best * 1.1);
    tried.forEach((L, c) => { const hh = L / sc * (LB - LT); k.push(s('rect', { x: px(c) - 5, y: LB - hh, width: 10, height: hh, rx: 2, fill: c === cand ? C.violet : C.cyan, 'fill-opacity': c === cand ? 1 : .55 })); });
    k.push(s('line', { x1: X0, x2: X1, y1: LB, y2: LB, stroke: C.line, 'stroke-width': 2 }));
    for (let g = 496; g <= 506; g += 2) k.push(T(px(g), LB + 22, g, C.muted, 13));
    svg.replaceChildren(...k);
    const hs = sorted.map(x => ht(x, cand)), L = like(cand);
    const bestPossible = Math.max(...Array.from({ length: 21 }, (_, i) => like(496 + i / 2)));
    fbox(box, [
      `fills: ${sorted.join(', ')} (fixed)`,
      `heights: ${hs.map(v => v.toFixed(2)).join(' × ')}`,
      [`likelihood(${cand}) = ${L.toFixed(3)}`, C.violet],
      [`best so far: ${[...tried.entries()].sort((a, b) => b[1] - a[1])[0][0]} (${best.toFixed(3)})`, C.cyan]]);
    note.textContent = 'A likelihood is a fit score, not a chance: 0.29 does not mean a 29% chance that the average is 501.';
    chal.update({ cand, fresh, best: Math.abs(L - bestPossible) < 1e-12 });
  }
  draw();
}
