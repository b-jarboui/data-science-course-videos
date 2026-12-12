// 18.1.6 Try it: a Siamese network - two copies of one encoder share their weights and measure a distance.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, challenges } = kit;
  const A = [4, 0, 4, 0], B = [0, 4, 0, 4], EX_C = [3, 1, 3, 1], EX_D = [1, 3, 1, 3], M = 4, RATE = 1 / 4;
  let Cv = EX_C.slice(), Dv = EX_D.slice(), start = [2, 2], hist, partner = 1, timer = null, speed = 2, last = null, seen = new Set();
  const reset = () => { hist = [start.slice()]; last = null; };
  reset();

  const n = x => { const r = Math.round(x * 10000) / 10000; return r < 0 ? '−' + String(-r) : String(Math.abs(r)); };
  const cov = x => [2, 2, x[2], x[3]];
  const feat = x => [(x[2] - x[3]) / 8, Math.abs(x[0] - x[1]) / 4];
  const emb = (x, w) => { const f = feat(x); return [w[0] * f[0], w[1] * f[1]]; };
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const NAMES = ['A', 'A covered', 'B', 'C', 'D'], SHORT = ['A', 'A cov', 'B', 'C', 'D'];
  const COL = [C.cyan, C.cyan, C.pink, C.green, C.violet];
  const pics = () => [A, cov(A), B, Cv, Dv];
  function measure(w) {
    const pa = emb(A, w), pc = emb(cov(A), w), pb = emb(B, w), dm = dist(pa, pc), dd = dist(pa, pb), sh = Math.max(0, M - dd);
    // A and its covered view differ only in rule 2 (1 vs 0); A and B differ only in rule 1 (0.5 vs -0.5)
    const g = [-(sh > 0 && dd > 0 ? 2 * sh * w[0] / dd : 0), 2 * w[1]];
    return { dm, dd, sh, loss: dm * dm + sh * sh, g };
  }
  const wNow = () => hist[hist.length - 1];

  const svg = s('svg', { viewBox: '0 0 520 485', role: 'img', 'aria-label': 'Two encoders sharing weights, a map of embeddings and a loss curve' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const counter = pill('Step 0', C.green), play = btn('Play', () => toggle());
  const range = (min, max, step, val, label, fn) => h('input', { type: 'range', min, max, step, value: val, 'aria-label': label, oninput: fn });
  const spLab = h('span'), w1Lab = h('span'), w2Lab = h('span');
  const spIn = range(1, 4, 1, speed, 'Speed', () => { speed = Number(spIn.value); if (timer) { stop(); toggle(); } draw(); });
  const w1In = range(0, 5, 0.25, 2, 'Shared weight 1', () => { start[0] = Number(w1In.value); stop(); reset(); draw(); });
  const w2In = range(0, 5, 0.25, 2, 'Shared weight 2', () => { start[1] = Number(w2In.value); stop(); reset(); draw(); });
  const pairBtn = btn('', () => nextPartner());
  const lab = (...k) => h('label', { class: 'sim-note', style: { margin: 0, display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' } }, ...k);
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: compare two pictures with one shared network'),
    h('p', { class: 'sub' }, 'The upper and lower encoders always use the same two weights. Each turns a picture into an embedding on the map, and the distance tells how similar the network thinks the pictures are.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, counter, btn('Step', () => advance(), 'go'), play, btn('Reset', () => { stop(); reset(); draw(); })),
        h('div', { class: 'sim-row' }, lab(w1Lab, w1In), lab(w2Lab, w2In)),
        h('div', { class: 'sim-row' }, lab(spLab, spIn)),
        h('div', { class: 'sim-row' }, pairBtn,
          btn('New data', () => { Cv = [0, 0, 0, 0].map(() => rnd(0, 4)); Dv = [0, 0, 0, 0].map(() => rnd(0, 4)); seen.clear(); draw(); }),
          btn('Lesson example', () => { stop(); Cv = EX_C.slice(); Dv = EX_D.slice(); start = [2, 2]; w1In.value = 2; w2In.value = 2; partner = 1; seen.clear(); reset(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function nextPartner() { partner = partner % 4 + 1; draw(); }
  const lessonCD = () => Cv.join() === EX_C.join() && Dv.join() === EX_D.join();
  const chal = challenges(ch, [
    { text: 'From the start (both weights 2), press Step once. Which weights do the encoders use now?', check: st => st.std && st.it >= 1,
      why: 'The slopes are −4 and 4; times 1/4 that is −1 and 1, so both encoders use 3 and 1, and the loss falls from 8 to 2.' },
    { text: 'Train until the loss is below 0.01.', check: st => st.loss < 0.01,
      why: 'The shared weights are near 4 and 0: the two views of A meet, and B sits 4 units away from A.' },
    { text: 'With weights 4 and 0, compare A with C. What is the distance?', check: st => st.done && st.lcd && st.partner === 3,
      why: 'A sits at 2, 0 and C at 1, 0, so the distance is 2 − 1 = 1.' },
    { text: 'With weights 4 and 0, compare A with every other picture. Which one is farthest from A?', check: st => st.lcd && st.seen >= 4,
      why: 'B: it sits at −2, 0, four units from A. D is 3 away, C is 1 away, and A covered is 0 away.' },
  ]);

  function advance() {
    const w = wNow(), m = measure(w);
    if (hist.length > 60) return stop();
    const nw = [w[0] - RATE * m.g[0], w[1] - RATE * m.g[1]];
    last = { w, g: m.g, nw, before: m.loss, after: measure(nw).loss };
    hist.push(nw); draw();
  }
  function stop() { clearInterval(timer); timer = null; play.textContent = 'Play'; }
  function toggle() { if (timer) return stop(); play.textContent = 'Pause'; timer = setInterval(advance, [0, 900, 550, 300, 140][speed]); }

  const T = (x, y, txt, fill, size = 15, anchor = 'middle', bold = 400) => s('text', { x, y, fill, 'font-size': size, 'font-weight': bold, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'pointer-events': 'none' }, txt);
  const grey = v => { const g = Math.round(v / 4 * 225 + 20); return `rgb(${g},${g},${g})`; };
  function encoder(k, x, y0, pic, w, name, col, onclick) {
    const g = s('g', { cursor: onclick ? 'pointer' : 'default' });
    pic.forEach((v, i) => g.append(s('rect', { x: 14 + (i % 2) * 30, y: y0 + Math.floor(i / 2) * 30, width: 30, height: 30, fill: grey(v), stroke: '#536485' })));
    g.append(s('rect', { x: 10, y: y0 - 4, width: 68, height: 68, fill: 'none', stroke: col, 'stroke-width': 2.5, rx: 6 }));
    if (onclick) g.addEventListener('click', onclick);
    k.push(g, T(44, y0 - 12, name, col, 15, 'middle', 700));
    const f = feat(pic), e = emb(pic, w), NY = [y0 - 2, y0 + 62];
    NY.forEach((y, i) => {
      k.push(s('line', { x1: 80, y1: y0 + 30, x2: 118, y2: y, stroke: '#536485', 'stroke-dasharray': '4 4' }));
      k.push(s('line', { x1: 140, y1: y, x2: 280, y2: y, stroke: C.cyan, 'stroke-width': Math.min(8, 1 + Math.abs(w[i]) * 1.5), opacity: w[i] === 0 ? 0.25 : 0.85 }));
      k.push(s('circle', { cx: 140, cy: y, r: 21, fill: C.card, stroke: C.violet, 'stroke-width': 2 }), T(140, y + 5, n(f[i]), C.ink, 15, 'middle', 700));
      k.push(s('circle', { cx: 280, cy: y, r: 21, fill: C.card, stroke: col, 'stroke-width': 2.5 }), T(280, y + 5, n(Math.round(e[i] * 100) / 100), C.ink, 15, 'middle', 700));
    });
    return e;
  }
  function draw() {
    const w = wNow(), it = hist.length - 1, m = measure(w), k = [], P = pics();
    const done = Math.abs(w[0] - 4) < 0.02 && Math.abs(w[1]) < 0.02;
    if (done && lessonCD()) seen.add(partner); else if (!done) seen.clear();
    // shared-weight links (dotted), drawn under the encoders
    k.push(s('line', { x1: 165, y1: 68, x2: 165, y2: 228, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '3 5' }),
      s('line', { x1: 255, y1: 132, x2: 255, y2: 292, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '3 5' }));
    const eu = encoder(k, 0, 70, A, w, 'A', COL[0]);
    const el = encoder(k, 0, 230, P[partner], w, NAMES[partner], COL[partner], () => nextPartner());
    k.push(T(210, 56, `w1 = ${n(w[0])}`, C.amber, 15, 'middle', 700), T(210, 120, `w2 = ${n(w[1])}`, C.amber, 15, 'middle', 700),
      T(210, 216, `w1 = ${n(w[0])}`, C.amber, 15, 'middle', 700), T(210, 280, `w2 = ${n(w[1])}`, C.amber, 15, 'middle', 700),
      T(210, 176, 'shared', C.amber, 15, 'middle', 700));
    // map with every picture; the compared pair is joined by a line
    const MX = 410, MY = 175, U = 24, px = p => [MX + Math.max(-4.1, Math.min(4.1, p[0])) * U, MY - Math.max(-2.6, Math.min(4.3, p[1])) * U];
    k.push(s('rect', { x: 306, y: 50, width: 208, height: 200, fill: '#0b1020', stroke: C.line, rx: 8 }),
      s('line', { x1: 310, x2: 510, y1: MY, y2: MY, stroke: C.line, 'stroke-width': 2 }), s('line', { x1: MX, x2: MX, y1: 54, y2: 246, stroke: C.line, 'stroke-width': 2 }),
      T(410, 38, 'map', C.ink, 15, 'middle', 700));
    for (let t = -4; t <= 4; t++) if (t) k.push(s('line', { x1: MX + t * U, x2: MX + t * U, y1: MY - 3, y2: MY + 3, stroke: C.muted }));
    const Q = P.map(x => px(emb(x, w)));
    k.push(s('line', { x1: Q[0][0], y1: Q[0][1], x2: Q[partner][0], y2: Q[partner][1], stroke: C.amber, 'stroke-width': 3, 'stroke-dasharray': '5 4' }));
    const boxes = [];
    [2, 4, 3, 1, 0].forEach(j => {
      k.push(j === 1 ? s('circle', { cx: Q[j][0], cy: Q[j][1], r: 8, fill: 'none', stroke: COL[j], 'stroke-width': 3, 'stroke-dasharray': '3 2' }) : s('circle', { cx: Q[j][0], cy: Q[j][1], r: j === 0 ? 8 : 6.5, fill: COL[j] }));
    });
    [0, partner, ...[1, 2, 3, 4].filter(j => j !== partner)].forEach(j => {
      const wd = SHORT[j].length * 9 + 4;
      const x = Math.max(310 + wd / 2, Math.min(510 - wd / 2, Q[j][0]));
      const hit = y => y < 66 || y > 246 || boxes.some(b => Math.abs(b[0] - x) < (b[2] + wd) / 2 && Math.abs(b[1] - y) < 17);
      const offs = j === 1 ? [24, -13, 41, -30, 58, -47] : [-13, 24, -30, 41, -47, 58];
      const o = offs.find(d => !hit(Q[j][1] + d));
      if (o === undefined) return;
      const y = Q[j][1] + o;
      boxes.push([x, y, wd]);
      k.push(T(x, y + 5, SHORT[j], COL[j], 15, 'middle', 700));
    });
    // loss curve
    const L = 60, R = 505, TOP = 350, BOT = 445, ls = hist.map(q => measure(q).loss), hiL = Math.max(1e-9, ...ls);
    const lastI = Math.max(10, it), X = i => L + (R - L) * i / lastI, Y = v => BOT - (BOT - TOP) * Math.min(v, hiL) / hiL;
    k.push(s('line', { x1: L, x2: R, y1: BOT, y2: BOT, stroke: C.line, 'stroke-width': 2 }), s('line', { x1: L, x2: L, y1: TOP, y2: BOT, stroke: C.line, 'stroke-width': 2 }),
      T(L - 8, TOP + 5, n(Math.round(hiL * 100) / 100), C.muted, 15, 'end'), T(L - 8, BOT + 5, '0', C.muted, 15, 'end'),
      T(L, 469, '0', C.muted, 15), T(R, 469, String(lastI), C.muted, 15, 'end'), T((L + R) / 2, 469, 'step', C.muted, 15),
      T(L + 6, TOP - 12, `training loss = ${n(m.loss)}`, C.pink, 15, 'start', 700));
    k.push(s('polyline', { points: ls.map((v, i) => `${X(i)},${Y(v)}`).join(' '), fill: 'none', stroke: C.pink, 'stroke-width': 3 }));
    ls.forEach((v, i) => { if (i === it || lastI <= 20) k.push(s('circle', { cx: X(i), cy: Y(v), r: i === it ? 5 : 3, fill: C.pink })); });
    svg.replaceChildren(...k);

    counter.textContent = `Step ${it}`;
    spLab.textContent = `Speed ${speed}`;
    w1Lab.textContent = `Start w1 ${n(start[0])}`; w2Lab.textContent = `Start w2 ${n(start[1])}`;
    pairBtn.textContent = `Compare A with: ${NAMES[partner]}`;
    const pos = p => `(${n(p[0])}, ${n(p[1])})`, d = dist(eu, el);
    const lines = [`upper: A → ${pos(eu)}`, [`lower: ${NAMES[partner]} → ${pos(el)}`, COL[partner]],
      `both use w1 = ${n(w[0])}, w2 = ${n(w[1])}`,
      [`distance = √(${n(eu[0] - el[0])}² + ${n(eu[1] - el[1])}²) = ${n(d)}`, C.amber], '',
      'training: A with A covered should meet,', 'A with B should be at least 4 apart',
      [`matching ${n(m.dm)}, shortfall max(0, 4 − ${n(m.dd)}) = ${n(m.sh)}`, C.pink],
      [`loss = ${n(m.dm)}² + ${n(m.sh)}² = ${n(m.loss)}`, C.pink]];
    if (last && it > 0) lines.push('', [`step ${it}: slopes ${n(last.g[0])} and ${n(last.g[1])}`, C.cyan],
      [`shared w1: ${n(last.w[0])} → ${n(last.nw[0])}   w2: ${n(last.w[1])} → ${n(last.nw[1])}`, C.amber],
      [`loss: ${n(last.before)} → ${n(last.after)}`, C.green]);
    else lines.push('', 'press Step for one learning step (rate 1/4)');
    fbox(box, lines);
    note.textContent = 'The dotted amber lines join matching weights: when a weight changes in one encoder, it changes in the other too. A small distance does not prove two pictures show the same physical vessel.';
    chal.update({ std: start[0] === 2 && start[1] === 2, it, loss: m.loss, done, lcd: lessonCD(), partner, seen: seen.size });
  }
  draw();
  return stop;
}
