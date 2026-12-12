// 8.2.1 Try it: causal diagrams.
// Commuter dots (ring = got a pass) for Central and Hill, and three cards. Tap one card, then another,
// to draw or remove an arrow from the first to the second. The arrows are guesses; the dots are the data.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 430;
  const CARDS = [{ key: 'W', name: 'Workplace', x: VW / 2, y: 190 }, { key: 'P', name: 'Pass receipt', x: NARROW ? 100 : 150, y: 370 },
    { key: 'T', name: 'Commute time', x: VW - (NARROW ? 100 : 150), y: 370 }];
  const CWD = NARROW ? 160 : 180, CHT = 54;
  let edges = new Set(), pick = null, rings = [6, 2], newData = 0;
  let dots = [makeRow(6), makeRow(2)];
  function makeRow(n) { const r = Array(8).fill(false); for (let i = 0; i < n; i++) r[i] = true; for (let i = 7; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: draw the city’s guesses'),
    h('p', { class: 'sub' }, 'Each dot is one commuter; a ring means they got a pass. Drag from one card to another (or tap one, then the other) to draw an arrow from the first to the second. Do it again to remove it.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Clear arrows', () => { edges.clear(); pick = null; draw(); }),
          btn('New data', () => { rings = [rnd(1, 7), rnd(1, 7)]; dots = [makeRow(rings[0]), makeRow(rings[1])]; newData++; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const has = e => edges.has(e);
  const chal = challenges(ch, [
    { text: 'Draw the arrow for where the city hands out passes.',
      check: () => has('WP'), why: 'Yes: the city chose which workplaces got the most passes, so workplace points to pass receipt.' },
    { text: 'Show how the workplace card can influence both other cards.',
      check: () => has('WP') && has('WT'), why: 'Right: one card can send arrows to two others. Where you work may change both the pass and the trip.' },
    { text: 'Finish the lesson’s diagram: add the arrow the city wants to investigate, and nothing else.',
      check: () => edges.size === 3 && has('WP') && has('WT') && has('PT'), why: 'Two arrows point into commute time, and every missing arrow is also a guess: “this does not change that”.' },
    { text: 'Tap New data for fresh commuter dots.',
      check: x => x.newData > 0, why: 'The ring counts alone cannot explain why the passes went where they did: the dots are what was observed, the arrows are guesses others can question.' },
  ]);

  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  const hit = e => { const p = toSvg(e); return CARDS.find(c => Math.abs(p.x - c.x) <= CWD / 2 && Math.abs(p.y - c.y) <= CHT / 2); };
  const toggle = e2 => { edges.has(e2) ? edges.delete(e2) : edges.add(e2); };
  let start = null;   // card under the finger at pointerdown: drag to another card, or tap two cards in turn
  svg.addEventListener('pointerdown', e => {
    start = hit(e) || null;
    if (!start) { pick = null; draw(); return; }
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointercancel', () => { start = null; });
  svg.addEventListener('pointerup', e => {
    if (!start) return;
    const c = hit(e), a = start; start = null;
    if (c && c !== a) { toggle(a.key + c.key); pick = null; }
    else if (c === a) {
      if (!pick) pick = a.key;
      else if (pick === a.key) pick = null;
      else { toggle(pick + a.key); pick = null; }
    }
    draw();
  });
  const card = k => CARDS.find(c => c.key === k);
  function exit(a, b) {   // point where the line a->b leaves card a
    const dx = b.x - a.x, dy = b.y - a.y, t = Math.min((CWD / 2 + 6) / Math.abs(dx || 1e-9), (CHT / 2 + 6) / Math.abs(dy || 1e-9));
    return { x: a.x + dx * t, y: a.y + dy * t };
  }

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' };
    // data rows
    ['Central', 'Hill'].forEach((nm, r) => {
      const y = 38 + r * 56, x0 = NARROW ? 96 : 130, gap = (VW - x0 - 30) / 8;
      k.push(s('text', { x: 14, y: y + 5, fill: C.ink, 'font-size': 15 * F }, nm));
      dots[r].forEach((ring, i) => {
        const cx = x0 + gap * (i + 0.5);
        k.push(s('circle', { cx, cy: y, r: 9, fill: C.cyan }));
        if (ring) k.push(s('circle', { cx, cy: y, r: 15, fill: 'none', stroke: C.amber, 'stroke-width': 3 }));
      });
    });
    k.push(s('line', { x1: 10, x2: VW - 10, y1: 134, y2: 134, stroke: C.line }));
    // arrows
    for (const e of edges) {
      const a = card(e[0]), b = card(e[1]), both = edges.has(e[1] + e[0]);
      let p = exit(a, b), q = exit(b, a);
      if (both) { const L = Math.hypot(b.x - a.x, b.y - a.y), ox = -(b.y - a.y) / L * 9, oy = (b.x - a.x) / L * 9; p = { x: p.x + ox, y: p.y + oy }; q = { x: q.x + ox, y: q.y + oy }; }
      const L = Math.hypot(q.x - p.x, q.y - p.y), ux = (q.x - p.x) / L, uy = (q.y - p.y) / L;
      const col = e === 'PT' ? C.amber : C.cyan;
      k.push(s('line', { x1: p.x, y1: p.y, x2: q.x - ux * 12, y2: q.y - uy * 12, stroke: col, 'stroke-width': 3.5 }),
        s('path', { d: `M${q.x} ${q.y} L${q.x - ux * 16 - uy * 8} ${q.y - uy * 16 + ux * 8} L${q.x - ux * 16 + uy * 8} ${q.y - uy * 16 - ux * 8} Z`, fill: col }));
    }
    CARDS.forEach(c => k.push(s('rect', { x: c.x - CWD / 2, y: c.y - CHT / 2, width: CWD, height: CHT, rx: 10, fill: C.bg,
      stroke: pick === c.key ? C.amber : C.ink, 'stroke-width': pick === c.key ? 4 : 1.5 }),
      s('text', { x: c.x, y: c.y + 6, fill: C.ink, 'font-size': 16 * F, 'font-weight': 700, 'text-anchor': 'middle' }, c.name)));
    if (pick) k.push(s('text', { x: VW / 2, y: VH - 8, fill: C.amber, 'font-size': 14 * F, 'text-anchor': 'middle' }, 'Now tap the next card'));
    svg.replaceChildren(...k);
    const names = { W: 'workplace location', P: 'pass receipt', T: 'commute time' };
    fbox(box, [`data: Central ${rings[0]} of 8 have a pass`, `      Hill    ${rings[1]} of 8 have a pass`,
      edges.size ? ['guesses: ' + [...edges].map(e => `${names[e[0]]} → ${names[e[1]]}`).join(', '), C.cyan] : ['guesses: no arrows yet', C.muted]]);
    const into = [...edges].filter(e => e[1] === 'T').length;
    note.textContent = into >= 2 ? 'Two arrows point into commute time: two possible influences in one picture.'
      : 'Each arrow points from a possible cause to what it could change. The rings are what the city observed.';
    chal.update({ newData });
  }
  draw();
}
