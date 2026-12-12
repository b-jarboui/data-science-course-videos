// 18.1.4 Try it: contrastive learning pulls two views of vessel A together and pushes vessel B away.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, challenges } = kit;
  const EX_A = [4, 0, 4, 0], EX_B = [0, 4, 0, 4], M = 4;
  const RATES = [1 / 16, 1 / 4, 1 / 2, 1, 5 / 4], RN = ['1/16', '1/4', '1/2', '1', '5/4'];
  let A = EX_A.slice(), B = EX_B.slice(), start = [2, 2], hist, ri = 1, sel = 0, timer = null, speed = 2, newData = false, last = null;
  const reset = () => { hist = [start.slice()]; last = null; };
  reset();

  const n = x => { const r = Math.round(x * 10000) / 10000; return r < 0 ? '−' + String(-r) : String(Math.abs(r)); };
  const cov = x => [2, 2, x[2], x[3]];
  const feat = x => [(x[2] - x[3]) / 8, Math.abs(x[0] - x[1]) / 4];
  const pics = () => [A, cov(A), B];
  const NAMES = ['A', 'A covered', 'B'];
  const emb = (x, w) => { const f = feat(x); return [w[0] * f[0], w[1] * f[1]]; };
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  function measure(w) {
    const [pa, pc, pb] = pics().map(x => emb(x, w)), dm = dist(pa, pc), dd = dist(pa, pb), sh = Math.max(0, M - dd);
    const fa = feat(A), fc = feat(cov(A)), fb = feat(B), da = [0, 1].map(k => fa[k] - fc[k]), db = [0, 1].map(k => fa[k] - fb[k]);
    const g = [0, 1].map(k => 2 * w[k] * da[k] ** 2 - (sh > 0 && dd > 0 ? 2 * sh * w[k] * db[k] ** 2 / dd : 0));
    return { pa, pc, pb, dm, dd, sh, loss: dm * dm + sh * sh, g };
  }
  const wNow = () => hist[hist.length - 1];

  const svg = s('svg', { viewBox: '0 0 520 485', role: 'img', 'aria-label': 'Pictures, a small network with two weights, a map of the pictures and a loss curve' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const counter = pill('Step 0', C.green), play = btn('Play', () => toggle());
  const range = (min, max, step, val, label, fn) => h('input', { type: 'range', min, max, step, value: val, 'aria-label': label, oninput: fn });
  const rateLab = h('span'), spLab = h('span'), w1Lab = h('span'), w2Lab = h('span');
  const rateIn = range(0, 4, 1, ri, 'Learning rate', () => { ri = Number(rateIn.value); stop(); reset(); draw(); });
  const spIn = range(1, 4, 1, speed, 'Speed', () => { speed = Number(spIn.value); if (timer) { stop(); toggle(); } draw(); });
  const w1In = range(0, 5, 0.25, 2, 'Starting weight 1', () => { start[0] = Number(w1In.value); stop(); reset(); draw(); });
  const w2In = range(0, 5, 0.25, 2, 'Starting weight 2', () => { start[1] = Number(w2In.value); stop(); reset(); draw(); });
  const lab = (...k) => h('label', { class: 'sim-note', style: { margin: 0, display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' } }, ...k);
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: bring matching views together'),
    h('p', { class: 'sub' }, 'Each picture gets two numbers that place it on a map. Learning should pull the two views of vessel A together and push vessel B at least 4 units away. Tap a picture to follow it through the network.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, counter, btn('Step', () => advance(), 'go'), play, btn('Reset', () => { stop(); reset(); draw(); })),
        h('div', { class: 'sim-row' }, lab(rateLab, rateIn), lab(spLab, spIn)),
        h('div', { class: 'sim-row' }, lab(w1Lab, w1In), lab(w2Lab, w2In)),
        h('div', { class: 'sim-row' },
          btn('Next picture', () => { sel = (sel + 1) % 3; draw(); }),
          btn('New data', () => { stop(); newPics(); newData = true; reset(); draw(); }),
          btn('Lesson example', () => { stop(); A = EX_A.slice(); B = EX_B.slice(); start = [2, 2]; w1In.value = 2; w2In.value = 2; ri = 1; rateIn.value = 1; newData = false; reset(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  // random vessels: A has a clear top-row difference, B differs from A in the bottom row
  const pair = d => { const a = rnd(Math.max(0, d), Math.min(4, 4 + d)); return [a, a - d]; };
  const sg = () => (Math.random() < 0.5 ? 1 : -1);
  function newPics() {
    for (let k = 0; k < 20; k++) {
      const dA = rnd(3, 4), sA = rnd(2, 4), sB = -rnd(Math.max(1, 6 - sA), 4), f = sg();
      A = [...pair(sg() * dA), ...pair(f * sA)]; B = [...pair(sg() * dA), ...pair(f * sB)];
      if (!isEx()) break;
    }
  }
  const isEx = () => A.join() === EX_A.join() && B.join() === EX_B.join();
  const chal = challenges(ch, [
    { text: 'With the lesson example, press Step once. What are the new weights?', check: st => st.ex && st.std && st.it >= 1,
      why: 'The slopes are −4 and 4; times 1/4 that is −1 and 1, so the weights become 3 and 1 and the loss falls from 8 to 2.' },
    { text: 'Train until the two views of vessel A meet (loss below 0.01).', check: st => st.ex && st.loss < 0.01,
      why: 'The second weight shrinks towards 0, which hides the grey patch, while the first grows towards 4, which pushes B away.' },
    { text: 'Set the learning rate to 1 and press Play. Do the weights settle?', check: st => st.ex && st.st22 && st.ri >= 3 && st.it >= 4 && st.loss >= 1,
      why: 'No: the second weight jumps from 2 to −2 and back, overshooting 0 every time, so the matching views never meet.' },
    { text: 'Press New data and train with rate 1/4. Do the matching views still meet?', check: st => st.nd && st.ri === 1 && st.loss < 0.01,
      why: 'Yes: the grey patch only changes the second number, so a small second weight brings the views together for any vessel.' },
  ]);

  function advance() {
    const w = wNow(), m = measure(w);
    if (hist.length > 60 || Math.abs(w[0]) + Math.abs(w[1]) > 1000) return stop();
    const nw = [w[0] - RATES[ri] * m.g[0], w[1] - RATES[ri] * m.g[1]];
    last = { w, g: m.g, nw, before: m.loss, after: measure(nw).loss };
    hist.push(nw); draw();
  }
  function stop() { clearInterval(timer); timer = null; play.textContent = 'Play'; }
  function toggle() { if (timer) return stop(); play.textContent = 'Pause'; timer = setInterval(advance, [0, 900, 550, 300, 140][speed]); }

  const T = (x, y, txt, fill, size = 15, anchor = 'middle', bold = 400) => s('text', { x, y, fill, 'font-size': size, 'font-weight': bold, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'pointer-events': 'none' }, txt);
  const grey = v => { const g = Math.round(v / 4 * 225 + 20); return `rgb(${g},${g},${g})`; };
  const COL = [C.cyan, C.cyan, C.pink];
  function draw() {
    const w = wNow(), it = hist.length - 1, m = measure(w), k = [], P = pics(), PY = [52, 152, 252];
    // pictures (tap to follow one)
    P.forEach((x, j) => {
      const g = s('g', { cursor: 'pointer' });
      x.forEach((v, i) => g.append(s('rect', { x: 14 + (i % 2) * 30, y: PY[j] + Math.floor(i / 2) * 30, width: 30, height: 30, fill: grey(v), stroke: j === 1 && i < 2 ? C.amber : '#536485', 'stroke-width': j === 1 && i < 2 ? 2 : 1 })));
      g.append(s('rect', { x: 10, y: PY[j] - 4, width: 68, height: 68, fill: 'none', stroke: j === sel ? COL[j] : 'transparent', 'stroke-width': 3, rx: 6 }));
      g.addEventListener('click', () => { sel = j; draw(); });
      k.push(g, T(44, PY[j] - 12, NAMES[j], COL[j], 15, 'middle', 700));
    });
    // network: two fixed-rule inputs, two weights, two outputs
    const f = feat(P[sel]), e = emb(P[sel], w), NY = [130, 230], XI = 150, XO = 262;
    k.push(s('line', { x1: 80, y1: PY[sel] + 30, x2: XI - 22, y2: NY[0], stroke: '#536485', 'stroke-dasharray': '4 4' }),
      s('line', { x1: 80, y1: PY[sel] + 30, x2: XI - 22, y2: NY[1], stroke: '#536485', 'stroke-dasharray': '4 4' }));
    NY.forEach((y, i) => {
      k.push(s('line', { x1: XI, y1: y, x2: XO, y2: y, stroke: w[i] >= 0 ? C.cyan : C.pink, 'stroke-width': Math.min(8, 1 + Math.abs(w[i]) * 1.5), opacity: 0.85 }));
      k.push(T((XI + XO) / 2, y - 14, `w${i + 1} = ${n(w[i])}`, C.amber, 15, 'middle', 700));
      k.push(s('circle', { cx: XI, cy: y, r: 22, fill: C.card, stroke: C.violet, 'stroke-width': 2 }), T(XI, y + 5, n(f[i]), C.ink, 15, 'middle', 700));
      k.push(s('circle', { cx: XO, cy: y, r: 22, fill: C.card, stroke: COL[sel], 'stroke-width': 2.5 }), T(XO, y + 5, n(Math.round(e[i] * 100) / 100), C.ink, 15, 'middle', 700));
      k.push(T(XO, y + 42, i ? 'up' : 'right', C.muted, 15));
    });
    k.push(T(XI, 78, 'rules', C.violet, 15, 'middle', 700), T(XO, 78, 'place', COL[sel], 15, 'middle', 700));
    // map
    const MX = 410, MY = 165, U = 24, px = p => [MX + Math.max(-4.1, Math.min(4.1, p[0])) * U, MY - Math.max(-2.6, Math.min(4.3, p[1])) * U];
    k.push(s('rect', { x: 306, y: 50, width: 208, height: 180, fill: '#0b1020', stroke: C.line, rx: 8 }),
      s('line', { x1: 310, x2: 510, y1: MY, y2: MY, stroke: C.line, 'stroke-width': 2 }), s('line', { x1: MX, x2: MX, y1: 54, y2: 226, stroke: C.line, 'stroke-width': 2 }),
      T(410, 38, 'map', C.ink, 15, 'middle', 700));
    for (let t = -4; t <= 4; t++) if (t) k.push(s('line', { x1: MX + t * U, x2: MX + t * U, y1: MY - 3, y2: MY + 3, stroke: C.muted }));
    const [qa, qc, qb] = [m.pa, m.pc, m.pb].map(px);
    k.push(s('line', { x1: qa[0], y1: qa[1], x2: qb[0], y2: qb[1], stroke: C.pink, 'stroke-width': 2, 'stroke-dasharray': '5 4' }),
      s('line', { x1: qa[0], y1: qa[1], x2: qc[0], y2: qc[1], stroke: C.green, 'stroke-width': 3, 'stroke-dasharray': '5 4' }),
      s('circle', { cx: qb[0], cy: qb[1], r: 8, fill: C.pink }), s('circle', { cx: qa[0], cy: qa[1], r: 8, fill: C.cyan }),
      s('circle', { cx: qc[0], cy: qc[1], r: 8, fill: 'none', stroke: C.cyan, 'stroke-width': 3, 'stroke-dasharray': '3 2' }),
      T(qa[0], qa[1] - 14, 'A', C.cyan, 15, 'middle', 700), T(qc[0], qc[1] + 24, 'A cov', C.cyan, 15, 'middle', 700),
      T(qb[0] - 13, qb[1] + 5, 'B', C.pink, 15, 'end', 700));
    // loss curve
    const L = 60, R = 505, TOP = 350, BOT = 445, ls = hist.map(q => measure(q).loss), hiL = Math.max(1e-9, ...ls.map(v => Math.min(v, 1e6)));
    const lastI = Math.max(10, it), X = i => L + (R - L) * i / lastI, Y = v => BOT - (BOT - TOP) * Math.min(v, hiL) / hiL;
    k.push(s('line', { x1: L, x2: R, y1: BOT, y2: BOT, stroke: C.line, 'stroke-width': 2 }), s('line', { x1: L, x2: L, y1: TOP, y2: BOT, stroke: C.line, 'stroke-width': 2 }),
      T(L - 8, TOP + 5, n(Math.round(hiL * 100) / 100), C.muted, 15, 'end'), T(L - 8, BOT + 5, '0', C.muted, 15, 'end'),
      T(L, 469, '0', C.muted, 15), T(R, 469, String(lastI), C.muted, 15, 'end'), T((L + R) / 2, 469, 'step', C.muted, 15),
      T(L + 6, TOP - 12, `loss = ${n(m.loss)}`, C.pink, 15, 'start', 700));
    k.push(s('polyline', { points: ls.map((v, i) => `${X(i)},${Y(v)}`).join(' '), fill: 'none', stroke: C.pink, 'stroke-width': 3 }));
    ls.forEach((v, i) => { if (i === it || lastI <= 20) k.push(s('circle', { cx: X(i), cy: Y(v), r: i === it ? 5 : 3, fill: C.pink })); });
    svg.replaceChildren(...k);

    counter.textContent = `Step ${it}`;
    rateLab.textContent = `Learning rate ${RN[ri]}`; spLab.textContent = `Speed ${speed}`;
    w1Lab.textContent = `Start w1 ${n(start[0])}`; w2Lab.textContent = `Start w2 ${n(start[1])}`;
    const pos = p => `(${n(p[0])}, ${n(p[1])})`;
    const lines = [`${NAMES[sel]}: ${P[sel].join(', ')}`,
      `rule 1: (${P[sel][2]} − ${P[sel][3]}) ÷ 8 = ${n(f[0])}`,
      `rule 2: |${P[sel][0]} − ${P[sel][1]}| ÷ 4 = ${n(f[1])}`,
      [`place = (w1 × ${n(f[0])}, w2 × ${n(f[1])}) = ${pos(emb(P[sel], w))}`, C.cyan], '',
      `A at ${pos(m.pa)}`, `A covered at ${pos(m.pc)}`, `B at ${pos(m.pb)}`,
      [`matching distance = ${n(m.dm)}`, C.green],
      [`A to B = ${n(m.dd)}, shortfall = max(0, 4 − ${n(m.dd)}) = ${n(m.sh)}`, C.pink],
      [`loss = ${n(m.dm)}² + ${n(m.sh)}² = ${n(m.loss)}`, C.pink]];
    if (last && it > 0) lines.push('', [`step ${it}: slopes ${n(last.g[0])} and ${n(last.g[1])}`, C.cyan],
      [`w1: ${n(last.w[0])} → ${n(last.nw[0])}   w2: ${n(last.w[1])} → ${n(last.nw[1])}`, C.amber],
      [`loss: ${n(last.before)} → ${n(last.after)}`, C.green]);
    else lines.push('', 'press Step for one learning step');
    fbox(box, lines);
    note.textContent = Math.abs(w[0]) + Math.abs(w[1]) > 50 ? 'The weights are running away: the learning rate is too big.'
      : 'Green line: the two views of A should meet. Pink line: A and B should be at least 4 units apart.';
    chal.update({ ex: isEx(), st22: start[0] === 2 && start[1] === 2, std: isEx() && start[0] === 2 && start[1] === 2 && ri === 1, it, loss: m.loss, ri, nd: newData });
  }
  draw();
  return stop;
}
