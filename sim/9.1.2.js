// 9.1.2 Try it: dot products.
// A points rule: weight per area chunk and weight per year of age. Each apartment's score = area × area weight + age × age weight.
// The ledger walks the chosen apartment's two contributions; the bars compare all three scores.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 400;
  const COL = { A: C.cyan, B: C.amber, C: C.violet };
  const LESSON = [{ id: 'A', v: [3, 14] }, { id: 'B', v: [6, 2] }, { id: 'C', v: [9, 14] }];
  let apts = LESSON.map(a => ({ id: a.id, v: a.v.slice() })), w = [2, -1], sel = 0, newData = 0;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const wl = [h('span', { class: 'sim-note', style: { margin: 0 } }), h('span', { class: 'sim-note', style: { margin: 0 } })];
  const sl = [0, 1].map(i => h('input', { type: 'range', min: -3, max: 3, step: 0.5, value: w[i], style: { flex: '1 1 10rem' }, oninput: e => { w[i] = +e.target.value; draw(); } }));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: match, multiply, add'),
    h('p', { class: 'sub' }, 'Set the points per area chunk and per year of age. Pick an apartment to walk its points ledger.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Area weight'), sl[0], wl[0]),
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Age weight'), sl[1], wl[1]),
        h('div', { class: 'sim-row' }, btn('Ledger: A', () => { sel = 0; draw(); }), btn('Ledger: B', () => { sel = 1; draw(); }), btn('Ledger: C', () => { sel = 2; draw(); })),
        h('div', { class: 'sim-row' }, btn('New data', () => { apts = apts.map(a => ({ id: a.id, v: [rnd(1, 11), rnd(0, 16)] })); newData++; draw(); }),
          btn('Back to the lesson', () => { apts = LESSON.map(a => ({ id: a.id, v: a.v.slice() })); w = [2, -1]; sl[0].value = 2; sl[1].value = -1; draw(); }, 'go'))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const score = a => a.v[0] * w[0] + a.v[1] * w[1];
  const chal = challenges(ch, [
    { text: 'With weights 2 and −1, check that B lands at 10 points.',
      check: x => x.sel === 1 && w[0] === 2 && w[1] === -1 && x.lesson, why: 'Six chunks × 2 = 12, two years × (−1) = −2, and 12 − 2 = 10.' },
    { text: 'Move a weight until C has the highest score.',
      check: x => x.sc[2] > x.sc[0] && x.sc[2] > x.sc[1], why: 'C is the roomiest, so a bigger area weight (or a softer age penalty) lifts it to the top.' },
    { text: 'With the lesson’s apartments, make B and C tie (not with both weights at 0).',
      check: x => x.lesson && x.sc[1] === x.sc[2] && (w[0] !== 0 || w[1] !== 0),
      why: 'For example weights 2 and −0.5: B = 12 − 1 = 11 and C = 18 − 7 = 11. C’s 3 extra chunks earn exactly what its 12 extra years cost.' },
    { text: 'Tap New data. Does the same rule still pick a clear winner?',
      check: x => x.newData > 0, why: 'The rule is the same for every listing: match each weight with its feature, multiply, add.' },
  ]);

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' }, a = apts[sel], c1 = a.v[0] * w[0], c2 = a.v[1] * w[1], tot = c1 + c2;
    // ledger: a number line with two steps
    const lim = Math.max(10, Math.abs(c1), Math.abs(tot), Math.abs(c2)) * 1.1, LX0 = 30, LX1 = VW - 30, ly = 92;
    const lx = v => LX0 + (v + lim) / (2 * lim) * (LX1 - LX0);
    k.push(s('text', { x: 14, y: 26, fill: COL[a.id], 'font-size': 15 * F, 'font-weight': 700 }, `Points ledger for ${a.id}`),
      s('line', { x1: LX0, x2: LX1, y1: ly, y2: ly, stroke: C.muted, 'stroke-width': 2 }),
      s('line', { x1: lx(0), x2: lx(0), y1: ly - 10, y2: ly + 10, stroke: C.ink, 'stroke-width': 2 }),
      s('text', { x: lx(0), y: ly + 30 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', ...mono }, '0'));
    const arrow = (x1, x2, y, col) => { if (Math.abs(x2 - x1) < 2) return; const d = Math.sign(x2 - x1);
      k.push(s('line', { x1, x2: x2 - d * 8, y1: y, y2: y, stroke: col, 'stroke-width': 5 }), s('path', { d: `M${x2} ${y} l${-d * 12} -8 v16 z`, fill: col })); };
    arrow(lx(0), lx(c1), ly - 22, C.cyan);
    arrow(lx(c1), lx(tot), ly - 40, C.pink);
    k.push(s('circle', { cx: lx(tot), cy: ly, r: 9, fill: COL[a.id] }),
      s('text', { x: lx(tot), y: ly + 30 * F, fill: COL[a.id], 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, Math.abs(tot) < lim * 0.15 ? '' : fmt(tot)));
    // score bars
    const by = 265, top = 170, sc = apts.map(score), m = Math.max(10, ...sc.map(Math.abs)), unit = (by - top) / m;
    k.push(s('text', { x: 14, y: 150, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700 }, 'Scores'),
      s('line', { x1: 14, x2: VW - 14, y1: by, y2: by, stroke: C.muted, 'stroke-width': 2 }));
    apts.forEach((ap, i) => {
      const cx = VW * (0.3 + i * 0.22), v = sc[i], hh = Math.abs(v) * unit, bw = NARROW ? 56 : 70;
      k.push(s('rect', { x: cx - bw / 2, y: v >= 0 ? by - hh : by, width: bw, height: Math.max(1, hh), rx: 4, fill: COL[ap.id], 'fill-opacity': i === sel ? .95 : .55 }),
        s('text', { x: cx - bw / 2 - 8, y: by + (v >= 0 ? 22 : -10), fill: COL[ap.id], 'font-size': 16 * F, 'font-weight': 700, 'text-anchor': 'end' }, ap.id),
        s('text', { x: cx, y: v >= 0 ? by - hh - 8 : by + hh + 20 * F, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, fmt(v)));
    });
    svg.replaceChildren(...k);
    fbox(box, [`${a.id} = (${a.v[0]}, ${a.v[1]})   weights = (${fmt(w[0])}, ${fmt(w[1])})`,
      [`area: ${a.v[0]} × ${fmt(w[0])} = ${fmt(c1)}`, C.cyan], [`age:  ${a.v[1]} × ${fmt(w[1])} = ${fmt(c2)}`, C.pink],
      [`score = ${fmt(c1)} + ${fmt(c2)} = ${fmt(tot)}`, C.amber]]);
    wl[0].textContent = `${fmt(w[0])} per chunk`; wl[1].textContent = `${fmt(w[1])} per year`;
    const best = apts[sc.indexOf(Math.max(...sc))].id;
    note.textContent = `Highest score under this rule: ${best}. Rent stays on the card: the rule gives weights only to area and age.`;
    const lesson = apts.every((p, i) => p.v[0] === LESSON[i].v[0] && p.v[1] === LESSON[i].v[1]);
    chal.update({ sel, sc, newData, lesson });
  }
  draw();
}
