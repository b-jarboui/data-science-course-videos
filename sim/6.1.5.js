// 6.1.5 Try it: consistency.
// More bottles per day: recipe A (plain average, SE = 2/√n) closes in on the truth 501.
// Recipe B (halfway to 500) also gets thinner, but stays centred near 500.5: it is not consistent.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 380, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const DIAL = 500, MU = 501, SIZES = [4, 16, 64, 256];
  let N = 4, M = 1, A = [], B = [];
  const run = () => { A = []; B = []; for (let d = 0; d < 1000; d++) { let t = 0; for (let i = 0; i < N; i++) t += MU + 2 * gauss(); const a = t / N; A.push(a); B.push((a + DIAL) / 2); } draw(); };
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const nBtns = SIZES.map(z => btn(`${z} bottles`, () => { N = z; A = []; B = []; draw(); }));
  const mOut = h('b', { style: { color: C.amber, minWidth: '3.5em' } });
  const mIn = h('input', { type: 'range', min: 0.25, max: 1, step: 0.25, value: M, style: { flex: '1 1 8rem' } });
  mIn.addEventListener('input', () => { M = +mIn.value; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: more bottles, closer guesses?'),
    h('p', { class: 'sub' }, 'Choose how many bottles the inspector measures each day, then run 1000 days. Count the days that land within the margin of the truth.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...nBtns),
        h('div', { class: 'sim-row' }, btn('Run 1000 days', run, 'go'), btn('New data (clear)', () => { A = []; B = []; draw(); })),
        h('label', { class: 'sim-row' }, h('span', {}, 'Margin'), mIn, mOut)),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Run 1000 days with 4, then 16, then 64 bottles. How often is A within 1 ml?',
      check: st => st.seen.has(4) && st.seen.has(16) && st.seen.has(64), why: 'About 68, then 95, then almost 100 days in 100: A closes in on the truth.' },
    { text: 'With 16 bottles, compare the two error scores.',
      check: st => st.N === 16 && st.n, why: 'A about 0.25, B about 0.31: with more data, B’s fixed lean becomes the biggest part of its error, so A wins.' },
    { text: 'Set the margin to 0.25 ml and use 256 bottles. How often is B within the margin?',
      check: st => st.N === 256 && st.M === 0.25 && st.n, why: 'Almost never: B gets thin in the wrong place, near 500.5. More data shrinks its scatter, never its lean.' },
  ]);

  const seen = new Set();
  const X0 = NARROW ? 18 : 28, X1 = VW - 18, LO = 497, HI = 505;
  const px = v => X0 + (v - LO) / (HI - LO) * (X1 - X0);
  function pile(k, arr, y0, y1, col, label) {
    const cnt = new Map(); let mx = 1, bw = 0.1;
    arr.forEach(v => { const b = Math.round((v - LO) / bw); const c = (cnt.get(b) || 0) + 1; cnt.set(b, c); mx = Math.max(mx, c); });
    cnt.forEach((c, b) => { const ht = c / mx * (y1 - y0 - 20); k.push(s('rect', { x: px(LO + b * bw) - 1.5, y: y1 - ht, width: Math.max(2, px(LO + bw) - px(LO) - .5), height: ht, fill: col, 'fill-opacity': .75 })); });
    k.push(s('line', { x1: X0, x2: X1, y1, y2: y1, stroke: C.line, 'stroke-width': 2 }));
    k.push(T(X0, y0 + 4, label, col, 14, 'start', 700));
  }
  function draw() {
    nBtns.forEach((e, i) => e.className = 'sim-btn ' + (SIZES[i] === N ? 'go' : '')); mOut.textContent = M + ' ml';
    const n = A.length; if (n) seen.add(N);
    const k = [];
    k.push(s('rect', { x: px(MU - M), y: 30, width: px(MU + M) - px(MU - M), height: 300, fill: C.green, 'fill-opacity': .1 }));
    k.push(s('line', { x1: px(MU), x2: px(MU), y1: 30, y2: 330, stroke: C.amber, 'stroke-width': 3, 'stroke-dasharray': '8 6' }), T(px(MU) + 6, 22, `truth ${MU}`, C.amber, 13, 'start', 700));
    pile(k, A, 40, 170, C.cyan, 'A: plain average');
    pile(k, B, 200, 320, C.pink, 'B: halfway to 500');
    for (let g = 498; g <= 504; g += NARROW ? 2 : 1) k.push(T(px(g), 360, g, C.muted, 13));
    svg.replaceChildren(...k);
    const inA = n ? A.filter(v => Math.abs(v - MU) <= M).length : 0, inB = n ? B.filter(v => Math.abs(v - MU) <= M).length : 0;
    const mse = arr => arr.reduce((a, v) => a + (v - MU) ** 2, 0) / arr.length, f2 = x => x.toFixed(2);
    fbox(box, [
      `A: SE = 2 ÷ √${N} = ${fmt(2 / Math.sqrt(N))}, bias 0`,
      `B: SD = ${fmt(1 / Math.sqrt(N))}, bias −0.5 (never shrinks)`,
      [n ? `within ${M} ml: A ${inA}/1000, B ${inB}/1000` : 'press “Run 1000 days”', C.green],
      n ? [`error score: A ${f2(mse(A))}, B ${f2(mse(B))}`, C.amber] : ['error score: …', C.muted]]);
    note.textContent = 'A consistent recipe stays centred as you zoom in. B’s view drifts to the side: more data only makes it more confidently wrong.';
    chal.update({ seen, N, M, n });
  }
  draw();
}
