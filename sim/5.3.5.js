// 5.3.5 Try it: sampling distributions.
// Each morning the depot checks a batch of 4 parcels and takes the batch mean.
// Repeat many batches and pile up the means: that pile is the sampling distribution of the batch mean.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 380, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const delay = () => { const u = Math.random(); return u < .4 ? 0 : u < .7 ? 10 : u < .9 ? 20 : 30; };
  let B = 4, means = [], lastBatch = null, oneByOne = 0;
  const clear = () => { means = []; lastBatch = null; oneByOne = 0; };
  const VIDEO = [[30, 0, 20, 0], [10, 0, 10, 20], [10, 30, 20, 0]];   // the lesson's first three batches: means 12.5, 10, 15
  const batch = (fromVideo = false) => { const d = fromVideo && B === 4 && means.length < 3 && means.length === oneByOne ? VIDEO[means.length].slice() : Array.from({ length: B }, delay); lastBatch = d; means.push(d.reduce((a, b) => a + b, 0) / B); };
  const many = m => { for (let i = 0; i < m; i++) batch(); draw(); };

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const bOut = h('b', { style: { color: C.amber, minWidth: '2em' } });
  const bIn = h('input', { type: 'range', min: 1, max: 10, step: 1, value: B, style: { flex: '1 1 8rem' } });
  bIn.addEventListener('input', () => { B = +bIn.value; clear(); draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: pile up the batch means'),
    h('p', { class: 'sub' }, 'One batch gives one mean, one dot on the line. Repeat many batches and watch the pile grow. Your first three single batches are the video’s (12.5, 10, 15); after that they are random, so your pile will differ a little from the video’s.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('1 batch', () => { batch(true); oneByOne++; draw(); }, 'go'), btn('+100 batches', () => many(100), 'go'), btn('+1000 batches', () => many(1000), 'go'),
          btn('New data (clear)', () => { clear(); draw(); })),
        h('label', { class: 'sim-row' }, h('span', {}, 'Parcels per batch'), bIn, bOut)),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Make 3 batches one at a time. Do the three batch means agree?',
      check: st => st.oneByOne >= 3, why: 'Usually not: each batch mean changes just because of chance (with 4 parcels, two batches can still tie).' },
    { text: 'With batches of 4, pile up at least 1000 batch means. Where is the middle?',
      check: st => st.B === 4 && st.n >= 1000, why: 'Near 10, the true mean. The pile is narrower than single parcels, with a width of about 5 minutes.' },
    { text: 'Set the batch size to 1 and make 1000 batches. What does the pile look like now?',
      check: st => st.B === 1 && st.n >= 1000, why: 'Just the single-parcel bars: tallest at 0. Averaging several parcels is what moves the peak to the middle.' },
  ]);

  const X0 = NARROW ? 18 : 28, X1 = VW - 18, HB = 300, HT = 90;
  const px = v => X0 + v / 30 * (X1 - X0);
  function draw() {
    bOut.textContent = B;
    const k = [], n = means.length;
    k.push(T(X0, 24, lastBatch ? (NARROW && B > 6 ? `last batch: ${B} parcels` : `last batch: ${lastBatch.join(', ')}`) : 'press “1 batch”', C.muted, 13, 'start'));
    if (lastBatch) k.push(T(X0, 48, `mean = ${lastBatch.reduce((a, b) => a + b, 0)} ÷ ${B} = ${fmt(means[n - 1])}`, C.cyan, 14, 'start', 700));
    const map = new Map(); means.forEach(m => { const key = Math.round(m * 1000) / 1000; map.set(key, (map.get(key) || 0) + 1); });
    let mx = 1; map.forEach(c => mx = Math.max(mx, c));
    const bw = Math.max(3, Math.min(26, (px(10 / B) - px(0)) * 0.8));
    map.forEach((c, v) => { const ht = c / mx * (HB - HT); k.push(s('rect', { x: px(v) - bw / 2, y: HB - ht, width: bw, height: ht, fill: C.cyan, 'fill-opacity': .7, rx: 2 })); });
    if (n) { const top = [...map.entries()].sort((a, b) => b[1] - a[1])[0]; k.push(T(Math.min(X1 - 40, Math.max(X0 + 40, px(top[0]))), HT - 10, `${top[1]} at ${fmt(top[0])}`, C.ink, 13)); }
    k.push(s('line', { x1: px(10), x2: px(10), y1: HB, y2: HT - 30, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '6 5' }));
    k.push(s('line', { x1: X0, x2: X1, y1: HB, y2: HB, stroke: C.line, 'stroke-width': 2 }));
    for (let g = 0; g <= 30; g += 5) k.push(s('line', { x1: px(g), x2: px(g), y1: HB, y2: HB + 5, stroke: C.muted }), T(px(g), HB + 22, g, C.muted, 13));
    k.push(T(X1, HB + 44, 'batch mean (min)', C.muted, 13, 'end'));
    svg.replaceChildren(...k);
    const mean = n ? means.reduce((a, b) => a + b, 0) / n : 0;
    const sd = n > 1 ? Math.sqrt(means.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)) : 0;
    const within = n ? means.filter(m => Math.abs(m - 10) <= 5).length / n : 0;
    fbox(box, [
      `batches: ${n} (of ${B} parcels each)`,
      n ? [`mean of batch means = ${mean.toFixed(2)}`, C.cyan] : ['mean of batch means = …', C.muted],
      n > 1 ? [`width (SD) = ${sd.toFixed(2)} min`, C.violet] : ['width (SD) = …', C.muted],
      n ? [`within 5 min of 10: ${(within * 100).toFixed(0)}%`, C.green] : ['within 5 min of 10: …', C.muted],
      ['true mean = 10 (gold line)', C.amber]]);
    note.textContent = 'One dot per batch, not one per parcel. In real life you see only one batch; the pile shows all the batches you could have seen.';
    chal.update({ oneByOne, B, n });
  }
  draw();
}
