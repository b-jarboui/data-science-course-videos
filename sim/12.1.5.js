// 12.1.5 Try it: training and test sets.
// Twenty renewal cards: fifteen on the table (training) and five in a closed test box.
// The learner sets the hours rule on training cards, opens the box to score it, reshuffles splits,
// and sees the trap of changing the rule after looking at the test answers.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const START = [['Ali', 0, 20], ['Ali', 1, 18], ['Ali', 2, 22], ['Ali', 3, 19], ['Ali', 4, 21], ['Ali', 5, 20],
    ['Bea', 0, 12], ['Bea', 1, 6], ['Bea', 2, 2, 1], ['Chen', 0, 15], ['Chen', 1, 10], ['Chen', 2, 7],
    ['Chen', 3, 3, 1], ['Farah', 1, 1, 1], ['Dina', 2, 3], ['Dina', 3, 9], ['Dina', 4, 14], ['Dina', 5, 16],
    ['Eli', 4, 11], ['Eli', 5, 6, 1]];
  const TEST0 = [7, 12, 4, 17, 19];   // Bea Feb, Chen Apr, Ali May, Dina Jun, Eli Jun (the lesson's box)
  const fresh = () => START.map(([name, m, hours, left = 0]) => ({ name, m, hours, left: !!left }));
  let data = fresh(), test = TEST0.slice(), cut = 5, open = false, peeked = false, lesson = true, opens = 0;

  const svg = s('svg', { viewBox: '0 0 700 440' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const cutLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  const cutIn = h('input', { type: 'range', min: 1, max: 25, value: cut, oninput: e => { cut = +e.target.value; if (open) peeked = true; draw(); } });
  const openBtn = btn('Open the test box', () => { if (!open) { open = true; if (!lesson && chal.index === 1) opens++; } draw(); }, 'go');
  const shuffle = () => {
    const idx = data.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = rnd(0, i); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    test = idx.slice(0, 5); open = false; peeked = false; lesson = false;
  };
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: keep the test cards in the box'),
    h('p', { class: 'sub' }, 'Pink = cancelled, cyan = stayed. Set the hours rule using the 15 training cards. Then open the box and score the fixed rule on the 5 test cards.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, cutLab, cutIn),
        h('div', { class: 'sim-row' }, openBtn,
          btn('Shuffle a new split', () => { shuffle(); draw(); }),
          btn('New data (random)', () => { data = makeRandom(); shuffle(); draw(); }),
          btn('Start again', () => { data = fresh(); test = TEST0.slice(); open = false; peeked = false; lesson = true; cut = 5; cutIn.value = 5; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Keep the cutoff at 5 hours and open the test box. How many test cards does the rule get right?',
      check: q => q.open && q.lesson && q.cut === 5 && !q.peeked, why: '4 of 5 = 80%. Always stay gets only 3 of 5 = 60% on the same cards, so the rule beats it by one guess.' },
    { text: 'Shuffle a new split and open the box, three times. Does the test score stay the same?',
      check: q => q.opens >= 3, why: 'No: it jumps around. Five test cards give only a rough idea of how the rule works on new renewals.' },
    { text: 'Find a split where the rule gets all 5 test cards right, without changing the cutoff after opening.',
      check: q => q.open && !q.peeked && q.testRight === 5, why: 'A lucky box can make a rule look perfect. A bigger test set would give a steadier score.' },
    { text: 'Now open the box and then move the cutoff. What happens to the check?',
      check: q => q.peeked, why: 'The test answers helped you choose the rule, so this test is no longer a fair final check. You would need fresh test cards.' },
  ]);

  function makeRandom() {
    const names = ['Ali', 'Bea', 'Chen', 'Dina', 'Eli', 'Farah', 'Gus', 'Hana'];
    let d;
    do {
      d = Array.from({ length: 20 }, () => {
        const hours = rnd(0, 25), p = hours < 5 ? 0.6 : hours < 10 ? 0.25 : 0.05;
        return { name: names[rnd(0, names.length - 1)], m: rnd(0, 5), hours, left: Math.random() < p };
      });
    } while (d.filter(r => r.left).length < 3);
    return d.sort((a, b) => a.m - b.m);
  }

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = NARROW ? 640 : 440;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  // training area and test area: [x, y, w, h, cols]
  const TR = NARROW ? [4, 28, 392, 400, 3] : [4, 28, 500, 408, 5];
  const TE = NARROW ? [4, 470, 392, 166, 3] : [516, 28, 180, 408, 1];

  function card(k, r, x, y, w, hh, hidden, fs) {
    if (hidden) {
      k.push(s('rect', { x, y, width: w, height: hh, rx: 8, fill: C.bg, stroke: C.muted, 'stroke-width': 2, 'stroke-dasharray': '6 5' }),
        s('text', { x: x + w / 2, y: y + hh / 2 + 6, fill: C.muted, 'font-size': fs + 2, 'font-weight': 700, 'text-anchor': 'middle' }, '?'));
      return;
    }
    const ink = r.left ? C.pink : C.cyan, g = r.hours < cut, ok = g === r.left;
    k.push(s('rect', { x, y, width: w, height: hh, rx: 8, fill: C.card, stroke: ink, 'stroke-width': 2 }),
      s('text', { x: x + 8, y: y + 19, fill: ink, 'font-size': fs, 'font-weight': 700 }, `${r.name} ${MON[r.m]}`),
      s('text', { x: x + 8, y: y + hh / 2 + 5, fill: C.ink, 'font-size': fs, 'font-family': 'Consolas' }, `${r.hours} h`),
      s('text', { x: x + w - 8, y: y + hh / 2 + 6, fill: ok ? C.green : C.amber, 'font-size': fs + 4, 'font-weight': 700, 'text-anchor': 'end' }, ok ? '✓' : '✗'),
      s('text', { x: x + 8, y: y + hh - 9, fill: g ? C.pink : C.cyan, 'font-size': fs }, 'guess: ' + (g ? 'cancel' : 'stay')));
  }
  function area(k, [x, y, w, hh, cols], idx, hidden, title, col) {
    const rows = Math.ceil(idx.length / cols), cw = w / cols, chh = Math.min(hh / rows, 120);
    k.push(s('text', { x, y: y - 9, fill: col, 'font-size': 14, 'font-weight': 700 }, title));
    idx.forEach((d, j) => card(k, data[d], x + (j % cols) * cw + 3, y + Math.floor(j / cols) * chh + 3, cw - 6, chh - 6, hidden, 13));
  }

  function draw() {
    const k = [], train = data.map((_, i) => i).filter(i => !test.includes(i));
    area(k, TR, train, false, 'TRAINING SET (15 cards on the table)', C.cyan);
    area(k, TE, test, !open, open ? 'TEST SET (box open)' : 'TEST SET (box closed)', C.amber);
    svg.replaceChildren(...k);

    const right = ids => ids.filter(i => (data[i].hours < cut) === data[i].left).length;
    const stayRight = ids => ids.filter(i => !data[i].left).length;
    const trR = right(train), teR = right(test);
    const lines = [`rule: fewer than ${cut} hours → cancel`, [`training: ${trR} of 15 right = ${Math.round(trR / 15 * 100)}%`, C.cyan]];
    if (open) lines.push([`test:     ${teR} of 5 right = ${teR * 20}%`, C.amber], [`always stay on test: ${stayRight(test)} of 5 = ${stayRight(test) * 20}%`, C.muted]);
    else lines.push(['test:     box closed', C.muted]);
    if (peeked) lines.push(['the test helped choose the rule: not a fair check', C.pink]);
    fbox(box, lines);
    note.textContent = peeked ? 'You changed the rule after seeing the test answers. Shuffle a new split to get fresh test cards.'
      : open ? 'The test score is a first idea of how the rule works on unseen renewals (generalization).'
        : 'The test cards stay in the box while you set the rule. Only the training cards help you learn.';
    openBtn.textContent = open ? 'Test box is open' : 'Open the test box';
    cutLab.textContent = `Hours cutoff: fewer than ${cut}`;
    chal.update({ open, lesson, cut, peeked, opens, testRight: teR });
  }
  draw();
  return () => {};
}
