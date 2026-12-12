// 5.3.4 Try it: the law of large numbers.
// Parcel delays: 0, 10, 20, 30 min with chances 0.4, 0.3, 0.2, 0.1 (true mean 10).
// Add parcels one at a time (Step), or Play, and watch the running average settle near 10.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 360, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const delay = () => { const u = Math.random(); return u < .4 ? 0 : u < .7 ? 10 : u < .9 ? 20 : 30; };
  let n = 0, total = 0, last = [], path = [], timer = 0, speed = 5, lateStart = false, steps = 0;
  const add = v => {
    if (n >= 100000) return;   // the graph's x axis ends at 100,000
    n++; total += v; last.push(v); if (last.length > (NARROW ? 5 : 8)) last.shift();
    if (n <= 100 || n % Math.floor(n / 60) === 0) path.push([n, total / n]);
  };
  const reset = () => { n = 0; total = 0; last = []; path = []; lateStart = false; steps = 0; };
  const stop = () => { clearInterval(timer); timer = 0; };
  const play = () => { if (timer) return stop(); timer = setInterval(() => { for (let i = 0; i < Math.ceil(speed ** 2 / 2); i++) add(delay()); if (n >= 20000) stop(); draw(); }, 50); };

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const playBtn = btn('Play', () => { play(); draw(); }, 'go');
  const spOut = h('b', { style: { color: C.amber, minWidth: '2em' } });
  const sp = h('input', { type: 'range', min: 1, max: 10, step: 1, value: speed, style: { flex: '1 1 8rem' } });
  sp.addEventListener('input', () => { speed = +sp.value; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: watch the running average settle'),
    h('p', { class: 'sub' }, 'Add parcels one by one. After each parcel, the mean so far is updated. The gold line is the true mean, 10 minutes. Your parcels are random, so your numbers will differ from the video’s.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Step: 1 parcel', () => { stop(); add(delay()); steps++; draw(); }, 'go'), playBtn,
          btn('+1000 parcels', () => { stop(); for (let i = 0; i < 1000; i++) add(delay()); draw(); })),
        h('label', { class: 'sim-row' }, h('span', {}, 'Speed'), sp, spOut),
        h('div', { class: 'sim-row' },
          btn('New run (reset)', () => { stop(); reset(); draw(); }),
          btn('Start with 3 very late parcels', () => { stop(); reset(); [30, 30, 30].forEach(add); lateStart = true; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Press Step 5 times. How much does the average jump each time?',
      check: st => st.steps >= 5, why: 'A lot: with few parcels, one new parcel changes the average a lot.' },
    { text: 'Keep going (Play or +1000) to at least 10,000 parcels. Where does the line settle?',
      check: st => st.n >= 10000, why: 'Very close to 10, the true mean. One new parcel now barely moves it: one drop in a bathtub.' },
    { text: 'The trap: start with 3 very late parcels, then add at least 1000 more. Did later parcels “make up” for them?',
      check: st => st.lateStart && st.n >= 1003, why: 'No. Each parcel follows the same chances. The early ones are not cancelled, just made tiny by thousands of new ones.' },
  ]);

  const X0 = NARROW ? 46 : 56, X1 = VW - 16, PT = 70, PB = 300;
  const lx = m => X0 + Math.log10(Math.max(1, Math.min(m, 1e5))) / 5 * (X1 - X0), py = v => PB - v / 30 * (PB - PT);
  function draw() {
    playBtn.textContent = timer ? 'Pause' : 'Play'; spOut.textContent = speed;
    const k = [];
    k.push(T(16, 24, last.length ? 'last parcels: ' + last.join(', ') + ' min' : 'press Step to add a parcel', C.muted, 13, 'start'));
    [1, 10, 100, 1000, 10000, 100000].forEach(m => k.push(s('line', { x1: lx(m), x2: lx(m), y1: PT, y2: PB, stroke: C.line }), T(lx(m), PB + 22, m >= 1000 ? m / 1000 + 'k' : m, C.muted, 13)));
    [0, 10, 20, 30].forEach(v => k.push(T(X0 - 6, py(v) + 5, v, C.muted, 13, 'end')));
    k.push(T(X1, PB + 44, 'number of parcels', C.muted, 13, 'end'));
    k.push(s('line', { x1: X0, x2: X1, y1: py(10), y2: py(10), stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '7 5' }));
    if (path.length) k.push(s('polyline', { points: path.map(([m, v]) => `${lx(m)},${py(v)}`).join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }),
      s('circle', { cx: lx(n), cy: py(total / n), r: 6, fill: C.cyan }));
    k.push(T(X1, PT - 14, n ? `after ${n} parcels: ${(total / n).toFixed(2)} min` : 'true mean 10 min (gold)', C.cyan, 14, 'end', 700));
    svg.replaceChildren(...k);
    fbox(box, [
      `n = ${n}`,
      `total = ${total} min`,
      [`X̄ = ${total} ÷ ${n || 'n'} = ${n ? (total / n).toFixed(2) : '…'}`, C.cyan],
      ['true mean = 0×0.4 + 10×0.3', C.amber], ['          + 20×0.2 + 30×0.1 = 10', C.amber]]);
    note.textContent = n && n < 20 ? 'Early values swing the line a lot.' : 'More independent values: the average tends to settle near the true mean, though it still wiggles a little.';
    chal.update({ n, lateStart, steps });
  }
  draw();
  return () => clearInterval(timer);
}
