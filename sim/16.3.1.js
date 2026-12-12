// 16.3.1 Try it: batch serving vs live serving. A saved 6:00 score vs a fresh score at dispatch.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  // A toy model for this app only: North = 30 + 5 × wait, South = 45 + 5 × wait (percent, at most 100)
  const score = (route, w) => Math.min(100, (route === 'North' ? 30 : 45) + 5 * w);
  let route = 'North', oldW = 2, nowW = 2, mode = 'batch', lesson = true;

  const T = (x, y, t, o = {}) => s('text', { x, y, fill: o.c || C.ink, 'font-size': o.f || 15, 'text-anchor': o.a || 'middle',
    'font-weight': o.w || 400, 'font-family': 'Consolas, monospace' }, t);
  const svg = s('svg', { viewBox: '0 0 480 360' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const bB = btn('Batch: use the saved score', () => { mode = 'batch'; draw(); });
  const lB = btn('Live: ask the model now', () => { mode = 'live'; draw(); });
  const rB = btn('Route: North', () => { route = route === 'North' ? 'South' : 'North'; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: saved score or live score?'),
    h('p', { class: 'sub' }, 'At 6:00 the depot saves Nell’s score. Change the loading wait before dispatch at 8:00, then choose which score the depot uses.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Wait at 8:00 −1 min', () => { nowW = Math.max(0, nowW - 1); draw(); }), btn('Wait at 8:00 +1 min', () => { nowW = Math.min(10, nowW + 1); draw(); })),
        h('div', { class: 'sim-row' }, bB, lB, rB),
        h('div', { class: 'sim-row' },
          btn('New data', () => { oldW = rnd(0, 6); nowW = rnd(0, 10); route = rnd(0, 1) ? 'North' : 'South'; lesson = false; draw(); }),
          btn('Lesson example', () => { oldW = 2; nowW = 2; route = 'North'; lesson = true; mode = 'batch'; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Change Nell’s wait at 8:00 to 6 minutes. How much did the wait change?',
      check: st => st.lesson && st.nowW === 6, why: '6 − 2 = 4 minutes. The saved score still uses the old 2 minutes.' },
    { text: 'With the 6-minute wait, use live serving. Does the decision change?',
      check: st => st.lesson && st.nowW === 6 && st.mode === 'live', why: 'Yes: the live score is 60%, so Nell now goes to review. The saved 40% would have missed it.' },
    { text: 'Change the wait, but find a new wait where the saved score still gives the right decision.',
      check: st => st.lesson && st.route === 'North' && st.nowW !== 2 && st.same, why: 'Small changes may not cross the 50% line, but you only know that by asking the model.' },
    { text: 'Switch to the South route. What is the smallest wait that sends Nell to review?',
      check: st => st.route === 'South' && st.nowW === 1 && st.mode === 'live', why: 'South starts at 45%, so 1 minute gives 50%: the review line.' },
  ]);

  function draw() {
    const k = [], saved = score(route, oldW), live = score(route, nowW), used = mode === 'batch' ? saved : live;
    const dSaved = saved >= 50, dLive = live >= 50;
    // timeline
    k.push(s('line', { x1: 40, x2: 440, y1: 40, y2: 40, stroke: C.muted }));
    [[60, '6:00 score saved'], [420, '8:00 dispatch']].forEach(([x, t], i) => k.push(s('circle', { cx: x, cy: 40, r: 7, fill: i ? C.amber : C.cyan }), T(x, 68, t, { c: i ? C.amber : C.cyan, f: 14, a: i ? 'end' : 'start' })));
    // blocks for waits
    const row = (y, n, col, label) => {
      k.push(T(24, y - 8, label, { a: 'start', c: C.muted, f: 14 }));
      for (let i = 0; i < n; i++) k.push(s('rect', { x: 24 + i * 30, y, width: 26, height: 22, rx: 4, fill: col }));
      if (!n) k.push(T(30, y + 16, 'no wait', { a: 'start', c: col, f: 14 }));
    };
    row(110, oldW, C.cyan, `wait at 6:00: ${oldW} min`);
    row(166, nowW, C.amber, `wait at 8:00: ${nowW} min`);
    // score bars
    const bar = (y, v, col, label, on) => {
      k.push(T(24, y - 8, label, { a: 'start', c: on ? C.ink : C.muted, f: 14, w: on ? 700 : 400 }),
        s('rect', { x: 24, y, width: 400, height: 22, rx: 4, fill: '#18213a', stroke: on ? col : C.line, 'stroke-width': on ? 2 : 1 }),
        s('rect', { x: 24, y, width: 4 * v, height: 22, rx: 4, fill: col, 'fill-opacity': on ? .9 : .4 }),
        T(24 + 4 * v + (v > 85 ? -6 : 6), y + 17, v + '%', { a: v > 85 ? 'end' : 'start', c: v > 85 ? '#06202a' : col, w: 700 }));
    };
    bar(236, saved, C.cyan, 'saved score (batch)', mode === 'batch');
    bar(292, live, C.amber, 'live score (asks the model now)', mode === 'live');
    k.push(s('line', { x1: 224, x2: 224, y1: 216, y2: 324, stroke: C.pink, 'stroke-width': 2, 'stroke-dasharray': '6 5' }), T(230, 344, 'review line 50%', { a: 'start', c: C.pink, f: 14 }));
    svg.replaceChildren(...k);
    bB.classList.toggle('go', mode === 'batch'); lB.classList.toggle('go', mode === 'live');
    rB.textContent = 'Route: ' + route;
    fbox(box, [`change in wait = ${nowW} − ${oldW} = ${nowW - oldW} min`,
      [`saved score ${saved}% → ${dSaved ? 'review' : 'no review'}`, C.cyan],
      [`live score  ${live}% → ${dLive ? 'review' : 'no review'}`, C.amber],
      [`depot uses ${used}%: ${used >= 50 ? 'review' : 'no review'}`, mode === 'batch' && dSaved !== dLive ? C.pink : C.green]]);
    note.textContent = (mode === 'batch' && dSaved !== dLive ? 'Warning: the saved score is out of date and gives the wrong decision. '
      : '') + 'Toy model for this app: North 30% + 5 per minute, South 45% + 5 per minute. A live request takes time to answer.';
    chal.update({ lesson, nowW, mode, route, same: dSaved === dLive });
  }
  draw();
}
