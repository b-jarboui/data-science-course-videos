// 12.1.6 Try it: validation sets.
// Twenty renewal cards in three piles: 10 training, 5 validation, 5 locked test cards.
// The learner sets two cutoffs, chooses the winner on the validation cards, then opens the test box
// to score only the chosen rule. A trap button shows what goes wrong when the test makes the choice.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const START = [['Ali', 0, 20], ['Ali', 1, 18], ['Ali', 2, 22], ['Ali', 3, 19], ['Ali', 4, 21], ['Ali', 5, 20],
    ['Bea', 0, 12], ['Bea', 1, 6], ['Bea', 2, 2, 1], ['Chen', 0, 15], ['Chen', 1, 10], ['Chen', 2, 7],
    ['Chen', 3, 3, 1], ['Farah', 1, 1, 1], ['Dina', 2, 3], ['Dina', 3, 9], ['Dina', 4, 14], ['Dina', 5, 16],
    ['Eli', 4, 11], ['Eli', 5, 6, 1]];
  const VAL0 = [8, 11, 14, 5, 18], TEST0 = [7, 12, 4, 17, 19];
  const fresh = () => START.map(([name, m, hours, left = 0]) => ({ name, m, hours, left: !!left }));
  let data = fresh(), val = VAL0.slice(), test = TEST0.slice(), cut = [5, 10], chosen = -1, open = false, trap = false, lesson = true;

  const svg = s('svg', { viewBox: '0 0 700 440' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const labs = [0, 1].map(() => h('span', { class: 'sim-note', style: { margin: 0, minWidth: '12rem' } }));
  const reset = () => { chosen = -1; open = false; trap = false; };
  const sliders = [0, 1].map(j => h('input', { type: 'range', min: 1, max: 25, value: cut[j], oninput: e => { cut[j] = +e.target.value; reset(); draw(); } }));
  const right = (ids, c) => ids.filter(i => (data[i].hours < c) === data[i].left).length;
  const train = () => data.map((_, i) => i).filter(i => !val.includes(i) && !test.includes(i));
  const shuffle = () => {
    const idx = data.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = rnd(0, i); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    val = idx.slice(0, 5); test = idx.slice(5, 10); lesson = false; reset();
  };
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: choose on validation, test once'),
    h('p', { class: 'sub' }, 'Pink = cancelled, cyan = stayed. Each rule guesses cancel below its cutoff. Compare rule A and rule B on the validation cards, then open the test box for the chosen rule only.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, labs[0], sliders[0]),
        h('div', { class: 'sim-row' }, labs[1], sliders[1]),
        h('div', { class: 'sim-row' },
          btn('Choose on validation', () => { const a = right(val, cut[0]), b = right(val, cut[1]); chosen = b > a ? 1 : 0; trap = false; open = false; draw(); }, 'go'),
          btn('Open the test box', () => { if (chosen >= 0) open = true; draw(); }),
          btn('Choose by test score (trap)', () => { const a = right(test, cut[0]), b = right(test, cut[1]); chosen = b > a ? 1 : 0; trap = true; open = true; draw(); })),
        h('div', { class: 'sim-row' },
          btn('Shuffle new piles', () => { shuffle(); draw(); }),
          btn('New data (random)', () => { data = makeRandom(); shuffle(); draw(); }),
          btn('Start again', () => { data = fresh(); val = VAL0.slice(); test = TEST0.slice(); cut = [5, 10]; sliders[0].value = 5; sliders[1].value = 10; lesson = true; reset(); draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With cutoffs 5 and 10, press “Choose on validation”. Which rule wins?',
      check: q => q.lesson && q.chosen >= 0 && !q.trap && q.a === 5 && q.b === 10, why: 'The 5-hour rule: 4 of 5 validation cards right, the 10-hour rule only 3 (it misses Chen).' },
    { text: 'Now open the test box. How does the chosen rule do on the test cards?',
      check: q => q.lesson && q.open && !q.trap && q.a === 5 && q.b === 10, why: '4 of 5 right. The test cards played no part in the choice, so this is a fair check on unseen renewals.' },
    { text: 'Find two different cutoffs that tie on the validation cards.',
      check: q => q.a !== q.b && q.va === q.vb, why: 'A tie means the validation cards cannot tell the rules apart. More validation cards would help.' },
    { text: 'Press “Choose by test score (trap)”. Why is that test score no longer fair?',
      check: q => q.trap, why: 'The test helped make the choice, so it is no longer unseen. You would need fresh test cards for a fair final check.' },
  ]);

  function makeRandom() {
    const names = ['Ali', 'Bea', 'Chen', 'Dina', 'Eli', 'Farah', 'Gus', 'Hana'];
    let d;
    do {
      d = Array.from({ length: 20 }, () => {
        const hours = rnd(0, 25), p = hours < 5 ? 0.6 : hours < 10 ? 0.3 : 0.05;
        return { name: names[rnd(0, names.length - 1)], m: rnd(0, 5), hours, left: Math.random() < p };
      });
    } while (d.filter(r => r.left).length < 3);
    return d.sort((a, b) => a.m - b.m);
  }

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const COLS = NARROW ? 3 : 5, VW = NARROW ? 400 : 700, RH = NARROW ? 76 : 80, TH = 26;
  const VH = TH * 3 + RH * (NARROW ? 8 : 4) + 6;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);

  function pile(k, y, ids, title, col, lines) {
    k.push(s('text', { x: 6, y: y + 18, fill: col, 'font-size': 14, 'font-weight': 700 }, title));
    const cw = (VW - 8) / COLS;
    ids.forEach((d, j) => {
      const r = data[d], x = 4 + (j % COLS) * cw + 3, yy = y + TH + Math.floor(j / COLS) * RH + 3, w = cw - 6, hh = RH - 6;
      const ls = lines(r);
      if (!ls) {
        k.push(s('rect', { x, y: yy, width: w, height: hh, rx: 8, fill: C.bg, stroke: C.muted, 'stroke-width': 2, 'stroke-dasharray': '6 5' }),
          s('text', { x: x + w / 2, y: yy + hh / 2 + 6, fill: C.muted, 'font-size': 16, 'font-weight': 700, 'text-anchor': 'middle' }, 'locked'));
        return;
      }
      const ink = r.left ? C.pink : C.cyan;
      k.push(s('rect', { x, y: yy, width: w, height: hh, rx: 8, fill: C.card, stroke: ink, 'stroke-width': 2 }),
        s('text', { x: x + 8, y: yy + 19, fill: ink, 'font-size': 13, 'font-weight': 700 }, `${r.name} ${MON[r.m]} · ${r.hours} h`));
      ls.forEach(([t, c], li) => k.push(s('text', { x: x + 8, y: yy + 40 + li * 20, fill: c, 'font-size': 13, 'font-family': 'Consolas' }, t)));
    });
    return y + TH + Math.ceil(ids.length / COLS) * RH;
  }
  const g = (r, c) => { const gu = r.hours < c, ok = gu === r.left; return [`${gu ? 'cancel' : 'stay'} ${ok ? '✓' : '✗'}`, ok ? C.green : C.amber]; };
  const ab = r => [0, 1].map(j => { const [t, c] = g(r, cut[j]); return [`${'AB'[j]}: ${t}`, c]; });

  function draw() {
    const k = [], tr = train();
    let y = 0;
    y = pile(k, y, tr, 'TRAINING (10 cards: learn)', C.cyan, ab);
    y = pile(k, y, val, 'VALIDATION (5 cards: choose)', C.violet, ab);
    pile(k, y, test, open ? `TEST (5 cards: rule ${'AB'[chosen]} only)` : 'TEST (5 cards: locked)', C.amber,
      r => open ? [g(r, cut[chosen]).map((t, i) => i ? t : `${'AB'[chosen]}: ${t}`)] : null);
    svg.replaceChildren(...k);

    const ta = right(tr, cut[0]), tb = right(tr, cut[1]), va = right(val, cut[0]), vb = right(val, cut[1]);
    const lines = [`rule A: below ${cut[0]} h → cancel`, `rule B: below ${cut[1]} h → cancel`,
      `training:   A ${ta}/10   B ${tb}/10`, [`validation: A ${va}/5    B ${vb}/5`, C.violet]];
    if (chosen >= 0) lines.push([`chosen: rule ${'AB'[chosen]} (${cut[chosen]} h)${!trap && va === vb ? ', a tie' : ''}`, C.amber]);
    if (open) lines.push([`test: ${right(test, cut[chosen])}/5 right = ${right(test, cut[chosen]) * 20}%`, trap ? C.pink : C.green]);
    if (trap) lines.push(['the test made the choice: not a fair check', C.pink]);
    fbox(box, lines);
    note.textContent = trap ? 'The test cards helped choose, so they are no longer unseen. A fresh test would be needed.'
      : open ? 'Learn on training, choose on validation, and score the chosen rule once on test.'
        : chosen >= 0 ? (va === vb ? 'A tie on the validation cards: we keep rule A. Now open the test box.' : `Rule ${'AB'[chosen]} gets more validation cards right. Now open the test box.`)
          : 'The test box stays locked until the choice is final.';
    labs.forEach((l, j) => { l.textContent = `Rule ${'AB'[j]} cutoff: ${cut[j]} hours`; });
    chal.update({ lesson, chosen, open, trap, a: cut[0], b: cut[1], va, vb });
  }
  draw();
  return () => {};
}
