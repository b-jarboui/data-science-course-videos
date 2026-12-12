// 13.1.4 Try it: distance concentration. Extra measurements that each add 1 to the squared distance
// make the near fruit and the far fruit look more and more alike.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const PLUM = C.violet, PEAR = C.green;
  let a = 1, b = 3, m = 0, lesson = true;

  const svg = s('svg', { viewBox: '0 0 460 400', role: 'img', 'aria-label': 'Two distance bars and how many times farther' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), ch = h('div');
  const mIn = h('input', { type: 'range', min: 0, max: 200, step: 1, value: 0, 'aria-label': 'Number of extra measurements' });
  const mLab = h('strong');
  mIn.addEventListener('input', () => { m = +mIn.value; draw(); });
  const setM = v => { m = Math.max(0, Math.min(200, v)); mIn.value = m; draw(); };

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: when near and far look alike'),
    h('p', { class: 'sub' }, 'Each extra measurement tells us nothing about the fruit type and differs by one unit for both fruits. Add more and watch the two distance bars.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('label', {}, 'Extra measurements ', mIn, ' ', mLab)),
        h('div', { class: 'sim-row' }, btn('−1', () => setM(m - 1)), btn('+1', () => setM(m + 1)), btn('+10', () => setM(m + 10)), btn('Back to 0', () => setM(0))),
        h('div', { class: 'sim-row' }, btn('New data', newData, 'go'), btn('Lesson fruits', () => { a = 1; b = 3; lesson = true; setM(0); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With the lesson fruits, find how many extra measurements make the distance to the plum exactly 3.',
      check: st => st.lesson && st.m === 8, why: 'Right: 1 + 8 = 9, and the square root of 9 is 3.' },
    { text: 'Predict: with 99 extra measurements, are the bars more or less alike? Then set 99.',
      check: st => st.lesson && st.m === 99, why: 'Much more alike: 10 and about 10.39, so the pear is only about 1.04 times as far.' },
    { text: 'Press New data, then add measurements until the far fruit is less than 1.1 times as far as the near one.',
      check: st => !st.lesson && st.ratio < 1.1, why: 'It always happens: the same extra amount swamps the small original difference.' },
  ]);

  function newData() {
    a = rnd(1, 4); b = rnd(a + 1, 6); lesson = false; setM(0);
  }

  const T = (x, y, t, fill = C.ink, size = 14, anchor = 'start', weight = 600) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': weight }, t);
  const r2 = x => Math.round(x * 100) / 100;

  function draw() {
    const da = Math.sqrt(a * a + m), db = Math.sqrt(b * b + m), ratio = db / da;
    const k = [], L0 = 70, W = 370, mx = Math.max(db, 4);
    k.push(T(10, 22, 'Distance from the diamond', C.ink, 15));
    [[da, PLUM, 'plum'], [db, PEAR, 'pear']].forEach(([v, col, n], i) => {
      const y = 46 + i * 64;
      k.push(T(10, y + 24, n, col, 14), s('rect', { x: L0, y, width: Math.max(2, W * v / mx), height: 36, fill: col, 'fill-opacity': 0.8, rx: 4 }),
        T(L0 + Math.min(W * v / mx, W) - 6, y + 24, fmt(r2(v)), C.bg, 15, 'end', 700));
    });
    // ratio curve: times farther vs extra measurements
    const GX = 60, GY = 360, GW = 380, GH = 150, rmax = b / a;
    const gx = v => GX + GW * v / 200, gy = r => GY - GH * (r - 1) / Math.max(rmax - 1, 0.01);
    k.push(T(10, 196, 'How many times as far is the far fruit?', C.ink, 14));
    for (let t = 0; t <= 200; t += 50) k.push(s('line', { x1: gx(t), x2: gx(t), y1: GY - GH, y2: GY, stroke: C.line }), T(gx(t), GY + 18, t, C.muted, 13, 'middle', 400));
    [1, (1 + rmax) / 2, rmax].forEach(r => k.push(s('line', { x1: GX, x2: GX + GW, y1: gy(r), y2: gy(r), stroke: C.line }), T(GX - 6, gy(r) + 4, fmt(r2(r)), C.muted, 13, 'end', 400)));
    const pts = [];
    for (let t = 0; t <= 200; t += 2) pts.push(`${gx(t)},${gy(Math.sqrt(b * b + t) / Math.sqrt(a * a + t))}`);
    k.push(s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }),
      s('circle', { cx: gx(m), cy: gy(ratio), r: 6, fill: C.amber }),
      T(GX + GW, GY + 36, 'extra measurements →', C.muted, 13, 'end', 400));
    svg.replaceChildren(...k);
    mLab.textContent = m;

    fbox(box, [
      'new distance = √(original² + extras)',
      [`plum: √(${a}² + ${m}) = √${a * a + m} = ${fmt(r2(da))}`, PLUM],
      [`pear: √(${b}² + ${m}) = √${b * b + m} = ${fmt(r2(db))}`, PEAR],
      [`pear ÷ plum = ${fmt(r2(ratio))} times as far`, C.amber],
    ]);
    note.textContent = m === 0 ? `With no extra measurements the pear is ${fmt(r2(ratio))} times as far as the plum.`
      : 'The original weight and hue did not change, yet the two distances look more and more alike.';
    chal.update({ m, lesson, ratio });
  }
  draw();
}
