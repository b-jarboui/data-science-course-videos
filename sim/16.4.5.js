// 16.4.5 Try it: ordinary kriging with the two nearest sensors B and C and a straight-line model
// (1 squared degree per 50 m). Move the spot between them and change their readings.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  let tB = 18, tC = 22, spot = 160, movedEq = false;
  const POS = { A: 0, B: 100, C: 300, D: 400 };

  const svg = s('svg', { viewBox: '0 0 480 280', role: 'img', 'aria-label': 'Spot between sensors B and C' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const sp = h('input', { type: 'range', min: 100, max: 300, step: 10, value: spot, 'aria-label': 'Spot position in meters east', oninput: () => { spot = +sp.value; movedEq = tB === tC; draw(); } });
  const spOut = h('span');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: kriging between two sensors'),
    h('p', { class: 'sub' }, 'Slide the spot between sensors B and C. Kriging gives each sensor a weight; the weights add up to one whole share.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('label', {}, 'Spot ', sp, ' ', spOut)),
        h('div', { class: 'sim-row' }, btn('B −1 °C', () => { tB = Math.max(10, tB - 1); movedEq = false; draw(); }), btn('B +1 °C', () => { tB = Math.min(30, tB + 1); movedEq = false; draw(); }),
          btn('C −1 °C', () => { tC = Math.max(10, tC - 1); movedEq = false; draw(); }), btn('C +1 °C', () => { tC = Math.min(30, tC + 1); movedEq = false; draw(); })),
        h('div', { class: 'sim-row' },
          btn('New readings (random)', () => { tB = rnd(14, 26); tC = rnd(14, 26); movedEq = false; draw(); }, 'go'),
          btn('Start again', () => { tB = 18; tC = 22; spot = 160; sp.value = 160; movedEq = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const r2 = x => Math.round(x * 100) / 100;
  function calc() {
    const gB = (spot - 100) / 50, gC = (300 - spot) / 50, gBC = 4;
    const wB = r2(gC / gBC), wC = r2(gB / gBC);
    return { gB, gC, gBC, wB, wC, cB: r2(tB * wB), cC: r2(tC * wC), est: r2(tB * wB + tC * wC) };
  }
  const chal = challenges(ch, [
    { text: 'With readings 18 and 22, move the spot halfway between B and C.', check: st => st.spot === 200 && st.tB === 18 && st.tC === 22,
      why: 'Both weights become 0.5, so the estimate is 18 × 0.5 + 22 × 0.5 = 20 °C.' },
    { text: 'Move the spot so that B’s weight is 0.9.', check: st => st.wB === 0.9,
      why: 'At 120 m the spot is 20 m from B and 180 m from C: 3.6 ÷ 4 = 0.9. The closer sensor gets the larger share.' },
    { text: 'Give B and C the same reading, then move the spot. What happens to the estimate?',
      check: st => st.movedEq && st.tB === st.tC,
      why: 'It stays the same: two equal readings combined with weights that add to one give that same reading.' },
  ]);

  const T = (x, y, txt, fill, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, txt);
  const X = e => 40 + e;

  function draw() {
    const R = calc(), k = [], readings = { A: 18, B: tB, C: tC, D: 22 };
    k.push(s('line', { x1: X(0) - 16, x2: X(400) + 16, y1: 60, y2: 60, stroke: '#3b4a75', 'stroke-width': 8, 'stroke-linecap': 'round' }));
    Object.entries(POS).forEach(([n, e]) => {
      const used = n === 'B' || n === 'C', col = n === 'B' ? C.cyan : n === 'C' ? C.pink : C.muted;
      k.push(s('circle', { cx: X(e), cy: 60, r: 14, fill: col, 'fill-opacity': used ? 1 : .5 }), T(X(e), 65, n, '#06202a', 15, 'middle', 700),
        T(X(e), 32, `${readings[n]}°C`, used ? C.ink : C.muted, 14));
    });
    k.push(s('path', { d: `M${X(spot)},48 l10,12 l-10,12 l-10,-12 z`, fill: C.amber }),
      T(Math.min(Math.max(X(spot), 90), 390), 98, `spot ${spot} m: ${fmt(R.est)} °C`, C.amber, 15, 'middle', 700));
    // model lengths between B and C
    k.push(T(240, 124, 'model values (°C²): bar of length 4 from B to C', C.muted, 14),
      s('rect', { x: X(100), y: 134, width: spot - 100, height: 14, fill: C.cyan, 'fill-opacity': .6 }),
      s('rect', { x: X(spot), y: 134, width: 300 - spot, height: 14, fill: C.pink, 'fill-opacity': .6 }),
      T(X(100) - 6, 146, fmt(R.gB), C.cyan, 14, 'end', 700), T(X(300) + 6, 146, fmt(R.gC), C.pink, 14, 'start', 700));
    // share bar
    const W = 400;
    k.push(T(240, 186, 'one whole share', C.muted, 14),
      s('rect', { x: 40, y: 196, width: W * R.wB, height: 28, rx: 4, fill: C.cyan }),
      s('rect', { x: 40 + W * R.wB, y: 196, width: W * R.wC, height: 28, rx: 4, fill: C.pink }),
      T(40, 250, `B weight ${fmt(R.wB)}`, C.cyan, 15, 'start', 700), T(440, 250, `C weight ${fmt(R.wC)}`, C.pink, 15, 'end', 700),
      T(240, 274, 'Each weight = the opposite length ÷ 4', C.muted, 14));
    svg.replaceChildren(...k);
    spOut.textContent = `${spot} m`;
    fbox(box, [`model: distance ÷ 50`, `B to spot: ${spot - 100} ÷ 50 = ${fmt(R.gB)}`, `C to spot: ${300 - spot} ÷ 50 = ${fmt(R.gC)}`, 'B to C:    200 ÷ 50 = 4',
      [`wB = ${fmt(R.gC)} ÷ 4 = ${fmt(R.wB)}   wC = ${fmt(R.gB)} ÷ 4 = ${fmt(R.wC)}`, C.cyan],
      `${tB} × ${fmt(R.wB)} = ${fmt(R.cB)}   ${tC} × ${fmt(R.wC)} = ${fmt(R.cC)}`,
      [`estimate = ${fmt(R.cB)} + ${fmt(R.cC)} = ${fmt(R.est)} °C`, C.amber]]);
    note.textContent = 'This shortcut works for a straight-line model with the spot between two sensors. If the model does not describe the data, the estimate may be poor.';
    chal.update({ spot, tB, tC, wB: R.wB, movedEq });
  }
  draw();
}
