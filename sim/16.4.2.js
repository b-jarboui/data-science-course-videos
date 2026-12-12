// 16.4.2 Try it: spatial join. Drag sensors on the map; each row gets the name of the district polygon that contains it.
// Two border rules: "inside only" (the lesson) and "border counts" (first matching polygon).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const START = [{ n: 'A', e: 0, no: 100, t: 18 }, { n: 'B', e: 100, no: 100, t: 18 }, { n: 'C', e: 300, no: 100, t: 22 }, { n: 'D', e: 400, no: 100, t: 22 }];
  const POLY = [{ name: 'West', e0: -50, e1: 200, col: C.cyan }, { name: 'East', e0: 200, e1: 550, col: C.pink }]; // both north 0..200
  let sen = START.map(o => ({ ...o })), sel = 1, rule = 'inside';

  const svg = s('svg', { viewBox: '0 0 480 290', role: 'img', 'aria-label': 'Map with two districts' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const ruleB = btn('', () => { rule = rule === 'inside' ? 'border' : 'inside'; draw(); });
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: a spatial join'),
    h('p', { class: 'sub' }, 'Drag a sensor (or tap it and use the arrow buttons). The table copies the name of the district that contains each point.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('← 10 m', () => nudge(-10, 0)), btn('10 m →', () => nudge(10, 0)), btn('↑ 10 m', () => nudge(0, 10)), btn('↓ 10 m', () => nudge(0, -10))),
        h('div', { class: 'sim-row' }, selLabel),
        h('div', { class: 'sim-row' }, ruleB,
          btn('New positions (random)', () => {
            sen.forEach(o => { o.e = -999; }); sen.forEach((o, i) => { let e, no; do { e = rnd(-4, 54) * 10; no = rnd(4, 15) * 10; } while (!free(i, e, no)); o.e = e; o.no = no; }); draw();
          }, 'go'),
          btn('Start again', () => { sen = START.map(o => ({ ...o })); rule = 'inside'; sel = 1; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function district(o) {
    for (const p of POLY) {
      const inside = o.e > p.e0 && o.e < p.e1 && o.no > 0 && o.no < 200;
      const onEdge = o.e >= p.e0 && o.e <= p.e1 && o.no >= 0 && o.no <= 200 && !inside;
      if (inside || (rule === 'border' && onEdge)) return p.name;
    }
    return '';
  }
  const chal = challenges(ch, [
    { text: 'Move sensor B into East District.', check: st => st.d[1] === 'East',
      why: 'B is now inside the East polygon, so the join copies “East” into its row.' },
    { text: 'Put sensor B exactly on the border at 200 m east (with the “inside only” rule).', check: st => st.b.e === 200 && st.b.no > 0 && st.b.no < 200 && st.rule === 'inside',
      why: 'A point on the border is inside neither polygon, so we keep the row and leave the district blank.' },
    { text: 'Keep B on the border and switch the border rule. What changes?', check: st => st.b.e === 200 && st.rule === 'border' && st.d[1] === 'West',
      why: 'With “border counts”, the first matching polygon (West) wins. Always check the border rule.' },
    { text: 'Move any sensor north of both districts (above 200 m north).', check: st => st.out,
      why: 'No polygon contains it, so its district stays blank, but its row is kept.' },
  ]);

  const T = (x, y, txt, fill, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, txt);
  const X = e => 30 + (e + 50) * 0.7, Y = no => 250 - no * 0.8;
  const free = (i, e, no) => sen.every((o, j) => j === i || Math.abs(o.e - e) >= 60 || Math.abs(o.no - no) >= 50);
  function place(i, e, no) { e = Math.max(-50, Math.min(550, e)); no = Math.max(0, Math.min(250, no)); if (free(i, e, no)) { sen[i].e = e; sen[i].no = no; } draw(); }
  function nudge(de, dn) { place(sel, sen[sel].e + de, sen[sel].no + dn); }
  const toSvg = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  let drag = -1;
  svg.addEventListener('pointerdown', ev => {
    const p = toSvg(ev); let best = -1, bd = 30;
    sen.forEach((o, i) => { const d = Math.hypot(X(o.e) - p.x, Y(o.no) - p.y); if (d < bd) { bd = d; best = i; } });
    if (best < 0) return; sel = drag = best; svg.setPointerCapture(ev.pointerId); draw();
  });
  svg.addEventListener('pointermove', ev => {
    if (drag < 0) return; const p = toSvg(ev);
    const e = Math.round(((p.x - 30) / 0.7 - 50) / 10) * 10, no = Math.round((250 - p.y) / 0.8 / 10) * 10;
    if (e !== sen[drag].e || no !== sen[drag].no) place(drag, e, no);
  });
  svg.addEventListener('pointerup', () => { drag = -1; });

  function draw() {
    const k = [];
    POLY.forEach(p => k.push(s('rect', { x: X(p.e0), y: Y(200), width: (p.e1 - p.e0) * 0.7, height: 160, fill: p.col, 'fill-opacity': .1, stroke: p.col, 'stroke-width': 2 }),
      T((X(p.e0) + X(p.e1)) / 2, Y(200) + 22, `${p.name} District`, p.col, 15, 'middle', 700)));
    k.push(T(X(200), 272, 'border: 200 m east', C.amber, 14), T(240, 30, 'outside both districts', C.muted, 14));
    sen.forEach((o, i) => {
      const x = X(o.e), y = Y(o.no);
      k.push(s('circle', { cx: x, cy: y, r: 13, fill: i === sel ? C.amber : C.ink, stroke: C.bg, 'stroke-width': 2, style: 'cursor:grab' }),
        T(x, y + 5, o.n, '#06202a', 15, 'middle', 700), T(x, y + 32, `${o.t}°C`, C.ink, 14));
    });
    svg.replaceChildren(...k);
    const d = sen.map(district);
    ruleB.textContent = rule === 'inside' ? 'Border rule: inside only' : 'Border rule: border counts';
    const o = sen[sel];
    selLabel.textContent = `Selected: ${o.n} at (${o.e} m east, ${o.no} m north)`;
    fbox(box, ['   position    °C  District', ...sen.map((o, i) =>
      [`${o.n}  (${String(o.e).padStart(3)}, ${String(o.no).padStart(3)})  ${o.t}  ${d[i] || '(blank)'}`, d[i] === 'West' ? C.cyan : d[i] === 'East' ? C.pink : C.muted]),
      'Inside a polygon → copy its name;', 'no polygon matches → leave blank.']);
    note.textContent = rule === 'inside' ? 'Rule now: a point must be inside, not on the border.' : 'Rule now: a point on a border counts, and the first matching polygon (West) wins.';
    chal.update({ d, b: sen[1], rule, out: sen.some(o => o.no > 200) });
  }
  draw();
}
