// 4.1.1 Try it: the sample space. List every outcome; equally likely outcomes share the chance: 1 ÷ number of outcomes.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const BLUE = '#60a5fa', ORANGE = '#fb923c';
  let n = 8, nBlue = 5, tally = Array(12).fill(0), draws = 0, last = -1, twoView = false;

  const svg = s('svg', { viewBox: '0 0 480 330' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const vBtn = btn('', () => { twoView = !twoView; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: list every outcome'),
    h('p', { class: 'sub' }, 'A bag of numbered tiles. Each tile is one outcome; the frame is the sample space. Draw tiles many times and watch each tile’s share settle near 1 ÷ number of tiles.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Draw 1 tile', () => drawN(1), 'go'), btn('Draw 100', () => drawN(100)), btn('Draw 1000', () => drawN(1000))),
        h('div', { class: 'sim-row' }, btn('Add a tile', () => setN(n + 1)), btn('Remove a tile', () => setN(n - 1)), vBtn),
        h('div', { class: 'sim-row' }, btn('Clear the draws', () => clear()), btn('Start again', () => { n = 8; nBlue = 5; twoView = false; clear(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Draw at least 1000 tiles from the bag of 8. Is any tile clearly favoured?',
      check: st => st.draws >= 1000 && st.n === 8, why: 'No: every tile lands near 12.5%, one eighth, because each is equally likely.' },
    { text: 'Change the bag so each tile has a chance of exactly 1 in 10.',
      check: st => st.n === 10, why: 'Ten equally likely outcomes share one whole chance: 1 ÷ 10 each.' },
    { text: 'Switch to the “blue or orange” list and draw at least 500 tiles. Is blue really 1 in 2?',
      check: st => st.twoView && st.draws >= 500, why: 'No: blue lands near 5 in 8 (62.5%). Two entries that are not equally likely must not share the chance equally.' },
  ]);
  ch.addEventListener('click', () => draw());

  function clear() { tally = Array(12).fill(0); draws = 0; last = -1; draw(); }
  function setN(m) { n = Math.max(2, Math.min(12, m)); nBlue = Math.max(1, Math.round(n * 5 / 8)); clear(); }
  function drawN(k) { for (let i = 0; i < k; i++) { last = Math.floor(Math.random() * n); tally[last]++; } draws += k; draw(); }

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const pc = x => fmt(Math.round(x * 1000) / 10) + '%';

  function draw() {
    const k = [], W = 440, sl = W / n, tw = Math.min(48, sl - 6), X0 = 20;
    k.push(s('rect', { x: X0 - 8, y: 30, width: W + 16, height: 72, rx: 12, fill: 'none', stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '7 5' }),
      T(X0 - 6, 22, `sample space: {1, 2, …, ${n}}`, C.amber, 15, 'start'));
    for (let i = 0; i < n; i++) {
      const cx = X0 + sl * (i + 0.5), col = i < nBlue ? BLUE : ORANGE;
      k.push(s('rect', { x: cx - tw / 2, y: 42, width: tw, height: 48, rx: 7, fill: col, stroke: i === last ? '#ffffff' : 'none', 'stroke-width': 4 }),
        T(cx, 74, i + 1, '#0b1020', 18, 'middle', true));
    }
    // bars of observed shares
    const B0 = 280, BH = 140, top = Math.max(0.3, ...tally.slice(0, n).map(c => draws ? c / draws : 0));
    if (!twoView) {
      for (let i = 0; i < n; i++) { const cx = X0 + sl * (i + 0.5), sh = draws ? tally[i] / draws : 0;
        k.push(s('rect', { x: cx - tw / 2, y: B0 - sh / top * BH, width: tw, height: sh / top * BH, fill: i < nBlue ? BLUE : ORANGE, 'fill-opacity': 0.7 })); }
      const yE = B0 - (1 / n) / top * BH;
      k.push(s('line', { x1: X0, x2: X0 + W, y1: yE, y2: yE, stroke: C.green, 'stroke-width': 2, 'stroke-dasharray': '7 5' }),
        T(X0 + W, yE - 8, `1 ÷ ${n} = ${pc(1 / n)}`, C.green, 15, 'end'));
    } else {
      const b = tally.slice(0, nBlue).reduce((p, q) => p + q, 0), shB = draws ? b / draws : 0, shO = draws ? 1 - shB : 0;
      [[shB, BLUE, 'blue'], [shO, ORANGE, 'orange']].forEach(([sh, col, nm], j) => { const x = 90 + j * 190;
        k.push(s('rect', { x, y: B0 - sh * BH * 1.2, width: 110, height: sh * BH * 1.2, fill: col, 'fill-opacity': 0.75 }), T(x + 55, B0 + 22, nm, col, 16, 'middle', true),
          T(x + 55, B0 - sh * BH * 1.2 - 8, draws ? pc(sh) : '', C.ink, 16, 'middle', true)); });
      const yH = B0 - 0.5 * BH * 1.2;
      k.push(s('line', { x1: 60, x2: 440, y1: yH, y2: yH, stroke: C.pink, 'stroke-width': 2, 'stroke-dasharray': '7 5' }), T(440, yH - 8, 'equal share 1 in 2?', C.pink, 15, 'end'));
    }
    k.push(s('line', { x1: X0, x2: X0 + W, y1: B0, y2: B0, stroke: C.muted }), T(X0, 320, `draws: ${draws}`, C.muted, 15, 'start'));
    svg.replaceChildren(...k);
    fbox(box, [`outcomes: ${n} tiles (${nBlue} blue, ${n - nBlue} orange)`, [`P(one tile) = 1 ÷ ${n} = ${pc(1 / n)}`, C.green],
      `all ${n} chances add to ${n} ÷ ${n} = 1`, last >= 0 ? [`last draw: tile ${last + 1}`, C.amber] : ['no draws yet', C.muted]]);
    note.textContent = twoView ? `Blue holds ${nBlue} of the ${n} tiles, so it is more likely than orange. List truly equal outcomes, like the single tiles.`
      : draws < 50 ? 'With only a few draws, shares jump around. Draw many times.' : 'The more draws, the closer each share gets to 1 ÷ number of tiles.';
    vBtn.textContent = twoView ? 'List single tiles' : 'List as blue or orange';
    chal.update({ draws, n, twoView });
  }
  draw();
}
