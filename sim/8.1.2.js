// 8.1.2 Try it: random assignment.
// Four students with earlier quiz scores. Let them choose (head start), or flip a fair coin for each one.
// Run many rounds: every student gets cards about half the time, and the uneven split still shows up about 1 time in 16.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 470;
  let score = [4, 4, 8, 8], low = [true, true, false, false];
  let coin = [null, null, null, null], mode = 'none', next = 0;
  let trials = 0, cardsCount = [0, 0, 0, 0], uneven = 0, sawUneven = 0;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: let a coin choose'),
    h('p', { class: 'sub' }, 'The number on each desk is the student’s earlier quiz score. Heads sends the student to cards, tails to the review sheet.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Flip next coin', flipNext, 'go'), btn('Flip all four', flipAll),
          btn('Students choose', choose)),
        h('div', { class: 'sim-row' },
          btn('Run 100 rounds', () => many(100)), btn('Run 1000 rounds', () => many(1000)),
          btn('New scores', newScores), btn('Reset counts', () => { trials = 0; cardsCount = [0, 0, 0, 0]; uneven = 0; sawUneven = 0; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const isUneven = c => { const cardsI = [0, 1, 2, 3].filter(i => c[i] === 'H');
    return cardsI.length === 2 && cardsI.every(i => !low[i]); };
  const balanced = c => [0, 1, 2, 3].filter(i => c[i] === 'H' && low[i]).length === 1 && [0, 1, 2, 3].filter(i => c[i] === 'H' && !low[i]).length === 1;

  const chal = challenges(ch, [
    { text: 'Press “Students choose” and read the head start of the cards group.',
      check: st => st.mode === 'choose', why: 'With the lesson scores, 8 − 4 = 4 points. The cards group starts ahead before any practice, so a later gap could come partly from the head start.' },
    { text: 'Flip coins until each group gets one lower scorer and one higher scorer.',
      check: st => st.mode === 'coin' && st.done && st.balanced, why: 'Now both groups start from the same mix. Chance sometimes gives this equal mix (4 of the 16 ways), but not every time.' },
    { text: 'Run 1000 rounds. Does each student get cards about half the time?',
      check: st => st.trials >= 1000, why: 'Each student has a 50% chance of getting cards, whatever the earlier score, so over many rounds every bar usually sits near 50%.' },
    { text: 'Keep pressing “Flip all four” until both higher scorers get cards and both lower scorers get the sheet.',
      check: st => st.sawUneven > 0, why: 'This split has a 1 in 16 chance with a fair coin: small, but real.' },
  ]);

  function newScores() {
    const l = [rnd(2, 5), rnd(2, 5)], hi = [rnd(6, 10), rnd(6, 10)];
    const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    order.forEach((o, i) => { score[i] = o < 2 ? l[o] : hi[o - 2]; low[i] = o < 2; });
    coin = [null, null, null, null]; mode = 'none'; next = 0; trials = 0; cardsCount = [0, 0, 0, 0]; uneven = 0; sawUneven = 0; draw();
  }
  function choose() { coin = low.map(l => l ? 'T' : 'H'); mode = 'choose'; next = 4; draw(); }
  const flip = () => Math.random() < 0.5 ? 'H' : 'T';
  function record(c) { trials++; c.forEach((v, i) => { if (v === 'H') cardsCount[i]++; }); if (isUneven(c)) uneven++; }
  function flipNext() {
    if (mode !== 'coin' || next >= 4) { coin = [null, null, null, null]; next = 0; mode = 'coin'; }
    coin[next++] = flip();
    if (next === 4) { record(coin); if (isUneven(coin)) sawUneven++; }
    draw();
  }
  function flipAll() { coin = [flip(), flip(), flip(), flip()]; mode = 'coin'; next = 4; record(coin); if (isUneven(coin)) sawUneven++; draw(); }
  function many(n) { for (let t = 0; t < n; t++) { const c = [flip(), flip(), flip(), flip()]; record(c); coin = c; } mode = 'coin'; next = 4; draw(); }

  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const r2 = x => String(Math.round(x * 100) / 100), eq = x => (Number.isInteger(x) ? '= ' : '≈ ') + String(Math.round(x * 100) / 100);

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' }, slot = (VW - 40) / 4;
    const done = next >= 4 && mode !== 'none';
    // desks with coins
    for (let i = 0; i < 4; i++) {
      const cx = 20 + slot * (i + 0.5);
      k.push(s('rect', { x: cx - 40, y: 60, width: 80, height: 44, rx: 8, fill: C.bg, stroke: low[i] ? C.violet : C.cyan }),
        s('text', { x: cx, y: 90, fill: C.ink, 'font-size': 20 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, score[i]));
      const c = coin[i];
      k.push(s('circle', { cx, cy: 28, r: 18, fill: c ? (c === 'H' ? C.amber : '#8a96bb') : 'none', stroke: c ? 'none' : C.muted, 'stroke-dasharray': c ? null : '4 4' }),
        s('text', { x: cx, y: 34, fill: c ? C.bg : C.muted, 'font-size': 16 * F, 'font-weight': 700, 'text-anchor': 'middle' }, mode === 'choose' ? '–' : (c || '?')));
    }
    // groups
    const gy = 128, gh = 104, gw = (VW - 60) / 2;
    [['CARDS', 'H', 20], ['SHEET', 'T', 40 + gw]].forEach(([lab, side, gx]) => {
      k.push(s('rect', { x: gx, y: gy, width: gw, height: gh, rx: 10, fill: 'none', stroke: side === 'H' ? C.amber : C.muted }),
        s('text', { x: gx + 12, y: gy + 22 * F, fill: side === 'H' ? C.amber : C.ink, 'font-size': 15 * F, 'font-weight': 700 }, lab));
      const mem = [0, 1, 2, 3].filter(i => coin[i] === side);
      mem.forEach((i, j) => {
        const x = gx + gw * (j + 1) / (mem.length + 1), y = gy + gh * 0.66;
        k.push(s('circle', { cx: x, cy: y, r: 17, fill: low[i] ? C.violet : C.cyan, 'fill-opacity': .85 }),
          s('text', { x, y: y + 6, fill: C.bg, 'font-size': 16 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, score[i]));
      });
    });
    // bars: share of rounds with cards per student
    const by = 290, bh = 130;
    k.push(s('text', { x: 20, y: by - 12, fill: C.ink, 'font-size': 15 * F }, trials ? `How often each student gets cards (${trials} rounds)` : 'Run many rounds to fill these bars'));
    k.push(s('line', { x1: 20, x2: VW - 20, y1: by + bh, y2: by + bh, stroke: C.line }),
      s('line', { x1: 20, x2: VW - 20, y1: by + bh / 2, y2: by + bh / 2, stroke: C.amber, 'stroke-dasharray': '6 6' }),
      s('text', { x: VW - 4, y: by + bh / 2 - 6, fill: C.amber, 'font-size': 14 * F, 'text-anchor': 'end', ...mono }, '50%'));
    for (let i = 0; i < 4; i++) {
      const cx = 20 + slot * (i + 0.5), p = trials ? cardsCount[i] / trials : 0, hh = p * bh;
      k.push(s('rect', { x: cx - 26, y: by + bh - hh, width: 52, height: hh, fill: low[i] ? C.violet : C.cyan, 'fill-opacity': .8 }),
        s('text', { x: cx, y: by + bh + 22 * F, fill: C.muted, 'font-size': 14 * F, 'text-anchor': 'middle', ...mono }, trials ? Math.round(p * 100) + '%' : '–'));
    }
    svg.replaceChildren(...k);

    const cs = [0, 1, 2, 3].filter(i => coin[i] === 'H').map(i => score[i]);
    const ss = [0, 1, 2, 3].filter(i => coin[i] === 'T').map(i => score[i]);
    const lines = [];
    if (done) {
      const a = avg(cs), b = avg(ss);
      lines.push(`cards start = ${cs.length ? `(${cs.join(' + ')}) ÷ ${cs.length} ${eq(a)}` : 'nobody'}`,
        `sheet start = ${ss.length ? `(${ss.join(' + ')}) ÷ ${ss.length} ${eq(b)}` : 'nobody'}`,
        a !== null && b !== null ? [`head start  = ${r2(a)} − ${r2(b)} ${eq(a - b)}`, a - b === 0 ? C.green : C.amber] : ['one group is empty this time', C.pink]);
    } else lines.push(mode === 'coin' ? `coins flipped: ${next} of 4` : 'Flip the coins or let students choose.');
    if (trials) lines.push(`both higher scorers get cards: ${uneven} of ${trials} = ${(uneven / trials * 100).toFixed(1)}%`, ['1 in 16 = 6.25%', C.muted]);
    fbox(box, lines);
    note.textContent = mode === 'choose' ? 'Students chose: the higher scorers took the cards, so the groups start unequal.'
      : done && isUneven(coin) ? 'The fair coin gave both higher scorers the cards. Rare, but it happens.'
      : 'With 4 coins there are 2 × 2 × 2 × 2 = 16 equally likely ways to land. Each student gets cards in 8 of them.';
    chal.update({ mode, done, balanced: balanced(coin), trials, sawUneven });
  }
  draw();
}
