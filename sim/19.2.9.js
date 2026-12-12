// 19.2.9 Try it: follow fell through one transformer block, step by step, and see the prediction.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const E = Math.E, A0 = [2 * E / (3 + E), 2 / (3 + E), 2 / (3 + E), (E - 3) / (3 + E)];   // joined output of the two heads
  const X = [0, 0, 0, 1], W2 = [[1, 3, -1, -3], [0, 1, 0, 1]];
  const NAMES = ['input (fell)', 'attention (2 heads)', '+ residual', 'layer norm', 'middle + ReLU', 'feed-forward', '+ residual', 'layer norm', 'prediction'];
  let A = A0.slice(), res = true, stage = 0, timer = 0, randomData = 0, seen = new Set();
  const N = (x, d = 2) => String(Math.round(x * 10 ** d) / 10 ** d || 0).replace('-', '−');

  const svg = s('svg', { viewBox: '0 0 480 450' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const playBtn = btn('Play', () => (timer ? stop() : play()));
  const resBtn = btn('', () => { res = !res; stage = 0; stop(); draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: one transformer block'),
    h('p', { class: 'sub' }, 'Press Step to send fell through the block: attention, residual, layer norm, feed-forward, residual, layer norm, then the prediction.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Step', () => { stop(); next(); }, 'go'), playBtn, btn('Back to start', () => { stop(); stage = 0; draw(); })),
        h('div', { class: 'sim-row' }, resBtn,
          btn('New data', () => { stop(); A = A.map(() => Math.round((Math.random() * 2 - 1) * 100) / 100); randomData++; stage = 0; draw(); }),
          btn('Reset', () => { stop(); A = A0.slice(); res = true; stage = 0; randomData = 0; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const ln = v => { const m = v.reduce((a, b) => a + b, 0) / 4, c = v.map(x => x - m), vr = c.reduce((a, b) => a + b * b, 0) / 4;
    return { m, sd: Math.sqrt(vr), out: c.map(x => x / Math.sqrt(vr < 1e-12 ? vr + 1e-5 : vr)) }; };
  const compute = () => {
    const r1 = res ? X.map((x, i) => x + A[i]) : A.slice(), n1 = ln(r1);
    const pre = [n1.out[0], n1.out[1]], mid = pre.map(x => Math.max(0, x));
    const f = [0, 1, 2, 3].map(j => mid[0] * W2[0][j] + mid[1] * W2[1][j]);
    const r2 = res ? n1.out.map((x, i) => x + f[i]) : f, n2 = ln(r2), y = n2.out;
    const down = y[0] + y[1], up = y[2] + y[3], pd = 1 / (1 + Math.exp(up - down));
    return { rows: [X, A, r1, n1.out, mid, f, r2, y], n1, n2, pre, down, up, pd };
  };
  const chal = challenges(ch, [
    { text: 'Press Step until the model makes its prediction.', check: st => st.stage === 8,
      why: 'Down gets about 98.2%, so the model completes: the red cup fell down.' },
    { text: 'Switch the residual connections off and run to the end. Does it still predict down?', check: st => !st.res && st.stage === 8,
      why: 'With the lesson numbers it still says down, but every number after attention changes: the block has lost fell’s original vector.' },
    { text: 'Press New data and run to the end, two times. Is the final vector always centred on 0?', check: st => st.seen >= 2,
      why: 'Yes: the last layer norm always makes the mean 0 and the spread 1, whatever comes in.' },
  ]);

  function next() { if (stage < 8) { stage++; draw(); } }
  function play() { if (stage >= 8) stage = 0; playBtn.textContent = 'Pause'; timer = setInterval(() => { next(); if (stage >= 8) stop(); }, 650); draw(); }
  function stop() { clearInterval(timer); timer = 0; playBtn.textContent = 'Play'; }
  const T = (px, py, str, o = {}) => s('text', { x: px, y: py, fill: o.fill || C.ink, 'font-size': o.size || 15,
    'text-anchor': o.anchor || 'middle', 'font-weight': o.bold ? 700 : null, 'font-family': 'Consolas, monospace' }, str);
  const ry = i => 30 + i * 48, cx = j => 236 + j * 66;

  function draw() {
    const P = compute(), k = [];
    for (let i = 0; i <= 8; i++) {
      const y = ry(i), on = i <= stage, cur = i === stage, skip = !res && (i === 2 || i === 6);
      if (cur) k.push(s('rect', { x: 2, y: y - 22, width: 476, height: 44, rx: 10, fill: '#ffffff', 'fill-opacity': 0.06, stroke: C.cyan }));
      if (i > 0) k.push(s('line', { x1: 200, x2: 200, y1: y - 30, y2: y - 18, stroke: C.line, 'stroke-width': 2 }));
      k.push(T(10, y + 5, NAMES[i] + (skip ? ' (off)' : ''), { anchor: 'start', size: 15, fill: on ? (skip ? C.muted : C.ink) : C.muted }));
      if (i === 8) {
        k.push(T(300, y + 5, on ? `down ${N(P.pd * 100, 1)}%` : 'down ?', { size: 16, bold: true, fill: on ? C.green : C.muted }),
          T(420, y + 5, on ? `up ${N((1 - P.pd) * 100, 1)}%` : 'up ?', { size: 16, bold: true, fill: on ? C.pink : C.muted }));
        continue;
      }
      P.rows[i].forEach((v, j) => {
        const col = i === 4 ? C.violet : i === 7 ? C.green : C.cyan;
        k.push(s('circle', { cx: cx(j), cy: y, r: 21, fill: on ? '#1d2a4a' : C.bg, stroke: on ? col : C.line, 'stroke-width': 1.5 }),
          T(cx(j), y + 5, on ? N(v) : '?', { size: 14, bold: true, fill: on ? col : C.muted }));
      });
    }
    svg.replaceChildren(...k);
    const L = [];
    if (stage >= 1) L.push(`attention = ${P.rows[1].map(v => N(v, 3)).join(', ')}`);
    if (stage >= 2) L.push(res ? `input + attention = ${P.rows[2].map(v => N(v, 3)).join(', ')}` : ['residual off: keep the attention output only', C.muted]);
    if (stage >= 3) L.push(`layer norm (mean ${N(P.n1.m, 3)}, sd ${N(P.n1.sd, 3)})`);
    if (stage >= 4) L.push(`middle = ${N(P.pre[0])}, ${N(P.pre[1])} → ReLU → ${N(P.rows[4][0])}, ${N(P.rows[4][1])}`);
    if (stage >= 5) L.push(`feed-forward = ${N(P.rows[4][0])}×(1,3,−1,−3) + ${N(P.rows[4][1])}×(0,1,0,1)`);
    if (stage >= 7) L.push([`layer norm (mean ${N(P.n2.m)}, sd ${N(P.n2.sd)}) = ${P.rows[7].map(v => N(v)).join(', ')}`, C.green]);
    if (stage >= 8) L.push(`down = y1 + y2 = ${N(P.down)},  up = y3 + y4 = ${N(P.up)}`, [`softmax: down ${N(P.pd * 100, 1)}%, up ${N((1 - P.pd) * 100, 1)}%`, C.amber]);
    if (!L.length) L.push('fell starts as 0, 0, 0, 1. Press Step.');
    fbox(box, L);
    note.textContent = 'Attention shares information between tokens; the feed-forward network works on fell alone. Passing through the block does not change any weights.';
    resBtn.textContent = res ? 'Residual connections: ON' : 'Residual connections: OFF';
    if (stage === 8 && randomData) seen.add(randomData);
    chal.update({ stage, res, seen: seen.size });
  }
  draw();
  return () => clearInterval(timer);
}
