// 4.3.8 Try it: linearity of expectation. E[X + Y] = E[X] + E[Y], linked or not.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const P1 = [0, 2, 2, 4], NAMES = ['grey', 'blue one', 'blue two', 'gold'];
  let P2 = [0, 2, 2, 4], link = 'normal', sel = 3, games = 0, sum = 0;

  const svg = s('svg', { viewBox: '0 0 480 330' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lab = h('span', { class: 'sim-note', style: { margin: 0 } });
  const lBtns = [['normal', 'Normal (independent)'], ['repeat', 'Repeat rule'], ['mirror', 'Mirror rule']].map(([l, t]) => btn(t, () => { link = l; games = sum = 0; draw(); }));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the expected total'),
    h('p', { class: 'sub' }, 'Total T = round one X + round two Y. Choose how the rounds are linked, change round two’s payouts, and compare the long way with the short way.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, h('div', { class: 'sim-row' }, ...lBtns),
        h('div', { class: 'sim-row' }, btn('◀ slice', () => { sel = (sel + 3) % 4; draw(); }), btn('slice ▶', () => { sel = (sel + 1) % 4; draw(); }),
          btn('round two −1', () => setP(-1)), btn('round two +1', () => setP(1)), lab),
        h('div', { class: 'sim-row' }, btn('Play 1000 games', () => play(1000), 'go'), btn('Start again', () => { P2 = [0, 2, 2, 4]; link = 'normal'; games = sum = 0; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const pairs = () => link === 'normal' ? [0, 1, 2, 3].flatMap(i => [0, 1, 2, 3].map(j => [i, j, 1 / 16]))
    : [0, 1, 2, 3].map(i => [i, link === 'repeat' ? i : 3 - i, 1 / 4]);
  const chal = challenges(ch, [
    { text: 'Play 1000 normal games. What total should a player expect?',
      check: st => st.link === 'normal' && st.games >= 1000 && st.std, why: '64/16 = 4 the long way, and 2 + 2 = 4 the short way.' },
    { text: 'Switch to the repeat rule. Does the expected total change?',
      check: st => st.link === 'repeat' && st.std, why: 'Still 4: 0×¼ + 4×½ + 8×¼. Round two still averages 2, it only copies round one.' },
    { text: 'Use the mirror rule and give round two’s gold slice a payout of 8.',
      check: st => st.link === 'mirror' && st.P2[3] === 8, why: 'E[Y] is now 3, and E[T] = 2 + 3 = 5 even with the link: no joint table needed.' },
  ]);
  ch.addEventListener('click', () => draw());
  function setP(d) { P2[sel] = Math.max(0, Math.min(9, P2[sel] + d)); games = sum = 0; draw(); }
  function play(n) { for (let g = 0; g < n; g++) { const i = Math.floor(Math.random() * 4), j = link === 'normal' ? Math.floor(Math.random() * 4) : link === 'repeat' ? i : 3 - i; sum += P1[i] + P2[j]; } games += n; draw(); }

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);

  function draw() {
    const dist = {};
    pairs().forEach(([i, j, p]) => { const t = P1[i] + P2[j]; dist[t] = (dist[t] || 0) + p; });
    const ts = Object.keys(dist).map(Number).sort((a, b) => a - b), ET = ts.reduce((a, t) => a + t * dist[t], 0);
    const EX = P1.reduce((a, b) => a + b) / 4, EY = P2.reduce((a, b) => a + b) / 4;
    const k = [], X0 = 30, X1 = 460, B0 = 230, maxT = 13, px = t => X0 + t / maxT * (X1 - X0), U = 300;
    for (let t = 0; t <= maxT; t++) k.push(s('line', { x1: px(t), x2: px(t), y1: B0, y2: B0 + 6, stroke: C.muted }), T(px(t), B0 + 24, t, C.muted, 14));
    k.push(s('line', { x1: X0, x2: X1, y1: B0, y2: B0, stroke: C.muted, 'stroke-width': 2 }), T(240, B0 + 50, 'total T = X + Y (tokens)', C.ink, 15), T(X0, 22, 'chance of each total (in sixteenths)', C.muted, 14, 'start'));
    const maxP = Math.max(...ts.map(t => dist[t]));
    ts.forEach(t => { const p = dist[t], hgt = p / maxP * 160;
      k.push(s('rect', { x: px(t) - 13, y: B0 - hgt, width: 26, height: hgt, rx: 3, fill: C.violet }), T(px(t), B0 - hgt - 8, Math.round(p * 16), C.ink, 15, 'middle', true)); });
    k.push(s('polygon', { points: `${px(ET)},${B0 + 2} ${px(ET) - 12},${B0 + 22} ${px(ET) + 12},${B0 + 22}`, fill: C.amber }));
    if (games) k.push(T(X1, 44, `mean of ${games} games: ${fmt(Math.round(sum / games * 100) / 100)}`, C.green, 15, 'end', true));
    svg.replaceChildren(...k);
    const long = ts.map(t => `${t}×${Math.round(dist[t] * 16)}`).join(' + ');
    fbox(box, [`long way: (${long}) ÷ 16`, [`        = ${fmt(Math.round(ET * 16 * 100) / 100)} ÷ 16 = ${fmt(Math.round(ET * 1000) / 1000)}`, C.violet],
      [`short way: E[X] + E[Y] = ${fmt(EX)} + ${fmt(EY)} = ${fmt(EX + EY)}`, C.amber], `round two payouts: ${P2.join(', ')}`]);
    note.textContent = 'The total pile is the two stacks put together: no token is added or lost, so the averages simply add, whatever links the rounds.';
    lBtns.forEach((b, i) => { b.className = 'sim-btn' + (['normal', 'repeat', 'mirror'][i] === link ? ' go' : ''); });
    lab.textContent = `round two ${NAMES[sel]} pays ${P2[sel]}`;
    chal.update({ link, games, std: P2.join() === '0,2,2,4', P2 });
  }
  draw();
}
