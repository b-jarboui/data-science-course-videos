// 8.1.8 Try it: A/B test design.
// Four tutorial sections of two students who share materials. Shuffle the section slips: the first two get cards (A),
// the other two the sheet (B). Compare section averages. A coin per student mixes sections and lets cards leak.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 430;
  const EFF = 2, SPILL = 2;
  const START = [[5, 7], [3, 5], [5, 7], [3, 5]];   // sheet scores of the two students in each section
  let base = START.map(x => x.slice()), act = [[true, true], [true, true], [false, false], [false, false]], method = 'slips';
  let nS = 0, sumS = 0, nC = 0, sumC = 0, sawBig = false, shuffled = 0;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: shuffle whole sections'),
    h('p', { class: 'sub' }, 'Each box is a tutorial section; the line shows who shares. Amber = cards (A), cyan = sheet (B). In this pretend class, cards add 2 quiz points, and a sheet student who gets a partner’s shared cards also gains 2.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Shuffle the slips', shuffle, 'go'), btn('Coin per student (mistake)', coins)),
        h('div', { class: 'sim-row' }, btn('Run 500 shuffles', () => many('slips', 500)), btn('Run 500 student coins', () => many('coins', 500)),
          btn('New sections', () => { do { base = base.map(() => { const m = rnd(3, 7); return [m - 1, m + 1]; }); } while (base.every(b => b[0] === base[0][0])); nS = nC = sumS = sumC = 0; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const score = (a, i, j) => base[i][j] + (a[i][j] ? EFF : 0) + (!a[i][j] && a[i][1 - j] ? SPILL : 0);
  function gapOf(a) {   // average of section averages, cards minus sheet (students are averaged inside each section first for slips)
    const cs = [], ss = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) (a[i][j] ? cs : ss).push(score(a, i, j));
    if (!cs.length || !ss.length) return null;
    return cs.reduce((x, y) => x + y, 0) / cs.length - ss.reduce((x, y) => x + y, 0) / ss.length;
  }
  function slipDraw() { const o = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } const a = [0, 1, 2, 3].map(() => [false, false]); a[o[0]] = [true, true]; a[o[1]] = [true, true]; return a; }
  function coinDraw() { for (;;) { const a = [0, 1, 2, 3].map(() => [Math.random() < .5, Math.random() < .5]); if (gapOf(a) !== null) return a; } }
  function shuffle() { act = slipDraw(); method = 'slips'; shuffled++; const g = gapOf(act); nS++; sumS += g; if (g > EFF) sawBig = true; draw(); }
  function coins() { act = coinDraw(); method = 'coins'; nC++; sumC += gapOf(act); draw(); }
  function many(m, n) {
    for (let t = 0; t < n; t++) { const a = m === 'slips' ? slipDraw() : coinDraw(), g = gapOf(a); if (m === 'slips') { nS++; sumS += g; } else { nC++; sumC += g; } act = a; }
    method = m; draw();
  }

  const chal = challenges(ch, [
    { text: 'Shuffle the slips. Do both students in a section get the same activity?',
      check: x => x.shuffled > 0, why: 'Always: the section is the unit of assignment, so its two students share one slip.' },
    { text: 'Shuffle until the gap is bigger than 2.',
      check: x => x.sawBig, why: 'Chance picked which sections got cards; one shuffle can hand the cards to the stronger sections.' },
    { text: 'Run 500 shuffles. Is the average gap close to the 2 points cards add?',
      check: x => x.nS >= 500, why: 'Yes: over many shuffles the luck evens out, and the average gap sits near 2.' },
    { text: 'Run 500 student coins. What happens to the average gap?',
      check: x => x.nC >= 500, why: 'It shrinks: in mixed sections the cards reach the sheet student, so the sheet group looks better than it is.' },
  ]);

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' }, bw = (VW - 40) / 4;
    for (let i = 0; i < 4; i++) {
      const x = 20 + i * bw, mixed = act[i][0] !== act[i][1];
      const sc = [0, 1].map(j => score(act, i, j)), avg = (sc[0] + sc[1]) / 2;
      const col = mixed ? C.pink : act[i][0] ? C.amber : C.cyan;
      k.push(s('rect', { x: x + 4, y: 14, width: bw - 8, height: 170, rx: 10, fill: 'none', stroke: col, 'stroke-width': 2 }),
        s('text', { x: x + bw / 2, y: 38, fill: C.ink, 'font-size': 14 * F, 'text-anchor': 'middle' }, `Section ${i + 1}`));
      const p = [x + bw * 0.3, x + bw * 0.7];
      k.push(s('line', { x1: p[0], x2: p[1], y1: 90, y2: 90, stroke: C.muted, 'stroke-width': 2, 'stroke-dasharray': '4 4' }));
      [0, 1].forEach(j => k.push(s('circle', { cx: p[j], cy: 90, r: 17, fill: act[i][j] ? C.amber : C.cyan }),
        s('text', { x: p[j], y: 96, fill: C.bg, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, sc[j])));
      k.push(s('text', { x: x + bw / 2, y: 140, fill: col, 'font-size': 14 * F, 'text-anchor': 'middle' }, mixed ? 'mixed' : act[i][0] ? 'A cards' : 'B sheet'),
        s('text', { x: x + bw / 2, y: 166, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, `avg ${fmt(avg)}`));
    }
    const sc = (VW - 215 * F) / 7, X = 165 * F + 2 * sc;   // bar origin leaves room for gaps down to −2
    k.push(s('line', { x1: X, x2: X, y1: 244, y2: 380, stroke: C.muted }));
    const rows = [['points cards add', EFF, C.green, true], [nS ? `slips (${nS})` : 'slips: none yet', nS ? sumS / nS : 0, C.amber, nS > 0],
      [nC ? `coins (${nC})` : 'coins: none yet', nC ? sumC / nC : 0, C.pink, nC > 0]];
    k.push(s('text', { x: 14, y: 226, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700 }, 'Average gap'));
    rows.forEach(([lab, val, col, on], r) => {
      const y = 266 + r * 50;
      k.push(s('text', { x: 14, y: y + 6, fill: col, 'font-size': 14 * F }, lab),
        s('rect', { x: X + Math.max(-2, Math.min(0, val)) * sc, y: y - 14, width: Math.min(Math.abs(val), val < 0 ? 2 : 5) * sc, height: 28, rx: 4, fill: col, 'fill-opacity': .8 }),
        s('text', { x: X + Math.max(0, val) * sc + 8, y: y + 6, fill: col, 'font-size': 15 * F, 'font-weight': 700, ...mono }, on ? fmt(Math.round(val * 100) / 100) : ''));
    });
    svg.replaceChildren(...k);
    const g = gapOf(act);
    if (method === 'slips') {
      const ca = [], sa = [];
      for (let i = 0; i < 4; i++) (act[i][0] ? ca : sa).push((score(act, i, 0) + score(act, i, 1)) / 2);
      fbox(box, [`cards sections: (${ca.map(fmt).join(' + ')}) ÷ 2 = ${fmt((ca[0] + ca[1]) / 2)}`, `sheet sections: (${sa.map(fmt).join(' + ')}) ÷ 2 = ${fmt((sa[0] + sa[1]) / 2)}`,
        [`gap = ${fmt((ca[0] + ca[1]) / 2)} − ${fmt((sa[0] + sa[1]) / 2)} = ${fmt(Math.round(g * 100) / 100)}`, C.amber]]);
    } else fbox(box, ['coin per student: sections can get mixed (a draw where everyone gets the same activity is skipped)', [`gap (cards students − sheet students) = ${fmt(Math.round(g * 100) / 100)}`, C.pink]]);
    note.textContent = method === 'coins' ? 'Mistake: a pink section is mixed, and the sheet student there gets 2 extra points from shared cards.'
      : 'One slip per section: four choices by chance, not eight. Every section has the same number of students.';
    chal.update({ shuffled, sawBig, nS, nC });
  }
  draw();
}
