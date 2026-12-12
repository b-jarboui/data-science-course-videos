// 19.2.6 Try it: multi-head attention. Two heads follow fell with their own queries and values; join the outputs.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const TOK = ['the', 'red', 'cup', 'fell'];
  const HEADS = [
    { key: [[0, 0], [0, 1], [1, 0], [0, 0]], val: [[0, 0], [0, 2], [2, 0], [0, 0]], q0: [2, 0], col: C.cyan },
    { key: [[0, 0], [0, 1], [0, 0], [0, 0]], val: [[0, -1], [0, 1], [2, -1], [0, -1]], q0: [0, 2], col: C.violet }];
  let q = HEADS.map(H => H.q0.slice()), use2 = true;
  const N = (x, d = 3) => String(Math.round(x * 10 ** d) / 10 ** d || 0).replace('-', '−');

  const svg = s('svg', { viewBox: '0 0 480 450' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const mk = (hd, j) => h('input', { type: 'range', min: -2, max: 6, step: 1, oninput: e => { q[hd][j] = +e.target.value; draw(); } });
  const SL = [[0, 0], [0, 1], [1, 1]].map(([hd, j]) => ({ hd, j, el: mk(hd, j), lab: h('span') }));
  const useBtn = btn('', () => { use2 = !use2; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: two attention heads'),
    h('p', { class: 'sub' }, 'Both heads read the same tokens and follow fell, but each has its own weights, so its own query, keys and values. Move the sliders to change the queries.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        ...SL.map(o => h('label', { class: 'sim-row' }, o.lab, o.el)),
        h('div', { class: 'sim-row' }, useBtn,
          btn('New data', () => {
            for (let t = 0; t < 60; t++) {   // fresh data must not already solve the current challenge
              q = [[rnd(-1, 5), rnd(-1, 5)], [rnd(-2, 2), rnd(-1, 5)]];
              if (!CH[chal.index].check({ R: [run(0), run(1)], use2 })) break;
            }
            draw(); }),
          btn('Reset', () => { q = HEADS.map(H => H.q0.slice()); use2 = true; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const run = hd => {
    const H = HEADS[hd], sc = H.key.map(k => (q[hd][0] * k[0] + q[hd][1] * k[1]) / 2);
    const e = sc.map(Math.exp), t = e.reduce((a, b) => a + b, 0), w = e.map(v => v / t);
    return { sc, w, out: [0, 1].map(j => w.reduce((a, wi, i) => a + wi * H.val[i][j], 0)) };
  };
  const CH = [
    { text: 'Make both heads give every token exactly 25%.', check: st => st.use2 && st.R.every(r => r.w.every(v => Math.abs(v - 0.25) < 1e-9)),
      why: 'All scores equal (here 0) give equal shares in each head; the joined vector becomes 0.5, 0.5, 0.5, −0.5.' },
    { text: 'Make head one’s first output number bigger than 1.5.', check: st => st.R[0].out[0] > 1.5,
      why: 'Cup carries 2 in head one, so cup needs more than 75% of head one’s attention.' },
    { text: 'Make head two’s second output number positive.', check: st => st.use2 && st.R[1].out[1] > 0,
      why: 'Only red carries +1 there; red needs more weight than the three −1 tokens together.' },
    { text: 'Switch head two off. How many numbers are joined now?', check: st => !st.use2,
      why: 'Only two: the model loses the mixture that head two collected.' },
  ];
  const chal = challenges(ch, CH);

  const X = [95, 175, 255, 335], OX = 425;
  const T = (px, py, str, o = {}) => s('text', { x: px, y: py, fill: o.fill || C.ink, 'font-size': o.size || 15,
    'text-anchor': o.anchor || 'middle', 'font-weight': o.bold ? 700 : null, 'font-family': 'Consolas, monospace' }, str);
  const circ = (cx, cy, v, col, r = 26) => [s('circle', { cx, cy, r, fill: '#1d2a4a', stroke: col, 'stroke-width': 2 }),
    T(cx, cy + 5, N(v), { size: 14, bold: true, fill: col })];

  function draw() {
    const R = [run(0), run(1)], k = [];
    R.forEach((r, hd) => {
      const y0 = 20 + hd * 190, H = HEADS[hd], on = hd === 0 || use2;
      k.push(s('rect', { x: 2, y: y0 - 14, width: 476, height: 180, rx: 12, fill: C.bg, 'fill-opacity': on ? 0.6 : 0.2, stroke: on ? H.col : C.line }));
      k.push(T(10, y0 + 12, 'Head ' + (hd + 1), { anchor: 'start', bold: true, fill: on ? H.col : C.muted }));
      if (!on) { k.push(T(240, y0 + 85, 'head two is switched off', { fill: C.muted, size: 16 })); return; }
      TOK.forEach((t, i) => {
        const bh = r.w[i] * 80;
        k.push(T(X[i], y0 + 34, t, { size: 15 }),
          s('rect', { x: X[i] - 17, y: y0 + 122 - bh, width: 34, height: bh, rx: 4, fill: H.col, 'fill-opacity': 0.85 }),
          s('line', { x1: X[i] - 22, x2: X[i] + 22, y1: y0 + 122, y2: y0 + 122, stroke: C.line }),
          T(X[i], y0 + 140, (Math.round(r.w[i] * 1000) / 10 || 0) + '%', { size: 14, bold: true, fill: H.col }),
          T(X[i], y0 + 160, H.val[i].map(v => N(v)).join(','), { size: 14, fill: C.amber }));
      });
      k.push(T(OX, y0 + 12, 'output', { fill: C.green, size: 14 }), ...circ(OX, y0 + 50, r.out[0], C.green), ...circ(OX, y0 + 108, r.out[1], C.green));
    });
    const joined = use2 ? [...R[0].out, ...R[1].out] : R[0].out.slice();
    k.push(T(10, 415, 'joined', { anchor: 'start', bold: true, fill: C.amber }));
    joined.forEach((v, i) => k.push(...circ(150 + i * 85, 410, v, i < 2 ? C.cyan : C.violet)));
    svg.replaceChildren(...k);
    const lines = [];
    R.forEach((r, hd) => { if (hd === 1 && !use2) return;
      lines.push([`head ${hd + 1}: query ${N(q[hd][0])}, ${N(q[hd][1])}, 0, 0`, HEADS[hd].col],
        `  scaled scores ${r.sc.map(v => N(v, 2)).join(', ')}`,
        `  output ${N(r.out[0])}, ${N(r.out[1])}`); });
    lines.push([`joined (concatenation) = ${joined.map(v => N(v)).join(', ')}`, C.amber],
      'output projection: here it leaves the numbers unchanged');
    fbox(box, lines);
    note.textContent = 'The bars are the attention weights of each head; the numbers under the bars are that head’s values.';
    SL.forEach(o => { o.el.value = q[o.hd][o.j]; o.lab.textContent = `Head ${o.hd + 1} query, number ${o.j + 1}: ${N(q[o.hd][o.j])} `;
      o.el.disabled = o.hd === 1 && !use2; });
    useBtn.textContent = use2 ? 'Switch head two off' : 'Switch head two on';
    chal.update({ R, use2 });
  }
  draw();
}
