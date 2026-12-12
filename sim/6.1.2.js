// 6.1.2 Try it: estimator bias.
// Each day: 4 bottles (SD 2 ml). Recipe A = sample mean. Recipe B = halfway from the sample mean to the dial (500).
// Run many days and compare each recipe's long-run middle with the true value: bias = long-run mean − truth.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 380, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const DIAL = 500;
  let MU = 501, A = [], B = [], lucky = false, last = null;
  const day = () => {
    const b = Array.from({ length: 4 }, () => MU + 2 * gauss()), a = b.reduce((x, y) => x + y, 0) / 4, bb = (a + DIAL) / 2;
    A.push(a); B.push(bb); last = { a, bb }; if (chal.index === 1 && Math.abs(bb - MU) <= 0.1) lucky = true;
  };
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const mOut = h('b', { style: { color: C.amber, minWidth: '4em' } });
  const mIn = h('input', { type: 'range', min: 498, max: 504, step: 0.5, value: MU, style: { flex: '1 1 8rem' } });
  mIn.addEventListener('input', () => { MU = +mIn.value; A = []; B = []; last = null; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: does the recipe lean?'),
    h('p', { class: 'sub' }, 'Recipe A (cyan) takes the plain average of 4 bottles. Recipe B (pink) goes halfway from that average to the dial, 500.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('1 day', () => { day(); draw(); }, 'go'), btn('+10 days', () => { for (let i = 0; i < 10; i++) day(); draw(); }, 'go'),
          btn('+1000 days', () => { for (let i = 0; i < 1000; i++) day(); draw(); }, 'go'),
          btn('New data (clear)', () => { A = []; B = []; last = null; draw(); })),
        h('label', { class: 'sim-row' }, h('span', {}, 'True average (peek)'), mIn, mOut)),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With the true average 501, run at least 1000 days. Where do the two middles sit?',
      check: st => st.MU === 501 && st.n >= 1000, why: 'A’s middle is near 501 (no lean). B’s is near 500.5: a bias of −0.5 toward the dial.' },
    { text: 'Find a day where recipe B lands within 0.1 ml of the truth.',
      check: st => st.lucky, why: 'A lucky hit. B is still biased: bias is about the long run of the recipe, not one guess.' },
    { text: 'Set the true average to 500, the dial setting. What is B’s bias now?',
      check: st => st.MU === 500, why: 'Zero: halfway between 500 and 500 is 500. B only leans when the truth is away from the dial.' },
    { text: 'Set the true average to 503. What is B’s bias?',
      check: st => st.MU === 503, why: '−1.5: B centres halfway between 503 and 500, at 501.5.' },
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
    mOut.textContent = MU + ' ml';
    const k = [], n = A.length;
    k.push(s('line', { x1: px(MU), x2: px(MU), y1: 30, y2: 330, stroke: C.amber, 'stroke-width': 3, 'stroke-dasharray': '8 6' }));
    k.push(s('line', { x1: px(DIAL), x2: px(DIAL), y1: 30, y2: 330, stroke: C.muted, 'stroke-width': 1.5, 'stroke-dasharray': '3 5' }));
    k.push(T(px(MU) + (MU >= DIAL ? 6 : -6), 22, `truth ${MU}`, C.amber, 13, MU >= DIAL ? 'start' : 'end', 700));
    pile(k, A, 40, 170, C.cyan, 'A: plain average');
    pile(k, B, 200, 320, C.pink, 'B: halfway to 500');
    for (let g = 497; g <= 505; g += NARROW ? 2 : 1) k.push(T(px(g), 360, g, C.muted, 13));
    svg.replaceChildren(...k);
    const mA = n ? A.reduce((a, b) => a + b, 0) / n : 0, mB = n ? B.reduce((a, b) => a + b, 0) / n : 0;
    const f2 = x => (Math.round(x * 100) / 100).toFixed(2);
    fbox(box, [
      last ? `last day: A = ${f2(last.a)}, B = ${f2(last.bb)}` : 'press “1 day”',
      [n ? `A: long-run mean ${f2(mA)}, bias ${f2(mA - MU)}` : 'A: …', C.cyan],
      [n ? `B: long-run mean ${f2(mB)}, bias ${f2(mB - MU)}` : 'B: …', C.pink],
      [`theory: A bias 0, B bias (500 − ${MU}) ÷ 2 = ${fmt((DIAL - MU) / 2)}`, C.amber],
      `days: ${n}`]);
    note.textContent = 'Triangles mark each recipe’s long-run middle. Bias = long-run middle − truth (gold line). The grey dotted line is the dial, 500.';
    chal.update({ MU, n, lucky });
  }
  draw();
}
