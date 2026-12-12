// 4.3.6 Try it: variance = chance-weighted average of squared distances from the expected value.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NAMES = ['grey', 'blue one', 'blue two', 'gold'], COLS = ['#9ca3af', '#60a5fa', '#3b82f6', '#fbbf24'];
  let pay = [0, 2, 2, 4], sel = 0;

  const svg = s('svg', { viewBox: '0 0 480 330' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lab = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: how much does the payout swing?'),
    h('p', { class: 'sub' }, 'Each slice has chance ¼. The amber line is the expected value. Each square grows with a slice’s distance from it: its area shows the squared distance.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('◀ slice', () => { sel = (sel + 3) % 4; draw(); }), btn('slice ▶', () => { sel = (sel + 1) % 4; draw(); }),
          btn('payout −1', () => setPay(-1)), btn('payout +1', () => setPay(1)), lab),
        h('div', { class: 'sim-row' }, btn('Steady booth (always 2)', () => { pay = [2, 2, 2, 2]; draw(); }), btn('Zero-or-four booth', () => { pay = [0, 0, 4, 4]; draw(); }),
          btn('Start again', () => { pay = [0, 2, 2, 4]; sel = 0; draw(); }, 'go'))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Open the steady booth next door. What is its variance?',
      check: st => st.V === 0, why: 'Every distance is zero, so the variance is zero: the steady booth never surprises you.' },
    { text: 'Keep the expected value at 2 but make the variance bigger than 2.',
      check: st => st.E === 2 && st.V > 2, why: 'Same average, more swing: more risk. A bigger variance does not mean a bigger payout on average.' },
    { text: 'Keep the expected value at 2 and make the variance exactly 1.',
      check: st => st.E === 2 && st.V === 1, why: 'For example 1, 1, 3, 3: every distance is 1, so every squared distance is 1.' },
  ]);
  ch.addEventListener('click', () => draw());
  function setPay(d) { pay[sel] = Math.max(0, Math.min(8, pay[sel] + d)); draw(); }

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);

  function draw() {
    const E = pay.reduce((a, b) => a + b, 0) / 4, d = pay.map(x => x - E), sq = d.map(v => v * v), V = sq.reduce((a, b) => a + b, 0) / 4;
    const k = [], X0 = 30, X1 = 460, px = v => X0 + v / 8 * (X1 - X0), L = 90, U = (X1 - X0) / 8;
    for (let v = 0; v <= 8; v++) k.push(s('line', { x1: px(v), x2: px(v), y1: L, y2: L + 6, stroke: C.muted }), T(px(v), L + 24, v, C.muted, 14));
    k.push(s('line', { x1: X0, x2: X1, y1: L, y2: L, stroke: C.muted, 'stroke-width': 2 }));
    const seen = {};
    pay.forEach((x, i) => { const lvl = seen[x] = (seen[x] || 0) + 1;
      k.push(s('circle', { cx: px(x), cy: L - 14 - (lvl - 1) * 22, r: 10, fill: COLS[i], stroke: i === sel ? '#fff' : 'none', 'stroke-width': 3 })); });
    k.push(s('line', { x1: px(E), x2: px(E), y1: 14, y2: 320, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '6 5' }), T(px(E) + 6, 16, `E[X] = ${fmt(E)}`, C.amber, 15, px(E) > 360 ? 'end' : 'start', true));
    // squares, one row per slice
    pay.forEach((x, i) => { const y = 130 + i * 48, side = Math.min(44, Math.abs(d[i]) * 16), x0 = Math.min(px(x), px(E));
      k.push(s('line', { x1: px(x), x2: px(E), y1: y + 10, y2: y + 10, stroke: COLS[i], 'stroke-width': 3 }));
      if (side > 0) k.push(s('rect', { x: d[i] < 0 ? px(E) - side : px(E), y: y, width: side, height: side, fill: COLS[i], 'fill-opacity': 0.35, stroke: COLS[i] }));
      k.push(T(i < 2 ? 470 : 470, y + 26, `${d[i] < 0 ? '(' + fmt(d[i]) + ')' : fmt(d[i])}² = ${fmt(sq[i])}`, COLS[i], 15, 'end', true)); });
    svg.replaceChildren(...k);
    const sd = Math.sqrt(V);
    fbox(box, [`E[X] = (${pay.join(' + ')}) ÷ 4 = ${fmt(E)}`, `distances: ${d.map(fmt).join(', ')}`, `squared:   ${sq.map(fmt).join(', ')}`,
      [`Var(X) = (${sq.map(fmt).join(' + ')}) × ¼ = ${fmt(V)}`, C.amber], [`sd = √${fmt(V)} ≈ ${fmt(Math.round(sd * 100) / 100)} tokens`, C.cyan]]);
    note.textContent = V === 0 ? 'No swing at all: every payout equals the expected value.' : 'Squaring makes every distance count as positive, so minus and plus cannot cancel.';
    lab.textContent = `${NAMES[sel]} pays ${pay[sel]}`;
    chal.update({ E, V });
  }
  draw();
}
