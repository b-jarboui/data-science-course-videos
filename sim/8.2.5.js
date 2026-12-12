// 8.2.5 Try it: adjustment by standardization.
// Two trays with the same chosen mix of 16 spaces (Central and Hill). The pass tray is filled with pass averages,
// the no-pass tray with no-pass averages. A slider sets the mix; the trap fills each tray with its own group's mix.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 440 : 700, F = NARROW ? 1.2 : 1, VH = 400;
  const START = { cp: 25, cn: 30, hp: 45, hn: 50 };
  let touched = false;
  let t = { ...START }, c = 8, trap = false, newData = 0, movedAfterNew = false;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const slider = h('input', { type: 'range', min: 0, max: 16, step: 1, value: 8, style: { flex: '1 1 12rem' },
    oninput: e => { c = +e.target.value; trap = false; touched = true; if (newData) movedAfterNew = true; draw(); } });
  const mixLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the same mix in both trays'),
    h('p', { class: 'sub' }, 'Each tray has 16 spaces. A space holds its workplace’s average time: pass averages in the top tray, no-pass averages in the bottom tray.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Central spaces:'), slider, mixLabel),
        h('div', { class: 'sim-row' }, btn('Same mix: 8 and 8', () => { c = 8; slider.value = 8; trap = false; touched = true; draw(); }, 'go'),
          btn('Trap: each group’s own mix', () => { trap = true; draw(); }),
          btn('New data', () => { const cp = rnd(18, 28), hp = rnd(38, 48), g1 = rnd(2, 9); let g2; do { g2 = rnd(2, 9); } while (g2 === g1); t = { cp, cn: cp + g1, hp, hn: hp + g2 }; newData++; movedAfterNew = false; trap = false; draw(); }),
          btn('Back to the lesson', () => { t = { ...START }; c = 8; slider.value = 8; trap = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const trays = () => trap ? { pass: [6, 2], none: [2, 6] } : { pass: [c, 16 - c], none: [c, 16 - c] };
  const avgOf = (mix, a, b) => (mix[0] * a + mix[1] * b) / (mix[0] + mix[1]);
  const chal = challenges(ch, [
    { text: 'Use eight spaces for each workplace. What is the pass tray’s average?',
      check: x => !x.trap && x.c === 8 && touched, why: 'Eight spaces of 25 and eight of 45: 560 minutes ÷ 16 spaces = 35 minutes.' },
    { text: 'Give Hill more spaces in both trays. Does the gap change?',
      check: x => !x.trap && x.c < 8 && x.start, why: 'It stays at −5, because both workplaces show the same five-minute gap.' },
    { text: 'Press the trap: fill each tray with its own group’s workplace mix.',
      check: x => x.trap, why: 'The original imbalance comes back, and with it the misleading fifteen-minute gap.' },
    { text: 'Tap New data, then move the slider. Does the gap depend on the mix now?',
      check: x => x.newData > 0 && x.moved, why: 'When the two workplace gaps differ, the answer depends on whose mix you chose to describe.' },
  ]);

  function tray(k, y, mix, a, b, lab, col) {
    const n = mix[0] + mix[1], perRow = 8, cw = (VW - 40) / perRow, chh = 38;
    k.push(s('text', { x: 20, y: y - 10, fill: col, 'font-size': 15 * F, 'font-weight': 700 }, lab));
    for (let i = 0; i < n; i++) {
      const cen = i < mix[0], x = 20 + (i % perRow) * cw, yy = y + Math.floor(i / perRow) * (chh + 6);
      k.push(s('rect', { x: x + 2, y: yy, width: cw - 4, height: chh, rx: 5, fill: cen ? C.cyan : C.violet, 'fill-opacity': .78 }),
        s('text', { x: x + cw / 2, y: yy + 25, fill: C.bg, 'font-size': 14 * F, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': 'Consolas' }, cen ? a : b));
    }
  }

  function draw() {
    const k = [], m = trays(), pa = avgOf(m.pass, t.cp, t.hp), na = avgOf(m.none, t.cn, t.hn), gap = pa - na;
    tray(k, 36, m.pass, t.cp, t.hp, `Pass tray: average ${fmt(Math.round(pa * 100) / 100)}`, C.amber);
    tray(k, 190, m.none, t.cn, t.hn, `No-pass tray: average ${fmt(Math.round(na * 100) / 100)}`, C.ink);
    k.push(s('rect', { x: 20, y: 340, width: 20, height: 16, rx: 3, fill: C.cyan }), s('text', { x: 46, y: 354, fill: C.ink, 'font-size': 14 * F }, 'Central'),
      s('rect', { x: 20 + 110 * F, y: 340, width: 20, height: 16, rx: 3, fill: C.violet }), s('text', { x: 46 + 110 * F, y: 354, fill: C.ink, 'font-size': 14 * F }, 'Hill'),
      s('text', { x: VW - 20, y: 388, fill: trap ? C.pink : C.amber, 'font-size': 18 * F, 'font-weight': 700, 'text-anchor': 'end', 'font-family': 'Consolas' }, `gap ${fmt(Math.round(gap * 100) / 100)} min`));
    svg.replaceChildren(...k);
    const line = (mix, a, b) => `(${mix[0]}×${a} + ${mix[1]}×${b}) ÷ ${mix[0] + mix[1]}`;
    fbox(box, [`pass    = ${line(m.pass, t.cp, t.hp)} = ${fmt(Math.round(pa * 100) / 100)}`, `no-pass = ${line(m.none, t.cn, t.hn)} = ${fmt(Math.round(na * 100) / 100)}`,
      [`gap = ${fmt(Math.round(pa * 100) / 100)} − ${fmt(Math.round(na * 100) / 100)} = ${fmt(Math.round(gap * 100) / 100)}`, trap ? C.pink : C.amber],
      [`inside Central ${fmt(t.cp - t.cn)}, inside Hill ${fmt(t.hp - t.hn)}`, C.muted]]);
    mixLabel.textContent = `${c} Central, ${16 - c} Hill`;
    note.textContent = trap ? 'Trap: each tray uses its own group’s mix (pass: 6 Central, 2 Hill; no-pass: 2 Central, 6 Hill), so the imbalance is back.'
      : 'Standardization: both trays use the same chosen mix, so workplace cannot tilt the comparison.';
    const start = t.cp === 25 && t.cn === 30 && t.hp === 45 && t.hn === 50;
    chal.update({ trap, c, start, newData, moved: movedAfterNew });
  }
  draw();
}
