// 17.2.6 Try it: starting weights shrink, keep or grow the gap between two pictures.
// Card 0 gives the first neuron 0, card 1 gives 4. Each link multiplies by its weight: new = incoming × weight.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, fmt, challenges } = kit;
  const r = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;
  const short = v => v >= 10000 ? Math.round(v / 1000) + 'k' : v >= 100 ? String(Math.round(v)) : v < 0.01 && v > 0 ? '≈0' : fmt(r(v, 2));
  let links = 2, same = true, ws = [], randomTries = 0;
  const svg = s('svg', { viewBox: '0 0 480 420' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const wIn = h('input', { type: 'range', min: 0.25, max: 3, step: 0.25, value: 1, 'aria-label': 'Weight on every link' });
  const wOut = h('output', {}, '1');
  wIn.oninput = () => { same = true; wOut.textContent = wIn.value; draw(); };
  const linksOut = pill('', C.violet);

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: weight initialization'),
    h('p', { class: 'sub' }, 'Follow one path through the network. The picture of zero starts at 0, the picture of one starts at 4. Choose the starting weight and the number of links, and watch the gap between the two pictures.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('label', {}, 'Weight on every link ', wIn, ' ', wOut)),
        h('div', { class: 'sim-row' }, btn('− link', () => { if (links > 1) { links--; draw(); } }), btn('+ link', () => { if (links < 8) { links++; draw(); } }), linksOut),
        h('div', { class: 'sim-row' }, btn('Random weights (0.5 to 2)', () => { same = false; randomTries++; ws = Array.from({ length: 8 }, () => rnd(2, 8) / 4); draw(); }, 'go'),
          btn('Back to one weight', () => { same = true; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With weight 0.5 and 2 links, what gap reaches the end?', check: st => st.same && st.w === 0.5 && st.links === 2,
      why: '4 × 0.5 = 2, then 2 × 0.5 = 1: each link cuts the gap in half.' },
    { text: 'With weight 2, add links until the gap is at least 64.', check: st => st.same && st.w === 2 && st.gap >= 64,
      why: '4 → 8 → 16 → 32 → 64: four links that each double the gap.' },
    { text: 'Find the weight that keeps the gap at 4 after 8 links.', check: st => st.same && st.w === 1 && st.links === 8,
      why: 'Times 1 changes nothing, so the gap stays 4. But real networks still need different random weights, or every neuron learns the same thing.' },
    { text: 'Press "Random weights" a few times with 8 links. Does the final gap stay near 4?', check: st => !st.same && st.links === 8 && st.tries >= 3,
      why: 'Not always: with many links even moderate random weights can shrink or grow the gap a lot, so the range of sizes must be chosen carefully.' },
  ]);

  const T_ = (x, y, str, col, size = 15, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);
  function draw() {
    const w = +wIn.value, wl = i => same ? w : ws[i];
    const acts = [4]; for (let i = 0; i < links; i++) acts.push(acts[i] * wl(i));
    const k = [], X0 = 40, X1 = 440, colX = i => X0 + (X1 - X0) * i / links, ys = [50, 105, 160];
    // network: columns of 3 neurons, path along the middle row
    for (let i = 0; i < links; i++) for (const a of ys) for (const b of ys) {
      const path = a === 105 && b === 105;
      k.push(s('line', { x1: colX(i), y1: a, x2: colX(i + 1), y2: b, stroke: path ? C.amber : (a + b) % 2 ? C.pink : C.cyan, 'stroke-width': path ? 2 + Math.min(5, wl(i) * 1.5) : 1, 'stroke-opacity': path ? 1 : 0.3 }));
    }
    for (let i = 0; i <= links; i++) for (const y of ys) k.push(s('circle', { cx: colX(i), cy: y, r: y === 105 ? 17 : 10, fill: C.card, stroke: y === 105 ? C.amber : C.cyan, 'stroke-width': 2 }));
    for (let i = 0; i < links; i++) if (links <= 5 || !same) k.push(T_((colX(i) + colX(i + 1)) / 2, 92, '×' + fmt(wl(i)), C.amber, 14));
    if (same && links > 5) k.push(T_(240, 22, `every link × ${fmt(w)}`, C.amber, 15));
    k.push(T_(colX(0), 196, 'layer 1', C.muted, 14, 'start'), T_(colX(links), 196, `layer ${links + 1}`, C.muted, 14, 'end'));
    // gap bars, one per layer
    const B0 = 240, B1 = 370, top = Math.max(...acts), bw = Math.min(40, (X1 - X0) / (links + 1) * 0.6);
    k.push(T_(X0 - 20, 222, 'Gap between the two pictures at each layer', C.ink, 15, 'start'), s('line', { x1: X0 - 20, x2: X1 + 20, y1: B1, y2: B1, stroke: C.muted }));
    acts.forEach((v, i) => {
      const hh = v / top * (B1 - B0 - 20), x = colX(i);
      k.push(s('rect', { x: x - bw / 2, y: B1 - hh, width: bw, height: Math.max(0.5, hh), rx: 3, fill: v > 64 ? C.pink : v < 0.5 ? C.violet : C.cyan, 'fill-opacity': .85 }),
        T_(x, B1 - hh - 6, short(v), C.ink, 14), T_(x, B1 + 20, i + 1, C.muted, 14));
    });
    k.push(T_(240, 412, 'layer', C.muted, 14));
    svg.replaceChildren(...k);

    const gap = acts.at(-1);
    linksOut.textContent = `${links} link${links > 1 ? 's' : ''}`;
    const lines = ['new activation = incoming × weight', '', 'picture of zero: 0 at every layer', ['picture of one:', C.cyan]];
    const chain = acts.map(short).join(' → ');
    lines.push([chain.length <= 46 ? chain : `4 → … → ${short(gap)}`, C.cyan]);
    if (same) lines.push(`gap = 4 × ${fmt(w)}^${links} = ${short(gap)}`);
    lines.push([`final gap = ${short(gap)}`, C.amber]);
    fbox(box, lines);
    note.textContent = gap < 0.5 ? 'The gap has almost disappeared: the network can hardly tell the two pictures apart.'
      : gap > 64 ? 'The numbers are growing very large, which makes training hard to control.'
      : 'A useful start keeps the gap at a sensible size as it travels through the layers.';
    chal.update({ same, w, links, gap, tries: randomTries });
  }
  draw();
}
