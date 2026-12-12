// 12.1.4 Try it: baselines.
// Twenty renewal cards (pink = cancelled, cyan = stayed). The learner scores "always stay",
// "always cancel" and the hours rule on the same cards, taps cards to change the answers, and compares.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  // name, month (0 = Jan), hours played, cancelled?
  const START = [['Ali', 0, 20], ['Ali', 1, 18], ['Ali', 2, 22], ['Ali', 3, 19], ['Ali', 4, 21], ['Ali', 5, 20],
    ['Bea', 0, 12], ['Bea', 1, 6], ['Bea', 2, 2, 1], ['Chen', 0, 15], ['Chen', 1, 10], ['Chen', 2, 7],
    ['Chen', 3, 3, 1], ['Farah', 1, 1, 1], ['Dina', 2, 3], ['Dina', 3, 9], ['Dina', 4, 14], ['Dina', 5, 16],
    ['Eli', 4, 11], ['Eli', 5, 6, 1]];
  const fresh = () => START.map(([name, m, hours, left = 0]) => ({ name, m, hours, left: !!left }));
  let data = fresh(), rule = 'hours', cut = 5, random = false;

  const RULES = {
    stay: { label: 'Always stay', text: () => 'always guess stay', guess: () => false },
    cancel: { label: 'Always cancel', text: () => 'always guess cancel', guess: () => true },
    hours: { label: 'Hours rule', text: () => `fewer than ${cut} hours → cancel`, guess: r => r.hours < cut },
  };
  const svg = s('svg', { viewBox: '0 0 700 440' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const ruleBtns = {};
  for (const k of Object.keys(RULES)) ruleBtns[k] = btn(RULES[k].label, () => { rule = k; draw(); });
  const cutLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  const cutIn = h('input', { type: 'range', min: 1, max: 25, value: cut, oninput: e => { cut = +e.target.value; draw(); } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the rule to beat'),
    h('p', { class: 'sub' }, 'Each card is one renewal: pink = cancelled, cyan = stayed. Pick a rule and count the right guesses. Tap a card to change whether that customer cancelled.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...Object.values(ruleBtns)),
        h('div', { class: 'sim-row', style: { alignItems: 'center' } }, cutLab, cutIn),
        h('div', { class: 'sim-row' },
          btn('New data (random)', () => { data = makeRandom(); random = true; draw(); }),
          btn('Start again', () => { data = fresh(); random = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Pick “Always stay”. How many of the 20 cards does it get right?',
      check: q => q.rule === 'stay' && q.start, why: '16 of 20 = 80%, one check for every cyan card, without looking at any clue.' },
    { text: 'Pick “Always cancel”. What is its accuracy?',
      check: q => q.rule === 'cancel' && q.start, why: 'Only the 4 pink cards are right: 4 of 20 = 20%. A constant guess scores the share of that answer.' },
    { text: 'Use the hours rule and find a cutoff that beats the baseline.',
      check: q => q.rule === 'hours' && q.acc > q.base, why: 'The rule now gets more cards right than “always stay” on the same cards, so it has learned something useful.' },
    { text: 'Tap cards until only 2 of the 20 cancelled. What does “always stay” score now?',
      check: q => q.leavers === 2 && q.rule === 'stay', why: '18 of 20 = 90%, while finding nobody who cancels. A high score means little until you compare it with the baseline.' },
  ]);

  function makeRandom() {
    const names = ['Ali', 'Bea', 'Chen', 'Dina', 'Eli', 'Farah', 'Gus', 'Hana'];
    let d;
    do {
      d = Array.from({ length: 20 }, () => {
        const hours = rnd(0, 25), p = hours < 5 ? 0.6 : hours < 10 ? 0.25 : 0.05;
        return { name: names[rnd(0, names.length - 1)], m: rnd(0, 5), hours, left: Math.random() < p };
      });
    } while (d.filter(r => r.left).length < 2);
    return d.sort((a, b) => a.m - b.m);
  }

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = NARROW ? 560 : 440, NC = NARROW ? 4 : 5, NR = 20 / NC;
  const cw = (VW - 10) / NC, chh = (VH - 10) / NR;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e), c = Math.floor((p.x - 5) / cw), r = Math.floor((p.y - 5) / chh), i = r * NC + c;
    if (c < 0 || c >= NC || r < 0 || r >= NR || !data[i]) return;
    data[i].left = !data[i].left; draw();
  });

  const count = g => data.filter(r => g(r) === r.left).length;
  function draw() {
    const fs = NARROW ? 13 : 14, k = [], G = RULES[rule].guess;
    data.forEach((r, i) => {
      const x = 5 + (i % NC) * cw + 4, y = 5 + Math.floor(i / NC) * chh + 4, w = cw - 8, hh = chh - 8;
      const ink = r.left ? C.pink : C.cyan, g = G(r), ok = g === r.left;
      k.push(s('rect', { x, y, width: w, height: hh, rx: 8, fill: C.card, stroke: ink, 'stroke-width': 2 }),
        s('text', { x: x + 8, y: y + 20, fill: ink, 'font-size': fs, 'font-weight': 700 }, `${r.name} · ${MON[r.m]}`),
        s('text', { x: x + w - 10, y: y + hh / 2 + 7, fill: ok ? C.green : C.amber, 'font-size': fs + 5, 'font-weight': 700, 'text-anchor': 'end' }, ok ? '✓' : '✗'),
        s('text', { x: x + 8, y: y + hh / 2 + 6, fill: C.ink, 'font-size': fs, 'font-family': 'Consolas' }, `${r.hours} h`),
        s('text', { x: x + w / 2, y: y + hh - 10, fill: g ? C.pink : C.cyan, 'font-size': fs - 1, 'text-anchor': 'middle' }, `guess: ${g ? 'cancel' : 'stay'}`));
    });
    svg.replaceChildren(...k);

    const n = data.length, right = count(G), base = count(RULES.stay.guess), leavers = data.filter(r => r.left).length;
    const pc = x => Math.round(100 * x / n);
    fbox(box, [`rule: ${RULES[rule].text()}`,
      [`accuracy = right ÷ all = ${right} ÷ ${n} = ${pc(right)}%`, C.amber],
      [`× 5 copies: ${right * 5} out of 100`, C.muted],
      [`baseline (always stay): ${base} ÷ ${n} = ${pc(base)}%`, C.ink],
      [rule === 'stay' ? 'this IS the baseline' : `vs baseline: ${right - base >= 0 ? '+' : ''}${right - base} right guesses`, right > base ? C.green : C.pink],
      [`cancelled cards found: ${data.filter(r => r.left && G(r)).length} of ${leavers}`, C.muted]]);
    note.textContent = rule === 'stay'
      ? 'Always stay looks at no clue at all. It is the simple rule every real rule must beat.'
      : rule === 'cancel' ? 'Always cancel is another constant guess. It is only right on the pink cards.'
        : 'Compare on the same cards: is the hours rule better than always stay?';
    for (const [key, b] of Object.entries(ruleBtns)) b.className = 'sim-btn ' + (key === rule ? 'go' : '');
    cutLab.textContent = `Hours cutoff: fewer than ${cut}`;
    const start = !random && data.every((r, i) => r.left === !!START[i][3]);
    chal.update({ rule, acc: right, base, leavers, start });
  }
  draw();
  return () => {};
}
