// 8.2.3 Try it: colliders.
// Eight commuter cards: a pass row and a no-pass row; a pink mark means repeated past delays (tap a card to change it).
// People sign up if they have a pass, past delays, or both. Filtering to volunteers makes pass and delays look linked.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 450;
  let delay = [[true, true, false, false], [true, true, false, false]], filter = false, newData = 0, acted = false;   // acted: challenge 1 must not complete by itself at start

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: filter on a shared result'),
    h('p', { class: 'sub' }, 'A pink “late” mark means repeated delays before the pass arrived. Tap a card to change it. Volunteers are people with a pass, past delays, or both.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Show everyone', () => { filter = false; acted = true; draw(); }), btn('Keep only volunteers', () => { filter = true; draw(); }, 'go'),
          btn('New data', () => {   // fresh cards, same share of delays in both rows (1, 2 or 3 of 4)
            const m = 1 + Math.floor(Math.random() * 3);
            delay = delay.map(() => { const r = [0, 1, 2, 3].map(i => i < m); for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; });
            filter = false; newData++; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const vol = (r, i) => r === 0 || delay[r][i];
  const share = r => { const idx = [0, 1, 2, 3].filter(i => !filter || vol(r, i)); return { n: idx.length, d: idx.filter(i => delay[r][i]).length }; };
  const pct = x => x.n ? Math.round(x.d / x.n * 100) : null;
  const chal = challenges(ch, [
    { text: 'Press “Show everyone” (or tap cards) so both rows have the same share of past delays.',
      check: x => x.acted && !x.filter && x.a.n && x.b.n && x.a.d * x.b.n === x.b.d * x.a.n, why: 'Among everyone, knowing who got a pass tells you nothing about past delays.' },
    { text: 'Now keep only volunteers. Find the row where everyone had delays.',
      check: x => x.filter && x.b.n > 0 && x.b.d === x.b.n && x.a.d < x.a.n, why: 'The no-pass row: those volunteers could only come in through the delays door.' },
    { text: 'Tap New data and keep only volunteers again. Is the no-pass row still 100% delays?',
      check: x => x.newData > 0 && x.filter && x.b.n > 0, why: 'Always: a volunteer without a pass could only come in through the delays door. Nothing about anyone’s delays changed; the filter made the link.' },
  ]);

  const CW = NARROW ? 78 : 104, CHh = 74, X0 = NARROW ? 92 : 150, GAP = NARROW ? 8 : 18;
  // with the filter on, the no-pass volunteers slide to the left so the Signed up box holds only volunteers
  const slot = (r, i) => filter && r === 1 ? [0, 1, 2, 3].sort((a, b) => Number(delay[1][b]) - Number(delay[1][a])).indexOf(i) : i;
  const cardPos = (r, i) => ({ x: X0 + slot(r, i) * (CW + GAP), y: 30 + r * 104 });
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('click', e => {
    const p = toSvg(e);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const c = cardPos(r, i); if (p.x >= c.x && p.x <= c.x + CW && p.y >= c.y && p.y <= c.y + CHh) { delay[r][i] = !delay[r][i]; acted = true; draw(); return; } }
  });

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' };
    if (filter) {   // the Signed up box around the volunteers
      const nv = delay[1].filter(Boolean).length, l = X0 - 10, rr = X0 + 4 * (CW + GAP) - GAP + 10;
      const bb = nv === 4 ? rr : X0 + nv * (CW + GAP) - GAP / 2;
      k.push(s('path', { d: `M${l} 22 H${rr} V${nv === 4 ? 214 : 119} H${bb} V${nv ? 214 : 119} H${l} Z`, fill: C.green, 'fill-opacity': .05, stroke: C.green, 'stroke-width': 2, 'stroke-dasharray': '8 6' }),
        s('text', { x: rr, y: 16, fill: C.green, 'font-size': 14 * F, 'font-weight': 700, 'text-anchor': 'end' }, `Signed up: ${4 + nv}`));
    }
    ['Pass', 'No pass'].forEach((nm, r) => {
      k.push(s('text', { x: 12, y: 30 + r * 104 + CHh / 2 + 6, fill: r ? C.cyan : C.amber, 'font-size': 15 * F, 'font-weight': 700 }, nm));
      for (let i = 0; i < 4; i++) {
        const c = cardPos(r, i), out = filter && !vol(r, i);
        const g = s('g', { opacity: out ? 0.22 : 1 });
        g.append(s('rect', { x: c.x, y: c.y, width: CW, height: CHh, rx: 8, fill: C.bg, stroke: r ? C.cyan : C.amber, 'stroke-width': 2 }),
          s('circle', { cx: c.x + CW / 2, cy: c.y + 24, r: 11, fill: r ? C.cyan : C.amber }));
        if (delay[r][i]) g.append(s('text', { x: c.x + CW / 2, y: c.y + 62, fill: C.pink, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle' }, 'late'));
        k.push(g);
      }
    });
    // share bars
    const a = share(0), b = share(1), X = NARROW ? 160 : 210, W = VW - X - 80;
    k.push(s('text', { x: 12, y: 262, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700 }, filter ? 'Share with delays, volunteers only' : 'Share with delays, everyone'));
    [['Pass row', a, C.amber], ['No-pass row', b, C.cyan]].forEach(([lab, x, col], r) => {
      const y = 296 + r * 44, pc = pct(x);
      k.push(s('text', { x: 12, y: y + 6, fill: col, 'font-size': 14 * F }, lab),
        s('rect', { x: X, y: y - 13, width: W, height: 26, rx: 4, fill: 'none', stroke: C.line }),
        s('rect', { x: X, y: y - 13, width: (pc || 0) / 100 * W, height: 26, rx: 4, fill: col, 'fill-opacity': .8 }),
        s('text', { x: X + W + 8, y: y + 6, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700, ...mono }, pc === null ? '–' : pc + '%'));
    });
    // collider diagram
    const dy = 410, mid = VW / 2;
    const items = [[NARROW ? 50 : 120, 'Pass', C.amber], [mid, 'Sign up', C.green], [VW - (NARROW ? 50 : 120), 'Delays', C.pink]];
    items.forEach(([x, t, col]) => k.push(s('text', { x, y: dy + 6, fill: col, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle' }, t)));
    const ax = (x1, x2) => { const dir = Math.sign(x2 - x1);
      k.push(s('line', { x1, x2: x2 - dir * 10, y1: dy, y2: dy, stroke: C.ink, 'stroke-width': 2.5 }), s('path', { d: `M${x2} ${dy} l${-dir * 12} -6 v12 z`, fill: C.ink })); };
    ax(items[0][0] + 30 * F, mid - 42 * F); ax(items[2][0] - 34 * F, mid + 42 * F);
    svg.replaceChildren(...k);
    const f = x => x.n ? `${x.d} ÷ ${x.n} = ${pct(x)}%` : 'nobody';
    fbox(box, [filter ? 'Volunteers only (conditioning on sign-up)' : 'Everyone', `pass row:    ${f(a)}`, `no-pass row: ${f(b)}`,
      ['share = count with delays ÷ count in the group', C.muted]]);
    note.textContent = filter ? 'Faded cards stayed outside: no pass and no delays. Both arrows point into sign-up, so it is a collider; filtering on it can make pass and past delays look linked.'
      : a.d * b.n === b.d * a.n ? 'Both rows have the same share of past delays. Left alone, the collider blocks the path.'
      : 'The rows already differ before any filter. Tap cards to make their shares equal.';
    chal.update({ filter, a, b, newData, acted });
  }
  draw();
}
