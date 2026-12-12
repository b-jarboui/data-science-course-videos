// 19.2.10 Try it: cross-attention. The decoder token "it" asks with its query; the encoder's keys and values answer.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const TOK = ['the', 'red', 'cup', 'fell'];
  const K0 = [[0, 0], [0, 1], [1, 0], [0, 0]], V0 = [[0, 0], [0, 2], [2, 0], [0, 0]], Q0 = [2, 0];
  let K = K0.map(r => r.slice()), V = V0.map(r => r.slice()), q = Q0.slice(), fresh = false;
  const N = (x, d = 2) => String(Math.round(x * 10 ** d) / 10 ** d || 0).replace('-', '−');

  const svg = s('svg', { viewBox: '0 0 480 420' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const mk = j => h('input', { type: 'range', min: -2, max: 6, step: 1, oninput: e => { q[j] = +e.target.value; draw(); } });
  const S = [0, 1].map(j => ({ el: mk(j), lab: h('span') }));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: cross-attention'),
    h('p', { class: 'sub' }, 'The query comes from the decoder (the new sentence). The keys and values come from the encoder (the original sentence). Move the sliders to change the decoder’s query.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        ...S.map(o => h('label', { class: 'sim-row' }, o.lab, o.el)),
        h('div', { class: 'sim-row' },
          btn('New data', () => {
            for (let t = 0; t < 60; t++) {   // fresh data must not already solve the current challenge
              K = K.map(() => [rnd(0, 1), rnd(0, 1)]); V = V.map(() => [rnd(-1, 2), rnd(-1, 2)]); q = [rnd(-1, 4), rnd(-1, 4)];
              if (!CH[chal.index].check(compute())) break;
            }
            fresh = true; draw(); }),
          btn('Reset', () => { K = K0.map(r => r.slice()); V = V0.map(r => r.slice()); q = Q0.slice(); fresh = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const compute = () => {
    const d = K.map(k => q[0] * k[0] + q[1] * k[1]), sc = d.map(x => x / 2), e = sc.map(Math.exp), t = e.reduce((a, b) => a + b, 0), w = e.map(x => x / t);
    return { d, sc, w, out: [0, 1].map(j => w.reduce((a, wi, i) => a + wi * V[i][j], 0)) };
  };
  const CH = [
    { text: 'Make the decoder pay the most attention to red.', check: st => st.w[1] > Math.max(st.w[0], st.w[2], st.w[3]) + 1e-9,
      why: 'Red’s key has its 1 in the second place, so the query’s second number must be the biggest match.' },
    { text: 'Make every encoder token get exactly 25%.', check: st => st.w.every(x => Math.abs(x - 0.25) < 1e-9),
      why: 'When all four scores are equal, softmax shares the attention equally.' },
    { text: 'Give cup more than 80% of the attention.', check: st => st.w[2] > 0.8,
      why: 'Cup needs a scaled score about 2.5 above the others: a query first number of 6 gives a score of 3.' },
  ];
  const chal = challenges(ch, CH);

  const X = [75, 185, 295, 405], DX = 240, DY = 352;
  const T = (px, py, str, o = {}) => s('text', { x: px, y: py, fill: o.fill || C.ink, 'font-size': o.size || 15,
    'text-anchor': o.anchor || 'middle', 'font-weight': o.bold ? 700 : null, 'font-family': 'Consolas, monospace' }, str);
  const pair = (cx, cy, v, col, r) => [-1, 1].flatMap((dd, j) => [
    s('circle', { cx: cx + dd * (r + 3), cy, r, fill: v[j] ? '#1d2a4a' : C.bg, stroke: col, 'stroke-width': 1.5 }),
    T(cx + dd * (r + 3), cy + 5, N(v[j]), { size: 14, bold: true, fill: v[j] ? col : C.muted })]);

  function draw() {
    const P = compute(), k = [];
    k.push(s('rect', { x: 2, y: 4, width: 476, height: 180, rx: 12, fill: C.bg, 'fill-opacity': 0.5, stroke: C.violet }),
      T(12, 26, 'ENCODER: the original sentence', { anchor: 'start', fill: C.violet, size: 14, bold: true }),
      s('rect', { x: 2, y: 290, width: 476, height: 126, rx: 12, fill: C.bg, 'fill-opacity': 0.5, stroke: C.amber }),
      T(12, 312, 'DECODER: new sentence', { anchor: 'start', fill: C.amber, size: 14, bold: true }));
    P.w.forEach((wi, i) => k.push(s('line', { x1: X[i], y1: 196, x2: DX, y2: DY - 26, stroke: C.cyan, 'stroke-opacity': 0.85, 'stroke-width': 1 + wi * 14, 'stroke-linecap': 'round' })));
    TOK.forEach((t, i) => {
      k.push(T(X[i], 56, t, { size: 17, bold: true }),
        T(X[i], 82, 'key ' + K[i].join(',') + ',0,0', { size: 14, fill: C.violet }),
        ...pair(X[i], 116, V[i], C.amber, 16),
        T(X[i], 166, N(P.w[i] * 100, 1) + '%', { size: 16, bold: true, fill: C.cyan }));
    });
    k.push(T(340, 340, 'it', { size: 20, bold: true, fill: C.amber }), T(340, 362, `query ${N(q[0])},${N(q[1])},0,0`, { size: 14, anchor: 'middle', fill: C.cyan }),
      ...pair(DX, DY, P.out, C.green, 20), T(DX, DY + 44, 'output for it', { size: 14, fill: C.muted }));
    svg.replaceChildren(...k);
    fbox(box, [
      `decoder query (it) = ${N(q[0])}, ${N(q[1])}, 0, 0`,
      `dot with encoder keys = ${P.d.map(x => N(x)).join(', ')}`,
      `÷ 2  → scaled = ${P.sc.map(x => N(x)).join(', ')}`,
      [`softmax = ${P.w.map(x => N(x * 100, 1) + '%').join(', ')}`, C.cyan],
      [`output = ${N(P.out[0], 3)}, ${N(P.out[1], 3)}`, C.green]]);
    note.textContent = (fresh ? 'New encoder keys and values. ' : '') + 'Self-attention: query, keys and values from one sequence. Cross-attention: the query from the decoder, keys and values from the encoder. The output is information, not the next word.';
    S.forEach((o, j) => { o.el.value = q[j]; o.lab.textContent = `Decoder query, number ${j + 1}: ${N(q[j])} `; });
    chal.update(P);
  }
  draw();
}
