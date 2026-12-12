// 4.3.9 Try it: variance of a sum. Var(X + Y) = Var(X) + Var(Y) + 2·Cov(X, Y).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const P = [0, 2, 2, 4];
  let link = 'normal', games = 0, tally = {}, seen = new Set(['normal']);

  const svg = s('svg', { viewBox: '0 0 480 320' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lBtns = [['normal', 'Normal (independent)'], ['repeat', 'Repeat rule'], ['mirror', 'Mirror rule']].map(([l, t]) => btn(t, () => { link = l; games = 0; tally = {}; seen.add(l); draw(); }));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: how much does the total swing?'),
    h('p', { class: 'sub' }, 'Each round pays 0, 2 or 4 (expected 2, variance 2), and the expected total is always 4. Change how the rounds move together and watch the spread of the total.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, h('div', { class: 'sim-row' }, ...lBtns),
        h('div', { class: 'sim-row' }, btn('Play 1000 games', () => play(1000), 'go'), btn('Start again', () => { link = 'normal'; games = 0; tally = {}; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Choose the repeat rule. How big is the variance of the total now?',
      check: st => st.link === 'repeat', why: '8, twice the normal game: 2 + 2 + 2 × 2. The rounds move together (covariance +2).' },
    { text: 'Choose the mirror rule and play 1000 games. How much do the totals swing?',
      check: st => st.link === 'mirror' && st.games >= 1000, why: 'Not at all: every total is exactly 4. 2 + 2 − 2 × 2 = 0. Moving apart makes the total steadier.' },
    { text: 'Go back to the normal game and play 1000 games. In which version can you simply add the two variances?',
      check: st => st.link === 'normal' && st.games >= 1000, why: 'Only the normal game: independent rounds have covariance 0, so 2 + 2 = 4.' },
  ]);
  ch.addEventListener('click', () => draw());

  const pairs = () => link === 'normal' ? [0, 1, 2, 3].flatMap(i => [0, 1, 2, 3].map(j => [P[i], P[j], 1 / 16])) : [0, 1, 2, 3].map(i => [P[i], P[link === 'repeat' ? i : 3 - i], 1 / 4]);
  function play(n) { for (let g = 0; g < n; g++) { const i = Math.floor(Math.random() * 4), j = link === 'normal' ? Math.floor(Math.random() * 4) : link === 'repeat' ? i : 3 - i, t = P[i] + P[j]; tally[t] = (tally[t] || 0) + 1; } games += n; draw(); }

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);

  function draw() {
    const pr = pairs(), cov = pr.reduce((a, [x, y, p]) => a + (x - 2) * (y - 2) * p, 0);
    const dist = {}; pr.forEach(([x, y, p]) => { dist[x + y] = (dist[x + y] || 0) + p; });
    const ts = [0, 2, 4, 6, 8], VT = ts.reduce((a, t) => a + (t - 4) ** 2 * (dist[t] || 0), 0);
    const k = [], X0 = 50, X1 = 440, B0 = 230, px = t => X0 + t / 8 * (X1 - X0), maxP = Math.max(...ts.map(t => dist[t] || 0));
    k.push(s('line', { x1: X0 - 20, x2: X1 + 20, y1: B0, y2: B0, stroke: C.muted, 'stroke-width': 2 }), T(240, B0 + 52, 'total T (tokens)', C.ink, 15), T(X0 - 20, 20, 'chance of each total', C.muted, 14, 'start'));
    ts.forEach(t => { const p = dist[t] || 0, hgt = p / maxP * 150;
      k.push(T(px(t), B0 + 26, t, C.muted, 15), s('rect', { x: px(t) - 24, y: B0 - hgt, width: 48, height: hgt, rx: 4, fill: C.violet }));
      if (p) k.push(T(px(t), B0 - hgt - 8, `${Math.round(p * 16)}/16`, C.ink, 15, 'middle', true));
      if (games) { const q = (tally[t] || 0) / games, y = B0 - q / maxP * 150; k.push(s('line', { x1: px(t) - 30, x2: px(t) + 30, y1: y, y2: y, stroke: C.green, 'stroke-width': 3, 'stroke-dasharray': '5 3' })); } });
    // spread bar: ± one standard deviation around 4
    const sd = Math.sqrt(VT);
    k.push(s('line', { x1: px(4 - sd), x2: px(4 + sd), y1: 46, y2: 46, stroke: C.amber, 'stroke-width': 6, 'stroke-linecap': 'round' }), s('circle', { cx: px(4), cy: 46, r: 7, fill: C.amber }));
    svg.replaceChildren(...k);
    const sg = v => (v >= 0 ? '+ ' : '− ') + fmt(Math.abs(v));
    fbox(box, [`Cov(X, Y) = ${fmt(cov)}`, `Var(T) = 2 + 2 ${sg(2 * cov)}`, [`       = ${fmt(VT)}`, C.amber], `sd(T) = √${fmt(VT)} ≈ ${fmt(Math.round(sd * 100) / 100)}  (amber bar: ±1 sd)`,
      games ? [`played ${games}: totals ${ts.map(t => `${t}:${tally[t] || 0}`).join(' ')}`, C.green] : ['play games to see real totals', C.muted]]);
    note.textContent = link === 'normal' ? 'Independent rounds: covariance 0, so the variances simply add.'
      : link === 'repeat' ? 'The rounds move together: big totals and small totals both get more likely.' : 'The rounds move apart: highs and lows cancel, so the total never swings.';
    lBtns.forEach((b, i) => { b.className = 'sim-btn' + (['normal', 'repeat', 'mirror'][i] === link ? ' go' : ''); });
    chal.update({ link, games, all: seen.has('normal') && seen.has('repeat') && seen.has('mirror') });
  }
  draw();
}
