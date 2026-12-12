// 12.3.7 Try it: grid search vs random search on a map of settings
// (penalty weight 0-10 left to right, smoothing 0-1 bottom to top) with a fixed trial budget.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const LESSON = [[0.5, 0.7], [2, 0.1], [4, 0.9], [8, 0.4]];
  const KNOTS0 = [[0, 2.7], [0.5, 2.4], [1, 2.2], [2, 1.6], [2.7, 1.4], [4, 2.1], [6, 2.6], [8, 3.1], [9, 3.4], [10, 3.6]];
  let knots = KNOTS0, smoothW = 0, smoothC = 0.5;   // example score map: the lesson's has no smoothing effect
  let budget = 4, method = 'lesson', pts = LESSON.map(p => p.slice()), shown = 0, manual = [], showMap = false, timer = 0, runs = null;

  const cosi = (x, ks) => {        // smooth, monotone between knots
    for (let i = 0; i < ks.length - 1; i++) if (x <= ks[i + 1][0]) { const [a, ya] = ks[i], [b, yb] = ks[i + 1], t = (1 - Math.cos(Math.PI * (x - a) / (b - a))) / 2; return ya + (yb - ya) * t; }
    return ks[ks.length - 1][1];
  };
  const score = (p, sm) => Math.round((cosi(p, knots) + smoothW * (sm - smoothC) ** 2) * 10) / 10;
  function gridPts(b) {
    const r = Math.max(1, Math.floor(Math.sqrt(b))), c = Math.ceil(b / r), out = [];
    for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) if (out.length < b)
      out.push([c > 1 ? 1 + 8 * i / (c - 1) : 5, r > 1 ? Math.round((0.2 + 0.6 * j / (r - 1)) * 100) / 100 : 0.5]);
    return out;
  }
  const randPts = b => Array.from({ length: b }, () => [Math.round(Math.random() * 100) / 10, Math.round(Math.random() * 100) / 100]);
  const tested = () => [...pts.slice(0, shown), ...manual];
  const bestOf = list => list.length ? Math.min(...list.map(([p, sm]) => score(p, sm))) : null;

  const svg = s('svg', { viewBox: '0 0 700 440' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const bl = h('span', { class: 'sim-note', style: { margin: 0 } });
  const bIn = h('input', { type: 'range', min: 2, max: 16, value: budget, oninput: e => { budget = +e.target.value; start(method === 'grid' ? 'grid' : 'random'); } });
  const playB = btn('Play', () => (timer ? stop() : play()));
  const mapB = btn('Show the hidden score map', () => { showMap = !showMap; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: spend your trial budget well'),
    h('p', { class: 'sub' }, 'Each point on the map is one pair of settings. Testing a pair (one trial) gives its cross-validation score: smaller is better. Press Step to run the next trial, or tap the map to test a pair yourself.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Step', () => { if (shown < pts.length) { shown++; draw(); } }, 'go'), playB, btn('Reset', () => { stop(); shown = 0; manual = []; draw(); })),
        h('div', { class: 'sim-row' }, btn('Grid search', () => start('grid')), btn('Random search', () => start('random')), btn('Lesson trials', () => { budget = 4; bIn.value = 4; knots = KNOTS0; smoothW = 0; smoothC = 0.5; start('lesson'); })),
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, bl, bIn),
        h('div', { class: 'sim-row' }, btn('Run 500 searches of each', () => { runs = compare(); draw(); }), mapB,
          btn('New data (random)', () => { newMap(); start(method === 'grid' ? 'grid' : 'random'); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function start(m) { stop(); method = m; pts = m === 'grid' ? gridPts(budget) : m === 'lesson' ? LESSON.map(p => p.slice()) : randPts(budget); shown = 0; manual = []; runs = null; draw(); }
  function play() { playB.textContent = 'Pause'; timer = setInterval(() => { if (shown < pts.length) { shown++; draw(); } else stop(); }, 650); }
  function stop() { clearInterval(timer); timer = 0; playB.textContent = 'Play'; }
  function newMap() {
    const m = 1 + Math.random() * 8, base = 1.0 + Math.random() * 0.3;   // lowest score stays below 1.6, so challenge 4 is always possible
    knots = Array.from({ length: 11 }, (_, i) => [i, base + 0.03 * (i - m) ** 2 + 0.12 * Math.abs(i - m) + Math.random() * 0.15]);
    smoothW = Math.random() * 1.2; smoothC = Math.random();
  }
  function compare() {
    const g = bestOf(gridPts(budget)); let r = 0;
    for (let t = 0; t < 500; t++) r += bestOf(randPts(budget));
    return { b: budget, grid: g, rand: r / 500 };
  }

  const chal = challenges(ch, [
    { text: 'With the lesson trials, press Step four times. What is the best score?',
      check: st => st.method === 'lesson' && st.shown === 4, why: '1.6, found at trial 2 (penalty 2, smoothing 0.1). The best score falls from 2.4 to 1.6, then stays.' },
    { text: 'Run a grid search with a budget of 4. Is its best score better or worse than 1.6?',
      check: st => st.method === 'grid' && st.budget === 4 && st.shown === 4, why: 'Worse: 2.2. The grid spent four trials on only two penalty weights, 1 and 9.' },
    { text: 'On the lesson’s map with a budget of 4, press “Run 500 searches of each”.',
      check: st => st.runs && st.runs.b === 4 && st.lessonMap, why: 'On average random search does better, because it tries more different penalty weights, the setting that matters.' },
    { text: 'Show the hidden score map and tap the map to find a pair with a score below 1.6.',
      check: st => st.manualBest != null && st.manualBest < 1.6, why: 'The best area is narrow. With very few trials, random search can miss it.' },
  ]);

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.1 : 1;
  const MX0 = 46, MX1 = VW - 14, MY0 = 14, MY1 = NARROW ? 250 : 260, CY0 = MY1 + 82, CY1 = CY0 + 90, VH = CY1 + 28;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const xOf = p => MX0 + (MX1 - MX0) * p / 10, yOf = sm => MY1 - (MY1 - MY0) * sm;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (p.x < MX0 || p.x > MX1 || p.y < MY0 || p.y > MY1) return;
    manual.push([Math.round((p.x - MX0) / (MX1 - MX0) * 100) / 10, Math.round((MY1 - p.y) / (MY1 - MY0) * 100) / 100]); draw();
  });

  function draw() {
    const k = [], fs = 13 * F, list = tested(), best = bestOf(list);
    if (showMap) for (let i = 0; i < 25; i++) for (let j = 0; j < 10; j++) {
      const v = score((i + 0.5) * 0.4, (j + 0.5) / 10), t = Math.max(0, Math.min(1, (v - 1.4) / 2.2));
      k.push(s('rect', { x: xOf(i * 0.4), y: yOf((j + 1) / 10), width: (MX1 - MX0) / 25 + 0.5, height: (MY1 - MY0) / 10 + 0.5, fill: `hsl(${150 - 150 * t},70%,45%)`, 'fill-opacity': .35 }));
    }
    k.push(s('rect', { x: MX0, y: MY0, width: MX1 - MX0, height: MY1 - MY0, fill: 'none', stroke: C.line, 'stroke-width': 2 }));
    for (let p = 0; p <= 10; p += 2) k.push(s('text', { x: xOf(p), y: MY1 + 20, fill: C.muted, 'font-size': fs, 'text-anchor': 'middle', 'font-family': 'Consolas' }, p));
    for (const sm of [0, 0.5, 1]) k.push(s('text', { x: MX0 - 6, y: yOf(sm) + 5, fill: C.muted, 'font-size': fs, 'text-anchor': 'end', 'font-family': 'Consolas' }, sm));
    k.push(s('text', { x: MX1, y: MY1 + 40, fill: C.muted, 'font-size': fs, 'text-anchor': 'end', 'font-family': 'Segoe UI, Arial' }, 'penalty weight →'),
      s('text', { x: MX0, y: MY1 + 40, fill: C.muted, 'font-size': fs, 'font-family': 'Segoe UI, Arial' }, '↑ smoothing'));
    pts.slice(shown).forEach(([p, sm]) => k.push(s('circle', { cx: xOf(p), cy: yOf(sm), r: 7, fill: 'none', stroke: C.muted, 'stroke-dasharray': '3 3' })));
    list.forEach(([p, sm], q) => {
      const v = score(p, sm), isB = v === best, man = q >= shown;
      k.push(s('circle', { cx: xOf(p), cy: yOf(sm), r: isB ? 10 : 8, fill: man ? C.violet : C.cyan, stroke: isB ? C.green : 'none', 'stroke-width': 3 }));
    });
    // best score after each trial
    const seq = []; let b = Infinity; list.forEach(([p, sm]) => { b = Math.min(b, score(p, sm)); seq.push(b); });
    const n = Math.max(budget, list.length, 2), cx = q => MX0 + (MX1 - MX0) * q / (n - 1), cy = v => CY1 - (CY1 - CY0) * (Math.min(3.8, Math.max(1.4, v)) - 1.4) / 2.4;
    k.push(s('text', { x: 4, y: CY0 - 10, fill: C.green, 'font-size': fs, 'font-family': 'Segoe UI, Arial' }, 'best score so far, after each trial'),
      s('line', { x1: MX0, x2: MX1, y1: CY1, y2: CY1, stroke: C.line }),
      s('text', { x: MX0 - 6, y: CY1 + 5, fill: C.muted, 'font-size': fs, 'text-anchor': 'end', 'font-family': 'Consolas' }, '1.4'),
      s('text', { x: MX0 - 6, y: CY0 + 9, fill: C.muted, 'font-size': fs, 'text-anchor': 'end', 'font-family': 'Consolas' }, '3.8'),
      s('text', { x: MX1, y: CY1 + 20, fill: C.muted, 'font-size': fs, 'text-anchor': 'end', 'font-family': 'Segoe UI, Arial' }, `trial 1 to ${n}`));
    if (seq.length) k.push(s('polyline', { points: seq.map((v, q) => `${cx(q)},${cy(v)}`).join(' '), fill: 'none', stroke: C.green, 'stroke-width': 3 }),
      ...seq.map((v, q) => s('circle', { cx: cx(q), cy: cy(v), r: 4, fill: C.green })));
    svg.replaceChildren(...k);

    const last = list.slice(-4).map(([p, sm]) => `(${fmt(p)}, ${fmt(sm)}) → ${score(p, sm).toFixed(1)}`);
    fbox(box, [[`method: ${method === 'lesson' ? 'lesson’s random trials' : method + ' search'}, budget ${pts.length}`, C.ink],
      `trials run: ${shown} of ${pts.length}${manual.length ? ` + ${manual.length} by you` : ''}`,
      ...(list.length > 4 ? ['…'] : []), ...last.map(t => [t, C.cyan]),
      [`best score = smallest score = ${best == null ? '–' : best.toFixed(1)}`, C.green],
      ...(runs ? [[`500 searches, budget ${runs.b}:`, C.amber], [`grid best ${runs.grid.toFixed(2)}, random best on average ${runs.rand.toFixed(2)}`, C.amber]] : [])]);
    const xs = new Set(pts.slice(0, shown).map(p => p[0]));
    note.textContent = shown ? `So far these trials tested ${xs.size} different penalty weight${xs.size === 1 ? '' : 's'}.${smoothW === 0 ? ' In this map only the penalty weight changes the score.' : ''}` : 'Dashed rings are the trials still to run.';
    bl.textContent = `Trial budget: ${budget}`;
    mapB.textContent = showMap ? 'Hide the score map' : 'Show the hidden score map';
    chal.update({ method, shown, budget: pts.length, runs, lessonMap: knots === KNOTS0, manualBest: bestOf(manual) });
  }
  draw();
  return () => clearInterval(timer);
}
