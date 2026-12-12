// 8.2.7 Try it: overlap.
// Three workplaces, each split into a pass side and a no-pass side. A comparison inside a workplace needs people on both sides.
// Move dots across with the buttons, tap a workplace name to say which row has no overlap, and try fresh records.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 380;
  const NAMES = ['Central', 'Hill', 'Depot'], T = [[25, 30], [45, 50], [55, 60]];
  let n = [[6, 2], [2, 6], [2, 0]], sel = 2, guess = null, newData = 0, hillLost = false;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: who has a match on the other side?'),
    h('p', { class: 'sub' }, 'Each row is a workplace: pass holders on the left, people without a pass on the right. Tap a row to select it.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Move one to no pass →', () => move(0, 1), 'go'), btn('← Move one to pass', () => move(1, 0)), selLabel),
        h('div', { class: 'sim-row' }, btn('New data', () => { n = n.map(() => { const a = rnd(0, 6), b = rnd(0, 6); return a + b === 0 ? [1, 0] : [a, b]; }); guess = null; newData++; draw(); }),
          btn('Back to the lesson', () => { n = [[6, 2], [2, 6], [2, 0]]; guess = null; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const overlap = r => n[r][0] > 0 && n[r][1] > 0;
  const chal = challenges(ch, [
    { text: 'Find the workplace with an empty side: tap its name.',
      check: x => x.guess !== null && !overlap(x.guess), why: 'Right: with nobody on one side, there is no average to compare with in these records.' },
    { text: 'Move one Depot dot across. Which comparison becomes possible?',
      check: x => overlap(2), why: 'Now Depot has people on both sides, so a Depot comparison exists, though one person is a very small group.' },
    { text: 'Make Hill lose its overlap too, while both groups still exist across the city.',
      check: x => !overlap(1) && x.tp > 0 && x.tn > 0, why: 'Both groups exist city-wide, yet a row can still be empty: always check each row.' },
    { text: 'Tap New data and look for freshly empty spaces.',
      check: x => x.newData > 0, why: 'Small sets of records can leave a space empty just by chance; then you need more records there.' },
  ]);

  function move(from, to) { if (n[sel][from] > 0) { n[sel][from]--; n[sel][to]++; } draw(); }
  const RH = 92, Y0 = 46, LX = NARROW ? 90 : 120, MID = LX + (VW - LX) / 2;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('click', e => {
    const p = toSvg(e), r = Math.floor((p.y - Y0 + 10) / RH);
    if (r >= 0 && r < 3) { sel = r; if (p.x < LX) guess = r; draw(); }
  });

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' };
    k.push(s('text', { x: (LX + MID) / 2, y: 26, fill: C.amber, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle' }, 'PASS'),
      s('text', { x: (MID + VW) / 2, y: 26, fill: C.cyan, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle' }, 'NO PASS'));
    for (let r = 0; r < 3; r++) {
      const y = Y0 + r * RH, ok = overlap(r);
      if (r === sel) k.push(s('rect', { x: 4, y: y - 6, width: VW - 8, height: RH - 6, rx: 10, fill: '#ffffff', 'fill-opacity': .05 }));
      k.push(s('text', { x: 10, y: y + 30, fill: guess === r ? C.amber : C.ink, 'font-size': 15 * F, 'font-weight': 700 }, NAMES[r]),
        s('text', { x: 10, y: y + 52 * F, fill: ok ? C.green : C.pink, 'font-size': 13 * F }, ok ? 'overlap' : 'no overlap'));
      [0, 1].forEach(side => {
        const x1 = side ? MID + 4 : LX, x2 = side ? VW - 6 : MID - 4;
        k.push(s('rect', { x: x1, y, width: x2 - x1, height: RH - 18, rx: 8, fill: 'none', stroke: n[r][side] ? C.line : C.pink, 'stroke-dasharray': n[r][side] ? null : '6 5' }));
        const cnt = n[r][side], per = Math.max(1, Math.floor((x2 - x1 - 10) / 26));
        for (let i = 0; i < cnt; i++) k.push(s('circle', { cx: x1 + 16 + (i % per) * 26, cy: y + 20 + Math.floor(i / per) * 26, r: 9, fill: side ? C.cyan : C.amber }));
        if (!cnt) k.push(s('text', { x: (x1 + x2) / 2, y: y + 42, fill: C.pink, 'font-size': 14 * F, 'text-anchor': 'middle' }, 'empty'));
      });
    }
    svg.replaceChildren(...k);
    const tp = n.reduce((a, r) => a + r[0], 0), tn = n.reduce((a, r) => a + r[1], 0);
    const lines = n.map((r, i) => `${NAMES[i].padEnd(7)} pass share ${r[0]}/${r[0] + r[1]} = ${Math.round(r[0] / (r[0] + r[1] || 1) * 100)}%`);
    fbox(box, [...lines, [`city: ${tp} with passes, ${tn} without`, C.cyan],
      [`can compare: ${n.map((r, i) => overlap(i) ? NAMES[i] : null).filter(Boolean).join(', ') || 'nowhere'}`, C.green],
      [`${NAMES[sel]} average minutes: pass ${n[sel][0] ? T[sel][0] : 'none'}, no pass ${n[sel][1] ? T[sel][1] : 'none'}`, C.amber]]);
    const empty = NAMES.filter((_, i) => !overlap(i));
    note.textContent = !empty.length ? 'Every row has dots on both sides, so each can give a comparison for people like them.'
      : `${empty.join(' and ')} ${empty.length > 1 ? 'have' : 'has'} an empty side: no comparison there in these records. Borrowing another workplace’s commuters would be a guess: their roads and jobs may differ.`;
    selLabel.textContent = `Selected: ${NAMES[sel]}`;
    chal.update({ guess, tp, tn, newData });
  }
  draw();
}
