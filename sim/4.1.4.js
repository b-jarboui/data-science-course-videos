// 4.1.4 Try it: unions and intersections. P(A or B) = P(A) + P(B) − P(A and B).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const BLUE = '#60a5fa', ORANGE = '#fb923c';
  const EV = [['blue', i => i < 5], ['even', i => (i + 1) % 2 === 0], ['orange', i => i >= 5], ['tile 1', i => i === 0], ['tile 2', i => i === 1], ['above 5', i => i + 1 > 5]];
  let a = 0, b = 1, show = 'and';

  const svg = s('svg', { viewBox: '0 0 480 320' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const aBtn = btn('', () => { a = (a + 1) % EV.length; if (a === b) a = (a + 1) % EV.length; draw(); });
  const bBtn = btn('', () => { b = (b + 1) % EV.length; if (a === b) b = (b + 1) % EV.length; draw(); });
  const sBtn = btn('', () => { show = show === 'or' ? 'and' : 'or'; draw(); }, 'go');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: two rings, one overlap'),
    h('p', { class: 'sub' }, 'Ring A and ring B each hold an event. Tiles in the middle are in both. Change the events and light up “or” (the union) or “and” (the overlap).'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, aBtn, bBtn, sBtn),
        h('div', { class: 'sim-row' }, btn('Start again', () => { a = 0; b = 1; show = 'and'; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With A = blue and B = even, light up “or”. What is your chance to win?',
      check: st => st.a === 'blue' && st.b === 'even' && st.show === 'or', why: '5/8 + 4/8 = 9/8 is too much! Take the overlap (tiles 2 and 4) away once: 7/8.' },
    { text: 'Choose two events that can never happen together.',
      check: st => st.both === 0, why: 'The overlap is empty, so you just add the two chances.' },
    { text: 'Choose A = tile 2 and B = even. Does simple adding still work?',
      check: st => (st.a === 'tile 2' && st.b === 'even') || (st.a === 'even' && st.b === 'tile 2'), why: '1/8 + 4/8 = 5/8 looks fine, but tile 2 is already even: the true answer is 4/8.' },
  ]);
  ch.addEventListener('click', () => draw());

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const pc = x => fmt(Math.round(x * 1000) / 10) + '%';
  const tile = (x, y, i, lit) => [s('rect', { x: x - 17, y: y - 20, width: 34, height: 40, rx: 6, fill: i < 5 ? BLUE : ORANGE, 'fill-opacity': lit ? 1 : 0.3, stroke: lit ? '#ffffff' : 'none', 'stroke-width': 2 }),
    T(x, y + 6, i + 1, '#0b1020', 17, 'middle', true)];
  const grid = (list, cx, cy, cols) => list.map((i, j) => { const r = Math.floor(j / cols), c = j % cols, nRow = Math.ceil(list.length / cols), nc = Math.min(cols, list.length - r * cols);
    return [i, cx + (c - (nc - 1) / 2) * 40, cy + (r - (nRow - 1) / 2) * 46]; });

  function draw() {
    const A = i => EV[a][1](i), B = i => EV[b][1](i), all = [...Array(8).keys()];
    const onlyA = all.filter(i => A(i) && !B(i)), both = all.filter(i => A(i) && B(i)), onlyB = all.filter(i => B(i) && !A(i)), none = all.filter(i => !A(i) && !B(i));
    const lit = i => show === 'or' ? A(i) || B(i) : A(i) && B(i);
    const k = [];
    k.push(s('circle', { cx: 165, cy: 130, r: 108, fill: show === 'or' ? C.cyan : 'none', 'fill-opacity': 0.08, stroke: C.cyan, 'stroke-width': 3 }),
      s('circle', { cx: 315, cy: 130, r: 108, fill: show === 'or' ? C.violet : 'none', 'fill-opacity': 0.08, stroke: C.violet, 'stroke-width': 3 }));
    if (show === 'and') k.push(s('path', { d: 'M240 52 A108 108 0 0 1 240 208 A108 108 0 0 1 240 52 Z', fill: C.amber, 'fill-opacity': 0.25 }));
    k.push(T(60, 22, 'A: ' + EV[a][0], C.cyan, 16, 'start', true), T(420, 22, 'B: ' + EV[b][0], C.violet, 16, 'end', true));
    [[onlyA, 115, 2], [both, 240, 2], [onlyB, 365, 2]].forEach(([l, cx, cols]) => grid(l, cx, 130, cols).forEach(([i, x, y]) => k.push(...tile(x, y, i, lit(i)))));
    k.push(T(20, 276, 'in neither:', C.muted, 15, 'start'));
    none.forEach((i, j) => k.push(...tile(140 + j * 40, 280, i, false)));
    svg.replaceChildren(...k);
    const nA = onlyA.length + both.length, nB = onlyB.length + both.length, nOr = nA + nB - both.length;
    fbox(box, [[`P(A) = ${nA}/8   P(B) = ${nB}/8`, C.ink], [`P(A and B) = ${both.length}/8 = ${pc(both.length / 8)}`, C.amber],
      `P(A) + P(B) = ${nA + nB}/8${nA + nB > 8 ? '  (more than 1!)' : ''}`,
      [`P(A or B) = ${nA}/8 + ${nB}/8 − ${both.length}/8 = ${nOr}/8 = ${pc(nOr / 8)}`, C.cyan]]);
    note.textContent = both.length ? `Tiles ${both.map(i => i + 1).join(' and ')} sit in both rings, so adding counts them twice. Take the overlap away once.`
      : 'No tile is in both rings: the events never happen together, so you can just add.';
    aBtn.textContent = 'A: ' + EV[a][0] + ' ⟳'; bBtn.textContent = 'B: ' + EV[b][0] + ' ⟳';
    sBtn.textContent = show === 'or' ? 'Light up “and”' : 'Light up “or”';
    chal.update({ a: EV[a][0], b: EV[b][0], show, both: both.length });
  }
  draw();
}
