// 4.1.6 Try it: counting combinations. Each pair appears twice among the arrangements, so pairs = arrangements ÷ 2.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const BLUE = '#60a5fa', ORANGE = '#fb923c';
  let n = 3, fold = false, sel = null, orange = false;

  const svg = s('svg', { viewBox: '0 0 480 440' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const fBtn = btn('', () => { fold = !fold; draw(); }, 'go'), oBtn = btn('', () => { orange = !orange; draw(); });
  const nLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: fold arrangements into pairs'),
    h('p', { class: 'sub' }, 'Row = first tile, column = second tile. Each cell is one arrangement. Tap a cell to see its twin (the same two tiles in the other order), then fold the grid into pairs.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Fewer tiles', () => setN(n - 1)), btn('More tiles', () => setN(n + 1)), nLab),
        h('div', { class: 'sim-row' }, fBtn, oBtn, btn('Start again', () => { n = 3; fold = false; orange = false; sel = null; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const arr = () => n * (n - 1), pairs = () => arr() / 2;
  const nOr = () => Math.max(0, n - 5);           // tiles 6, 7, 8 are orange
  const chal = challenges(ch, [
    { text: 'With 3 tiles, fold the grid. How many pairs are left?',
      check: st => st.n === 3 && st.fold, why: '6 arrangements fold into 3 pairs: each pair appeared twice, once in each order.' },
    { text: 'Use all 8 tiles and fold. How many different pairs could be in your hand?',
      check: st => st.n === 8 && st.fold, why: '8 × 7 = 56 arrangements, ÷ 2 = 28 pairs.' },
    { text: 'With 8 tiles folded, light the pairs where both tiles are orange.',
      check: st => st.n === 8 && st.fold && st.orange, why: '3 pairs out of 28. Same share as 6 out of 56 in order. Never mix them: 3 out of 56 is wrong.' },
  ]);
  ch.addEventListener('click', () => draw());
  function setN(m) { n = Math.max(2, Math.min(8, m)); sel = null; draw(); }

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null, 'pointer-events': 'none' }, t);
  svg.addEventListener('click', e => { const g = e.target.closest('[data-c]'); if (g) { sel = g.getAttribute('data-c').split(',').map(Number); draw(); } });

  function draw() {
    const cell = Math.min(50, 384 / n), X0 = 76, Y0 = 44, k = [], fs = n > 6 ? 14 : 16;
    k.push(T(X0 + cell * n / 2, 20, 'second tile →', C.muted, 15), T(14, Y0 - 10, 'first ↓', C.muted, 15, 'start'));
    for (let i = 0; i < n; i++) {
      k.push(T(X0 + cell * (i + 0.5), Y0 - 8, i + 1, i < 5 ? BLUE : ORANGE, 16, 'middle', true), T(X0 - 14, Y0 + cell * (i + 0.5) + 6, i + 1, i < 5 ? BLUE : ORANGE, 16, 'middle', true));
      for (let j = 0; j < n; j++) {
        const x = X0 + j * cell, y = Y0 + i * cell;
        if (i === j) { k.push(s('rect', { x: x + 2, y: y + 2, width: cell - 4, height: cell - 4, rx: 5, fill: '#1a2140' })); continue; }
        const hidden = fold && j < i, isSel = sel && ((sel[0] === i && sel[1] === j) || (sel[0] === j && sel[1] === i));
        const orangePair = orange && i >= 5 && j >= 5;
        k.push(s('rect', { x: x + 2, y: y + 2, width: cell - 4, height: cell - 4, rx: 5, fill: orangePair ? ORANGE : isSel ? C.amber : C.bg,
          'fill-opacity': hidden ? 0.15 : 1, stroke: isSel ? C.amber : C.line, 'stroke-width': isSel ? 3 : 1, 'data-c': `${i},${j}`, cursor: 'pointer' }));
        if (!hidden) k.push(T(x + cell / 2, y + cell / 2 + 5, `${i + 1}-${j + 1}`, orangePair || isSel ? '#0b1020' : C.ink, fs, 'middle', isSel));
      }
    }
    const yB = Y0 + n * cell + 34;
    k.push(T(14, yB, fold ? `${pairs()} pairs (the faded half are the same pairs again)` : `${arr()} arrangements (no tile pairs with itself)`, C.amber, 15, 'start'));
    svg.setAttribute('viewBox', `0 0 480 ${yB + 16}`);
    svg.replaceChildren(...k);
    const o = nOr(), op = o * (o - 1) / 2;
    fbox(box, [`arrangements = ${n} × ${n - 1} = ${arr()}`, [`pairs = ${arr()} ÷ 2 = ${pairs()}`, C.amber],
      orange ? [`both orange: ${op} pairs of ${pairs()}  (= ${op * 2} of ${arr()} in order)`, ORANGE] : 'order does not matter in a pair',
      sel ? [`${sel[0] + 1}-${sel[1] + 1} and ${sel[1] + 1}-${sel[0] + 1}: the same pair`, C.amber] : 'tap a cell to find its twin']);
    note.textContent = 'Two tiles can be lined up in exactly two orders, so every pair is counted twice among the arrangements.';
    fBtn.textContent = fold ? 'Unfold' : 'Fold into pairs';
    oBtn.textContent = orange ? 'Hide orange pairs' : 'Light both-orange pairs';
    nLab.textContent = `${n} tiles`;
    chal.update({ n, fold, orange });
  }
  draw();
}
