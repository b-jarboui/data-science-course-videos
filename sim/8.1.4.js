// 8.1.4 Try it: factorial designs.
// A 2 × 2 grid: activity (sheet / cards) across, alone / with a partner down. Each box holds its average score.
// The learner changes the averages and reads both effects: average of the row differences and of the column differences.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 360;
  const X0 = NARROW ? 96 : 150, CW = NARROW ? 112 : 170, GX = NARROW ? 76 : 110;
  const Y0 = 52, CH = 100, GY = 70;
  const START = [4, 6, 5, 7];   // sheet alone, cards alone, sheet partner, cards partner
  let v = START.slice(), sel = 1;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: every combination of choices'),
    h('p', { class: 'sub' }, 'Each box shows the average quiz score for one combination. Tap a box, then use −1 / +1. The arrows show what changes when you move one choice at a time.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('−1', () => bump(-1)), btn('+1', () => bump(1)), selLabel),
        h('div', { class: 'sim-row' },
          btn('New results', () => { const sa = rnd(2, 6), cb = rnd(0, 3), pb = rnd(0, 2); v = [sa, sa + cb + rnd(0, 1), sa + pb, sa + cb + pb + rnd(0, 1)].map(x => Math.min(10, x)); draw(); }),
          btn('Back to the lesson', () => { v = START.slice(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const NAMES = ['sheet, alone', 'cards, alone', 'sheet, partner', 'cards, partner'];
  const effects = () => {
    const rA = v[1] - v[0], rP = v[3] - v[2], cS = v[2] - v[0], cC = v[3] - v[1];
    return { rA, rP, cS, cC, cards: (rA + rP) / 2, partner: (cS + cC) / 2, shortcut: v[3] - v[0] };
  };
  const chal = challenges(ch, [
    { text: 'Make the cards effect exactly 3 points.',
      check: e => e.cards === 3, why: 'Yes: the two row differences add up to 6, and 6 shared across 2 rows is 3.' },
    { text: 'Make the partner effect exactly 0 points, while the cards effect stays above 0.',
      check: e => e.partner === 0 && e.cards > 0, why: 'Right: the column differences add up to 0, so the partner effect is 0.' },
    { text: 'Make cards add 4 points when alone, and 0 points with a partner. Then read the cards effect.',
      check: e => e.rA === 4 && e.rP === 0, why: 'It is 2: each row counts equally, so (4 + 0) ÷ 2 = 2.' },
    { text: 'Make the tempting shortcut (cards with partner − sheet alone) equal the cards effect.',
      check: e => e.shortcut === e.cards, why: 'That needs a partner effect of 0: the shortcut changes both choices at once, so it adds the two effects together.' },
  ]);

  const cell = i => ({ x: X0 + (i % 2) * (CW + GX), y: Y0 + Math.floor(i / 2) * (CH + GY) });
  function bump(d) { v[sel] = Math.max(0, Math.min(10, v[sel] + d)); draw(); }
  const toSvg = e => { const m = svg.getScreenCTM(); if (!m) return null; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(m.inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (!p) return;
    for (let i = 0; i < 4; i++) { const c = cell(i); if (p.x >= c.x && p.x <= c.x + CW && p.y >= c.y && p.y <= c.y + CH) { sel = i; draw(); } }
  });
  const sg = d => (d > 0 ? '+' : d < 0 ? '−' : '') + fmt(Math.abs(d));

  function draw() {
    const k = [], e = effects(), mono = { 'font-family': 'Consolas' };
    k.push(s('text', { x: X0 + CW / 2, y: 32, fill: C.cyan, 'font-size': 16 * F, 'font-weight': 700, 'text-anchor': 'middle' }, 'SHEET'),
      s('text', { x: X0 + CW * 1.5 + GX, y: 32, fill: C.amber, 'font-size': 16 * F, 'font-weight': 700, 'text-anchor': 'middle' }, 'CARDS'),
      s('text', { x: X0 - 12, y: Y0 + CH / 2 + 6, fill: C.ink, 'font-size': 15 * F, 'text-anchor': 'end' }, 'Alone'),
      s('text', { x: X0 - 12, y: Y0 + CH * 1.5 + GY + 6, fill: C.ink, 'font-size': 15 * F, 'text-anchor': 'end' }, 'Partner'));
    for (let i = 0; i < 4; i++) {
      const c = cell(i);
      if (i === sel) k.push(s('rect', { x: c.x - 5, y: c.y - 5, width: CW + 10, height: CH + 10, rx: 14, fill: '#ffffff', 'fill-opacity': .06 }));
      k.push(s('rect', { x: c.x, y: c.y, width: CW, height: CH, rx: 10, fill: C.bg, stroke: i % 2 ? C.amber : C.cyan, 'stroke-width': i === sel ? 3 : 1.5 }),
        s('text', { x: c.x + CW / 2, y: c.y + 58, fill: C.ink, 'font-size': 36 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, v[i]),
        s('text', { x: c.x + CW / 2, y: c.y + CH - 12, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle' }, 'average'));
    }
    // row arrows (cards effect) and column arrows (partner effect)
    [[0, 1, e.rA], [2, 3, e.rP]].forEach(([p, q, d]) => {
      const A = cell(p), y = A.y + CH / 2, x1 = A.x + CW + 8, x2 = A.x + CW + GX - 8;
      k.push(s('line', { x1, x2: x2 - 6, y1: y + 12, y2: y + 12, stroke: C.amber, 'stroke-width': 2.5 }),
        s('path', { d: `M${x2} ${y + 12} l-10 -6 v12 z`, fill: C.amber }),
        s('text', { x: (x1 + x2) / 2, y: y - 2, fill: C.amber, 'font-size': 17 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, sg(d)));
    });
    [[0, 2, e.cS], [1, 3, e.cC]].forEach(([p, q, d]) => {
      const A = cell(p), x = A.x + CW / 2, y1 = A.y + CH + 8, y2 = A.y + CH + GY - 8;
      k.push(s('line', { x1: x - 14, x2: x - 14, y1, y2: y2 - 6, stroke: C.violet, 'stroke-width': 2.5 }),
        s('path', { d: `M${x - 14} ${y2} l-6 -10 h12 z`, fill: C.violet }),
        s('text', { x: x + 4, y: (y1 + y2) / 2 + 6, fill: C.violet, 'font-size': 17 * F, 'font-weight': 700, ...mono }, sg(d)));
    });
    svg.replaceChildren(...k);
    fbox(box, [[`cards effect   = (${fmt(e.rA)} + ${fmt(e.rP)}) ÷ 2 = ${fmt(e.cards)}`, C.amber],
      [`partner effect = (${fmt(e.cS)} + ${fmt(e.cC)}) ÷ 2 = ${fmt(e.partner)}`, C.violet],
      [`shortcut ${v[3]} − ${v[0]} = ${fmt(e.shortcut)}  (changes both)`, C.muted]]);
    note.textContent = e.rA === e.rP ? 'Both rows show the same cards difference, so the effect is easy to read.'
      : 'The two rows show different cards differences. The effect gives each row equal weight: add them and divide by 2.';
    selLabel.textContent = `Selected: ${NAMES[sel]} (${v[sel]})`;
    chal.update(e);
  }
  draw();
}
