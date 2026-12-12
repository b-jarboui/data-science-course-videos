// 14.2.5 Try it: kernel density estimation with triangular hills (each hill holds 1/6 of the sand).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const LESSON = [2, 3, 4, 6, 7, 8];
  let xs = LESSON.slice(), bw = 2, at = 1, sel = -1, fresh = false, dragged = false;

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const W = NARROW ? 420 : 700, F = NARROW ? 1.2 : 1, X0 = 54 * F, X1 = W - 18 * F, TOP = 40 * F, BASE = 250 * F;
  const svg = s('svg', { viewBox: `0 0 ${W} ${BASE + 56 * F}` });
  const bwIn = h('input', { type: 'range', min: 0.5, max: 4, step: 0.5, value: bw, 'aria-label': 'Bandwidth', style: { flex: '1 1 10rem', minWidth: 0 } });
  const bwOut = h('strong', {});
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: stack the little hills'),
    h('p', { class: 'sub' }, 'Drag the white line to see each hill’s height there. Drag a yellow reading dot to move it. The cyan curve is all the hills added together.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Line −0.25', () => setAt(at - 0.25)), btn('Line +0.25', () => setAt(at + 0.25))),
        h('div', { class: 'sim-row' }, h('label', { style: { display: 'flex', gap: '.5rem', alignItems: 'center', flex: '1 1 100%' } }, 'Bandwidth ', bwIn, bwOut)),
        h('div', { class: 'sim-row' },
          btn('New data', () => { xs = Array.from({ length: 6 }, () => rnd(1, 18) / 2).sort((a, b) => a - b); bw = 2; fresh = true; dragged = false; draw(); }),
          btn('Lesson data', () => { xs = LESSON.slice(); bw = 2; fresh = false; dragged = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  bwIn.addEventListener('input', () => { bw = +bwIn.value; draw(); });
  function setAt(v) { at = Math.max(0, Math.min(10, Math.round(v * 4) / 4)); draw(); }
  const hill = (x, r) => Math.max(0, 1 - Math.abs(x - r) / bw) / (6 * bw);
  const dens = x => xs.reduce((t, r) => t + hill(x, r), 0);
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  function frac(v) {
    if (v < 1e-12) return '0';
    for (let d = 1; d <= 480; d++) { const n = Math.round(v * d); if (n && Math.abs(n / d - v) < 1e-9) { const g = gcd(n, d); return `${n / g}/${d / g}`; } }
    return String(Math.round(v * 1000) / 1000);
  }

  const chal = challenges(ch, [
    { text: 'With the lesson data and bandwidth 2, place the line where the combined height is exactly 1/6.',
      check: st => st.lesson && Math.abs(st.f - 1 / 6) < 1e-9, why: 'At 3 (or 7): 1/24 + 1/12 + 1/24 = 4/24 = 1/6.' },
    { text: 'Now find the low point between the two peaks, where the height is 1/12.',
      check: st => st.lesson && st.at > 4 && st.at < 6 && Math.abs(st.f - 1 / 12) < 1e-9, why: 'At 5 only the hills of 4 and 6 reach: 1/24 + 1/24 = 1/12, half the height at 3.' },
    { text: 'Predict, then drag two readings closer together than 1 unit. What happens to the curve above them?',
      check: st => st.dragged && st.gap < 1, why: 'Their hills overlap more, so their heights add up to a taller peak there. The total area stays 1.' },
    { text: 'Press New data, then try a bandwidth other than 2.',
      check: st => st.fresh && st.bw !== 2, why: 'A different bandwidth can create or hide peaks, even though the readings stay the same.' },
  ]);

  const T = (x, y, t, fill = C.ink, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size * F, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, t);
  const sx = x => X0 + x / 10 * (X1 - X0);
  let drag = null;
  const toX = e => { const m = svg.createSVGPoint(); m.x = e.clientX; m.y = e.clientY; const q = m.matrixTransform(svg.getScreenCTM().inverse()); return [(q.x - X0) / (X1 - X0) * 10, q.y]; };
  svg.addEventListener('pointerdown', e => {
    const [x, y] = toX(e);
    let i = -1, best = 0.5;
    if (y > BASE - 30 * F) xs.forEach((r, j) => { if (Math.abs(r - x) < best) { best = Math.abs(r - x); i = j; } });
    drag = i >= 0 ? { i } : { line: true }; sel = i;
    svg.setPointerCapture(e.pointerId); moveTo(x);
  });
  svg.addEventListener('pointermove', e => { if (drag) moveTo(toX(e)[0]); });
  svg.addEventListener('pointerup', () => { drag = null; sel = -1; draw(); });
  function moveTo(x) {
    if (drag.line) return setAt(x);
    xs[drag.i] = Math.max(0, Math.min(10, Math.round(x * 2) / 2)); dragged = true; draw();
  }

  function draw() {
    bwIn.value = bw; bwOut.textContent = fmt(bw);
    const grid = Array.from({ length: 401 }, (_, i) => i / 40);
    const top = Math.max(0.1, ...grid.map(dens)) * 1.12;
    const sy = v => BASE - v / top * (BASE - TOP), k = [];
    for (let x = 0; x <= 10; x++) {
      k.push(s('line', { x1: sx(x), x2: sx(x), y1: TOP, y2: BASE, stroke: C.line }));
      if (!NARROW || x % 2 === 0) k.push(T(sx(x), BASE + 22 * F, x, C.muted, 13));
    }
    k.push(T(X1, BASE + 46 * F, 'Vibration →', C.ink, 14, 'end'), T(X0 - 44 * F, 22 * F, 'Density ↑', C.ink, 14, 'start'), T(X0 - 6, BASE + 5, 0, C.muted, 13, 'end'));
    const clip = x => Math.max(0, Math.min(10, x));
    xs.forEach(r => {
      const reach = hill(at, r) > 0;
      k.push(s('polyline', { points: [r - bw, r, r + bw].map(clip).map(x => `${sx(x)},${sy(hill(x, r))}`).join(' '),
        fill: C.violet, 'fill-opacity': reach ? .25 : .06, stroke: C.violet, 'stroke-width': reach ? 2 : 1 }));
    });
    k.push(s('polyline', { points: grid.map(x => `${sx(x)},${sy(dens(x))}`).join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 3.5 }));
    const ax = sx(at), f = dens(at);
    k.push(s('line', { x1: ax, x2: ax, y1: TOP, y2: BASE, stroke: C.ink, 'stroke-width': 2 }), s('circle', { cx: ax, cy: sy(f), r: 6 * F, fill: C.cyan, stroke: C.ink }));
    xs.forEach(r => hill(at, r) > 0 && k.push(s('circle', { cx: ax, cy: sy(hill(at, r)), r: 4 * F, fill: C.violet })));
    xs.forEach((r, i) => k.push(s('circle', { cx: sx(r), cy: BASE, r: (i === sel ? 10 : 8) * F, fill: C.amber, stroke: C.bg })));
    svg.replaceChildren(...k);
    const parts = xs.map(r => [r, hill(at, r)]).filter(p => p[1] > 1e-12);
    fbox(box, [`line at ${fmt(at)} · bandwidth ${fmt(bw)}`, `each hill: area 1/6, top 1/${fmt(6 * bw)}`,
      ...(parts.length ? parts.map(([r, v]) => [`hill at ${fmt(r)}: ${frac(v)}`, C.violet]) : ['no hill reaches this line']),
      [`density = ${parts.length > 1 ? parts.map(p => frac(p[1])).join(' + ') + ' = ' : ''}${frac(f)}`, C.cyan]]);
    note.textContent = `${parts.length} of the 6 hills ${parts.length === 1 ? 'reaches' : 'reach'} the line. The area under the cyan curve is always 1.`;
    const sorted = xs.slice().sort((a, b) => a - b);
    chal.update({ lesson: !fresh && bw === 2 && xs.join() === LESSON.join(), f, at, gap: Math.min(...sorted.slice(1).map((v, i) => v - sorted[i])), fresh, bw, dragged });
  }
  draw();
}
