// 6.2.4 Try it: the one-sample t interval.
// Same recipe as the normal net, but the cut-off comes from the t curve with n − 1 degrees of freedom.
// Sami: 30 ± 2.13 × 1 = 27.87 to 32.13. Change the sample size, draw new data, and test both nets' coverage.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 320, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const lgamma = z => { const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    z -= 1; let x = c[0]; for (let i = 1; i < 9; i++) x += c[i] / (z + i); const t = z + 7.5; return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x); };
  const tpdf = (x, v) => Math.exp(lgamma((v + 1) / 2) - lgamma(v / 2) - 0.5 * Math.log(v * Math.PI) - (v + 1) / 2 * Math.log(1 + x * x / v));
  const area0 = (f, b) => { const m = 400, hh = b / m; let sum = f(0) + f(b); for (let i = 1; i < m; i++) sum += f(i * hh) * (i % 2 ? 4 : 2); return sum * hh / 3; };
  const tcut = v => { const f = x => tpdf(x, v); let lo = 1, hi = 20; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (1 - 2 * area0(f, mid) > 0.05) lo = mid; else hi = mid; } return (lo + hi) / 2; };
  const cache = {}; const tc = v => cache[v] || (cache[v] = tcut(v));
  const SAMI = [23, 25, 26, 26, 27, 28, 29, 30, 30, 31, 32, 33, 34, 34, 35, 37];
  let data = SAMI.slice(), N = 16, test = null, isSami = true;
  const st = d => { const n = d.length, m = d.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)); return { n, m, sd, se: sd / Math.sqrt(n) }; };
  const newData = () => { data = Array.from({ length: N }, () => Math.max(19, Math.min(41, Math.round(30 + 4 * gauss())))); isSami = false; test = null; };
  const runTest = () => {
    const t = tc(N - 1); let ht = 0, hn = 0;
    for (let r = 0; r < 2000; r++) { const q = st(Array.from({ length: N }, () => 30 + 4 * gauss())); const d = Math.abs(q.m - 30); if (d <= t * q.se) ht++; if (d <= 1.96 * q.se) hn++; }
    test = { ht, hn, N }; draw();
  };
  newData();
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const nOut = h('b', { style: { color: C.amber, minWidth: '2.5em' } });
  const nIn = h('input', { type: 'range', min: 4, max: 30, step: 1, value: N, style: { flex: '1 1 8rem' } });
  nIn.addEventListener('input', () => { N = +nIn.value; newData(); draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: an honest net for the mean'),
    h('p', { class: 'sub' }, 'The pink net uses the t cut-off; the grey net uses 1.96. Change the sample size and see which one keeps its promise.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('label', { class: 'sim-row' }, h('span', {}, 'Sample size n'), nIn, nOut),
        h('div', { class: 'sim-row' },
          btn('New data', () => { newData(); draw(); }),
          btn('Sami’s data', () => { data = SAMI.slice(); N = 16; nIn.value = 16; isSami = true; test = null; draw(); }),
          btn('Test 2000 samples', runTest, 'go'))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Press “Sami’s data” and read the six steps of the t net.',
      check: st => st.isSami, why: '30 ± 2.13 × 1: about 27.9 to 32.1 minutes, a little wider than the normal net.' },
    { text: 'Set the sample size to 4. What happens to the cut-off and the net?',
      check: st => st.N === 4, why: 'With 3 degrees of freedom the cut-off is 3.18, and the net gets much wider.' },
    { text: 'With n = 4, test 2000 samples. Which net keeps the 95% promise?',
      check: st => st.test && st.test.N === 4, why: 'The t net catches about 95%; the 1.96 net only about 85 to 86%. Small samples need the t cut-off.' },
    { text: 'Now n = 30, test again. How different are the two nets?',
      check: st => st.test && st.test.N >= 30, why: 'Almost the same: with lots of data, t and normal give nearly the same cut-off.' },
  ]);

  const X0 = NARROW ? 18 : 28, X1 = VW - 18, LO = 18, HI = 42, AY = 130;
  const px = v => X0 + (Math.max(LO, Math.min(HI, v)) - LO) / (HI - LO) * (X1 - X0);
  function draw() {
    nOut.textContent = N;
    const q = st(data), t = tc(N - 1), k = [], stack = new Map();
    data.forEach(v => { const c = stack.get(v) || 0; stack.set(v, c + 1); k.push(s('circle', { cx: px(v), cy: AY - 9 - c * 13, r: 6, fill: C.cyan, 'fill-opacity': .85 })); });
    k.push(s('line', { x1: X0, x2: X1, y1: AY, y2: AY, stroke: C.line, 'stroke-width': 2 }));
    for (let g = 20; g <= 40; g += NARROW ? 5 : 2) k.push(T(px(g), AY + 22, g, C.muted, 13));
    const nets = [[t, C.pink, 't', 200], [1.96, C.muted, 'normal', 262]];
    nets.forEach(([c, col, nm, y]) => {
      const lo = q.m - c * q.se, hi = q.m + c * q.se;
      k.push(s('line', { x1: px(lo), x2: px(hi), y1: y, y2: y, stroke: col, 'stroke-width': 8, 'stroke-linecap': 'round' }), s('circle', { cx: px(q.m), cy: y, r: 6, fill: C.ink }));
      k.push(T((X0 + X1) / 2, y - 16, `${nm}: ${lo.toFixed(2)} to ${hi.toFixed(2)}`, col, 14, 'middle', 700));
    });
    k.push(T(X1, 300, 'minutes', C.muted, 13, 'end'));
    svg.replaceChildren(...k);
    fbox(box, [
      `1 estimate: mean = ${q.m.toFixed(2)}`,
      `2 SE = ${q.sd.toFixed(2)} ÷ √${N} = ${q.se.toFixed(3)}`,
      `3 df = ${N} − 1 = ${N - 1}`,
      `4 t cut-off = ${t.toFixed(2)}`,
      `5 margin = ${t.toFixed(2)} × ${q.se.toFixed(3)} = ${(t * q.se).toFixed(2)}`,
      [`6 net: ${(q.m - t * q.se).toFixed(2)} to ${(q.m + t * q.se).toFixed(2)}`, C.pink],
      test ? [`test n=${test.N}: t ${(test.ht / 20).toFixed(1)}%, 1.96 ${(test.hn / 20).toFixed(1)}%`, C.green] : ['test: press “Test 2000 samples”', C.muted]]);
    note.textContent = 'The net is about the average delivery, not single ones: single deliveries vary much more.';
    chal.update({ isSami, N, test });
  }
  draw();
}
