// 4.3.7 Try it: joint and marginal laws. Row sums give round one alone; margins cannot rebuild the table.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const V = [0, 2, 4];
  const PRE = { normal: [[1, 2, 1], [2, 4, 2], [1, 2, 1]], repeat: [[4, 0, 0], [0, 8, 0], [0, 0, 4]], mirror: [[0, 0, 4], [0, 8, 0], [4, 0, 0]] };
  let J = PRE.normal.map(r => r.slice()), name = 'normal', margins = false, src = null, moved = false;

  const svg = s('svg', { viewBox: '0 0 480 360' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const mBtn = btn('', () => { margins = !margins; draw(); }, 'go');
  const pBtns = [['normal', 'Normal game'], ['repeat', 'Repeat rule'], ['mirror', 'Mirror rule']].map(([p, l]) => btn(l, () => { J = PRE[p].map(r => r.slice()); name = p; src = null; draw(); }));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the joint table and its margins'),
    h('p', { class: 'sub' }, 'Rows: round one payout X. Columns: round two payout Y. Each cell holds the chance of that pair, in sixteenths. Tap one cell, then another, to move one sixteenth.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, h('div', { class: 'sim-row' }, mBtn), h('div', { class: 'sim-row' }, ...pBtns)),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const rows = () => J.map(r => r.reduce((a, b) => a + b, 0)), cols = () => [0, 1, 2].map(j => J.reduce((a, r) => a + r[j], 0));
  const same = (A, B) => A.every((r, i) => r.every((v, j) => v === B[i][j]));
  const chal = challenges(ch, [
    { text: 'In the normal game, show the margins. What is round one alone?',
      check: st => st.margins && st.name === 'normal', why: 'Rows add to 4, 8, 4 sixteenths: ¼, ½, ¼, the bars of round one again.' },
    { text: 'Switch to the repeat rule. Do the margins change?',
      check: st => st.margins && st.name === 'repeat', why: 'No: still ¼, ½, ¼ for both rounds, yet only the diagonal is filled. A very different game.' },
    { text: 'Move sixteenths to build your own table that is neither game, but keeps both margins at ¼, ½, ¼.',
      check: st => st.moved && st.std && !st.isPre, why: 'Many tables share the same margins. Margins alone cannot rebuild the joint table.' },
  ]);
  ch.addEventListener('click', () => draw());

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null, 'pointer-events': 'none' }, t);
  svg.addEventListener('click', e => {
    const g = e.target.closest('[data-c]'); if (!g) return; const [i, j] = g.getAttribute('data-c').split(',').map(Number);
    if (!src) { if (J[i][j] > 0) src = [i, j]; }
    else { if (src[0] !== i || src[1] !== j) { J[src[0]][src[1]]--; J[i][j]++; moved = true; name = 'custom'; } src = null; }
    draw();
  });
  const frac = n => n === 0 ? '0' : n === 16 ? '1' : { 4: '¼', 8: '½', 12: '¾' }[n] || `${n}/16`;

  function draw() {
    const k = [], X0 = 110, Y0 = 70, CW = 92, CH = 70, R = rows(), Cc = cols();
    k.push(T(X0 + CW * 1.5, 22, 'round two Y', C.violet, 16, 'middle', true), T(20, Y0 - 12, 'X ↓', C.cyan, 16, 'start', true));
    V.forEach((v, j) => k.push(T(X0 + CW * (j + 0.5), 52, v, C.violet, 16, 'middle', true)));
    V.forEach((v, i) => k.push(T(X0 - 22, Y0 + CH * (i + 0.5) + 6, v, C.cyan, 16, 'middle', true)));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const x = X0 + j * CW, y = Y0 + i * CH, n = J[i][j], isSrc = src && src[0] === i && src[1] === j;
      k.push(s('rect', { x: x + 3, y: y + 3, width: CW - 6, height: CH - 6, rx: 8, fill: C.cyan, 'fill-opacity': 0.06 + n / 16 * 1.3, stroke: isSrc ? C.amber : C.line, 'stroke-width': isSrc ? 4 : 1.5, 'data-c': `${i},${j}`, cursor: 'pointer' }),
        T(x + CW / 2, y + CH / 2 + 6, n, n / 16 > 0.35 ? '#06202a' : C.ink, 20, 'middle', true));
    }
    if (margins) {
      R.forEach((r, i) => k.push(T(X0 + 3 * CW + 34, Y0 + CH * (i + 0.5) + 6, frac(r), C.amber, 17, 'middle', true)));
      Cc.forEach((c, j) => k.push(T(X0 + CW * (j + 0.5), Y0 + 3 * CH + 28, frac(c), C.amber, 17, 'middle', true)));
      k.push(T(X0 + 3 * CW + 34, Y0 - 12, 'sum', C.amber, 14), T(X0 - 22, Y0 + 3 * CH + 28, 'sum', C.amber, 14));
    }
    k.push(T(240, 346, `all cells: ${J.flat().reduce((a, b) => a + b, 0)}/16 = 1   (cells in sixteenths)`, C.muted, 14));
    svg.replaceChildren(...k);
    const std = R.join() === '4,8,4' && Cc.join() === '4,8,4';
    fbox(box, [`table: ${name}`, `row 2: ${J[1].join(' + ')} = ${R[1]}/16 → P(X = 2) = ${frac(R[1])}`,
      margins ? [`X alone: ${R.map(frac).join(', ')}`, C.amber] : ['press “Show margins”', C.muted],
      margins ? [`Y alone: ${Cc.map(frac).join(', ')}`, C.amber] : '',
      name === 'normal' ? ['middle cell 4/16 = ½ × ½: independence', C.green] : src ? ['now tap the cell to move one sixteenth to', C.amber] : 'tap a cell to pick up one sixteenth'].filter(Boolean));
    note.textContent = 'Joint = both rounds together. Marginal = one round alone, written in the margin of the table.';
    mBtn.textContent = margins ? 'Hide margins' : 'Show margins';
    pBtns.forEach((b, i) => { b.className = 'sim-btn' + (['normal', 'repeat', 'mirror'][i] === name ? ' go' : ''); });
    chal.update({ margins, name, moved, std, isPre: Object.values(PRE).some(p => same(p, J)) });
  }
  draw();
}
