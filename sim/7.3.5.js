// 7.3.5 Try it: Fisher's exact test.
// The learner sets a small 2 × 2 table (new / old script × resolved / not), sees the cards, every table
// with the same margins as a bar (ways = hypergeometric counting), the tables as extreme as theirs,
// the exact p-value, and can deal the ticks at random many times with the margins fixed.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const DIRS = { two: 'Either way', one: 'Only “new is better”' };
  let a = 5, b = 0, c = 1, d = 4, dir = 'two', sims = null, runs = 0, hits = 0, anim = 0;

  const svg = s('svg', { viewBox: '0 0 700 450' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const CELLS = [['New: resolved', C.cyan], ['New: not', C.cyan], ['Old: resolved', C.amber], ['Old: not', C.amber]];
  const labs = CELLS.map(() => h('span', { class: 'sim-note', style: { margin: 0, minWidth: '2rem' } }));
  const ins = CELLS.map(([t], i) => h('input', { type: 'range', min: 0, max: 12, step: 1, value: [a, b, c, d][i], 'aria-label': t, style: { flex: '1 1 8rem' },
    oninput: () => { [a, b, c, d] = ins.map(el => +el.value); changed(); } }));
  const dirBtns = Object.entries(DIRS).map(([k, t]) => btn(t, () => { dir = k; changed(); }));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: Fisher’s exact test'),
    h('p', { class: 'sub' }, 'Cyan cards got the new script, amber cards the old one; a tick means resolved. Keep the margins fixed and deal the ticks at random: the bars count the ways each possible table can happen.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        ...CELLS.map(([t, col], i) => h('div', { class: 'sim-row' }, h('span', { style: { color: col, minWidth: '7.5rem' } }, t), ins[i], labs[i])),
        h('div', { class: 'sim-row' }, ...dirBtns),
        h('div', { class: 'sim-row' },
          btn('Deal 1,000 random tables', () => animate(1000), 'go'),
          btn('New data (random)', fresh),
          btn('Start again', reset))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  // exact counting: ways to choose k of n (exact integers here, n ≤ 48)
  const comb = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let j = 0; j < k; j++) r = r * (n - j) / (j + 1); return Math.round(r); };
  function fisher() {
    const n1 = a + b, n2 = c + d, r = a + c, N = n1 + n2, lo = Math.max(0, r - n2), hi = Math.min(r, n1);
    const all = comb(N, r), rows = [];
    for (let i = lo; i <= hi; i++) rows.push({ i, ways: comb(n1, i) * comb(n2, r - i) });
    const mine = rows.find(o => o.i === a).ways;
    rows.forEach(o => o.tail = dir === 'one' ? o.i >= a : o.ways <= mine * (1 + 1e-9));
    const tw = rows.reduce((t, o) => t + (o.tail ? o.ways : 0), 0);
    return { n1, n2, r, N, lo, hi, all, rows, mine, tw, p: Math.min(1, tw / all) };
  }
  const ns = x => x.toLocaleString('en-US');
  const fp = p => p < 0.0001 ? p.toExponential(1) : p < 0.001 ? p.toFixed(4) : p.toFixed(3) === '0.050' ? p.toFixed(4) : p.toFixed(3);

  const chal = challenges(ch, [
    { text: 'Move one new ticket from resolved to not resolved (4, 1, 1, 4). Is the p-value still below 0.05?',
      check: st => st.cells === '4,1,1,4' && st.dir === 'two',
      why: 'No: now 52 of the 252 ways are as extreme, p ≈ 0.21. With so few tickets, one ticket changes the answer.' },
    { text: 'Double every cell of the lesson table (10, 0, 2, 8). What happens to the p-value?',
      check: st => st.cells === '10,0,2,8' && st.dir === 'two',
      why: 'It falls to about 0.0007 (90 of 125,970 ways). The same pattern with twice the tickets is far stronger evidence.' },
    { text: 'Go back to the lesson table (5, 0, 1, 4) and pick “Only new is better”. Which tables count now?',
      check: st => st.cells === '5,0,1,4' && st.dir === 'one',
      why: 'Only the right-hand table: 5 of 210 ways, p ≈ 0.024. A side chosen in advance counts one tail; the lesson chose none, so it counted both.' },
    { text: 'Press “Deal 1,000 random tables”. How often does pure chance give a table as extreme as yours?',
      check: st => st.runs >= 1000,
      why: 'About as often as the exact p-value says: Fisher’s test is this dealing, counted exactly instead of simulated.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  svg.setAttribute('viewBox', `0 0 ${VW} 450`);
  const X0 = 20, X1 = VW - 20, BT = 170, BB = 370;
  const sans = 'Segoe UI, Arial, sans-serif', mono = 'Consolas, monospace';

  function clearSims() { cancelAnimationFrame(anim); sims = null; runs = 0; hits = 0; }
  function changed() { clearSims(); draw(); }
  function animate(total) {
    cancelAnimationFrame(anim);
    const st = fisher(); if (!st.N) return;
    const cards = Array.from({ length: st.N }, (_, i) => i < st.r ? 1 : 0), tail = new Set(st.rows.filter(o => o.tail).map(o => o.i));
    if (!sims) sims = {};
    let left = total;
    const step = () => {
      const m = Math.min(25, left);
      for (let k = 0; k < m; k++) {
        for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
        let t = 0; for (let i = 0; i < st.n1; i++) t += cards[i];
        sims[t] = (sims[t] || 0) + 1; runs++; if (tail.has(t)) hits++;
      }
      left -= m; draw();
      if (left > 0) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  function setCells(v) { [a, b, c, d] = v; ins.forEach((el, i) => el.value = v[i]); changed(); }
  function fresh() {
    const n1 = 3 + Math.floor(Math.random() * 8), n2 = 3 + Math.floor(Math.random() * 8), p = 0.3 + Math.random() * 0.4, lift = Math.random() * 0.4;
    let x = 0, y = 0; for (let i = 0; i < n1; i++) if (Math.random() < Math.min(0.95, p + lift)) x++;
    for (let i = 0; i < n2; i++) if (Math.random() < p) y++;
    setCells([x, n1 - x, y, n2 - y]);
  }
  function reset() { dir = 'two'; setCells([5, 0, 1, 4]); }

  function tick(cx, cy, r, on, col) {
    const q = r * 0.5, o = [s('rect', { x: cx - r, y: cy - r * 1.25, width: 2 * r, height: 2.5 * r, rx: 3, fill: col, 'fill-opacity': 0.2, stroke: col, 'stroke-width': 1.5 })];
    if (on) o.push(s('path', { d: `M${cx - q},${cy} L${cx - q * 0.2},${cy + q * 0.8} L${cx + q},${cy - q * 0.8}`, fill: 'none', stroke: C.green, 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
    return o;
  }

  function draw() {
    const st = fisher(), out = [];
    // the cards
    const per = Math.max(st.n1, st.n2, 6), sp = Math.min(46, (X1 - X0 - (NARROW ? 54 : 60)) / per), r = Math.min(13, sp * 0.38), CX = X0 + (NARROW ? 54 : 60);
    [[st.n1, a, 'New', C.cyan, 44], [st.n2, c, 'Old', C.amber, 104]].forEach(([n, k, t, col, y]) => {
      out.push(s('text', { x: X0, y: y + 5, fill: col, 'font-size': 14 * F, 'font-weight': 700, 'font-family': sans }, t));
      for (let i = 0; i < n; i++) out.push(...tick(CX + sp * (i + 0.5), y, r, i < k, col));
      if (!n) out.push(s('text', { x: CX, y: y + 5, fill: C.muted, 'font-size': 12 * F, 'font-family': sans }, 'no tickets'));
    });
    out.push(s('text', { x: X0, y: 146, fill: C.muted, 'font-size': 12 * F, 'font-family': sans }, `${st.r} ticks among ${st.N} cards: ${ns(st.all)} ways to place them`));

    // every table with these margins
    const n = st.rows.length, bw = (X1 - X0) / n, ymax = Math.max(...st.rows.map(o => o.ways / st.all), ...(sims && runs ? Object.values(sims).map(v => v / runs) : [0])) * 1.12;
    const y = q => BB - q / ymax * (BB - BT), digits = String(Math.max(...st.rows.map(o => o.ways))).length;
    const showWays = bw >= digits * 8 * F + 8, every = Math.ceil((NARROW ? 26 : 22) / bw);
    st.rows.forEach((o, k) => {
      const x = X0 + k * bw, q = o.ways / st.all;
      out.push(s('rect', { x: x + bw * 0.14, y: y(q), width: bw * 0.72, height: BB - y(q), rx: 2, fill: o.tail ? C.pink : C.cyan, 'fill-opacity': o.tail ? 0.9 : 0.45, stroke: o.i === a ? C.ink : 'none', 'stroke-width': 2 }));
      if (sims && runs) { const f = (sims[o.i] || 0) / runs; out.push(s('rect', { x: x + bw * 0.14, y: y(f), width: bw * 0.72, height: BB - y(f), fill: 'none', stroke: C.amber, 'stroke-width': 2 })); }
      if (showWays) out.push(s('text', { x: x + bw / 2, y: y(q) - 6, fill: o.tail ? C.pink : C.muted, 'font-size': 12 * F, 'font-family': mono, 'text-anchor': 'middle' }, ns(o.ways)));
      if (o.i === a || (k % every === 0 && (every === 1 || Math.abs(o.i - a) >= every))) out.push(s('text', { x: x + bw / 2, y: BB + 18 * F, fill: o.i === a ? C.ink : C.muted, 'font-size': 12 * F, 'font-weight': o.i === a ? 700 : 400, 'font-family': mono, 'text-anchor': 'middle' }, o.i));
    });
    out.push(s('line', { x1: X0, x2: X1, y1: BB, y2: BB, stroke: C.line }));
    out.push(s('text', { x: X1, y: BB + 42 * F, fill: C.muted, 'font-size': 12 * F, 'font-family': sans, 'text-anchor': 'end' }, 'new cards with a tick'));
    if (sims && runs) out.push(s('text', { x: X0, y: BB + 42 * F, fill: C.amber, 'font-size': 12 * F, 'font-family': sans }, 'amber: random deals'));
    svg.replaceChildren(...out);

    const e = [st.n1 * st.r, st.n1 * (st.N - st.r), st.n2 * st.r, st.n2 * (st.N - st.r)].map(v => st.N ? v / st.N : 0);
    fbox(box, [
      `new ${st.n1}, old ${st.n2} · resolved ${st.r} of ${st.N}`,
      `all ways = C(${st.N},${st.r}) = ${ns(st.all)}`,
      `yours: C(${st.n1},${a})×C(${st.n2},${c}) = ${ns(st.mine)}`,
      [`as extreme${dir === 'one' ? ' (new side only)' : ' (both sides)'}: ${ns(st.tw)} ways`, C.amber],
      [`p = ${ns(st.tw)} / ${ns(st.all)} = ${fp(st.p)}`, C.pink],
      [`expected: ${e.map(v => v.toFixed(1)).join(' ')}`, C.muted],
      runs ? [`random deals: ${hits} of ${ns(runs)} as extreme (${(hits / runs).toFixed(3)})`, C.amber] : ['random deals: none yet', C.muted]]);
    note.textContent = (n === 1 ? 'Only one table fits these margins, so there is nothing to test.'
      : st.p < 0.05 ? 'p is below 0.05: tables this lopsided are rare when the script does not matter, so we reject the claim of no difference.'
      : 'p is not below 0.05: random dealing gives tables like this quite often, so there is not enough evidence to reject the claim of no difference.')
      + (Math.min(...e) < 5 ? ' Some expected counts are below 5: exactly where Fisher’s test is safer than chi-square.' : '');
    labs.forEach((l, i) => l.textContent = [a, b, c, d][i]);
    dirBtns.forEach((bt, i) => bt.className = 'sim-btn ' + (Object.keys(DIRS)[i] === dir ? 'go' : 'ghost'));
    chal.update({ cells: [a, b, c, d].join(), dir, runs });
  }
  reset();
  return () => cancelAnimationFrame(anim);
}
