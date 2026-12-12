// 6.2.8 Try it: the cluster bootstrap.
// Sami timed 4 deliveries on each of 4 days; deliveries on one day are alike.
// Resampling single deliveries hides the day-to-day swing (SE ≈ 0.98). Resampling whole days keeps it (SE ≈ 1.84).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 420, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const DAYS0 = [[23, 25, 26, 26], [27, 28, 29, 30], [30, 31, 32, 33], [34, 34, 35, 37]];
  const NAMES = ['Mon', 'Tue', 'Wed', 'Thu'], COL = [C.green, C.cyan, C.violet, C.pink];
  let days = DAYS0.map(d => d.slice()), piles = { single: [], days: [] }, lastPick = null, shuffled = false;
  const flat = () => days.flat();
  const run = (mode, m) => {
    const all = flat();
    for (let r = 0; r < m; r++) {
      let t = 0;
      if (mode === 'single') for (let i = 0; i < 16; i++) t += all[Math.floor(Math.random() * 16)];
      else { const pick = []; for (let i = 0; i < 4; i++) { const d = Math.floor(Math.random() * 4); pick.push(d); t += days[d].reduce((a, b) => a + b, 0); } lastPick = pick; }
      piles[mode].push(t / 16);
    }
    draw();
  };
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: resample whole days'),
    h('p', { class: 'sub' }, 'Dots are coloured by day. Compare a bootstrap that draws single deliveries with one that draws whole days (day-cards).'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('1 day-resample', () => run('days', 1)),
          btn('10000 single-delivery resamples', () => { piles.single = []; run('single', 10000); }, 'go'),
          btn('10000 whole-day resamples', () => { piles.days = []; run('days', 10000); }, 'go')),
        h('div', { class: 'sim-row' },
          btn('New data: mix deliveries into new days', () => { const a = flat().sort(() => Math.random() - 0.5); days = [0, 1, 2, 3].map(i => a.slice(i * 4, i * 4 + 4).sort((x, y) => x - y)); piles = { single: [], days: [] }; lastPick = null; shuffled = true; draw(); }),
          btn('Sami’s days', () => { days = DAYS0.map(d => d.slice()); piles = { single: [], days: [] }; lastPick = null; shuffled = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const sd = a => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };
  const pct = a => { const b = a.slice().sort((x, y) => x - y); return [b[249], b[a.length - 250]]; };
  const chal = challenges(ch, [
    { text: 'Draw one day-resample. What comes along with each day-card?',
      check: st => st.picked, why: 'All four of that day’s deliveries: the resample keeps the days together.' },
    { text: 'On Sami’s days, run both bootstraps. How do the two spreads compare?',
      check: st => !st.shuffled && st.ns >= 10000 && st.nd >= 10000, why: 'About 0.98 for single deliveries, about 1.84 for whole days: nearly double. The wider net is the honest one.' },
    { text: 'Mix the deliveries into new random days, then run the whole-day bootstrap again.',
      check: st => st.shuffled && st.nd >= 10000, why: 'Now days are not alike, so the whole-day spread usually drops close to the single-delivery one (with only 4 days it still wobbles). Clusters matter when group members are alike.' },
  ]);

  const X0 = NARROW ? 18 : 28, X1 = VW - 18, LO = 19, HI = 39;
  const px = v => X0 + (v - LO) / (HI - LO) * (X1 - X0);
  function pile(k, arr, y0, y1, col, label) {
    const bw = 0.25, cnt = new Map(); arr.forEach(v => { const b = Math.round((v - LO) / bw); cnt.set(b, (cnt.get(b) || 0) + 1); });
    let mx = 1; cnt.forEach(c => mx = Math.max(mx, c));
    cnt.forEach((c, b) => { const ht = c / mx * (y1 - y0 - 18); k.push(s('rect', { x: px(LO + b * bw) - (px(bw) - px(0)) * .45, y: y1 - ht, width: (px(bw) - px(0)) * .9, height: ht, fill: col, 'fill-opacity': .7 })); });
    if (arr.length >= 1000) { const [a, b] = pct(arr); k.push(s('line', { x1: px(a), x2: px(b), y1: y1 + 8, y2: y1 + 8, stroke: C.amber, 'stroke-width': 5, 'stroke-linecap': 'round' })); }
    k.push(s('line', { x1: X0, x2: X1, y1, y2: y1, stroke: C.line, 'stroke-width': 2 }));
    k.push(T(X0, y0 + 2, label, col, 13, 'start', 700));
  }
  function draw() {
    const k = [];
    days.forEach((d, i) => {
      const y = 30 + i * 22, pickCount = lastPick ? lastPick.filter(p => p === i).length : 0;
      k.push(T(X0, y + 5, NAMES[i], COL[i], 13, 'start', 700));
      d.forEach((v, j) => k.push(d.indexOf(v) < j ? s('circle', { cx: px(v), cy: y, r: 10, fill: 'none', stroke: COL[i], 'stroke-width': 2 })
        : s('circle', { cx: px(v), cy: y, r: 6.5, fill: COL[i], 'fill-opacity': .85 })));
      if (pickCount) k.push(T(X1, y + 5, '×' + pickCount, C.amber, 13, 'end', 700));
    });
    for (let g = 24; g <= 36; g += NARROW ? 4 : 2) k.push(T(px(g), 132, g, C.muted, 13));
    pile(k, piles.single, 160, 260, C.cyan, 'single deliveries');
    pile(k, piles.days, 290, 390, C.violet, 'whole days');
    svg.replaceChildren(...k);
    const ns = piles.single.length, nd = piles.days.length;
    const line = (nm, arr, col) => arr.length >= 1000 ? [`${nm}: SE ${sd(arr).toFixed(2)}, net ${pct(arr).map(v => v.toFixed(1)).join(' to ')}`, col] : [`${nm}: run 10000`, C.muted];
    fbox(box, [
      `day means: ${days.map(d => fmt(d.reduce((a, b) => a + b, 0) / 4)).join(', ')}`,
      lastPick ? `last day-cards: ${lastPick.map(p => NAMES[p]).join(', ')}` : 'day-cards drawn: none yet',
      line('single', piles.single, C.cyan), line('days', piles.days, C.violet),
      'possible day resamples: 4×4×4×4 = 256']);
    note.textContent = 'A ring round a dot means two deliveries with the same time. Amber bars under the piles are the 95% percentile nets. Four days are too few for a trustworthy net: Sami should time more days.';
    chal.update({ picked: !!lastPick, shuffled, ns, nd });
  }
  draw();
}
