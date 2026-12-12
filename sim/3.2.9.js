// 3.2.9 Try it: outlier investigation. Check neighbours in time, other instruments and records, then keep or mark missing.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const DAYS = [
    { name: 'Day 1', v: [24, 25, 55, 26, 27], o: 2, other: 26, otherName: 'sensor B at the back', log: 'Logs: no record explains it.', fault: true },
    { name: 'Day 2', v: [30, 34, 39, 41, 38], o: 3, other: 40, otherName: 'the gardener’s thermometer', log: 'Roof vent log: stuck closed.', fault: false }];
  let cs = DAYS[0], seen = [false, false, false], verdict = null, done = { d1: false, d2: false }, streak = 0, which = 0;

  const svg = s('svg', { viewBox: '0 0 480 330' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: investigate the outlier'),
    h('p', { class: 'sub' }, 'One reading (amber ring) sits far from the rest. Run the three checks, then decide: keep it as a real extreme, or mark it missing as a fault.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('1. Neighbours in time', () => look(0)), btn('2. Other instrument', () => look(1)), btn('3. Other records', () => look(2))),
        h('div', { class: 'sim-row' }, btn('Keep it (real)', () => decide(false), 'go'), btn('Mark missing (fault)', () => decide(true))),
        h('div', { class: 'sim-row' },
          btn('Day 1', () => load(DAYS[0], 0)), btn('Day 2', () => load(DAYS[1], 1)), btn('New case (random)', () => load(make(), 2)))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Investigate day 1 and make the right decision.', check: st => st.d1, why: 'The 55 jumps 30 degrees and straight back, and sensor B reads 26: a fault.' },
    { text: 'Investigate day 2 and make the right decision.', check: st => st.d2, why: 'The neighbours climb and fall gently, the thermometer agrees, and the vent explains it: a real heat spike.' },
    { text: 'Solve 3 random new cases in a row.', check: st => st.streak >= 3, why: 'Check first, decide second: keep real extremes, fix faults.' },
  ]);
  ch.addEventListener('click', () => draw());

  function make() {
    const fault = Math.random() < 0.5, base = rnd(18, 30), o = rnd(1, 3);
    if (fault) {
      const v = [0, 1, 2, 3, 4].map(i => base + rnd(0, 2) + i % 2), jump = rnd(25, Math.min(35, 60 - base)); v[o] = base + jump;   // stays inside the -10..60 validation rule
      return { name: 'New case', v, o, other: base + rnd(0, 2), otherName: 'a second sensor', log: ['Logs: nothing unusual.', 'Logs: sensor cable loose that day.'][rnd(0, 1)], fault };
    }
    const peak = base + rnd(9, 14), v = [0, 1, 2, 3, 4].map(i => Math.round(peak - Math.abs(i - o) * rnd(3, 5)));
    v[o] = peak;
    return { name: 'New case', v, o, other: peak - rnd(0, 2), otherName: 'a trusted thermometer', log: ['Roof vent log: stuck closed.', 'Heater log: switched on by mistake.', 'Weather log: hottest hour of the year.'][rnd(0, 2)], fault };
  }
  let warn = false;
  function load(c, w) { cs = c; which = w; seen = [false, false, false]; verdict = null; warn = false; draw(); }
  function look(i) { seen[i] = true; warn = false; draw(); }
  function decide(f) {
    if (verdict !== null) return;
    if (!seen.every(Boolean)) { warn = true; draw(); return; }   // check first, decide second
    verdict = f === cs.fault;
    if (verdict && which === 0) done.d1 = true;
    if (verdict && which === 1) done.d2 = true;
    if (which === 2) streak = verdict ? streak + 1 : 0;
    draw();
  }

  const X0 = 60, X1 = 450, Y0 = 250, Y1 = 40, LO = 10, HI = 60;
  const px = i => X0 + i / 4 * (X1 - X0), py = t => Y0 - (Math.min(HI, t) - LO) / (HI - LO) * (Y0 - Y1);
  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);

  function draw() {
    const k = [], v = cs.v, o = cs.o;
    for (let t = LO; t <= HI; t += 10) k.push(s('line', { x1: X0, x2: X1, y1: py(t), y2: py(t), stroke: C.line }), T(X0 - 10, py(t) + 5, t, C.muted, 15, 'end'));
    k.push(T(14, 22, '°C  ' + cs.name, C.ink, 15, 'start'));
    ['10 am', '11 am', 'noon', '1 pm', '2 pm'].forEach((l, i) => k.push(T(px(i), Y0 + 24, l, C.muted, 15)));
    const nb = seen[0];
    k.push(s('polyline', { points: v.map((t, i) => `${px(i)},${py(t)}`).join(' '), fill: 'none', stroke: C.cyan, 'stroke-opacity': nb ? 0.8 : 0.25, 'stroke-width': nb ? 3 : 2 }));
    v.forEach((t, i) => {
      const near = nb && Math.abs(i - o) === 1;
      k.push(s('circle', { cx: px(i), cy: py(t), r: 9, fill: verdict !== null && i === o && cs.fault ? 'none' : (near ? C.violet : C.cyan), stroke: i === o ? C.amber : C.bg, 'stroke-width': i === o ? 4 : 2, 'stroke-dasharray': verdict !== null && i === o && cs.fault ? '4 4' : null }),
        T(px(i) + (i === 4 ? -2 : 0), py(t) - 16, verdict !== null && i === o && cs.fault ? 'NA' : t, i === o ? C.amber : C.ink, 15, 'middle', i === o));
    });
    if (seen[1]) k.push(s('rect', { x: px(o) - 8, y: py(cs.other) - 8, width: 16, height: 16, fill: C.green, transform: `rotate(45 ${px(o)} ${py(cs.other)})` }),
      T(px(o) + (o >= 3 ? -16 : 16), py(cs.other) + 22, cs.other, C.green, 15, o >= 3 ? 'end' : 'start', true));
    if (seen[2]) k.push(T(240, 312, cs.log, C.amber, 15));
    svg.replaceChildren(...k);
    const jumpUp = v[o] - v[o - 1], jumpDn = v[o] - v[o + 1];
    const lines = [`outlier: ${v[o]} °C`];
    lines.push(seen[0] ? [`time: ${v[o - 1]} → ${v[o]} → ${v[o + 1]}  (up ${jumpUp}, down ${jumpDn})`, C.violet] : ['time: not checked', C.muted]);
    lines.push(seen[1] ? [`${cs.otherName}: ${cs.other} °C`, C.green] : ['other instrument: not checked', C.muted]);
    lines.push(seen[2] ? [cs.log, C.amber] : ['records: not checked', C.muted]);
    fbox(box, lines);
    note.textContent = verdict === null ? (seen.every(Boolean) ? 'All three checks done. Now decide.' : warn ? 'Run all three checks before you decide.' : 'An outlier is a question, not an answer. Run the checks.')
      : verdict ? (cs.fault ? 'Right: a fault. Marked missing (NA). Reason written down: a sudden jump that the neighbours and the other instrument do not show.' : 'Right: a real extreme. Keep it, it may be the most important reading.')
      : (cs.fault ? 'Not quite: the neighbours and the other instrument do not agree with it. It is a fault.' : 'Not quite: the neighbours and the other instrument agree. Deleting it would hide a real event.');
    chal.update({ d1: done.d1, d2: done.d2, streak });
  }
  draw();
}
