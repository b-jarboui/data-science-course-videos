// 17.2.4 Try it: momentum vs plain mini-batch steps.
// Weight A starts at 2; the best value is 1 (loss = (w − 1)²). Each mini-batch gradient = 2(w − 1) + chance.
// The first three mini-batches give the lesson's gradients +2, +2, −1.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, fmt, challenges } = kit;
  const r = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;
  const sg = v => (v < 0 ? '−' : '') + fmt(Math.abs(r(v)));
  const FIRST = [2, 2, -1];
  let noise, wp, wm, stored, hist, last, over = false, timer = null;
  const svg = s('svg', { viewBox: '0 0 480 450' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div'), counter = pill('Step 0', C.green);
  const mk = (min, max, st, val, lab) => h('input', { type: 'range', min, max, step: st, value: val, 'aria-label': lab });
  const lr = mk(0.05, 1, 0.05, 0.2, 'Learning rate'), mem = mk(0, 0.95, 0.05, 0.5, 'Memory'), speed = mk(1, 10, 1, 3, 'Speed');
  const lrOut = h('output', {}, '0.2'), memOut = h('output', {}, '0.5');
  lr.oninput = () => { lrOut.textContent = lr.value; draw(); };
  mem.oninput = () => { memOut.textContent = mem.value; draw(); };
  speed.oninput = () => { if (timer) { stop(); toggle(); } };
  const play = btn('Play', toggle);

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: momentum'),
    h('p', { class: 'sub' }, 'Two copies of weight A get the same mini-batch gradients. The grey one steps on each gradient alone; the amber one uses momentum and remembers recent gradients.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Step', step, 'go'), play, btn('Reset', () => reset(false)), btn('New mini-batches', () => reset(true)), counter),
        h('div', { class: 'sim-row' }, h('label', {}, 'Learning rate ', lr, ' ', lrOut), h('label', {}, 'Memory (share of old) ', mem, ' ', memOut)),
        h('div', { class: 'sim-row' }, h('label', {}, 'Speed ', speed))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Press Step three times. How does the third gradient, −1, change weight A with momentum?', check: st => st.steps >= 3 && st.m === 0.5 && st.lr === 0.2,
      why: 'Stored = 0.75 − 0.5 = 0.25, so weight A still decreases, by only 0.05. Without momentum it would increase by 0.2.' },
    { text: 'Set the memory to 0, press Reset and Play. Compare the two lines.', check: st => st.m === 0 && st.steps >= 8,
      why: 'With no memory the stored gradient is just the new gradient, so momentum is the same as plain steps.' },
    { text: 'Run 30 steps with memory 0.5 and make the amber loss end lower than the grey loss.', check: st => st.steps >= 30 && st.m === 0.5 && st.lastM < st.lastP,
      why: 'Mixing recent gradients cancels some of the chance in each mini-batch, so the steps wobble less.' },
    { text: 'Set the memory to 0.9 or more and Play from Reset. Does amber move past the best value 1?', check: st => st.over,
      why: 'Remembering too much keeps pushing in the old direction, so the weight moves past a good value.' },
  ]);

  function reset(fresh) {
    stop();
    if (fresh || !noise) noise = Array.from({ length: 200 }, () => rnd(-15, 15) / 10);
    wp = 2; wm = 2; stored = 0; hist = [[2, 2]]; last = null; over = false; draw();
  }
  function step() {
    const i = hist.length - 1; if (i >= 150 || Math.abs(wp) > 50 || Math.abs(wm) > 50) return stop();
    const rate = +lr.value, m = +mem.value;
    const gp = i < 3 ? FIRST[i] : r(2 * (wp - 1) + noise[i], 2), gm = i < 3 ? FIRST[i] : r(2 * (wm - 1) + noise[i], 2);
    const old = stored; stored = m * stored + (1 - m) * gm;
    last = { i: i + 1, gp, gm, old, m, rate, wp0: wp, wm0: wm };
    wp -= rate * gp; wm -= rate * stored; last.wp = wp; last.wm = wm;
    hist.push([wp, wm]);
    if (m >= 0.85 && wm < 0.8) over = true;
    draw();
  }
  function stop() { clearInterval(timer); timer = null; play.textContent = 'Play'; }
  function toggle() { if (timer) return stop(); play.textContent = 'Pause'; timer = setInterval(step, 1000 / +speed.value); }

  const T_ = (x, y, str, col, size = 15, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);
  function chart(k, y0, y1, title, vals, lo, hi, ref) {
    const X0 = 56, X1 = 462, n = Math.max(10, hist.length - 1);
    const cy = v => y1 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (y1 - y0);
    k.push(T_(X0, y0 - 10, title, C.ink, 15, 'start'), s('line', { x1: X0, x2: X0, y1: y0, y2: y1, stroke: C.muted }), s('line', { x1: X0, x2: X1, y1: y1, y2: y1, stroke: C.muted }),
      T_(X0 - 6, y0 + 5, fmt(r(hi, 2)), C.muted, 14, 'end'), T_(X0 - 6, y1 + 5, fmt(lo), C.muted, 14, 'end'), T_(X1, y1 + 20, `step ${n}`, C.muted, 14, 'end'));
    if (ref != null) k.push(s('line', { x1: X0, x2: X1, y1: cy(ref), y2: cy(ref), stroke: C.green, 'stroke-dasharray': '5 5' }), T_(X1 - 4, cy(ref) - 6, 'best ' + ref, C.green, 14, 'end'));
    [[0, '#9aa6c8'], [1, C.amber]].forEach(([j, col]) => k.push(s('polyline', { points: vals.map((v, i) => `${X0 + (X1 - X0) * i / n},${cy(v[j])}`).join(' '), fill: 'none', stroke: col, 'stroke-width': j ? 3 : 2 })));
  }

  function draw() {
    const k = [];
    // network strip with weight A and the stored-gradient box
    const L = [[30, 60, 90].map(y => [36, y]), [30, 60, 90].map(y => [110, y]), [45, 75].map(y => [184, y])];
    for (let a = 0; a < 2; a++) L[a].forEach((p, i) => L[a + 1].forEach((q, j) => {
      const isA = a === 0 && i === 0 && j === 0;
      k.push(s('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: isA ? C.amber : (i + j) % 2 ? C.pink : C.cyan, 'stroke-width': isA ? 3.5 : 1.2, 'stroke-opacity': isA ? 1 : 0.45 }));
    }));
    L.flat().forEach(p => k.push(s('circle', { cx: p[0], cy: p[1], r: 9, fill: C.card, stroke: C.cyan, 'stroke-width': 2 })));
    k.push(T_(73, 22, 'A', C.amber, 15, 'middle', true),
      s('rect', { x: 222, y: 18, width: 118, height: 66, rx: 8, fill: C.bg, stroke: C.violet }),
      T_(281, 42, 'stored', C.violet, 15), T_(281, 70, sg(stored), C.ink, 20, 'middle', true),
      T_(360, 42, 'plain ' + sg(wp), '#9aa6c8', 15, 'start'), T_(360, 70, 'amber ' + sg(wm), C.amber, 15, 'start', true));
    chart(k, 140, 260, 'Weight A at each step', hist, -0.5, 2.5, 1);
    const lp = hist.map(([a, b]) => [(a - 1) ** 2, (b - 1) ** 2]);
    chart(k, 320, 420, 'Loss = (w − 1)²', lp, 0, Math.max(1, ...lp.flat().map(v => Math.min(v, 6))), null);
    svg.replaceChildren(...k);

    const m = +mem.value, lines = [`stored = ${fmt(m)} × old + ${fmt(r(1 - m, 2))} × new gradient`, 'w = w − rate × stored'];
    if (last) {
      lines.push('', [`Step ${last.i}: gradient ${sg(last.gm)}`, C.cyan],
        [`stored = ${fmt(m)}×${sg(last.old)} + ${fmt(r(1 - m, 2))}×${sg(last.gm)} = ${sg(stored)}`, C.violet],
        [`amber: ${sg(last.wm0)} − ${fmt(last.rate)}×${sg(stored)} = ${sg(last.wm)}`, C.amber],
        [`plain: ${sg(last.wp0)} − ${fmt(last.rate)}×${sg(last.gp)} = ${sg(last.wp)}`, '#9aa6c8']);
    } else lines.push('', 'Weight A = 2, stored = 0. Press Step.');
    fbox(box, lines);
    counter.textContent = `Step ${hist.length - 1}`;
    const tail = a => { const t = lp.slice(-10); return t.reduce((x, v) => x + v[a], 0) / t.length; };
    note.textContent = hist.length - 1 < 3 ? 'The first three mini-batches give the lesson’s gradients: +2, +2, then −1.'
      : m >= 0.85 ? 'Lots of memory: the amber weight keeps rolling like a heavy cart and can move past 1 before it turns back.'
      : 'After step 3 each gradient is the slope at the weight plus some chance from the mini-batch.';
    chal.update({ steps: hist.length - 1, m, lr: +lr.value, lastM: tail(1), lastP: tail(0), over });
  }
  reset(true);
  return stop;
}
