// 14.2.4 Try it: expectation–maximization, one iteration at a time.
// Both curves keep standard deviation 2 and share 50%; only the two centers learn.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const LESSON = [2, 3, 4, 6, 7, 8], SD = 2;
  let xs = LESSON.slice(), start = [2, 8], m, hist, info, iter, settled, timer = null, fresh = false;

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const W = NARROW ? 420 : 700, F = NARROW ? 1.2 : 1, X0 = 54 * F, X1 = W - 18 * F, TOP = 36 * F, BASE = 220 * F;
  const svg = s('svg', { viewBox: `0 0 ${W} ${BASE + 52 * F}` });
  const curve = s('svg', { viewBox: `0 0 ${W} ${190 * F}` });
  const sel = i => {
    const e = h('select', { 'aria-label': i ? 'Orange start' : 'Blue start', style: { minHeight: '40px', fontSize: '1rem' } },
      Array.from({ length: 11 }, (_, v) => h('option', { value: v }, v)));
    e.addEventListener('change', () => { start[i] = +e.value; reset(); });
    return e;
  };
  const s0 = sel(0), s1 = sel(1);
  const speed = h('input', { type: 'range', min: 0.5, max: 4, step: 0.5, value: 1, 'aria-label': 'Speed' });
  const stepB = btn('Step', () => { pause(); step(); }, 'go'), playB = btn('Play', toggle);
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: let EM move the curves'),
    h('p', { class: 'sub' }, 'Each iteration shares every reading between the two curves, then moves each center to the weighted mean of its readings. Watch the loss go down.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, stepB, playB, btn('Reset', reset), h('label', {}, 'Speed ', speed)),
        h('div', { class: 'sim-row' }, h('label', {}, 'Blue start ', s0), h('label', {}, 'Orange start ', s1)),
        h('div', { class: 'sim-row' }, btn('Start at 2 and 8', () => { start = [2, 8]; reset(); }), btn('Both start at 5', () => { start = [5, 5]; reset(); })),
        h('div', { class: 'sim-row' },
          btn('New data', () => { xs = Array.from({ length: 6 }, () => rnd(0, 20) / 2).sort((a, b) => a - b); fresh = true; reset(); }),
          btn('Lesson data', () => { xs = LESSON.slice(); fresh = false; reset(); })),
        curve),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const N = (x, c) => Math.exp(-((x - c) ** 2) / (2 * SD * SD)) / (SD * Math.sqrt(2 * Math.PI));
  const loss = c => -xs.reduce((t, x) => t + Math.log(0.5 * N(x, c[0]) + 0.5 * N(x, c[1])), 0);
  const r2 = x => fmt(Math.round(x * 100) / 100), r3 = x => String(Math.round(x * 1000) / 1000);

  function reset() { pause(); m = start.slice(); hist = [loss(m)]; info = null; iter = 0; settled = false; draw(); }
  function step() {
    if (settled) return;
    const sh = xs.map(x => { const a = N(x, m[0]), b = N(x, m[1]); return a / (a + b); });
    const wb = sh.reduce((t, r, i) => t + r * xs[i], 0), wo = sh.reduce((t, r, i) => t + (1 - r) * xs[i], 0);
    const tb = sh.reduce((t, r) => t + r, 0), to = 6 - tb;
    const nm = [tb > 1e-12 ? wb / tb : m[0], to > 1e-12 ? wo / to : m[1]];
    info = { old: m, sh, wb, wo, tb, to, nm };
    settled = Math.abs(nm[0] - m[0]) < 0.005 && Math.abs(nm[1] - m[1]) < 0.005;
    m = nm; iter++; hist.push(loss(m));
    if (settled) pause();
    draw();
  }
  function pause() { clearInterval(timer); timer = null; playB.textContent = 'Play'; }
  function toggle() {
    if (timer) return pause();
    if (settled) return;
    playB.textContent = 'Pause';
    timer = setInterval(step, 900 / +speed.value);
  }
  speed.addEventListener('input', () => { if (timer) { pause(); toggle(); } });

  const chal = challenges(ch, [
    { text: 'Start at 2 and 8 with the lesson data. Predict where the blue center goes, then press Step once.',
      check: st => st.lesson && st.start === '2,8' && st.iter >= 1, why: 'Blue moves from 2 to about 3.21 (9.62 ÷ 3) and orange from 8 to about 6.79. The loss falls from 14.56 to 13.24.' },
    { text: 'Reset and bring the loss below 13.12 in as few iterations as you can.',
      check: st => st.lesson && st.start === '2,8' && st.loss < 13.12 && st.iter <= 3, why: 'Three iterations are enough: 14.56 → 13.24 → 13.14 → 13.12. After that each step helps less and less.' },
    { text: 'Press “Both start at 5”. Will the centers separate? Predict, then press Play.',
      check: st => st.lesson && st.start === '5,5' && st.iter >= 1, why: 'They never move: every reading gives both curves exactly 50%, so both centers stay at the mean, 5. A bad start can stop learning.' },
    { text: 'Press New data, choose two different starts, and run until the centers settle.',
      check: st => st.fresh && st.settled && st.start.split(',')[0] !== st.start.split(',')[1], why: 'EM settles when the shares stop changing, so the centers stop moving.' },
  ]);

  const T = (x, y, t, fill = C.ink, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size * F, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, t);
  const sx = x => X0 + x / 10 * (X1 - X0);

  function draw() {
    s0.value = start[0]; s1.value = start[1]; stepB.disabled = settled; playB.disabled = settled;
    const grid = Array.from({ length: 401 }, (_, i) => i / 40), top = 0.5 * N(0, 0) * 2 * 1.1;
    const sy = v => BASE - v / top * (BASE - TOP), k = [];
    for (let x = 0; x <= 10; x++) {
      k.push(s('line', { x1: sx(x), x2: sx(x), y1: TOP, y2: BASE, stroke: C.line }));
      if (!NARROW || x % 2 === 0) k.push(T(sx(x), BASE + 22 * F, x, C.muted, 13));
    }
    k.push(T(X1, BASE + 44 * F, 'Vibration →', C.ink, 14, 'end'), T(X0 - 44 * F, 20 * F, `Iteration ${iter}`, C.ink, 15, 'start', 700));
    const path = f => grid.map(x => `${sx(x)},${sy(f(x))}`).join(' ');
    k.push(s('polyline', { points: path(x => 0.5 * N(x, m[0]) + 0.5 * N(x, m[1])), fill: 'none', stroke: C.green, 'stroke-width': 2, 'stroke-opacity': .7 }),
      s('polyline', { points: path(x => 0.5 * N(x, m[0])), fill: 'none', stroke: C.cyan, 'stroke-width': 3 }),
      s('polyline', { points: path(x => 0.5 * N(x, m[1])), fill: 'none', stroke: C.amber, 'stroke-width': 3 }));
    m.forEach((c, i) => k.push(s('line', { x1: sx(c), x2: sx(c), y1: sy(0.5 * N(0, 0)), y2: BASE, stroke: i ? C.amber : C.cyan, 'stroke-dasharray': '5 4' })));
    xs.forEach((x, i) => {
      const r = info ? info.sh[i] : null;
      k.push(s('circle', { cx: sx(x), cy: BASE, r: 7 * F, fill: r == null ? C.violet : r > 0.5 ? C.cyan : r < 0.5 ? C.amber : C.ink, stroke: C.bg }));
    });
    svg.replaceChildren(...k);

    const L = 50 * F, R = W - 16 * F, CT = 28 * F, CB = 150 * F, n = Math.max(6, hist.length - 1);
    const lo = Math.min(...hist), hi = Math.max(...hist), span = Math.max(0.2, hi - lo);
    const cx = i => L + (R - L) * i / n, cy = v => CB - (v - lo) / span * (CB - CT), q = [];
    q.push(T(L, 18 * F, 'Loss', C.ink, 14, 'start'), T(R, 182 * F, 'Iteration', C.muted, 13, 'end'),
      s('line', { x1: L, x2: R, y1: CB, y2: CB, stroke: C.muted }), s('line', { x1: L, x2: L, y1: CT, y2: CB, stroke: C.muted }),
      T(L - 6, cy(hi) + 5, r2(hi), C.muted, 13, 'end'));
    if (hi - lo > 0.15) q.push(T(L - 6, cy(lo) + 5, r2(lo), C.muted, 13, 'end'));
    const stride = Math.ceil(n / 6);
    for (let i = 0; i <= n; i += stride) q.push(T(cx(i), CB + 18 * F, i, C.muted, 13));
    q.push(s('polyline', { points: hist.map((v, i) => `${cx(i)},${cy(v)}`).join(' '), fill: 'none', stroke: C.pink, 'stroke-width': 2.5 }));
    hist.forEach((v, i) => q.push(s('circle', { cx: cx(i), cy: cy(v), r: 3.5 * F, fill: C.pink })));
    curve.replaceChildren(...q);

    const lines = [`iteration ${iter} · loss ${r3(hist[iter])}`];
    if (info) {
      lines.push(`old centers: ${r2(info.old[0])} and ${r2(info.old[1])}`,
        `blue shares: ${info.sh.map(r => Math.round(r * 100) + '%').join(' ')}`,
        [`blue:   ${r2(info.wb)} ÷ ${r2(info.tb)} = ${r2(info.nm[0])}  (moved ${r2(info.nm[0] - info.old[0])})`, C.cyan],
        [`orange: ${r2(info.wo)} ÷ ${r2(info.to)} = ${r2(info.nm[1])}  (moved ${r2(info.nm[1] - info.old[1])})`, C.amber],
        [`loss ${r3(hist[iter - 1])} → ${r3(hist[iter])}`, C.pink]);
    } else lines.push(`centers: ${r2(m[0])} and ${r2(m[1])}`, 'new center =', '  sum of weighted readings', '  ÷ sum of membership weights', 'Press Step for one iteration.');
    fbox(box, lines);
    note.textContent = settled ? 'Settled: the centers have stopped moving.' : 'Dots show each reading’s larger share after a step: blue or orange (white = exactly 50%).';
    chal.update({ lesson: !fresh, start: start.join(), iter, loss: hist[iter], settled, fresh });
  }
  reset();
  return pause;
}
