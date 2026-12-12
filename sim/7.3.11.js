// 7.3.11 Try it: permutation tests.
// Ten rating cards wear "old" (amber) and "new" (cyan) stickers. The learner shuffles the stickers once,
// a hundred times, or tries all 252 deals; each gap (new minus old, in means or medians) becomes part of the
// null distribution, and p = share of shuffles at least as extreme as the real gap.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const L_OLD = [1, 2, 3, 4, 7], L_NEW = [5, 6, 8, 9, 10];
  let vals = [...L_OLD, ...L_NEW], lab = [0, 0, 0, 0, 0, 1, 1, 1, 1, 1], measure = 'mean', gaps = [], all = false, anim = 0, showingShuffle = false;

  const svg = s('svg', { viewBox: '0 0 700 470' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const mBtn = btn('Measure: means', () => { measure = measure === 'mean' ? 'median' : 'mean'; restart(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: shuffle the labels'),
    h('p', { class: 'sub' }, 'Ten customer ratings. Amber sticker = old script, cyan = new. If the script made no difference, the stickers are just stickers: shuffle them and see what gaps luck alone gives.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Shuffle once', () => { cancelAnimationFrame(anim); shuffle(1); }),
          btn('Shuffle 100 times', () => animate(100), 'go'),
          btn('Try all 252', tryAll)),
        h('div', { class: 'sim-row' },
          mBtn, btn('Real labels', () => { cancelAnimationFrame(anim); lab = real(); showingShuffle = false; draw(); }),
          btn('New data (random)', fresh), btn('Lesson data', () => { vals = [...L_OLD, ...L_NEW]; restart(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const real = () => [0, 0, 0, 0, 0, 1, 1, 1, 1, 1];
  const med = a => a.slice().sort((x, y) => x - y)[2];
  const stat = a => measure === 'mean' ? a.reduce((t, x) => t + x, 0) / 5 : med(a);
  const gapOf = l => { const o = [], n = []; vals.forEach((x, i) => (l[i] ? n : o).push(x)); return { o, n, g: Math.round((stat(n) - stat(o)) * 1000) / 1000 }; };
  const isExt = (g, obs) => Math.abs(g) >= Math.abs(obs) - 1e-9;
  const SPLITS = [];
  for (let m = 0; m < 1024; m++) { let c = 0; for (let j = 0; j < 10; j++) c += m >> j & 1; if (c === 5) SPLITS.push(Array.from({ length: 10 }, (_, j) => m >> j & 1)); }

  function shuffle(k) {
    if (all) { gaps = []; all = false; }
    for (let t = 0; t < k; t++) {
      const l = real();
      for (let i = 9; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
      lab = l; showingShuffle = true; gaps.push(gapOf(l).g);
    }
    draw();
  }
  function animate(k) {
    cancelAnimationFrame(anim);
    let left = k;
    const step = () => { const m = Math.min(4, left); shuffle(m); left -= m; if (left > 0) anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step);
  }
  function tryAll() { cancelAnimationFrame(anim); gaps = SPLITS.map(l => gapOf(l).g); all = true; lab = real(); showingShuffle = false; draw(); }
  function restart() { cancelAnimationFrame(anim); gaps = []; all = false; lab = real(); showingShuffle = false; draw(); }
  function fresh() { const sh = Math.floor(Math.random() * 4); vals = vals.map((_, i) => Math.min(10, 1 + Math.floor(Math.random() * 7) + (i >= 5 ? sh : 0))); restart(); }

  const chal = challenges(ch, [
    { text: 'Shuffle the stickers once. Is the new gap as big as the real gap, 4.2?',
      check: st => st.lesson && st.mean && !st.all && st.count >= 1,
      why: 'Usually not: most shuffles give gaps near zero. Luck rarely deals all the high cards to one colour.' },
    { text: 'Build up at least 200 random shuffles. About what share is as extreme as 4.2 (either way)?',
      check: st => st.lesson && st.mean && !st.all && st.count >= 200,
      why: 'About 3 in 100. Random shuffles estimate the exact answer, which the next challenge finds.' },
    { text: 'Press “Try all 252”. How many deals give a gap at least as extreme as ours?',
      check: st => st.lesson && st.mean && st.all,
      why: '8 of 252 (4 each way), p ≈ 0.032: the same as the Mann–Whitney test, because these ratings equal their ranks.' },
    { text: 'Switch the measure to medians and try all 252 again. Is p still below 0.05?',
      check: st => st.lesson && !st.mean && st.all,
      why: 'Just: 12 of 252 ≈ 0.048. You choose the measure; the shuffles build its own null distribution.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 24, X1 = VW - 24, PER = NARROW ? 5 : 10, CW = (X1 - X0) / PER, CY = 40, CH = 46 * F;
  const RT = CY + (NARROW ? 2 : 1) * (CH + 14), HT = RT + 70 * F, HB = HT + 170, VH = HB + 50;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const gx = g => X0 + 10 + (g + 9) / 18 * (X1 - X0 - 20);   // gaps can reach ±9 with random data
  const mono = 'Consolas, monospace';

  function draw() {
    const real0 = gapOf(real()), cur = gapOf(lab), k = [], isReal = !showingShuffle;
    k.push(s('text', { x: X0, y: 24, fill: isReal ? C.ink : C.violet, 'font-size': 14 * F, 'font-weight': 700 }, isReal ? 'Real stickers' : `Shuffled stickers (shuffle ${gaps.length})`));
    vals.forEach((x, i) => {
      const cx = X0 + (i % PER) * CW, cy = CY + Math.floor(i / PER) * (CH + 14), c = lab[i] ? C.cyan : C.amber;
      k.push(s('rect', { x: cx + 4, y: cy, width: CW - 8, height: CH, rx: 7, fill: C.bg, stroke: c, 'stroke-width': 2 }),
        s('rect', { x: cx + 4, y: cy + CH - 9, width: CW - 8, height: 9, rx: 3, fill: c }),
        s('text', { x: cx + CW / 2, y: cy + CH / 2 + 4 * F, fill: C.ink, 'font-size': 20 * F, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': mono }, x));
    });
    const word = measure === 'mean' ? 'mean' : 'median';
    k.push(s('text', { x: X0, y: RT + 22 * F, fill: C.ink, 'font-size': 14 * F, 'font-family': mono },
      `${NARROW ? 'gap' : `cyan ${word} − amber ${word}`} = ${fmt(stat(cur.n))} − ${fmt(stat(cur.o))} = ${fmt(cur.g)}`));
    // the null distribution built from the shuffles
    k.push(s('text', { x: X0, y: HT - 10, fill: C.muted, 'font-size': 13 * F }, all ? 'All 252 deals: the gap each one gives' : `Gaps from ${gaps.length} shuffle${gaps.length === 1 ? '' : 's'}`));
    const bins = {}; gaps.forEach(g => { bins[g] = (bins[g] || 0) + 1; });
    const top = Math.max(5, ...Object.values(bins)), bw = (measure === 'mean' ? 0.32 : 0.6) / 18 * (X1 - X0 - 20);
    Object.entries(bins).forEach(([g, c]) => {
      const hh = c / top * (HB - HT - 24), ext = isExt(+g, real0.g);
      k.push(s('rect', { x: gx(+g) - bw / 2, y: HB - hh, width: bw, height: hh, fill: ext ? C.amber : C.cyan, 'fill-opacity': ext ? .9 : .45 }));
    });
    k.push(s('line', { x1: X0, x2: X1, y1: HB, y2: HB, stroke: C.muted }));
    for (let g = -9; g <= 9; g += 3) k.push(s('text', { x: gx(g), y: HB + 18 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', 'font-family': mono }, g > 0 ? '+' + g : g < 0 ? '−' + -g : '0'));
    [real0.g, -real0.g].forEach((g, j) => { if (j && g === 0) return;
      k.push(s('line', { x1: gx(g), x2: gx(g), y1: HT + 8, y2: HB, stroke: C.pink, 'stroke-width': 2, 'stroke-dasharray': '5 4' })); });
    const rxp = gx(real0.g), rEnd = rxp > X1 - 90 * F;
    k.push(s('text', { x: rEnd ? rxp - 6 : rxp + 6, y: HT + 10 + 14 * F, fill: C.pink, 'font-size': 13 * F, 'font-weight': 700, 'text-anchor': rEnd ? 'end' : 'start' }, `real: ${real0.g < 0 ? '−' + fmt(-real0.g) : fmt(real0.g)}`));
    if (cur.g !== real0.g || !isReal) k.push(s('circle', { cx: gx(cur.g), cy: HB + 4, r: 5, fill: C.violet }));
    svg.replaceChildren(...k);

    const ext = gaps.filter(g => isExt(g, real0.g)).length;
    fbox(box, [
      `real: ${word} new ${fmt(stat(real0.n))}, old ${fmt(stat(real0.o))}`,
      [`real gap = ${fmt(real0.g)}`, C.pink],
      gaps.length ? `as extreme (either way): ${ext} of ${gaps.length}` : 'no shuffles yet',
      ...(gaps.length ? [[`${all ? 'exact' : gaps.length < 100 ? 'rough estimate of' : 'estimated'} p = ${ext}/${gaps.length} = ${(ext / gaps.length).toFixed(3)}`, C.amber]] : []),
      ...(all ? [[ext / gaps.length < 0.05 ? 'below 0.05 → reject “no difference”' : 'not below 0.05 → no clear difference', ext / gaps.length < 0.05 ? C.green : C.muted]] : [])]);
    note.textContent = all ? 'Every possible deal was tried, so this p-value is exact.'
      : 'Shuffling only makes sense when the labels are exchangeable, for example when customers were assigned to scripts at random.';
    mBtn.textContent = `Measure: ${measure === 'mean' ? 'means' : 'medians'}`;
    chal.update({ lesson: vals.every((x, i) => x === [...L_OLD, ...L_NEW][i]), mean: measure === 'mean', all, count: gaps.length });
  }
  draw();
  return () => cancelAnimationFrame(anim);
}
