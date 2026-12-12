// 19.2.2 Try it: scaled dot-product scores. Change the query for fell, compare it with each key.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const TOK = ['the', 'red', 'cup', 'fell'];
  const KEYS0 = [[0, 0, 0, 0], [0, 1, 0, 0], [1, 0, 0, 0], [0, 0, 0, 0]], Q0 = [2, 0, 0, 0];
  let keys = KEYS0.map(k => k.slice()), q = Q0.slice(), pos = 0, sel = 2;
  const N = x => String(Math.round(x * 100) / 100 || 0).replace('-', '−');

  const svg = s('svg', { viewBox: '0 0 480 380' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: scaled dot-product scores'),
    h('p', { class: 'sub' }, 'The query of fell is on the left. Tap a query circle and use −1 / +1. Tap a token to see how its key is compared with the query.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('−1', () => bump(-1)), btn('+1', () => bump(1)), selLabel),
        h('div', { class: 'sim-row' },
          btn('New data', () => {
            for (let t = 0; t < 60; t++) {   // fresh data must not already solve the current challenge
              keys = keys.map(() => [0, 1, 2, 3].map(() => (Math.random() < 0.35 ? 1 : 0))); q = q.map(() => rnd(-1, 3));
              if (!CH[chal.index].check({ sc: keys.map(dot).map(v => v / 2) })) break;
            }
            draw(); }),
          btn('Reset', () => { keys = KEYS0.map(k => k.slice()); q = Q0.slice(); pos = 0; sel = 2; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const dot = k => k.reduce((a, v, i) => a + v * q[i], 0);
  const CH = [
    { text: 'Make red get the highest scaled score.', check: st => st.sc[1] > Math.max(st.sc[0], st.sc[2], st.sc[3]),
      why: 'Red’s key has its 1 in the second place, so a big second query number gives red a big product.' },
    { text: 'Make cup’s scaled score exactly 2.', check: st => st.sc[2] === 2,
      why: 'The dot product must be 4, because 4 ÷ 2 = 2.' },
    { text: 'Make one scaled score negative.', check: st => st.sc.some(v => v < 0),
      why: 'A negative query number times a 1 in the key gives a negative product, so the sum can drop below zero.' },
    { text: 'Make red and cup tie, with a score above 0.', check: st => st.sc[1] === st.sc[2] && st.sc[1] > 0,
      why: 'Equal first and second query numbers match cup’s key and red’s key equally well.' },
  ];
  const chal = challenges(ch, CH);

  function bump(d) { q[pos] = Math.max(-3, Math.min(6, q[pos] + d)); draw(); }
  const QX = 50, KX = [160, 245, 330, 415], ry = i => 92 + i * 44;
  const T = (px, py, str, o = {}) => s('text', { x: px, y: py, fill: o.fill || C.ink, 'font-size': o.size || 15,
    'text-anchor': o.anchor || 'middle', 'font-weight': o.bold ? 700 : null, 'font-family': 'Consolas, monospace' }, str);
  const cell = (cx, cy, v, col, hot) => [
    s('circle', { cx, cy, r: 17, fill: v ? '#1d2a4a' : C.bg, stroke: hot ? C.ink : col, 'stroke-width': hot ? 3 : 1.5 }),
    T(cx, cy + 5, N(v), { size: 15, bold: true, fill: v ? col : C.muted })];

  function draw() {
    const d = keys.map(dot), sc = d.map(v => v / 2), best = Math.max(...sc), k = [];
    k.push(T(QX, 40, 'query', { fill: C.cyan, bold: true }), T(QX, 60, 'of fell', { fill: C.muted, size: 14 }));
    k.push(s('rect', { x: KX[sel] - 34, y: 22, width: 68, height: 330, rx: 10, fill: '#ffffff', 'fill-opacity': 0.05, stroke: C.line }));
    for (let i = 0; i < 4; i++) {
      const p = q[i] * keys[sel][i];
      k.push(s('line', { x1: QX + 17, y1: ry(i), x2: KX[sel] - 17, y2: ry(i), stroke: p ? C.amber : C.line, 'stroke-width': p ? 3 : 1.5, 'stroke-dasharray': p ? null : '4 5' }));
    }
    TOK.forEach((t, j) => {
      k.push(T(KX[j], 52, t, { size: 16, bold: j === sel, fill: j === sel ? C.ink : C.muted }));
      keys[j].forEach((v, i) => k.push(...cell(KX[j], ry(i), v, C.violet, false)));
      const top = sc[j] === best;
      k.push(T(KX[j], 296, N(d[j]), { size: 16, fill: C.ink }),
        T(KX[j], 336, N(sc[j]), { size: 18, bold: true, fill: top ? C.amber : C.cyan }));
    });
    q.forEach((v, i) => k.push(...cell(QX, ry(i), v, C.cyan, i === pos)));
    k.push(T(QX, 296, 'dot', { fill: C.muted }), T(QX, 336, '÷ 2', { fill: C.muted }));
    svg.replaceChildren(...k);
    const prods = q.map((v, i) => `${N(v)}×${keys[sel][i]}`);
    fbox(box, [
      `query of fell = ${q.map(N).join(', ')}`,
      `key of ${TOK[sel]}`.padEnd(13) + ` = ${keys[sel].join(', ')}`,
      `dot = ${prods.join(' + ')}`,
      `    = ${N(d[sel])}`,
      `√4  = 2   (4 numbers each)`,
      [`scaled score = ${N(d[sel])} ÷ 2 = ${N(sc[sel])}`, C.amber],
      [`all scaled: ${sc.map(N).join(', ')}`, C.cyan]]);
    note.textContent = 'Multiply matching numbers, add the results, then divide by 2, the square root of 4. The highest scaled score is orange.';
    selLabel.textContent = `Query circle ${pos + 1} (${N(q[pos])})`;
    chal.update({ sc });
  }
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e);
    if (Math.abs(p.x - QX) < 30) { const i = Math.round((p.y - 92) / 44); if (i >= 0 && i < 4) { pos = i; draw(); } return; }
    KX.forEach((x, j) => { if (Math.abs(p.x - x) < 40) { sel = j; draw(); } });
  });
  draw();
}
