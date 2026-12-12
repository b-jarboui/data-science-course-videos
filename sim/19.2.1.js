// 19.2.1 Try it: queries, keys and values as three projections of one token vector.
// Tap the input circles (0 -> 1 -> 2 -> 0) or load a token; the fixed teaching weights make the three vectors.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const TOK = ['the', 'red', 'cup', 'fell'];
  // Each link: [input circle, output group, output circle, weight]; all other weights are 0
  const LINKS = [
    [1, 'q', 0, 2], [3, 'q', 0, 2], [2, 'q', 1, 2],   // query
    [2, 'k', 0, 1], [1, 'k', 1, 1],                    // key
    [2, 'v', 0, 2], [1, 'v', 1, 2]                     // value
  ];
  const SIZE = { q: 4, k: 4, v: 2 }, NAME = { q: 'query', k: 'key', v: 'value' };
  const COL = { q: C.cyan, k: C.violet, v: C.amber };
  const onehot = i => [0, 1, 2, 3].map(j => (j === i ? 1 : 0));
  let x = onehot(3), sel = ['q', 0];

  const svg = s('svg', { viewBox: '0 0 480 410' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: query, key and value'),
    h('p', { class: 'sub' }, 'The four input circles hold the four numbers of one token. Load fell or cup to repeat the video example, and tap an output circle to see its sum. Then tap input circles to change their numbers (0 → 1 → 2 → 0).'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...TOK.map((t, i) => btn('Load ' + t, () => { x = onehot(i); draw(); }))),
        h('div', { class: 'sim-row' },
          btn('New data', () => { x = x.map(() => rnd(0, 2)); draw(); }),
          btn('Reset', () => { x = onehot(3); sel = ['q', 0]; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const out = () => {
    const o = { q: [0, 0, 0, 0], k: [0, 0, 0, 0], v: [0, 0] };
    for (const [i, g, j, w] of LINKS) o[g][j] += x[i] * w;
    return o;
  };
  const same = (a, b) => a.join() === b.join();
  const chal = challenges(ch, [
    { text: 'Find the token whose key is 1, 0, 0, 0.', check: st => same(st.x, onehot(2)),
      why: 'Cup: its circle connects to the first key circle with weight 1, and 1 × 1 = 1.' },
    { text: 'Find the token whose query, key and value are all zeros.', check: st => same(st.x, onehot(0)),
      why: 'The: every line from its circle has weight 0 here, so it adds nothing anywhere.' },
    { text: 'Make the value 2, 2.', check: st => same(st.o.v, [2, 2]),
      why: 'Red sends 1 × 2 to the second value circle and cup sends 1 × 2 to the first one.' },
    { text: 'Make the query 4, 0, 0, 0 using two different input circles.', check: st => same(st.o.q, [4, 0, 0, 0]) && st.x[1] > 0 && st.x[3] > 0,
      why: 'Red and fell both feed the first query circle with weight 2: 1 × 2 + 1 × 2 = 4.' },
  ]);

  const IX = 120, OX = 340, iy = i => 90 + i * 78;
  const oy = (g, j) => ({ q: 52, k: 196, v: 340 })[g] + j * 32;
  const T = (px, py, str, o = {}) => s('text', { x: px, y: py, fill: o.fill || C.ink, 'font-size': o.size || 15,
    'text-anchor': o.anchor || 'middle', 'font-weight': o.bold ? 700 : null, 'font-family': 'Consolas, monospace' }, str);

  function draw() {
    const o = out(), k = [];
    k.push(T(IX, 30, 'token', { fill: C.muted }), T(OX, 30, 'outputs', { fill: C.muted }));
    for (const [i, g, j, w] of LINKS) {
      const on = x[i] !== 0, hot = sel[0] === g && sel[1] === j;
      k.push(s('line', { x1: IX + 22, y1: iy(i), x2: OX - 14, y2: oy(g, j), stroke: hot ? C.ink : on ? COL[g] : C.line,
        'stroke-width': 1 + w * 1.6, 'stroke-opacity': on || hot ? 0.95 : 0.7 }));
    }
    x.forEach((val, i) => {
      k.push(s('circle', { cx: IX, cy: iy(i), r: 22, fill: val ? '#123a46' : C.bg, stroke: val ? C.cyan : C.muted, 'stroke-width': 2, style: 'cursor:pointer',
        onclick: null, 'data-i': i }),
      T(IX, iy(i) + 6, val, { size: 18, bold: true, fill: val ? C.cyan : C.muted }),
      T(IX - 34, iy(i) + 5, String(i + 1), { anchor: 'end', size: 16, fill: C.muted }));
    });
    for (const g of ['q', 'k', 'v']) {
      for (let j = 0; j < SIZE[g]; j++) {
        const val = o[g][j], hot = sel[0] === g && sel[1] === j;
        k.push(s('circle', { cx: OX, cy: oy(g, j), r: 14, fill: val ? '#1d2a4a' : C.bg, stroke: hot ? C.ink : COL[g], 'stroke-width': hot ? 3 : 1.5, 'data-g': g, 'data-j': j, style: 'cursor:pointer' }),
          T(OX, oy(g, j) + 5, val, { size: 14, bold: true, fill: val ? COL[g] : C.muted }));
      }
      const mid = oy(g, 0) + (SIZE[g] - 1) * 16;
      k.push(T(OX + 28, mid + 5, NAME[g], { anchor: 'start', fill: COL[g], size: 16, bold: true }));
    }
    svg.replaceChildren(...k);
    const [g, j] = sel, terms = x.map((xi, i) => {
      const l = LINKS.find(L => L[0] === i && L[1] === g && L[2] === j);
      return `${xi}×${l ? l[3] : 0}`;
    });
    fbox(box, [
      `${TOK.find((t, i) => same(x, onehot(i))) || 'your input'} = ${x.join(', ')}`,
      [`query  = ${o.q.join(', ')}`, C.cyan], [`key    = ${o.k.join(', ')}`, C.violet], [`value  = ${o.v.join(', ')}`, C.amber],
      '',
      `${NAME[g]} circle ${j + 1}:`,
      [`= ${terms.join(' + ')}`, C.ink], [`= ${o[g][j]}`, COL[g]]]);
    note.textContent = 'Output = sum of every incoming number times its own weight. Thick lines have weight 2, thin coloured lines weight 1; all other weights are 0.';
    chal.update({ x, o });
  }
  const toSvg = e => { const m = svg.getScreenCTM(); if (!m) return null; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(m.inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (!p) return;
    for (let i = 0; i < 4; i++) if (Math.hypot(p.x - IX, p.y - iy(i)) < 28) { x[i] = (x[i] + 1) % 3; draw(); return; }
    for (const g of ['q', 'k', 'v']) for (let j = 0; j < SIZE[g]; j++)
      if (Math.hypot(p.x - OX, p.y - oy(g, j)) < 17) { sel = [g, j]; draw(); return; }
  });
  draw();
}
