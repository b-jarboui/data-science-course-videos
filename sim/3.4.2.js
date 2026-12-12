// 3.4.2 Try it: an array keeps values in order under one name; an index, counted from zero, picks one out.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const START = [20, 22, 25, 30, 24, 21, 26];
  let a = START.slice(), idx = 0, asked = false, fresh = false;

  const svg = s('svg', { viewBox: '0 0 480 250' });
  const code = h('div', { class: 'sim-fbox', style: { fontSize: '1.05rem' } });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const iLab = h('span', { class: 'sim-note', style: { margin: 0, fontFamily: 'Consolas, monospace', fontSize: '1.1rem' } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: pick a day by its index'),
    h('p', { class: 'sub' }, 'One week of noon greenhouse temperatures (°C) in one array called readings. Choose an index with − / +, or tap a box, then press “Run”. Remember: counting starts at zero.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, code, svg,
        h('div', { class: 'sim-row' }, btn('index −1', () => setI(idx - 1)), btn('index +1', () => setI(idx + 1)), iLab),
        h('div', { class: 'sim-row' }, btn('Run', () => { asked = true; draw(); }, 'go'),
          btn('New week (random)', () => { a = a.map(() => rnd(15, 35)); fresh = true; asked = false; draw(); }),
          btn('Start again', () => { a = START.slice(); idx = 0; asked = false; fresh = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Your boss asks for Thursday’s reading. Run the right index.',
      check: st => st.asked && st.idx === 3, why: 'Thursday is the fourth day, three steps from the start: index 3.' },
    { text: 'Get Sunday, the last day of the week.',
      check: st => st.asked && st.idx === 6, why: 'Seven boxes are numbered 0 to 6, so the last one is index 6.' },
    { text: 'Ask for index 7. What does the computer say?',
      check: st => st.asked && st.idx === 7, why: 'There is no box at position 7: “index out of range”.' },
    { text: 'Press “New week”, then run the index of the hottest day.',
      check: st => st.asked && st.fresh && st.idx < 7 && st.a[st.idx] === Math.max(...st.a), why: 'You found the position of the biggest value and read it out with one index.' },
  ]);
  ch.addEventListener('click', () => draw());
  function setI(i) { idx = Math.max(0, Math.min(7, i)); asked = false; draw(); }

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null, 'pointer-events': 'none' }, t);
  const X0 = 14, BW = 56, GAP = 8;
  svg.addEventListener('click', e => { const g = e.target.closest('[data-i]'); if (g) setI(+g.getAttribute('data-i')); });

  function draw() {
    const k = [];
    k.push(T(X0, 24, 'readings', C.cyan, 17, 'start', true));
    a.forEach((v, i) => {
      const x = X0 + i * (BW + GAP), on = idx === i, lit = on && asked;
      k.push(T(x + BW / 2, 62, DAYS[i], C.muted, 15),
        s('rect', { x, y: 74, width: BW, height: 64, rx: 8, fill: lit ? C.amber : C.bg, stroke: on ? C.amber : C.cyan, 'stroke-width': on ? 4 : 2, 'data-i': i, cursor: 'pointer' }),
        T(x + BW / 2, 116, v, lit ? '#1a1300' : C.ink, 22, 'middle', true),
        T(x + BW / 2, 166, i, on ? C.amber : C.muted, 18, 'middle', true));
    });
    k.push(T(X0, 200, 'index (steps from the start) ↑', C.muted, 14, 'start'));
    // the step arrow
    const xi = idx >= 7 ? X0 + 7 * (BW + GAP) + 7 : X0 + idx * (BW + GAP) + BW / 2;   // index 7 points at the empty slot
    if (idx > 0) k.push(s('path', { d: `M${X0 + BW / 2} 230 L${xi} 230`, stroke: C.amber, 'stroke-width': 3, 'stroke-dasharray': '6 5' }),
      T((X0 + BW / 2 + xi) / 2, 222, `${idx} step${idx > 1 ? 's' : ''}`, C.amber, 15));
    if (idx >= 7) k.push(s('rect', { x: X0 + 7 * (BW + GAP) - 4, y: 74, width: 22, height: 64, rx: 6, fill: 'none', stroke: C.pink, 'stroke-dasharray': '4 4' }));
    svg.replaceChildren(...k);
    code.replaceChildren(h('div', {}, h('span', { style: { color: C.cyan } }, 'readings'), ` = [${a.join(', ')}]`),
      h('div', {}, h('span', { style: { color: C.cyan } }, 'readings'), h('span', { style: { color: C.amber } }, `[${idx}]`)));
    const out = !asked ? ['press Run to see the result', C.muted] : idx > 6 ? [`IndexError: index ${idx} is out of range`, C.pink] : [`→ ${a[idx]} °C   (${DAYS[idx]})`, C.amber];
    fbox(box, [`array length: ${a.length} values`, `indexes: 0 to ${a.length - 1}`, `readings[${idx}]`, out]);
    note.textContent = idx === 4 && asked ? 'Index 4 is Friday, the fifth day. Thinking of Thursday? Its index is 3.'
      : 'Index = how many steps from the start of the row. Monday is 0 steps away.';
    iLab.textContent = `index = ${idx}`;
    chal.update({ asked, idx, a, fresh });
  }
  draw();
}
