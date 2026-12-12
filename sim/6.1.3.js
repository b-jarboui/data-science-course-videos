// 6.1.3 Try it: estimator variance.
// Recipe A = average of 4 bottles (SD 2, so SE 1, variance 1). Recipe B = 500 + k × (average − 500), k = 0.5 in the lesson.
// B cuts every jump by k, so its variance is k² × 1. Measure the scatter of each recipe around its OWN centre.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 380, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const DIAL = 500, MU = 501;
  let K = 0.5, A = [], B = [];
  const day = () => { let t = 0; for (let i = 0; i < 4; i++) t += MU + 2 * gauss(); const a = t / 4; A.push(a); B.push(DIAL + K * (a - DIAL)); };
  const stats = arr => { const n = arr.length, m = arr.reduce((a, b) => a + b, 0) / n; return { m, v: arr.reduce((a, b) => a + (b - m) ** 2, 0) / n }; };
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const kOut = h('b', { style: { color: C.amber, minWidth: '3em' } });
  const kIn = h('input', { type: 'range', min: 0, max: 1, step: 0.1, value: K, style: { flex: '1 1 8rem' } });
  kIn.addEventListener('input', () => { K = +kIn.value; B = A.map(a => DIAL + K * (a - DIAL)); draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: how much do the guesses scatter?'),
    h('p', { class: 'sub' }, 'Run many days. Each hill shows one recipe’s guesses. The variance measures how widely they wander from their own centre.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('+10 days', () => { for (let i = 0; i < 10; i++) day(); draw(); }, 'go'),
          btn('+1000 days', () => { for (let i = 0; i < 1000; i++) day(); draw(); }, 'go'),
          btn('New data (clear)', () => { A = []; B = []; draw(); })),
        h('label', { class: 'sim-row' }, h('span', {}, 'B keeps this share of the gap'), kIn, kOut)),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With B going halfway (0.5), run at least 1000 days. Compare the two variances.',
      check: st => st.K === 0.5 && st.n >= 1000, why: 'B’s variance is about a quarter of A’s: half the distance, squared, is a quarter.' },
    { text: 'Set B to keep the whole gap (1.0). What happens?',
      check: st => st.K === 1 && st.n >= 100, why: 'B becomes recipe A: same hill, same variance of about 1.' },
    { text: 'Set B to keep nothing (0). Its variance is zero. Is it a good recipe?',
      check: st => st.K === 0 && st.n >= 100, why: 'No: it always says 500. Perfectly steady and always wrong, like a clock that is five minutes slow.' },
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
    kOut.textContent = K.toFixed(1);
    const k = [], n = A.length;
    k.push(s('line', { x1: px(MU), x2: px(MU), y1: 30, y2: 330, stroke: C.amber, 'stroke-width': 3, 'stroke-dasharray': '8 6' }), T(px(MU) + 6, 22, `truth ${MU}`, C.amber, 13, 'start', 700));
    pile(k, A, 40, 170, C.cyan, 'A: plain average');
    pile(k, B, 200, 320, C.pink, `B: keeps ${K.toFixed(1)} of the gap`);
    for (let g = 497; g <= 505; g += NARROW ? 2 : 1) k.push(T(px(g), 360, g, C.muted, 13));
    svg.replaceChildren(...k);
    const a = n ? stats(A) : null, b = n ? stats(B) : null, f2 = x => x.toFixed(2);
    fbox(box, [
      `variance = average of (guess − own centre)²`,
      [a ? `A: centre ${f2(a.m)}, variance ${f2(a.v)}` : 'A: …', C.cyan],
      [b ? `B: centre ${f2(b.m)}, variance ${f2(b.v)}` : 'B: …', C.pink],
      [`theory: A = 1² = 1,  B = ${K.toFixed(1)}² = ${fmt(Math.round(K * K * 100) / 100)}`, C.amber],
      a && a.v > 0 ? [`B ÷ A = ${f2(b.v / a.v)}`, C.green] : ['B ÷ A = …', C.muted]]);
    note.textContent = 'Variance measures distance from the recipe’s own centre, not from the truth. A tight hill can still sit off the gold line.';
    chal.update({ K: Math.round(K * 10) / 10, n });
  }
  draw();
}
