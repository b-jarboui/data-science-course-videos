// 2.2.2 Try it: a line chart. One dot per hour, joined in time order; find the peaks.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const HOURS = Array.from({ length: 17 }, (_, i) => i + 6);
  const START = [5, 25, 60, 35, 15, 15, 20, 18, 15, 18, 30, 55, 65, 35, 20, 10, 5];
  let v = START.slice(), sel = 2, drag = -1, join = true, scrambled = false, order = HOURS.map((_, i) => i);

  const svg = s('svg', { viewBox: '0 0 480 340' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lab = h('span', { class: 'sim-note', style: { margin: 0 } });
  const jBtn = btn('', () => { join = !join; draw(); }), oBtn = btn('', () => toggleOrder());
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: read a line chart'),
    h('p', { class: 'sub' }, 'Each dot is the bikes rented in one hour of a weekday (6 = 6 am, 18 = 6 pm). Drag a dot, or tap it and use the buttons. Big peaks (30 bikes or more, lower on both sides) are marked ▲.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('◀', () => pick(-1)), btn('▶', () => pick(1)), btn('−5', () => nudge(-5)), btn('+5', () => nudge(5)), lab),
        h('div', { class: 'sim-row' }, jBtn, oBtn),
        h('div', { class: 'sim-row' },
          btn('New day (random)', () => { v = START.map(x => Math.max(0, Math.min(80, x + rnd(-10, 10)))); draw(); }, 'go'),
          btn('Start again', () => { v = START.slice(); join = true; scrambled = false; order = HOURS.map((_, i) => i); sel = 2; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const peaks = () => v.map((x, i) => i > 0 && i < v.length - 1 && x > v[i - 1] && x > v[i + 1] && x >= 30);
  const busiest = () => v.indexOf(Math.max(...v));
  const chal = challenges(ch, [
    { text: 'Tap the busiest hour of the day.',
      check: st => st.v[st.sel] === Math.max(...st.v), why: 'The highest dot is the busiest hour: that is when you need the most bikes ready.' },
    { text: 'Make 2 pm (14) a small peak: higher than both 1 pm (13) and 3 pm (15).',
      check: st => st.v[8] > st.v[7] && st.v[8] > st.v[9], why: 'A peak is a high point with lower counts on both sides.' },
    { text: 'Press “Join in a mixed-up order”. Can you still see when the day is busy?',
      check: st => st.scrambled && st.join, why: 'No: the line only makes sense when the dots are joined in time order.' },
  ]);
  ch.addEventListener('click', () => draw());

  function toggleOrder() {
    scrambled = !scrambled; join = true;
    order = HOURS.map((_, i) => i);
    if (scrambled) for (let i = order.length - 1; i > 0; i--) { const j = rnd(0, i); [order[i], order[j]] = [order[j], order[i]]; }
    draw();
  }
  function pick(d) { sel = (sel + d + v.length) % v.length; draw(); }
  function nudge(d) { v[sel] = Math.max(0, Math.min(80, v[sel] + d)); draw(); }

  const X0 = 50, X1 = 466, Y0 = 280, Y1 = 30, YMAX = 80;
  const px = i => X0 + i / (HOURS.length - 1) * (X1 - X0), py = c => Y0 - c / YMAX * (Y0 - Y1);
  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const pt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = pt(e), i = Math.round((p.x - X0) / (X1 - X0) * (HOURS.length - 1));
    if (i < 0 || i >= v.length) return; sel = i; drag = i; svg.setPointerCapture(e.pointerId); draw();
  });
  svg.addEventListener('pointermove', e => { if (drag < 0) return; const p = pt(e); v[drag] = Math.max(0, Math.min(YMAX, Math.round((Y0 - p.y) / (Y0 - Y1) * YMAX))); draw(); });
  svg.addEventListener('pointerup', () => { drag = -1; });
  svg.addEventListener('lostpointercapture', () => { drag = -1; });

  function draw() {
    const k = [], pk = peaks();
    for (let c = 0; c <= YMAX; c += 20) k.push(s('line', { x1: X0, x2: X1, y1: py(c), y2: py(c), stroke: C.line }), T(X0 - 8, py(c) + 5, c, C.muted, 15, 'end'));
    HOURS.forEach((hr, i) => { if (i % 2 === 0) k.push(T(px(i), Y0 + 22, hr, C.muted, 15)); });
    k.push(T((X0 + X1) / 2, 330, 'hour of the day →', C.ink, 15), T(X0 + 4, 18, '↑ bikes rented in the hour', C.ink, 15, 'start'));
    k.push(s('line', { x1: px(sel), x2: px(sel), y1: Y1, y2: Y0, stroke: C.amber, 'stroke-opacity': 0.5, 'stroke-dasharray': '4 5' }));
    if (join) k.push(s('polyline', { points: order.map(i => `${px(i)},${py(v[i])}`).join(' '), fill: 'none', stroke: scrambled ? C.pink : C.cyan, 'stroke-width': 3, 'stroke-linejoin': 'round' }));
    v.forEach((c, i) => {
      k.push(s('circle', { cx: px(i), cy: py(c), r: i === sel ? 9 : 6, fill: i === sel ? C.amber : C.cyan, stroke: C.bg, 'stroke-width': 2 }));
      if (pk[i] && !scrambled) k.push(T(px(i), py(c) - 14, '▲', C.green, 16));
    });
    svg.replaceChildren(...k);
    const nm = hr => `${hr % 12 || 12} ${hr < 12 ? 'am' : 'pm'}`;
    const pl = HOURS.filter((_, i) => pk[i]).map(nm);
    fbox(box, [`${nm(HOURS[sel])}: ${v[sel]} bikes`, sel > 0 ? `before (${nm(HOURS[sel - 1])}): ${v[sel - 1]}` : 'before: no earlier hour',
      sel < v.length - 1 ? `after (${nm(HOURS[sel + 1])}): ${v[sel + 1]}` : 'after: no later hour',
      [`big peaks: ${pl.length ? pl.join(', ') : 'none'}`, C.green]]);
    note.textContent = scrambled ? 'Joined out of time order, the line zigzags and hides the story of the day.'
      : 'Each dot counts a whole hour. The line only guides your eye from one hour to the next.';
    jBtn.textContent = join ? 'Hide the line' : 'Join the dots';
    oBtn.textContent = scrambled ? 'Join in time order' : 'Join in a mixed-up order';
    lab.textContent = `Selected: ${nm(HOURS[sel])}`;
    chal.update({ sel, top: busiest(), v, scrambled, join });
  }
  draw();
}
