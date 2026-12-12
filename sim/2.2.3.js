// 2.2.3 Try it: grouped distributions. Two rows of dots on one shared ruler, each with its median.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const DRY = [30, 35, 40, 42, 45, 50], RAIN = [10, 12, 15, 18, 20];
  let rows = [DRY.slice(), RAIN.slice()], sel = [1, 2], own = false, drag = null;

  const svg = s('svg', { viewBox: '0 0 480 300' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lab = h('span', { class: 'sim-note', style: { margin: 0 } });
  const oBtn = btn('', () => { own = !own; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: compare two groups on one ruler'),
    h('p', { class: 'sub' }, 'Each dot is one midday hour: bikes rented. Drag a dot along its row, or tap it and use the buttons. The amber mark is each row’s median.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('−1', () => nudge(-1)), btn('+1', () => nudge(1)), lab),
        h('div', { class: 'sim-row' },
          btn('Add a rainy hour', () => { if (rows[1].length < 9) { rows[1].push(rnd(5, 30)); draw(); } }),
          btn('Remove a rainy hour', () => { if (rows[1].length > 2) { rows[1].pop(); sel = [1, 0]; draw(); } }), oBtn),
        h('div', { class: 'sim-row' },
          btn('New data', () => { rows = [DRY.map(() => rnd(25, 60)), RAIN.map(() => rnd(5, 30))]; sel = [1, 2]; drag = null; draw(); }, 'go'),
          btn('Start again', () => { rows = [DRY.slice(), RAIN.slice()]; own = false; sel = [1, 2]; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const median = a => { const b = a.slice().sort((p, q) => p - q), n = b.length;
    return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; };
  const chal = challenges(ch, [
    { text: 'Make the rainy median exactly 20 bikes.',
      check: st => st.m[1] === 20, why: 'At least half of the rainy hours now sit at or below 20, and at least half at or above.' },
    { text: 'Add a rainy hour so the rainy row has 6 dots. How is the median found now?',
      check: st => st.n[1] === 6, why: 'With an even number of dots, the median is halfway between the two middle dots.' },
    { text: 'Press “Give each row its own ruler”. Do the rows still look different?',
      check: st => st.own, why: 'They look much more alike! Each ruler is stretched to fit its own dots, so the same spot means different counts. Always share one ruler.' },
  ]);
  ch.addEventListener('click', () => draw());

  const X0 = 30, X1 = 450, ROWY = [80, 190], MAX = 60;
  const scale = r => { if (!own) return [0, MAX]; const a = rows[r]; return [Math.min(...a) - 2, Math.max(...a) + 2]; };
  const px = (r, v) => { const [a, b] = scale(r); return X0 + (v - a) / (b - a) * (X1 - X0); };
  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const pt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  function nudge(d) { const [r, i] = sel; rows[r][i] = Math.max(0, Math.min(MAX, rows[r][i] + d)); draw(); }
  svg.addEventListener('pointerdown', e => {
    const p = pt(e), r = Math.abs(p.y - ROWY[0]) < Math.abs(p.y - ROWY[1]) ? 0 : 1;
    let best = 0; rows[r].forEach((v, i) => { if (Math.abs(px(r, v) - p.x) < Math.abs(px(r, rows[r][best]) - p.x)) best = i; });
    sel = [r, best]; drag = [r, best]; svg.setPointerCapture(e.pointerId); draw();
  });
  svg.addEventListener('pointermove', e => {
    if (!drag || own) return; const p = pt(e);
    rows[drag[0]][drag[1]] = Math.max(0, Math.min(MAX, Math.round((p.x - X0) / (X1 - X0) * MAX))); draw();
  });
  svg.addEventListener('pointerup', () => { drag = null; });
  svg.addEventListener('lostpointercapture', () => { drag = null; });

  function draw() {
    const k = [], m = rows.map(median), names = ['dry hours', 'rainy hours'], cols = [C.cyan, C.violet];
    rows.forEach((a, r) => {
      const y = ROWY[r], [lo, hi] = scale(r);
      k.push(T(X0, y - 38, names[r], cols[r], 16, 'start', true), s('line', { x1: X0, x2: X1, y1: y + 22, y2: y + 22, stroke: C.line }));
      if (own) [lo, (lo + hi) / 2, hi].forEach(v => k.push(T(px(r, v), y + 42, fmt(v), C.muted, 14)));
      // stack repeated values so every dot shows (squeeze tall stacks so they stay inside the row)
      const seen = {}, rep = Math.max(...a.map(v => a.filter(w => w === v).length)), dy = rep > 3 ? 40 / (rep - 1) : 16;
      a.forEach((v, i) => { const lvl = seen[v] = (seen[v] || 0) + 1;
        const on = sel[0] === r && sel[1] === i;
        k.push(s('circle', { cx: px(r, v), cy: y - (lvl - 1) * dy, r: on ? 10 : 8, fill: on ? C.amber : cols[r], stroke: C.bg, 'stroke-width': 2 })); });
      k.push(s('line', { x1: px(r, m[r]), x2: px(r, m[r]), y1: y - 26, y2: y + 22, stroke: C.amber, 'stroke-width': 3 }));
    });
    if (!own) { const y = 262; k.push(s('line', { x1: X0, x2: X1, y1: y, y2: y, stroke: C.muted, 'stroke-width': 2 }));
      for (let v = 0; v <= MAX; v += 10) k.push(s('line', { x1: px(0, v), x2: px(0, v), y1: y - 6, y2: y + 6, stroke: C.muted }), T(px(0, v), y + 26, v, C.muted, 15));
    } else k.push(T(240, 280, 'each row has its own ruler (trap!)', C.pink, 15));
    svg.replaceChildren(...k);
    const sorted = r => rows[r].slice().sort((p, q) => p - q).join(', ');
    fbox(box, [[`dry (${rows[0].length}):   ${sorted(0)}`, C.cyan], [`median = ${fmt(m[0])}`, C.amber],
      [`rainy (${rows[1].length}): ${sorted(1)}`, C.violet], [`median = ${fmt(m[1])}`, C.amber]]);
    note.textContent = own ? 'Two different rulers: a dot halfway along means a different count in each row. (Tap a dot and use −1 / +1 to change it here.)'
      : `The rainy median sits ${fmt(Math.abs(m[0] - m[1]))} bikes ${m[1] <= m[0] ? 'below' : 'above'} the dry median on the shared ruler.`;
    oBtn.textContent = own ? 'Share one ruler again' : 'Give each row its own ruler';
    lab.textContent = `Selected: ${sel[0] ? 'rainy' : 'dry'} hour, ${rows[sel[0]][sel[1]]} bikes`;
    chal.update({ m, n: rows.map(a => a.length), own });
  }
  draw();
}
