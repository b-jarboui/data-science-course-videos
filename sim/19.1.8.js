// 19.1.8 Try it: distributional learning. The word slow learns its coordinates from a real neighbour (book) and a random word (loved).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const sig = z => 1 / (1 + Math.exp(-z));
  let book = [1, 0], loved = [0, 1], start = [0, 0], w = [0, 0], lr = 1, iter = 0, hist = [], trail = [], last = null, show = 'book';
  let timer = 0, playing = false, speed = 4, lesson = true;

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = NARROW ? 480 : 290;
  const MAP = NARROW ? { x: 70, y: 10, s: 260 } : { x: 10, y: 20, s: 260 };
  const NET = NARROW ? { x: 0, y: 285, w: 190, h: 190 } : { x: 285, y: 20, w: 180, h: 260 };
  const CUR = NARROW ? { x: 200, y: 285, w: 200, h: 190 } : { x: 480, y: 20, w: 220, h: 260 };
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const dot = (c, t) => h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '.3rem', marginRight: '.9rem' } },
    h('span', { style: { width: '14px', height: '14px', borderRadius: '50%', background: c, display: 'inline-block' } }), t);
  const legend = h('div', { class: 'sim-note', style: { marginTop: '.3rem' } }, dot(C.cyan, 'book (real neighbour, target 1)'), dot(C.violet, 'loved (random word, target 0)'), dot(C.pink, 'slow (learns)'));
  const showRow = h('div', { class: 'sim-row' });
  const playBtn = btn('▶ Play', togglePlay, 'go');
  const lrOut = h('span', { style: { font: '700 1rem Consolas, monospace', minWidth: '2.5rem' } });
  const range = (min, max, st, val, f, label) => h('input', { type: 'range', min, max, step: st, value: val, 'aria-label': label, oninput: e => f(+e.target.value) });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: let slow learn its position'),
    h('p', { class: 'sub' }, 'Each step, the network guesses how likely book and loved are to be real neighbours of slow, then moves slow to fix its mistakes.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, legend, showRow,
        h('div', { class: 'sim-row' }, btn('Step', () => { stop(); step(); }, 'go'), playBtn,
          h('label', { class: 'sim-note', style: { margin: 0, display: 'flex', alignItems: 'center', gap: '.4rem' } }, 'speed',
            range(1, 10, 1, speed, v => { speed = v; if (playing) { stop(); togglePlay(); } }, 'speed'))),
        h('div', { class: 'sim-row' }, h('label', { class: 'sim-note', style: { margin: 0, display: 'flex', alignItems: 'center', gap: '.4rem' } }, 'learning rate',
          range(0.1, 3, 0.1, lr, v => { lr = v; draw(); }, 'learning rate'), lrOut)),
        h('div', { class: 'sim-row' }, btn('Reset', reset), btn('New data (move book and loved)', newData))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const out = v => w[0] * v[0] + w[1] * v[1];
  const loss = () => -Math.log(sig(out(book))) - Math.log(1 - sig(out(loved)));
  let lrReset = 1;   // learning rate in use when training last started from the beginning
  function reset() { stop(); lrReset = lr; w = start.slice(); iter = 0; last = null; hist = [loss()]; trail = [w.slice()]; draw(); }
  function newData() {
    const pick = () => { let v; do { v = [rnd(-2, 2), rnd(-2, 2)]; } while (!v[0] && !v[1]); return v; };
    book = pick(); do { loved = pick(); } while (loved[0] === book[0] && loved[1] === book[1]);
    lesson = false; reset();
  }
  function step() {
    const pb = sig(out(book)), pl = sig(out(loved)), db = 1 - pb, dl = 0 - pl;
    const nw = [w[0] + lr * (db * book[0] + dl * loved[0]), w[1] + lr * (db * book[1] + dl * loved[1])];
    last = { old: w.slice(), pb, pl, db, dl, nw };
    w = nw; iter++; hist.push(loss()); trail.push(w.slice()); draw();
    if (playing && iter >= 80) stop();
  }
  function togglePlay() {
    if (playing) { stop(); return; }
    playing = true; playBtn.textContent = '❚❚ Pause'; timer = setInterval(step, 1100 - speed * 100);
  }
  function stop() { clearInterval(timer); playing = false; playBtn.textContent = '▶ Play'; }

  const chal = challenges(ch, [
    { text: 'With the lesson data, press Step once. Where does slow move?',
      check: st => st.lesson && st.lr === 1 && st.iter === 1, why: 'Book adds 0.5 to the first coordinate and loved takes 0.5 from the second: slow is at (0.5, −0.5).' },
    { text: 'Keep stepping until the loss is below 0.5.',
      check: st => st.lesson && st.loss < 0.5, why: 'Book gets a higher probability and loved a lower one, and each change gets smaller.' },
    { text: 'Set the learning rate to 0.2, press Reset, and step until the loss is below 0.7.',
      check: st => st.lesson && st.lr <= 0.2 && st.lrReset <= 0.2 && st.loss < 0.7, why: 'With rate 1 it took 3 steps. Small steps need many more to reach the same loss.' },
    { text: 'Predict: will the loss ever reach exactly 0? Press Play and watch 40 steps.',
      check: st => st.iter >= 40, why: 'No: the sigmoid never gives exactly 1 or 0, so the loss keeps shrinking by smaller amounts.' },
  ]);
  ch.addEventListener('click', () => draw());

  function drawMap(k) {
    const R = 3, u = MAP.s / (2 * R), cx = MAP.x + MAP.s / 2, cy = MAP.y + MAP.s / 2;
    const X = x => cx + Math.max(-R, Math.min(R, x)) * u, Y = y => cy - Math.max(-R, Math.min(R, y)) * u;
    for (let i = -R; i <= R; i++) k.push(s('line', { x1: X(i), x2: X(i), y1: Y(R), y2: Y(-R), stroke: i ? C.line : C.muted }),
      s('line', { x1: X(-R), x2: X(R), y1: Y(i), y2: Y(i), stroke: i ? C.line : C.muted }));
    k.push(s('polyline', { points: trail.map(p => `${X(p[0])},${Y(p[1])}`).join(' '), fill: 'none', stroke: C.pink, 'stroke-width': 2, 'stroke-opacity': .6 }));
    k.push(s('circle', { cx: X(book[0]), cy: Y(book[1]), r: 9, fill: C.cyan }), s('circle', { cx: X(loved[0]), cy: Y(loved[1]), r: 9, fill: C.violet }),
      s('circle', { cx: X(w[0]), cy: Y(w[1]), r: 9, fill: C.pink, stroke: C.ink, 'stroke-width': 2 }));
  }
  function drawNet(k) {
    const v = show === 'book' ? book : loved, o = out(v), p = sig(o), N = NET;
    const i1 = [N.x + 30, N.y + 55], i2 = [N.x + 30, N.y + N.h - 45], oc = [N.x + N.w - 38, N.y + (N.h + 10) / 2];
    const col = show === 'book' ? C.cyan : C.violet, f2 = x => fmt(Math.round(x * 100) / 100);
    k.push(s('text', { x: N.x + N.w / 2, y: N.y + 14, fill: C.ink, 'font-size': 15, 'font-weight': 700, 'text-anchor': 'middle' }, `network for ${show}`));
    [[i1, w[0], -14], [i2, w[1], 24]].forEach(([a, wt, dy]) => {
      k.push(s('line', { x1: a[0], y1: a[1], x2: oc[0], y2: oc[1], stroke: wt >= 0 ? C.cyan : C.pink, 'stroke-width': 1.5 + Math.min(6, Math.abs(wt) * 2.5) }),
        s('text', { x: (a[0] + oc[0]) / 2 - 4, y: (a[1] + oc[1]) / 2 + dy, fill: C.amber, 'font-size': 14, 'text-anchor': 'middle' }, 'w=' + f2(wt)));
    });
    [[i1, v[0]], [i2, v[1]]].forEach(([a, x]) => k.push(s('circle', { cx: a[0], cy: a[1], r: 22, fill: C.bg, stroke: col, 'stroke-width': 3 }),
      s('text', { x: a[0], y: a[1] + 5, fill: col, 'font-size': 15, 'font-weight': 700, 'text-anchor': 'middle' }, String(x))));
    k.push(s('circle', { cx: oc[0], cy: oc[1], r: 27, fill: C.bg, stroke: C.amber, 'stroke-width': 3 }),
      s('text', { x: oc[0], y: oc[1] + 5, fill: C.amber, 'font-size': 14, 'font-weight': 700, 'text-anchor': 'middle' }, f2(o)),
      s('text', { x: oc[0], y: oc[1] + 50, fill: C.green, 'font-size': 15, 'font-weight': 700, 'text-anchor': 'middle' }, 'p=' + f2(p)));
  }
  function drawCurve(k) {
    const Q = CUR, L = Q.x + 40, R = Q.x + Q.w - 10, T = Q.y + 30, B = Q.y + Q.h - 30, n = Math.max(10, hist.length - 1);
    const hi = Math.max(...hist), lo = Math.min(0, ...hist), X = i => L + (R - L) * i / n, Y = v => B - (B - T) * (v - lo) / (hi - lo || 1);
    k.push(s('text', { x: Q.x + Q.w / 2, y: Q.y + 14, fill: C.ink, 'font-size': 15, 'font-weight': 700, 'text-anchor': 'middle' }, 'loss'),
      s('line', { x1: L, x2: R, y1: B, y2: B, stroke: C.line }), s('line', { x1: L, x2: L, y1: T, y2: B, stroke: C.line }),
      s('text', { x: L - 5, y: T + 5, fill: C.muted, 'font-size': 14, 'text-anchor': 'end' }, hi.toFixed(2)),
      s('text', { x: L - 5, y: B + 5, fill: C.muted, 'font-size': 14, 'text-anchor': 'end' }, '0'),
      s('text', { x: R, y: B + 22, fill: C.muted, 'font-size': 14, 'text-anchor': 'end' }, `step ${n}`),
      s('polyline', { points: hist.map((v, i) => `${X(i)},${Y(v)}`).join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 3 }),
      s('circle', { cx: X(hist.length - 1), cy: Y(hist[hist.length - 1]), r: 5, fill: C.amber }));
  }

  function draw() {
    const k = []; drawMap(k); drawNet(k); drawCurve(k); svg.replaceChildren(...k);
    showRow.replaceChildren(h('span', { class: 'sim-note', style: { margin: 0 } }, 'Network shows:'),
      btn('book', () => { show = 'book'; draw(); }, show === 'book' ? 'go' : ''), btn('loved', () => { show = 'loved'; draw(); }, show === 'loved' ? 'go' : ''));
    lrOut.textContent = fmt(lr);
    const f2 = x => fmt(Math.round(x * 100) / 100), pt = p => `(${f2(p[0])}, ${f2(p[1])})`;
    const lines = [`step ${iter}   book = (${book})   loved = (${loved})`];
    if (last) lines.push(`p(book) = ${f2(last.pb)}   1 − ${f2(last.pb)} = ${f2(last.db)}`, `p(loved) = ${f2(last.pl)}   0 − ${f2(last.pl)} = ${f2(last.dl)}`,
      `change = rate × (target − p) × coordinates`, [`slow: ${pt(last.old)} → ${pt(last.nw)}`, C.pink]);
    else lines.push(`slow starts at ${pt(w)}`, `p(book) = ${f2(sig(out(book)))}   p(loved) = ${f2(sig(out(loved)))}`);
    lines.push([`loss = ${hist[hist.length - 1].toFixed(2)}`, C.amber]);
    fbox(box, lines);
    note.textContent = lr >= 2.5 ? 'A big learning rate makes big jumps: fast at first, but each step is rough.'
      : 'Each step is smaller than the last, because the network becomes more certain.';
    chal.update({ lesson, lr: Math.round(lr * 10) / 10, lrReset: Math.round(lrReset * 10) / 10, iter, loss: hist[hist.length - 1] });
  }
  hist = [loss()]; trail = [w.slice()];
  draw();
  return () => clearInterval(timer);
}
