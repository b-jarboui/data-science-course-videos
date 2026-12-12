// 11.3.3 Try it: scaled forecast error (MASE).
// Each store gets its own yardstick: the average naive miss on its earlier weeks.
// The learner changes the later misses and sees each score against 1.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const fresh = () => ({
    N: { name: 'North', early: [40, 41, 44, 42, 44, 45, 48, 46], miss: [2, 1, 1, 2], step: 1 },
    E: { name: 'East', early: [400, 410, 440, 420, 440, 450, 480, 460], miss: [30, 20, 40, 30], step: 10 },
  });
  let st = fresh(), cur = 'N', idx = 0, timesTen = false, scaledSeen = false, newCount = 0, random = false;

  const gaps = a => a.slice(1).map((v, i) => Math.abs(v - a[i]));
  const bench = S => gaps(S.early).reduce((p, q) => p + q, 0) / 7;
  const avg = S => S.miss.reduce((p, q) => p + q, 0) / 4;
  const mase = S => avg(S) / bench(S);
  const r2 = x => Math.round(x * 100) / 100;

  const svg = s('svg', { viewBox: '0 0 700 440' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selL = h('span', { class: 'sim-note', style: { margin: 0 } });
  const storeBtns = { N: btn('North', () => { cur = 'N'; draw(); }), E: btn('East', () => { cur = 'E'; draw(); }) };
  const missBtns = [0, 1, 2, 3].map(i => btn(`Miss ${i + 1}`, () => { idx = i; draw(); }));
  const tenBtn = btn('East × 10', () => scaleEast());
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: give each store its own yardstick'),
    h('p', { class: 'sub' }, 'Bars are each store’s four later misses. The dashed line is its yardstick: its average naive miss on earlier weeks. Pick a store and a miss, then use − / +.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, storeBtns.N, storeBtns.E),
        h('div', { class: 'sim-row' }, ...missBtns),
        h('div', { class: 'sim-row' }, btn('−', () => bump(-1)), btn('+', () => bump(1)), selL),
        h('div', { class: 'sim-row' }, tenBtn,
          btn('New data (random)', () => { newData(); if (chal.index === 3) newCount++; draw(); }),
          btn('Start again', () => { st = fresh(); timesTen = false; random = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Change North’s misses so its score is exactly 1.',
      check: q => Math.abs(q.mN - 1) < 1e-9,
      why: 'Now North’s later average miss equals its yardstick: the forecasts miss as much as copying used to.' },
    { text: 'Make East’s score lower than North’s, while East still misses more cases on average.',
      check: q => q.mE < q.mN - 1e-9 && q.aE > q.aN,
      why: 'A big store has a big yardstick. The scaled score compares each store with its own past, not with case counts.' },
    { text: 'Press “East × 10”. Does East’s score change?',
      check: q => q.scaledSeen,
      why: 'No: the misses and the yardstick both grow 10 times, so the ratio stays the same.' },
    { text: 'Press “New data” twice and read each score against 1.',
      check: q => q.newCount >= 2,
      why: 'Below 1: later misses smaller than the old naive misses. Above 1: larger. It is not a head-to-head test on the same weeks.' },
  ]);

  function bump(d) { const S = st[cur]; S.miss[idx] = Math.max(0, S.miss[idx] + d * S.step * (cur === 'E' && timesTen ? 10 : 1)); draw(); }
  function scaleEast() {
    const f = timesTen ? 0.1 : 10, E = st.E;
    E.early = E.early.map(v => Math.round(v * f)); E.miss = E.miss.map(v => Math.round(v * f));
    timesTen = !timesTen; if (chal.index === 2) scaledSeen = true; draw();
  }
  function newData() {
    const walk = (b, m) => { const a = [b]; while (a.length < 8) a.push(a[a.length - 1] + rnd(-m, m)); return a; };
    let n, e;
    do { n = walk(rnd(30, 60), 4); } while (bench({ early: n }) === 0);
    do { e = walk(rnd(30, 60) * 10, 4).map(v => Math.round(v / 10) * 10 + rnd(-2, 2) * 10); } while (bench({ early: e }) === 0);
    st.N.early = n; st.N.miss = [0, 0, 0, 0].map(() => rnd(0, 4));
    st.E.early = e; st.E.miss = [0, 0, 0, 0].map(() => rnd(1, 6) * 10);
    timesTen = false; random = true;
  }

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 420 : 700, F = NARROW ? 1.15 : 1, X0 = 16, X1 = VW - 16;
  svg.setAttribute('viewBox', `0 0 ${VW} 440`);

  function draw() {
    const k = [], T = (x, y, txt, col, size = 14, anchor = 'middle', w = 400) =>
      k.push(s('text', { x, y, fill: col, 'font-size': size * F, 'font-weight': w, 'text-anchor': anchor, 'font-family': 'Consolas, monospace' }, txt));
    const gw = (X1 - X0) / 2, B0 = 50, B1 = 250;
    ['N', 'E'].forEach((key, gi) => {
      const S = st[key], b = bench(S), top = Math.max(b * 2.5, ...S.miss), gx = X0 + gw * gi, on = key === cur;
      const yv = v => B1 - v / top * (B1 - B0);
      if (on) k.push(s('rect', { x: gx + 4, y: B0 - 40, width: gw - 8, height: B1 - B0 + 74, rx: 10, fill: '#fff', 'fill-opacity': .05 }));
      T(gx + gw / 2, B0 - 18, `${S.name}`, on ? C.cyan : C.ink, 16, 'middle', 700);
      const bw = (gw - 40) / 4;
      S.miss.forEach((m, i) => {
        const x = gx + 20 + bw * i, sl = on && i === idx;
        k.push(s('rect', { x: x + bw * .18, y: yv(m), width: bw * .64, height: Math.max(1, B1 - yv(m)), rx: 4, fill: sl ? C.amber : C.pink, 'fill-opacity': sl ? 1 : .7 }));
        T(x + bw / 2, B1 + 22, m, sl ? C.amber : C.ink, 14, 'middle', 700);
      });
      k.push(s('line', { x1: gx + 14, x2: gx + gw - 14, y1: yv(b), y2: yv(b), stroke: C.green, 'stroke-width': 3, 'stroke-dasharray': '8 6' }));
      T(gx + gw - 16, yv(b) - 8, `yardstick ${r2(b)}`, C.green, 13, 'end', 700);
      k.push(s('line', { x1: gx + 14, x2: gx + gw - 14, y1: B1, y2: B1, stroke: C.muted }));
    });
    // score line with 1 in the middle
    const L0 = X0 + 30, L1 = X1 - 30, LY = 370, MAXS = 2.5, xs = v => L0 + Math.min(v, MAXS) / MAXS * (L1 - L0);
    k.push(s('line', { x1: L0, x2: L1, y1: LY, y2: LY, stroke: C.muted, 'stroke-width': 2 }));
    [0, 0.5, 1, 1.5, 2, 2.5].forEach(v => { k.push(s('line', { x1: xs(v), x2: xs(v), y1: LY - 6, y2: LY + 6, stroke: v === 1 ? C.ink : C.muted, 'stroke-width': v === 1 ? 3 : 1 })); T(xs(v), LY + 26, v, v === 1 ? C.ink : C.muted, 13); });
    T(L0, LY - 52, 'scaled score (MASE)', C.muted, 13, 'start', 700);
    const mN = mase(st.N), mE = mase(st.E), close = Math.abs(xs(mN) - xs(mE)) < 70 * F;
    [['N', mN, C.cyan, 0], ['E', mE, C.violet, close ? 1 : 0]].forEach(([key, m, col, lift]) => {
      k.push(s('circle', { cx: xs(m), cy: LY, r: 8, fill: col }));
      T(xs(m), LY - 16 - lift * 18 * F, `${st[key].name} ${r2(m)}${m > MAXS ? '+' : ''}`, col, 14, xs(m) < L0 + 50 ? 'start' : xs(m) > L1 - 50 ? 'end' : 'middle', 700);
    });
    svg.replaceChildren(...k);

    const S = st[cur], g = gaps(S.early);
    fbox(box, [`${S.name} earlier naive gaps:`, `  ${g.join(' + ')} = ${g.reduce((p, q) => p + q, 0)}`,
      [`  yardstick = ${g.reduce((p, q) => p + q, 0)} ÷ 7 = ${r2(bench(S))}`, C.green],
      `later misses: (${S.miss.join(' + ')}) ÷ 4 = ${r2(avg(S))}`,
      [`MASE = ${r2(avg(S))} ÷ ${r2(bench(S))} = ${r2(mase(S))}`, C.amber],
      [`other store: ${st[cur === 'N' ? 'E' : 'N'].name} ${r2(mase(st[cur === 'N' ? 'E' : 'N']))}`, C.muted]]);
    note.textContent = mase(S) < 1 ? `${S.name} is below 1: its later misses are smaller than its old naive misses.`
      : mase(S) > 1 ? `${S.name} is above 1: its later misses are larger than its old naive misses.` : `${S.name} is exactly 1: later misses equal the old naive misses.`;
    for (const [key, b] of Object.entries(storeBtns)) b.className = 'sim-btn ' + (key === cur ? 'go' : '');
    missBtns.forEach((b, i) => { b.className = 'sim-btn ' + (i === idx ? 'go' : ''); });
    tenBtn.textContent = timesTen ? 'East ÷ 10' : 'East × 10';
    selL.textContent = `${S.name}, miss ${idx + 1}: ${S.miss[idx]} cases`;
    chal.update({ mN, mE, aN: avg(st.N), aE: avg(st.E), scaledSeen, newCount, random });
  }
  draw();
  return () => {};
}
