// 8.2.2 Try it: confounding.
// Central and Hill, 8 commuters each; ring = pass. Change how many get a pass at each workplace.
// The whole-city gap moves with the mix, while the gap inside each workplace stays the same.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 470;
  const START = { cp: 25, cn: 30, hp: 45, hn: 50 };
  let t = { ...START }, p = [6, 2], view = 'city', sawWithin = false, newData = 0;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: a shared cause in the mix'),
    h('p', { class: 'sub' }, 'Each dot is a commuter; a ring means a pass. The number is their trip in minutes. Change how many people get a pass at each workplace.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Central −1 pass', () => setP(0, -1)), btn('Central +1 pass', () => setP(0, 1)),
          btn('Hill −1 pass', () => setP(1, -1)), btn('Hill +1 pass', () => setP(1, 1))),
        h('div', { class: 'sim-row' }, btn('Whole city', () => { view = 'city'; draw(); }), btn('Within each workplace', () => { view = 'within'; sawWithin = true; draw(); }, 'go'),
          btn('New data', () => { const d = rnd(3, 8), cp = rnd(18, 28), hp = rnd(38, 48); t = { cp, cn: cp + d, hp, hn: hp + d }; newData++; draw(); }),
          btn('Back to the lesson', () => { t = { ...START }; p = [6, 2]; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const calc = () => {
    const passTot = p[0] * t.cp + p[1] * t.hp, noTot = (8 - p[0]) * t.cn + (8 - p[1]) * t.hn;
    const np = p[0] + p[1], nn = 16 - np;
    return { passTot, noTot, np, nn, pa: passTot / np, na: noTot / nn, city: passTot / np - noTot / nn, gc: t.cp - t.cn, gh: t.hp - t.hn };
  };
  const isStart = () => t.cp === 25 && t.cn === 30 && t.hp === 45 && t.hn === 50;
  const chal = challenges(ch, [
    { text: 'Look within each workplace. What is the gap at Central?',
      check: x => x.sawWithin, why: 'With the lesson’s times: Central 25 − 30 = −5 and Hill 45 − 50 = −5. Inside one workplace the pass group is 5 minutes faster.' },
    { text: 'Keep the lesson’s times and make the whole-city gap bigger than 15 minutes, leaving both workplace gaps alone.',
      check: x => x.start && x.city < -15, why: 'Pile even more passes into Central: the mix gets more uneven, the city gap grows, and the workplace gaps never moved.' },
    { text: 'Make the whole-city gap equal to the gap inside each workplace.',
      check: x => Math.abs(x.city - x.gc) < 1e-9 && x.gc === x.gh, why: 'Give both workplaces the same number of passes: then workplace cannot tilt the comparison.' },
    { text: 'Tap New data and make the pass counts at the two workplaces different. Compare the gaps.',
      check: x => x.newData > 0 && Math.abs(x.city - x.gc) > 1e-9, why: 'Yes: whenever one workplace has more passes and longer or shorter trips, its influence mixes into the city gap.' },
  ]);

  function setP(i, d) { p[i] = Math.max(1, Math.min(7, p[i] + d)); draw(); }

  function draw() {
    const k = [], c = calc(), mono = { 'font-family': 'Consolas' };
    const x0 = NARROW ? 88 : 120, gap = (VW - x0 - 14) / 8;
    [['Central', 0, t.cp, t.cn], ['Hill', 1, t.hp, t.hn]].forEach(([nm, r, tp, tn]) => {
      const y = 36 + r * 62;
      k.push(s('text', { x: 14, y: y + 5, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700 }, nm));
      for (let i = 0; i < 8; i++) {
        const cx = x0 + gap * (i + 0.5), pass = i < p[r];
        k.push(s('circle', { cx, cy: y, r: NARROW ? 15 : 18, fill: r ? C.violet : C.cyan, 'fill-opacity': .85 }),
          s('text', { x: cx, y: y + 5, fill: C.bg, 'font-size': 13 * F, 'font-weight': 700, 'text-anchor': 'middle', ...mono }, pass ? tp : tn));
        if (pass) k.push(s('circle', { cx, cy: y, r: NARROW ? 19 : 23, fill: 'none', stroke: C.amber, 'stroke-width': 3 }));
      }
    });
    // bars
    const X = NARROW ? 150 : 200, sc = (VW - X - 60) / 60;
    const bars = view === 'city'
      ? [['Pass line', c.pa, C.amber], ['No-pass line', c.na, C.muted]]
      : [['Central, pass', t.cp, C.amber], ['Central, none', t.cn, C.muted], ['Hill, pass', t.hp, C.amber], ['Hill, none', t.hn, C.muted]];
    k.push(s('text', { x: 14, y: 168, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700 }, view === 'city' ? 'Whole city: average minutes' : 'Within each workplace: average minutes'));
    bars.forEach(([lab, v, col], i) => {
      const y = 200 + i * (view === 'city' ? 60 : 48) + (view === 'within' && i >= 2 ? 14 : 0);
      k.push(s('text', { x: 14, y: y + 6, fill: col === C.amber ? C.amber : C.ink, 'font-size': 14 * F }, lab),
        s('rect', { x: X, y: y - 14, width: v * sc, height: 28, rx: 4, fill: col, 'fill-opacity': .8 }),
        s('text', { x: X + v * sc + 8, y: y + 6, fill: C.ink, 'font-size': 15 * F, 'font-weight': 700, ...mono }, fmt(Math.round(v * 100) / 100)));
    });
    const gy = view === 'city' ? 340 : 420;
    const gtxt = view === 'city' ? `gap ${fmt(Math.round(c.city * 100) / 100)} min` : `gaps ${fmt(c.gc)} and ${fmt(c.gh)} min`;
    k.push(s('text', { x: X, y: gy, fill: C.amber, 'font-size': 17 * F, 'font-weight': 700, ...mono }, gtxt));
    svg.replaceChildren(...k);
    fbox(box, [`pass:    (${p[0]}×${t.cp} + ${p[1]}×${t.hp}) ÷ ${c.np} = ${fmt(Math.round(c.pa * 100) / 100)}`,
      `no pass: (${8 - p[0]}×${t.cn} + ${8 - p[1]}×${t.hn}) ÷ ${c.nn} = ${fmt(Math.round(c.na * 100) / 100)}`,
      [`whole city gap = ${fmt(Math.round(c.city * 100) / 100)}`, C.amber],
      [`Central: ${t.cp} − ${t.cn} = ${fmt(c.gc)}`, C.green], [`Hill:    ${t.hp} − ${t.hn} = ${fmt(c.gh)}`, C.green],
      ['gap = pass average − no-pass average; a negative gap means the pass group is faster', C.muted]]);
    const extra = Math.round((c.city - c.gc) * 100) / 100;
    note.textContent = extra === 0 ? 'The mixes match, so the city gap equals the gap inside each workplace.'
      : `Mixing the workplaces shifts the city gap by ${fmt(Math.abs(extra))} minutes ${extra < 0 ? 'in favour of' : 'against'} the pass group. That shift comes from where people work, not from the pass: workplace is the confounder.`;
    chal.update({ sawWithin, start: isStart(), city: c.city, gc: c.gc, gh: c.gh, newData });
  }
  draw();
}
