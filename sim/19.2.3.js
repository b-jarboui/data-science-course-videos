// 19.2.3 Try it: softmax turns scores into attention weights (100 blocks), then the weights mix the values.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const TOK = ['the', 'red', 'cup', 'fell'], COL = [C.violet, C.pink, C.cyan, C.amber];
  const VAL = [[0, 0], [0, 2], [2, 0], [0, 0]], S0 = [0, 0, 1, 0];
  let sc = S0.slice(), sel = 2;
  const N = (x, d = 2) => String(Math.round(x * 10 ** d) / 10 ** d || 0).replace('-', '−');

  const svg = s('svg', { viewBox: '0 0 480 330' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: from scores to attention weights'),
    h('p', { class: 'sub' }, 'These are the scores for fell. Tap a token and change its score. Softmax shares 100 blocks of attention, and the shares mix the values.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('−0.5', () => bump(-0.5)), btn('+0.5', () => bump(0.5)), selLabel),
        h('div', { class: 'sim-row' },
          btn('New data', () => {
            for (let t = 0; t < 60; t++) {   // fresh data must not already solve the current challenge
              sc = sc.map(() => rnd(-2, 3));
              if (!CH[chal.index].check(state())) break;
            }
            draw(); }),
          btn('Reset', () => { sc = S0.slice(); sel = 2; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const state = () => { const e = sc.map(Math.exp), tot = e.reduce((a, c) => a + c, 0), w = e.map(v => v / tot);
    return { sc, w, out: [0, 1].map(j => w.reduce((a, wi, i) => a + wi * VAL[i][j], 0)) }; };
  const CH = [
    { text: 'Give every token exactly 25% of the attention.', check: st => st.sc.every(v => v === st.sc[0]),
      why: 'Equal scores give equal powers of e, so the 100 blocks are shared equally.' },
    { text: 'Give cup more than 70% of the attention.', check: st => st.w[2] > 0.7,
      why: 'Cup needs a score about 2 above the others: e² ≈ 7.39 against three ones gives about 71%.' },
    { text: 'Make the second output number bigger than the first.', check: st => st.out[1] > st.out[0] + 1e-9,
      why: 'Red carries 0, 2 and cup carries 2, 0, so red must get a bigger share than cup.' },
    { text: 'Give one token a negative score. Does its share become zero?', check: st => st.sc.some(v => v < 0),
      why: 'No: e to a negative power is still positive, so the token keeps a small share.' },
  ];
  const chal = challenges(ch, CH);

  function bump(d) { sc[sel] = Math.max(-3, Math.min(4, sc[sel] + d)); draw(); }
  function blocks(w) {   // share exactly 100 blocks (largest remainder)
    const raw = w.map(x => x * 100), b = raw.map(Math.floor);
    let left = 100 - b.reduce((a, c) => a + c, 0);
    raw.map((r, i) => [r - b[i], i]).sort((a, c) => c[0] - a[0]).forEach(([, i]) => { if (left > 0) { b[i]++; left--; } });
    return b;
  }
  const T = (px, py, str, o = {}) => s('text', { x: px, y: py, fill: o.fill || C.ink, 'font-size': o.size || 15,
    'text-anchor': o.anchor || 'middle', 'font-weight': o.bold ? 700 : null, 'font-family': 'Consolas, monospace' }, str);
  const ry = i => 78 + i * 56;

  function draw() {
    const e = sc.map(Math.exp), tot = e.reduce((a, c) => a + c, 0), w = e.map(v => v / tot);
    const out = [0, 1].map(j => w.reduce((a, wi, i) => a + wi * VAL[i][j], 0)), b = blocks(w), k = [];
    k.push(T(100, 36, 'score', { fill: C.muted }), T(172, 36, 'e^score', { fill: C.muted }), T(250, 36, 'share', { fill: C.muted }));
    TOK.forEach((t, i) => {
      if (i === sel) k.push(s('rect', { x: 4, y: ry(i) - 24, width: 286, height: 40, rx: 8, fill: '#ffffff', 'fill-opacity': 0.06, stroke: C.line }));
      k.push(T(14, ry(i) + 2, t, { anchor: 'start', fill: COL[i], size: 17, bold: true }),
        T(100, ry(i) + 2, N(sc[i], 1), { size: 17 }),
        T(172, ry(i) + 2, N(e[i]), { size: 16, fill: C.muted }),
        T(250, ry(i) + 2, N(w[i] * 100, 1) + '%', { size: 17, bold: true, fill: COL[i] }));
    });
    k.push(s('line', { x1: 10, x2: 290, y1: 288, y2: 288, stroke: C.line }),
      T(14, 312, 'total', { anchor: 'start', fill: C.muted }), T(172, 312, N(tot), { size: 16 }), T(250, 312, '100%', { size: 16, bold: true }));
    let n = 0;
    b.forEach((cnt, i) => { for (let c = 0; c < cnt; c++, n++) {
      const gx = 308 + (n % 10) * 16.5, gy = 22 + Math.floor(n / 10) * 16.5;
      k.push(s('rect', { x: gx, y: gy, width: 14.5, height: 14.5, rx: 2.5, fill: COL[i], 'fill-opacity': i === sel ? 1 : 0.75 }));
    } });
    k.push(T(390, 220, '100 blocks', { fill: C.muted, size: 14 }),
      T(390, 262, 'output for fell', { fill: C.muted, size: 14 }),
      T(390, 290, `${N(out[0])}, ${N(out[1])}`, { size: 18, bold: true, fill: C.green }));
    svg.replaceChildren(...k);
    fbox(box, [
      `e^score: ${e.map(v => N(v)).join(' + ')}`,
      `total  = ${N(tot)}`,
      [`weight of ${TOK[sel]} = ${N(e[sel])} ÷ ${N(tot)} = ${N(w[sel] * 100, 1)}%`, COL[sel]],
      '',
      'values: the 0,0  red 0,2  cup 2,0  fell 0,0',
      [`output 1 = ${N(w[2], 3)}×2 = ${N(out[0])}`, C.green],
      [`output 2 = ${N(w[1], 3)}×2 = ${N(out[1])}`, C.green]]);
    note.textContent = 'Softmax: raise e to each score, then divide by the total. The shares always add to 100%.';
    selLabel.textContent = `Selected: ${TOK[sel]} (score ${N(sc[sel], 1)})`;
    chal.update({ sc, w, out });
  }
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (p.x > 295) return;
    const i = Math.round((p.y - 74) / 56); if (i >= 0 && i < 4) { sel = i; draw(); }
  });
  draw();
}
