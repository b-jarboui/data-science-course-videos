// 11.2.1 Try it: the naive forecast.
// The learner reveals the weeks one by one (copy the latest count, then see the real count and the error),
// drags dots to change the counts, and makes new random hotels.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const START = [20, 24, 20, 23, 24, 29, 35];
  let v = START.slice(), known = 6, sel = 5, restarted = false, random = false;

  const svg = s('svg', { viewBox: '0 0 700 420' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: copy the latest count'),
    h('p', { class: 'sub' }, 'Your hotel has 40 rooms. Each filled dot is the rooms taken on a Saturday; hollow dots are forecasts. The dashed line copies the latest count you know. Reveal the weeks one by one, tap a week to select it, or drag its dot up or down.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Reveal next week', () => { if (known < 7) { known++; sel = known - 1; draw(); } }, 'go'),
          btn('Start from week 1', () => { known = 1; sel = 0; restarted = true; draw(); })),
        h('div', { class: 'sim-row' }, btn('−1 room', () => bump(-1)), btn('+1 room', () => bump(1)), selLabel),
        h('div', { class: 'sim-row' },
          btn('New data (random)', () => { const d = [rnd(15, 25)]; while (d.length < 7) d.push(Math.max(5, Math.min(40, d[d.length - 1] + rnd(-5, 5)))); v = d; known = 6; sel = 5; random = true; restarted = false; draw(); }),
          btn('Start again', () => { v = START.slice(); known = 6; sel = 5; random = false; restarted = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const err = i => v[i] - v[i - 1];   // forecast for week i+1 is the count of week i
  const chal = challenges(ch, [
    { text: 'Press “Start from week 1”, then reveal weeks 2 and 3. What is the error for week 3?',
      check: st => st.restarted && st.known >= 3,
      why: 'On the lesson data: 20 − 24 = −4 rooms. A minus sign means the forecast was too high.' },
    { text: 'Reveal the Christmas week, week 7. How big is the miss?',
      check: st => st.known === 7,
      why: 'On the lesson data: 35 − 29 = 6 rooms. When the count jumps, the naive forecast stays at the old count.' },
    { text: 'With at least 4 weeks shown, move the dots so every forecast misses by no more than 1 room (either way).',
      check: st => st.known >= 4 && st.maxErr <= 1,
      why: 'When counts change slowly, copying the latest count works well. That is when the naive forecast shines.' },
    { text: 'Press “New data (random)”, then reveal week 7. Was the forecast again just the week 6 count?',
      check: st => st.random && st.known === 7,
      why: 'Always: the naive forecast for next week equals the last count you have seen, whatever the data.' },
  ]);

  function bump(d) { if (sel < known) { v[sel] = Math.max(0, Math.min(40, v[sel] + d)); draw(); } }

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 420 : 700, F = NARROW ? 1.15 : 1, X0 = NARROW ? 44 : 60, X1 = VW - 14, TOP = 24, BASE = 360;
  svg.setAttribute('viewBox', `0 0 ${VW} 420`);
  const xw = i => X0 + (X1 - X0) * (i + 0.5) / 8, yv = c => BASE - c / 40 * (BASE - TOP);
  const toSvg = e => { const m = svg.getScreenCTM(); if (!m) return null; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(m.inverse()); };
  svg.style.touchAction = 'none';
  let drag = -1;
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (!p) return;
    const i = Math.floor((p.x - X0) / ((X1 - X0) / 8));
    if (i < 0 || i >= known) return;
    sel = i; drag = i; svg.setPointerCapture(e.pointerId); draw();
  });
  const move = e => { if (drag < 0) return; const p = toSvg(e); if (!p) return; v[drag] = Math.max(0, Math.min(40, Math.round((BASE - p.y) / (BASE - TOP) * 40))); draw(); };
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerup', () => { drag = -1; });
  svg.addEventListener('pointercancel', () => { drag = -1; });
  svg.addEventListener('lostpointercapture', () => { drag = -1; });

  function draw() {
    const k = [], T = (x, y, txt, col, size = 14, anchor = 'middle', w = 400) =>
      k.push(s('text', { x, y, fill: col, 'font-size': size * F, 'font-weight': w, 'text-anchor': anchor, 'font-family': 'Consolas, monospace' }, txt));
    for (let g = 0; g <= 40; g += 10) { k.push(s('line', { x1: X0, x2: X1, y1: yv(g), y2: yv(g), stroke: C.line })); T(X0 - 6, yv(g) + 5, g, C.muted, 13, 'end'); }
    k.push(s('rect', { x: xw(sel) - (X1 - X0) / 16, y: TOP - 6, width: (X1 - X0) / 8, height: BASE - TOP + 12, fill: '#fff', 'fill-opacity': .05, rx: 6 }));
    for (let i = 0; i < 8; i++) T(xw(i), BASE + 24, `wk ${i + 1}`, i === 6 ? C.amber : C.muted, 13);
    // error bars for each revealed week after the first
    for (let i = 1; i < known; i++) {
      const e = err(i);
      k.push(s('line', { x1: xw(i), x2: xw(i), y1: yv(v[i - 1]), y2: yv(v[i]), stroke: e >= 0 ? C.green : C.pink, 'stroke-width': 4, 'stroke-opacity': .7 }),
        s('circle', { cx: xw(i), cy: yv(v[i - 1]), r: 6, fill: C.bg, stroke: C.amber, 'stroke-width': 2 }));
      T(xw(i) + 16 * F, (yv(v[i]) + yv(v[i - 1])) / 2 + 5, (e > 0 ? '+' : e < 0 ? '−' : '') + Math.abs(e), e >= 0 ? C.green : C.pink, 13, 'start', 700);
    }
    // the naive forecast: a flat dashed line from the last known count
    const last = v[known - 1];
    k.push(s('line', { x1: xw(known - 1), x2: xw(Math.min(7, known + 1)), y1: yv(last), y2: yv(last), stroke: C.amber, 'stroke-width': 3, 'stroke-dasharray': '9 7' }));
    for (let i = known; i < Math.min(8, known + 2); i++) k.push(s('circle', { cx: xw(i), cy: yv(last), r: 7, fill: C.bg, stroke: C.amber, 'stroke-width': 2.5 }));
    T(X1, 17, `- - forecast for week ${known + 1}: ${last} rooms`, C.amber, 14, 'end', 700);
    for (let i = 0; i < known; i++) k.push(s('circle', { cx: xw(i), cy: yv(v[i]), r: i === sel ? 9 : 7, fill: i === 6 ? C.violet : C.cyan }));
    svg.replaceChildren(...k);

    const errs = []; for (let i = 1; i < known; i++) errs.push(err(i));
    const maxErr = errs.length ? Math.max(...errs.map(Math.abs)) : 0, sgn = e => (e < 0 ? '−' : e > 0 ? '+' : '') + Math.abs(e);
    const lines = [`known weeks: 1 to ${known}`, [`forecast for week ${known + 1} = week ${known} count = ${last}`, C.amber]];
    if (known >= 2) lines.push(`week ${known}: error = ${v[known - 1]} − ${v[known - 2]} = ${sgn(err(known - 1))}`);
    if (errs.length) lines.push([`errors: ${errs.map(sgn).join(', ')}`, C.muted]);
    fbox(box, lines);
    note.textContent = known === 7 ? 'Week 7 is revealed: the dashed line now copies it for week 8.'
      : 'Error = real count − forecast. Plus: the forecast was too low. Minus: too high.';
    selLabel.textContent = sel < known ? `Selected: week ${sel + 1} (${v[sel]} rooms)` : '';
    chal.update({ known, restarted, random, maxErr });
  }
  draw();
  return () => {};
}
