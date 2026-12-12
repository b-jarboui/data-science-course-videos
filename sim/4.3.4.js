// 4.3.4 Try it: expected value = each payout × its chance, added: the balance point of the bars and the long-run mean.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NAMES = ['grey', 'blue one', 'blue two', 'gold'], COLS = ['#9ca3af', '#60a5fa', '#3b82f6', '#fbbf24'];
  let pay = [0, 2, 2, 4], sel = 3, rounds = 0, total = 0, hist = [];

  const svg = s('svg', { viewBox: '0 0 480 400' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lab = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: find the balance point'),
    h('p', { class: 'sub' }, 'The bars sit on a plank like weights. The triangle is the expected value, where the plank balances. Play many rounds: the running mean settles there. One round costs 3 tokens.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('◀ slice', () => { sel = (sel + 3) % 4; draw(); }), btn('slice ▶', () => { sel = (sel + 1) % 4; draw(); }),
          btn('payout −1', () => setPay(-1)), btn('payout +1', () => setPay(1)), lab),
        h('div', { class: 'sim-row' }, btn('Play 10 rounds', () => play(10), 'go'), btn('Play 1000 rounds', () => play(1000)), btn('Zero-or-four booth', () => { pay = [0, 0, 4, 4]; reset(); })),
        h('div', { class: 'sim-row' }, btn('Start again', () => { pay = [0, 2, 2, 4]; sel = 3; reset(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const E = () => pay.reduce((a, b) => a + b, 0) / 4;
  const chal = challenges(ch, [
    { text: 'Play at least 1000 rounds. Where does the running mean settle?',
      check: st => st.rounds >= 1000 && st.std, why: 'Near 2 tokens: 0×¼ + 2×½ + 4×¼ = 2. The booth keeps about 1 token per round.' },
    { text: 'Change the payouts so the booth breaks even: expected payout 3 tokens.',
      check: st => st.E === 3, why: 'Then each round brings in 3 and pays out 3 on average: no profit in the long run.' },
    { text: 'Try the zero-or-four booth. Can a single spin ever pay the expected value?',
      check: st => st.zf, why: 'Its expected value is also 2, yet every spin pays 0 or 4. Expected does not mean promised.' },
  ]);
  ch.addEventListener('click', () => draw());
  function reset() { rounds = 0; total = 0; hist = []; draw(); }
  function setPay(d) { pay[sel] = Math.max(0, Math.min(8, pay[sel] + d)); reset(); }
  function play(n) { const every = Math.max(1, Math.floor((rounds + n) / 200));
    for (let i = 0; i < n; i++) { total += pay[Math.floor(Math.random() * 4)]; rounds++; if (rounds % every === 0 || i === n - 1) hist.push([rounds, total / rounds]); }
    if (hist.length > 400) hist = hist.filter((_, i) => i % 2 === 0); draw(); }

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const q = c => ({ 1: '¼', 2: '½', 3: '¾', 4: '1' })[c];

  function draw() {
    const k = [], X0 = 40, X1 = 450, px = v => X0 + v / 8 * (X1 - X0), P0 = 170, e = E();
    const vals = [...new Set(pay)].sort((a, b) => a - b), cnt = v => pay.filter(p => p === v).length;
    k.push(s('rect', { x: X0 - 12, y: P0, width: X1 - X0 + 24, height: 8, rx: 4, fill: '#8b6b4a' }));
    for (let v = 0; v <= 8; v++) k.push(T(px(v), P0 + 28, v, C.muted, 14));
    vals.forEach(v => { const hgt = cnt(v) * 30, idx = pay.map((p, i) => p === v ? i : -1).filter(i => i >= 0);
      idx.forEach((i, j) => k.push(s('rect', { x: px(v) - 17, y: P0 - (j + 1) * 30, width: 34, height: 28, rx: 4, fill: COLS[i], stroke: i === sel ? '#fff' : 'none', 'stroke-width': 3 })));
      k.push(T(px(v), P0 - hgt - 8, q(cnt(v)), C.ink, 15, 'middle', true)); });
    k.push(s('polygon', { points: `${px(e)},${P0 + 8} ${px(e) - 16},${P0 + 40} ${px(e) + 16},${P0 + 40}`, fill: C.amber }),
      T(px(e), P0 + 60, `E[X] = ${fmt(e)}`, C.amber, 16, 'middle', true));
    // running mean chart
    const G0 = 380, G1 = 250, gy = v => G0 - v / 8 * (G0 - G1), maxR = Math.max(10, rounds);
    k.push(s('rect', { x: X0, y: G1, width: X1 - X0, height: G0 - G1, fill: 'none', stroke: C.line }), T(X0 + 6, G1 + 18, 'running mean of payouts', C.muted, 14, 'start'),
      s('line', { x1: X0, x2: X1, y1: gy(e), y2: gy(e), stroke: C.amber, 'stroke-dasharray': '6 5' }), T(X0 - 6, gy(e) + 5, fmt(e), C.amber, 14, 'end'));
    if (hist.length > 1) k.push(s('polyline', { points: hist.map(([r, m]) => `${X0 + r / maxR * (X1 - X0)},${gy(m)}`).join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }));
    k.push(T(X1, G0 + 16, `${rounds} rounds`, C.muted, 14, 'end'));
    svg.replaceChildren(...k);
    fbox(box, [vals.map(v => `${v}×${q(cnt(v))}`).join(' + '), [`E[X] = ${vals.map(v => fmt(v * cnt(v) / 4)).join(' + ')} = ${fmt(e)}`, C.amber],
      rounds ? [`played ${rounds}: mean ${fmt(Math.round(total / rounds * 1000) / 1000)}`, C.cyan] : ['play some rounds', C.muted],
      e < 3 ? `booth keeps about ${fmt(3 - e)} per round` : e > 3 ? `booth loses about ${fmt(e - 3)} per round` : 'booth breaks even']);
    note.textContent = rounds && rounds < 50 ? 'With only a few rounds, luck can push the mean far from the expected value.' : 'The expected value is the long-run mean: what happens on average over many tries.';
    lab.textContent = `${NAMES[sel]} pays ${pay[sel]}`;
    chal.update({ rounds, std: pay.join() === '0,2,2,4', E: e, zf: pay.slice().sort().join() === '0,0,4,4' });
  }
  draw();
}
