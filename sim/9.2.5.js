// 9.2.5 Try it: the chain rule.
// One apartment's chain: knob → guess → miss → squared miss. Each link has a rate; the rates multiply along the chain.
// Across the three apartments the effects add, giving the partial derivative of the loss. Nudge the knob to check.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const F = NARROW ? 1.2 : 1, VW = NARROW ? 440 : 700, VH = NARROW ? 520 : 330;
  const X = [-1, 0, 1], NAME = ['small', 'middle', 'large'], DOT = [C.cyan, C.ink, C.pink];
  let rent = [9, 11, 13], sel = 2, knob = 's', st = 0, mr = 10, nudged = null, trap = false, pred = 0, checked = false;
  const seen = new Set([2]);

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const predLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  const kb = btn('Knob: step price', () => { knob = knob === 's' ? 'm' : 's'; kb.textContent = knob === 's' ? 'Knob: step price' : 'Knob: middle rent'; nudged = null; checked = false; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: follow the chain'),
    h('p', { class: 'sub' }, 'Pick an apartment and watch each link’s rate. Nudge the knob by one tenth to check the chained rate. Start: step price 0, middle rent 10.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...[0, 1, 2].map(i => btn(NAME[i], () => { sel = i; seen.add(i); nudged = null; trap = false; draw(); }))),
        h('div', { class: 'sim-row' }, kb, btn('Nudge +0.1', () => { nudged = sel; draw(); }, 'go'), btn('Add the links instead', () => { trap = !trap; draw(); })),
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Your total for the knob:'),
          btn('−1', () => { pred--; checked = false; draw(); }), btn('+1', () => { pred++; checked = false; draw(); }), predLabel, btn('Check', () => { checked = true; draw(); })),
        h('div', { class: 'sim-row' }, btn('New data', () => { const d = rnd(1, 3), e = rnd(-1, 1), m = rnd(9, 13); rent = [m - d + e, m - 2 * e, m + d + e]; nudged = null; checked = false; draw(); }),
          btn('Back to the lesson', () => { rent = [9, 11, 13]; nudged = null; checked = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const guess = (i, a = st, m = mr) => m + a * X[i];
  const miss = (i, a, m) => guess(i, a, m) - rent[i];
  const links = i => [knob === 's' ? X[i] : 1, 1, 2 * miss(i)];
  const rate = i => links(i).reduce((p, r) => p * r, 1);
  const total = () => [0, 1, 2].reduce((t, i) => t + rate(i), 0);
  const lesson = () => rent[0] === 9 && rent[1] === 11 && rent[2] === 13;
  const chal = challenges(ch, [
    { text: 'Pick the large apartment and nudge the step price. Does the nudge match the chained rate?',
      check: x => x.nudged === 2 && x.knob === 's', why: '1 × 1 × (−6) = −6. The nudge: 9 → 8.41, a drop of 0.59 for 0.1, about −6.' },
    { text: 'Pick each apartment once. What do their three rates add up to?',
      check: x => x.seen === 3 && x.knob === 's', why: '−2 + 0 + (−6) = −8: the partial derivative for the step price. Across apartments, effects add.' },
    { text: 'Switch the knob to middle rent. Predict the total rate, then press Check.',
      check: x => x.lesson && x.knob === 'm' && x.checked && x.pred === x.total, why: 'Link one is 1 for every apartment, so the total is 2 × (1 + (−1) + (−3)) = −6.' },
    { text: 'For the large apartment, press “Add the links instead”. Does it match the nudge?',
      check: x => x.trap && x.sel === 2 && x.knob === 's', why: 'Adding gives 1 + 1 + (−6) = −4, but the nudge shows −6. Inside one chain, rates multiply.' },
  ]);

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' }, i = sel, L = links(i), mi = miss(i);
    const nodes = [[knob === 's' ? 'step price' : 'middle rent', fmt(knob === 's' ? st : mr)], ['guess', fmt(guess(i))], ['miss', fmt(mi)], ['squared miss', fmt(mi * mi)]];
    const pos = NARROW ? nodes.map((n, j) => ({ x: VW / 2, y: 40 + j * 86 })) : nodes.map((n, j) => ({ x: 80 + j * 180, y: 70 }));
    const bw = NARROW ? 190 : 140, bh = 56;
    pos.forEach((p, j) => {
      if (j < 3) {
        const q = pos[j + 1], col = trap ? C.violet : C.amber;
        if (NARROW) k.push(s('line', { x1: p.x, y1: p.y + bh / 2, x2: q.x, y2: q.y - bh / 2 - 6, stroke: col, 'stroke-width': 3 }),
          s('path', { d: `M${q.x} ${q.y - bh / 2} l-7 -11 h14 z`, fill: col }),
          s('text', { x: p.x + 16, y: (p.y + q.y) / 2 + 6, fill: col, 'font-size': 15 * F, 'font-weight': 700, ...mono }, `rate ${fmt(L[j])}`));
        else k.push(s('line', { x1: p.x + bw / 2, y1: p.y, x2: q.x - bw / 2 - 6, y2: q.y, stroke: col, 'stroke-width': 3 }),
          s('path', { d: `M${q.x - bw / 2} ${q.y} l-11 -7 v14 z`, fill: col }),
          s('text', { x: (p.x + q.x) / 2, y: p.y - 38, fill: col, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, `×${fmt(L[j])}`));
      }
      k.push(s('rect', { x: p.x - bw / 2, y: p.y - bh / 2, width: bw, height: bh, rx: 10, fill: C.bg, stroke: DOT[i], 'stroke-width': 2 }),
        s('text', { x: p.x, y: p.y - 4, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle' }, nodes[j][0]),
        s('text', { x: p.x, y: p.y + 18, fill: C.ink, 'font-size': 16 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, nodes[j][1]));
    });
    // per-apartment rates
    const ry = NARROW ? 400 : 190;
    k.push(s('text', { x: 14, y: ry, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700 }, `Rate of each squared miss (${knob === 's' ? 'step price' : 'middle rent'})`));
    [0, 1, 2].forEach(j => {
      const cx = VW * (0.2 + j * 0.3), y = ry + 44;
      k.push(s('rect', { x: cx - 60, y: y - 22, width: 120, height: 40, rx: 8, fill: j === sel ? '#ffffff' : 'none', 'fill-opacity': .06, stroke: DOT[j] }),
        s('text', { x: cx, y: y + 5, fill: DOT[j], 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, (knob === 's' ? seen.has(j) : checked) ? fmt(rate(j)) : '?'));
      k.push(s('text', { x: cx, y: y + 42, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle' }, NAME[j]));
    });
    svg.replaceChildren(...k);
    const lines = [[`chain: ${L.map(fmt).join(' × ')} = ${fmt(rate(i))}`, C.amber]];
    if (trap) lines.push([`adding instead: ${L.map(fmt).join(' + ')} = ${fmt(L[0] + L[1] + L[2])}`, C.violet]);
    if (nudged === i) {
      const a2 = knob === 's' ? st + 0.1 : st, m2 = knob === 'm' ? mr + 0.1 : mr, before = mi * mi, after = miss(i, a2, m2) ** 2, r = v => Math.round(v * 10000) / 10000;
      lines.push(`nudge: ${fmt(r(before))} → ${fmt(r(after))}`, [`change ÷ 0.1 = ${fmt(r((after - before) / 0.1))}`, C.green]);
    }
    if (knob === 's' && seen.size === 3 || knob === 'm' && checked) lines.push([`total for the loss = ${[0, 1, 2].map(j => fmt(rate(j))).join(' + ')} = ${fmt(total())}`, C.green]);
    if (knob === 'm' && checked) lines.push([pred === total() ? `your ${pred}: right!` : `your ${pred}: not quite`, pred === total() ? C.green : C.pink]);
    fbox(box, lines);
    predLabel.textContent = String(pred);
    note.textContent = trap ? 'Adding the link rates is the trap: inside one chain the rates multiply.'
      : 'Link three: the rate of a squared miss is 2 × the miss. Working backward from the loss to each knob is backpropagation.';
    chal.update({ nudged, knob, seen: seen.size, checked, pred, total: total(), trap, sel, lesson: lesson() });
  }
  draw();
}
