// 12.2.6 Try it: cyclic features.
// Two months on a number line and on a clock. The learner moves month A and month B and compares
// the steps on the line with the straight distance on the circle (across = sin, up = cos of month x 30°).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  let m = { A: 3, B: 6 }, sel = 'A', hide = false;

  const svg = s('svg', { viewBox: '0 0 700 440' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selBtns = { A: btn('Tap moves A', () => { sel = 'A'; draw(); }), B: btn('Tap moves B', () => { sel = 'B'; draw(); }) };
  const hideBtn = btn('Hide the across number', () => { hide = !hide; draw(); });
  const step = (k, d) => { m[k] = (m[k] + d + 11) % 12 + 1; draw(); };
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: months on a circle'),
    h('p', { class: 'sub' }, 'Pick two months, A (cyan) and B (pink). Tap the line or the clock, or use the buttons. Compare the steps on the line with the distance on the circle.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('A −1', () => step('A', -1)), btn('A +1', () => step('A', 1)), btn('B −1', () => step('B', -1)), btn('B +1', () => step('B', 1))),
        h('div', { class: 'sim-row' }, selBtns.A, selBtns.B, hideBtn),
        h('div', { class: 'sim-row' },
          btn('New months (random)', () => { m.A = rnd(1, 12); do { m.B = rnd(1, 12); } while (m.B === m.A); draw(); }),
          btn('Start again', () => { m = { A: 3, B: 6 }; sel = 'A'; hide = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Set A to December and B to January. Compare the line and the circle.',
      check: q => (q.a === 12 && q.b === 1) || (q.a === 1 && q.b === 12), why: '11 steps apart on the line, but only about 0.52 apart on the circle: they are neighbours.' },
    { text: 'Put the two months on opposite sides of the circle.',
      check: q => Math.abs(q.d - 2) < 1e-9, why: 'Six months apart gives a distance of 2, the longest line across the circle, like December and June.' },
    { text: 'Find two different months with the same up number.',
      check: q => q.a !== q.b && Math.abs(q.ua - q.ub) < 1e-9, why: 'Like January and November (up ≈ 0.87). Only the across number tells them apart, so keep both numbers.' },
  ]);

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.15 : 1;
  const LX0 = 30, LX1 = VW - 30, LY = 50, R = NARROW ? 118 : 140, CX = VW / 2, CY = NARROW ? 275 : 270, VH = CY + R + 44;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const lx = k => LX0 + (LX1 - LX0) * (k - 1) / 11;
  const ang = k => k * 30 * Math.PI / 180;
  const across = k => Math.sin(ang(k)), up = k => Math.cos(ang(k));
  const pt = (k, r = R) => [CX + r * across(k), CY - r * up(k)];
  const r2 = x => (Math.abs(x) < 5e-3 ? 0 : x).toFixed(2);

  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e);
    if (p.y < LY + 40) m[sel] = Math.max(1, Math.min(12, Math.round((p.x - LX0) / (LX1 - LX0) * 11) + 1));
    else { let a = Math.atan2(p.x - CX, CY - p.y) * 180 / Math.PI; if (a <= 0) a += 360; m[sel] = (Math.round(a / 30) + 11) % 12 + 1; }
    draw();
  });

  function draw() {
    const k = [], a = m.A, b = m.B, fs = 13 * F;
    // number line
    k.push(s('line', { x1: LX0, x2: LX1, y1: LY, y2: LY, stroke: C.muted, 'stroke-width': 2 }));
    for (let i = 1; i <= 12; i++) k.push(s('line', { x1: lx(i), x2: lx(i), y1: LY - 6, y2: LY + 6, stroke: C.muted }),
      s('text', { x: lx(i), y: LY + 24, fill: C.muted, 'font-size': fs, 'text-anchor': 'middle', 'font-family': 'Consolas' }, i));
    k.push(s('line', { x1: lx(a), x2: lx(b), y1: LY - 16, y2: LY - 16, stroke: C.amber, 'stroke-width': 3 }),
      s('text', { x: (lx(a) + lx(b)) / 2, y: LY - 24, fill: C.amber, 'font-size': 14 * F, 'font-weight': 700, 'text-anchor': 'middle' }, `${Math.abs(a - b)} steps`));
    [['A', a, C.cyan], ['B', b, C.pink]].forEach(([n, v, c]) => k.push(s('circle', { cx: lx(v), cy: LY, r: 8, fill: c, stroke: sel === n ? C.ink : 'none', 'stroke-width': 2 })));
    // circle with axes
    k.push(s('circle', { cx: CX, cy: CY, r: R, fill: 'none', stroke: C.line, 'stroke-width': 2 }),
      s('line', { x1: CX - R - 8, x2: CX + R + 8, y1: CY, y2: CY, stroke: '#3a4a72' }),
      s('line', { x1: CX, x2: CX, y1: CY - R - 8, y2: CY + R + 8, stroke: '#3a4a72' }));
    for (let i = 1; i <= 12; i++) {
      const [x, y] = pt(i, R + 22 * F);
      k.push(s('circle', { cx: pt(i)[0], cy: pt(i)[1], r: 3, fill: C.muted }),
        s('text', { x, y: y + 5, fill: C.muted, 'font-size': fs, 'text-anchor': 'middle' }, MON[i - 1]));
    }
    const [ax, ay] = pt(a), [bx, by] = pt(b);
    k.push(s('line', { x1: ax, y1: CY, x2: ax, y2: ay, stroke: C.cyan, 'stroke-dasharray': '4 4' }),
      s('line', { x1: CX, y1: ay, x2: ax, y2: ay, stroke: C.cyan, 'stroke-dasharray': '4 4', opacity: hide ? 0 : 1 }),
      s('line', { x1: ax, y1: ay, x2: bx, y2: by, stroke: C.amber, 'stroke-width': 3 }),
      s('circle', { cx: ax, cy: ay, r: 9, fill: C.cyan, stroke: sel === 'A' ? C.ink : 'none', 'stroke-width': 2 }),
      s('circle', { cx: bx, cy: by, r: 9, fill: C.pink, stroke: sel === 'B' ? C.ink : 'none', 'stroke-width': 2 }));
    svg.replaceChildren(...k);

    const d = Math.hypot(across(a) - across(b), up(a) - up(b));
    const row = (n, v, c) => [`${n} ${MON[v - 1]}: angle ${v * 30}°, ${hide ? '' : `across ${r2(across(v))}, `}up ${r2(up(v))}`, c];
    fbox(box, [row('A', a, C.cyan), row('B', b, C.pink),
      `line:   ${a} and ${b} are ${Math.abs(a - b)} steps apart`,
      [hide ? `up only: ${r2(up(a))} and ${r2(up(b))}` : `circle: distance = ${r2(d)}`, C.amber],
      ['angle = month × 30°, across = sin, up = cos', C.muted]]);
    note.textContent = hide && a !== b && Math.abs(up(a) - up(b)) < 1e-9
      ? `With only the up number, ${FULL[a - 1]} and ${FULL[b - 1]} look the same. The across number tells them apart.`
      : Math.abs(a - b) > 6 ? 'The line puts these months far apart, but on the circle they are close: the year repeats.'
        : 'On the circle, neighbouring months stay close, even across the end of the year.';
    for (const [n, bt] of Object.entries(selBtns)) bt.className = 'sim-btn ' + (n === sel ? 'go' : '');
    hideBtn.textContent = hide ? 'Show the across number' : 'Hide the across number';
    chal.update({ a, b, d, ua: up(a), ub: up(b) });
  }
  draw();
  return () => {};
}
