// 9.2.3 Try it: partial derivatives.
// The loss map: step price across, middle rent up, rings join equal losses. Turn one knob while the other stays frozen:
// the dot walks along a row or a column, and the side picture shows that slice with its tangent (the partial derivative).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const F = NARROW ? 1.2 : 1, X = [-1, 0, 1];
  const G = NARROW ? { VW: 440, VH: 660, M: [50, 14, 420, 370], S: [50, 466, 420, 610] }
                   : { VW: 700, VH: 400, M: [50, 14, 400, 350], S: [460, 40, 690, 300] };
  let rent = [9, 11, 13], st = 0, mr = 10, last = 's', newData = 0, movedAfterNew = false;

  const svg = s('svg', { viewBox: `0 0 ${G.VW} ${G.VH}` });
  svg.style.touchAction = 'pan-y';
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const mk = (min, max, v, on) => { const lab = h('span', { class: 'sim-note', style: { margin: 0, minWidth: '3ch' } });
    const el = h('input', { type: 'range', min, max, step: 0.5, value: v, style: { flex: '1 1 10rem' }, oninput: e => { on(+e.target.value); draw(); } }); return [el, lab]; };
  const [ss, ls] = mk(-2, 6, st, v => { st = v; last = 's'; if (newData) movedAfterNew = true; }), [sm, lm] = mk(6, 16, mr, v => { mr = v; last = 'm'; if (newData) movedAfterNew = true; });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: turn one knob at a time'),
    h('p', { class: 'sub' }, 'Moving one slider freezes the other knob. Tap the map to pick a new starting spot.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Step price'), ss, ls),
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0 } }, 'Middle rent'), sm, lm),
        h('div', { class: 'sim-row' }, btn('New data', () => { const d = rnd(1, 3), e = rnd(-1, 1), m = rnd(9, 13); rent = [m - d + e, m - 2 * e, m + d + e]; newData++; movedAfterNew = false; draw(); }, 'go'),
          btn('Back to the start (0, 10)', () => { rent = [9, 11, 13]; set(0, 10); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const loss = (a, m) => X.reduce((t, x, i) => { const d = m + a * x - rent[i]; return t + d * d; }, 0);
  const dS = (a) => 4 * a - 2 * (rent[2] - rent[0]);
  const dM = (m) => 6 * m - 2 * (rent[0] + rent[1] + rent[2]);
  const best = () => [(rent[2] - rent[0]) / 2, (rent[0] + rent[1] + rent[2]) / 3];
  const lesson = () => rent[0] === 9 && rent[1] === 11 && rent[2] === 13;
  const chal = challenges(ch, [
    { text: 'Freeze the middle rent at 10 and slide the step price until its partial derivative is zero.',
      check: x => x.lesson && x.mr === 10 && x.dS === 0, why: 'Step price 2. But the loss is still 3: one knob alone cannot reach zero.' },
    { text: 'Find a spot where the partial derivative for the middle rent is zero.',
      check: x => x.lesson && x.dM === 0, why: 'Middle rent 11, whatever the step price: along that row the middle-rent slice is flat.' },
    { text: 'Make both partial derivatives zero at the same spot.',
      check: x => x.lesson && x.dS === 0 && x.dM === 0, why: 'Step price 2, middle rent 11: the bottom of the bowl, loss 0.' },
    { text: 'Tap New data and find where the middle-rent partial derivative is zero.',
      check: x => x.newData > 0 && x.moved && x.dM === 0, why: 'Each partial derivative only looks at its own knob, with the other one frozen.' },
  ]);

  function set(a, m) { st = a; mr = m; ss.value = a; sm.value = m; if (newData) movedAfterNew = true; draw(); }
  const [M0, M1, M2, M3] = G.M, px = v => M0 + (v + 2) / 8 * (M2 - M0), py = v => M3 - (v - 6) / 10 * (M3 - M1);
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (p.x < M0 || p.x > M2 || p.y < M1 || p.y > M3) return;
    set(Math.round((-2 + (p.x - M0) / (M2 - M0) * 8) * 2) / 2, Math.round((6 + (M3 - p.y) / (M3 - M1) * 10) * 2) / 2);
  });

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' }, [bs, bm] = best(), Lmin = loss(bs, bm), U = (M2 - M0) / 8, V = (M3 - M1) / 10;
    k.push(s('defs', {}, s('clipPath', { id: 'm923' }, s('rect', { x: M0, y: M1, width: M2 - M0, height: M3 - M1 }))));
    k.push(s('rect', { x: M0, y: M1, width: M2 - M0, height: M3 - M1, fill: C.bg, stroke: C.line }));
    const map = s('g', { 'clip-path': 'url(#m923)' });
    [120, 70, 40, 20, 11, 6, 3, 1].forEach((L, i) => { if (L <= Lmin) return;
      map.append(s('ellipse', { cx: px(bs), cy: py(bm), rx: Math.sqrt((L - Lmin) / 2) * U, ry: Math.sqrt((L - Lmin) / 3) * V,
        fill: C.cyan, 'fill-opacity': .03 + i * .012, stroke: C.cyan, 'stroke-opacity': .25 + i * .06 })); });
    // the row or column being walked
    if (last === 's') map.append(s('line', { x1: M0, x2: M2, y1: py(mr), y2: py(mr), stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '6 5' }));
    else map.append(s('line', { x1: px(st), x2: px(st), y1: M1, y2: M3, stroke: C.violet, 'stroke-width': 2, 'stroke-dasharray': '6 5' }));
    map.append(s('path', { d: `M${px(bs) - 7} ${py(bm)}h14M${px(bs)} ${py(bm) - 7}v14`, stroke: C.green, 'stroke-width': 2.5 }),
      s('circle', { cx: px(st), cy: py(mr), r: 9, fill: C.amber, stroke: C.bg, 'stroke-width': 2 }));
    k.push(map);
    for (let v = -2; v <= 6; v += 2) k.push(s('text', { x: px(v), y: M3 + 18 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', ...mono }, v));
    for (let v = 6; v <= 16; v += 2) k.push(s('text', { x: M0 - 6, y: py(v) + 5, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'end', ...mono }, v));
    k.push(s('text', { x: M2, y: M3 + 38 * F, fill: C.ink, 'font-size': 13 * F, 'text-anchor': 'end' }, 'step price →'),
      s('text', { x: M0 + 6, y: M1 + 18 * F, fill: C.ink, 'font-size': 13 * F }, '↑ middle rent'));
    // slice picture
    const [S0, S1, S2, S3] = G.S, isS = last === 's', lo = isS ? -2 : 6, hi = isS ? 6 : 16;
    const f = v => isS ? loss(v, mr) : loss(st, v), cur = isS ? st : mr, slope = isS ? dS(st) : dM(mr);
    const top = Math.max(f(lo), f(hi), 12), sx = v => S0 + (v - lo) / (hi - lo) * (S2 - S0), sy = v => S3 - v / top * (S3 - S1);
    k.push(s('defs', {}, s('clipPath', { id: 's923' }, s('rect', { x: S0, y: S1, width: S2 - S0, height: S3 - S1 }))));
    k.push(s('rect', { x: S0, y: S1, width: S2 - S0, height: S3 - S1, fill: C.bg, stroke: C.line }),
      s('text', { x: S0, y: S1 - 12, fill: isS ? C.amber : C.violet, 'font-size': 14 * F, 'font-weight': 700 }, isS ? `Row: middle rent frozen at ${fmt(mr)}` : `Column: step price frozen at ${fmt(st)}`));
    const sg = s('g', { 'clip-path': 'url(#s923)' }), pts = [];
    for (let v = lo; v <= hi + 1e-9; v += (hi - lo) / 80) pts.push(`${sx(v)},${sy(f(v))}`);
    sg.append(s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }));
    const e = (hi - lo) / 3;
    sg.append(s('line', { x1: sx(cur - e), y1: sy(f(cur) - slope * e), x2: sx(cur + e), y2: sy(f(cur) + slope * e), stroke: C.green, 'stroke-width': 2.5 }),
      s('circle', { cx: sx(cur), cy: sy(f(cur)), r: 8, fill: C.amber }));
    k.push(sg);
    [lo, (lo + hi) / 2, hi].forEach(v => k.push(s('text', { x: sx(v), y: S3 + 18 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', ...mono }, v)));
    k.push(s('text', { x: S2, y: S3 + 38 * F, fill: C.ink, 'font-size': 13 * F, 'text-anchor': 'end' }, isS ? 'step price →' : 'middle rent →'));
    svg.replaceChildren(...k);
    fbox(box, [`loss at (${fmt(st)}, ${fmt(mr)}) = ${fmt(loss(st, mr))}`,
      [`partial, step price  = 4 × (${fmt(st)} − ${fmt(bs)}) = ${fmt(dS(st))}`, C.amber],
      [`partial, middle rent = 6 × (${fmt(mr)} − ${fmt(Math.round(bm * 100) / 100)}) = ${fmt(Math.round(dM(mr) * 100) / 100)}`, C.violet]]);
    ls.textContent = fmt(st); lm.textContent = fmt(mr);
    note.textContent = 'Each partial derivative assumes the other knob stays still. It says nothing about turning both at once.';
    chal.update({ lesson: lesson(), mr, dS: dS(st), dM: Math.round(dM(mr) * 1e9) / 1e9, newData, moved: movedAfterNew });
  }
  draw();
}
