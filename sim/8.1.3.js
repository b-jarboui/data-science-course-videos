// 8.1.3 Try it: blocking.
// Two boxes (pairs with the same earlier score). One coin per box sends one student to cards and one to the sheet.
// Compare the score gap with blocking against shuffling without boxes, over many draws.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 460;
  let a = 4, b = 8, eff = 2;
  let cards = [true, false, true, false];   // students 0,1 = pair A (score a), 2,3 = pair B (score b)
  let mode = 'blocked', drawn = false, tallyB = {}, tallyN = {}, nB = 0, nN = 0, sawOff = false;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: flip inside each box'),
    h('p', { class: 'sub' }, 'Each box holds two students with the same earlier score. Under the dots is the later quiz score: the sheet score, plus the points cards add if the student gets cards. C = cards, S = review sheet.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Flip a coin in each box', blocked, 'go'), btn('Shuffle with no boxes', nobox), btn('Whole box to one side', whole)),
        h('div', { class: 'sim-row' },
          btn('Run 200 of each', () => many(200)), btn('Cards add 1 less', () => setEff(-1)), btn('Cards add 1 more', () => setEff(1)), btn('New scores', newScores))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const prior = i => i < 2 ? a : b;
  const later = i => prior(i) + (cards[i] ? eff : 0);
  const gapOf = c => { const cs = [], ss = []; for (let i = 0; i < 4; i++) (c[i] ? cs : ss).push(prior(i) + (c[i] ? eff : 0));
    return cs.reduce((x, y) => x + y, 0) / cs.length - ss.reduce((x, y) => x + y, 0) / ss.length; };

  const chal = challenges(ch, [
    { text: 'Flip a coin in each box. What is the score gap?',
      check: st => st.mode === 'blocked' && st.drawn, why: 'Each activity gets one student from each box, so the gap is exactly the points cards add.' },
    { text: 'Press “Shuffle with no boxes” until the gap is not the points cards add.',
      check: st => st.sawOff, why: 'Without boxes, both higher scorers can land on cards, and their head start gets mixed into the gap.' },
    { text: 'Run 200 of each. Which way always gives the same gap?',
      check: st => st.nB >= 200 && st.nN >= 200, why: 'Blocking: every draw gives the same gap. Without boxes the gap jumps around from draw to draw.' },
    { text: 'Press “Whole box to one side”. Why is that a trap?',
      check: st => st.mode === 'whole', why: 'Both students with the same start land on the same side, so one group starts higher and the gap is no longer just the points cards add.' },
  ]);

  const key = g => String(Math.round(g * 100) / 100);
  function blockDraw() { const c = Math.random() < 0.5, d = Math.random() < 0.5; return [c, !c, d, !d]; }
  function noboxDraw() { const o = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } const c = [false, false, false, false]; c[o[0]] = c[o[1]] = true; return c; }
  function blocked() { cards = blockDraw(); mode = 'blocked'; drawn = true; tallyB[key(gapOf(cards))] = (tallyB[key(gapOf(cards))] || 0) + 1; nB++; draw(); }
  function nobox() { cards = noboxDraw(); mode = 'nobox'; drawn = true; const g = gapOf(cards); tallyN[key(g)] = (tallyN[key(g)] || 0) + 1; nN++; if (g !== eff) sawOff = true; draw(); }
  function whole() { const c = Math.random() < 0.5; cards = [c, c, !c, !c]; mode = 'whole'; drawn = true; draw(); }
  function many(n) {
    for (let t = 0; t < n; t++) { const x = blockDraw(), y = noboxDraw(); tallyB[key(gapOf(x))] = (tallyB[key(gapOf(x))] || 0) + 1; const g = gapOf(y); tallyN[key(g)] = (tallyN[key(g)] || 0) + 1; }
    nB += n; nN += n; draw();
  }
  function clearT() { tallyB = {}; tallyN = {}; nB = 0; nN = 0; }
  function setEff(d) { eff = Math.max(0, Math.min(4, eff + d)); clearT(); draw(); }
  function newScores() { a = rnd(2, 5); b = rnd(a + 2, 8); clearT(); drawn = false; mode = 'blocked'; cards = [true, false, true, false]; draw(); }

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' }, bw = (VW - 60) / 2;
    [[0, 'BOX 1', a], [1, 'BOX 2', b]].forEach(([p, lab, sc]) => {
      const bx = 20 + p * (bw + 20);
      k.push(s('rect', { x: bx, y: 14, width: bw, height: 150, rx: 12, fill: 'none', stroke: mode === 'nobox' && drawn ? 'none' : C.line, 'stroke-width': 2 }),
        s('text', { x: bx + 12, y: 38, fill: C.muted, 'font-size': 14 * F }, mode === 'nobox' && drawn ? `earlier ${sc}` : `${lab} · earlier ${sc}`));
      [0, 1].forEach(j => {
        const i = p * 2 + j, cx = bx + bw * (j === 0 ? 0.28 : 0.72), on = cards[i];
        k.push(s('circle', { cx, cy: 86, r: 22, fill: drawn ? (on ? C.amber : C.cyan) : C.muted, 'fill-opacity': drawn ? .9 : .35 }),
          s('text', { x: cx, y: 92, fill: C.bg, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle' }, drawn ? (on ? 'C' : 'S') : '?'),
          s('text', { x: cx, y: 140, fill: drawn ? (on ? C.amber : C.cyan) : C.muted, 'font-size': 17 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, drawn ? later(i) : '–'));
      });
    });
    // tallies of the gap
    const ty = 210, vals = [...new Set([eff - (b - a), eff, eff + (b - a)].map(key))];
    k.push(s('text', { x: 20, y: ty, fill: C.ink, 'font-size': 15 * F }, 'How often each gap came up'));
    const colX = j => 150 * F + (VW - 170 * F) * (j + 0.5) / vals.length;
    [['Boxes', tallyB, nB, C.amber, ty + 60], ['No boxes', tallyN, nN, C.cyan, ty + 160]].forEach(([lab, t, n, col, y]) => {
      k.push(s('text', { x: 20, y: y + 5, fill: col, 'font-size': 15 * F, 'font-weight': 700 }, lab),
        s('line', { x1: 140 * F, x2: VW - 20, y1: y + 24, y2: y + 24, stroke: C.line }));
      vals.forEach((v, j) => {
        const c = t[v] || 0, hh = n ? c / n * 60 : 0;
        k.push(s('rect', { x: colX(j) - 22, y: y + 24 - hh, width: 44, height: hh, fill: col, 'fill-opacity': .8 }),
          s('text', { x: colX(j), y: y + 44 * F, fill: C.muted, 'font-size': 14 * F, 'text-anchor': 'middle', ...mono }, n ? `${Math.round(c / n * 100)}%` : ''));
      });
    });
    vals.forEach((v, j) => k.push(s('text', { x: colX(j), y: ty + 26 * F, fill: C.ink, 'font-size': 14 * F, 'text-anchor': 'middle', ...mono }, `gap ${v}`)));
    svg.replaceChildren(...k);

    if (drawn) {
      const cs = [0, 1, 2, 3].filter(i => cards[i]).map(later), ss = [0, 1, 2, 3].filter(i => !cards[i]).map(later);
      const ca = (cs[0] + cs[1]) / 2, sa = (ss[0] + ss[1]) / 2;
      fbox(box, [`cards average = (${cs.join(' + ')}) ÷ 2 = ${key(ca)}`, `sheet average = (${ss.join(' + ')}) ÷ 2 = ${key(sa)}`,
        [`gap = ${key(ca)} − ${key(sa)} = ${key(ca - sa)}`, ca - sa === eff ? C.green : C.pink], [`points cards add for anyone = ${eff}`, C.muted]]);
    } else fbox(box, ['Flip a coin in each box to assign the four students.', [`points cards add for anyone = ${eff}`, C.muted]]);
    note.textContent = mode === 'whole' && drawn ? 'Trap: a whole box went to one activity, so the groups start from different scores.'
      : mode === 'nobox' && drawn ? 'No boxes: any two students can get cards, so the starting mix can differ.'
      : 'Blocking: one coin per box, so each activity always gets one student from each box.';
    chal.update({ mode, drawn, sawOff, nB, nN });
  }
  draw();
}
