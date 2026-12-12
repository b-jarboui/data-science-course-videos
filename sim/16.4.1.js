// 16.4.1 Try it: coordinates on a local projected grid. Drag sensors along the street (same north coordinate),
// tap two sensors to measure their distance in meters, and see why degrees are not meters.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const START = [{ n: 'A', e: 0, t: 18 }, { n: 'B', e: 100, t: 18 }, { n: 'C', e: 300, t: 22 }, { n: 'D', e: 400, t: 22 }];
  let sen = START.map(o => ({ ...o })), pair = [0, 1], lat = 0, moved = false;

  const svg = s('svg', { viewBox: '0 0 480 250', role: 'img', 'aria-label': 'Sensors on a grid' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const latIn = h('input', { type: 'range', min: 0, max: 80, step: 10, value: 0, 'aria-label': 'Latitude in degrees', oninput: () => { lat = +latIn.value; draw(); } });
  const latOut = h('span');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: measuring distances on a map'),
    h('p', { class: 'sub' }, 'All four sensors are 100 m north of the starting point. Drag a sensor along the street, and tap two sensors to measure the distance between them.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('← 10 m', () => nudge(-10)), btn('10 m →', () => nudge(10))),
        h('div', { class: 'sim-row' },
          btn('New positions (random)', () => {
            sen.forEach(o => { o.e = -999; }); sen.forEach((o, n) => { let e; do { e = rnd(0, 50) * 10; } while (!free(n, e)); o.e = e; }); moved = true; draw();
          }, 'go'),
          btn('Start again', () => { sen = START.map(o => ({ ...o })); pair = [0, 1]; moved = false; draw(); })),
        h('div', { class: 'sim-row' }, h('label', {}, 'Degrees instead: latitude ', latIn, ' ', latOut))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const dist = () => Math.abs(sen[pair[0]].e - sen[pair[1]].e);
  const name = () => pair.map(i => sen[i].n).sort().join('');
  const chal = challenges(ch, [
    { text: 'Tap B and C. How far apart are they?', check: st => st.name === 'BC' && !st.moved,
      why: 'Same north coordinate, so 300 − 100 = 200 meters.' },
    { text: 'Drag or nudge a sensor so that two sensors are exactly 150 m apart, and measure them.', check: st => st.d === 150,
      why: 'Distance = larger east coordinate − smaller east coordinate = 150 m.' },
    { text: 'Set the latitude to 60°. How many meters is 0.001° of east–west angle there?', check: st => st.lat === 60,
      why: 'About 56 m, only half of the 111 m at the equator. A difference in degrees is not a distance in meters.' },
  ]);

  const T = (x, y, txt, fill, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, txt);
  const X = e => 40 + e * 0.8, Y = 150;
  const toSvg = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  let drag = -1, last = 1;
  const free = (idx, e) => sen.every((o, n) => n === idx || Math.abs(o.e - e) >= 50);
  function nudge(d) { const idx = pair[last], e = Math.max(0, Math.min(500, sen[idx].e + d)); if (free(idx, e)) { sen[idx].e = e; moved = true; } draw(); }
  function pick(i) { if (!pair.includes(i)) { pair = [pair[1], i]; } last = pair.indexOf(i); }
  svg.addEventListener('pointerdown', ev => {
    const p = toSvg(ev); let best = -1, bd = 30;
    sen.forEach((o, i) => { const d = Math.hypot(X(o.e) - p.x, Y - p.y); if (d < bd) { bd = d; best = i; } });
    if (best < 0) return;
    pick(best); drag = best; svg.setPointerCapture(ev.pointerId); draw();
  });
  svg.addEventListener('pointermove', ev => {
    if (drag < 0) return;
    const e = Math.max(0, Math.min(500, Math.round((toSvg(ev).x - 40) / 0.8 / 10) * 10));
    if (e !== sen[drag].e && free(drag, e)) { sen[drag].e = e; moved = true; draw(); }
  });
  svg.addEventListener('pointerup', () => { drag = -1; });

  function draw() {
    const k = [];
    for (let e = 0; e <= 500; e += 100) k.push(s('line', { x1: X(e), x2: X(e), y1: 40, y2: 205, stroke: C.line }), T(X(e), 226, `${e}`, C.muted, 14));
    k.push(T(240, 246, 'meters east of the starting point', C.muted, 14),
      s('line', { x1: X(0), x2: X(500), y1: Y, y2: Y, stroke: '#3b4a75', 'stroke-width': 10, 'stroke-linecap': 'round' }));
    const [i, j] = pair, a = X(sen[i].e), b = X(sen[j].e), lo = Math.min(a, b), hi = Math.max(a, b);
    k.push(s('path', { d: `M${lo},92 v-10 H${hi} v10`, fill: 'none', stroke: C.amber, 'stroke-width': 2.5 }),
      T(Math.min(Math.max((lo + hi) / 2, 60), 420), 70, `${dist()} m`, C.amber, 17, 'middle', 700));
    sen.forEach((o, n) => {
      const on = pair.includes(n), x = X(o.e);
      k.push(s('circle', { cx: x, cy: Y, r: 14, fill: on ? C.amber : C.cyan, stroke: C.bg, 'stroke-width': 2, style: 'cursor:grab' }),
        T(x, Y + 5, o.n, '#06202a', 15, 'middle', 700), T(x, Y + (n % 2 ? 50 : 34), `${o.t}°C`, C.ink, 14));
    });
    svg.replaceChildren(...k);
    const m = 111.32 * Math.cos(lat * Math.PI / 180), A = sen[i], B = sen[j], big = A.e >= B.e ? A : B, small = big === A ? B : A;
    latOut.textContent = `${lat}°`;
    fbox(box, [`${A.n}: (${A.e} m east, 100 m north)`, `${B.n}: (${B.e} m east, 100 m north)`,
      'Distance = larger east − smaller east', [`${big.n}${small.n} = ${big.e} − ${small.e} = ${dist()} m`, C.amber],
      [`At latitude ${lat}°: 0.001° east = ${Math.round(m)} m`, C.violet]]);
    note.textContent = 'This works because our local projected grid uses meters. With angles (degrees), the same difference covers fewer meters as you move away from the equator.';
    chal.update({ name: name(), d: dist(), lat, moved });
  }
  draw();
}
