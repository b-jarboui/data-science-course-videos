// 9.1.4 Try it: matrix multiplication.
// Design matrix (one row per apartment: area, age) times the weight column = one score per apartment.
// A spotlight slides down the rows; each answer entry is the dot product of that row with the weight column.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 300;
  const IDS = ['A', 'B', 'C'], COL = [C.cyan, C.amber, C.violet];
  const LESSON = [[3, 14, 900], [6, 2, 1100], [9, 14, 1300]];
  let X = LESSON.map(r => r.slice()), w = [0, 0], row = 0, rent = false, guess = null, newData = 0, seen = new Set([0]);

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const wl = [h('span', { class: 'sim-note', style: { margin: 0 } }), h('span', { class: 'sim-note', style: { margin: 0 } })];
  const sl = [0, 1].map(i => h('input', { type: 'range', min: -3, max: 3, step: 1, value: w[i], style: { flex: '1 1 10rem' }, oninput: e => { w[i] = +e.target.value; draw(); } }));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: one rule for every row'),
    h('p', { class: 'sub' }, 'Each row is an apartment: area chunks, then age in years. The weight column holds points per step. Slide the spotlight down the rows.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Area weight'), sl[0], wl[0]),
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Age weight'), sl[1], wl[1]),
        h('div', { class: 'sim-row' }, btn('Spotlight: next row', () => { row = (row + 1) % 3; seen.add(row); draw(); }, 'go'),
          btn(rentLabel(), function () { rent = !rent; this.textContent = rentLabel(); draw(); })),
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Same change when the age weight moves?'),
          btn('A and B', () => { guess = 'AB'; draw(); }, 'ghost'), btn('A and C', () => { guess = 'AC'; draw(); }, 'ghost'), btn('B and C', () => { guess = 'BC'; draw(); }, 'ghost')),
        h('div', { class: 'sim-row' }, btn('New data', () => { X = X.map(() => [rnd(1, 11), rnd(0, 16), 700 + 50 * rnd(0, 16)]); newData++; draw(); }),
          btn('Back to the lesson', () => { X = LESSON.map(r => r.slice()); w = [2, -1]; sl[0].value = 2; sl[1].value = -1; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));
  function rentLabel() { return rent ? 'Remove the rent column' : 'Leave rent in the table'; }

  const scores = () => X.map(r => r[0] * w[0] + r[1] * w[1]);
  const isLesson = () => X.every((r, i) => r[0] === LESSON[i][0] && r[1] === LESSON[i][1]);
  const chal = challenges(ch, [
    { text: 'With weights 2 and −1, check the first score.',
      check: x => w[0] === 2 && w[1] === -1 && x.lesson && x.row === 0 && !rent, why: 'Row A: 3 × 2 + 14 × (−1) = 6 − 14 = −8.' },
    { text: 'Predict: which two scores move by the same amount when you change the age weight?',
      check: x => x.lesson && x.guess === 'AC', why: 'A and C: both rows have age 14, so each step of the age weight moves both scores by 14.' },
    { text: 'Press “Leave rent in the table”. What goes wrong?',
      check: () => rent, why: 'Each row now has 3 entries but the column has only 2 weights, so rows and column no longer match.' },
    { text: 'Tap New data and slide the spotlight through all three rows.',
      check: x => x.newData > 0 && x.seenAll, why: 'One weight column scores the whole table: three rows in, three answers out.' },
  ]);

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' }, sc = scores(), FS = 17 * F;
    const cw = NARROW ? 50 : 66, rh = 52, top = 70;
    const ncol = rent ? 3 : 2, xM = NARROW ? 36 : 60, wM = ncol * cw + (rent ? 16 : 0);
    const xW = xM + wM + (NARROW ? 40 : 60), xR = xW + cw + (NARROW ? 40 : 60);
    const bracket = (x, wd, n, col = C.ink) => k.push(s('path', { d: `M${x + 8} ${top - 8} h-8 v${n * rh + 16} h8 M${x + wd - 8} ${top - 8} h8 v${n * rh + 16} h-8`, fill: 'none', stroke: col, 'stroke-width': 2 }));
    // spotlight band
    k.push(s('rect', { x: xM - 4, y: top + row * rh, width: wM + 8, height: rh, rx: 8, fill: COL[row], 'fill-opacity': .16 }),
      s('rect', { x: xW - 4, y: top, width: cw + 8, height: 2 * rh, rx: 8, fill: C.amber, 'fill-opacity': rent ? 0 : .1 }));
    k.push(s('text', { x: xM + cw / 2, y: top - 20, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle' }, 'area'),
      s('text', { x: xM + cw * 1.5, y: top - 20, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle' }, 'age'));
    if (rent) k.push(s('text', { x: xM + cw * 2.5 + 8, y: top - 20, fill: C.pink, 'font-size': 13 * F, 'text-anchor': 'middle' }, 'rent'));
    X.forEach((r, i) => {
      k.push(s('text', { x: xM - 10, y: top + i * rh + 33, fill: COL[i], 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'end' }, IDS[i]));
      for (let j = 0; j < ncol; j++) k.push(s('text', { x: xM + cw * (j + 0.5) + (j === 2 ? 8 : 0), y: top + i * rh + 33, fill: j === 2 ? C.pink : C.ink, 'font-size': (j === 2 ? 14 : 17) * F, 'text-anchor': 'middle', ...mono }, r[j]));
    });
    bracket(xM - 2, wM + 4, 3);
    k.push(s('text', { x: (xM + wM + xW) / 2, y: top + 1.5 * rh + 6, fill: C.ink, 'font-size': FS, 'text-anchor': 'middle' }, '×'));
    w.forEach((v, i) => k.push(s('text', { x: xW + cw / 2, y: top + i * rh + 33, fill: C.amber, 'font-size': FS, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, fmt(v))));
    if (rent) k.push(s('text', { x: xW + cw / 2, y: top + 2 * rh + 33, fill: C.pink, 'font-size': FS, 'font-weight': 700, 'text-anchor': 'middle' }, '?'));
    bracket(xW - 2, cw + 4, rent ? 3 : 2, C.amber);
    k.push(s('text', { x: (xW + cw + xR) / 2, y: top + 1.5 * rh + 6, fill: C.ink, 'font-size': FS, 'text-anchor': 'middle' }, '='));
    sc.forEach((v, i) => k.push(s('text', { x: xR + cw / 2, y: top + i * rh + 33, fill: rent ? C.muted : (i === row ? COL[i] : C.ink), 'font-size': FS, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, rent ? '?' : fmt(v))));
    bracket(xR - 2, cw + 4, 3, C.green);
    k.push(s('text', { x: xM + wM / 2, y: top + 3 * rh + 40, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle' }, `3 × ${ncol}`),
      s('text', { x: xW + cw / 2, y: top + 3 * rh + 40, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle' }, `2 × 1`),
      s('text', { x: xR + cw / 2, y: top + 3 * rh + 40, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle' }, rent ? '' : `3 × 1`));
    svg.replaceChildren(...k);
    const r = X[row];
    if (rent) fbox(box, [[`row ${IDS[row]} has 3 entries: ${r[0]}, ${r[1]}, ${r[2]}`, C.pink], 'the weight column has only 2', ['3 entries cannot match 2 weights', C.pink]]);
    else fbox(box, [`row ${IDS[row]} · weight column`, `${r[0]} × ${fmt(w[0])} = ${fmt(r[0] * w[0])}`, `${r[1]} × ${fmt(w[1])} = ${fmt(r[1] * w[1])}`,
      [`${fmt(r[0] * w[0])} + ${fmt(r[1] * w[1])} = ${fmt(sc[row])}`, COL[row]]]);
    wl[0].textContent = fmt(w[0]); wl[1].textContent = fmt(w[1]);
    note.textContent = guess ? (guess === 'AC' ? 'Your guess: A and C. Move the age weight and watch: both have age 14.' : `Your guess: ${guess[0]} and ${guess[1]}. Move the age weight and watch which two scores change by the same amount.`)
      : 'Answer entry in row i = dot product of row i with the weight column.';
    const sa = seenAfter();
    chal.update({ lesson: isLesson(), row, guess, newData, seenAll: newData > 0 && sa });
  }
  let seenNew = new Set(), lastNew = 0;
  function seenAfter() { if (lastNew !== newData) { lastNew = newData; seenNew = new Set([row]); } seenNew.add(row); return seenNew.size === 3; }
  draw();
}
