// 19.2.8 Try it: layer normalization of the four numbers inside one token, step by step.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const E = Math.E, a = 2 * E / (3 + E), b = 2 / (3 + E), c = (E - 3) / (3 + E);   // head outputs from the lesson
  const START = [a, b, b, c + 1];                                                 // fell after the residual connection
  const COL = [C.cyan, C.pink, C.violet, C.amber];
  let v = START.slice(), sel = 0, stage = 0, shown = 0, anim = 0, did10 = false, didAdd = false;
  const N = (x, d = 3) => String(Math.round(x * 10 ** d) / 10 ** d || 0).replace('-', '−');

  const svg = s('svg', { viewBox: '0 0 480 360' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: layer normalization'),
    h('p', { class: 'sub' }, 'These are the four numbers inside fell. Press Step to centre them and give them a standard spread. Tap a number to change it.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Step', () => goStage(Math.min(4, stage + 1)), 'go'), btn('Back to start', () => goStage(0))),
        h('div', { class: 'sim-row' }, btn('−0.1', () => edit(x => x - 0.1)), btn('+0.1', () => edit(x => x + 0.1)), selLabel),
        h('div', { class: 'sim-row' },
          btn('All × 10', () => { if (Math.max(...v.map(Math.abs)) < 10) { v = v.map(x => x * 10); did10 = true; changed(); } }),
          btn('All + 5', () => { if (Math.max(...v.map(Math.abs)) < 40) { v = v.map(x => x + 5); didAdd = true; changed(); } }),
          btn('New data', () => { v = v.map(() => Math.round((Math.random() * 6 - 2) * 10) / 10); changed(); }),
          btn('Reset', () => { v = START.slice(); sel = 0; changed(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const stats = () => {
    const m = v.reduce((p, q) => p + q, 0) / 4, cen = v.map(x => x - m), vr = cen.reduce((p, q) => p + q * q, 0) / 4, sd = Math.sqrt(vr);
    const flat = vr < 1e-12, z = cen.map(x => (flat ? x / Math.sqrt(vr + 1e-5) : x / sd));
    return { m, cen, vr, sd, z, flat };
  };
  const chal = challenges(ch, [
    { text: 'Press Step until you reach the normalized numbers.', check: st => st.stage === 4,
      why: 'One, minus one, minus one, one: the mean is now 0 and the variance is 1.' },
    { text: 'Press “All × 10”, then step to the end. Does the result change?', check: st => st.did10 && st.stage === 4,
      why: 'No: the differences and the standard deviation both grow 10 times, so dividing cancels it.' },
    { text: 'Press “All + 5”, then step to the end. Same result?', check: st => st.didAdd && st.stage === 4,
      why: 'Yes: adding 5 moves the mean by 5 too, and step two takes it away again.' },
    { text: 'Make all four numbers equal, then step to the end. What goes wrong?', check: st => st.flat && st.stage === 4,
      why: 'The spread is 0, and we cannot divide by 0. Real models add a tiny number to the variance first.' },
  ]);

  function changed() { cancelAnimationFrame(anim); stage = 0; shown = 0; draw(); }
  // snap to the 0.1 grid first, so four numbers can be made exactly equal
  function edit(f) { v[sel] = Math.round(f(Math.round(v[sel] * 10) / 10) * 10) / 10; changed(); }
  function goStage(t) {
    cancelAnimationFrame(anim);
    const from = shown, t0 = performance.now(); stage = t;
    const tick = now => { const k = Math.min(1, (now - t0) / 700); shown = from + (t - from) * k * k * (3 - 2 * k); draw(); if (k < 1) anim = requestAnimationFrame(tick); };
    anim = requestAnimationFrame(tick);
  }
  const valsAt = (st, x) => (x <= 2 ? v.map((o, i) => o + (st.cen[i] - o) * Math.max(0, x - 1)) : st.cen.map((o, i) => o + (st.z[i] - o) * Math.max(0, x - 3)));
  const T = (px, py, str, o = {}) => s('text', { x: px, y: py, fill: o.fill || C.ink, 'font-size': o.size || 15,
    'text-anchor': o.anchor || 'middle', 'font-weight': o.bold ? 700 : null, 'font-family': 'Consolas, monospace' }, str);
  function line(k, y, vals, title, meanAt) {
    const R = Math.max(2, ...vals.map(x => Math.ceil(Math.abs(x)))), L = 50, Rx = 450, px = x => L + (x + R) / (2 * R) * (Rx - L);
    k.push(T(10, y - 34, title, { anchor: 'start', fill: C.muted, size: 14 }),
      s('line', { x1: L, x2: Rx, y1: y, y2: y, stroke: C.muted, 'stroke-width': 1.5 }));
    [-R, 0, R].forEach(t => k.push(s('line', { x1: px(t), x2: px(t), y1: y - 6, y2: y + 6, stroke: C.muted }), T(px(t), y + 26, N(t), { size: 14, fill: C.muted })));
    if (meanAt != null) k.push(s('line', { x1: px(meanAt), x2: px(meanAt), y1: y - 26, y2: y + 10, stroke: C.green, 'stroke-width': 3, 'stroke-dasharray': '6 4' }));
    vals.forEach((x, i) => k.push(s('circle', { cx: px(x), cy: y - 12, r: 14 - i * 3.2, fill: COL[i], stroke: C.bg, 'stroke-width': 1.5 })));
  }

  function draw() {
    const st = stats(), k = [];
    v.forEach((x, i) => {
      const cx = 120 + i * 80;
      k.push(s('circle', { cx, cy: 46, r: 30, fill: '#1d2a4a', stroke: i === sel ? C.ink : COL[i], 'stroke-width': i === sel ? 3 : 2 }),
        T(cx, 51, N(x), { size: 14, bold: true, fill: COL[i] }));
    });
    k.push(T(10, 51, 'fell', { anchor: 'start', bold: true, size: 16 }));
    line(k, 160, v, 'before', shown >= 1 ? st.m : null);
    const cur = valsAt(st, shown);
    line(k, 290, cur, ['after: start', 'after: step 1, find the mean', 'after: step 2, subtract the mean', 'after: step 3, measure the spread', 'after: step 4, divide by the spread'][stage], stage >= 2 ? 0 : (stage === 1 ? st.m : null));
    svg.replaceChildren(...k);
    const L = [`numbers = ${v.map(x => N(x)).join(', ')}`];
    if (stage >= 1) L.push([`1) mean = total ÷ 4 = ${N(st.m)}`, C.green]);
    if (stage >= 2) L.push(`2) minus mean = ${st.cen.map(x => N(x, 4)).join(', ')}`);
    if (stage >= 3) L.push(`3) variance = ${N(st.vr, 4)}`, `   standard deviation = √${N(st.vr, 4)} = ${N(st.sd, 4)}`);
    if (stage >= 4) L.push(st.flat ? ['4) spread is 0: cannot divide by 0 → 0, 0, 0, 0', C.pink] : [`4) ÷ ${N(st.sd, 4)} = ${st.z.map(x => N(x, 2)).join(', ')}`, C.cyan]);
    fbox(box, L);
    note.textContent = stage >= 4 && !st.flat ? 'Now the mean is 0 and the variance is 1. The pattern stays the same: only the centre and the spread changed.'
      : 'Normalized number = (number − mean) ÷ standard deviation, using the four numbers inside one token.';
    selLabel.textContent = `Selected: number ${sel + 1} (${N(v[sel])})`;
    chal.update({ stage, did10, didAdd, flat: st.flat });
  }
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (p.y > 85) return;
    const i = Math.round((p.x - 120) / 80); if (i >= 0 && i < 4) { sel = i; draw(); }
  });
  draw();
  return () => cancelAnimationFrame(anim);
}
