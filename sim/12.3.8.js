// 12.3.8 Try it: Bayesian optimization of the penalty weight (0-10).
// A surrogate curve with an uncertainty band is built from past trials; the next trial goes where
// lower confidence bound = predicted score − weight × uncertainty is smallest.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const KN0 = [[0, 2.7], [0.5, 2.4], [1, 2.2], [2, 1.6], [2.7, 1.4], [4, 2.1], [6, 2.6], [8, 3.1], [9, 3.4], [10, 3.6]];
  const START = [0.5, 2, 8], MAXT = 20;
  let knots = KN0, trials = [], kappa = 2, timer = 0, speed = 3, showTrue = false, random = false, stuck = 0;

  const cosi = x => { for (let i = 0; i < knots.length - 1; i++) if (x <= knots[i + 1][0]) { const [a, ya] = knots[i], [b, yb] = knots[i + 1]; return ya + (yb - ya) * (1 - Math.cos(Math.PI * (x - a) / (b - a))) / 2; } return knots[knots.length - 1][1]; };
  const real = x => Math.round(cosi(x) * 10) / 10;           // the cross-validation score of one trial
  const reset = () => { trials = START.map(x => [x, real(x)]); stuck = 0; };
  reset();

  // surrogate model: Gaussian process, smooth kernel, mean = mean of the known scores
  const L = 1.6, SF2 = 0.5, kern = (a, b) => SF2 * Math.exp(-((a - b) ** 2) / (2 * L * L));
  function surrogate() {
    const n = trials.length, xs = trials.map(t => t[0]), m0 = trials.reduce((a, t) => a + t[1], 0) / n;
    const K = xs.map((a, i) => xs.map((b, j) => kern(a, b) + (i === j ? 1e-4 : 0)));
    const Lc = K.map(() => Array(n).fill(0));               // Cholesky
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
      let v = K[i][j]; for (let q = 0; q < j; q++) v -= Lc[i][q] * Lc[j][q];
      Lc[i][j] = i === j ? Math.sqrt(Math.max(v, 1e-12)) : v / Lc[j][j];
    }
    const solve = b => { const y = b.slice(); for (let i = 0; i < n; i++) { for (let q = 0; q < i; q++) y[i] -= Lc[i][q] * y[q]; y[i] /= Lc[i][i]; } return y; };
    const alpha = (() => { const z = solve(trials.map(t => t[1] - m0)); for (let i = n - 1; i >= 0; i--) { for (let q = i + 1; q < n; q++) z[i] -= Lc[q][i] * z[q]; z[i] /= Lc[i][i]; } return z; })();
    return x => { const ks = xs.map(a => kern(a, x)), v = solve(ks);
      return { mu: m0 + ks.reduce((t, k, i) => t + k * alpha[i], 0), sd: Math.sqrt(Math.max(0, SF2 - v.reduce((t, a) => t + a * a, 0))) }; };
  }
  const GRID = Array.from({ length: 101 }, (_, i) => i / 10);
  function nextPick(f) { let bx = 0, bv = Infinity; GRID.forEach(x => { const { mu, sd } = f(x), v = mu - kappa * sd; if (v < bv - 1e-9) { bv = v; bx = x; } }); return bx; }
  function addTrial(x) {
    if (trials.length >= MAXT) { stop(); return; }
    if (kappa === 0 && trials.some(t => Math.abs(t[0] - x) < 0.15)) stuck++;
    trials.push([x, real(x)]); draw();
  }
  const step = () => addTrial(nextPick(surrogate()));

  const svg = s('svg', { viewBox: '0 0 700 440' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const kl = h('span', { class: 'sim-note', style: { margin: 0 } }), sl = h('span', { class: 'sim-note', style: { margin: 0 } });
  const kIn = h('input', { type: 'range', min: 0, max: 4, step: 0.5, value: kappa, oninput: e => { kappa = +e.target.value; draw(); } });
  const sIn = h('input', { type: 'range', min: 1, max: 5, value: speed, oninput: e => { speed = +e.target.value; if (timer) { stop(); play(); } draw(); } });
  const playB = btn('Play', () => (timer ? stop() : play()));
  const trueB = btn('Show the real scores', () => { showTrue = !showTrue; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: let past trials choose the next one'),
    h('p', { class: 'sub' }, 'Dots are trials already run. The amber curve is the surrogate model’s predicted score, the band shows how unsure it is. Step runs the trial with the smallest lower confidence bound. Tap the chart to run a trial yourself.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Step', step, 'go'), playB, btn('Reset', () => { stop(); reset(); draw(); })),
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, kl, kIn),
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, sl, sIn),
        h('div', { class: 'sim-row' }, trueB, btn('New data (random)', () => { stop(); newData(); reset(); draw(); }),
          btn('Lesson data', () => { stop(); knots = KN0; random = false; reset(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function play() { playB.textContent = 'Pause'; timer = setInterval(() => { if (trials.length >= MAXT) stop(); else step(); }, 1500 / speed); }
  function stop() { clearInterval(timer); timer = 0; playB.textContent = 'Play'; }
  function newData() {
    const m = 1 + Math.random() * 8, base = 1.1 + Math.random() * 0.6;
    knots = Array.from({ length: 11 }, (_, i) => [i, base + 0.025 * (i - m) ** 2 + 0.1 * Math.abs(i - m) + Math.random() * 0.25]);
    random = true;
  }

  const best = () => Math.min(...trials.map(t => t[1]));
  const chal = challenges(ch, [
    { text: 'Press Step once. Where does trial 4 go?',
      check: st => st.n >= 4, why: 'Near 4, as in the lesson: a fair predicted score with a wide band gives the smallest bound. Its real score is 2.1, so the best stays 1.6.' },
    { text: 'Set the uncertainty weight to 0 and press Play. What happens?',
      check: st => st.kappa === 0 && st.stuck >= 1, why: 'With weight 0 it only exploits: it keeps testing where it already knows the score, and stops exploring.' },
    { text: 'On the lesson data, Reset, set the weight back to 2, and reach a best score of 1.5 or lower.',
      check: st => !st.random && st.kappa === 2 && st.best <= 1.5, why: 'Each result reshapes the curve and its band, which guides the next trial towards the low part of the valley.' },
    { text: 'Press “New data” and run trials until the best score stops falling.',
      check: st => st.random && st.n >= 9, why: 'The best tested score can only fall or stay the same. Low bounds are hopes, not promises.' },
  ]);

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.1 : 1;
  const X0 = 42, X1 = VW - 14, YT = 14, YB = 250, SMIN = 0.6, SMAX = 4, CY0 = YB + 80, CY1 = CY0 + 80, VH = CY1 + 28;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const xOf = x => X0 + (X1 - X0) * x / 10, yOf = v => YB - (YB - YT) * (v - SMIN) / (SMAX - SMIN);
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (p.x < X0 || p.x > X1 || p.y < YT || p.y > YB) return;
    addTrial(Math.round((p.x - X0) / (X1 - X0) * 100) / 10);
  });

  const r2 = v => fmt(Math.round(v * 100) / 100);
  function draw() {
    const k = [], fs = 13 * F, f = surrogate(), nx = nextPick(f), pn = f(nx), b = best();
    k.push(s('defs', {}, s('clipPath', { id: 'bo-clip' }, s('rect', { x: X0, y: YT, width: X1 - X0, height: YB - YT }))));
    for (const v of [1, 2, 3]) k.push(s('line', { x1: X0, x2: X1, y1: yOf(v), y2: yOf(v), stroke: C.line }),
      s('text', { x: X0 - 6, y: yOf(v) + 5, fill: C.muted, 'font-size': fs, 'text-anchor': 'end', 'font-family': 'Consolas' }, v));
    for (let x = 0; x <= 10; x += 2) k.push(s('text', { x: xOf(x), y: YB + 20, fill: C.muted, 'font-size': fs, 'text-anchor': 'middle', 'font-family': 'Consolas' }, x));
    k.push(s('text', { x: X1, y: YB + 40, fill: C.muted, 'font-size': fs, 'text-anchor': 'end', 'font-family': 'Segoe UI, Arial' }, 'penalty weight →'),
      s('text', { x: X0, y: YB + 40, fill: C.muted, 'font-size': fs, 'font-family': 'Segoe UI, Arial' }, '↑ score'));
    const P = GRID.map(x => ({ x, ...f(x) }));
    const band = [...P.map(p => `${xOf(p.x)},${yOf(p.mu - p.sd)}`), ...P.slice().reverse().map(p => `${xOf(p.x)},${yOf(p.mu + p.sd)}`)].join(' ');
    k.push(s('polygon', { points: band, fill: C.amber, 'fill-opacity': .15, 'clip-path': 'url(#bo-clip)' }));
    if (showTrue) k.push(s('polyline', { points: GRID.map(x => `${xOf(x)},${yOf(cosi(x))}`).join(' '), fill: 'none', stroke: C.muted, 'stroke-width': 2, 'stroke-dasharray': '2 5', 'clip-path': 'url(#bo-clip)' }));
    k.push(s('polyline', { points: P.map(p => `${xOf(p.x)},${yOf(p.mu)}`).join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 3, 'clip-path': 'url(#bo-clip)' }),
      s('polyline', { points: P.map(p => `${xOf(p.x)},${yOf(p.mu - kappa * p.sd)}`).join(' '), fill: 'none', stroke: C.violet, 'stroke-width': 2, 'stroke-dasharray': '7 5', 'clip-path': 'url(#bo-clip)' }),
      s('line', { x1: xOf(nx), x2: xOf(nx), y1: YT, y2: YB, stroke: C.violet, 'stroke-width': 2 }));
    trials.forEach(([x, v], i) => k.push(s('circle', { cx: xOf(x), cy: yOf(v), r: v === b ? 9 : 7, fill: i < START.length ? C.cyan : C.pink, stroke: v === b ? C.green : 'none', 'stroke-width': 3 })));
    // best tested score after each trial
    const seq = []; let m = Infinity; trials.forEach(t => { m = Math.min(m, t[1]); seq.push(m); });
    const n = Math.max(MAXT, trials.length), cx = q => X0 + (X1 - X0) * q / (n - 1), cy = v => CY1 - (CY1 - CY0) * (Math.min(3, Math.max(1, v)) - 1) / 2;
    k.push(s('text', { x: 4, y: CY0 - 10, fill: C.green, 'font-size': fs, 'font-family': 'Segoe UI, Arial' }, `best tested score after each trial (trial ${trials.length})`),
      s('line', { x1: X0, x2: X1, y1: CY1, y2: CY1, stroke: C.line }),
      s('text', { x: X0 - 6, y: CY1 + 5, fill: C.muted, 'font-size': fs, 'text-anchor': 'end', 'font-family': 'Consolas' }, '1'),
      s('text', { x: X0 - 6, y: CY0 + 9, fill: C.muted, 'font-size': fs, 'text-anchor': 'end', 'font-family': 'Consolas' }, '3'),
      s('polyline', { points: seq.map((v, q) => `${cx(q)},${cy(v)}`).join(' '), fill: 'none', stroke: C.green, 'stroke-width': 3 }),
      ...seq.map((v, q) => s('circle', { cx: cx(q), cy: cy(v), r: 3.5, fill: C.green })));
    svg.replaceChildren(...k);

    const lt = trials[trials.length - 1];
    fbox(box, ['bound = predicted − weight × uncertainty',
      [`next: penalty ${fmt(nx)}`, C.violet],
      [`  ${r2(pn.mu)} − ${fmt(kappa)} × ${r2(pn.sd)} = ${r2(pn.mu - kappa * pn.sd)}`, C.violet],
      [`last trial: penalty ${fmt(lt[0])} → score ${lt[1].toFixed(1)}`, C.pink],
      [`best tested: ${b.toFixed(1)} at penalty ${fmt(trials.find(t => t[1] === b)[0])}`, C.green],
      `trials: ${trials.length}${trials.length >= MAXT ? ' (budget used)' : ''}`]);
    note.textContent = kappa === 0 ? 'Weight 0: pure exploitation. It only trusts the curve and ignores what it does not know.'
      : kappa >= 3 ? 'A big weight favours exploration: wide bands win, even where the predicted score is poor.'
      : 'Narrow band near tested points, wide band far from them. The violet dashed line is the lower confidence bound.';
    kl.textContent = `Uncertainty weight: ${fmt(kappa)}`;
    sl.textContent = `Speed: ${speed}`;
    trueB.textContent = showTrue ? 'Hide the real scores' : 'Show the real scores';
    chal.update({ n: trials.length, kappa, stuck, best: b, random });
  }
  draw();
  return () => clearInterval(timer);
}
