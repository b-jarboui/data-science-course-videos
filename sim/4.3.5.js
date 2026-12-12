// 4.3.5 Try it: expected value of a changed payout. Change each payout first, then weight by chance.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const X = [0, 2, 4], P = [0.25, 0.5, 0.25], PQ = ['¼', '½', '¼'];
  const RULES = { sq: ['square prize: X × X', x => x * x, false], dbl: ['double prize: 2X', x => 2 * x, true], line: ['straight line: aX + b', null, true] };
  let rule = 'sq', a = 1, b = 1;

  const svg = s('svg', { viewBox: '0 0 480 300' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const rBtns = Object.keys(RULES).map(r => btn(RULES[r][0], () => { rule = r; draw(); }));
  const abLab = h('span', { class: 'sim-note', style: { margin: 0, fontFamily: 'Consolas, monospace', fontSize: '1.05rem' } });
  const abRow = h('div', { class: 'sim-row' }, btn('a −1', () => { a = Math.max(-3, a - 1); draw(); }), btn('a +1', () => { a = Math.min(4, a + 1); draw(); }),
    btn('b −1', () => { b = Math.max(-5, b - 1); draw(); }), btn('b +1', () => { b = Math.min(8, b + 1); draw(); }), abLab);
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: change the prize, find the new mean'),
    h('p', { class: 'sub' }, 'Same spinner: 0, 2 or 4 tokens with chances ¼, ½, ¼, so E[X] = 2. Pick a rule that changes each payout and compare the two orders.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, h('div', { class: 'sim-row' }, ...rBtns), abRow,
        h('div', { class: 'sim-row' }, btn('Start again', () => { rule = 'sq'; a = 1; b = 1; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const g = x => rule === 'line' ? a * x + b : RULES[rule][1](x);
  const chal = challenges(ch, [
    { text: 'Pick the square prize. Is its mean the square of the old mean?',
      check: st => st.rule === 'sq', why: 'No: E[X²] = 0 + 2 + 4 = 6, but (E[X])² = 2² = 4. The big prize, 16, pulls the mean up.' },
    { text: 'Pick the double prize. Does the shortcut work now?',
      check: st => st.rule === 'dbl', why: 'Yes: E[2X] = 4 = 2 × E[X]. A straight-line change passes straight through.' },
    { text: 'With a straight line aX + b, make the expected prize exactly 7 tokens.',
      check: st => st.rule === 'line' && st.Eg === 7, why: 'a × 2 + b = 7, for example 3X + 1 or X + 5: change the old mean directly.' },
  ]);
  ch.addEventListener('click', () => draw());

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);

  function draw() {
    const gx = X.map(g), Eg = gx.reduce((s2, v, i) => s2 + v * P[i], 0), gE = g(2), lo = Math.min(0, ...gx), hi = Math.max(16, ...gx);
    const k = [], X0 = 30, X1 = 460, px = v => X0 + (v - lo) / (hi - lo) * (X1 - X0);
    const axis = (y, label) => { k.push(s('line', { x1: X0, x2: X1, y1: y, y2: y, stroke: C.muted, 'stroke-width': 2 }), T(X0, y - 64, label, C.muted, 14, 'start'));
      for (let v = Math.ceil(lo / 4) * 4; v <= hi; v += 4) k.push(s('line', { x1: px(v), x2: px(v), y1: y, y2: y + 6, stroke: C.muted }), T(px(v), y + 22, v, C.muted, 14)); };
    axis(100, 'old payout X'); axis(250, 'new payout g(X)');
    X.forEach((x, i) => {
      k.push(s('rect', { x: px(x) - 12, y: 100 - P[i] * 100, width: 24, height: P[i] * 100, fill: C.cyan }),
        s('line', { x1: px(x), y1: 112, x2: px(gx[i]), y2: 250 - P[i] * 100 - 4, stroke: C.muted, 'stroke-dasharray': '4 4' }),
        s('rect', { x: px(gx[i]) - 12, y: 250 - P[i] * 100, width: 24, height: P[i] * 100, fill: C.violet }));
    });
    // markers: E[g(X)] and g(E[X])
    k.push(s('polygon', { points: `${px(Eg)},254 ${px(Eg) - 10},274 ${px(Eg) + 10},274`, fill: C.amber }),
      s('polygon', { points: `${px(gE)},274 ${px(gE) - 9},254 ${px(gE) + 9},254`, fill: 'none', stroke: C.pink, 'stroke-width': 2 }),
      s('polygon', { points: `${px(2)},104 ${px(2) - 10},124 ${px(2) + 10},124`, fill: C.amber }));
    k.push(T(X0, 294, `▲ E[g(X)] = ${fmt(Eg)}`, C.amber, 15, 'start', true), T(X1, 294, `▽ g(E[X]) = ${fmt(gE)}`, C.pink, 15, 'end', true));
    svg.replaceChildren(...k);
    const name = rule === 'line' ? `${a}X ${b < 0 ? '−' : '+'} ${Math.abs(b)}` : rule === 'sq' ? 'X²' : '2X';
    fbox(box, [`rule: g(X) = ${name}`, `new payouts: ${gx.join(', ')}`,
      [`E[g(X)] = ${gx.map((v, i) => `${v}×${PQ[i]}`).join(' + ')} = ${fmt(Eg)}`, C.amber],
      [`g(E[X]) = g(2) = ${fmt(gE)}`, C.pink],
      Eg === gE ? ['same: the shortcut works for straight lines', C.green] : [`gap = ${fmt(Eg - gE)}: change each value first!`, C.pink]]);
    note.textContent = Eg === gE ? 'A straight-line change (times a number, plus a number) lets you change the mean directly.'
      : 'A rule that bends, like squaring, needs each payout changed first. The gap 6 − 4 = 2 will return as the variance.';
    rBtns.forEach((bt, i) => { bt.className = 'sim-btn' + (Object.keys(RULES)[i] === rule ? ' go' : ''); });
    abRow.style.display = rule === 'line' ? '' : 'none';
    abLab.textContent = `g(X) = ${name}`;
    chal.update({ rule, Eg });
  }
  draw();
}
