// 8.2.9 Try it: regression discontinuity.
// Commute time against distance from home to work. The rule gives a pass at 5 km or more, so the averages step down there.
// Drag the marker (or use the slider) and read the gap between the dots just either side of it. Add a second perk to see a mixed step.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 400;
  const X0 = NARROW ? 50 : 64, X1 = VW - 16, Y0 = 46, Y1 = 330, D0 = 2, D1 = 8, M0 = 20, M1 = 55, CUT = 5;
  let slope = 1, jump = -6.2, perk = null, marker = 4, pts = [], newData = 0, newAtFive = false;
  const base = d => 35.1 + slope * d;   // average minutes without any perk: 40 at 4.9 km in the lesson
  const avgAt = d => base(d) + (d >= CUT ? jump : 0) + (perk !== null && d >= perk ? -3 : 0);
  function makePts() { pts = []; for (let i = 0; i < 70; i++) { const d = D0 + Math.random() * (D1 - D0); pts.push([d, (Math.random() + Math.random() + Math.random() - 1.5) * 5]); } }
  makePts();

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const slider = h('input', { type: 'range', min: 3, max: 7, step: 0.1, value: 4, style: { flex: '1 1 12rem' }, oninput: e => setMarker(+e.target.value) });
  const mLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: look for a step at the cutoff'),
    h('p', { class: 'sub' }, 'Each faint dot is a commuter. The line traces the average time as distance changes. Passes go to people 5 km or more from work.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Marker:'), slider, mLabel),
        h('div', { class: 'sim-row' }, btn('Marker at 5 km', () => setMarker(5), 'go'),
          btn('Second perk at marker', () => { perk = perk === null ? marker : null; draw(); }),
          btn('New data', () => { slope = Math.round((0.4 + Math.random() * 1.6) * 10) / 10; jump = -Math.round((3 + Math.random() * 5) * 10) / 10; perk = null; makePts(); newData++; newAtFive = marker === 5; draw(); }),
          btn('Back to the lesson', () => { slope = 1; jump = -6.2; perk = null; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Put the marker at 5 km and read the rough gap from the two dots.',
      check: x => x.marker === 5 && x.perk === null, why: 'Just either side of the cutoff, people live almost the same distance away; only the pass rule differs.' },
    { text: 'Move the marker to 6.5 km or beyond. Is there a step there?',
      check: x => x.marker >= 6.5, why: 'No: away from the cutoff the two dots differ only by the gentle slope over 0.2 km.' },
    { text: 'With the marker at 5 km, turn on the second perk. What does the step include now?',
      check: x => x.perk === 5 && x.marker === 5, why: 'Both the pass and the perk start at 5 km, so the step mixes the two and overstates the pass effect.' },
    { text: 'Tap New data and look near 5 km again.',
      check: x => x.newData > 0 && x.marker === 5, why: 'A fresh picture, the same idea: compare the averages arriving at the cutoff from each side.' },
  ]);

  function setMarker(m) { marker = Math.round(m * 10) / 10; slider.value = marker; draw(); }
  const px = d => X0 + (d - D0) / (D1 - D0) * (X1 - X0), py = m => Y1 - (m - M0) / (M1 - M0) * (Y1 - Y0);
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  let drag = false;
  svg.addEventListener('pointerdown', e => { const p = toSvg(e); if (Math.abs(p.x - px(marker)) < 30) { drag = true; svg.setPointerCapture(e.pointerId); } });
  svg.addEventListener('pointermove', e => { if (!drag) return; const p = toSvg(e); setMarker(Math.max(3, Math.min(7, D0 + (p.x - X0) / (X1 - X0) * (D1 - D0)))); });
  svg.addEventListener('pointerup', () => { drag = false; });
  const r1 = x => Math.round(x * 10) / 10;

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' };
    for (let m = 20; m <= 55; m += 10) k.push(s('line', { x1: X0, x2: X1, y1: py(m), y2: py(m), stroke: C.line }),
      s('text', { x: X0 - 8, y: py(m) + 5, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'end', ...mono }, m));
    for (let d = 2; d <= 8; d++) k.push(s('text', { x: px(d), y: Y1 + 20 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', ...mono }, d));
    k.push(s('text', { x: X1, y: Y1 + 42 * F, fill: C.ink, 'font-size': 13 * F, 'text-anchor': 'end' }, 'distance, km →'),
      s('text', { x: X0 + 4, y: Y0 - 18, fill: C.ink, 'font-size': 13 * F }, '↑ minutes'));
    // pass zone
    k.push(s('rect', { x: px(CUT), y: Y0, width: X1 - px(CUT), height: Y1 - Y0, fill: C.amber, 'fill-opacity': .05 }));
    pts.forEach(([d, e]) => k.push(s('circle', { cx: px(d), cy: py(avgAt(d) + e), r: 3.5, fill: d >= CUT ? C.amber : C.cyan, 'fill-opacity': .45 })));
    // average line, broken at the steps
    const breaks = [D0, CUT, ...(perk !== null && perk !== CUT ? [perk] : []), D1].sort((a, b) => a - b);
    for (let i = 0; i < breaks.length - 1; i++) {
      const a = breaks[i], b = breaks[i + 1];
      k.push(s('line', { x1: px(a), y1: py(avgAt(a + 1e-9)), x2: px(b), y2: py(avgAt(b - 1e-9)), stroke: a >= CUT ? C.amber : C.cyan, 'stroke-width': 3 }));
    }
    if (perk !== null) k.push(s('text', { x: px(perk) + 6, y: Y0 + 18, fill: C.pink, 'font-size': 13 * F }, 'perk starts'));
    // marker and the two nearby dots
    const L = r1(marker - 0.1), R = r1(marker + 0.1), aL = avgAt(L), aR = avgAt(R);
    k.push(s('line', { x1: px(marker), x2: px(marker), y1: Y0 - 6, y2: Y1, stroke: C.ink, 'stroke-width': 3 }),
      s('circle', { cx: px(L), cy: py(aL), r: 7, fill: C.cyan, stroke: C.bg, 'stroke-width': 2 }),
      s('circle', { cx: px(R), cy: py(aR), r: 7, fill: C.amber, stroke: C.bg, 'stroke-width': 2 }));
    const right = px(marker) > (X0 + X1) / 2;
    k.push(s('text', { x: px(marker) + (right ? -12 : 12), y: Y1 - 40, fill: C.cyan, 'font-size': 14 * F, 'text-anchor': right ? 'end' : 'start', ...mono }, `${fmt(L)} km: ${fmt(r1(aL))}`),
      s('text', { x: px(marker) + (right ? -12 : 12), y: Y1 - 16, fill: C.amber, 'font-size': 14 * F, 'text-anchor': right ? 'end' : 'start', ...mono }, `${fmt(R)} km: ${fmt(r1(aR))}`));
    svg.replaceChildren(...k);
    const g = r1(aR - aL), sl = r1(slope * 0.2);
    fbox(box, [`nearby gap = ${fmt(r1(aR))} − ${fmt(r1(aL))} = ${fmt(g)}`, [`slope over 0.2 km = ${fmt(sl)}`, C.muted],
      [`step at the marker = ${fmt(r1(g - sl))}`, Math.abs(g - sl) > 0.05 ? C.amber : C.muted],
      perk !== null ? [`perk adds −3 from ${fmt(perk)} km`, C.pink] : ['', C.muted]]);
    mLabel.textContent = `${fmt(marker)} km`;
    note.textContent = marker === 5 ? (perk === 5 ? 'The step at 5 km now mixes the pass with the second perk.' : 'At the cutoff the line steps down: that jump estimates the pass effect for commuters near 5 km.')
      : Math.abs(g - sl) > 0.05 ? 'There is a step here, but not from the pass rule.' : 'No step here: just the gentle slope.';
    chal.update({ marker, perk, newData });
  }
  draw();
}
