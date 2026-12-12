// 18.2.5 Try it: adversarial training with a generator (share of bowls g) and a discriminator (weight w).
// Scores: bowl 0.5 + w, vase 0.5 − w. D loss = average of real and generated squared errors; G loss = average (1 − score)².
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, challenges } = kit;
  const fmt = x => { const v = Math.round(x * 1e4) / 1e4; return (v < 0 ? '−' : '') + String(Math.abs(v)); };
  const r = (x, d = 3) => Math.round(x * 10 ** d) / 10 ** d;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  let g0 = 0, g = 0, w = 0, lr = 0.5, hist = [], last = null, timer = null, flash = 0, flashT = null;

  const svg = s('svg', { viewBox: '0 0 500 480' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div'), counter = pill('Step 0', C.green);
  const lrIn = h('input', { type: 'range', min: 0.1, max: 1.5, step: 0.1, value: 0.5, 'aria-label': 'Learning rate' }), lrOut = h('output', {}, '0.5');
  const spIn = h('input', { type: 'range', min: 1, max: 10, step: 1, value: 4, 'aria-label': 'Speed' });
  lrIn.oninput = () => { lr = r(+lrIn.value, 1); lrOut.textContent = fmt(lr); draw(); };
  spIn.oninput = () => { if (timer) { stop(); play(); } };
  const playB = btn('Play', () => timer ? stop() : play());

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: adversarial training'),
    h('p', { class: 'sub' }, 'Each step trains the discriminator first, then the generator. The discriminator gives bowls 0.5 + weight and vases 0.5 − weight.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Step', step, 'go'), playB, btn('Reset', reset), counter),
        h('div', { class: 'sim-row' }, h('label', {}, 'Learning rate ', lrIn, ' ', lrOut), h('label', {}, 'Speed ', spIn)),
        h('div', { class: 'sim-row' }, btn('New start (random bowl share)', () => { g0 = Math.round(Math.random() * 20) / 20; reset(); }), btn('Start with only vases', () => { g0 = 0; reset(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const dLoss = (g, w) => ((0.25 + w * w) + (g * (0.5 + w) ** 2 + (1 - g) * (0.5 - w) ** 2)) / 2;
  const gLoss = (g, w) => g * (0.5 - w) ** 2 + (1 - g) * (0.5 + w) ** 2;
  const settled = () => hist.length > 5 && Math.abs(g - 0.5) < 0.005 && Math.abs(w) < 0.005;
  const wobbly = () => { if (hist.length < 61) return false; const t = hist.slice(-10).map(e => e.g); return Math.max(...t) - Math.min(...t) > 0.05; };

  const chal = challenges(ch, [
    { text: 'Starting with only vases, press Step once. What share of bowls does the generator make now?', check: st => st.n >= 1 && st.g0 === 0 && st.lr === 0.5,
      why: 'The discriminator gave bowls the higher score, so the gradient told the generator to make more bowls: 0% → 25%.' },
    { text: 'Press Play. Where do the bowl share and the two scores settle?', check: st => st.settled,
      why: '50% bowls, and both scores reach 0.5: neither shape family reveals where it came from.' },
    { text: 'Press “New start” until the generator begins with mostly bowls (70% or more), then train. Does it still reach 50%?', check: st => st.g0 >= 0.7 && st.settled,
      why: 'Yes. Now the discriminator gives vases the higher score, so the generator makes more vases until both are 50%.' },
    { text: 'Find a learning rate where training never settles.', check: st => st.wobbly,
      why: 'With steps this big each network overshoots the other, so the losses keep rising and falling, as real GANs sometimes do.' },
  ]);

  function reset() { stop(); g = g0; w = 0; last = null; hist = [{ g, d: dLoss(g, w), gl: gLoss(g, w) }]; draw(); }
  function step() {
    const d0 = dLoss(g, w), w0 = w, g1 = g;
    w = clamp(w - lr * (2 * w + g - 0.5), -0.5, 0.5);
    const d1 = dLoss(g, w), gl0 = gLoss(g, w);
    g = clamp(g + lr * 2 * w, 0, 1);
    last = { w0, w, d0, d1, g1, g, gl0, gl1: gLoss(g, w) };
    hist.push({ g, d: d1, gl: last.gl1 }); if (hist.length > 300) hist.splice(1, 1);
    flash = 1; clearTimeout(flashT); flashT = setTimeout(() => { flash = 0; draw(); }, 350);
    draw();
  }
  function play() { playB.textContent = 'Pause'; timer = setInterval(() => { step(); if (hist.length > 200 || settled()) stop(); }, 1100 - 100 * +spIn.value); }
  function stop() { clearInterval(timer); timer = null; playB.textContent = 'Play'; }

  const T = (x, y, str, col, size = 15, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);
  const node = (x, y, label, col, rad = 18) => [s('circle', { cx: x, cy: y, r: rad, fill: C.card, stroke: col, 'stroke-width': 2.5 }), T(x, y + 5, label, C.ink, 14, 'middle', true)];
  const pct = v => fmt(r(v * 100, 2)) + '%';

  function draw() {
    const k = [], n = hist.length - 1;
    // generator and discriminator networks
    const G = [[[30, 90]], [[100, 55], [100, 125]], [[175, 90]]], D = [[[265, 60], [265, 120]], [[335, 55], [335, 125]], [[410, 90]]];
    const edges = (Lr, back) => { for (let l = 0; l < Lr.length - 1; l++) Lr[l].forEach((a, i) => Lr[l + 1].forEach((b, j) =>
      k.push(s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: back ? C.violet : (i + j) % 2 ? C.pink : C.cyan, 'stroke-width': back ? 3 : 1.5, 'stroke-opacity': back ? 0.95 : 0.6 })))); };
    edges(G, flash); edges(D, flash);
    k.push(s('line', { x1: 193, y1: 90, x2: 247, y2: 90, stroke: flash ? C.violet : C.muted, 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
    k.push(...node(...G[0][0], 'r', C.violet), ...G[1].flatMap(p => node(...p, '', C.muted, 13)), ...node(...G[2][0], pct(g).replace('%', ''), C.amber, 24));
    k.push(...node(...D[0][0], 'B', C.cyan), ...node(...D[0][1], 'V', C.pink), ...D[1].flatMap(p => node(...p, '', C.muted, 13)), ...node(...D[2][0], fmt(r(w, 4)), C.green, 24));
    k.push(T(100, 22, 'generator', C.amber, 15, 'middle', true), T(335, 22, 'discriminator', C.green, 15, 'middle', true),
      T(175, 135, '% bowls', C.amber, 14), T(410, 135, 'weight', C.green, 14),
      T(335, 172, `score: bowl ${fmt(r(0.5 + w, 4))}  vase ${fmt(r(0.5 - w, 4))}`, C.ink, 14), flash ? T(220, 154, '← gradient', C.violet, 14, 'middle', true) : null);
    // mix bars
    const BX0 = 120, BX1 = 480, bar = (y, share, label) => { const xm = BX0 + share * (BX1 - BX0);
      k.push(T(10, y + 20, label, C.muted, 14, 'start'), s('rect', { x: BX0, y, width: xm - BX0, height: 28, fill: C.cyan, 'fill-opacity': 0.75 }), s('rect', { x: xm, y, width: BX1 - xm, height: 28, fill: C.pink, 'fill-opacity': 0.6 })); };
    bar(205, 0.5, 'collection'); bar(245, g, 'generator');
    k.push(s('line', { x1: (BX0 + BX1) / 2, x2: (BX0 + BX1) / 2, y1: 198, y2: 280, stroke: C.ink, 'stroke-dasharray': '4 4' }),
      T(BX0, 298, 'bowls', C.cyan, 14, 'start'), T(BX1, 298, 'vases', C.pink, 14, 'end'), T((BX0 + BX1) / 2, 298, '50%', C.ink, 14));
    // loss curves
    const GX0 = 46, GX1 = 485, GY0 = 345, GY1 = 455, top = Math.max(0.6, ...hist.map(e => Math.max(e.d, e.gl)));
    const N = Math.max(10, n), gx = i => GX0 + (GX1 - GX0) * i / N, gy = v => GY1 - v / top * (GY1 - GY0);
    k.push(s('line', { x1: GX0, x2: GX0, y1: GY0, y2: GY1, stroke: C.muted }), s('line', { x1: GX0, x2: GX1, y1: GY1, y2: GY1, stroke: C.muted }),
      T(GX0 - 6, GY0 + 5, fmt(r(top, 2)), C.muted, 14, 'end'), T(GX0 - 6, GY1 + 5, '0', C.muted, 14, 'end'), T(GX1, GY1 + 20, `${N} steps`, C.muted, 14, 'end'),
      T(GX0, 330, 'generator loss', C.amber, 14, 'start'), T(GX0 + 170, 330, 'discriminator loss', C.violet, 14, 'start'));
    [['gl', C.amber], ['d', C.violet]].forEach(([key, col]) => k.push(s('polyline', { points: hist.map((e, i) => `${gx(i)},${gy(e[key])}`).join(' '), fill: 'none', stroke: col, 'stroke-width': 2.5 })));
    svg.replaceChildren(...k);

    const lines = last ? [['discriminator:', C.green], `  weight ${fmt(r(last.w0, 4))} → ${fmt(r(last.w, 4))}`, `  D loss ${fmt(r(last.d0))} → ${fmt(r(last.d1))}`,
      ['generator:', C.amber], `  bowls ${pct(last.g1)} → ${pct(last.g)}`, `  G loss ${fmt(r(last.gl0))} → ${fmt(r(last.gl1))}`]
      : [`bowls  = ${pct(g)}`, `weight = ${fmt(r(w, 4))}`, `D loss = ${fmt(r(dLoss(g, w)))}`, `G loss = ${fmt(r(gLoss(g, w)))}`];
    lines.push(['G loss = average of (1 − score)²', C.muted]);
    fbox(box, lines);
    counter.textContent = `Step ${n}`;
    note.textContent = settled() ? 'Settled: 50% bowls, both scores 0.5. The discriminator can no longer tell the sources apart.'
      : wobbly() ? 'Not settling: the two networks keep overshooting each other.'
      : 'The generator follows the gradient that comes back through the discriminator.';
    chal.update({ n, g0, lr, settled: settled(), wobbly: wobbly() });
  }
  reset();
  return () => { stop(); clearTimeout(flashT); };
}
