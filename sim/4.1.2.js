// 4.1.2 Try it: an event is a group of outcomes; P(event) = tiles in the ring ÷ all tiles (only if equally likely).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const BLUE = '#60a5fa', ORANGE = '#fb923c';
  const RULES = { even: ['the number is even', i => (i + 1) % 2 === 0], blue: ['the tile is blue', i => i < 5],
    big: ['the number is above 5', i => i + 1 > 5], nine: ['the number is 9', () => false], all: ['a number from 1 to 8', () => true] };
  let ring = new Set([0, 1, 2, 3, 4]), rule = 'blue', big = false, draws = 0, hits = 0, last = -1;

  const svg = s('svg', { viewBox: '0 0 480 250' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const bigBtn = btn('', () => { big = !big; resetDraws(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: draw a ring around an event'),
    h('p', { class: 'sub' }, 'Pick a rule, or tap tiles to put them in or out of the ring. The chance of the event is the tiles in the ring divided by all 8 tiles. Then test it with many draws.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...Object.keys(RULES).map(r => btn(RULES[r][0], () => setRule(r)))),
        h('div', { class: 'sim-row' }, btn('Draw 100 tiles', () => drawN(100), 'go'), btn('Draw 1000', () => drawN(1000)), bigBtn),
        h('div', { class: 'sim-row' }, btn('Start again', () => { big = false; setRule('blue'); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Pick the rule “the number is even”. What is your chance of winning the coffee?',
      check: st => st.rule === 'even', why: '4 tiles out of 8: 4 ÷ 8 = one half, 50%.' },
    { text: 'Tap tiles to build any event with a chance of exactly 5 in 8.',
      check: st => st.size === 5 && st.rule === null, why: 'Any 5 tiles of 8 give 5 ÷ 8 = 62.5%, just like “blue”.' },
    { text: 'Make an event that is impossible.',
      check: st => st.size === 0, why: 'No tile in the ring: 0 ÷ 8 = 0. It can never happen.' },
    { text: 'Make tile 8 twice as big, keep “even”, and draw 1000 tiles. Is it still 50%?',
      check: st => st.big && st.draws >= 1000 && st.even, why: 'No: now tiles are not equally likely, so simple counting is wrong (it lands near 5 in 9, about 56%).' },
  ]);
  ch.addEventListener('click', () => draw());

  function setRule(r) { rule = r; ring = new Set([...Array(8).keys()].filter(RULES[r][1])); resetDraws(); }
  function resetDraws() { draws = 0; hits = 0; last = -1; draw(); }
  function drawN(k) {
    const w = Array.from({ length: 8 }, (_, i) => big && i === 7 ? 2 : 1), tot = w.reduce((a, b) => a + b);
    for (let j = 0; j < k; j++) { let u = Math.random() * tot, i = 0; while (u >= w[i]) { u -= w[i]; i++; } last = i; if (ring.has(i)) hits++; }
    draws += k; draw();
  }
  svg.addEventListener('click', e => { const g = e.target.closest('[data-t]'); if (!g) return; const i = +g.getAttribute('data-t');
    ring.has(i) ? ring.delete(i) : ring.add(i); rule = null; resetDraws(); });

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null, 'pointer-events': 'none' }, t);
  const pc = x => fmt(Math.round(x * 1000) / 10) + '%';

  function draw() {
    const k = [], X0 = 20, sl = 55;
    for (let i = 0; i < 8; i++) {
      const cx = X0 + sl * (i + 0.5), w = big && i === 7 ? 50 : 40, inR = ring.has(i);
      if (inR) k.push(s('rect', { x: cx - 26, y: 30, width: 52, height: 92, rx: 12, fill: C.amber, 'fill-opacity': 0.14, stroke: C.amber, 'stroke-width': 3 }));
      k.push(s('rect', { x: cx - w / 2, y: 76 - w * 0.6, width: w, height: w * 1.2, rx: 7, fill: i < 5 ? BLUE : ORANGE, 'fill-opacity': inR ? 1 : 0.35, stroke: i === last ? '#ffffff' : 'none', 'stroke-width': 3, 'data-t': i, cursor: 'pointer' }),
        T(cx, 83, i + 1, '#0b1020', 18, 'middle', true));
    }
    const p = ring.size / 8;
    k.push(T(X0, 160, 'chance as a bar of 8 pieces:', C.muted, 15, 'start'));
    for (let i = 0; i < 8; i++) k.push(s('rect', { x: X0 + i * 55 + 1, y: 172, width: 53, height: 30, rx: 4, fill: i < ring.size ? C.amber : C.line }));
    k.push(T(X0, 236, draws ? `draws: ${draws}, inside the ring: ${hits} = ${pc(hits / draws)}` : 'no draws yet', draws ? C.cyan : C.muted, 15, 'start'));
    svg.replaceChildren(...k);
    const simple = { 0: '0', 2: '1/4', 4: '1/2', 6: '3/4', 8: '1' }[ring.size];
    fbox(box, [rule ? `event: ${RULES[rule][0]}` : 'event: your own ring', `tiles in ring: ${[...ring].sort((a, b) => a - b).map(i => i + 1).join(', ') || 'none'}`,
      [`P(event) = ${ring.size} ÷ 8${simple && ring.size % 8 ? ' = ' + simple : ''} = ${pc(p)}`, C.amber],
      big ? ['careful: tile 8 is bigger, so the tiles are NOT equally likely', C.pink] : 'every tile equally likely: 1 in 8']);
    note.textContent = ring.size === 0 ? 'An empty ring: impossible, chance 0.' : ring.size === 8 ? 'Every tile in the ring: sure, chance 1.'
      : 'Count the tiles in the ring, then divide by all the tiles.';
    bigBtn.textContent = big ? 'Make tile 8 normal' : 'Make tile 8 twice as big';
    chal.update({ rule, size: ring.size, big, draws, even: [1, 3, 5, 7].every(i => ring.has(i)) && ring.size === 4 });
  }
  draw();
}
