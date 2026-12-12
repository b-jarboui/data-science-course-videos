// 6.2.7 Try it: percentile bootstrap intervals.
// Resample Sami's 16 times, take the median (or mean) of each resample, pile them up,
// and cut 2.5% from each end: the middle 95% is the net. Sami's median: about 27 to 33 minutes.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 330, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const SAMI = [23, 25, 26, 26, 27, 28, 29, 30, 30, 31, 32, 33, 34, 34, 35, 37];
  const LVS = [80, 90, 95, 99];
  let stat = 'median', lv = 95, vals = [];
  const med = a => { const b = a.slice().sort((x, y) => x - y); return (b[7] + b[8]) / 2; };
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  const run = m => { const f = stat === 'median' ? med : avg; for (let r = 0; r < m && vals.length < 30000; r++) { const d = []; for (let i = 0; i < 16; i++) d.push(SAMI[Math.floor(Math.random() * 16)]); vals.push(f(d)); } draw(); };
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const statBtn = btn('', () => { stat = stat === 'median' ? 'mean' : 'median'; vals = []; draw(); });
  const lvBtns = LVS.map(l => btn(`${l}%`, () => { lv = l; draw(); }));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: read the net from the pile'),
    h('p', { class: 'sub' }, 'Each resample gives one median. Pile up thousands, then cut the same share off each end. The middle is the net.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('+100 resamples', () => run(100), 'go'), btn('+10000 resamples', () => run(10000), 'go'),
          btn('New data (clear pile)', () => { vals = []; draw(); })),
        h('div', { class: 'sim-row' }, ...lvBtns),
        h('div', { class: 'sim-row' }, statBtn)),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Make at least 10,000 resampled medians. Read the 95% net.',
      check: st => st.stat === 'median' && st.n >= 10000 && st.lv === 95, why: 'About 27 to 33 minutes. The pile is lumpy: a median of whole minutes can only be a whole or half minute.' },
    { text: 'Switch to the mean and make 10,000 resamples. Which net is narrower?',
      check: st => st.stat === 'mean' && st.n >= 10000 && st.lv === 95, why: 'The mean’s net, about 28 to 32: a median of 16 values jumps around more than their mean.' },
    { text: 'Change the level to 80%. What happens to the net?',
      check: st => st.lv === 80 && st.n >= 1000, why: 'It gets shorter: cutting 10% from each end keeps a smaller middle, which catches the truth less often.' },
    { text: 'Clear the pile and make only 100 resamples, twice. Do the ends move?',
      check: st => st.n >= 100 && st.n <= 300 && st.lv === 95, why: 'Yes, a few hundred give shaky ends. Thousands of resamples are better.' },
  ]);

  const X0 = NARROW ? 18 : 28, X1 = VW - 18, LO = 24, HI = 36, HB = 250, HT = 50;
  const px = v => X0 + (v - LO) / (HI - LO) * (X1 - X0);
  function draw() {
    statBtn.textContent = stat === 'median' ? 'Statistic: median (switch to mean)' : 'Statistic: mean (switch to median)';
    lvBtns.forEach((e, i) => e.className = 'sim-btn ' + (LVS[i] === lv ? 'go' : ''));
    const n = vals.length, k = [], sorted = vals.slice().sort((a, b) => a - b);
    const cutN = Math.floor(n * (100 - lv) / 200), lo = n ? sorted[Math.max(0, cutN - 1)] : null, hi = n ? sorted[n - Math.max(1, cutN)] : null;
    const bw = stat === 'median' ? 0.5 : 0.125, cnt = new Map();
    vals.forEach(v => { const b = Math.round((v - LO) / bw); cnt.set(b, (cnt.get(b) || 0) + 1); });
    let mx = 1; cnt.forEach(c => mx = Math.max(mx, c));
    const w = Math.max(2, (px(bw) - px(0)) * (stat === 'median' ? 0.6 : 0.9));
    cnt.forEach((c, b) => { const v = LO + b * bw, ht = c / mx * (HB - HT); k.push(s('rect', { x: px(v) - w / 2, y: HB - ht, width: w, height: ht, fill: n && (v < lo || v > hi) ? C.pink : C.violet, 'fill-opacity': .75 })); });
    if (n) [lo, hi].forEach(v => k.push(s('line', { x1: px(v), x2: px(v), y1: HB, y2: HT - 10, stroke: C.amber, 'stroke-width': 2.5, 'stroke-dasharray': '6 4' })));
    if (n) k.push(T((X0 + X1) / 2, 26, `${lv}% net: ${fmt(lo)} to ${fmt(hi)} min`, C.amber, 15, 'middle', 700));
    k.push(s('line', { x1: X0, x2: X1, y1: HB, y2: HB, stroke: C.line, 'stroke-width': 2 }));
    for (let g = 24; g <= 36; g += 2) k.push(T(px(g), HB + 22, g, C.muted, 13));
    k.push(T(X1, HB + 44, `resampled ${stat} (min)`, C.muted, 13, 'end'));
    svg.replaceChildren(...k);
    const at30 = n ? vals.filter(v => v === 30).length / n : 0;
    fbox(box, [
      `Sami’s ${stat}: ${stat === 'median' ? '(30 + 30) ÷ 2 = 30' : '480 ÷ 16 = 30'}`,
      `resamples: ${n}`,
      `cut ${((100 - lv) / 2)}% each end = ${cutN} values`,
      n ? [`net: ${fmt(lo)} to ${fmt(hi)} minutes`, C.amber] : ['net: make resamples first', C.muted],
      n && stat === 'median' ? [`exactly 30: ${(at30 * 100).toFixed(1)}% of medians`, C.violet] : '']);
    note.textContent = 'No bell curve, no t cut-off, no spread formula: the two ends come straight from the sorted pile.';
    chal.update({ stat, n, lv });
  }
  draw();
}
