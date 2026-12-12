// 12.2.8 Try it: preprocessing pipelines. Standardize mileage with a mean and scale learned
// from all 8 bikes (leaky) or only from the training fold (pipeline), then reuse them on the test fold.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const START = [1000, 2000, 3000, 3000, 3000, 4000, 4000, 4000];
  let km = START.slice(), mode = 'leak', train = 'A', movedPipe = false, movedLeak = false;

  const svg = s('svg', { viewBox: '0 0 700 300' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const mb = { leak: btn('Leaky: learn from all 8 bikes', () => { mode = 'leak'; draw(); }),
    pipe: btn('Pipeline: learn from training bikes only', () => { mode = 'pipe'; draw(); }) };
  const tb = { A: btn('Train on fold A, test on B', () => { train = 'A'; draw(); }),
    B: btn('Train on fold B, test on A', () => { train = 'B'; draw(); }) };
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: learn the rules from training bikes only'),
    h('p', { class: 'sub' }, 'Each dot is one bike’s mileage. Bikes 1 to 4 are fold A, bikes 5 to 8 are fold B. Drag a dot left or right. The amber line is the mean the pipeline saves; the band is one scale on each side.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, mb.leak, mb.pipe),
        h('div', { class: 'sim-row' }, tb.A, tb.B),
        h('div', { class: 'sim-row' },
          btn('New data (random)', () => { km = km.map(() => rnd(2, 14) * 250); draw(); }),
          btn('Start again', () => { km = START.slice(); mode = 'leak'; train = 'A'; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const foldOf = i => (i < 4 ? 'A' : 'B');
  const isTrain = i => foldOf(i) === train;
  function rules() {
    const idx = km.map((_, i) => i).filter(i => mode === 'leak' || isTrain(i));
    const sum = idx.reduce((a, i) => a + km[i], 0), m = sum / idx.length;
    const sd = Math.sqrt(idx.reduce((a, i) => a + (km[i] - m) ** 2, 0) / idx.length);
    return { idx, sum, m, sd };
  }
  const chal = challenges(ch, [
    { text: 'Switch to “Pipeline”, training on fold A. What value does bike 6 get now?',
      check: st => st.mode === 'pipe' && st.train === 'A', why: 'The mean and scale now come only from fold A, so bike 6 shows how far above the training bikes it really is.' },
    { text: 'In “Pipeline” mode, drag a test bike far away. Does the saved mean move?',
      check: st => st.movedPipe, why: 'No. The rules are learned from the training bikes and reused on test bikes without changing.' },
    { text: 'Now switch to “Leaky” and drag a test bike. Watch the mean.',
      check: st => st.movedLeak, why: 'The mean moves: information from the test bikes is leaking into the training rules.' },
    { text: 'Swap roles: in “Pipeline” mode, train on fold B and test on fold A.',
      check: st => st.mode === 'pipe' && st.train === 'B', why: 'A fresh pipeline learns every rule again, using only fold B, and tests on fold A.' },
  ]);

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.1 : 1, VH = 335;
  const X0 = 22, X1 = VW - 22, MAXK = 8000, LANE = { A: 152, B: 266 }, AX = 292;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const xOf = v => X0 + (X1 - X0) * v / MAXK;

  let drag = -1;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  let pos = [];
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); let best = -1, bd = 30;
    pos.forEach(([x, y], i) => { const d = Math.hypot(x - p.x, y - p.y); if (d < bd) { bd = d; best = i; } });
    if (best < 0) return; drag = best; svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', e => {
    if (drag < 0) return;
    const p = toSvg(e), v = Math.max(0, Math.min(MAXK, Math.round((p.x - X0) / (X1 - X0) * MAXK / 100) * 100));
    if (v === km[drag]) return;
    km[drag] = v;
    if (!isTrain(drag)) { if (mode === 'pipe' && chal.index === 1) movedPipe = true; else if (mode === 'leak' && chal.index === 2) movedLeak = true; }
    draw();
  });
  svg.addEventListener('pointerup', () => { drag = -1; });

  function draw() {
    const r = rules(), k = [], fs = 13 * F;
    // scale band and mean
    if (r.sd > 0) k.push(s('rect', { x: xOf(r.m - r.sd), y: 32, width: xOf(r.m + r.sd) - xOf(r.m - r.sd), height: AX - 32, fill: C.amber, 'fill-opacity': .1 }));
    k.push(s('line', { x1: xOf(r.m), x2: xOf(r.m), y1: 32, y2: AX, stroke: C.amber, 'stroke-width': 3, 'stroke-dasharray': '8 6' }));
    const ml = `saved mean ${Math.round(r.m).toLocaleString('en-US')}`, mw = ml.length * 8 * F;
    k.push(s('text', { x: Math.max(X0 + mw / 2, Math.min(X1 - mw / 2, xOf(r.m))), y: 22, fill: C.amber, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': 'Consolas' }, ml));
    // lanes
    for (const f of ['A', 'B']) {
      const tr = f === train || mode === 'leak';
      k.push(s('line', { x1: X0, x2: X1, y1: LANE[f], y2: LANE[f], stroke: C.line }),
        s('text', { x: X0, y: LANE[f] - 98, fill: f === train ? C.cyan : C.pink, 'font-size': 14 * F, 'font-weight': 700, 'font-family': 'Segoe UI, Arial' },
          `fold ${f} · ${f === train ? 'training' : 'test'}${tr ? ' · used for the rules' : ' · kept out'}`));
    }
    pos = [];
    const seen = {};
    km.forEach((v, i) => {
      const f = foldOf(i), key = f + v, st = seen[key] = (seen[key] || 0) + 1;
      const x = xOf(v), y = LANE[f] - 12 - (st - 1) * 22, col = isTrain(i) ? C.cyan : C.pink;
      pos[i] = [x, y];
      k.push(s('circle', { cx: x, cy: y, r: 11, fill: C.bg, stroke: col, 'stroke-width': 2.5, 'fill-opacity': .9 }),
        s('text', { x, y: y + 5, fill: col, 'font-size': fs, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': 'Consolas' }, i + 1));
    });
    k.push(s('line', { x1: X0, x2: X1, y1: AX, y2: AX, stroke: C.muted }));
    for (let t = 0; t <= MAXK; t += (NARROW ? 2000 : 1000))
      k.push(s('line', { x1: xOf(t), x2: xOf(t), y1: AX, y2: AX + 6, stroke: C.muted }),
        s('text', { x: xOf(t), y: AX + 24, fill: C.muted, 'font-size': fs, 'text-anchor': 'middle', 'font-family': 'Consolas' }, t === 0 ? '0 km' : `${t / 1000}k`));
    svg.replaceChildren(...k);

    const test = km.map((_, i) => i).filter(i => !isTrain(i));
    const z = v => r.sd > 0 ? fmt(Math.round((v - r.m) / r.sd * 100) / 100) : '–';
    fbox(box, [[`rules learned from: ${mode === 'leak' ? 'all 8 bikes' : 'fold ' + train + ' only'}`, mode === 'leak' ? C.pink : C.green],
      `mean  = ${r.sum} ÷ ${r.idx.length} = ${fmt(Math.round(r.m * 100) / 100)}`,
      `scale = ${fmt(Math.round(r.sd * 100) / 100)}`,
      ['test bikes: (mileage − mean) ÷ scale', C.amber],
      ...test.map(i => [`bike ${i + 1}: (${km[i]} − ${Math.round(r.m)}) ÷ ${Math.round(r.sd)} = ${z(km[i])}`, C.pink])]);
    note.textContent = r.sd === 0 ? 'All the bikes used for the rules have the same mileage, so the scale is 0 and we cannot divide. Move one dot.'
      : mode === 'leak' ? 'Leaky: the test bikes helped choose the mean and the scale. This is data leakage.'
      : 'Pipeline: the mean and scale are saved from the training bikes and reused, unchanged, on the test bikes.';
    for (const [key, b] of Object.entries(mb)) b.className = 'sim-btn ' + (key === mode ? 'go' : '');
    for (const [key, b] of Object.entries(tb)) b.className = 'sim-btn ' + (key === train ? 'go' : '');
    chal.update({ mode, train, movedPipe, movedLeak });
  }
  draw();
  return () => {};
}
