// 9.1.7 Try it: orthogonal projection.
// A line through the average (zero) with a direction arrow. Slide a dot along the line: the string to B is shortest
// where it meets the line at a square corner. Multiplier = (B · d) ÷ (d · d); closest point = multiplier × d.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, VH = NARROW ? 440 : 420, F = NARROW ? 1.2 : 1;
  const R = 10, PX0 = NARROW ? 30 : 160, SZ = NARROW ? 390 : 380, PY0 = 12;
  const DIRS = [[1, 1], [2, 1], [1, 2], [1, -1], [2, -1], [1, 3], [3, 1], [1, 0]];
  let d = [1, 1], B = [0, -8], t = 0, newData = 0, onLine = false;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const tl = h('span', { class: 'sim-note', style: { margin: 0 } });
  const ts = h('input', { type: 'range', min: -10, max: 10, step: 0.1, value: 0, style: { flex: '1 1 12rem' }, oninput: e => { t = +e.target.value; draw(); } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the closest point on a line'),
    h('p', { class: 'sub' }, 'The amber dot sits on the line at multiplier × direction. Slide it to make the string to B as short as you can. Drag B to move it.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Line dot multiplier:'), ts, tl),
        h('div', { class: 'sim-row' }, btn('Multiplier −1', () => setT(t - 1)), btn('Multiplier +1', () => setT(t + 1)),
          btn('New data', () => { d = DIRS[Math.floor(Math.random() * DIRS.length)]; do { B = [Math.round(Math.random() * 16 - 8), Math.round(Math.random() * 16 - 8)]; } while (Math.abs(B[0] * d[1] - B[1] * d[0]) < 1); newData++; setT(0); }),
          btn('Back to the lesson', () => { d = [1, 1]; B = [0, -8]; setT(0); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const best = () => dot(B, d) / dot(d, d);
  const strLen = tt => Math.hypot(B[0] - tt * d[0], B[1] - tt * d[1]);
  const atBest = () => Math.abs(t - best()) < 0.05;   // every best multiplier here lies on the 0.1 grid; a length tolerance let −3.7 pass for −4
  const chal = challenges(ch, [
    { text: 'Slide the line dot until its string to B is as short as it gets.',
      check: x => x.atBest && B[0] === 0 && B[1] === -8 && d[0] === 1 && d[1] === 1, why: 'Shortest at multiplier −4: the string meets the line at a square corner, at (−4, −4).' },
    { text: 'Drag B onto the line. Where is its closest point now?',
      check: x => x.onLine, why: 'B itself: a point on the line is already as close as it can be, so the string has length 0.' },
    { text: 'Tap New data and find the shortest string again.',
      check: x => x.newData > 0 && x.atBest, why: 'Same recipe for any line through zero: (B · d) ÷ (d · d), times the direction.' },
  ]);

  function setT(v) { t = Math.max(-10, Math.min(10, Math.round(v * 10) / 10)); ts.value = t; draw(); }
  const U = SZ / (2 * R), px = x => PX0 + (x + R) * U, py = y => PY0 + (R - y) * U;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  let drag = false;
  svg.addEventListener('pointerdown', e => { const p = toSvg(e); if (Math.hypot(p.x - px(B[0]), p.y - py(B[1])) < 30) { drag = true; svg.setPointerCapture(e.pointerId); } });
  svg.addEventListener('pointermove', e => {
    if (!drag) return; const p = toSvg(e);
    const nb = [Math.max(-R, Math.min(R, Math.round((p.x - PX0) / U - R))), Math.max(-R, Math.min(R, Math.round(R - (p.y - PY0) / U)))];
    if (nb[0] || nb[1]) { B = nb; if (B[0] * d[1] - B[1] * d[0] === 0) onLine = true; draw(); }
  });
  svg.addEventListener('pointerup', () => { drag = false; });
  const f2 = x => String(Math.round(x * 100) / 100);

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' };
    k.push(s('defs', {}, s('clipPath', { id: 'c917' }, s('rect', { x: PX0, y: PY0, width: SZ, height: SZ }))));
    for (let v = -R; v <= R; v++) k.push(s('line', { x1: px(v), x2: px(v), y1: PY0, y2: PY0 + SZ, stroke: C.line, 'stroke-opacity': v ? .45 : 1 }),
      s('line', { x1: PX0, x2: PX0 + SZ, y1: py(v), y2: py(v), stroke: C.line, 'stroke-opacity': v ? .45 : 1 }));
    const g = s('g', { 'clip-path': 'url(#c917)' });
    const L = 30;
    g.append(s('line', { x1: px(-L * d[0]), y1: py(-L * d[1]), x2: px(L * d[0]), y2: py(L * d[1]), stroke: C.cyan, 'stroke-width': 3 }));
    g.append(s('line', { x1: px(0), y1: py(0), x2: px(d[0]), y2: py(d[1]), stroke: C.green, 'stroke-width': 5 }));
    const P = [t * d[0], t * d[1]], bt = best(), Q = [bt * d[0], bt * d[1]];
    g.append(s('line', { x1: px(P[0]), y1: py(P[1]), x2: px(B[0]), y2: py(B[1]), stroke: atBest() ? C.green : C.amber, 'stroke-width': 3 }));
    if (atBest() && strLen(t) > 0.5) {   // square-corner mark
      const dl = Math.hypot(...d), u = [d[0] / dl, d[1] / dl], sl = strLen(t), w = [(B[0] - P[0]) / sl, (B[1] - P[1]) / sl], m = 0.7;
      g.append(s('path', { d: `M${px(P[0] + u[0] * m)} ${py(P[1] + u[1] * m)} L${px(P[0] + u[0] * m + w[0] * m)} ${py(P[1] + u[1] * m + w[1] * m)} L${px(P[0] + w[0] * m)} ${py(P[1] + w[1] * m)}`, fill: 'none', stroke: C.green, 'stroke-width': 2 }));
    }
    g.append(s('circle', { cx: px(P[0]), cy: py(P[1]), r: 9, fill: C.amber }), s('circle', { cx: px(B[0]), cy: py(B[1]), r: 10, fill: C.pink }));
    k.push(g);
    const bl = B[0] > 6 ? -16 : 16;
    k.push(s('text', { x: px(B[0]) + bl, y: py(B[1]) + (B[1] < -8 ? -10 : 22), fill: C.pink, 'font-size': 16 * F, 'font-weight': 700, 'text-anchor': bl < 0 ? 'end' : 'start' }, 'B'),
      s('text', { x: PX0 + 6, y: PY0 + 20, fill: C.ink, 'font-size': 14 * F, ...mono }, `string ${f2(strLen(t))}`));
    svg.replaceChildren(...k);
    const r = [B[0] - Q[0], B[1] - Q[1]];
    fbox(box, [`B = (${B.join(', ')})   direction d = (${d.join(', ')})`, `B · d = ${f2(dot(B, d))}    d · d = ${dot(d, d)}`,
      ...(atBest() ? [[`multiplier = ${f2(dot(B, d))} ÷ ${dot(d, d)} = ${f2(bt)}`, C.amber], [`closest point = (${f2(Q[0])}, ${f2(Q[1])})`, C.green],
        [`leftover · d = ${f2(r[0] * d[0])} + ${f2(r[1] * d[1])} = ${f2(dot(r, d))}`, C.muted]]
        : [['multiplier = (B · d) ÷ (d · d) = ?  (slide to find it)', C.muted]])]);
    tl.textContent = `${f2(t)} → (${f2(P[0])}, ${f2(P[1])})`;
    note.textContent = atBest() ? 'Square corner: the leftover arrow from the line to B has dot product 0 with the direction.'
      : 'Not the closest yet. Dropping B straight down or across is a trap: use the square corner with the actual line.';
    chal.update({ atBest: atBest(), newData, onLine });
  }
  draw();
}
