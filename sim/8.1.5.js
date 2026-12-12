// 8.1.5 Try it: blinding.
// Two papers with the same answers. A grader who expects one activity to help adds a point when the label shows.
// Cover the labels with codes (blinding) and the gap disappears. Hiding only the names does not help.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 410;
  const PW = NARROW ? 130 : 170, BW = NARROW ? 32 : 40, U = 20, BASE = 300, TOP = 50;
  let guide = 6, bias = 1, view = 'labels', codes = [17, 42], name = ['Maya', 'Omar'], blindChanges = 0;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const biasLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: hide the activity from the grader'),
    h('p', { class: 'sub' }, 'Both papers have the same answers. By the marking guide each earns the same points. Change what the grader can see, and what the grader expects.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Show activity labels', () => { view = 'labels'; draw(); }),
          btn('Cover labels with codes', () => { if (view !== 'codes') blindChanges = 0; view = 'codes'; draw(); }, 'go'),
          btn('Hide only the names', () => { view = 'names'; draw(); })),
        h('div', { class: 'sim-row' },
          btn('Grader thinks sheet helps', () => setBias(-1)), btn('Grader thinks cards helps', () => setBias(1)), biasLabel),
        h('div', { class: 'sim-row' },
          btn('New papers', () => { guide = rnd(3, 8); codes = [rnd(10, 49), rnd(50, 99)]; bias = Math.random() < 0.5 ? 1 : -1; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const labelSeen = () => view !== 'codes';
  const scores = () => labelSeen() ? [guide + Math.max(0, bias), guide + Math.max(0, -bias)] : [guide, guide];   // [cards, sheet]
  const chal = challenges(ch, [
    { text: 'Cover the activity labels with codes. What happens to the gap?',
      check: st => st.view === 'codes' && st.gap === 0, why: 'The grader can no longer tell which paper is which, so both get the guide score and the gap is 0.' },
    { text: 'Show the labels again, then hide only the names. Is the gap gone?',
      check: st => st.view === 'names' && st.bias !== 0, why: 'No: the activity label is still on the paper, so the grader still knows. Hiding names is not blinding the activity.' },
    { text: 'With labels showing, make a grader who expects the sheet to help. Which way does the gap go?',
      check: st => st.view !== 'codes' && st.bias < 0, why: 'Now the sheet paper gets the extra point, so the gap (cards − sheet) drops below zero.' },
    { text: 'With codes on, change what the grader expects. Can you make a gap appear?',
      check: st => st.view === 'codes' && st.gap === 0 && st.blindChanges >= 2, why: 'No: the grader cannot tell which activity each paper had, so both papers still get the guide score. That is what blinding protects.' },
  ]);

  function setBias(d) { if (view === 'codes' && bias !== d) blindChanges++; bias = d; draw(); }

  function paper(k, x, i, sc) {
    const act = i === 0 ? 'CARDS' : 'SHEET', col = view === 'codes' ? '#7c8aa8' : i === 0 ? C.amber : C.cyan;
    k.push(s('rect', { x, y: TOP, width: PW, height: BASE - TOP, rx: 6, fill: '#e8ecf8', 'fill-opacity': .93 }));
    const head = view === 'codes' ? `code #${codes[i]}` : act;
    k.push(s('rect', { x: x + 8, y: TOP + 10, width: PW - 16, height: 28, rx: 5, fill: view === 'codes' ? '#3a4466' : col }),
      s('text', { x: x + PW / 2, y: TOP + 30, fill: view === 'codes' ? C.ink : C.bg, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle' }, head));
    k.push(s('text', { x: x + 10, y: TOP + 64, fill: '#1b2340', 'font-size': 14 * F }, view === 'labels' ? `Name: ${name[i]}` : 'Name: ▇▇▇▇'));
    const rows = guide + 1, gapY = Math.min(26, 164 / rows), aRow = Math.min(3, guide);   // guide right answers + 1 almost right
    for (let r = 0; r < rows; r++) {
      const y = TOP + 86 + r * gapY, almost = r === aRow;
      k.push(s('rect', { x: x + 12, y, width: PW - 50, height: 8, rx: 4, fill: '#9aa5c4' }),
        s('text', { x: x + PW - 26, y: y + 10, fill: almost ? '#b7791f' : '#15803d', 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle' }, almost ? '~' : '✓'));
    }
    // score blocks beside the paper
    const bx = x + PW + 8;
    for (let b = 0; b < sc; b++) k.push(s('rect', { x: bx, y: BASE - (b + 1) * U + 1, width: BW, height: U - 2, rx: 3, fill: b >= guide ? C.pink : col, 'fill-opacity': .85 }));
    k.push(s('text', { x: x + PW / 2 + (BW + 8) / 2, y: BASE + 28 * F, fill: C.ink, 'font-size': 16 * F, 'font-weight': 700, 'text-anchor': 'middle' }, `${sc} points`));
  }

  function draw() {
    const k = [], [cs, ss] = scores(), gap = cs - ss;
    const x1 = NARROW ? 14 : 50, x2 = NARROW ? VW / 2 + 14 : 380;
    paper(k, x1, 0, cs);
    paper(k, x2, 1, ss);
    k.push(s('text', { x: VW / 2, y: 30, fill: gap === 0 ? C.green : C.pink, 'font-size': 17 * F, 'font-weight': 700, 'text-anchor': 'middle' },
      gap === 0 ? 'Same answers, same score' : 'Same answers, different scores'));
    k.push(s('text', { x: VW / 2, y: BASE + 56 * F, fill: C.muted, 'font-size': 14 * F, 'text-anchor': 'middle' }, `Marking guide: these answers earn ${guide} points.`),
      s('text', { x: VW / 2, y: BASE + 78 * F, fill: C.muted, 'font-size': 14 * F, 'text-anchor': 'middle' }, '~ means almost right: no point.'));
    svg.replaceChildren(...k);
    fbox(box, [`cards paper = ${cs}${cs > guide ? `  (guide ${guide} + ${cs - guide} extra)` : ''}`,
      `sheet paper = ${ss}${ss > guide ? `  (guide ${guide} + ${ss - guide} extra)` : ''}`,
      [`gap = cards − sheet = ${cs} − ${ss} = ${gap}`, gap === 0 ? C.green : C.pink]]);
    note.textContent = view === 'codes' ? 'Blinded: codes replace the activity labels. The teacher keeps a private list to return each paper.'
      : view === 'names' ? 'Names are hidden, but the activity label still shows, so the grader still knows.'
      : 'Labels showing: the grader knows which paper had cards.';
    biasLabel.textContent = bias === 0 ? 'Grader expects no difference' : `Grader thinks ${bias > 0 ? 'cards' : 'sheet'} helps (+${Math.abs(bias)} point)`;
    chal.update({ view, gap, bias, blindChanges });
  }
  draw();
}
