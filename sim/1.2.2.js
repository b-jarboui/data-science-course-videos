// 1.2.2 Try it: relative frequency = count ÷ total.
// The learner changes how many customers had each wait and sees each share of the whole bar.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const START = [1, 2, 3, 1, 0, 1];               // customers who waited 1..6 minutes
  const COLS = [C.cyan, C.violet, C.amber, C.green, C.pink, '#93c5fd'];
  let v = START.slice(), sel = 2;

  const svg = s('svg', { viewBox: '0 0 480 330' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: turn a tally into a share'),
    h('p', { class: 'sub' }, 'Each block is one customer. Tap a wait (1 to 6 minutes), then use −1 / +1 to change how many customers had it. The top bar is the whole group: 100%.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('−1', () => bump(-1)), btn('+1', () => bump(1)), selLabel),
        h('div', { class: 'sim-row' },
          btn('New morning (random)', () => { v = v.map(() => rnd(0, 5)); if (total() === 0) v[2] = 1; draw(); }, 'go'),
          btn('Busy lunch (16 customers)', () => { v = [2, 4, 4, 3, 2, 1]; sel = 2; draw(); }),
          btn('Start again', () => { v = START.slice(); sel = 2; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const total = () => v.reduce((a, b) => a + b, 0);
  const pct = i => total() ? v[i] / total() * 100 : 0;
  const chal = challenges(ch, [
    { text: 'Make the 3-minute wait exactly 50% of all customers.',
      check: st => st.v[2] > 0 && st.v[2] * 2 === st.n,
      why: 'Yes: its count is exactly half of the total, so it fills half the bar.' },
    { text: 'Give the 3-minute wait MORE customers than 3, but a share of exactly 25%.',
      check: st => st.v[2] > 3 && st.v[2] * 4 === st.n,
      why: 'Right: a bigger count can still be a smaller share when the whole group is bigger.' },
    { text: 'Make a share of 50% with only 2 customers in the whole group.',
      check: st => st.n === 2 && st.v.some(c => c === 1),
      why: 'One person out of two is 50%. Always check the total behind a share.' },
  ]);
  ch.addEventListener('click', () => draw());

  function bump(d) { v[sel] = Math.max(0, Math.min(12, v[sel] + d)); if (total() === 0) v[sel] = 1; draw(); }

  svg.addEventListener('pointerdown', e => {
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(svg.getScreenCTM().inverse());
    const i = Math.floor((q.x - 20) / 73.3);
    if (q.y > 110 && i >= 0 && i < 6) { sel = i; draw(); }
  });

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);

  function draw() {
    const n = total(), k = [];
    // whole bar: every customer as one equal block, coloured by wait
    const X0 = 20, W = 440, bw = W / n;
    k.push(T(X0, 24, 'All customers = 100%', C.muted, 14, 'start'), T(X0 + W, 24, `${n} blocks`, C.muted, 14, 'end'));
    let j = 0;
    v.forEach((c, i) => { for (let b = 0; b < c; b++, j++)
      k.push(s('rect', { x: X0 + j * bw + 1, y: 34, width: Math.max(1, bw - 2), height: 40, rx: 3, fill: COLS[i], 'fill-opacity': i === sel ? 1 : 0.35 })); });
    k.push(s('line', { x1: X0 + W / 2, x2: X0 + W / 2, y1: 30, y2: 80, stroke: C.ink, 'stroke-dasharray': '4 4' }), T(X0 + W / 2, 98, 'half', C.muted, 14));
    // one column per wait
    const BASE = 268, unit = Math.min(28, 130 /Math.max(1, ...v)), sl = W / 6;
    v.forEach((c, i) => {
      const cx = X0 + sl * (i + 0.5);
      if (i === sel) k.push(s('rect', { x: cx - sl / 2 + 3, y: 112, width: sl - 6, height: 214, rx: 8, fill: '#ffffff', 'fill-opacity': 0.06, stroke: COLS[i], 'stroke-opacity': 0.6 }));
      for (let b = 0; b < c; b++) k.push(s('rect', { x: cx - 18, y: BASE - (b + 1) * unit + 1, width: 36, height: unit - 2, rx: 2, fill: COLS[i] }));
      k.push(T(cx, BASE - c * unit - 8, c, COLS[i], 16, 'middle', true),
        T(cx, BASE + 22, `${i + 1} min`, C.ink, 16),
        T(cx, BASE + 46, fmt(Math.round(pct(i) * 10) / 10) + '%', COLS[i], 16, 'middle', true));
    });
    svg.replaceChildren(...k);
    const d = n ? v[sel] / n : 0, dec = Math.round(d * 10000) / 10000;
    fbox(box, [`wait ${sel + 1} min: count = ${v[sel]}`, `total = ${v.join(' + ')} = ${n}`,
      `share = ${v[sel]} ÷ ${n} ${(v[sel] * 10000) % n === 0 ? '=' : '≈'} ${String(dec)}`, [`percent = share × 100 ${(v[sel] * 1000) % n === 0 ? '=' : '≈'} ${fmt(Math.round(d * 1000) / 10)}%`, C.amber]]);
    note.textContent = `All six shares add up to 100% (rounded, the shown numbers may total 99.9 or 100.1). Frequency is the count (${v[sel]}); relative frequency is its share of the whole group.`;
    selLabel.textContent = `Selected: ${sel + 1}-minute wait (${v[sel]} customers)`;
    chal.update({ v: v.slice(), n });
  }
  draw();
}
