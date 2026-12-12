// 4.1.3 Try it: complements. P(not A) = 1 − P(A); event and complement must fill the whole bar.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const BLUE = '#60a5fa', ORANGE = '#fb923c';
  const EV = { blue: ['blue', i => i < 5], seven: ['tile 7', i => i === 6], above: ['above 5', i => i + 1 > 5], even: ['even', i => (i + 1) % 2 === 0] };
  let ev = 'blue', A = new Set(), mine = new Set(), build = false;

  const svg = s('svg', { viewBox: '0 0 480 260' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const bBtn = btn('', () => { build = !build; mine = new Set(); draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: everything outside the ring'),
    h('p', { class: 'sub' }, 'Pick an event. The tiles outside its ring are its complement, “not the event”. Or build the complement yourself by tapping tiles, and check that the two fill the whole bar.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...Object.keys(EV).map(e => btn('event: ' + EV[e][0], () => setEv(e)))),
        h('div', { class: 'sim-row' }, bBtn, btn('Start again', () => { build = false; setEv('blue'); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Pick “tile 7”. What is the chance of NOT pulling tile 7?',
      check: st => st.ev === 'seven' && !st.build, why: 'Shortcut: 1 − 1/8 = 7/8 = 87.5%, without counting seven tiles.' },
    { text: 'Pick “above 5”, build your own complement, and tap only tiles 1, 2, 3 and 4 (“below 5”).',
      check: st => st.ev === 'above' && st.build && st.mine === '0,1,2,3', why: 'The bar is not full: 3/8 + 4/8 = 7/8. Tile 5 was forgotten!' },
    { text: 'Now fix it: make your complement of “above 5” fill the bar exactly.',
      check: st => st.ev === 'above' && st.build && st.mine === '0,1,2,3,4', why: '“Five or less”: 3/8 + 5/8 = 8/8, the whole bar, with no tile in both.' },
  ]);
  ch.addEventListener('click', () => draw());

  function setEv(e) { ev = e; A = new Set([...Array(8).keys()].filter(EV[e][1])); mine = new Set(); draw(); }
  svg.addEventListener('click', e => { const g = e.target.closest('[data-t]'); if (!g || !build) return; const i = +g.getAttribute('data-t');
    mine.has(i) ? mine.delete(i) : mine.add(i); draw(); });

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null, 'pointer-events': 'none' }, t);
  const pc = x => fmt(Math.round(x * 1000) / 10) + '%';

  function draw() {
    const k = [], X0 = 20, sl = 55, comp = build ? mine : new Set([...Array(8).keys()].filter(i => !A.has(i)));
    for (let i = 0; i < 8; i++) {
      const cx = X0 + sl * (i + 0.5), inA = A.has(i), inC = comp.has(i);
      if (inA) k.push(s('rect', { x: cx - 26, y: 28, width: 52, height: 86, rx: 12, fill: 'none', stroke: C.cyan, 'stroke-width': 3 }));
      if (inC) k.push(s('rect', { x: cx - 26, y: 28, width: 52, height: 86, rx: 12, fill: C.amber, 'fill-opacity': 0.2, stroke: C.amber, 'stroke-width': 3, 'stroke-dasharray': inA ? '6 4' : null }));
      k.push(s('rect', { x: cx - 20, y: 47, width: 40, height: 48, rx: 7, fill: i < 5 ? BLUE : ORANGE, 'data-t': i, cursor: build ? 'pointer' : 'default' }),
        T(cx, 78, i + 1, '#0b1020', 18, 'middle', true));
    }
    k.push(T(X0, 20, `ring = ${EV[ev][0]}`, C.cyan, 15, 'start', true), T(460, 20, build ? 'your “not” group' : '“not” = outside', C.amber, 15, 'end', true));
    // the bar of 8 pieces
    k.push(T(X0, 150, 'the whole bar = 8/8 = 1', C.muted, 15, 'start'));
    for (let i = 0; i < 8; i++) {
      const inA = A.has(i), inC = comp.has(i), x = X0 + i * 55 + 1;
      k.push(s('rect', { x, y: 162, width: 53, height: 34, rx: 4, fill: inA && inC ? C.pink : inA ? C.cyan : inC ? C.amber : 'none', stroke: inA || inC ? 'none' : C.pink, 'stroke-width': 2, 'stroke-dasharray': '4 3' }));
      if (!inA && !inC) k.push(T(x + 26, 185, '?', C.pink, 16, 'middle', true));
    }
    const both = [...comp].filter(i => A.has(i)).length, gap = 8 - A.size - comp.size + both;
    k.push(T(X0, 230, gap ? `${gap} piece${gap > 1 ? 's' : ''} missing: not the whole bar` : both ? `${both} tile${both > 1 ? 's' : ''} counted in both` : 'event + complement = whole bar ✓',
      gap || both ? C.pink : C.green, 16, 'start', true));
    svg.replaceChildren(...k);
    fbox(box, [[`P(${EV[ev][0]}) = ${A.size}/8 = ${pc(A.size / 8)}`, C.cyan],
      [`P(not ${EV[ev][0]}) = 1 − ${A.size}/8 = ${8 - A.size}/8 = ${pc(1 - A.size / 8)}`, C.amber],
      build ? [`your group: ${comp.size}/8  →  ${A.size}/8 + ${comp.size}/8 = ${A.size + comp.size}/8`, gap || both ? C.pink : C.green] : 'check: the two add to 8/8 = 1']);
    note.textContent = build ? 'Tap tiles to build your “not” group. It must hold every tile outside the ring, and nothing else.'
      : 'When “not” is hard to count, count the event and take it away from one.';
    bBtn.textContent = build ? 'Show the true complement' : 'Build the complement yourself';
    chal.update({ ev, build, mine: [...mine].sort((a, b) => a - b).join(',') });
  }
  setEv('blue');
}
