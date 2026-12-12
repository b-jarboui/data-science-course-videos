// 19.2.7 Try it: position information. Swap red and cup with and without position vectors; watch fell's scores.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const TOK = ['the', 'red', 'cup', 'fell'];
  // teaching weights (rows = token circle): query and key networks of head one
  const WQ = [[0, 0, 0, 0], [2, 0, 0, 0], [0, 2, 0, 0], [2, 0, 0, 0]];
  const WK = [[0, 0, 0, 0], [0, 1, 0, 0], [1, 0, 0, 0], [0, 0, 0, 0]];
  let order = [0, 1, 2, 3], posOn = true, step = 1, swappedOff = false;
  const N = (x, d = 2) => String(Math.round(x * 10 ** d) / 10 ** d || 0).replace('-', '−');

  const svg = s('svg', { viewBox: '0 0 480 400' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const posBtn = btn('', () => { posOn = !posOn; draw(); }, 'go');
  const slider = h('input', { type: 'range', min: 0, max: 3, step: 1, value: step, oninput: e => { step = +e.target.value; draw(); } });
  const slLab = h('span');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: where each token sits'),
    h('p', { class: 'sub' }, 'We follow fell. Swap red and cup, and switch the position vectors on or off. Each seat adds its own position vector to the token sitting there.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Swap red and cup', () => { const a = order.indexOf(1), b = order.indexOf(2); [order[a], order[b]] = [order[b], order[a]]; if (!posOn || step === 0) swappedOff = true; draw(); }, 'go'),
          posBtn),
        h('label', { class: 'sim-row' }, slLab, slider),
        h('div', { class: 'sim-row' },
          btn('New data (shuffle)', () => { const o = order.slice(); do { o.sort(() => Math.random() - 0.5); } while (o.join() === order.join() || (chal.index === 1 && o.join() === '0,2,1,3')); order = o; draw(); }),
          btn('Reset', () => { order = [0, 1, 2, 3]; posOn = true; step = 1; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const mul = (x, W) => [0, 1, 2, 3].map(j => x.reduce((a, xi, i) => a + xi * W[i][j], 0));
  const compute = () => {
    const vec = order.map((t, seat) => { const v = [0, 0, 0, 0]; v[t] = 1; if (posOn) v[2] += step * seat; return v; });
    const keys = vec.map(v => mul(v, WK)), fs = order.indexOf(3), q = mul(vec[fs], WQ);
    const sc = keys.map(k => k.reduce((a, ki, i) => a + ki * q[i], 0) / 2);
    const e = sc.map(Math.exp), t = e.reduce((a, b) => a + b, 0);
    return { vec, keys, q, sc, w: e.map(v => v / t), fs };
  };
  const chal = challenges(ch, [
    { text: 'Switch position information OFF, then swap red and cup. Does fell’s attention change?', check: st => st.swappedOff,
      why: 'No: the same scores just move seats. Cup still gets 47.5%, and fell’s output stays 0.951, 0.350.' },
    { text: 'Switch it ON (step 1) and put cup before red. Which token gets the most attention now?', check: st => st.posOn && st.step === 1 && st.order.join() === '0,2,1,3',
      why: 'Red: in seat 3 its key becomes 2, 1, 0, 0, so its score rises to (4 + 6) ÷ 2 = 5.' },
    { text: 'With position information ON, set the position step to 0. Does the order matter now?', check: st => st.posOn && st.step === 0,
      why: 'No: every position vector is then all zeros, so nothing tells the seats apart.' },
    { text: 'Press New data until fell is not in the last seat. Does fell’s own query change?', check: st => st.fs !== 3 && st.posOn && st.step > 0,
      why: 'Yes: fell’s query comes from its token vector plus its seat vector, so a new seat gives a new query.' },
  ]);

  const X = [110, 205, 300, 395], R = 8;
  const T = (px, py, str, o = {}) => s('text', { x: px, y: py, fill: o.fill || C.ink, 'font-size': o.size || 15,
    'text-anchor': o.anchor || 'middle', 'font-weight': o.bold ? 700 : null, 'font-family': 'Consolas, monospace' }, str);

  function draw() {
    const P = compute(), k = [], show = posOn;
    const lab = (y, t, col) => k.push(T(R, y, t, { anchor: 'start', fill: col || C.muted, size: 14 }));
    lab(28, 'seat'); lab(56, 'token'); lab(82, 'vector'); lab(106, '+ seat', show ? C.amber : C.muted); lab(132, '= input'); lab(158, 'key'); lab(196, 'score'); lab(356, 'share');
    order.forEach((t, seat) => {
      const x = X[seat], pv = [0, 0, show ? step * seat : 0, 0], isF = t === 3;
      if (isF) k.push(s('rect', { x: x - 46, y: 36, width: 92, height: 132, rx: 10, fill: '#ffffff', 'fill-opacity': 0.06, stroke: C.cyan }));
      k.push(T(x, 28, String(seat + 1), { fill: C.muted }), T(x, 58, TOK[t], { size: 18, bold: true, fill: isF ? C.cyan : C.ink }),
        T(x, 82, [0, 1, 2, 3].map(j => (j === t ? 1 : 0)).join(','), { size: 14 }),
        T(x, 106, pv.join(','), { size: 14, fill: show ? C.amber : C.muted }),
        T(x, 132, P.vec[seat].join(','), { size: 14, bold: true }),
        T(x, 158, P.keys[seat].join(','), { size: 14, fill: C.violet }),
        T(x, 196, N(P.sc[seat]), { size: 17, bold: true, fill: C.amber }));
      const bh = P.w[seat] * 120;
      k.push(s('line', { x1: x - 30, x2: x + 30, y1: 334, y2: 334, stroke: C.line }),
        s('rect', { x: x - 20, y: 334 - bh, width: 40, height: bh, rx: 4, fill: C.cyan, 'fill-opacity': 0.85 }),
        T(x, 356, N(P.w[seat] * 100, 1) + '%', { size: 15, bold: true, fill: C.cyan }), T(x, 384, TOK[t], { size: 14, fill: C.muted }));
    });
    svg.replaceChildren(...k);
    const f = P.vec[P.fs];
    const lines = [
      `fell input = ${f.join(', ')}`,
      `query of fell = ${P.q.join(', ')}`,
      `scaled scores = ${P.sc.map(v => N(v)).join(', ')}`,
      [`shares = ${P.w.map(v => N(v * 100, 1) + '%').join(', ')}`, C.cyan]];
    if (!posOn || step === 0) lines.push(['output for fell = 0.951, 0.350 (same in any order)', C.green]);
    else lines.push(['new input = token vector + position vector', C.amber]);
    fbox(box, lines);
    note.textContent = posOn && step > 0 ? 'Careful: the third number now mixes two meanings, cup and position. These small numbers are only a teaching example.'
      : 'Without position information, tokens keep the same vectors in any seat, so attention mixes the same information.';
    posBtn.textContent = posOn ? 'Position info: ON (switch off)' : 'Position info: OFF (switch on)';
    slider.value = step; slider.disabled = !posOn;
    slLab.textContent = `Position step: ${step} (seats add 0, ${step}, ${2 * step}, ${3 * step} to the third number) `;
    chal.update({ swappedOff, posOn, step, order, fs: P.fs });
  }
  draw();
}
