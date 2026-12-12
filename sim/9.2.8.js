// 9.2.8 Try it: curvature and convexity.
// String test: stretch a straight string between two points of the curve. On a convex curve it never dips below the curve.
// Then run gradient descent: on the U it always finds the one bottom; on a two-dip curve it can stop in the shallow dip.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const F = NARROW ? 1.2 : 1, VW = NARROW ? 440 : 700, VH = NARROW ? 420 : 380;
  const P0 = NARROW ? 50 : 60, P1 = VW - 16, Q0 = 20, Q1 = VH - 50, X0 = -1, X1 = 5;
  let mode = 'U', a = 0.5, b = 2.5, start = 4.5, path = [], timer = 0, finished = null, tilt = 0.8, center = 2;
  let pokeSeen = false, wrongDip = false, uRun = false;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const mk = (v, min, on) => { const lab = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '3ch' } });
    const el = h('input', { type: 'range', min, max: 5, step: 0.25, value: v, style: { flex: '1 1 10rem' }, oninput: e => { on(+e.target.value); draw(); } }); return [el, lab]; };
  const [sa, la] = mk(a, -1, v => { a = v; }), [sb, lb] = mk(b, -1, v => { b = v; }), [s0, l0] = mk(start, -1, v => { start = v; stop(); path = []; finished = null; });
  const mb = btn('Switch to the two-dip curve', () => { mode = mode === 'U' ? 'two' : 'U';
    if (mode === 'two') {   // start the string inside one dip, where it still passes, so challenge 2 needs the learner to move it
      a = Math.round((center + 1) * 4) / 4; b = Math.round((center + 2) * 4) / 4; sa.value = a; sb.value = b;
    } mb.textContent = mode === 'U' ? 'Switch to the two-dip curve' : 'Back to our U'; stop(); path = []; finished = null; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: one bottom or two?'),
    h('p', { class: 'sub' }, 'Move the two string ends along the curve. Then pick a start and let gradient descent walk downhill until the ground is flat.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'String end 1'), sa, la),
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'String end 2'), sb, lb),
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Descent start'), s0, l0),
        h('div', { class: 'sim-row' }, btn('Step', () => { stop(); stepOnce(); draw(); }), btn('Play descent', play, 'go'), btn('Reset', () => { stop(); path = []; finished = null; draw(); })),
        h('div', { class: 'sim-row' }, mb, btn('New curve', () => { tilt = (Math.random() < .5 ? -1 : 1) * (0.5 + Math.random() * 0.6); center = 1.5 + Math.random(); stop(); path = []; finished = null; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const f = x => mode === 'U' ? 2 * x * x - 8 * x + 11 : 0.3 * ((x - center) ** 2 - 2.25) ** 2 + tilt * (x - center) + 4;
  const d1 = x => mode === 'U' ? 4 * x - 8 : 1.2 * ((x - center) ** 2 - 2.25) * (x - center) + tilt;
  const d2 = x => mode === 'U' ? 4 : 0.3 * (12 * (x - center) ** 2 - 9);
  const LR = () => mode === 'U' ? 0.1 : 0.03;
  function globalMin() { let bx = X0, bv = f(X0); for (let x = X0; x <= X1; x += 0.001) if (f(x) < bv) { bv = f(x); bx = x; } return bx; }
  function stringOk() { const lo = Math.min(a, b), hi = Math.max(a, b); if (hi - lo < 1e-9) return true;
    for (let x = lo; x <= hi; x += (hi - lo) / 200) { const y = f(lo) + (f(hi) - f(lo)) * (x - lo) / (hi - lo); if (f(x) > y + 1e-6) return false; } return true; }
  const chal = challenges(ch, [
    { text: 'On the U, put the string ends at 0 and 4. Where is the curve furthest below the string?',
      check: x => x.mode === 'U' && Math.min(a, b) === 0 && Math.max(a, b) === 4, why: 'At step price 2: the string is flat at 11 and the curve dips to 3 underneath.' },
    { text: 'Switch to the two-dip curve and place the string so the curve pokes above it.',
      check: x => x.pokeSeen, why: 'Then the curve is not convex: somewhere it bends down, its curvature is negative.' },
    { text: 'On the two-dip curve, find a start where descent stops in the wrong dip.',
      check: x => x.wrongDip, why: 'It stopped on flat ground in the shallow dip: a local minimum. Zero slope only says the ground is flat.' },
    { text: 'On the U, play descent from any start. Does it ever stop in the wrong place?',
      check: x => x.uRun, why: 'Never: a convex curve has only one flat spot, the global minimum.' },
  ]);

  function stepOnce() {
    if (finished) return;
    if (!path.length) path = [start];
    const x = path[path.length - 1], nx = Math.max(X0, Math.min(X1, x - LR() * d1(x)));
    path.push(nx);
    if (Math.abs(d1(nx)) < 0.01 || path.length > 400) {
      finished = Math.abs(nx - globalMin()) < 0.05 ? 'global' : 'local';
      if (mode === 'two' && finished === 'local') wrongDip = true;
      if (mode === 'U') uRun = true;
    }
  }
  function play() { stop(); if (finished) { path = []; finished = null; } timer = setInterval(() => { for (let i = 0; i < 2; i++) stepOnce(); draw(); if (finished) stop(); }, 60); }
  function stop() { clearInterval(timer); timer = 0; }

  function draw() {
    let lo = Infinity, hi = -Infinity;
    for (let x = X0; x <= X1; x += 0.05) { lo = Math.min(lo, f(x)); hi = Math.max(hi, f(x)); }
    lo = Math.min(0, lo); hi = Math.min(hi, lo + 30);
    const k = [], mono = { 'font-family': 'Consolas' }, px = v => P0 + (v - X0) / (X1 - X0) * (P1 - P0), py = v => Q1 - (v - lo) / (hi - lo) * (Q1 - Q0);
    k.push(s('defs', {}, s('clipPath', { id: 'c928' }, s('rect', { x: P0, y: Q0, width: P1 - P0, height: Q1 - Q0 }))));
    k.push(s('rect', { x: P0, y: Q0, width: P1 - P0, height: Q1 - Q0, fill: C.bg, stroke: C.line }));
    for (let v = 0; v <= 5; v++) k.push(s('text', { x: px(v), y: Q1 + 20 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', ...mono }, v));
    for (let v = 0; v <= hi; v += 10) k.push(s('text', { x: P0 - 6, y: py(v) + 5, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'end', ...mono }, v));
    const g = s('g', { 'clip-path': 'url(#c928)' }), pts = [];
    for (let x = X0; x <= X1 + 1e-9; x += 0.03) pts.push(`${px(x)},${py(f(x))}`);
    g.append(s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 3 }));
    const ok = stringOk();
    if (!ok && mode === 'two') pokeSeen = true;
    g.append(s('line', { x1: px(a), y1: py(f(a)), x2: px(b), y2: py(f(b)), stroke: ok ? C.green : C.pink, 'stroke-width': 3 }),
      s('circle', { cx: px(a), cy: py(f(a)), r: 7, fill: ok ? C.green : C.pink }), s('circle', { cx: px(b), cy: py(f(b)), r: 7, fill: ok ? C.green : C.pink }));
    if (path.length) {
      g.append(s('polyline', { points: path.map(x => `${px(x)},${py(f(x))}`).join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 2, 'stroke-opacity': .7 }));
      const x = path[path.length - 1];
      g.append(s('circle', { cx: px(x), cy: py(f(x)), r: 9, fill: C.amber, stroke: C.bg, 'stroke-width': 2 }));
    } else g.append(s('circle', { cx: px(start), cy: py(f(start)), r: 8, fill: 'none', stroke: C.amber, 'stroke-width': 3 }));
    k.push(g);
    k.push(s('text', { x: P0 + 8, y: Q0 + 20 * F, fill: ok ? C.green : C.pink, 'font-size': 14 * F, 'font-weight': 700 }, ok ? 'string on or above the curve' : 'curve pokes above the string'),
      s('text', { x: P1, y: Q1 + 40 * F, fill: C.ink, 'font-size': 13 * F, 'text-anchor': 'end' }, mode === 'U' ? 'step price →' : 'knob →'));
    svg.replaceChildren(...k);
    const x = path.length ? path[path.length - 1] : start, r2 = v => fmt(Math.round(v * 100) / 100);
    fbox(box, [`at ${r2(x)}: loss ${r2(f(x))}`, [`slope ${r2(d1(x))}`, C.amber], [`curvature ${r2(d2(x))}${d2(x) < 0 ? '  (bends down)' : ''}`, d2(x) < 0 ? C.pink : C.green],
      path.length ? `descent steps: ${path.length - 1}` : 'descent not started',
      ...(finished ? [[finished === 'global' ? 'stopped at the global minimum' : 'stopped in a local minimum', finished === 'global' ? C.green : C.pink]] : [])]);
    la.textContent = r2(a); lb.textContent = r2(b); l0.textContent = r2(start);
    note.textContent = mode === 'U' ? 'Our U: the slope grows by 4 for each step, so the curvature is 4 everywhere. Convex: one bottom. (In the full bowl: 4 along step price, 6 along middle rent.)'
      : 'Two dips: each has flat ground at its bottom. Only the deeper one is the global minimum.';
    chal.update({ mode, pokeSeen, wrongDip, uRun });
  }
  draw();
  return stop;
}
