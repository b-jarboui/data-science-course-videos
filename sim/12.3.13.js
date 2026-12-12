// 12.3.13 Try it: elastic net.
// Three coefficient bars (age, mileage, sticker count) with zero in the centre. The learner drags bars, sets the
// lasso share and the penalty weight, and runs learning step by step (Step / Play) while the total cost falls.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NAMES = ['age', 'mileage', 'stickers'], COLS = [C.cyan, C.violet, C.pink];
  const START = [0, 0, 1], LR = 0.05;
  let b = START.slice(), mix = 0.5, lam = 1, iter = 0, hist = [], timer = 0, playing = false, fromRandom = false;

  // Practice data on a common scale: price follows −2 × age exactly, mileage moves with age, stickers add nothing.
  // So the training error is (age + mileage + 2)² + stickers².
  const mse = c => (c[0] + c[1] + 2) ** 2 + c[2] ** 2;
  const lasso = c => c.reduce((a, x) => a + Math.abs(x), 0);
  const ridge = c => c.reduce((a, x) => a + x * x, 0);
  const pen = c => lam * (mix * lasso(c) + (1 - mix) * ridge(c));
  const cost = c => mse(c) + pen(c);
  const r2 = x => fmt(Math.round(x * 100) / 100 + 0);

  const svg = s('svg', { viewBox: '0 0 700 360' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const slider = (min, max, step, val, label) => h('input', { type: 'range', min, max, step, value: val, 'aria-label': label, style: { flex: '1 1 9rem' } });
  const mixIn = slider(0, 1, 0.25, mix, 'Lasso share'), lamIn = slider(0, 8, 0.5, lam, 'Penalty weight'), spdIn = slider(1, 20, 1, 8, 'Speed');
  const mixL = h('span', { class: 'sim-note', style: { margin: 0 } }), lamL = h('span', { class: 'sim-note', style: { margin: 0 } });
  const spdL = h('span', { class: 'sim-note', style: { margin: 0 } }, 'Speed');
  mixIn.addEventListener('input', () => { mix = +mixIn.value; restartHist(); draw(); });
  lamIn.addEventListener('input', () => { lam = +lamIn.value; restartHist(); draw(); });
  spdIn.addEventListener('input', () => { if (playing) { stop(); play(); } });
  const playBtn = btn('Play', () => playing ? stop() : play());
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: share the work, remove the weak feature'),
    h('p', { class: 'sub' }, 'Each bar is one coefficient, with zero in the centre. Drag a bar to set it, or press Step and Play to let the model learn. Learning lowers the training error plus the combined penalty.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Step', () => { stop(); step(); draw(); }, 'go'), playBtn,
          btn('Reset', () => { stop(); b = START.slice(); fromRandom = false; restartHist(); draw(); }),
          btn('New start (random)', () => { stop(); b = [rnd(-25, 5) / 10, rnd(-25, 5) / 10, rnd(-15, 15) / 10]; fromRandom = true; restartHist(); draw(); })),
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, mixL, mixIn),
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, lamL, lamIn),
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, spdL, spdIn)),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With lasso share 50% and weight 1, drag the bars to age −1, mileage −1, stickers 0.',
      check: st => st.mix === 0.5 && st.lam === 1 && st.b[0] === -1 && st.b[1] === -1 && st.b[2] === 0,
      why: 'Same predictions as age −2, mileage 0, but the combined penalty is 2 instead of 3, because the two features share the work.' },
    { text: 'Set the lasso share to 100%, press “New start”, then Play. Do age and mileage end up equal?',
      check: st => st.mix === 1 && st.fromRandom && st.iter >= 40,
      why: 'Usually not: lasso gives every split of the work the same penalty, so it does not care how age and mileage share it.' },
    { text: 'Set the lasso share to 50% and press Play until learning settles. What happens to stickers?',
      check: st => st.mix === 0.5 && st.iter >= 40 && st.b[2] === 0 && Math.abs(st.b[0] - st.b[1]) < 0.05,
      why: 'Elastic net removes the weak feature (stickers = exactly 0) and lets the related features share the work.' },
    { text: 'Raise the penalty weight until learning pushes age and mileage to 0 as well.',
      check: st => st.iter >= 10 && st.b[0] === 0 && st.b[1] === 0,
      why: 'Too large a penalty removes useful information as well. Choose the settings with cross-validation.' },
  ]);

  // one learning step: move against the slope of error + ridge part, then the lasso part pulls toward 0
  const soft = (x, t) => Math.abs(x) <= t ? 0 : x - Math.sign(x) * t;
  function step() {
    const e = b[0] + b[1] + 2, g = [2 * e, 2 * e, 2 * b[2]].map((x, k) => x + 2 * lam * (1 - mix) * b[k]);
    b = b.map((x, k) => { const v = soft(x - LR * g[k], LR * lam * mix); return Math.abs(v) < 1e-9 ? 0 : v; });
    iter++; hist.push(cost(b)); if (hist.length > 400) hist.shift();
  }
  function restartHist() { iter = 0; hist = [cost(b)]; }
  function play() { playing = true; timer = setInterval(() => { step(); draw(); }, 1000 / +spdIn.value); draw(); }
  function stop() { playing = false; clearInterval(timer); draw(); }

  // geometry: bars on the left (or top on a phone), the cost curve on the right (or below)
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = NARROW ? 560 : 360;
  const BX0 = 56, BX1 = NARROW ? VW - 14 : 380, BT = 40, BB = NARROW ? 300 : 320, R = 3;
  const by = v => (BT + BB) / 2 - v / R * (BB - BT) / 2;
  const LX0 = NARROW ? 56 : 450, LX1 = VW - 14, LT = NARROW ? 360 : 60, LB = NARROW ? 520 : 300;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const mono = { 'font-family': 'Consolas, monospace' };
  const slotW = (BX1 - BX0) / 3;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  let drag = -1;
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e), k = Math.floor((p.x - BX0) / slotW);
    if (k < 0 || k > 2 || p.y < BT - 20 || p.y > BB + 20) return;
    stop(); drag = k; svg.setPointerCapture(e.pointerId); move(e);
  });
  const move = e => {
    if (drag < 0) return;
    const v = Math.round(((BT + BB) / 2 - toSvg(e).y) / ((BB - BT) / 2) * R * 10) / 10;
    b[drag] = Math.max(-R, Math.min(R, v)) + 0; fromRandom = false; restartHist(); draw();
  };
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerup', () => { drag = -1; });

  function draw() {
    const out = [];
    for (let v = -R; v <= R; v++) out.push(s('line', { x1: BX0, x2: BX1, y1: by(v), y2: by(v), stroke: v === 0 ? C.muted : C.line, 'stroke-width': v === 0 ? 2 : 1 }),
      s('text', { x: BX0 - 8, y: by(v) + 5, fill: C.muted, 'font-size': 13, 'text-anchor': 'end', ...mono }, v));
    b.forEach((v, k) => {
      const cx = BX0 + slotW * (k + 0.5), w = Math.min(70, slotW * 0.55);
      out.push(s('rect', { x: cx - w / 2, y: Math.min(by(v), by(0)), width: w, height: Math.max(2, Math.abs(by(v) - by(0))), rx: 4, fill: COLS[k], 'fill-opacity': v === 0 ? 0.4 : 0.85 }),
        s('text', { x: cx, y: BT - 22, fill: COLS[k], 'font-size': 15, 'font-weight': 700, 'text-anchor': 'middle' }, NAMES[k]),
        s('text', { x: cx, y: BB + 24, fill: C.ink, 'font-size': 15, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, r2(v)));
    });
    // cost curve
    const top = Math.max(1, ...hist), n = Math.max(20, hist.length - 1);
    out.push(s('rect', { x: LX0, y: LT, width: LX1 - LX0, height: LB - LT, fill: 'none', stroke: C.line }),
      s('text', { x: LX0, y: LT - 12, fill: C.amber, 'font-size': 14 }, 'total cost'),
      s('text', { x: LX1, y: LB + 22, fill: C.muted, 'font-size': 13, 'text-anchor': 'end', ...mono }, `step ${iter}`),
      s('text', { x: LX0 - 6, y: LT + 5, fill: C.muted, 'font-size': 13, 'text-anchor': 'end', ...mono }, r2(top)),
      s('text', { x: LX0 - 6, y: LB + 5, fill: C.muted, 'font-size': 13, 'text-anchor': 'end', ...mono }, '0'));
    const first = Math.max(0, iter - hist.length + 1);
    out.push(s('polyline', { fill: 'none', stroke: C.amber, 'stroke-width': 3,
      points: hist.map((c, k) => `${LX0 + (k / n) * (LX1 - LX0)},${LB - c / top * (LB - LT)}`).join(' ') }));
    if (first > 0) out.push(s('text', { x: LX0 + 6, y: LB - 8, fill: C.muted, 'font-size': 13 }, `from step ${first}`));
    svg.replaceChildren(...out);

    const L = lasso(b), Rg = ridge(b);
    fbox(box, [`error  = (${r2(b[0])} + ${r2(b[1])} + 2)² + ${r2(b[2])}² = ${r2(mse(b))}`,
      [`lasso  = |${r2(b[0])}| + |${r2(b[1])}| + |${r2(b[2])}| = ${r2(L)}`, C.cyan],
      [`ridge  = ${r2(b[0])}² + ${r2(b[1])}² + ${r2(b[2])}² = ${r2(Rg)}`, C.violet],
      [`penalty = ${fmt(lam)} × (${fmt(mix)} × ${r2(L)} + ${fmt(1 - mix)} × ${r2(Rg)}) = ${r2(pen(b))}`, C.pink],
      [`total cost = ${r2(mse(b))} + ${r2(pen(b))} = ${r2(cost(b))}`, C.amber]]);
    note.textContent = 'In this practice data, prices on the common scale follow age exactly, mileage moves with age, and stickers add nothing. So only age + mileage matters for the error.';
    mixL.textContent = `Lasso share: ${Math.round(mix * 100)}% (ridge ${Math.round((1 - mix) * 100)}%)`;
    lamL.textContent = `Penalty weight: ${fmt(lam)}`;
    playBtn.textContent = playing ? 'Pause' : 'Play';
    chal.update({ b, mix, lam, iter, fromRandom });
  }
  restartHist(); draw();
  return () => clearInterval(timer);
}
