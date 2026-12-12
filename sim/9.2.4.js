// 9.2.4 Try it: gradients.
// The loss map as a foggy hillside. At your spot, the two partial derivatives make one arrow: the gradient.
// It points the way the loss rises fastest (pink); walk the opposite way to go down (green). Its length = √(a² + b²).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const F = NARROW ? 1.2 : 1, X = [-1, 0, 1];
  const VW = NARROW ? 440 : 700, VH = NARROW ? 440 : 420;
  const M0 = NARROW ? 50 : 150, M2 = NARROW ? 424 : 560, M1 = 14, M3 = VH - 56;
  let rent = [9, 11, 13], st = 0, mr = 10, trap = false, trapSeen = false, newData = 0, movedAfterNew = false;

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  svg.style.touchAction = 'pan-y';
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: which way is steepest?'),
    h('p', { class: 'sub' }, 'Tap the map to stand somewhere, or use the step buttons. Pink = gradient (steepest uphill). Green = the opposite way, downhill.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Step price −½', () => move(-0.5, 0)), btn('Step price +½', () => move(0.5, 0)),
          btn('Middle rent −½', () => move(0, -0.5)), btn('Middle rent +½', () => move(0, 0.5))),
        h('div', { class: 'sim-row' }, btn('Walk the whole downhill arrow', () => { trap = true; if (st === 0 && mr === 10 && lesson()) trapSeen = true; draw(); }),
          btn('New data', () => { const d = rnd(1, 3), e = rnd(-1, 1), m = rnd(9, 13); rent = [m - d + e, m - 2 * e, m + d + e]; newData++; movedAfterNew = false; trap = false; draw(); }, 'go'),
          btn('Back to the start (0, 10)', () => { rent = [9, 11, 13]; st = 0; mr = 10; trap = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const loss = (a, m) => X.reduce((t, x, i) => { const d = m + a * x - rent[i]; return t + d * d; }, 0);
  const grad = () => [4 * st - 2 * (rent[2] - rent[0]), 6 * mr - 2 * (rent[0] + rent[1] + rent[2])];
  const best = () => [(rent[2] - rent[0]) / 2, (rent[0] + rent[1] + rent[2]) / 3];
  const lesson = () => rent[0] === 9 && rent[1] === 11 && rent[2] === 13;
  const chal = challenges(ch, [
    { text: 'Stand where the gradient points straight left: only the step price part is left.',
      check: x => x.g[1] === 0 && x.g[0] < 0, why: 'The middle-rent part is 0 there, so the steepest climb runs along the step price only.' },
    { text: 'Find the one spot where the arrow shrinks to nothing.',
      check: x => x.g[0] === 0 && x.g[1] === 0, why: 'The valley floor: both partial derivatives are 0, so no direction climbs.' },
    { text: 'Go back to the start (0, 10) and press “Walk the whole downhill arrow”.',
      check: x => x.lesson && x.trapSeen, why: 'You land at (8, 16) with loss 147, far worse than 11. The arrow gives a direction, not a distance.' },
    { text: 'Tap New data and find the bottom again.',
      check: x => x.newData > 0 && x.moved && x.g[0] === 0 && x.g[1] === 0, why: 'However the data changes, the bottom is where the gradient is the zero arrow.' },
  ]);

  function move(da, dm) { st = Math.max(-2, Math.min(6, st + da)); mr = Math.max(6, Math.min(16, mr + dm)); trap = false; if (newData) movedAfterNew = true; draw(); }
  const px = v => M0 + (v + 2) / 8 * (M2 - M0), py = v => M3 - (v - 6) / 10 * (M3 - M1);
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (p.x < M0 || p.x > M2 || p.y < M1 || p.y > M3) return;
    st = Math.round((-2 + (p.x - M0) / (M2 - M0) * 8) * 2) / 2; mr = Math.round((6 + (M3 - p.y) / (M3 - M1) * 10) * 2) / 2; trap = false; if (newData) movedAfterNew = true; draw();
  });

  function arrow(g, x1, y1, x2, y2, col, dash) {
    const L = Math.hypot(x2 - x1, y2 - y1); if (L < 4) return;
    const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    g.append(s('line', { x1, y1, x2: x2 - ux * 10, y2: y2 - uy * 10, stroke: col, 'stroke-width': 4, 'stroke-dasharray': dash ? '7 5' : null }),
      s('path', { d: `M${x2} ${y2} L${x2 - ux * 15 - uy * 8} ${y2 - uy * 15 + ux * 8} L${x2 - ux * 15 + uy * 8} ${y2 - uy * 15 - ux * 8} Z`, fill: col }));
  }

  function draw() {
    const k = [], mono = { 'font-family': 'Consolas' }, [bs, bm] = best(), Lmin = loss(bs, bm), U = (M2 - M0) / 8, V = (M3 - M1) / 10;
    const g = grad(), len = Math.hypot(...g), SC = 0.18;
    k.push(s('defs', {}, s('clipPath', { id: 'm924' }, s('rect', { x: M0, y: M1, width: M2 - M0, height: M3 - M1 }))));
    k.push(s('rect', { x: M0, y: M1, width: M2 - M0, height: M3 - M1, fill: C.bg, stroke: C.line }));
    const map = s('g', { 'clip-path': 'url(#m924)' });
    [120, 70, 40, 20, 11, 6, 3, 1].forEach((L, i) => { if (L <= Lmin) return;
      map.append(s('ellipse', { cx: px(bs), cy: py(bm), rx: Math.sqrt((L - Lmin) / 2) * U, ry: Math.sqrt((L - Lmin) / 3) * V,
        fill: C.cyan, 'fill-opacity': .03 + i * .012, stroke: C.cyan, 'stroke-opacity': .25 + i * .06 })); });
    const cx = px(st), cy = py(mr);
    if (trap) map.append(s('line', { x1: cx, y1: cy, x2: px(st - g[0]), y2: py(mr - g[1]), stroke: C.pink, 'stroke-width': 2, 'stroke-dasharray': '3 4' }));
    arrow(map, cx, cy, px(st + g[0] * SC), py(mr + g[1] * SC), C.pink, false);
    arrow(map, cx, cy, px(st - g[0] * SC), py(mr - g[1] * SC), C.green, true);
    map.append(s('circle', { cx, cy, r: 9, fill: C.amber, stroke: C.bg, 'stroke-width': 2 }));
    k.push(map);
    for (let v = -2; v <= 6; v += 2) k.push(s('text', { x: px(v), y: M3 + 18 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', ...mono }, v));
    for (let v = 6; v <= 16; v += 2) k.push(s('text', { x: M0 - 6, y: py(v) + 5, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'end', ...mono }, v));
    k.push(s('text', { x: M2, y: M3 + 38 * F, fill: C.ink, 'font-size': 13 * F, 'text-anchor': 'end' }, 'step price →'),
      s('text', { x: M0 + 6, y: M1 + 18 * F, fill: C.ink, 'font-size': 13 * F }, '↑ middle rent'));
    svg.replaceChildren(...k);
    const r2 = v => fmt(Math.round(v * 100) / 100);
    const lines = [`you stand at (${fmt(st)}, ${fmt(mr)}), loss ${fmt(loss(st, mr))}`,
      [`gradient = (${r2(g[0])}, ${r2(g[1])})`, C.pink],
      [`length = √(${r2(g[0] * g[0])} + ${r2(g[1] * g[1])}) = ${r2(len)}`, C.amber],
      [`downhill = (${r2(-g[0])}, ${r2(-g[1])})`, C.green]];
    if (trap) lines.push([`whole arrow → (${r2(st - g[0])}, ${r2(mr - g[1])}), loss ${r2(loss(st - g[0], mr - g[1]))}`, C.pink]);
    fbox(box, lines);
    note.textContent = len === 0 ? 'The arrow has shrunk to nothing: you are on the valley floor.'
      : `Arrows drawn at ${SC} of full size. Each tiny unit walked along the pink arrow raises the loss about ${r2(len)}; no direction beats that.`;
    chal.update({ g: g.map(v => Math.round(v * 1e9) / 1e9), lesson: lesson(), trapSeen, newData, moved: movedAfterNew });
  }
  draw();
}
