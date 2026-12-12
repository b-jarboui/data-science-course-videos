// 8.2.8 Try it: difference in differences.
// Before and after averages for East (gets passes) and West (still waiting). Drag any dot, or tap it and use −1 / +1.
// Place the imagined East dot with West's drop, then read the extra change at East.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 400;
  const X0 = NARROW ? 54 : 70, X1 = VW - (NARROW ? 130 : 150), Y0 = 30, Y1 = 330, LO = 20, HI = 60;
  const START = { eb: 40, ea: 30, wb: 50, wa: 45, im: 40 };
  let v = { ...START }, sel = 'im', placedAfterNew = false, newData = 0;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: subtract the waiting group’s change'),
    h('p', { class: 'sub' }, 'Average minutes before and after East got passes. The hollow dot is your imagined East: where East would land without passes.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('−1', () => bump(-1)), btn('+1', () => bump(1)), selLabel),
        h('div', { class: 'sim-row' }, btn('Select imagined East', () => { sel = 'im'; draw(); }, 'go'),
          btn('New data', () => { const eb = rnd(32, 48), wb = rnd(38, 56), wd = rnd(2, 8); v = { eb, ea: Math.max(LO, eb - wd - rnd(0, 8)), wb, wa: wb - wd + rnd(-1, 1), im: eb }; newData++; placedAfterNew = false; sel = 'im'; draw(); }),
          btn('Back to the lesson', () => { v = { ...START }; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const target = () => v.eb + (v.wa - v.wb);
  const did = () => (v.ea - v.eb) - (v.wa - v.wb);
  const chal = challenges(ch, [
    { text: 'Use West’s drop to place the imagined East dot.',
      check: x => x.im === x.target, why: 'East starts at its own before value and drops as much as West did: that is the parallel-trends line.' },
    { text: 'Make the pass estimate exactly −8 minutes.',
      check: x => x.did === -8, why: 'East’s change minus West’s change = −8: East dropped 8 minutes more than West.' },
    { text: 'Make West drop exactly as much as East. What does the pass seem to do?',
      check: x => x.did === 0 && x.ea !== x.eb, why: 'Nothing extra: all of East’s drop would have happened anyway, if the trends run side by side.' },
    { text: 'Tap New data and place the imagined East dot again.',
      check: x => x.newData > 0 && x.placed && x.im === x.target, why: 'Same recipe every time: imagined = East before + West’s change.' },
  ]);

  const px = i => X0 + (X1 - X0) * (i ? 0.85 : 0.15);
  const py = m => Y1 - (m - LO) / (HI - LO) * (Y1 - Y0);
  const DOTS = { eb: [0, C.amber], ea: [1, C.amber], wb: [0, C.cyan], wa: [1, C.cyan], im: [1, C.amber] };
  const NAME = { eb: 'East before', ea: 'East after', wb: 'West before', wa: 'West after', im: 'imagined East' };
  function bump(d) { v[sel] = Math.max(LO, Math.min(HI, v[sel] + d)); if (sel === 'im' && newData) placedAfterNew = true; draw(); }
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  let drag = null;
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); let best = null, bd = 34;
    for (const key in DOTS) { const d = Math.hypot(p.x - px(DOTS[key][0]) - (key === 'im' ? 0 : 0), p.y - py(v[key])); if (d < bd) { bd = d; best = key; } }
    if (best) { sel = best; drag = best; svg.setPointerCapture(e.pointerId); draw(); }
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return;
    const p = toSvg(e), m = Math.round(LO + (Y1 - p.y) / (Y1 - Y0) * (HI - LO));
    v[drag] = Math.max(LO, Math.min(HI, m)); if (drag === 'im' && newData) placedAfterNew = true; draw();
  });
  svg.addEventListener('pointerup', () => { drag = null; });

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' };
    for (let m = LO; m <= HI; m += 10) k.push(s('line', { x1: X0, x2: X1, y1: py(m), y2: py(m), stroke: C.line }),
      s('text', { x: X0 - 8, y: py(m) + 5, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'end', ...mono }, m));
    k.push(s('text', { x: px(0), y: Y1 + 26 * F, fill: C.ink, 'font-size': 14 * F, 'text-anchor': 'middle' }, 'before'),
      s('text', { x: px(1), y: Y1 + 26 * F, fill: C.ink, 'font-size': 14 * F, 'text-anchor': 'middle' }, 'after'));
    k.push(s('line', { x1: px(0), y1: py(v.wb), x2: px(1), y2: py(v.wa), stroke: C.cyan, 'stroke-width': 3 }),
      s('line', { x1: px(0), y1: py(v.eb), x2: px(1), y2: py(v.ea), stroke: C.amber, 'stroke-width': 3 }),
      s('line', { x1: px(0), y1: py(v.eb), x2: px(1), y2: py(v.im), stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '7 6' }));
    // gap between imagined and actual
    if (v.im !== v.ea) k.push(s('line', { x1: px(1) + 26, x2: px(1) + 26, y1: py(v.im), y2: py(v.ea), stroke: C.pink, 'stroke-width': 3 }));
    for (const key in DOTS) {
      const [i, col] = DOTS[key], cx = px(i), cy = py(v[key]);
      if (key === sel) k.push(s('circle', { cx, cy, r: 17, fill: '#ffffff', 'fill-opacity': .12 }));
      k.push(key === 'im' ? s('circle', { cx, cy, r: 9, fill: C.bg, stroke: col, 'stroke-width': 3 }) : s('circle', { cx, cy, r: 9, fill: col }));
    }
    // labels on the right, spread so they never overlap
    const lab = [['ea', `East ${v.ea}`, C.amber], ['im', `imagined ${v.im}`, C.amber], ['wa', `West ${v.wa}`, C.cyan]]
      .map(([key, t, col]) => ({ y: py(v[key]) + 5, t, col })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < lab.length; i++) lab[i].y = Math.max(lab[i].y, lab[i - 1].y + 22 * F);
    lab.forEach(l => k.push(s('text', { x: px(1) + 38, y: Math.min(l.y, VH - 6), fill: l.col, 'font-size': 14 * F, ...mono }, l.t)));
    const lb = [['eb', `East ${v.eb}`, C.amber], ['wb', `West ${v.wb}`, C.cyan]].map(([key, t, col]) => ({ y: py(v[key]) - 14, t, col })).sort((a, b) => a.y - b.y);
    if (lb[1].y - lb[0].y < 22 * F) lb[0].y = lb[1].y - 22 * F;
    lb.forEach(l => k.push(s('text', { x: px(0), y: Math.max(16, l.y), fill: l.col, 'font-size': 14 * F, 'text-anchor': 'middle', ...mono }, l.t)));
    svg.replaceChildren(...k);
    const ec = v.ea - v.eb, wc = v.wa - v.wb;
    fbox(box, [`West change = ${v.wa} − ${v.wb} = ${fmt(wc)}`, `East change = ${v.ea} − ${v.eb} = ${fmt(ec)}`,
      [`estimate = ${fmt(ec)} − (${fmt(wc)}) = ${fmt(did())}`, C.amber],
      v.im === target() ? [`imagined East = ${v.eb} + (${fmt(wc)}) = ${target()}`, C.green] : ['imagined East = East before + West change = ?', C.muted]]);
    note.textContent = v.im === target() ? `Placed: the pink gap between imagined and actual East is ${fmt(Math.abs(v.ea - v.im))} minutes, the estimate.`
      : 'Parallel trends: without passes, East would drop as much as West. Move the hollow dot there.';
    selLabel.textContent = `Selected: ${NAME[sel]}`;
    chal.update({ im: v.im, target: target(), did: did(), ea: v.ea, eb: v.eb, newData, placed: placedAfterNew });
  }
  draw();
}
