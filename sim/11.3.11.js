// 11.3.11 Try it: change points.
// Eight weekly demand dots. The learner moves the divider between weeks (or uses no divider),
// sees each side's average line and the strokes, and compares the total distance for every split.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const START = [30, 31, 29, 30, 40, 41, 39, 40];
  let jumped = false, v = START.slice(), cut = 0, sel = 0, kind = 'start', tried = new Set();

  const svg = s('svg', { viewBox: '0 0 700 460' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const cutLab = h('span', { class: 'sim-note', style: { margin: 0 } }), selLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  const r2 = x => Math.round(x * 100) / 100;
  const avg = a => a.reduce((p, q) => p + q, 0) / a.length;
  const dist = a => { const m = avg(a); return a.reduce((p, q) => p + Math.abs(q - m), 0); };
  const total = c => c === 0 ? dist(v) : dist(v.slice(0, c)) + dist(v.slice(c));
  const best = () => { let b = 1; for (let c = 2; c <= 7; c++) if (total(c) < total(b) - 1e-9) b = c; return b; };
  const setCut = (c, j = false) => { jumped = j; cut = Math.max(0, Math.min(7, c)); if (cut) tried.add(cut); draw(); };

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: find where the new level begins'),
    h('p', { class: 'sub' }, 'Each dot is one week of water demand at South. Move the divider between weeks and watch the total distance. Drag a dot, or tap it and use −1 / +1.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('◀ Divider', () => setCut(cut <= 1 ? 1 : cut - 1)), btn('Divider ▶', () => setCut(cut + 1)), btn('No divider', () => setCut(0)), cutLab),
        h('div', { class: 'sim-row' }, btn('−1', () => bump(-1)), btn('+1', () => bump(1)), selLab),
        h('div', { class: 'sim-row' },
          btn('Jump to the best split', () => setCut(best(), true), 'go'),
          btn('New data (random)', () => {
            const at = rnd(2, 6), a = rnd(23, 35), b = Math.max(17, a + rnd(6, 15) * (Math.random() < 0.8 ? 1 : -1));
            v = v.map((_, i) => (i < at ? a : b) + rnd(-2, 2)); kind = 'random'; fresh();
          }),
          btn('One odd week', () => { v = [30, 31, 29, 30, 45, 30, 31, 29]; kind = 'odd'; fresh(); }),
          btn('Start again', () => { v = START.slice(); kind = 'start'; fresh(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function fresh() { cut = 0; tried = new Set(); draw(); }
  function bump(d) { v[sel] = Math.max(15, Math.min(60, v[sel] + d)); if (kind === 'start') kind = 'edited'; draw(); }

  const chal = challenges(ch, [
    { text: 'With the lesson data, put the divider just after week 4 and read the total distance.',
      check: q => q.kind === 'start' && q.cut === 4, why: 'Only 4 cases: each side has its own average (30 and 40), and every dot is close to its line.' },
    { text: 'Try at least three different divider places. Which gives the smallest total?',
      check: q => q.kind === 'start' && q.tried >= 3, why: 'Each split gets its own total. The change point is the split with the smallest total, here after week 4.' },
    { text: 'Press “New data (random)” and put the divider at the best split without the jump button.',
      check: q => q.kind === 'random' && q.cut === q.best && !q.jumped, why: 'Yes: the first week after your divider is where the new level begins, the change point.' },
    { text: 'Press “One odd week”, then go to the best split. Does it show a lasting shift?',
      check: q => q.kind === 'odd' && q.cut === q.best, why: 'No: week 5 jumps alone and then demand goes back to 30. One unusual week is not a new level that holds.' },
  ]);

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 420 : 700, F = NARROW ? 1.2 : 1, X0 = NARROW ? 40 : 52, X1 = VW - 14;
  const T0 = 20, T1 = 270, B0 = 330, B1 = 430;
  svg.setAttribute('viewBox', `0 0 ${VW} 460`);
  const xw = i => X0 + (X1 - X0) * (i + 0.5) / 8;
  let lo = 0, hi = 0;
  const yv = val => T1 - (val - lo) / (hi - lo) * (T1 - T0);

  const toSvg = e => { const m = svg.getScreenCTM(); if (!m) return null; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(m.inverse()); };
  svg.style.touchAction = 'none';
  let drag = -1;
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (!p) return;
    const i = Math.floor((p.x - X0) / ((X1 - X0) / 8));
    if (i < 0 || i > 7) return;
    if (p.y > B0 - 20) { setCut(Math.max(1, Math.min(7, i + (p.x > xw(i) ? 1 : 0)))); return; }
    sel = i; drag = i; svg.setPointerCapture(e.pointerId); draw();
  });
  const move = e => { if (drag < 0) return; const p = toSvg(e); if (!p) return; if (kind === 'start') kind = 'edited'; v[drag] = Math.max(15, Math.min(60, Math.round(lo + (T1 - p.y) / (T1 - T0) * (hi - lo)))); draw(); };
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerup', () => { drag = -1; });
  svg.addEventListener('pointercancel', () => { drag = -1; });

  function draw() {
    lo = Math.floor((Math.min(...v) - 4) / 5) * 5; hi = Math.ceil((Math.max(...v) + 4) / 5) * 5;
    const k = [], fs = 13 * F;
    for (let g = lo; g <= hi; g += 5) k.push(s('line', { x1: X0, x2: X1, y1: yv(g), y2: yv(g), stroke: C.line }),
      s('text', { x: X0 - 6, y: yv(g) + 4, fill: C.muted, 'font-size': fs, 'text-anchor': 'end', 'font-family': 'Consolas' }, g));
    const parts = cut ? [[0, cut], [cut, 8]] : [[0, 8]];
    parts.forEach(([a, b], pi) => {
      const m = avg(v.slice(a, b)), col = pi ? C.amber : C.cyan, ym = yv(m);
      const xa = X0 + (X1 - X0) * a / 8 + 4, xb = X0 + (X1 - X0) * b / 8 - 4;
      for (let i = a; i < b; i++) k.push(s('line', { x1: xw(i), x2: xw(i), y1: yv(v[i]), y2: ym, stroke: C.pink, 'stroke-width': 3 }));
      k.push(s('line', { x1: xa, x2: xb, y1: ym, y2: ym, stroke: col, 'stroke-width': 3 }));
    });
    if (cut) { const xc = X0 + (X1 - X0) * cut / 8; k.push(s('line', { x1: xc, x2: xc, y1: T0 - 6, y2: T1 + 6, stroke: C.violet, 'stroke-width': 3, 'stroke-dasharray': '8 6' })); }
    v.forEach((val, i) => {
      if (i === sel) k.push(s('circle', { cx: xw(i), cy: yv(val), r: 14, fill: 'none', stroke: C.ink, 'stroke-opacity': .5 }));
      k.push(s('circle', { cx: xw(i), cy: yv(val), r: 9, fill: C.ink }),
        s('text', { x: xw(i), y: T1 + 24, fill: C.muted, 'font-size': fs, 'text-anchor': 'middle' }, `w${i + 1}`));
    });
    // totals for every split
    const tots = [1, 2, 3, 4, 5, 6, 7].map(total), mx = Math.max(...tots, 1), b = best();
    k.push(s('text', { x: X0, y: B0 - 12, fill: C.muted, 'font-size': fs }, 'Total for each divider place (tap a bar):'));
    tots.forEach((t, j) => {
      const c = j + 1, x = X0 + (X1 - X0) * c / 8, bh = (B1 - B0 - 18) * t / mx, w = (X1 - X0) / 8 * 0.6;
      k.push(s('rect', { x: x - w / 2, y: B1 - bh, width: w, height: Math.max(1, bh), rx: 3, fill: c === b ? C.green : C.violet, 'fill-opacity': c === cut ? 1 : .45, stroke: c === cut ? C.ink : 'none' }),
        s('text', { x, y: B1 + 18, fill: c === cut ? C.ink : C.muted, 'font-size': fs, 'text-anchor': 'middle', 'font-family': 'Consolas' }, fmt(Math.round(t * 10) / 10)));
    });
    svg.replaceChildren(...k);

    const lines = [];
    if (!cut) lines.push(`one line: average = ${fmt(r2(avg(v)))}`, [`total distance = ${fmt(r2(dist(v)))}`, C.amber]);
    else {
      const L = v.slice(0, cut), R = v.slice(cut);
      lines.push([`weeks 1-${cut}: average ${fmt(r2(avg(L)))}, distance ${fmt(r2(dist(L)))}`, C.cyan],
        [`weeks ${cut + 1}-8: average ${fmt(r2(avg(R)))}, distance ${fmt(r2(dist(R)))}`, C.amber],
        [`total = ${fmt(r2(total(cut)))}`, cut === b ? C.green : C.ink]);
    }
    lines.push([`best split: after week ${b} (total ${fmt(r2(total(b)))})`, C.green]);
    fbox(box, lines);
    note.textContent = cut === b ? `The smallest total. If demand stays near the new line in later weeks, week ${b + 1} is the change point.`
      : 'Each pink stroke is one dot’s distance to its side’s average line. Smaller total = better split.';
    cutLab.textContent = cut ? `Divider after week ${cut}` : 'No divider';
    selLab.textContent = `Selected: week ${sel + 1} (${v[sel]} cases)`;
    chal.update({ cut, kind, best: b, tried: tried.size, jumped });
  }
  draw();
  return () => {};
}
