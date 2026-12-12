// 11.3.2 Try it: horizon-specific error.
// Same target weeks (9 to 12), forecasts made 1 to 6 weeks ahead with the naive rule.
// Each horizon gets its own average miss; the bar chart compares them.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const START = [40, 41, 44, 42, 44, 45, 48, 46, 49, 48, 50, 52];
  const TG = [9, 10, 11, 12], HMAX = 6;
  let D = START.slice(), hz = 1, sel = 9, mixed = false, randomCount = 0;

  const miss = (t, k) => Math.abs(D[t - 1] - D[t - 1 - k]);
  const mae = k => TG.reduce((p, t) => p + miss(t, k), 0) / TG.length;
  const r2 = x => Math.round(x * 100) / 100;

  const svg = s('svg', { viewBox: '0 0 700 470' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const hL = h('span', { class: 'sim-note', style: { margin: 0 } });
  const hIn = h('input', { type: 'range', min: 1, max: HMAX, value: hz, oninput: e => { hz = +e.target.value; draw(); } });
  const tgBtns = TG.map(t => btn(`Week ${t}`, () => { sel = t; draw(); }));
  const mixBtn = btn('Mix 1 and 4 weeks', () => { mixed = !mixed; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: one score for each distance ahead'),
    h('p', { class: 'sub' }, 'The arrows start at the week you place the order and end at the target week. The naive rule copies the count you can see then. Change how many weeks ahead you order.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, hL, hIn),
        h('div', { class: 'sim-row' }, ...tgBtns),
        h('div', { class: 'sim-row' }, mixBtn,
          btn('New data (random)', () => { const d = [rnd(35, 45)]; while (d.length < 12) d.push(d[d.length - 1] + rnd(-3, 5)); D = d; if (chal.index === 2) randomCount++; draw(); }),
          btn('Start again', () => { D = START.slice(); hz = 1; hIn.value = 1; sel = 9; mixed = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Set the horizon to 4 weeks ahead. What is the average miss?',
      check: st => st.hz === 4,
      why: 'On the lesson data: 5 + 3 + 2 + 6 = 16, and 16 ÷ 4 = 4 cases. That is twice the one-week score of 2.' },
    { text: 'Press “Mix 1 and 4 weeks”. Does the mixed score describe either kind of order?',
      check: st => st.mixed,
      why: 'No: the mix (3 on the lesson data) is too high for one-week orders and too low for four-week orders.' },
    { text: 'Press “New data” three times. Is the 6-week bar usually taller than the 1-week bar?',
      check: st => st.randomCount >= 3,
      why: 'Usually: the further ahead you order, the more demand can move before the target week arrives.' },
  ]);

  // geometry: line chart on top, bar chart of scores below
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 420 : 700, F = NARROW ? 1.15 : 1, X0 = NARROW ? 40 : 56, X1 = VW - 10, TOP = 30, BASE = 250;
  svg.setAttribute('viewBox', `0 0 ${VW} 470`);
  const sw = (X1 - X0) / 12, xw = w => X0 + sw * (w - 0.5);

  function draw() {
    const k = [], T = (x, y, txt, col, size = 14, anchor = 'middle', w = 400) =>
      k.push(s('text', { x, y, fill: col, 'font-size': size * F, 'font-weight': w, 'text-anchor': anchor, 'font-family': 'Consolas, monospace' }, txt));
    const lo = Math.floor((Math.min(...D) - 3) / 5) * 5, hi = Math.ceil((Math.max(...D) + 3) / 5) * 5;
    const yv = c => BASE - (c - lo) / (hi - lo) * (BASE - TOP);
    for (let c = lo; c <= hi; c += 5) { k.push(s('line', { x1: X0, x2: X1, y1: yv(c), y2: yv(c), stroke: C.line })); T(X0 - 6, yv(c) + 5, c, C.muted, 13, 'end'); }
    for (let w = 1; w <= 12; w++) T(xw(w), BASE + 22, NARROW ? w : `wk${w}`, TG.includes(w) ? C.ink : C.muted, 13);
    TG.forEach(t => {
      const o = t - hz, f = D[o - 1], on = t === sel, op = on ? 1 : .3;
      k.push(s('path', { d: `M${xw(o)},${yv(f)} Q${(xw(o) + xw(t)) / 2},${Math.max(4, yv(f) - 30 - 6 * hz)} ${xw(t)},${yv(f)}`, fill: 'none', stroke: C.amber, 'stroke-width': on ? 3 : 2, 'stroke-opacity': op, 'stroke-dasharray': '7 5' }),
        s('line', { x1: xw(t), x2: xw(t), y1: yv(f), y2: yv(D[t - 1]), stroke: C.pink, 'stroke-width': 4, 'stroke-opacity': op * .8 }),
        s('circle', { cx: xw(t), cy: yv(f), r: 6.5, fill: C.bg, stroke: C.amber, 'stroke-width': 2.5, 'stroke-opacity': op }));
    });
    D.forEach((c, i) => k.push(s('circle', { cx: xw(i + 1), cy: yv(c), r: i + 1 === sel ? 8 : i + 1 === sel - hz ? 7.5 : 6, fill: TG.includes(i + 1) ? C.green : C.cyan })));
    // bar chart: average miss for every horizon
    const B0 = 300, B1 = 425, scores = Array.from({ length: HMAX }, (_, i) => mae(i + 1)), top = Math.max(2, ...scores);
    const bw = (X1 - X0) / HMAX;
    T(X0, B0 - 12, 'average miss for each horizon (cases)', C.muted, 13, 'start', 700);
    scores.forEach((m, i) => {
      const x = X0 + bw * i, hh = m / top * (B1 - B0 - 24), on = i + 1 === hz;
      k.push(s('rect', { x: x + bw * .2, y: B1 - hh, width: bw * .6, height: Math.max(1, hh), rx: 4, fill: on ? C.amber : C.violet, 'fill-opacity': on ? 1 : .6 }));
      T(x + bw / 2, B1 - hh - 6, r2(m), on ? C.amber : C.ink, 13, 'middle', 700);
      T(x + bw / 2, B1 + 20, NARROW ? `${i + 1}w` : `${i + 1} wk`, on ? C.amber : C.muted, 13);
    });
    svg.replaceChildren(...k);

    const ms = TG.map(t => miss(t, hz)), total = ms.reduce((p, q) => p + q, 0), o = sel - hz;
    const lines = [`horizon: ${hz} week${hz > 1 ? 's' : ''} ahead`,
      [`week ${sel}: copy week ${o} = ${D[o - 1]}, real ${D[sel - 1]}, miss ${miss(sel, hz)}`, C.amber],
      `misses: ${ms.join(' + ')} = ${total}`, [`score = ${total} ÷ 4 = ${r2(total / 4)}`, C.green]];
    if (mixed) lines.push([`mixed 1 and 4 weeks: (${r2(mae(1))} + ${r2(mae(4))}) ÷ 2 = ${r2((mae(1) + mae(4)) / 2)}`, C.pink]);
    fbox(box, lines);
    note.textContent = mixed ? 'The mixed score hides the difference between early and late orders. Keep one score per horizon.'
      : 'Every horizon is scored on the same four target weeks, so the bars compare fairly.';
    tgBtns.forEach((b, i) => { b.className = 'sim-btn ' + (TG[i] === sel ? 'go' : ''); });
    mixBtn.className = 'sim-btn ' + (mixed ? 'go' : '');
    hL.textContent = `Order ${hz} week${hz > 1 ? 's' : ''} ahead`;
    chal.update({ hz, mixed, randomCount });
  }
  draw();
  return () => {};
}
