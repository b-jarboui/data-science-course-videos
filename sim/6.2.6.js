// 6.2.6 Try it: the nonparametric bootstrap.
// Sami's 16 delivery times are cards in a hat. A resample draws 16 cards WITH replacement.
// Each resample gives a mean; the spread (SD) of many resampled means estimates the standard error (formula: 4 ÷ 4 = 1).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = NARROW ? 420 : 380, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const SAMI = [23, 25, 26, 26, 27, 28, 29, 30, 30, 31, 32, 33, 34, 34, 35, 37];
  let data = SAMI.slice(), means = [], lastCounts = null, leftSum = 0, isSami = true, clearedAt3 = false;
  const clear = () => { means = []; lastCounts = null; leftSum = 0; if (chal.index === 2) clearedAt3 = true; };
  const resample = () => {
    const c = new Array(16).fill(0); let t = 0;
    for (let i = 0; i < 16; i++) { const j = Math.floor(Math.random() * 16); c[j]++; t += data[j]; }
    means.push(t / 16); lastCounts = c; leftSum += c.filter(x => x === 0).length / 16;
  };
  const many = m => { for (let i = 0; i < m && means.length < 30000; i++) resample(); draw(); };
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: draw from your own sample'),
    h('p', { class: 'sub' }, 'Each card is one of Sami’s deliveries. A resample draws 16 cards, putting each card back before the next draw.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('1 resample', () => many(1), 'go'), btn('+1000', () => many(1000), 'go'), btn('+10000', () => many(10000), 'go'),
          btn('Clear pile', () => { clear(); draw(); })),
        h('div', { class: 'sim-row' },
          btn('New data (another sample)', () => { data = Array.from({ length: 16 }, () => Math.max(20, Math.min(40, Math.round(30 + 4 * gauss())))).sort((a, b) => a - b); isSami = false; clear(); draw(); }),
          btn('Sami’s data', () => { data = SAMI.slice(); isSami = true; clear(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Draw one resample. Which cards came out twice or more? Which never came out?',
      check: st => st.n >= 1, why: 'Because cards go back, some repeat and some are left out: each card has about a 1 in 3 chance of being left out.' },
    { text: 'On Sami’s data, make at least 10,000 resamples. Compare the bootstrap SE with the formula.',
      check: st => st.isSami && st.n >= 10000, why: 'About 0.97 to 0.98 against the formula’s 1: nearly the same, with no formula at all.' },
    { text: 'Clear the pile, make at least 1000 resamples of Sami’s data, and read the biggest mean. Can any resample beat Sami’s slowest delivery (37)?',
      check: st => st.isSami && st.clearedAt3 && st.n >= 1000, why: 'No resample can contain a time above 37, because Sami never saw one. The bootstrap cannot create new information.' },
  ]);

  const X0 = NARROW ? 18 : 28, X1 = VW - 18;
  function draw() {
    const k = [], n = means.length, perRow = NARROW ? 8 : 16, cw = (X1 - X0) / perRow;
    data.forEach((v, i) => {
      const r = Math.floor(i / perRow), cx = X0 + cw * (i % perRow + .5), cy = 50 + r * 64, cnt = lastCounts ? lastCounts[i] : 1;
      const off = lastCounts && cnt === 0, rep = lastCounts && cnt > 1;
      k.push(s('rect', { x: cx - cw * .42, y: cy - 18, width: cw * .84, height: 34, rx: 5, fill: off ? C.bg : rep ? C.amber : C.cyan, 'fill-opacity': off ? 1 : .25, stroke: off ? C.line : rep ? C.amber : C.cyan, 'stroke-dasharray': off ? '3 3' : null }));
      k.push(T(cx, cy + 5, v, off ? C.muted : C.ink, 13, 'middle', 700));
      if (rep) k.push(T(cx, cy + 34, '×' + cnt, C.amber, 13, 'middle', 700));
    });
    // pile of resampled means
    const HT = NARROW ? 200 : 150, HB = VH - 60, LO = 26, HI = 34, bw = 0.25, px = v => X0 + (v - LO) / (HI - LO) * (X1 - X0);
    const cnt = new Map(); means.forEach(m => { const b = Math.round((m - LO) / bw); cnt.set(b, (cnt.get(b) || 0) + 1); });
    let mx = 1; cnt.forEach(c => mx = Math.max(mx, c));
    cnt.forEach((c, b) => { const ht = c / mx * (HB - HT); k.push(s('rect', { x: px(LO + b * bw) - (px(bw) - px(0)) * .45, y: HB - ht, width: (px(bw) - px(0)) * .9, height: ht, fill: C.violet, 'fill-opacity': .7 })); });
    k.push(s('line', { x1: X0, x2: X1, y1: HB, y2: HB, stroke: C.line, 'stroke-width': 2 }));
    for (let g = 26; g <= 34; g += NARROW ? 2 : 1) k.push(T(px(g), HB + 22, g, C.muted, 13));
    k.push(T(X1, HB + 44, 'resampled mean (min)', C.muted, 13, 'end'));
    k.push(T(X0, HT - 12, n ? `${n} resampled means` : 'pile of resampled means', C.muted, 13, 'start', 700));
    svg.replaceChildren(...k);
    const dm = data.reduce((a, b) => a + b, 0) / 16, sd = Math.sqrt(data.reduce((a, b) => a + (b - dm) ** 2, 0) / 15);
    const mm = n ? means.reduce((a, b) => a + b, 0) / n : 0, bse = n > 1 ? Math.sqrt(means.reduce((a, b) => a + (b - mm) ** 2, 0) / (n - 1)) : 0;
    fbox(box, [
      `sample mean = ${fmt(dm)}, formula SE = ${sd.toFixed(2)} ÷ 4 = ${(sd / 4).toFixed(2)}`,
      n ? `last resample mean = ${means[n - 1].toFixed(2)}` : 'press “1 resample”',
      n > 1 ? [`bootstrap SE = SD of ${n} means = ${bse.toFixed(3)}`, C.violet] : ['bootstrap SE = …', C.muted],
      n ? [`left out per resample: ${(leftSum / n * 100).toFixed(1)}% of cards`, C.amber] : ['left out: …', C.muted],
      n ? `biggest mean so far: ${Math.max(...means).toFixed(2)} (slowest card ${Math.max(...data)})` : '']);
    note.textContent = 'Your sample is a small picture of the route, so drawing from the sample imitates drawing from the route.';
    chal.update({ n, isSami, clearedAt3 });
  }
  draw();
}
