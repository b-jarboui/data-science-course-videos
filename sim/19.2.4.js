// 19.2.4 Try it: self-attention. Every token uses its own query on the same keys and values.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const TOK = ['the', 'red', 'cup', 'fell'];
  const KEY = [[0, 0], [0, 1], [1, 0], [0, 0]];          // first two key numbers (the last two are always 0)
  const VAL = [[0, 0], [0, 2], [2, 0], [0, 0]];
  const Q0 = [[0, 0], [2, 0], [0, 2], [2, 0]];           // first two query numbers per token
  let Q = Q0.map(r => r.slice()), sel = 1;
  const N = (x, d = 2) => String(Math.round(x * 10 ** d) / 10 ** d || 0).replace('-', '−');

  const svg = s('svg', { viewBox: '0 0 480 400' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const r1 = h('input', { type: 'range', min: -2, max: 6, step: 1, oninput: e => { Q[sel][0] = +e.target.value; draw(); } });
  const r2 = h('input', { type: 'range', min: -2, max: 6, step: 1, oninput: e => { Q[sel][1] = +e.target.value; draw(); } });
  const l1 = h('span'), l2 = h('span');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: self-attention'),
    h('p', { class: 'sub' }, 'Tap a token to follow it. It uses its own query to share attention among all four tokens, and mixes their values. Change its query with the sliders.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...TOK.map((t, i) => btn('Follow ' + t, () => { sel = i; draw(); }))),
        h('label', { class: 'sim-row' }, l1, r1), h('label', { class: 'sim-row' }, l2, r2),
        h('div', { class: 'sim-row' },
          btn('New data', () => {
            for (let t = 0; t < 60; t++) {   // fresh data must not already solve the current challenge
              Q = Q.map(() => [rnd(-1, 4), rnd(-1, 4)]);
              const W = Q.map(weights);
              if (!CH[chal.index].check({ W, O: W.map(mix) })) break;
            }
            draw(); }),
          btn('Reset', () => { Q = Q0.map(r => r.slice()); sel = 1; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const weights = q => { const e = KEY.map(k => Math.exp((q[0] * k[0] + q[1] * k[1]) / 2)), t = e.reduce((a, c) => a + c, 0); return e.map(v => v / t); };
  const mix = w => [0, 1].map(j => w.reduce((a, wi, i) => a + wi * VAL[i][j], 0));
  const eq = (a, b) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
  const CH = [
    { text: 'Follow cup and give red more than 70% of cup’s attention.', check: st => st.W[2][1] > 0.7,
      why: 'A bigger second query number matches red’s key more, so red’s share grows.' },
    { text: 'Make the output of “the” the same as the output of cup.', check: st => eq(st.O[0], st.O[2]),
      why: 'Same scores give the same shares, and the same shares mix the same values.' },
    { text: 'Make all four outputs exactly the same.', check: st => st.O.every(o => eq(o, st.O[0])),
      why: 'Every token mixes the same four values, so equal queries (scores) give equal mixtures.' },
    { text: 'Make red give its biggest share to itself.', check: st => st.W[1][1] > Math.max(st.W[1][0], st.W[1][2], st.W[1][3]),
      why: 'A token can use its own information too: red’s query must match red’s own key best.' },
  ];
  const chal = challenges(ch, CH);

  const X = [75, 185, 295, 405], VY = 80, OY = 330;
  const T = (px, py, str, o = {}) => s('text', { x: px, y: py, fill: o.fill || C.ink, 'font-size': o.size || 15,
    'text-anchor': o.anchor || 'middle', 'font-weight': o.bold ? 700 : null, 'font-family': 'Consolas, monospace' }, str);
  const pair = (cx, cy, v, col, r) => [-1, 1].flatMap((d, j) => [
    s('circle', { cx: cx + d * (r + 3), cy, r, fill: v[j] ? '#1d2a4a' : C.bg, stroke: col, 'stroke-width': 1.5 }),
    T(cx + d * (r + 3), cy + 5, N(v[j]), { size: 14, bold: true, fill: v[j] ? col : C.muted })]);

  function draw() {
    const W = Q.map(weights), O = W.map(mix), w = W[sel], k = [];
    k.push(T(8, 24, 'values', { anchor: 'start', fill: C.muted, size: 14 }), T(8, 392, 'outputs', { anchor: 'start', fill: C.muted, size: 14 }));
    w.forEach((wi, i) => k.push(s('line', { x1: X[i], y1: VY + 56, x2: X[sel], y2: OY - 22, stroke: C.cyan, 'stroke-opacity': 0.85, 'stroke-width': 1 + wi * 14, 'stroke-linecap': 'round' })));
    TOK.forEach((t, i) => {
      k.push(T(X[i], 50, t, { size: 17, bold: true }), ...pair(X[i], VY, VAL[i], C.amber, 16),
        T(X[i], VY + 46, N(w[i] * 100, 1) + '%', { size: 15, bold: true, fill: C.cyan }));
      const hot = i === sel;
      if (hot) k.push(s('rect', { x: X[i] - 50, y: OY - 26, width: 100, height: 72, rx: 10, fill: '#ffffff', 'fill-opacity': 0.06, stroke: C.ink }));
      k.push(...pair(X[i], OY, O[i], hot ? C.green : C.muted, 19), T(X[i], OY + 38, t, { size: 15, fill: hot ? C.ink : C.muted }));
    });
    svg.replaceChildren(...k);
    const q = Q[sel], sc = KEY.map(kk => (q[0] * kk[0] + q[1] * kk[1]) / 2);
    fbox(box, [
      `${TOK[sel]}: query = ${N(q[0])}, ${N(q[1])}, 0, 0`,
      `scaled scores = ${sc.map(v => N(v)).join(', ')}`,
      `weights = ${w.map(v => N(v * 100, 1) + '%').join(', ')}`,
      [`output 1 = ${N(w[2], 3)}×2 = ${N(O[sel][0])}`, C.green],
      [`output 2 = ${N(w[1], 3)}×2 = ${N(O[sel][1])}`, C.green]]);
    note.textContent = 'Every token uses the same original keys and values. Only its own query is different, so each token gets its own mixture.';
    r1.value = q[0]; r2.value = q[1];
    l1.textContent = `Query number 1 of ${TOK[sel]}: ${N(q[0])} `; l2.textContent = `Query number 2 of ${TOK[sel]}: ${N(q[1])} `;
    chal.update({ W, O });
  }
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); X.forEach((x, i) => { if (Math.abs(p.x - x) < 52) { sel = i; draw(); } });
  });
  draw();
}
