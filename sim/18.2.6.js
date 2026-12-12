// 18.2.6 Try it: mode collapse. Three generators make pottery: collapsed (one bowl), balanced (all four shapes),
// and "many bowls" (different bowls, never a vase). Count designs and families, and test batches of 4 by chance.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const fmt = x => { const v = Math.round(x * 1e4) / 1e4; return (v < 0 ? '−' : '') + String(Math.abs(v)); };
  const ORIG = [[1, 3, 4], [2, 3, 5], [1, 3, 2], [2, 4, 1]];
  const BOWLS = [[1, 3, 4], [2, 3, 5], [1, 3, 5], [2, 3, 4]];
  const GENS = { collapsed: 'Collapsed generator', balanced: 'Balanced generator', bowls: 'Many-bowls generator' };
  const isBowl = m => m[2] > m[1];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  let gen = 'collapsed', last4 = [], all = 0, bowls = 0, batches = 0, same = 0;

  const svg = s('svg', { viewBox: '0 0 500 420' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const genBtns = Object.entries(GENS).map(([key, label]) => { const b = btn(label, () => { gen = key; last4 = []; all = bowls = batches = same = 0; draw(); }); b.dataset.key = key; return b; });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: spot mode collapse'),
    h('p', { class: 'sub' }, 'Choose a generator and make shapes. Look at each shape, then at the variety: how many different designs, and how many shape families?'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...genBtns),
        h('div', { class: 'sim-row' },
          btn('Make 4 shapes', () => { last4 = [0, 1, 2, 3].map(make); draw(); }, 'go'),
          btn('Make 100 more', () => { for (let i = 0; i < 100; i++) make(); draw(); }),
          btn('Run 1000 batches of 4', () => { for (let b = 0; b < 1000; b++) { const f = [0, 1, 2, 3].map(() => isBowl(make())); batches++; if (f.every(x => x) || f.every(x => !x)) same++; } draw(); }),
          btn('Reset', () => { last4 = []; all = bowls = batches = same = 0; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function make() {
    const m = gen === 'collapsed' ? ORIG[0] : gen === 'balanced' ? pick(ORIG) : pick(BOWLS);
    all++; if (isBowl(m)) bowls++; return m;
  }
  const designs = a => new Set(a.map(m => m.join())).size, families = a => new Set(a.map(isBowl)).size;

  const chal = challenges(ch, [
    { text: 'With the collapsed generator, make 4 shapes. How many different designs do you get?', check: st => st.gen === 'collapsed' && st.n4 === 4,
      why: 'Only 1 design and 1 family. Each bowl looks good alone, but the vase family is lost: mode collapse.' },
    { text: 'Switch to the balanced generator and make 4 shapes with both families.', check: st => st.gen === 'balanced' && st.n4 === 4 && st.fam === 2,
      why: 'Both modes are there: bowls and vases, as in the original collection.' },
    { text: 'With the balanced generator, run 1000 batches of 4. How often are all four from one family?', check: st => st.gen === 'balanced' && st.batches >= 1000,
      why: 'About 12.5%: 1/16 for four bowls plus 1/16 for four vases = 2/16. A small sample can mislead.' },
    { text: 'Find a generator that makes 3 or more different designs in 4 shapes, but no vase.', check: st => st.n4 === 4 && st.des >= 3 && st.fam === 1,
      why: 'Many different bowls, still no vase. Counting designs is not enough: check the families too.' },
  ]);

  const T = (x, y, str, col, size = 15, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);
  const pot = (m, cx, by, col) => { const u = 8, dy = 22, R = m.map((v, i) => `${cx + v * u},${by - i * dy}`), Lf = m.map((v, i) => `${cx - v * u},${by - i * dy}`).reverse();
    return s('polygon', { points: [...R, ...Lf].join(' '), fill: col, 'fill-opacity': 0.15, stroke: col, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }); };
  const node = (x, y, label, col, rad = 17) => [s('circle', { cx: x, cy: y, r: rad, fill: C.card, stroke: col, 'stroke-width': 2.5 }), T(x, y + 5, label, C.ink, 14, 'middle', true)];

  function draw() {
    const k = [], shown = last4.length ? last4[last4.length - 1] : null;
    // generator network: z -> 3 hidden -> 3 outputs
    const Lr = [[[60, 70]], [[170, 30], [170, 70], [170, 110]], [[280, 30], [280, 70], [280, 110]]];
    for (let l = 0; l < 2; l++) Lr[l].forEach((a, i) => Lr[l + 1].forEach((b, j) => k.push(s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: (i + j) % 2 ? C.pink : C.cyan, 'stroke-width': 1.5, 'stroke-opacity': 0.6 }))));
    k.push(...node(...Lr[0][0], 'z', C.violet, 20), ...Lr[1].flatMap(p => node(...p, '', C.muted, 13)));
    ['bottom', 'middle', 'rim'].forEach((nm, i) => k.push(...node(...Lr[2][i], shown ? String(shown[i]) : '', C.amber), T(306, Lr[2][i][1] + 5, nm, C.muted, 14, 'start')));
    k.push(T(60, 112, 'latent', C.violet, 14), T(430, 60, GENS[gen].split(' ')[0], C.amber, 15, 'middle', true), T(430, 82, 'generator', C.amber, 15, 'middle', true));
    // original collection and the last 4 generated shapes
    const xs = [150, 235, 320, 405];
    k.push(T(10, 205, 'original', C.muted, 14, 'start'), T(10, 318, 'generated', C.muted, 14, 'start'));
    ORIG.forEach((m, i) => k.push(pot(m, xs[i], 230, isBowl(m) ? C.cyan : C.pink)));
    last4.forEach((m, i) => k.push(pot(m, xs[i], 345, isBowl(m) ? C.cyan : C.pink)));
    if (!last4.length) k.push(T(277, 318, 'press “Make 4 shapes”', C.muted, 14));
    k.push(T(277, 158, 'bowls in blue, vases in pink', C.muted, 14));
    // share of bowls over all generated shapes
    const BX0 = 120, BX1 = 480, share = all ? bowls / all : 0.5;
    k.push(T(10, 397, 'all made', C.muted, 14, 'start'),
      s('rect', { x: BX0, y: 377, width: share * (BX1 - BX0), height: 28, fill: C.cyan, 'fill-opacity': all ? 0.75 : 0.2 }),
      s('rect', { x: BX0 + share * (BX1 - BX0), y: 377, width: (1 - share) * (BX1 - BX0), height: 28, fill: C.pink, 'fill-opacity': all ? 0.6 : 0.2 }),
      s('line', { x1: (BX0 + BX1) / 2, x2: (BX0 + BX1) / 2, y1: 370, y2: 412, stroke: C.ink, 'stroke-dasharray': '4 4' }));
    svg.replaceChildren(...k);

    const p = x => fmt(Math.round(x * 1000) / 10) + '%';
    const lines = [last4.length ? `last 4: ${designs(last4)} design(s), ${families(last4)} family(ies)` : 'last 4: none yet', ['original: 4 designs, 2 families', C.muted]];
    if (all) lines.push(`all made: ${all}`, [`  bowls ${p(bowls / all)}  vases ${p(1 - bowls / all)}`, C.cyan]);
    if (batches) lines.push([`batches all one family: ${same} of ${batches} = ${p(same / batches)}`, C.amber], ['balanced chance: 2/16 = 12.5%', C.muted]);
    fbox(box, lines);
    genBtns.forEach(b => { b.className = 'sim-btn ' + (b.dataset.key === gen ? 'go' : 'ghost'); });
    note.textContent = gen === 'collapsed' ? 'Every latent value gives the same bowl: good quality, no variety.'
      : gen === 'bowls' ? 'Different designs, but one family only. The vase mode is missing.'
      : 'Both families appear about equally often, like the original collection.';
    chal.update({ gen, n4: last4.length, des: designs(last4), fam: families(last4), batches });
  }
  draw();
}
