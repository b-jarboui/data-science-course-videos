// 18.2.3 Try it: training a tiny VAE on the bowl 2, 3, 5. Only the encoder mean m learns.
// Decoder rim = 3 + z, z ~ normal(m, 1). Reconstruction loss = ½((2 − m)² + 1), KL penalty = m² ÷ 2.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, challenges } = kit;
  const fmt = x => { const v = Math.round(x * 1e4) / 1e4; return (v < 0 ? '−' : '') + String(Math.abs(v)); };
  const r = (x, d = 3) => Math.round(x * 10 ** d) / 10 ** d;
  let m0 = 0, m = 0, lr = 0.25, klOn = true, hist = [], timer = null, flash = 0, flashT = null, gen = null, last = null, wentUp = false;

  const svg = s('svg', { viewBox: '0 0 500 500' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div'), counter = pill('Step 0', C.green);
  const lrIn = h('input', { type: 'range', min: 0.05, max: 1.5, step: 0.05, value: 0.25, 'aria-label': 'Learning rate' }), lrOut = h('output', {}, '0.25');
  const spIn = h('input', { type: 'range', min: 1, max: 10, step: 1, value: 4, 'aria-label': 'Speed' });
  lrIn.oninput = () => { lr = r(+lrIn.value, 2); lrOut.textContent = fmt(lr); draw(); };
  spIn.oninput = () => { if (timer) { stop(); play(); } };
  const playB = btn('Play', () => timer ? stop() : play());
  const klB = btn('', () => { klOn = !klOn; reset(); });

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: train a variational autoencoder'),
    h('p', { class: 'sub' }, 'The encoder learns only its mean. Each step moves the mean against the gradient of the total loss = reconstruction loss + KL penalty.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Step', step, 'go'), playB, btn('Reset', reset), counter),
        h('div', { class: 'sim-row' }, h('label', {}, 'Learning rate ', lrIn, ' ', lrOut), h('label', {}, 'Speed ', spIn)),
        h('div', { class: 'sim-row' }, klB, btn('New start', () => { m0 = Math.round((Math.random() * 6 - 3) * 4) / 4; reset(); }), btn('Generate a new shape', generate))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const rec = v => 0.5 * ((2 - v) ** 2 + 1), klp = v => klOn ? v * v / 2 : 0, tot = v => rec(v) + klp(v);
  const grad = v => klOn ? 2 * v - 2 : v - 2;

  const chal = challenges(ch, [
    { text: 'With learning rate 0.25, press Step 3 times from mean 0. Read the total loss.', check: st => st.n >= 3 && st.lr === 0.25 && st.kl && st.m0 === 0,
      why: 'The total loss falls 2.5 → 1.75 → 1.56 → 1.52, and smaller steps follow as the gradient shrinks.' },
    { text: 'Reach a total loss below 1.501 in 3 steps or fewer.', check: st => st.kl && st.n >= 1 && st.n <= 3 && st.total < 1.501,
      why: 'With learning rate 0.5 the change is −0.5 × (2m − 2), which moves the mean straight to 1, the best value.' },
    { text: 'Make learning fail: find a learning rate where a step makes the loss go up.', check: st => st.up,
      why: 'The steps are too big, so the mean jumps past the best value and lands even further away.' },
    { text: 'Turn the KL penalty off and train. Where does the mean settle?', check: st => !st.kl && Math.abs(st.m - 2) < 0.01,
      why: 'At 2 the mean rebuilt rim is exactly 5, but the latent values now sit far from the reference distribution.' },
  ]);

  function reset() { stop(); m = m0; hist = [{ m, rec: rec(m), kl: klp(m) }]; last = null; gen = null; draw(); }
  function step() {
    if (Math.abs(m) > 1e3) { stop(); return; }
    const g = grad(m), old = m, before = tot(m);
    m = m - lr * g;
    if (tot(m) > before + 1e-12) wentUp = true;
    last = { old, g, d: -lr * g };
    hist.push({ m, rec: rec(m), kl: klp(m) }); if (hist.length > 400) hist.splice(1, 1);
    flash = 1; clearTimeout(flashT); flashT = setTimeout(() => { flash = 0; draw(); }, 350);
    draw();
  }
  function play() { playB.textContent = 'Pause'; timer = setInterval(() => { step(); if (Math.abs(m) > 1e3 || (last && Math.abs(last.d) < 1e-6)) stop(); }, 1100 - 100 * +spIn.value); }
  function stop() { clearInterval(timer); timer = null; playB.textContent = 'Play'; }
  function generate() {
    const u = 1 - Math.random(), v = Math.random();
    gen = Math.round(Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * 10) / 10; draw();
  }

  const T = (x, y, str, col, size = 15, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);
  const node = (x, y, label, col, rad = 17) => [s('circle', { cx: x, cy: y, r: rad, fill: C.card, stroke: col, 'stroke-width': 2.5 }), T(x, y + 5, label, C.ink, 14, 'middle', true)];
  const show = v => Math.abs(v) >= 100 ? (v < 0 ? '−' : '') + 'big' : fmt(r(v, 4));

  function draw() {
    const k = [], n = hist.length - 1, rimHat = 3 + m;
    // network: encoder 3 -> 2 -> (m, s) -> z -> decoder 2 -> 3
    const L = [[[28, 40], [28, 90], [28, 140]], [[98, 65], [98, 115]], [[168, 65], [168, 115]], [[245, 90]], [[322, 65], [322, 115]], [[400, 40], [400, 90], [400, 140]]];
    for (let l = 0; l < L.length - 1; l++) L[l].forEach((a, i) => L[l + 1].forEach((b, j) => {
      const back = flash && l < 3, col = back ? C.violet : (i + j) % 2 ? C.pink : C.cyan;
      k.push(s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: col, 'stroke-width': back ? 3 : 1.4, 'stroke-opacity': back ? 0.95 : 0.5 }));
    }));
    ['2', '3', '5'].forEach((v, i) => k.push(...node(...L[0][i], v, C.cyan)));
    L[1].forEach(p => k.push(...node(...p, '', C.muted, 13)));
    k.push(...node(...L[2][0], show(m), C.amber, 20), ...node(...L[2][1], '1', C.amber, 20), ...node(...L[3][0], 'z', C.violet, 20));
    L[4].forEach(p => k.push(...node(...p, '', C.muted, 13)));
    ['2', '3', show(rimHat)].forEach((v, i) => k.push(...node(...L[5][i], v, C.green, i === 2 ? 22 : 17)));
    k.push(T(168, 30, 'mean', C.amber, 14), T(168, 155, 'st. dev.', C.amber, 14), T(98, 178, 'encoder', C.muted, 14), T(322, 178, 'decoder', C.muted, 14),
      T(430, 95, 'rim', C.green, 14, 'start'), flash ? T(245, 178, '← gradient', C.violet, 14, 'middle', true) : null);
    // bell curves: reference normal(0,1) and encoder normal(m,1)
    const X0 = 30, X1 = 350, BY = 300, xs = v => X0 + (v + 3) / 7 * (X1 - X0), bell = (mu, col, dash) => {
      const pts = []; for (let v = -3; v <= 4.001; v += 0.1) { const y = BY - 80 * Math.exp(-((v - mu) ** 2) / 2); pts.push(`${xs(v)},${y}`); }
      return s('polyline', { points: pts.join(' '), fill: 'none', stroke: col, 'stroke-width': 2.5, 'stroke-dasharray': dash });
    };
    k.push(s('line', { x1: X0, x2: X1, y1: BY, y2: BY, stroke: C.muted }), bell(0, C.violet, '6 5'));
    if (Math.abs(m) < 6) k.push(bell(m, C.amber));
    [-2, 0, 2, 4].forEach(v => k.push(T(xs(v), BY + 19, v < 0 ? '−' + -v : String(v), C.muted, 14)));
    k.push(T(X0, 205, 'reference', C.violet, 14, 'start'), T(X1, 205, 'encoder', C.amber, 14, 'end'));
    // pottery: original (faint) and mean rebuilt or generated
    const pot = (mm, col, op, w) => s('polygon', { points: [[2, 0], [3, 1], [mm[2], 2]].map(([v, i]) => `${430 + Math.max(0, Math.min(6, v)) * 9},${300 - i * 38}`).concat([[mm[2], 2], [3, 1], [2, 0]].map(([v, i]) => `${430 - Math.max(0, Math.min(6, v)) * 9},${300 - i * 38}`)).join(' '),
      fill: 'none', stroke: col, 'stroke-opacity': op, 'stroke-width': w, 'stroke-linejoin': 'round' });
    k.push(pot([2, 3, 5], C.muted, 0.6, 1.5), pot([2, 3, gen === null ? rimHat : 3 + gen], gen === null ? C.green : C.violet, 1, 3),
      T(430, 210, gen === null ? 'rebuilt' : 'new', gen === null ? C.green : C.violet, 14));
    // loss curve
    const GX0 = 46, GX1 = 485, GY0 = 360, GY1 = 470, top = Math.max(3, hist[0].rec + hist[0].kl);
    const N = Math.max(10, n), gx = i => GX0 + (GX1 - GX0) * i / N, gy = v => GY1 - Math.min(1, v / top) * (GY1 - GY0);
    k.push(s('line', { x1: GX0, x2: GX0, y1: GY0, y2: GY1, stroke: C.muted }), s('line', { x1: GX0, x2: GX1, y1: GY1, y2: GY1, stroke: C.muted }),
      T(GX0 - 6, GY0 + 5, fmt(r(top, 1)), C.muted, 14, 'end'), T(GX0 - 6, GY1 + 5, '0', C.muted, 14, 'end'), T(GX1, GY1 + 20, `${N} steps`, C.muted, 14, 'end'),
      T(GX0, 342, 'total loss', C.amber, 14, 'start'), T(GX0 + 130, 342, 'rebuild', C.cyan, 14, 'start'), T(GX0 + 230, 342, 'KL', C.pink, 14, 'start'));
    if (klOn) k.push(s('line', { x1: GX0, x2: GX1, y1: gy(1.5), y2: gy(1.5), stroke: C.green, 'stroke-dasharray': '4 5', 'stroke-opacity': 0.6 }));
    [[e => e.rec + e.kl, C.amber], [e => e.rec, C.cyan], [e => e.kl, C.pink]].forEach(([f, col]) => {
      if (!klOn && col === C.pink) return;
      k.push(s('polyline', { points: hist.map((e, i) => `${gx(i)},${gy(f(e))}`).join(' '), fill: 'none', stroke: col, 'stroke-width': col === C.amber ? 3 : 2 }));
    });
    svg.replaceChildren(...k);

    const total = tot(m), lines = [];
    if (last) lines.push(`old mean   = ${show(last.old)}`, `gradient   = ${show(last.g)}`, `change     = −${fmt(lr)} × ${last.g < 0 ? '(' + show(last.g) + ')' : show(last.g)} = ${show(last.d)}`, [`new mean   = ${show(m)}`, C.amber]);
    else lines.push([`mean       = ${show(m)}`, C.amber], `gradient   = ${show(grad(m))}`);
    lines.push(['rebuild loss = ' + show(rec(m)), C.cyan], ['KL penalty   = ' + (klOn ? show(klp(m)) : 'off'), C.pink], ['total loss   = ' + show(total), C.amber]);
    if (gen !== null) lines.push([`new shape: z = ${fmt(gen)} → 2, 3, ${fmt(r(3 + gen, 2))}`, C.violet]);
    fbox(box, lines);
    counter.textContent = `Step ${n}`;
    klB.textContent = klOn ? 'KL penalty: on' : 'KL penalty: off';
    note.textContent = Math.abs(m) > 50 ? 'The steps are far too big: the mean jumps further away each time. Lower the learning rate and press Reset.'
      : gen !== null ? 'A new shape: z came from the reference distribution and went straight into the decoder.'
      : klOn ? 'The best total loss is 1.5, at mean 1: a balance between rebuilding well and staying near the reference.'
      : 'Without the KL penalty, the encoder only tries to rebuild: the mean heads for 2.';
    chal.update({ n, lr, kl: klOn, m0, m, total, up: wentUp });
  }
  reset();
  return () => { stop(); clearTimeout(flashT); };
}
