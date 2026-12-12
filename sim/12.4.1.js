// 12.4.1 Try it: absolute and squared error.
// Two tools predict the hours left for three pumps. The learner drags (or taps and nudges) each prediction,
// sees the error bar and its square, and compares mean absolute error with mean squared error.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const START = { act: [12, 8, 14], A: [18, 8, 14], B: [14, 10, 12] };
  let act = START.act.slice(), P = { A: START.A.slice(), B: START.B.slice() }, sel = ['A', 0], random = false;
  const MAXH = 24, COL = { A: C.cyan, B: C.pink };

  const svg = s('svg', { viewBox: '0 0 700 480' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: small mistakes or one big one?'),
    h('p', { class: 'sub' }, 'Each line is one pump, marked in hours. The white diamond is how long it really lasted; the dot is the tool’s prediction. Drag a dot, or tap a pump’s line and use −1 / +1. The square on the right is the error multiplied by itself.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, btn('−1', () => bump(-1)), btn('+1', () => bump(1)), selLabel),
        h('div', { class: 'sim-row' },
          btn('New data (random)', newData),
          btn('Start again', () => { act = START.act.slice(); P = { A: START.A.slice(), B: START.B.slice() }; sel = ['A', 0]; random = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const errs = t => P[t].map((p, i) => Math.abs(p - act[i]));
  const mae = t => errs(t).reduce((a, b) => a + b, 0) / 3;
  const mse = t => errs(t).reduce((a, b) => a + b * b, 0) / 3;
  const r2 = x => fmt(Math.round(x * 100) / 100);

  const chal = challenges(ch, [
    { text: 'Move Tool B’s dots so that its mean absolute error is smaller than Tool A’s.',
      check: st => st.maeB < st.maeA,
      why: 'Smaller gaps on average: Tool B now misses by fewer hours for a typical pump.' },
    { text: 'Give both tools the same mean absolute error, but make Tool A’s mean squared error at least 3 times Tool B’s.',
      check: st => st.maeA === st.maeB && st.maeA > 0 && st.mseA >= 3 * st.mseB,
      why: 'Same total hours of error, but one big mistake becomes a huge square, while small mistakes stay small squares.' },
    { text: 'Find predictions where Tool A has the smaller mean absolute error but the larger mean squared error.',
      check: st => st.maeA < st.maeB && st.mseA > st.mseB,
      why: 'The two measures can disagree, so choose the one that fits the real cost of a mistake.' },
    { text: 'Press “New data”, then make Tool A’s predictions perfect.',
      check: st => st.random && st.maeA === 0,
      why: 'No gap means no error: both the absolute error and the squared error are zero.' },
  ]);

  function bump(d) { const [t, i] = sel; P[t][i] = Math.max(0, Math.min(MAXH, P[t][i] + d)); draw(); }
  function newData() {
    act = act.map(() => rnd(4, 20));
    P = { A: act.map(a => Math.max(0, Math.min(MAXH, a + rnd(-6, 6)))), B: act.map(a => Math.max(0, Math.min(MAXH, a + rnd(-6, 6)))) };
    random = true; draw();
  }

  // geometry: Tool A block on top, Tool B block below; a number line per pump, its square on the right
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, LX0 = NARROW ? 52 : 80, LX1 = NARROW ? 268 : 470, SQX = NARROW ? 284 : 500, U = 4.5;
  const RH = 66, HEAD = 34, BLOCK = HEAD + 3 * RH + 10, VH = 2 * BLOCK + 10;
  const lx = v => LX0 + v / MAXH * (LX1 - LX0);
  const rowY = (t, i) => (t === 'A' ? 0 : BLOCK) + HEAD + i * RH + RH / 2;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const mono = { 'font-family': 'Consolas, monospace' };

  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  let drag = null;
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e);
    for (const t of ['A', 'B']) for (let i = 0; i < 3; i++) if (Math.abs(p.y - rowY(t, i)) < RH / 2) {
      sel = [t, i];
      // only a press on the dot starts a drag; a tap elsewhere just selects the pump
      if (Math.abs(p.x - lx(P[t][i])) <= 18) { drag = sel; svg.setPointerCapture(e.pointerId); }
      draw();
      return;
    }
  });
  const move = e => {
    if (!drag) return;
    const v = Math.round((toSvg(e).x - LX0) / (LX1 - LX0) * MAXH);
    P[drag[0]][drag[1]] = Math.max(0, Math.min(MAXH, v)); draw();
  };
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerup', () => { drag = null; });

  function draw() {
    const out = [];
    for (const t of ['A', 'B']) {
      const y0 = t === 'A' ? 0 : BLOCK, col = COL[t], e = errs(t);
      out.push(s('text', { x: 8, y: y0 + 22, fill: col, 'font-size': 16, 'font-weight': 700 }, `Tool ${t}`),
        s('text', { x: VW - 8, y: y0 + 22, fill: col, 'font-size': 14, 'text-anchor': 'end', ...mono }, `MAE ${r2(mae(t))}   MSE ${r2(mse(t))}`));
      for (let i = 0; i < 3; i++) {
        const y = rowY(t, i), p = P[t][i], a = act[i], isSel = sel[0] === t && sel[1] === i, side = Math.min(e[i], 12) * U;
        if (isSel) out.push(s('rect', { x: 2, y: y - RH / 2 + 2, width: VW - 4, height: RH - 4, rx: 8, fill: '#ffffff', 'fill-opacity': 0.05, stroke: col, 'stroke-opacity': 0.6 }));
        out.push(s('text', { x: 8, y: y + 5, fill: C.muted, 'font-size': 13, ...mono }, NARROW ? `P${i + 1}` : `pump ${i + 1}`),
          s('line', { x1: LX0, x2: LX1, y1: y, y2: y, stroke: C.line, 'stroke-width': 2 }));
        for (let v = 0; v <= MAXH; v += 4) out.push(s('line', { x1: lx(v), x2: lx(v), y1: y - 4, y2: y + 4, stroke: C.line }),
          s('text', { x: lx(v), y: y + 20, fill: C.muted, 'font-size': 13, 'text-anchor': 'middle', ...mono }, v));
        if (e[i]) out.push(s('line', { x1: lx(a), x2: lx(p), y1: y - 12, y2: y - 12, stroke: C.amber, 'stroke-width': 6, 'stroke-linecap': 'round' }));
        out.push(s('polygon', { points: `${lx(a)},${y - 9} ${lx(a) + 9},${y} ${lx(a)},${y + 9} ${lx(a) - 9},${y}`, fill: C.ink }),
          s('circle', { cx: lx(p), cy: y, r: 9, fill: col, 'fill-opacity': 0.9, stroke: C.bg, 'stroke-width': 2 }));
        // the square: e × e small squares
        out.push(s('rect', { x: SQX, y: y - side / 2, width: side, height: side, fill: C.amber, 'fill-opacity': 0.35, stroke: e[i] ? C.amber : 'none' }));
        if (e[i] <= 12) for (let k = 1; k < e[i]; k++) out.push(
          s('line', { x1: SQX + k * U, x2: SQX + k * U, y1: y - side / 2, y2: y + side / 2, stroke: C.amber, 'stroke-opacity': 0.5, 'stroke-width': 0.7 }),
          s('line', { x1: SQX, x2: SQX + side, y1: y - side / 2 + k * U, y2: y - side / 2 + k * U, stroke: C.amber, 'stroke-opacity': 0.5, 'stroke-width': 0.7 }));
        out.push(s('text', { x: SQX + 12 * U + 8, y: y + 5, fill: C.ink, 'font-size': 14, ...mono }, NARROW ? `${e[i] * e[i]}` : `${e[i]} × ${e[i]} = ${e[i] * e[i]}`));
      }
    }
    svg.replaceChildren(...out);

    const eA = errs('A'), eB = errs('B');
    fbox(box, [[`A: MAE = (${eA.join(' + ')}) ÷ 3 = ${r2(mae('A'))} h`, C.cyan],
      [`A: MSE = (${eA.map(x => x * x).join(' + ')}) ÷ 3 = ${r2(mse('A'))} h²`, C.cyan],
      [`B: MAE = (${eB.join(' + ')}) ÷ 3 = ${r2(mae('B'))} h`, C.pink],
      [`B: MSE = (${eB.map(x => x * x).join(' + ')}) ÷ 3 = ${r2(mse('B'))} h²`, C.pink],
      ['MAE = mean absolute error, MSE = mean squared error', C.muted]]);
    note.textContent = 'Absolute error ignores the direction of a miss: 6 hours too early counts the same as 6 hours too late. Squaring makes big misses count much more.';
    const [t, i] = sel;
    selLabel.textContent = `Tool ${t}, pump ${i + 1}: predicts ${P[t][i]} h, lasted ${act[i]} h`;
    chal.update({ maeA: mae('A'), maeB: mae('B'), mseA: mse('A'), mseB: mse('B'), random });
  }
  draw();
  return () => {};
}
