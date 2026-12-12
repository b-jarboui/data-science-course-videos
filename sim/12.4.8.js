// 12.4.8 Try it: probability calibration.
// The learner taps pumps to change which ones failed, then simulates many more pumps from a trustworthy or an
// over-confident tool, and watches each group's dot move toward (or away from) the diagonal line.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const BLUE = '#58A6FF', RED = '#F87171';
  const G = [10, 30, 60, 90];
  const START_P = [90, 60, 60, 30, 30, 30, 10, 10, 10, 10, 10, 10];
  const START_F = START_P.map((_, i) => i === 1 || i === 3);
  const OVER = { 10: 30, 30: 40, 60: 55, 90: 70 };   // real chance behind an over-confident tool
  let prob = START_P.slice(), fail = START_F.slice(), tool = 'trust', extra = {}, msg = '';
  const clearExtra = () => { extra = {}; G.forEach(g => { extra[g] = { n: 0, f: 0 }; }); };
  clearExtra();

  const svg = s('svg', { viewBox: '0 0 700 520' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const toolBtn = btn('', () => { tool = tool === 'trust' ? 'over' : 'trust'; clearExtra(); msg = ''; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: can we trust the chances?'),
    h('p', { class: 'sub' }, 'Each card is a pump with its predicted chance of failure. Tap a card to switch it between failed (red diamond) and did not fail (green circle). Then add many more pumps and watch the dots.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Add 100 pumps', () => add(100), 'go'), btn('Add 1,000 pumps', () => add(1000)), toolBtn),
        h('div', { class: 'sim-row' },
          btn('New data (random)', newData),
          btn('Start again', () => { prob = START_P.slice(); fail = START_F.slice(); tool = 'trust'; clearExtra(); msg = ''; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const groups = () => G.map(g => {
    let n = extra[g].n, f = extra[g].f;
    prob.forEach((p, i) => { if (p === g) { n++; if (fail[i]) f++; } });
    return { g, n, f, rate: n ? 100 * f / n : null };
  });
  const pc = x => fmt(Math.round(x * 10) / 10) + '%';
  const totalExtra = () => G.reduce((a, g) => a + extra[g].n, 0);

  const chal = challenges(ch, [
    { text: 'Tap pump 1 (the only 90% pump). Where does its dot go?',
      check: st => st.g90 === 100 && st.extra === 0,
      why: 'One pump moves the dot from 0% to 100%. A group of one pump is far too small to judge the chance.' },
    { text: 'With the trustworthy tool, keep adding pumps until every dot is close to the line.',
      check: st => st.tool === 'trust' && st.extra >= 1000 && st.maxGap < 6,
      why: 'Yes: across many pumps, the share that fails comes close to the predicted chance in every group.' },
    { text: 'Switch to the over-confident tool and add more than 1,000 pumps. Which way do the dots move?',
      check: st => st.tool === 'over' && st.extra >= 1000,
      why: 'The 90% dot falls below the line and the 10% dot rises above it: the tool’s chances are too extreme to trust.' },
  ]);

  function add(k) {
    for (let j = 0; j < k; j++) {
      const g = G[rnd(0, 3)], real = tool === 'trust' ? g : OVER[g];
      extra[g].n++; if (Math.random() * 100 < real) extra[g].f++;
    }
    msg = ''; draw();
  }
  function toggle(i) { fail[i] = !fail[i]; msg = ''; draw(); }
  function newData() {
    prob = prob.map(() => G[rnd(0, 3)]).sort((a, b) => b - a);
    fail = prob.map(p => Math.random() * 100 < p);
    clearExtra(); msg = ''; draw();
  }

  // geometry: cards on top, the calibration plot below
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = NARROW ? 640 : 520, PER = NARROW ? 6 : 12;
  const CELL = (VW - 20) / PER, CWD = CELL - 6, CHT = 84;
  const rowY = r => 14 + r * (CHT + 12);
  const PX0 = NARROW ? 62 : 200, PX1 = NARROW ? VW - 30 : 520, PY0 = NARROW ? 570 : 450, PY1 = NARROW ? 250 : 150;
  const px = v => PX0 + v / 100 * (PX1 - PX0), py = v => PY0 - v / 100 * (PY0 - PY1);
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const mono = { 'font-family': 'Consolas, monospace' };
  const mark = (x, y, failed) => failed
    ? s('polygon', { points: `${x},${y - 8} ${x + 8},${y} ${x},${y + 8} ${x - 8},${y}`, fill: RED })
    : s('circle', { cx: x, cy: y, r: 7, fill: 'none', stroke: C.green, 'stroke-width': 2.5 });

  function draw() {
    const gs = groups(), out = [];
    prob.forEach((p, i) => {
      const r = Math.floor(i / PER), x = 10 + (i % PER) * CELL + 3, y = rowY(r);
      const g = s('g', { style: 'cursor:pointer' },
        s('rect', { x, y, width: CWD, height: CHT, rx: 7, fill: C.card, stroke: '#344264', 'stroke-width': 1.5 }),
        s('text', { x: x + 5, y: y + 16, fill: C.muted, 'font-size': 13, ...mono }, 'P' + (i + 1)),
        s('text', { x: x + CWD / 2, y: y + 46, fill: BLUE, 'font-size': 16, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, p + '%'),
        mark(x + CWD / 2, y + CHT - 16, fail[i]));
      g.addEventListener('click', () => toggle(i));
      out.push(g);
    });
    for (let v = 0; v <= 100; v += 25) {
      out.push(s('line', { x1: PX0, x2: PX1, y1: py(v), y2: py(v), stroke: C.line }),
        s('line', { x1: px(v), x2: px(v), y1: PY0, y2: PY1, stroke: C.line }),
        s('text', { x: PX0 - 8, y: py(v) + 5, fill: C.muted, 'font-size': 13, 'text-anchor': 'end', ...mono }, v + '%'),
        s('text', { x: px(v), y: PY0 + 20, fill: C.muted, 'font-size': 13, 'text-anchor': 'middle', ...mono }, v + '%'));
    }
    out.push(s('text', { x: PX0 - 6, y: PY1 - 14, fill: RED, 'font-size': 14 }, '↑ actual share that failed'),
      s('text', { x: (PX0 + PX1) / 2, y: PY0 + 46, fill: BLUE, 'font-size': 14, 'text-anchor': 'middle' }, 'predicted chance of failure →'),
      s('line', { x1: px(0), y1: py(0), x2: px(100), y2: py(100), stroke: C.violet, 'stroke-width': 2, 'stroke-dasharray': '8 6' }),
      s('text', { x: px(100), y: PY1 - 30, fill: C.violet, 'font-size': 13, 'text-anchor': 'end' }, 'dashed = perfect match'));
    gs.forEach(q => {
      if (!q.n) return;
      const x = px(q.g), y = py(q.rate), r = 5 + Math.min(9, Math.sqrt(q.n) / 3);
      out.push(s('line', { x1: x, x2: x, y1: py(q.g), y2: y, stroke: C.amber, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }),
        s('circle', { cx: x, cy: y, r, fill: C.cyan, 'fill-opacity': 0.85 }),
        s('text', { x: x + (q.g === 90 ? -r - 6 : r + 6), y: y + 5, fill: C.ink, 'font-size': 13, 'text-anchor': q.g === 90 ? 'end' : 'start', ...mono }, q.n));
    });
    svg.replaceChildren(...out);

    const ex = totalExtra();
    fbox(box, [`actual rate = failed ÷ pumps in group`,
      ...gs.map(q => [q.n ? `${String(q.g).padStart(2)}% group: ${q.f} ÷ ${q.n} = ${pc(q.rate)}` : `${String(q.g).padStart(2)}% group: no pumps`, C.cyan]),
      [ex ? `includes ${ex.toLocaleString('en')} simulated pumps` : 'only our 12 pumps', C.muted]]);
    note.textContent = msg || (tool === 'over'
      ? 'Over-confident tool: its 90% pumps really fail about 70% of the time, its 10% pumps about 30%.'
      : 'Trustworthy tool: a pump with chance p really fails with chance p. The number beside a dot is the group size.');
    toolBtn.textContent = tool === 'trust' ? 'Tool: trustworthy (switch)' : 'Tool: over-confident (switch)';
    const maxGap = Math.max(...gs.filter(q => q.n).map(q => Math.abs(q.rate - q.g)));
    chal.update({ tool, extra: ex, maxGap, g90: gs[3].n ? gs[3].rate : null });
  }
  draw();
  return () => {};
}
