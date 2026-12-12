// 4.3.2 Try it: a probability mass function. Pool the slices by payout; the bars add up to one.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NAMES = ['grey', 'blue one', 'blue two', 'gold'], COLS = ['#9ca3af', '#60a5fa', '#3b82f6', '#fbbf24'];
  let pay = [0, 2, 2, 4], sel = 0, spins = 0, tally = {};

  const svg = s('svg', { viewBox: '0 0 480 330' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lab = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: pool the chances by payout'),
    h('p', { class: 'sub' }, 'Each slice (1 in 4) sits above its payout. Slices with the same payout share one bar. Spin many times: the dashed marks show what really happened.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('◀ slice', () => { sel = (sel + 3) % 4; draw(); }), btn('slice ▶', () => { sel = (sel + 1) % 4; draw(); }),
          btn('payout −1', () => setPay(-1)), btn('payout +1', () => setPay(1)), lab),
        h('div', { class: 'sim-row' }, btn('Spin 100 times', () => many(100), 'go'), btn('Spin 1000 times', () => many(1000)), btn('Clear spins', () => { spins = 0; tally = {}; draw(); })),
        h('div', { class: 'sim-row' }, btn('Start again', () => { pay = [0, 2, 2, 4]; sel = 0; spins = 0; tally = {}; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Spin 1000 times. Do the shares come close to the bars?',
      check: st => st.spins >= 1000 && st.std, why: 'About 25% zeros, 50% twos and 25% fours: the more you spin, the closer the shares get.' },
    { text: 'Change the payouts so that P(X = 4) is one half.',
      check: st => st.p4 === 2, why: 'Two of the four slices pay 4: 1/4 + 1/4 = 1/2.' },
    { text: 'Make a booth with only one bar. How tall is it?',
      check: st => st.nv === 1, why: 'Every slice pays the same, so that one payout is certain: P = 1. The chances still add up to one.' },
  ]);
  ch.addEventListener('click', () => draw());
  function setPay(d) { pay[sel] = Math.max(0, Math.min(8, pay[sel] + d)); spins = 0; tally = {}; draw(); }
  function many(n) { for (let i = 0; i < n; i++) { const v = pay[Math.floor(Math.random() * 4)]; tally[v] = (tally[v] || 0) + 1; } spins += n; draw(); }

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const frac = c => ({ 1: '1/4', 2: '1/2', 3: '3/4', 4: '1' })[c];

  function draw() {
    const k = [], X0 = 40, X1 = 450, B0 = 270, U = 210, px = v => X0 + v / 8 * (X1 - X0);
    for (let v = 0; v <= 8; v++) k.push(s('line', { x1: px(v), x2: px(v), y1: B0, y2: B0 + 8, stroke: C.muted }), T(px(v), B0 + 28, v, C.muted, 15));
    k.push(s('line', { x1: X0 - 10, x2: X1 + 10, y1: B0, y2: B0, stroke: C.muted, 'stroke-width': 2 }), T(240, 322, 'payout X (tokens)', C.ink, 15));
    [0.25, 0.5, 0.75, 1].forEach(p => k.push(s('line', { x1: X0 - 10, x2: X1 + 10, y1: B0 - p * U, y2: B0 - p * U, stroke: C.line }), T(X0 - 14, B0 - p * U + 5, frac(p * 4), C.muted, 14, 'end')));
    const vals = [...new Set(pay)].sort((a, b) => a - b);
    vals.forEach(v => {
      const idx = pay.map((p, i) => p === v ? i : -1).filter(i => i >= 0), x = px(v), w = 34;
      idx.forEach((i, j) => k.push(s('rect', { x: x - w / 2, y: B0 - (j + 1) * U / 4 + 1, width: w, height: U / 4 - 2, rx: 4, fill: COLS[i], stroke: i === sel ? '#fff' : 'none', 'stroke-width': 3 })));
      k.push(T(x, B0 - idx.length * U / 4 - 10, frac(idx.length), C.amber, 16, 'middle', true));
      if (spins) { const y = B0 - (tally[v] || 0) / spins * U; k.push(s('line', { x1: x - 26, x2: x + 26, y1: y, y2: y, stroke: C.green, 'stroke-width': 3, 'stroke-dasharray': '5 3' })); }
    });
    svg.replaceChildren(...k);
    const lines = vals.map(v => { const c = pay.filter(p => p === v).length; return `P(X = ${v}) = ${Array(c).fill('1/4').join(' + ')} = ${frac(c)}`; });
    lines.push([`all bars: ${vals.map(v => frac(pay.filter(p => p === v).length)).join(' + ')} = 1`, C.amber]);
    if (spins) lines.push([`spins: ${spins}  ` + vals.map(v => `${v}→${fmt(Math.round((tally[v] || 0) / spins * 1000) / 10)}%`).join('  '), C.green]);
    fbox(box, lines);
    note.textContent = 'These bars show the share we expect before any spin. Relative frequency (dashed) is what did happen.';
    lab.textContent = `${NAMES[sel]} slice pays ${pay[sel]}`;
    chal.update({ spins, std: pay.join() === '0,2,2,4', p4: pay.filter(p => p === 4).length, nv: vals.length });
  }
  draw();
}
