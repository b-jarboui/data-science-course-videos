// 8.2.4 Try it: mediators.
// One commuter in three imagined versions: no pass and drive, pass and drive (shuttle), pass and bus.
// The whole saving = saving while driving (shuttle route) + saving from switching (route through bus use, the mediator).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 440;
  let t = [40, 38, 32], ver = 0, seen = new Set([0]), q = 100, newData = 0;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const slider = h('input', { type: 'range', min: 0, max: 100, step: 5, value: 100, style: { flex: '1 1 12rem' },
    oninput: e => { q = +e.target.value; draw(); } });
  const qLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: two routes from the pass'),
    h('p', { class: 'sub' }, 'Tap through the three versions of the same workday. Only one can really happen; the others are imagined.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('1: no pass, drive', () => show(0)), btn('2: pass, drive', () => show(1)), btn('3: pass, bus', () => show(2), 'go')),
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Of 100 commuters like this, how many switch to the bus?'), slider, qLabel),
        h('div', { class: 'sim-row' }, btn('New data', () => { const a = rnd(35, 50), b = rnd(1, 4), c = rnd(3, 9); t = [a, a - b, a - b - c]; newData++; ver = 0; seen = new Set([0]); q = 100; slider.value = 100; draw(); }),
          btn('Back to the lesson', () => { t = [40, 38, 32]; ver = 0; seen = new Set([0]); q = 100; slider.value = 100; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Find the saving when the commuter keeps driving.',
      check: x => x.seen.has(1), why: 'Version 1 to version 2: the travel mode stays at driving, so only the shuttle route works.' },
    { text: 'Now switch to the bus and find the full saving.',
      check: x => x.seen.has(2), why: 'Version 1 to version 3: both routes together. The whole saving is the two steps added.' },
    { text: 'Set the share of people who switch to 25%. How much saving is left on average?',
      check: x => x.q === 25 && x.seen.has(1) && x.seen.has(2), why: 'Only a quarter get the switching saving, so most of the bus route’s minutes disappear.' },
    { text: 'Tap New data. Is the whole saving still the two steps added together?',
      check: x => x.newData > 0, why: 'Always: (first − second) + (second − third) = first − third.' },
  ]);

  function show(i) { ver = i; seen.add(i); draw(); }

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' }, B = 230, TOP = 40, sc = (B - TOP) / 55;
    const bw = NARROW ? 70 : 90, xs = [VW * 0.2, VW * 0.48, VW * 0.76];
    const labs = [['no pass', 'drive'], ['pass', 'drive'], ['pass', 'bus']];
    k.push(s('line', { x1: 14, x2: VW - 14, y1: B, y2: B, stroke: C.line, 'stroke-width': 2 }));
    t.forEach((m, i) => {
      const on = seen.has(i), col = i === 0 ? C.muted : i === 1 ? C.cyan : C.amber;
      k.push(s('rect', { x: xs[i] - bw / 2, y: B - m * sc, width: bw, height: m * sc, rx: 5, fill: col, 'fill-opacity': on ? (i === ver ? .95 : .6) : .12,
        stroke: i === ver ? C.ink : 'none', 'stroke-width': 2 }),
        s('text', { x: xs[i], y: B - m * sc - 10, fill: on ? C.ink : C.muted, 'font-size': 17 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, on ? `${m}` : '?'),
        s('text', { x: xs[i], y: B + 22 * F, fill: C.ink, 'font-size': 14 * F, 'text-anchor': 'middle' }, labs[i][0]),
        s('text', { x: xs[i], y: B + 40 * F, fill: C.muted, 'font-size': 14 * F, 'text-anchor': 'middle' }, labs[i][1]));
    });
    k.push(s('text', { x: 14, y: 22, fill: C.muted, 'font-size': 14 * F }, 'minutes to work'));
    // route diagram
    const dy = 340, P = NARROW ? 58 : 80, T = VW - (NARROW ? 58 : 90), M = VW / 2;
    const route = (x1, y1, x2, y2, col, w) => {   // line with an arrowhead at its end
      const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      k.push(s('line', { x1, y1, x2: x2 - ux * 10, y2: y2 - uy * 10, stroke: col, 'stroke-width': w }),
        s('path', { d: `M${x2} ${y2} L${x2 - ux * 13 - uy * 6} ${y2 - uy * 13 + ux * 6} L${x2 - ux * 13 + uy * 6} ${y2 - uy * 13 - ux * 6} Z`, fill: col }));
    };
    const active1 = ver >= 1, active2 = ver === 2;
    route(P + 30, dy - 8, M - 50, dy - 40, active2 ? C.amber : C.line, active2 ? 4 : 2);
    route(M + 50, dy - 40, T - 40, dy - 8, active2 ? C.amber : C.line, active2 ? 4 : 2);
    route(P + 30, dy + 8, M - 50, dy + 40, active1 ? C.cyan : C.line, active1 ? 4 : 2);
    route(M + 50, dy + 40, T - 40, dy + 8, active1 ? C.cyan : C.line, active1 ? 4 : 2);
    [[P, dy, 'Pass', C.ink], [M, dy - 40, 'Bus use', C.amber], [M, dy + 40, 'Shuttle', C.cyan], [T, dy, 'Commute', C.ink]].forEach(([x, y, l, col]) =>
      k.push(s('rect', { x: x - 44 * F, y: y - 16 * F, width: 88 * F, height: 32 * F, rx: 8, fill: C.bg, stroke: col }),
        s('text', { x, y: y + 5 * F, fill: col, 'font-size': 14 * F, 'font-weight': 700, 'text-anchor': 'middle' }, l)));
    svg.replaceChildren(...k);
    const d1 = t[0] - t[1], d2 = t[1] - t[2], avg = d1 + d2 * q / 100;
    // savings appear only after the learner has tapped the versions they need
    const L = [`version 1: ${t[0]} minutes`];
    if (seen.has(1)) L.push([`while driving: ${t[0]} − ${t[1]} = ${d1} min`, C.cyan]);
    if (seen.has(1) && seen.has(2)) L.push([`from switching: ${t[1]} − ${t[2]} = ${d2} min`, C.amber],
      `whole saving: ${d1} + ${d2} = ${d1 + d2} min`, [`${q} of 100 switch: ${d1} + ${d2} × ${q}% = ${fmt(Math.round(avg * 100) / 100)} min on average`, C.green]);
    else L.push([seen.has(1) ? 'Tap version 3 to see the rest.' : 'Tap version 2 next.', C.muted]);
    fbox(box, L);
    qLabel.textContent = `${q}%`;
    note.textContent = ver === 0 ? 'Version 1: no pass, drive. Tap version 2 next.'
      : ver === 1 ? 'Travel mode held at driving: only the shuttle route is working.'
      : 'Bus use is the mediator: the pass changes travel mode, and travel mode changes the trip. Holding it fixed would leave this saving out.';
    chal.update({ seen, q, newData });
  }
  draw();
}
