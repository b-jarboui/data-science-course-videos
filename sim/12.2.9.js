// 12.2.9 Try it: feature selection with 20 coin-toss columns.
// Choose the best coin column using the training fold only (honest) or all 8 bikes (leaky),
// test on the other fold, and repeat with fresh coins many times.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const PR = [700, 400, 300, 500, 200, 200, 600, 300];
  const COL1 = [1, 0, 0, 1, 1, 0, 1, 0], COL2 = [1, 1, 0, 0, 0, 1, 1, 0];
  const A = [0, 1, 2, 3], B = [4, 5, 6, 7], ALL = [0, 1, 2, 3, 4, 5, 6, 7], NC = 20;
  const toss = () => Array.from({ length: NC }, () => ALL.map(() => (Math.random() < 0.5 ? 1 : 0)));
  const startCols = () => { const c = toss(); c[0] = COL1.slice(); c[1] = COL2.slice(); return c; };
  let tapped = false, coinsAt = -1, cols = startCols(), sel = 0, rep = { n: 0, honest: 0, leaky: 0 };

  const mean = idx => idx.reduce((a, i) => a + PR[i], 0) / idx.length;
  function fit(col, tr) {
    const y = tr.filter(i => col[i]), n = tr.filter(i => !col[i]), m = mean(tr);
    return [y.length ? mean(y) : m, n.length ? mean(n) : m];
  }
  const miss = (col, tr, te) => { const [a, b] = fit(col, tr); return te.reduce((t, i) => t + Math.abs(PR[i] - (col[i] ? a : b)), 0); };
  const best = (cs, tr) => { let j = 0, v = Infinity; cs.forEach((c, k) => { const m = miss(c, tr, tr); if (m < v - 1e-9) { v = m; j = k; } }); return j; };
  function trial(cs) {
    const ja = best(cs, A), jb = best(cs, B), jl = best(cs, ALL);
    return { ja, jb, jl, honest: (miss(cs[ja], A, B) + miss(cs[jb], B, A)) / 8, leaky: (miss(cs[jl], A, B) + miss(cs[jl], B, A)) / 8 };
  }
  const IGNORE = (B.reduce((t, i) => t + Math.abs(PR[i] - mean(A)), 0) + A.reduce((t, i) => t + Math.abs(PR[i] - mean(B)), 0)) / 8;

  const svg = s('svg', { viewBox: '0 0 700 400' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: can a coin column look useful?'),
    h('p', { class: 'sub' }, 'Each small square is one coin toss: filled = yes, empty = no. The coins have nothing to do with the prices. Tap a column to see how well it fits fold A.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('New coins (random)', () => { cols = toss(); coinsAt = chal.index; draw(); }, 'go'),
          btn('Repeat 500 times', () => { for (let t = 0; t < 500; t++) { const r = trial(toss()); rep.n++; rep.honest += r.honest; rep.leaky += r.leaky; } draw(); }),
          btn('Clear repeats', () => { rep = { n: 0, honest: 0, leaky: 0 }; draw(); }),
          btn('Start again', () => { cols = startCols(); sel = 0; rep = { n: 0, honest: 0, leaky: 0 }; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Tap the coin column that fits fold A best (the smallest average miss on fold A).',
      check: st => st.tapped && st.sel === st.ja, why: 'It fits the four training prices best, but its coins know nothing about bikes. It may just be lucky.' },
    { text: 'Press “New coins” until the honest test miss is worse than ignoring the coins (above 187.5).',
      check: st => st.coinsAt === 1 && st.honest > IGNORE, why: 'The lucky column usually does not help on bikes it has not seen.' },
    { text: 'Find coins where the leaky choice beats 187.5 but the honest choice does not.',
      check: st => st.coinsAt === 2 && st.leaky < IGNORE && st.honest > IGNORE, why: 'The leaky choice peeked at the test bikes, so it looks helpful. The honest test shows it is not.' },
    { text: 'Press “Repeat 500 times” until you have at least 2,000 repeats.',
      check: st => st.n >= 2000, why: 'Leaky settles near 140 and looks good; honest settles near 240, worse than ignoring the coins.' },
  ]);

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.1 : 1, LW = NARROW ? 86 : 110, RH = 26, T0 = 34;
  const cw = (VW - LW - 8) / NC, BY = T0 + 8 * RH + 46, VH = BY + 3 * 34 + 10;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const rowY = i => T0 + i * RH + (i >= 4 ? 10 : 0);

  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e), c = Math.floor((p.x - LW) / cw);
    if (c >= 0 && c < NC && p.y < BY - 30) { sel = c; tapped = true; draw(); }
  });

  function draw() {
    const r = trial(cols), k = [], fs = 13 * F;
    k.push(s('text', { x: 4, y: 20, fill: C.muted, 'font-size': fs, 'font-family': 'Segoe UI, Arial' }, 'bike, price'),
      s('text', { x: VW - 4, y: 20, fill: C.muted, 'font-size': fs, 'text-anchor': 'end', 'font-family': 'Segoe UI, Arial' }, '20 coin columns'));
    const mark = (j, col, pad) => k.push(s('rect', { x: LW + j * cw + 1 - pad, y: T0 - 2 - pad, width: cw - 2 + 2 * pad, height: rowY(7) + RH - T0 + 4 + 2 * pad, rx: 4, fill: 'none', stroke: col, 'stroke-width': 2 }));
    k.push(s('rect', { x: LW + sel * cw, y: T0 - 4, width: cw, height: rowY(7) + RH - T0 + 8, fill: '#ffffff', 'fill-opacity': .07, rx: 4 }));
    ALL.forEach(i => {
      const y = rowY(i), col = i < 4 ? C.cyan : C.violet;
      k.push(s('text', { x: 4, y: y + RH * 0.65, fill: col, 'font-size': fs, 'font-family': 'Consolas' }, `${i + 1}  $${PR[i]}`));
      cols.forEach((c, j) => {
        const sz = Math.min(cw - 4, RH - 8);
        k.push(s('rect', { x: LW + j * cw + (cw - sz) / 2, y: y + (RH - sz) / 2, width: sz, height: sz, rx: 2,
          fill: c[i] ? col : 'none', 'fill-opacity': .8, stroke: c[i] ? col : C.line }));
      });
    });
    mark(r.ja, C.green, 0); if (r.jb !== r.ja) mark(r.jb, C.amber, 0); mark(r.jl, C.pink, 3);
    // bars: average miss on the test bikes
    const bars = [['ignore coins', IGNORE, C.muted, 1], ['leaky choice', rep.n ? rep.leaky / rep.n : r.leaky, C.pink, 0], ['honest choice', rep.n ? rep.honest / rep.n : r.honest, C.green, 0]];
    const BL = NARROW ? 118 : 140, BW = VW - BL - 70;
    k.push(s('text', { x: 4, y: BY - 8, fill: C.amber, 'font-size': fs, 'font-family': 'Segoe UI, Arial' },
      rep.n ? `average test miss over ${rep.n} repeats` : 'average test miss, these coins'));
    bars.forEach(([lab, v, col], q) => {
      const y = BY + q * 34;
      k.push(s('text', { x: 4, y: y + 19, fill: col, 'font-size': 14 * F, 'font-family': 'Segoe UI, Arial' }, lab),
        s('rect', { x: BL, y: y + 4, width: BW * Math.min(1, v / 400), height: 20, rx: 4, fill: col, 'fill-opacity': .75 }),
        s('text', { x: BL + BW * Math.min(1, v / 400) + 6, y: y + 19, fill: col, 'font-size': 14 * F, 'font-family': 'Consolas' }, `$${v.toFixed(1)}`));
    });
    svg.replaceChildren(...k);

    const [ya, na] = fit(cols[sel], A), mA = miss(cols[sel], A, A) / 4;
    fbox(box, [[`column ${sel + 1} learned on fold A:`, C.ink],
      `yes → $${Math.round(ya)}, no → $${Math.round(na)}`,
      `average miss on fold A = $${Math.round(mA * 10) / 10}`,
      [`best on fold A: column ${r.ja + 1} (green)`, C.green],
      [`best on fold B: column ${r.jb + 1} (amber)`, C.amber],
      [`best on all 8: column ${r.jl + 1} (pink)`, C.pink],
      `test miss: honest $${r.honest.toFixed(1)}, leaky $${r.leaky.toFixed(1)}`,
      [`ignore coins: $${IGNORE.toFixed(1)}`, C.muted]]);
    note.textContent = rep.n ? `${rep.n} repeats with fresh coins. Only the honest test tells the truth: the coins do not help.`
      : 'Average miss = total of the price misses ÷ number of test bikes. Press “Repeat 500 times” to see the long-run result.';
    chal.update({ coinsAt, tapped, sel, ja: r.ja, honest: r.honest, leaky: r.leaky, n: rep.n });
  }
  draw();
  return () => {};
}
