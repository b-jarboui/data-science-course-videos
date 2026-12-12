// 9.1.9 Try it: singular value decomposition.
// The centred table splits into two sheets: an age pattern and an area pattern. Each has a feature direction,
// a length-one apartment list and a strength (singular value). Turn sheets on/off to rebuild or sketch the table.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 360;
  const IDS = ['A', 'B', 'C'], COL = [C.cyan, C.amber, C.violet];
  let a = 3, b = 4, on = { age: true, area: true }, m2 = false, newData = 0;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  let toggles = 0;
  const bAge = btn('Age sheet: on', () => { on.age = !on.age; toggles++; draw(); }), bArea = btn('Area sheet: on', () => { on.area = !on.area; toggles++; draw(); });
  const bUnit = btn('Count area in single m²', () => { m2 = !m2; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: split the table into ranked patterns'),
    h('p', { class: 'sub' }, 'The centred table (differences from the average) is the sum of two sheets. Turn a sheet off to see what the sketch keeps.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, bAge, bArea),
        h('div', { class: 'sim-row' }, bUnit,
          btn('New data', () => { a = rnd(1, 5); b = rnd(1, 4); m2 = false; on = { age: true, area: true }; newData++; draw(); }, 'go'),
          btn('Back to the lesson', () => { a = 3; b = 4; m2 = false; on = { age: true, area: true }; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const areaCol = () => [-a, 0, a].map(x => x * (m2 ? 10 : 1));
  const ageCol = () => [b, -2 * b, b];
  const sq = v => v.reduce((x, y) => x + y * y, 0);
  const chal = challenges(ch, [
    { text: 'Turn a sheet off, then turn both on again to rebuild the centred table.',
      check: x => x.lesson && on.age && on.area && !m2 && toggles > 0, why: 'Add the matching spots: age sheet + area sheet gives back every number of the table.' },
    { text: 'Predict which column disappears, then turn off the area sheet.',
      check: x => on.age && !on.area, why: 'The whole area column becomes zeros. The sketch loses a pattern of squared length 18 (in the lesson).' },
    { text: 'Count area in single square metres. Which pattern is stronger now?',
      check: () => m2, why: 'Area jumps ahead: changing units changed the strengths. Stronger here does not mean more important.' },
    { text: 'Tap New data and keep only the strongest sheet.',
      check: x => x.newData > 0 && x.onlyStrong, why: 'Keeping the strongest pattern gives the best one-sheet sketch on these scales.' },
  ]);

  function table(k, x0, y0, rows, title, col, cw) {
    k.push(s('text', { x: x0 + cw, y: y0 - 32, fill: col, 'font-size': 14 * F, 'font-weight': 700, 'text-anchor': 'middle' }, title),
      s('text', { x: x0 + cw / 2, y: y0 - 10, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle' }, 'area'),
      s('text', { x: x0 + cw * 1.5, y: y0 - 10, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle' }, 'age'),
      s('rect', { x: x0, y: y0, width: 2 * cw, height: 3 * 40, rx: 8, fill: 'none', stroke: col, 'stroke-opacity': .7 }));
    rows.forEach((r, i) => r.forEach((v, j) => k.push(s('text', { x: x0 + cw * (j + 0.5), y: y0 + 26 + i * 40, fill: v === 0 ? C.muted : C.ink, 'font-size': 16 * F, 'text-anchor': 'middle', 'font-family': 'Consolas' }, v))));
  }

  function draw() {
    const k = [], A = areaCol(), G = ageCol(), sa = Math.sqrt(sq(A)), sg = Math.sqrt(sq(G));
    const ageS = G.map(v => [0, on.age ? v : 0]), areaS = A.map(v => [on.area ? v : 0, 0]);
    const sum = [0, 1, 2].map(i => [areaS[i][0], ageS[i][1]]);
    const cw = NARROW ? 46 : 64, gap = NARROW ? 26 : 40, y0 = 64, x0 = NARROW ? 30 : 60;
    IDS.forEach((id, i) => k.push(s('text', { x: x0 - 10, y: y0 + 26 + i * 40, fill: COL[i], 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'end' }, id)));
    const t1 = x0, t2 = t1 + 2 * cw + gap, t3 = t2 + 2 * cw + gap;
    table(k, t1, y0, ageS, on.age ? 'age sheet' : 'age: off', on.age ? C.pink : C.muted, cw);
    table(k, t2, y0, areaS, on.area ? 'area sheet' : 'area: off', on.area ? C.cyan : C.muted, cw);
    table(k, t3, y0, sum, 'sketch', C.green, cw);
    k.push(s('text', { x: t2 - gap / 2, y: y0 + 66, fill: C.ink, 'font-size': 18 * F, 'text-anchor': 'middle' }, '+'),
      s('text', { x: t3 - gap / 2, y: y0 + 66, fill: C.ink, 'font-size': 18 * F, 'text-anchor': 'middle' }, '='));
    // strength bars
    const by = 250, X = NARROW ? 110 : 150, W = VW - X - 90, mx = Math.max(sa, sg);
    k.push(s('text', { x: 14, y: by - 18, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700 }, 'Strength (singular value)'));
    [['age', sg, C.pink, on.age], ['area', sa, C.cyan, on.area]].sort((p, q) => q[1] - p[1]).forEach(([nm, v, col, o], i) => {
      const y = by + 14 + i * 44;
      k.push(s('text', { x: 14, y: y + 6, fill: col, 'font-size': 14 * F }, `${i + 1}. ${nm}`),
        s('rect', { x: X, y: y - 13, width: v / mx * W, height: 26, rx: 4, fill: col, 'fill-opacity': o ? .85 : .25 }),
        s('text', { x: X + v / mx * W + 8, y: y + 6, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700, 'font-family': 'Consolas' }, (Math.round(v * 100) / 100).toString()));
    });
    svg.replaceChildren(...k);
    const r2 = x => (Math.round(x * 100) / 100).toString();
    fbox(box, [`area · age = ${A.map((v, i) => `${v}×${G[i] < 0 ? `(${G[i]})` : G[i]}`).join(' + ')} = ${A.reduce((x, v, i) => x + v * G[i], 0)}`,
      [`age:  √(${G.map(v => v * v).join(' + ')}) = √${sq(G)} = ${r2(sg)}`, C.pink], [`area: √(${A.map(v => v * v).join(' + ')}) = √${sq(A)} = ${r2(sa)}`, C.cyan],
      [`age list ÷ ${r2(sg)} = (${G.map(v => r2(v / sg)).join(', ')})`, C.muted]]);
    bAge.textContent = `Age sheet: ${on.age ? 'on' : 'off'}`; bArea.textContent = `Area sheet: ${on.area ? 'on' : 'off'}`;
    bUnit.textContent = m2 ? 'Back to 10 m² chunks' : 'Count area in single m²';
    const left = (!on.age ? sq(G) : 0) + (!on.area ? sq(A) : 0);
    note.textContent = left ? `Left out of the sketch: squared length ${left}.` : 'Both sheets on: the sketch is the whole centred table.';
    const strongAge = sg >= sa;
    chal.update({ lesson: a === 3 && b === 4, newData, onlyStrong: strongAge ? (on.age && !on.area) : (on.area && !on.age) });
  }
  draw();
}
