// 11.3.1 Try it: rolling-origin validation.
// A card hides the weeks after the cutoff. Each press makes one forecast from the visible weeks only,
// reveals the real count, scores the miss and moves the cutoff forward one week.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const START = [40, 41, 44, 42, 44, 45, 48, 46, 49, 48, 50, 52];
  let D = START.slice(), first = 8, checked = 0, rule = 'naive', random = false, done = { naive: false, avg3: false }, doneR = { naive: false, avg3: false };

  const RULES = {
    naive: { label: 'Naive (copy last week)', f: c => D[c - 1], txt: c => `copy week ${c}: ${D[c - 1]}` },
    avg3: { label: 'Average of last 3 weeks', f: c => (D[c - 1] + D[c - 2] + D[c - 3]) / 3,
      txt: c => `(${D[c - 3]} + ${D[c - 2]} + ${D[c - 1]}) ÷ 3 ${eqs((D[c - 1] + D[c - 2] + D[c - 3]) / 3)}` },
  };
  const r2 = x => Math.round(x * 100) / 100, eqs = x => (Math.abs(x - r2(x)) < 1e-9 ? '= ' : '≈ ') + r2(x);

  const svg = s('svg', { viewBox: '0 0 700 400' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const ruleBtns = {};
  for (const key of Object.keys(RULES)) ruleBtns[key] = btn(RULES[key].label, () => { rule = key; checked = 0; draw(); });
  const firstL = h('span', { class: 'sim-note', style: { margin: 0 } });
  const firstIn = h('input', { type: 'range', min: 3, max: 11, value: first, oninput: e => { first = +e.target.value; checked = 0; draw(); } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: roll the cutoff forward'),
    h('p', { class: 'sub' }, 'Each filled dot is the cases of water customers wanted at North in one week; the hollow dot is the forecast. The grey card hides the weeks after the cutoff. Each forecast may use only the weeks you can see.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Check next forecast', () => { if (first + checked < 12) { checked++; draw(); } }, 'go'),
          btn('Put the card back', () => { checked = 0; draw(); })),
        h('div', { class: 'sim-row' }, ...Object.values(ruleBtns)),
        h('div', { class: 'sim-row' }, firstL, firstIn),
        h('div', { class: 'sim-row' },
          btn('New data (random)', () => { const d = [rnd(35, 45)]; while (d.length < 12) d.push(d[d.length - 1] + rnd(-3, 4)); D = d; checked = 0; random = true; doneR = { naive: false, avg3: false }; draw(); }),
          btn('Start again', () => { D = START.slice(); first = 8; firstIn.value = 8; checked = 0; rule = 'naive'; random = false; doneR = { naive: false, avg3: false }; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With the naive rule and the lesson data (first cutoff week 8), press “Check next forecast” until every hidden week is scored. Read the average miss.',
      check: st => st.finished && st.rule === 'naive' && st.first === 8 && !st.random,
      why: 'On the lesson data: 3 + 1 + 2 + 2 = 8 cases, and 8 ÷ 4 = 2 cases per forecast.' },
    { text: 'Switch to “Average of last 3 weeks” and score every hidden week again. Which rule misses less?',
      check: st => st.finished && st.rule === 'avg3' && st.first === 8 && !st.random,
      why: 'The 3-week average misses about 2.08 cases per forecast, the naive rule 2, so the naive rule wins here. Both were tested on the same weeks, so the comparison is fair.' },
    { text: 'Move the first cutoff to week 4, so 8 forecasts get scored, and finish them.',
      check: st => st.first === 4 && st.finished,
      why: 'More cutoffs means more checked forecasts, so the average miss rests on more evidence.' },
    { text: 'Press “New data” and finish the scoring with both rules.',
      check: st => st.random && st.doneR.naive && st.doneR.avg3,
      why: 'Whatever the data, each forecast used only weeks before its cutoff, like a real order would.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 420 : 700, F = NARROW ? 1.15 : 1, X0 = NARROW ? 40 : 56, X1 = VW - 10, TOP = 40, BASE = 340;
  svg.setAttribute('viewBox', `0 0 ${VW} 400`);
  const sw = (X1 - X0) / 12, xw = w => X0 + sw * (w - 0.5);

  function draw() {
    const cut = first + checked, R = RULES[rule], k = [];
    const T = (x, y, txt, col, size = 14, anchor = 'middle', w = 400) =>
      k.push(s('text', { x, y, fill: col, 'font-size': size * F, 'font-weight': w, 'text-anchor': anchor, 'font-family': 'Consolas, monospace' }, txt));
    const lo = Math.floor((Math.min(...D) - 4) / 5) * 5, hi = Math.ceil((Math.max(...D) + 4) / 5) * 5;
    const yv = c => BASE - (c - lo) / (hi - lo) * (BASE - TOP);
    for (let c = lo; c <= hi; c += 5) { k.push(s('line', { x1: X0, x2: X1, y1: yv(c), y2: yv(c), stroke: C.line })); T(X0 - 6, yv(c) + 5, c, C.muted, 13, 'end'); }
    for (let w = 1; w <= 12; w++) T(xw(w), BASE + 24, NARROW ? w : `wk${w}`, w > cut ? C.muted : C.ink, 13);
    // misses already checked
    const misses = [];
    for (let w = first + 1; w <= cut; w++) {
      const f = R.f(w - 1), m = Math.abs(D[w - 1] - f); misses.push(m);
      k.push(s('line', { x1: xw(w), x2: xw(w), y1: yv(f), y2: yv(D[w - 1]), stroke: C.pink, 'stroke-width': 4, 'stroke-opacity': .7 }),
        s('circle', { cx: xw(w), cy: yv(f), r: 6, fill: C.bg, stroke: C.amber, 'stroke-width': 2.5 }));
    }
    for (let w = 1; w <= cut; w++) k.push(s('circle', { cx: xw(w), cy: yv(D[w - 1]), r: 6.5, fill: w > first ? C.green : C.cyan }));
    if (cut < 12) {
      k.push(s('rect', { x: X0 + sw * cut + 2, y: TOP - 30, width: X1 - X0 - sw * cut - 2, height: BASE - TOP + 34, rx: 8, fill: '#3a4566', 'fill-opacity': .92 }),
        s('circle', { cx: xw(cut + 1), cy: yv(R.f(cut)), r: 7.5, fill: C.bg, stroke: C.amber, 'stroke-width': 3 }));
      T(xw(cut + 1) + (cut >= 10 ? -12 : 12), yv(R.f(cut)) - 12, `${r2(R.f(cut))}`, C.amber, 14, cut >= 10 ? 'end' : 'start', 700);
    }
    k.push(s('line', { x1: X0 + sw * cut, x2: X0 + sw * cut, y1: TOP - 30, y2: BASE + 6, stroke: C.amber, 'stroke-width': 2 }));
    T(X0 + sw * cut + (cut > 6 ? -6 : 6), TOP - 14, `cutoff: end of week ${cut}`, C.amber, 13, cut > 6 ? 'end' : 'start', 700);
    svg.replaceChildren(...k);

    const finished = cut === 12, total = misses.reduce((p, q) => p + q, 0);
    if (finished) { done[rule] = true; if (random) doneR[rule] = true; }
    const lines = [`rule: ${R.label}`];
    if (!finished) lines.push([`forecast week ${cut + 1}: ${R.txt(cut)}`, C.amber]);
    lines.push(`misses so far: ${misses.length ? misses.map(r2).join(' + ') : 'none yet'}`);
    if (misses.length) lines.push([`mean absolute error = ${r2(total)} ÷ ${misses.length} ${eqs(total / misses.length)}`, C.green]);
    fbox(box, lines);
    note.textContent = finished ? 'All hidden weeks are scored. Compare rules only on the same weeks.'
      : 'Miss = size of the gap between the forecast and the real count, whichever is higher.';
    for (const [key, b] of Object.entries(ruleBtns)) b.className = 'sim-btn ' + (key === rule ? 'go' : '');
    firstL.textContent = `First cutoff: end of week ${first}`;
    chal.update({ finished, rule, first, random, doneR });
  }
  draw();
  return () => {};
}
