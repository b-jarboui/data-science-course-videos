// 9.1.6 Try it: linear dependence.
// Old area (10 m² chunks), age, and a new area column (5 m² chunks). The new column is redundant when it can be
// rebuilt as fixed numbers × the old columns, added: here 2 × old area + 0 × age. A multiplier test shows area and age differ.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 330;
  const IDS = ['A', 'B', 'C'], COL = [C.cyan, C.amber, C.violet];
  const LESSON = [[3, 14, 6], [6, 2, 12], [9, 14, 18]];
  let T = LESSON.map(r => r.slice()), sel = 0, k = 1, tried = new Set(), newData = 0;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const kl = h('span', { class: 'sim-note', style: { margin: 0 } });
  const ks = h('input', { type: 'range', min: 0, max: 6, step: 0.25, value: 1, style: { flex: '1 1 10rem' }, oninput: e => { k = +e.target.value; tried.add(k); draw(); } });
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: can this column be rebuilt?'),
    h('p', { class: 'sub' }, 'Tap a row to select an apartment. The last column rebuilds the new area from 2 × old area + 0 × age.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Old area −1', () => bump(0, -1)), btn('Old area +1', () => bump(0, 1)),
          btn('New area −1', () => bump(2, -1)), btn('New area +1', () => bump(2, 1))),
        h('div', { class: 'sim-row' }, selLabel),
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Multiplier × old area:'), ks, kl),
        h('div', { class: 'sim-row' }, btn('New data', () => { T = T.map(() => { const a = rnd(1, 11); return [a, rnd(0, 16), 2 * a]; }); newData++; draw(); }, 'go'),
          btn('Back to the lesson', () => { T = LESSON.map(r => r.slice()); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const det = () => { const [a, b, c] = T; return a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); };
  const allTwice = () => T.every(r => r[2] === 2 * r[0]);
  const changedOld = () => T.some((r, i) => r[0] !== LESSON[i][0]);
  const chal = challenges(ch, [
    { text: 'Change an old area count, then fix the new count so the rule still holds.',
      check: x => x.changedOld && x.allTwice, why: 'Each old 10 m² chunk splits into two 5 m² chunks, so the new count is always twice the old one.' },
    { text: 'Move the multiplier: can one number turn both A’s and C’s area counts into their ages?',
      check: x => x.tried >= 4, why: 'No: A and C have the same age, 14, but different areas. One fixed multiplier cannot send both to 14.' },
    { text: 'Change one new-area entry so the column can no longer be rebuilt from the other two.',
      check: x => x.det !== 0, why: 'Now no fixed numbers rebuild it: it carries new information. For a real area measurement, that would be a mistake.' },
    { text: 'Tap New data. Is the 5 m² column still redundant?',
      check: x => x.newData > 0 && x.allTwice, why: 'Yes: the rule 2 × old area + 0 × age works in every row, whatever the listings.' },
  ]);

  function bump(j, d) { T[sel][j] = Math.max(0, Math.min(j === 2 ? 40 : 16, T[sel][j] + d)); draw(); }
  const cw = NARROW ? 88 : 120, x0 = NARROW ? 46 : 90, top = 74, rh = 46;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => { const p = toSvg(e), i = Math.floor((p.y - top) / rh); if (i >= 0 && i < 3) { sel = i; draw(); } });

  function draw() {
    const g = [], mono = { 'font-family': 'Consolas' };
    const heads = [['old area', '10 m²', C.cyan], ['age', 'years', C.ink], ['new area', '5 m²', C.amber], ['2×old+0×age', 'rebuilt', C.green]];
    heads.forEach(([a, b, col], j) => g.push(
      s('text', { x: x0 + cw * (j + 0.5), y: 28, fill: col, 'font-size': (j === 3 ? 12.5 : 14) * F, 'font-weight': 700, 'text-anchor': 'middle' }, a),
      s('text', { x: x0 + cw * (j + 0.5), y: 50, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle' }, b)));
    T.forEach((r, i) => {
      const y = top + i * rh, ok = r[2] === 2 * r[0];
      if (i === sel) g.push(s('rect', { x: 4, y: y + 2, width: x0 + 4 * cw - 4, height: rh - 4, rx: 8, fill: '#ffffff', 'fill-opacity': .07 }));
      g.push(s('text', { x: 14, y: y + 30, fill: COL[i], 'font-size': 16 * F, 'font-weight': 700 }, IDS[i]));
      [r[0], r[1], r[2], 2 * r[0]].forEach((v, j) => g.push(s('text', { x: x0 + cw * (j + 0.5), y: y + 30, fill: j === 2 ? (ok ? C.amber : C.pink) : j === 3 ? C.green : C.ink, 'font-size': 17 * F, 'font-weight': j >= 2 ? 700 : 400, 'text-anchor': 'middle', ...mono }, v)));
    });
    // multiplier test for A and C
    const ty = top + 3 * rh + 30;
    g.push(s('text', { x: 14, y: ty, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700 }, `Test: ${fmt(k)} × area = age?`));
    [0, 2].forEach((i, n) => {
      const r = T[i], got = k * r[0], hit = Math.abs(got - r[1]) < 1e-9, y = ty + 34 + n * 34;
      g.push(s('text', { x: 14, y, fill: COL[i], 'font-size': 15 * F, ...mono }, `${IDS[i]}: ${fmt(k)} × ${r[0]} = ${fmt(got)}`),
        s('text', { x: VW - 14, y, fill: hit ? C.green : C.pink, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'end', ...mono }, hit ? `= age ${r[1]} ✓` : `age is ${r[1]}`));
    });
    svg.replaceChildren(...g);
    const D = det();
    fbox(box, [allTwice() ? ['new area = 2 × old area + 0 × age', C.green] : ['2 × old area misses at least one row', C.pink],
      D === 0 ? ['columns are linearly dependent', C.amber] : ['new column cannot be rebuilt: independent', C.pink],
      `check rows: ${T.map((r, i) => `${IDS[i]} 2×${r[0]}=${2 * r[0]}`).join(', ')}`]);
    kl.textContent = fmt(k);
    selLabel.textContent = `Selected: ${IDS[sel]}`;
    note.textContent = 'Scoring both area columns would count the same feature twice.';
    chal.update({ changedOld: changedOld(), allTwice: allTwice(), tried: tried.size, det: D, newData });
  }
  draw();
}
