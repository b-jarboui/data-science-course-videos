// 8.1.6 Try it: intention to treat.
// Four students, two assigned cards and two assigned the sheet. One assigned cards switches to the sheet.
// Compare the gap when everyone stays under their assignment (intention to treat) with the gap by actual use.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 390, BASE = 300, U = 22;
  const START = () => [{ a: 'C', sw: false, sc: 8 }, { a: 'C', sw: true, sc: 6 }, { a: 'S', sw: false, sc: 8 }, { a: 'S', sw: false, sc: 4 }];
  let st = START(), sel = 1, mode = 'itt', usedSeen = false;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: keep each first assignment'),
    h('p', { class: 'sub' }, 'Dot colour = what the teacher assigned (amber cards, cyan sheet). Letter in the dot = what the student really used (C cards, S sheet). A pink ring means the student switched. Tap a student to select.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Group by assignment', () => { mode = 'itt'; draw(); }, 'go'), btn('Group by actual use', () => { mode = 'used'; usedSeen = true; draw(); })),
        h('div', { class: 'sim-row' },
          btn('Switch / stay', () => { st[sel].sw = !st[sel].sw; draw(); }), btn('Score −1', () => bump(-1)), btn('Score +1', () => bump(1)), selLabel),
        h('div', { class: 'sim-row' },
          btn('New class', () => { st = st.map(p => ({ a: p.a, sw: Math.random() < 0.3, sc: rnd(2, 10) })); draw(); }),
          btn('Back to the lesson', () => { st = START(); sel = 1; mode = 'itt'; usedSeen = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const used = p => p.sw ? (p.a === 'C' ? 'S' : 'C') : p.a;
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const groups = by => ({ C: st.filter(p => by(p) === 'C').map(p => p.sc), S: st.filter(p => by(p) === 'S').map(p => p.sc) });
  const gap = g => (g.C.length && g.S.length) ? avg(g.C) - avg(g.S) : null;

  const same = (a, b) => a !== null && b !== null && Math.abs(a - b) < 1e-9;
  const chal = challenges(ch, [
    { text: 'Group by actual use. What gap do you get now?',
      check: x => x.usedSeen, why: 'In the lesson the gap goes from 1 to 2 points: moving the switcher changes the groups, so the gap now depends on what students chose.' },
    { text: 'Make one student assigned the sheet switch to cards.',
      check: x => x.st.some(p => p.a === 'S' && p.sw), why: 'Intention to treat still counts that student under the sheet, the activity the teacher gave them.' },
    { text: 'Make every student use what they were given. Do the two gaps agree now?',
      check: x => x.st.every(p => !p.sw) && same(x.g1, x.g2), why: 'Yes: with no switching, assignment and use are the same groups, so both gaps match.' },
    { text: 'With at least one switcher, change scores so both ways give the same gap.',
      check: x => x.st.some(p => p.sw) && same(x.g1, x.g2), why: 'Both gaps can match even with switchers. But in general, grouping by actual use can mix in who chose each activity.' },
  ]);

  function bump(d) { st[sel].sc = Math.max(0, Math.min(10, st[sel].sc + d)); draw(); }
  let pos = [];
  const toSvg = e => { const m = svg.getScreenCTM(); if (!m) return null; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(m.inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (!p) return; let best = -1, bd = 1e9;
    pos.forEach((x, i) => { const d = Math.abs(p.x - x); if (d < bd) { bd = d; best = i; } });
    if (best >= 0 && bd < 60) { sel = best; draw(); }
  });

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' }, by = mode === 'itt' ? (p => p.a) : used;
    const half = (VW - 40) / 2, bw0 = NARROW ? 40 : 54;
    pos = [];
    [['C', 20], ['S', 20 + half]].forEach(([g, gx]) => {
      const col = g === 'C' ? C.amber : C.cyan;
      k.push(s('rect', { x: gx + 6, y: 8, width: half - 12, height: BASE + 64, rx: 12, fill: 'none', stroke: col, 'stroke-opacity': .5 }),
        s('text', { x: gx + half / 2, y: 32, fill: col, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle' }, `${mode === 'itt' ? 'ASSIGNED' : 'USED'} ${g === 'C' ? 'CARDS' : 'SHEET'}`));
      const mem = st.map((p, i) => i).filter(i => by(st[i]) === g);
      const bw = Math.min(bw0, half / (mem.length + 1) - 10);
      mem.forEach((i, j) => {
        const p = st[i], cx = gx + half * (j + 1) / (mem.length + 1), pc = p.a === 'C' ? C.amber : C.cyan;
        pos[i] = cx;
        if (i === sel) k.push(s('rect', { x: cx - bw / 2 - 6, y: 44, width: bw + 12, height: BASE - 44 + 56, rx: 8, fill: '#ffffff', 'fill-opacity': .06 }));
        for (let b = 0; b < p.sc; b++) k.push(s('rect', { x: cx - bw / 2, y: BASE - (b + 1) * U + 1, width: bw, height: U - 2, rx: 3, fill: pc, 'fill-opacity': .8 }));
        k.push(s('text', { x: cx, y: BASE - p.sc * U - 8, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, p.sc),
          s('circle', { cx, cy: BASE + 26, r: 17, fill: pc, stroke: p.sw ? C.pink : 'none', 'stroke-width': 4 }),
          s('text', { x: cx, y: BASE + 32, fill: C.bg, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle' }, used(p)));
      });
    });
    svg.replaceChildren(...k);
    const gi = groups(p => p.a), gu = groups(used), g1 = gap(gi), g2 = gap(gu);
    const line = (lab, a) => a.length ? `${lab} (${a.join(' + ')}) ÷ ${a.length} = ${fmt(avg(a))}` : `${lab} nobody`;
    const g = mode === 'itt' ? gi : gu;
    fbox(box, [mode === 'itt' ? 'By assignment (intention to treat)' : 'By actual use',
      line('cards:', g.C), line('sheet:', g.S),
      [`gap = ${(mode === 'itt' ? g1 : g2) === null ? 'needs both groups' : fmt(mode === 'itt' ? g1 : g2)}`, C.amber],
      [`other way: ${(mode === 'itt' ? g2 : g1) === null ? '–' : fmt(mode === 'itt' ? g2 : g1)}`, C.muted]]);
    note.textContent = mode === 'itt' ? 'Intention to treat: switchers (pink ring) stay under the activity they were assigned.'
      : 'By use: switchers move. The groups now depend on what students chose, for example a student who found the sheet easier.';
    selLabel.textContent = `Selected: student ${sel + 1}`;
    chal.update({ usedSeen, st, g1, g2 });
  }
  draw();
}
