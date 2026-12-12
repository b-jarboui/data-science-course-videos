// 16.3.7 Try it: feedback loops. Each round: the score decides a review, the review changes the route,
// the recorded results train the next score. Step / Play to watch the loop; turn on "record route changes" to fix it.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, challenges } = kit;
  let orig = 75, rerouted = 25, limit = 50, record = false;
  let score, scores, last, rec, timer = null;

  const svg = s('svg', { viewBox: '0 0 480 300', role: 'img', 'aria-label': 'Feedback loop' });
  const chart = s('svg', { viewBox: '0 0 480 170', role: 'img', 'aria-label': 'Score by round' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div'), counter = pill('Round 0', C.green);
  const lim = h('input', { type: 'range', min: 25, max: 75, step: 25, value: limit, 'aria-label': 'Review limit',
    oninput: () => { limit = +lim.value; reset(); } });
  const limOut = h('span'), speed = h('input', { type: 'range', min: 1, max: 4, value: 2, 'aria-label': 'Speed',
    oninput: () => { if (timer) { stop(); play(); } } });
  const playB = btn('Play', () => timer ? stop() : play());
  const recB = btn('Record route changes: off', () => { record = !record; reset(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: a feedback loop'),
    h('p', { class: 'sub' }, `Similar North parcels each round. A score at or above the review limit means workers review and reroute them. The model then retrains on the recorded results.`),
    h('div', { class: 'sim-grid' },
      h('div', {},
        h('div', { class: 'sim-card' }, svg,
          h('div', { class: 'sim-row' }, btn('Step', step, 'go'), playB, btn('Reset', reset), counter),
          h('div', { class: 'sim-row' }, h('label', {}, 'Review limit ', lim, ' ', limOut), h('label', {}, 'Speed ', speed)),
          h('div', { class: 'sim-row' }, recB,
            btn('New data', () => { orig = [50, 75, 100][rnd(0, 2)]; rerouted = [0, 25][rnd(0, 1)]; reset(); }))),
        h('div', { class: 'sim-card' }, chart)),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With the lesson settings (review limit 50%), press Step once. How much does the recorded percentage of late parcels fall?', check: st => st.def && st.round >= 1,
      why: `Reviewed and rerouted parcels arrive on time more often, so the recorded share falls (75% → 25% in the lesson: 50 points).` },
    { text: 'Predict: after the model learns again from that result, will the next parcels get a review? Press Step again.', check: st => st.def && st.round >= 2,
      why: 'The lower score falls under the limit, so no review, and the parcels stay on the slow route and arrive late again: the loop feeds itself.' },
    { text: 'Turn on “Record route changes” and run at least 4 rounds. Does the score stay steady?', check: st => st.record && st.round >= 4,
      why: 'With route changes recorded, the model keeps using the earlier 75% late rate for the original route, so reviews continue. Recording alone still cannot show what would have happened without rerouting.' },
  ]);

  function reset() { stop(); rec = 75; score = 75; scores = [75]; last = null; draw(); }
  function stop() { clearInterval(timer); timer = null; playB.textContent = 'Play'; }
  function play() { if (scores.length > 30) reset(); playB.textContent = 'Pause'; timer = setInterval(step, 1200 / +speed.value); }
  function step() {
    if (scores.length > 30) { stop(); return; }
    const review = score >= limit, p = review ? rerouted : orig, lateN = p / 25;
    const next = record ? orig : p;
    last = { old: score, prev: rec, review, p, lateN, next }; rec = p;
    score = next; scores.push(next);
    draw();
  }

  const T = (x, y, t, fill, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, t);
  const node = (x, y, w, title, sub, col) => [
    s('rect', { x: x - w / 2, y: y - 28, width: w, height: 56, rx: 12, fill: C.bg, stroke: col, 'stroke-width': 2 }),
    T(x, y - 6, title, col, 15, 'middle', 700), T(x, y + 15, sub, C.ink, 14)];
  const arrow = (x1, y1, x2, y2) => s('line', { x1, y1, x2, y2, stroke: C.muted, 'stroke-width': 2.5, 'marker-end': 'url(#ah)' });

  function draw() {
    const lt = last || { review: score >= limit, p: null };
    const k = [s('defs', {}, s('marker', { id: 'ah', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' },
      s('path', { d: 'M0,0 L10,5 L0,10 z', fill: C.muted })))];
    k.push(...node(120, 45, 200, 'Model score', `${last ? last.old : score}%`, C.cyan),
      ...node(360, 45, 200, 'Workers decide', (last ? last.old : score) >= limit ? 'review + reroute' : 'no review', C.amber),
      ...node(360, 250, 200, 'Delivery results', last ? `${last.p}% late` : 'not yet', C.pink),
      ...node(120, 250, 200, 'Next training', record ? 'knows reroutes' : 'results only', C.violet),
      arrow(222, 45, 258, 45), arrow(360, 75, 360, 220), arrow(258, 250, 222, 250), arrow(120, 220, 120, 75));
    for (let i = 0; i < 4; i++) {
      const isLate = last && i < last.lateN;
      k.push(s('rect', { x: 180 + i * 32, y: 128, width: 26, height: 26, rx: 4, fill: !last ? C.line : isLate ? '#ef4444' : '#22c55e' }));
    }
    k.push(T(240, 180, last ? `${last.lateN} of 4 parcels late` : 'Press Step', C.ink, 15), T(240, 200, `original route: ${orig}% late`, C.muted, 14),
      T(240, 218, `rerouted: ${rerouted}% late`, C.muted, 14));
    svg.replaceChildren(...k);

    // score per round
    const L = 50, R = 460, TOP = 22, B = 130, n = Math.max(6, scores.length - 1);
    const x = i => L + (R - L) * i / n, y = v => B - (B - TOP) * v / 100, q = [];
    [0, 50, 100].forEach(v => q.push(s('line', { x1: L, x2: R, y1: y(v), y2: y(v), stroke: C.line }), T(L - 6, y(v) + 5, v, C.muted, 14, 'end')));
    q.push(s('line', { x1: L, x2: R, y1: y(limit), y2: y(limit), stroke: C.amber, 'stroke-dasharray': '6 5' }),
      T(R, y(limit) - 6, 'review limit', C.amber, 14, 'end'),
      s('polyline', { points: scores.map((v, i) => `${x(i)},${y(v)}`).join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }),
      ...scores.map((v, i) => s('circle', { cx: x(i), cy: y(v), r: 4, fill: C.cyan })),
      T(L, 16, 'Score (%) by round', C.ink, 14, 'start'), T((L + R) / 2, 160, `round 0 to ${n}`, C.muted, 14));
    chart.replaceChildren(...q);

    limOut.textContent = `${limit}%`;
    recB.textContent = `Record route changes: ${record ? 'on' : 'off'}`;
    counter.textContent = `Round ${scores.length - 1}`;
    fbox(box, last ? [`Score ${last.old}% is ${last.old >= limit ? 'at or above' : 'below'} the limit ${limit}%`,
      `→ ${last.review ? 'review and reroute' : 'no review, original route'}`,
      `→ ${last.lateN} of 4 late = ${last.p}%`,
      [`Recorded late: ${last.prev}% → ${last.p}%: ${last.prev === last.p ? 'no change' : `${last.prev > last.p ? 'decrease' : 'increase'} of ${Math.abs(last.prev - last.p)} percentage points`}`, C.amber],
      [`Next score = ${last.next}%${record ? ' (route changes recorded)' : ' (learned from results only)'}`, C.cyan]]
      : ['Predictions → decisions → results → training', `Start score ${score}%, review limit ${limit}%`, ['Press Step to run one round.', C.amber]]);
    note.textContent = 'An on-time parcel after rerouting does not prove its original route was safe. We never see that missing result.';
    chal.update({ round: scores.length - 1, record, def: limit === 50 && orig === 75 && rerouted === 25 && !record });
  }
  reset();
  return stop;
}
