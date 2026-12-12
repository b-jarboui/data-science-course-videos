// 7.1.1 Try it: the two claims, written before weighing.
// Part 1: sort sentences into H0 (no change), H1 (the mean moved) or "about the 16 bottles only".
// Part 2: lock both claims, then weigh 16 bottles from a machine whose long-run mean is secret,
// decide to doubt or keep H0, and see the truth. Keeping H0 never proves it.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const CARDS = [
    ['The machine’s long-run mean fill is 500 g.', 'H0', 'It names one exact number for the long-run mean: the no-change claim.'],
    ['The machine’s long-run mean fill is no longer 500 g.', 'H1', 'Any long-run mean other than 500, up or down, is the alternative.'],
    ['Nothing has changed: the machine still fills 500 g on average.', 'H0', '“Nothing changed” is the default claim.'],
    ['The machine’s average has drifted, up or down.', 'H1', 'A drift is the change we are looking for.'],
    ['The 16 bottles in my hand have a mean of 502 g.', 'S', 'This is a fact about the sample, a clue, not a claim about the machine.'],
    ['The long-run mean is 503 g.', 'H1', '503 is one of the many places inside the alternative (not 500).'],
    ['The mean of these 16 bottles is exactly 500 g.', 'S', 'Again only about the 16 bottles. The claims are about the machine’s long run.'],
  ];
  const NAMES = { H0: 'H0: no change', H1: 'H1: the mean moved', S: 'Only about the 16 bottles' };
  const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  let order, pos, right, lastMsg, locked, mu, bottles, decision, peeked, st;
  st = { sortedRight: 0, sortedAll: false, honestWeigh: 0, keptButDrifted: 0, doubtedFine: 0 };

  const svg = s('svg', { viewBox: '0 0 700 300' });
  const cardText = h('div', { class: 'sim-ch-text', style: { minHeight: '3em' } });
  const sortNote = h('div', { class: 'sim-note' });
  const sortBtns = h('div', { class: 'sim-row' }, ...['H0', 'H1', 'S'].map(k => btn(NAMES[k], () => sortAs(k))));
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lockBtn = btn('1. Lock both claims', () => { locked = true; draw(); }, 'go');
  const weighBtn = btn('2. Weigh 16 bottles', weigh);
  const doubtBtn = btn('Doubt H0', () => decide('doubt'));
  const keepBtn = btn('Keep H0 for now', () => decide('keep'));

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: write the two claims first'),
    h('p', { class: 'sub' }, 'Sort each sentence: is it H0 (nothing changed, the long-run mean is 500 g), H1 (the long-run mean moved), or only about the 16 bottles? Then lock the claims, weigh a sample from a secret machine, and decide.'),
    h('div', { class: 'sim-grid' },
      h('div', {},
        h('div', { class: 'sim-card' }, h('div', { class: 'sim-ch-head' }, kit.pill('SORT THE SENTENCE', C.cyan)), cardText, sortBtns, sortNote,
          h('div', { class: 'sim-row' }, btn('Sort again (shuffle)', newSort, 'ghost'))),
        h('div', { class: 'sim-card' }, svg,
          h('div', { class: 'sim-row' }, lockBtn, weighBtn),
          h('div', { class: 'sim-row' }, doubtBtn, keepBtn),
          h('div', { class: 'sim-row' }, btn('New machine (new secret)', newMachine)))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Sort all seven sentences with at least six right.', check: x => x.sortedAll && x.sortedRight >= 6,
      why: 'Claims are about the machine’s long-run mean. Facts about the 16 bottles are only clues.' },
    { text: 'Lock both claims first, then weigh 16 bottles.', check: x => x.honestWeigh >= 1,
      why: 'The data test the claims. Writing them first stops us bending a story to fit what we saw.' },
    { text: 'Find a machine where you kept H0 but the machine had really drifted.', check: x => x.keptButDrifted >= 1,
      why: 'Keeping H0 is “not guilty”, not “proven innocent”: a small drift can hide inside the normal wobble.' },
    { text: 'Find a machine where you doubted H0 but the machine was fine.', check: x => x.doubtedFine >= 1,
      why: 'Even a perfect machine sometimes gives an odd batch. Doubting H0 is a decision, not a proof.' },
  ]);

  function newSort() { order = shuffle(CARDS.map((_, i) => i)); pos = 0; right = 0; lastMsg = ''; st.sortedAll = false; st.sortedRight = 0; draw(); }
  function sortAs(k) {
    if (pos >= order.length) return;
    const c = CARDS[order[pos]], ok = c[1] === k;
    if (ok) right++;
    lastMsg = (ok ? '✓ Right. ' : `✗ It is “${NAMES[c[1]]}”. `) + c[2];
    pos++;
    if (pos >= order.length) { st.sortedAll = true; st.sortedRight = right; }
    draw();
  }
  function newMachine() {
    // half the secrets are a perfect machine, half have drifted by 0.5 to 3 g up or down
    mu = Math.random() < 0.5 ? 500 : 500 + (Math.random() < 0.5 ? -1 : 1) * Math.round((0.5 + 2.5 * Math.random()) * 10) / 10;
    locked = false; bottles = null; decision = null; peeked = false; draw();
  }
  function weigh() {
    bottles = Array.from({ length: 16 }, () => Math.round((mu + 4 * randn()) * 10) / 10);
    decision = null;
    if (locked) st.honestWeigh++; else peeked = true;
    draw();
  }
  function decide(d) {
    if (!bottles || decision) return;
    decision = d;
    if (d === 'keep' && mu !== 500) st.keptButDrifted++;
    if (d === 'doubt' && mu === 500) st.doubtedFine++;
    draw();
  }

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 420 : 700, F = NARROW ? 1.3 : 1;
  const X0 = 20, X1 = VW - 20, G0 = 486, G1 = 514, AY = 200;
  svg.setAttribute('viewBox', `0 0 ${VW} 300`);
  const gx = g => X0 + (g - G0) / (G1 - G0) * (X1 - X0);

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas', 'text-anchor': 'middle' };
    const mean = bottles ? bottles.reduce((a, b) => a + b, 0) / 16 : null;
    // alternative: everywhere except 500, shaded both sides
    k.push(s('rect', { x: X0, y: 60, width: gx(499.8) - X0, height: AY - 60, fill: C.violet, 'fill-opacity': locked ? .16 : .07 }),
      s('rect', { x: gx(500.2), y: 60, width: X1 - gx(500.2), height: AY - 60, fill: C.violet, 'fill-opacity': locked ? .16 : .07 }),
      s('text', { x: (X0 + gx(500)) / 2, y: 84, fill: C.violet, 'font-size': 14 * F, ...mono }, 'H1: below'),
      s('text', { x: (gx(500) + X1) / 2, y: 84, fill: C.violet, 'font-size': 14 * F, ...mono }, 'H1: above'),
      s('line', { x1: X0, x2: X1, y1: AY, y2: AY, stroke: C.muted, 'stroke-width': 2 }),
      s('line', { x1: gx(500), x2: gx(500), y1: AY, y2: 46, stroke: C.amber, 'stroke-width': 4 }),
      s('text', { x: gx(500), y: 36, fill: C.amber, 'font-size': 15 * F, 'font-weight': 700, ...mono }, 'H0: long-run mean = 500 g'));
    for (let g = 488; g <= 512; g += NARROW ? 6 : 4) k.push(s('line', { x1: gx(g), x2: gx(g), y1: AY, y2: AY + 6, stroke: C.muted }),
      s('text', { x: gx(g), y: AY + 22 * F, fill: C.muted, 'font-size': 13 * F, ...mono }, String(g)));
    k.push(s('text', { x: (X0 + X1) / 2, y: AY + 46 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle' }, 'grams per bottle'));
    if (bottles) {
      const seen = {};
      bottles.forEach(b => {
        const c = Math.max(G0 + .3, Math.min(G1 - .3, b)), key = Math.round(c);
        seen[key] = (seen[key] || 0) + 1;
        k.push(s('circle', { cx: gx(c), cy: AY - 6 - (seen[key] - 1) * 11, r: 5, fill: C.cyan, 'fill-opacity': .85 }));
      });
      k.push(s('path', { d: `M${gx(mean)},${AY + 2} l-7,12 l14,0 Z`, fill: C.green }));
    }
    if (decision) {
      const tx = Math.max(X0 + 60 * F, Math.min(X1 - 60 * F, gx(mu)));
      k.push(s('line', { x1: gx(mu), x2: gx(mu), y1: AY, y2: 110, stroke: C.pink, 'stroke-width': 3, 'stroke-dasharray': '6 4' }),
        s('text', { x: tx, y: 104, fill: C.pink, 'font-size': 14 * F, 'font-weight': 700, ...mono }, `secret: ${mu.toFixed(1)} g`));
    }
    svg.replaceChildren(...k);

    // sorter
    const done = pos >= order.length;
    cardText.textContent = done ? `All sorted: ${right} of ${order.length} right.` : `“${CARDS[order[pos]][0]}”`;
    sortBtns.querySelectorAll('button').forEach(b => { b.disabled = done; });
    sortNote.textContent = `${lastMsg}${lastMsg ? ' ' : ''}(${Math.min(pos, order.length)} of ${order.length} sorted, ${right} right)`;

    // weighing
    weighBtn.className = 'sim-btn ' + (locked ? 'go' : '');
    lockBtn.disabled = locked; doubtBtn.disabled = keepBtn.disabled = !bottles || !!decision;
    const L = [locked ? ['H0: μ = 500 g (locked)', C.amber] : 'H0: μ = 500 g (not locked yet)',
      locked ? ['H1: μ ≠ 500 g (locked)', C.violet] : 'H1: μ ≠ 500 g (not locked yet)', 'μ = the machine’s long-run mean'];
    if (bottles) L.push([`16 bottles: mean = ${mean.toFixed(2)} g`, C.green]);
    if (decision) {
      const fine = mu === 500, rightCall = (decision === 'doubt') !== fine;
      L.push([`secret μ = ${mu.toFixed(1)} g → ${fine ? 'machine fine' : 'machine drifted'}`, C.pink],
        [`you chose: ${decision === 'doubt' ? 'doubt H0' : 'keep H0'} → ${rightCall ? 'right call' : 'wrong call'}`, rightCall ? C.green : C.pink]);
    }
    fbox(box, L);
    note.textContent = peeked && !locked ? 'You weighed before writing the claims. Lock them first, then weigh a fresh sample: the data should test the claims.'
      : !bottles ? (locked ? 'Claims locked. Now weigh 16 bottles. They are only a clue about the long-run mean.' : 'Step 1: lock both claims before you see any data.')
      : !decision ? 'Does this batch make you doubt H0? A 16-bottle mean usually lands within about 2 g of the machine’s true mean.'
      : decision === 'keep' && mu !== 500 ? 'You kept H0, yet the machine had drifted. Keeping H0 does not prove it is true.'
      : decision === 'doubt' && mu === 500 ? 'You doubted H0, yet the machine was fine. An unusual batch can come from a perfect machine.'
      : 'Press “New machine” for a fresh secret and try again.';
    chal.update(st);
  }
  order = shuffle(CARDS.map((_, i) => i)); pos = 0; right = 0; lastMsg = '';
  newMachine();
}
