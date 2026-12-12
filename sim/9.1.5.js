// 9.1.5 Try it: transpose.
// Lift each column of the apartment table and lay it down as a row, keeping A first. Then multiply the transpose
// by a column of ones to get the feature totals (area total on top, age total underneath).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 420;
  const IDS = ['A', 'B', 'C'], COL = [C.cyan, C.amber, C.violet];
  const LESSON = [[3, 14], [6, 2], [9, 14]];
  let X = LESSON.map(r => r.slice()), placed = [false, false], ones = false, rev = false, revSeen = false, newData = 0;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: turn columns into rows'),
    h('p', { class: 'sub' }, 'Top: the apartment table. Bottom: the transpose, built one strip at a time. Then put a column of ones beside it.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Move the area strip', () => { placed[0] = true; draw(); }, 'go'), btn('Move the age strip', () => { placed[1] = true; draw(); }),
          btn('Put the ones column in place', () => { ones = true; draw(); })),
        h('div', { class: 'sim-row' }, btn('Lay area strip in reverse', () => { rev = !rev; draw(); }),
          btn('New data', () => { X = X.map(() => [rnd(1, 11), rnd(0, 16)]); placed = [false, false]; ones = false; rev = false; newData++; draw(); }),
          btn('Start again', () => { X = LESSON.map(r => r.slice()); placed = [false, false]; ones = false; rev = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const strip = j => { const v = X.map(r => r[j]); return j === 0 && rev ? v.slice().reverse() : v; };
  const ready = () => placed[0] && placed[1];
  const chal = challenges(ch, [
    { text: 'Move the area strip into its new row.',
      check: () => placed[0], why: 'The area column 3, 6, 9 now reads across, with A first.' },
    { text: 'Move the age strip too, put the ones column in place, and check both totals.',
      check: x => x.ready && ones && x.lesson && !rev, why: '3 + 6 + 9 = 18 area chunks on top; 14 + 2 + 14 = 30 years underneath.' },
    { text: 'Lay the area strip in reverse. Do the totals change? Does A’s column still describe A?',
      check: () => revSeen, why: 'The totals stay the same, but A’s column now holds C’s area: the apartment labels no longer match.' },
    { text: 'Tap New data and build the totals again.',
      check: x => x.newData > 0 && x.ready && ones, why: 'The transpose times a column of ones always gives one total per feature.' },
  ]);

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' }, cw = NARROW ? 54 : 64, rh = 40;
    // original table
    const ox = NARROW ? 70 : 120, oy = 44;
    k.push(s('text', { x: ox + cw / 2, y: oy - 12, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle' }, 'area'),
      s('text', { x: ox + cw * 1.5, y: oy - 12, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle' }, 'age'));
    [0, 1].forEach(j => k.push(s('rect', { x: ox + j * cw + 4, y: oy, width: cw - 8, height: 3 * rh, rx: 6, fill: j ? C.pink : C.cyan, 'fill-opacity': placed[j] ? .06 : .18,
      stroke: j ? C.pink : C.cyan, 'stroke-dasharray': placed[j] ? '4 4' : null })));
    X.forEach((r, i) => {
      k.push(s('text', { x: ox - 12, y: oy + i * rh + 27, fill: COL[i], 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'end' }, IDS[i]));
      r.forEach((v, j) => k.push(s('text', { x: ox + cw * (j + 0.5), y: oy + i * rh + 27, fill: placed[j] ? C.muted : C.ink, 'font-size': 17 * F, 'text-anchor': 'middle', ...mono }, v)));
    });
    k.push(s('text', { x: ox + 2 * cw + 18, y: oy + 1.5 * rh + 6, fill: C.muted, 'font-size': 14 * F }, '3 rows × 2 columns'));
    // transpose × ones = totals
    const ty = 236, tx = NARROW ? 70 : 120, bw = 3 * cw;
    k.push(s('text', { x: 14, y: ty - 30, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700 }, 'Transpose: 2 rows × 3 columns'));
    IDS.forEach((id, i) => k.push(s('text', { x: tx + cw * (i + 0.5), y: ty - 6, fill: COL[rev && placed[0] ? i : i], 'font-size': 14 * F, 'font-weight': 700, 'text-anchor': 'middle' }, id)));
    ['area', 'age'].forEach((nm, j) => {
      const y = ty + j * rh;
      k.push(s('text', { x: tx - 10, y: y + 27, fill: j ? C.pink : C.cyan, 'font-size': 14 * F, 'text-anchor': 'end' }, nm));
      if (placed[j]) {
        k.push(s('rect', { x: tx + 4, y: y + 4, width: bw - 8, height: rh - 8, rx: 6, fill: j ? C.pink : C.cyan, 'fill-opacity': .15 }));
        strip(j).forEach((v, i) => k.push(s('text', { x: tx + cw * (i + 0.5), y: y + 27, fill: j === 0 && rev ? C.pink : C.ink, 'font-size': 17 * F, 'text-anchor': 'middle', ...mono }, v)));
      } else k.push(s('rect', { x: tx + 4, y: y + 4, width: bw - 8, height: rh - 8, rx: 6, fill: 'none', stroke: C.line, 'stroke-dasharray': '4 4' }));
    });
    const brk = (x, wd, n, y, col) => k.push(s('path', { d: `M${x + 7} ${y - 4} h-7 v${n * rh + 8} h7 M${x + wd - 7} ${y - 4} h7 v${n * rh + 8} h-7`, fill: 'none', stroke: col, 'stroke-width': 2 }));
    brk(tx - 2, bw + 4, 2, ty, C.ink);
    const ox2 = tx + bw + (NARROW ? 28 : 46), rx = ox2 + 44 + (NARROW ? 28 : 46);
    k.push(s('text', { x: tx + bw + (NARROW ? 14 : 23), y: ty + rh + 6, fill: C.ink, 'font-size': 17 * F, 'text-anchor': 'middle' }, '×'));
    if (ones) {
      [0, 1, 2].forEach(i => k.push(s('text', { x: ox2 + 22, y: ty - 10 + i * rh * 0.75 + 12, fill: C.green, 'font-size': 16 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, 1)));
      brk(ox2, 44, 2, ty, C.green);
      if (ready()) {
        k.push(s('text', { x: ox2 + 44 + (NARROW ? 14 : 23), y: ty + rh + 6, fill: C.ink, 'font-size': 17 * F, 'text-anchor': 'middle' }, '='));
        [0, 1].forEach(j => k.push(s('text', { x: rx + 26, y: ty + j * rh + 27, fill: C.amber, 'font-size': 17 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, strip(j).reduce((a, b) => a + b, 0))));
        brk(rx, 52, 2, ty, C.amber);
      }
    } else k.push(s('text', { x: ox2 + 22, y: ty + rh + 6, fill: C.muted, 'font-size': 16 * F, 'text-anchor': 'middle' }, '?'));
    svg.replaceChildren(...k);
    const a = strip(0), g = strip(1);
    const lines = [];
    if (placed[0]) lines.push(`area row: ${a.join(', ')}`);
    if (placed[1]) lines.push(`age row:  ${g.join(', ')}`);
    if (ones && ready()) lines.push([`${a.map(v => v + '×1').join(' + ')} = ${a.reduce((x, y) => x + y, 0)}`, C.cyan], [`${g.map(v => v + '×1').join(' + ')} = ${g.reduce((x, y) => x + y, 0)}`, C.pink]);
    if (!lines.length) lines.push('Move a strip to start the transpose.');
    fbox(box, lines);
    note.textContent = rev && placed[0] ? 'Reversed: the column under A now holds C’s area beside A’s age. Keep A’s label with the first entry.'
      : 'Each 1 counts its apartment once, at its original size: each row of the transpose times the ones gives one total.';
    const lesson = X.every((r, i) => r[0] === LESSON[i][0] && r[1] === LESSON[i][1]);
    if (rev && placed[0]) revSeen = true;   // only counts once the reversed strip is actually on screen
    chal.update({ ready: ready(), lesson, newData });
  }
  draw();
}
