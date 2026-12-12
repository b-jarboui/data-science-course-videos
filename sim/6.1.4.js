// 6.1.4 Try it: mean squared error.
// Errors are measured from the truth (gold line). MSE = average squared error = variance + bias².
// A = average of 4 bottles (variance 1, bias 0). B = 500 + k × (A − 500): variance k², bias (k − 1)(truth − 500).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 380, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const slider = (label, min, max, step, val, on) => {
    const out = h('b', { style: { minWidth: '3.5em', color: C.amber } });
    const inp = h('input', { type: 'range', min, max, step, value: val, style: { flex: '1 1 8rem' } });
    inp.addEventListener('input', () => on(+inp.value));
    return { el: h('label', { class: 'sim-row', style: { marginTop: '.5rem' } }, h('span', {}, label), inp, out), inp, out };
  };
  const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const DIAL = 500;
  let MU = 501, K = 0.5, devs = [];   // devs: sample mean − truth, one per day
  const day = () => { let t = 0; for (let i = 0; i < 4; i++) t += 2 * gauss(); devs.push(t / 4); };
  const A = () => devs.map(d => MU + d), B = () => devs.map(d => DIAL + K * (MU + d - DIAL));
  const mse = arr => arr.reduce((a, v) => a + (v - MU) ** 2, 0) / arr.length;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const sM = slider('True average', 498, 504, 0.5, MU, v => { MU = v; draw(); });
  const sK = slider('B keeps (k)', 0, 1, 0.1, K, v => { K = v; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: one fair score for both recipes'),
    h('p', { class: 'sub' }, 'Every guess is scored by its squared distance to the truth. Smaller is better. Move the truth and the recipe B setting.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('+10 days', () => { for (let i = 0; i < 10; i++) day(); draw(); }, 'go'),
          btn('+1000 days', () => { for (let i = 0; i < 1000; i++) day(); draw(); }, 'go'),
          btn('New data (clear)', () => { devs = []; draw(); })),
        sM.el, sK.el),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Truth 501, B halfway (k = 0.5): run at least 1000 days. Which recipe scores better?',
      check: st => st.MU === 501 && st.K === 0.5 && st.n >= 1000, why: 'B: about 0.5 against A’s 1. Variance ¼ plus bias² ¼. A little lean bought a lot less scatter.' },
    { text: 'Move the truth to 503 (a repair). Who wins now?',
      check: st => st.MU === 503 && st.K === 0.5, why: 'A. B’s bias is −1.5, squared 2.25, so B scores 0.25 + 2.25 = 2.5.' },
    { text: 'With the truth at 502, find the k that gives B its smallest score.',
      check: st => st.MU === 502 && st.K === 0.8, why: 'k = 0.8: variance 0.64 + bias² 0.16 = 0.8, still below A’s 1. The best lean depends on the hidden truth.' },
  ]);

  const X0 = NARROW ? 18 : 28, X1 = VW - 18, LO = 496, HI = 506;
  const px = v => X0 + (v - LO) / (HI - LO) * (X1 - X0);
  function pile(k, arr, y0, y1, col, label) {
    const cnt = new Map(); let mx = 1;
    arr.forEach(v => { const b = Math.round((v - LO) / 0.25); const c = (cnt.get(b) || 0) + 1; cnt.set(b, c); mx = Math.max(mx, c); });
    cnt.forEach((c, b) => { const ht = c / mx * (y1 - y0 - 20); k.push(s('rect', { x: px(LO + b * 0.25) - 3, y: y1 - ht, width: Math.max(3, px(LO + 0.25) - px(LO) - 1), height: ht, fill: col, 'fill-opacity': .7 })); });
    k.push(s('line', { x1: X0, x2: X1, y1, y2: y1, stroke: C.line, 'stroke-width': 2 }));
    if (arr.length) { const m = arr.reduce((a, b) => a + b, 0) / arr.length; k.push(s('path', { d: `M${px(m)},${y1 + 2} l-8,14 h16 z`, fill: col })); }
    k.push(T(X0, y0 + 4, label, col, 14, 'start', 700));
  }
  function draw() {
    sM.out.textContent = MU; sK.out.textContent = K.toFixed(1);
    const k = [], n = devs.length, a = A(), b = B();
    k.push(s('line', { x1: px(MU), x2: px(MU), y1: 30, y2: 330, stroke: C.amber, 'stroke-width': 3, 'stroke-dasharray': '8 6' }), T(px(MU) + 6, 22, `truth ${MU}`, C.amber, 13, 'start', 700));
    pile(k, a, 40, 170, C.cyan, 'A: plain average');
    pile(k, b, 200, 320, C.pink, `B: k = ${K.toFixed(1)}`);
    for (let g = 497; g <= 505; g += NARROW ? 2 : 1) k.push(T(px(g), 360, g, C.muted, 13));
    svg.replaceChildren(...k);
    const vB = K * K, bias = (K - 1) * (MU - DIAL), tB = vB + bias * bias, f2 = x => (Math.round(x * 100) / 100).toFixed(2);
    fbox(box, [
      'MSE = variance + bias²',
      [`A: 1 + 0² = 1`, C.cyan],
      [`B: ${f2(vB)} + (${f2(bias)})² = ${f2(tB)}`, C.pink],
      n ? [`sim: A ${f2(mse(a))}, B ${f2(mse(b))}  (${n} days)`, C.green] : ['sim: run some days', C.muted],
      [tB < 1 ? 'B wins here' : tB > 1 ? 'A wins here' : 'a tie', C.amber]]);
    note.textContent = 'Each error = bias step (gold line → hill centre) + scatter step (centre → guess). The scatter steps average out, so only these two pieces remain.';
    chal.update({ MU, K: Math.round(K * 10) / 10, n });
  }
  draw();
}
