// 9.1.1 Try it: feature vectors.
// Area chunks across, building age up. Each apartment's (area, age) list places one dot.
// Drag a dot (or tap it and use the step buttons) to match its card; see what happens when the order is swapped.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 402;
  const X0 = NARROW ? 46 : 56, X1 = VW - 20, Y0 = 24, Y1 = 344, AX = 12, AY = 16;
  const COL = { A: C.cyan, B: C.amber, C: C.violet };
  const LESSON = [{ id: 'A', area: 3, age: 14, rent: 900 }, { id: 'B', area: 6, age: 2, rent: 1100 }, { id: 'C', area: 9, age: 14, rent: 1300 }];
  let cards = LESSON.map(c => ({ ...c })), pos = { A: [3, 14], B: [0, 0], C: [9, 14] }, sel = 'B';
  let swapped = false, swapSeen = false, taps = [], sameAgeFound = false, newData = 0;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: one apartment, one point'),
    h('p', { class: 'sub' }, 'Steps right = area chunks (10 m² each). Steps up = building age in years. Drag a dot, or tap it and use the step buttons.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Area −1', () => bump(0, -1)), btn('Area +1', () => bump(0, 1)), btn('Age −1', () => bump(1, -1)), btn('Age +1', () => bump(1, 1))),
        h('div', { class: 'sim-row' }, selLabel),
        h('div', { class: 'sim-row' }, btn('Read B age first', () => { swapped = !swapped; if (swapped) swapSeen = true; draw(); }),
          btn('New data', fresh, 'go'))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const ok = id => { const c = cards.find(x => x.id === id); return pos[id][0] === c.area && pos[id][1] === c.age; };
  const chal = challenges(ch, [
    { text: 'Move B to match its card: area 6, age 2.',
      check: () => ok('B'), why: 'Six steps right for area, then two steps up for age: the vector (6, 2).' },
    { text: 'Tap the two dots that sit on the same age line.',
      check: x => x.sameAgeFound, why: 'A and C: same height, so their buildings are the same age. C sits farther right, so it has more floor space.' },
    { text: 'Press “Read B age first”. Where does B land?',
      check: x => x.swapSeen, why: 'At (2, 6): the same two numbers in the wrong order give a different apartment. Position in the list tells you the feature.' },
    { text: 'Tap New data and place all three dots to match their cards.',
      check: x => x.newData > 0 && ok('A') && ok('B') && ok('C'), why: 'Each list, read in the same fixed order, places exactly one point.' },
  ]);

  function fresh() {
    const used = new Set();
    cards = ['A', 'B', 'C'].map(id => { let a, g; do { a = rnd(1, 11); g = rnd(1, 16); } while (used.has(a + ',' + g)); used.add(a + ',' + g); return { id, area: a, age: g, rent: 700 + 50 * rnd(0, 16) }; });
    pos = { A: [0, 0], B: [2, 0], C: [4, 0] }; sel = 'A'; newData++; swapped = false; draw();
  }
  function bump(k, d) { pos[sel][k] = Math.max(0, Math.min(k ? AY : AX, pos[sel][k] + d)); draw(); }
  const px = a => X0 + a / AX * (X1 - X0), py = g => Y1 - g / AY * (Y1 - Y0);
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  let drag = null;
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); let best = null, bd = 30;
    for (const id in pos) { const d = Math.hypot(p.x - px(pos[id][0]), p.y - py(pos[id][1])); if (d < bd) { bd = d; best = id; } }
    if (!best) return;
    sel = best; drag = best; svg.setPointerCapture(e.pointerId);
    taps.push(best); taps = taps.slice(-2);
    // both dots must sit where their cards say, and the cards must share an age
    const cd = id => cards.find(x => x.id === id);
    if (taps.length === 2 && taps[0] !== taps[1] && ok(taps[0]) && ok(taps[1]) && cd(taps[0]).age === cd(taps[1]).age) sameAgeFound = true;
    draw();
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return;
    const p = toSvg(e);
    pos[drag] = [Math.max(0, Math.min(AX, Math.round((p.x - X0) / (X1 - X0) * AX))), Math.max(0, Math.min(AY, Math.round((Y1 - p.y) / (Y1 - Y0) * AY)))];
    draw();
  });
  svg.addEventListener('pointerup', () => { drag = null; });

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' };
    for (let a = 0; a <= AX; a++) k.push(s('line', { x1: px(a), x2: px(a), y1: Y0, y2: Y1, stroke: C.line, 'stroke-opacity': a % 3 ? .45 : 1 }));
    for (let g = 0; g <= AY; g++) k.push(s('line', { x1: X0, x2: X1, y1: py(g), y2: py(g), stroke: C.line, 'stroke-opacity': g % 2 ? .45 : 1 }));
    for (let a = 0; a <= AX; a += 3) k.push(s('text', { x: px(a), y: Y1 + 20 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', ...mono }, a));
    for (let g = 0; g <= AY; g += 4) k.push(s('text', { x: X0 - 8, y: py(g) + 5, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'end', ...mono }, g));
    k.push(s('text', { x: X1, y: Y1 + 40 * F, fill: C.ink, 'font-size': 13 * F, 'text-anchor': 'end' }, 'area chunks →'),
      s('text', { x: X0 + 6, y: Y0 + 16, fill: C.ink, 'font-size': 13 * F }, '↑ age, years'));
    if (swapped) {
      const b = cards.find(c => c.id === 'B');
      const gx = Math.min(b.age, AX), off = b.age > AX, right = gx > AX - 2;
      k.push(s('circle', { cx: px(gx), cy: py(b.area), r: 10, fill: 'none', stroke: C.pink, 'stroke-width': 3, 'stroke-dasharray': off ? '2 4' : '4 3' }),
        s('text', { x: px(gx) + (right ? -14 : 14), y: py(b.area) - 10, fill: C.pink, 'font-size': 14 * F, 'font-weight': 700, 'text-anchor': right ? 'end' : 'start' }, off ? 'B? off the map' : 'B?'));
    }
    for (const id in pos) {
      const [a, g] = pos[id], cx = px(a), cy = py(g);
      if (id === sel) k.push(s('circle', { cx, cy, r: 18, fill: '#ffffff', 'fill-opacity': .12 }));
      k.push(s('circle', { cx, cy, r: 10, fill: COL[id], stroke: ok(id) ? C.green : 'none', 'stroke-width': 3 }),
        s('text', { x: cx + (a > AX - 1 ? -14 : 14), y: cy + (g > AY - 2 ? 22 : -10), fill: COL[id], 'font-size': 16 * F, 'font-weight': 700, 'text-anchor': a > AX - 1 ? 'end' : 'start' }, id));
    }
    svg.replaceChildren(...k);
    fbox(box, [...cards.map(c => [`${c.id}: area ${c.area}, age ${c.age}, rent $${c.rent}${ok(c.id) ? '  ✓' : ''}`, COL[c.id]]),
      `dot ${sel} now at (${pos[sel][0]}, ${pos[sel][1]})`]);
    const b = cards.find(c => c.id === 'B');
    note.textContent = swapped ? `Pink ring: B read age first lands at (${b.age}, ${b.area}), the wrong place. Keep the order: area, then age.` : `B’s full feature vector: (${b.area}, ${b.age}, ${b.rent}). The map shows the first two numbers; rent stays on the card.`;
    selLabel.textContent = `Selected: ${sel}. Its vector: (area ${pos[sel][0]}, age ${pos[sel][1]})`;
    chal.update({ sameAgeFound, swapSeen, newData });
  }
  draw();
}
