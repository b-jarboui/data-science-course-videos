// 8.1.1 Try it: potential outcomes.
// Two pictures of the same afternoon: Maya's score with the review sheet and with the quiz cards.
// The learner changes both imagined scores, matches the blocks from the bottom, then plays the real afternoon.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 435, BASE = 350, U = 29;
  const NAMES = ['Maya', 'Omar', 'Lena', 'Sami', 'Rana', 'Theo', 'Nora'];
  let sheet = 6, cards = 8, real = null, name = 'Maya', played = 0;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const who = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: two possible scores for one student'),
    h('p', { class: 'sub' }, 'Each block is one quiz point out of ten. Set the score the student would get with the review sheet and with the quiz cards. Then play the real afternoon.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Sheet −1', () => set('s', -1)), btn('Sheet +1', () => set('s', 1)),
          btn('Cards −1', () => set('c', -1)), btn('Cards +1', () => set('c', 1))),
        h('div', { class: 'sim-row' },
          btn('Real afternoon: cards', () => play('cards'), 'go'),
          btn('Real afternoon: sheet', () => play('sheet')),
          btn('Show both pictures', () => { real = null; draw(); }),
          btn('New student', () => { const others = NAMES.filter(n => n !== name); name = others[rnd(0, others.length - 1)]; sheet = rnd(2, 9); cards = rnd(2, 10); real = null; draw(); })),
        h('div', { class: 'sim-row' }, who)),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Make the individual treatment effect exactly 3 points.',
      check: st => st.eff === 3, why: 'Yes: the cards stack has 3 blocks with no match, so cards would add 3 points for this student.' },
    { text: 'Make the cards add nothing at all for this student.',
      check: st => st.eff === 0, why: 'Right: when both stacks match block for block, the effect is 0 points.' },
    { text: 'Make a student for whom the cards would cost points.',
      check: st => st.eff < 0, why: 'An effect can be below zero: then the sheet would have been the better choice for this student.' },
    { text: 'Play the real afternoon. Can you still see both scores?',
      check: st => st.real !== null, why: 'No: in real life only one score is seen. Without the other score, this student’s exact effect cannot be worked out.' },
  ]);

  function set(k, d) {
    real = null;   // changing a score goes back to the two imagined pictures
    if (k === 's') sheet = Math.max(0, Math.min(10, sheet + d)); else cards = Math.max(0, Math.min(10, cards + d));
    draw();
  }
  function play(which) { real = which; played++; draw(); }

  function stack(k, cx, val, other, label, hidden) {
    const bw = NARROW ? 96 : 110, m = Math.min(val, other);
    if (hidden) {   // the hidden score must not be countable: one dashed box of full height
      k.push(s('rect', { x: cx - bw / 2, y: BASE - 10 * U + 1.5, width: bw, height: 10 * U - 3, rx: 6, fill: 'none', stroke: C.muted, 'stroke-dasharray': '5 5' }));
      val = 0;
    }
    for (let b = 0; b < val; b++) {
      const y = BASE - (b + 1) * U;
      const extra = !real && b >= m;   // in the real afternoon there is nothing to compare with
      k.push(s('rect', { x: cx - bw / 2, y: y + 1.5, width: bw, height: U - 3, rx: 4,
        fill: hidden ? 'none' : (extra ? (val > other ? C.amber : C.pink) : C.cyan), 'fill-opacity': hidden ? 0 : .8,
        stroke: hidden ? C.muted : 'none', 'stroke-dasharray': hidden ? '5 5' : null }));
    }
    k.push(s('text', { x: cx, y: BASE + 26 * F, fill: C.ink, 'font-size': 16 * F, 'font-weight': 700, 'text-anchor': 'middle' }, label),
      s('text', { x: cx, y: BASE + 48 * F, fill: hidden ? C.muted : C.cyan, 'font-size': 15 * F, 'text-anchor': 'middle', 'font-family': 'Consolas' },
        hidden ? 'hidden' : `${val} points`));
    if (hidden) k.push(s('text', { x: cx, y: BASE - 5 * U + 10, fill: C.muted, 'font-size': 34 * F, 'font-weight': 700, 'text-anchor': 'middle' }, '?'));
  }

  function draw() {
    const k = [], xs = VW * 0.3, xc = VW * 0.66, eff = cards - sheet;
    k.push(s('line', { x1: 20, x2: VW - 20, y1: BASE, y2: BASE, stroke: C.line, 'stroke-width': 2 }));
    // matching lines between the two stacks
    if (!real) for (let b = 0; b < Math.min(sheet, cards); b++) {
      const y = BASE - (b + 0.5) * U;
      k.push(s('line', { x1: xs + (NARROW ? 48 : 55), x2: xc - (NARROW ? 48 : 55), y1: y, y2: y, stroke: C.muted, 'stroke-dasharray': '3 5' }));
    }
    stack(k, xs, sheet, cards, 'SHEET', real === 'cards');
    stack(k, xc, cards, sheet, 'CARDS', real === 'sheet');
    const msg = real ? `Real afternoon: ${name} got the ${real}` : (eff === 0 ? 'Every block has a match: effect 0'
      : `${Math.abs(eff)} block${Math.abs(eff) > 1 ? 's' : ''} with no match: effect ${eff > 0 ? '+' : '−'}${Math.abs(eff)}`);
    k.push(s('text', { x: VW / 2, y: 26, fill: real ? C.ink : (eff >= 0 ? C.amber : C.pink), 'font-size': 17 * F, 'font-weight': 700, 'text-anchor': 'middle' }, msg));
    svg.replaceChildren(...k);
    if (real) {
      const seen = real === 'cards' ? cards : sheet;
      fbox(box, [`${real} score  = ${seen}   (seen)`, `${real === 'cards' ? 'sheet' : 'cards'} score  = ?   (hidden)`,
        [`effect = cards − sheet = ${real === 'cards' ? cards + ' − ?' : '? − ' + sheet}`, C.pink]]);
      note.textContent = 'Only one picture really happens. A classmate’s score cannot fill the gap: they may have known more or less before practice.';
    } else {
      fbox(box, ['individual treatment effect', '= cards score − sheet score', [`= ${cards} − ${sheet} = ${eff} point${Math.abs(eff) === 1 ? '' : 's'}`, eff >= 0 ? C.amber : C.pink]]);
      note.textContent = 'Both scores are potential outcomes: one for each treatment. Same student, same afternoon, only the activity changes.';
    }
    who.textContent = `Student: ${name}`;
    chal.update({ eff, played, real });
  }
  draw();
}
