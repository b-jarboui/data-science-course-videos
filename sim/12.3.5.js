// 12.3.5 Try it: stratified folds. Circles = commuter bikes, squares = cargo bikes.
// Split at random or stratified, compare the cargo share in each fold, run many random splits.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  let n = 6, K = 2, cargo = [false, false, true, false, false, true], fold = [0, 1, 0, 1, 1, 0], mode = 'start', runs = null;

  const svg = s('svg', { viewBox: '0 0 700 360' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lab = h('span', { class: 'sim-note', style: { margin: 0 } });
  const mb = { random: btn('Random split', () => split('random')), strat: btn('Stratified split', () => split('strat'), 'go') };
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: keep every type of bike in every fold'),
    h('p', { class: 'sub' }, 'Circles are commuter bikes, squares are cargo bikes. Tap a bike at the top to change its type. Then split the bikes into folds and compare the share of cargo bikes.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, mb.random, mb.strat),
        h('div', { class: 'sim-row' },
          btn('− bike', () => setN(n - 1)), btn('+ bike', () => setN(n + 1)),
          btn('− fold', () => setK(K - 1)), btn('+ fold', () => setK(K + 1)), lab),
        h('div', { class: 'sim-row' },
          btn('Run 1000 random splits', () => { runs = manyRandom(); draw(); }),
          btn('New data (random)', () => { cargo = cargo.map(() => Math.random() < 0.3); split(mode === 'strat' ? 'strat' : 'random'); }),
          btn('12 bikes, 3 cargo', () => { n = 12; K = 3; cargo = spread(12, 3); split('random'); }),
          btn('Start again', () => { n = 6; K = 2; cargo = spread(6, 2); fold = [0, 1, 0, 1, 1, 0]; mode = 'start'; runs = null; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function spread(m, c) { const t = Array(m).fill(false); for (let j = 0; j < c; j++) t[Math.round((j + 1) * m / c) - 1] = true; return t; }
  function setN(m) { m = Math.max(4, Math.min(15, m)); if (m === n) return; const c = Math.min(cargo.filter(x => x).length, m); n = m; cargo = spread(n, c); K = Math.min(K, n); split(mode === 'strat' ? 'strat' : 'random'); }
  function setK(k) { k = Math.max(2, Math.min(4, k)); if (k === K) return; K = k; split(mode === 'strat' ? 'strat' : 'random'); }
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function assign(md) {
    const f = Array(n).fill(0), size = Array(K).fill(0);
    if (md === 'random') { shuffle([...Array(n).keys()]).forEach((i, q) => { f[i] = q % K; }); return f; }
    for (const type of [false, true]) {          // deal each type in turn, always to the smallest folds
      const items = [...Array(n).keys()].filter(i => cargo[i] === type), m = items.length;
      const order = [...Array(K).keys()].sort((a, b) => size[a] - size[b] || a - b);
      let q = 0;
      order.forEach((fd, r) => { const take = Math.floor(m / K) + (r < m % K ? 1 : 0); for (let t = 0; t < take; t++) { f[items[q++]] = fd; size[fd]++; } });
    }
    return f;
  }
  function split(md) { mode = md; fold = assign(md); runs = null; draw(); }
  const counts = f => Array.from({ length: K }, (_, k) => { const idx = f.map((x, i) => i).filter(i => f[i] === k); return { idx, c: idx.filter(i => cargo[i]).length }; });
  function manyRandom() { let miss = 0; for (let t = 0; t < 1000; t++) if (counts(assign('random')).some(g => g.c === 0)) miss++; return miss; }

  const chal = challenges(ch, [
    { text: 'With 6 bikes, 2 cargo bikes and 2 folds, press “Stratified split”.',
      check: st => st.mode === 'strat' && st.n === 6 && st.c === 2 && st.K === 2, why: 'Each fold gets 1 cargo bike out of 3: one third, the same share as the whole data.' },
    { text: 'Press “Random split” until one fold has no cargo bike at all.',
      check: st => st.mode === 'random' && st.c > 0 && st.zero, why: 'A random split can leave a rare type out of a fold. A model tested on that fold never meets a cargo bike.' },
    { text: 'Use 12 bikes with 3 cargo bikes and 3 folds, then stratify.',
      check: st => st.mode === 'strat' && st.n === 12 && st.c === 3 && st.K === 3, why: 'Each fold gets 3 commuter bikes and 1 cargo bike: one in four, just like the whole data.' },
    { text: 'Use 3 folds but only 2 cargo bikes, and stratify. Can every fold get a cargo bike?',
      check: st => st.mode === 'strat' && st.c === 2 && st.K === 3, why: 'No. One fold must have none: stratification cannot create bikes you do not have.' },
  ]);

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.1 : 1.3;
  const TOPY = 54, FY = 100, FH = NARROW ? 190 : 156, VH = FY + FH + 10;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const R = NARROW ? 12 : 18;
  const topX = i => 10 + (VW - 20) * (i + 0.5) / n;

  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (Math.abs(p.y - TOPY) > 24) return;
    const i = Math.floor((p.x - 10) / ((VW - 20) / n)); if (i < 0 || i >= n) return;
    cargo[i] = !cargo[i]; runs = null; draw();
  });

  function shape(k, i, x, y, r) {
    const col = cargo[i] ? C.amber : C.cyan;
    k.push(cargo[i] ? s('rect', { x: x - r, y: y - r, width: 2 * r, height: 2 * r, rx: 3, fill: C.bg, stroke: col, 'stroke-width': 2.5 })
      : s('circle', { cx: x, cy: y, r, fill: C.bg, stroke: col, 'stroke-width': 2.5 }),
      s('text', { x, y: y + 5, fill: col, 'font-size': 13 * F, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': 'Consolas' }, i + 1));
  }
  const share = (c, m) => `${c} ÷ ${m} = ${m ? fmt(Math.round(c / m * 100) / 100) : '–'}`;

  function draw() {
    const k = [], fs = 14 * F, c = cargo.filter(x => x).length, gs = counts(fold);
    k.push(s('text', { x: 10, y: 20, fill: C.ink, 'font-size': fs, 'font-weight': 700, 'font-family': 'Segoe UI, Arial' }, `all bikes: cargo share ${share(c, n)}`));
    for (let i = 0; i < n; i++) shape(k, i, topX(i), TOPY, Math.min(R, (VW - 20) / n / 2 - 3));
    const fw = (VW - 20 - (K - 1) * 8) / K;
    gs.forEach((g, f) => {
      const x = 10 + f * (fw + 8), zero = c > 0 && g.c === 0;
      k.push(s('rect', { x, y: FY, width: fw, height: FH, rx: 10, fill: 'none', stroke: zero ? C.pink : C.line, 'stroke-width': 2 }),
        s('text', { x: x + 8, y: FY + 22, fill: C.violet, 'font-size': fs, 'font-weight': 700, 'font-family': 'Segoe UI, Arial' }, `fold ${f + 1}`),
        s('text', { x: x + 8, y: FY + FH - 12, fill: zero ? C.pink : C.amber, 'font-size': 13 * F, 'font-family': 'Consolas' }, NARROW ? `${g.c}/${g.idx.length} cargo` : `cargo ${g.c} of ${g.idx.length}`));
      const per = Math.max(1, Math.floor((fw - 8) / (2 * R + 8)));
      g.idx.forEach((i, q) => shape(k, i, x + 8 + R + (q % per) * (2 * R + 8), FY + (NARROW ? 50 : 62) + Math.floor(q / per) * (2 * R + 10), R));
    });
    svg.replaceChildren(...k);
    fbox(box, ['cargo share = cargo bikes ÷ all bikes', [`all bikes: ${share(c, n)}`, C.amber],
      ...gs.map((g, f) => [`fold ${f + 1}: ${share(g.c, g.idx.length)}`, c > 0 && g.c === 0 ? C.pink : C.ink]),
      ...(runs != null ? [[`1000 random splits: ${runs} left a fold with no cargo bike (${fmt(runs / 10)}%)`, C.pink]] : [])]);
    note.textContent = mode === 'strat' ? (c > 0 && c < K ? 'Stratified, but there are fewer cargo bikes than folds, so some fold must have none.' : 'Stratified: each type was shared out on its own, so every fold keeps nearly the same mix.')
      : mode === 'random' ? 'Random split: the folds have the same size, but the mix of types can be very different.'
      : 'These folds have the same size, but look at the mix: compare the circles and squares in each fold.';
    lab.textContent = `${n} bikes, ${K} folds`;
    for (const [key, b] of Object.entries(mb)) b.className = 'sim-btn ' + (key === mode ? 'go' : '');
    chal.update({ mode, n, c, K, zero: gs.some(g => g.c === 0) });
  }
  draw();
  return () => {};
}
