// 11.2.12 Try it: dynamic regression.
// Staircase (start + week number + holiday blocks) gives the first guess; a share of last week's
// regression error is carried forward. The learner moves the three knobs and reveals the holiday weeks.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const START = [20, 24, 20, 23, 24, 29, 35, 33];
  const HOL = [0, 0, 0, 0, 0, 0, 1, 1];   // Christmas = week 7, New Year = week 8
  let y = START.slice(), a = 18, H = 6, p10 = 6, known = 6, random = false, pMoved = false;

  const g = t => a + t + H * HOL[t - 1];            // regression guess for week t (1..8)
  const e = t => y[t - 1] - g(t);                    // regression error
  const full = t => g(t) + p10 / 10 * e(t - 1);      // full forecast for week t >= 2
  const r1 = x => Math.round(x * 10) / 10;
  const sg = x => (x < 0 ? '−' : '+') + Math.abs(r1(x));

  const svg = s('svg', { viewBox: '0 0 700 420' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lab = () => h('span', { class: 'sim-note', style: { margin: 0, minWidth: '11rem' } });
  const aL = lab(), hL = lab(), pL = lab();
  const slider = (min, max, val, on) => h('input', { type: 'range', min, max, value: val, oninput: ev => { on(+ev.target.value); draw(); } });
  const aIn = slider(10, 26, a, x => { a = x; }), hIn = slider(0, 10, H, x => { H = x; }), pIn = slider(0, 10, p10, x => { p10 = x; if (chal.index === 2) pMoved = true; });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: calendar guess plus carried gap'),
    h('p', { class: 'sub' }, 'The staircase is the regression guess: a start height, plus one room per week, plus holiday blocks. The bars are the regression errors. A share of last week’s error is carried into the forecast.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, aL, aIn), h('div', { class: 'sim-row' }, hL, hIn), h('div', { class: 'sim-row' }, pL, pIn),
        h('div', { class: 'sim-row' },
          btn('Reveal next week', () => { if (known < 8) { known++; draw(); } }, 'go'),
          btn('Hide holiday weeks', () => { known = 6; draw(); })),
        h('div', { class: 'sim-row' },
          btn('New data (random)', () => { newData(); random = true; draw(); }),
          btn('Start again', () => { y = START.slice(); a = 18; H = 6; p10 = 6; known = 6; random = false; aIn.value = a; hIn.value = H; pIn.value = p10; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function newData() {
    const a0 = rnd(14, 22); let er = rnd(-2, 2);
    y = HOL.map((hol, i) => { if (i) er = Math.round(0.6 * er + rnd(-2, 2)); return Math.max(0, Math.min(40, a0 + i + 1 + 6 * hol + er)); });
    known = 6;
  }
  const avgMiss = (useCarry, upto) => { let s2 = 0; for (let t = 2; t <= upto; t++) s2 += Math.abs(y[t - 1] - (useCarry ? full(t) : g(t))); return s2 / (upto - 1); };
  function bestP() {   // carry share (in tenths) with the smallest average miss over the known weeks
    const keep = p10; let best = 0, bv = Infinity;
    for (let q = 0; q <= 10; q++) { p10 = q; const m = avgMiss(true, known); if (m < bv - 1e-9) { bv = m; best = q; } }
    p10 = keep; return best;
  }

  const chal = challenges(ch, [
    { text: 'Set the carry share to 0. What does the week 7 forecast become?',
      check: st => st.p10 === 0 && st.known === 6,
      why: 'Just the staircase: last week’s gap is ignored. On the lesson data that is 31 rooms instead of 34.' },
    { text: 'Set the holiday blocks to 0. How does the week 7 forecast change?',
      check: st => st.H === 0 && st.known === 6,
      why: 'It drops by the blocks you removed: the holiday switch is 1 in week 7, so the blocks count only there.' },
    { text: 'With weeks 1 to 6 shown, move the carry share to the value with the smallest average miss.',
      check: st => st.pMoved && st.known === 6 && st.p10 === st.best,
      why: 'Right: on these weeks no other share gives a smaller average miss. Only five misses, though, so it is a hint, not proof of a pattern.' },
    { text: 'Use start 18, 6 blocks, share 0.6 on the lesson data, then reveal week 7.',
      check: st => !st.random && st.a === 18 && st.H === 6 && st.p10 === 6 && st.known >= 7,
      why: '18 + 7 + 6 = 31, plus 0.6 × 5 = 3, gives 34. The real count is 35: a miss of just 1 room.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 420 : 700, F = NARROW ? 1.15 : 1, X0 = NARROW ? 44 : 60, X1 = VW - 14, TOP = 30, BASE = 360;
  svg.setAttribute('viewBox', `0 0 ${VW} 420`);
  const sw = (X1 - X0) / 8, xw = t => X0 + sw * (t - 0.5), yv = c => BASE - Math.max(0, Math.min(45, c)) / 45 * (BASE - TOP);

  function draw() {
    const k = [], T = (x, yy, txt, col, size = 14, anchor = 'middle', w = 400) =>
      k.push(s('text', { x, y: yy, fill: col, 'font-size': size * F, 'font-weight': w, 'text-anchor': anchor, 'font-family': 'Consolas, monospace' }, txt));
    for (let c = 0; c <= 40; c += 10) { k.push(s('line', { x1: X0, x2: X1, y1: yv(c), y2: yv(c), stroke: C.line })); T(X0 - 6, yv(c) + 5, c, C.muted, 13, 'end'); }
    for (let t = 1; t <= 8; t++) {
      T(xw(t), BASE + 24, `wk ${t}`, HOL[t - 1] ? C.amber : C.muted, 13);
      // staircase step: regular part in violet, holiday blocks in amber
      k.push(s('line', { x1: xw(t) - sw / 2, x2: xw(t) + sw / 2, y1: yv(g(t)), y2: yv(g(t)), stroke: HOL[t - 1] && H ? C.amber : C.violet, 'stroke-width': 3 }));
      if (t < 8) k.push(s('line', { x1: xw(t) + sw / 2, x2: xw(t) + sw / 2, y1: yv(g(t)), y2: yv(g(t + 1)), stroke: C.violet, 'stroke-width': 2 }));
      if (t <= known) {
        const er = e(t);
        k.push(s('rect', { x: xw(t) - 7, y: Math.min(yv(g(t)), yv(y[t - 1])), width: 14, height: Math.max(1, Math.abs(yv(g(t)) - yv(y[t - 1]))), fill: er >= 0 ? C.green : C.pink, 'fill-opacity': .55 }),
          s('circle', { cx: xw(t), cy: yv(y[t - 1]), r: 7, fill: C.cyan }));
      }
    }
    const tgt = known + 1;
    if (tgt <= 8) {
      k.push(s('circle', { cx: xw(tgt), cy: yv(full(tgt)), r: 8, fill: C.bg, stroke: C.amber, 'stroke-width': 3 }));
      T(X1, 20, `○ forecast for week ${tgt}: ${r1(full(tgt))} rooms`, C.amber, 14, 'end', 700);
    } else T(X1, 20, 'all weeks revealed', C.muted, 14, 'end');
    svg.replaceChildren(...k);

    const lines = [];
    if (tgt <= 8) {
      lines.push(`regression guess, week ${tgt}:`, `  ${a} + ${tgt} + ${H} × ${HOL[tgt - 1]} = ${g(tgt)}`,
        `last error (week ${tgt - 1}): ${y[tgt - 2]} − ${g(tgt - 1)} = ${sg(e(tgt - 1))}`,
        `carry: ${p10 / 10} × ${sg(e(tgt - 1))} = ${sg(p10 / 10 * e(tgt - 1))}`,
        [`forecast = ${g(tgt)} ${sg(p10 / 10 * e(tgt - 1))} = ${r1(full(tgt))}`, C.amber]);
    }
    if (known >= 7) { const t = known; lines.push([`week ${t}: real ${y[t - 1]}, forecast ${r1(full(t))}, miss ${sg(y[t - 1] - full(t))}`, C.cyan]); }
    lines.push([`average miss, weeks 2–${known}: staircase ${r1(avgMiss(false, known))}, with carry ${r1(avgMiss(true, known))}`, C.muted]);
    fbox(box, lines);
    note.textContent = 'Forecast = regression guess + share × last regression error. Green bar: real count above the staircase; pink: below.';
    aL.textContent = `Start height: ${a}`; hL.textContent = `Holiday blocks: ${H}`; pL.textContent = `Carry share: ${p10 / 10}`;
    chal.update({ p10, H, a, known, random, pMoved, best: bestP() });
  }
  draw();
  return () => {};
}
