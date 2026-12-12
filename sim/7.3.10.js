// 7.3.10 Try it: the Kruskal–Wallis test.
// Three queues, four ticket times each. The learner drags or steps times; all twelve are ranked together,
// each queue's mean rank is compared with the middle (6.5), and H is computed with its chi-square p-value
// (2 degrees of freedom) and the exact p-value from all 34,650 ways to deal the ranks into three queues.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const Q = ['Billing', 'Technical', 'Account'], QC = ['#60a5fa', C.violet, '#2dd4bf'];   // narration: blue, violet, teal
  const LESSON = [3, 5, 6, 9, 12, 15, 20, 45, 4, 7, 10, 14], MAX = 50;
  let v = LESSON.slice(), sel = 7, sim = null, anim = 0;
  const grp = i => Math.floor(i / 4);

  const svg = s('svg', { viewBox: '0 0 700 520', style: 'touch-action:pan-y' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the Kruskal–Wallis test'),
    h('p', { class: 'sub' }, 'Each dot is one ticket’s handling time. Drag a dot along its queue, or tap it and use the buttons. All twelve tickets are ranked together; then each queue’s mean rank is compared with the middle rank, 6.5.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } },
          btn('◀ −1 minute', () => nudge(-1)), btn('+1 minute ▶', () => nudge(1)), selLab),
        h('div', { class: 'sim-row' },
          btn('Shuffle queues: 1,000 times', runSim, 'go'),
          btn('New data (random)', fresh),
          btn('Lesson data', () => { v = LESSON.slice(); sel = 7; changed(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  // all ways to deal 12 tickets into three queues of four (as bit masks for the first two queues)
  const DEALS = [];
  const pc = m => { let c = 0; while (m) { c += m & 1; m >>= 1; } return c; };
  for (let a = 0; a < 4096; a++) if (pc(a) === 4)
    for (let b = 0; b < 4096; b++) if (!(a & b) && pc(b) === 4) DEALS.push([a, b]);
  function ranks(arr) {
    const s2 = arr.slice().sort((x, y) => x - y);
    return arr.map(x => (s2.indexOf(x) + s2.lastIndexOf(x) + 2) / 2);
  }
  const hRaw = sums => 12 / (12 * 13) * sums.reduce((t, r) => t + r * r / 4, 0) - 3 * 13;
  function stats() {
    const r = ranks(v), sums = [0, 1, 2].map(g => r.filter((_, i) => grp(i) === g).reduce((t, x) => t + x, 0));
    const cnt = {}; v.forEach(x => { cnt[x] = (cnt[x] || 0) + 1; });
    const corr = 1 - Object.values(cnt).reduce((t, c) => t + c * c * c - c, 0) / (12 * 12 * 12 - 12);
    const raw = hRaw(sums), H = corr > 1e-12 ? raw / corr : null;   // all times equal: H is 0 ÷ 0
    const sumOf = m => { let t = 0; for (let j = 0; j < 12; j++) if (m >> j & 1) t += r[j]; return t; };
    let ext = 0;
    DEALS.forEach(([a, b]) => { const sa = sumOf(a), sb = sumOf(b); if (hRaw([sa, sb, 78 - sa - sb]) >= raw - 1e-9) ext++; });
    return { r, sums, H, corr, tie: corr < 1, chi: H === null ? null : Math.exp(-H / 2), ext, exact: ext / DEALS.length };
  }
  const fp = p => p >= 0.9995 ? '1' : p < 0.001 ? p.toFixed(4) : p.toFixed(3);

  const chal = challenges(ch, [
    { text: 'Change the 45-minute Technical ticket to any time above 20 minutes. Does H change?',
      check: st => st.v[7] !== 45 && st.v[7] > 20 && st.v.every((x, i) => i === 7 || x === LESSON[i]),
      why: 'No: it is still the longest ticket, rank 12. One extreme time cannot drag the ranks.' },
    { text: 'Move tickets until the queues look alike: H below 1.',
      check: st => st.H !== null && st.H < 1,
      why: 'Right: every mean rank sits near 6.5, so the squared gaps are tiny and p is large.' },
    { text: 'Separate the three queues completely, with no overlap and no equal ticket times. How big does H get?',
      check: st => new Set(st.v).size === 12 && st.H > 9.84,
      why: 'H = 9.85, the largest possible here. Chi-square says p ≈ 0.007, but the exact count is 6 of 34,650 ≈ 0.0002: with 4 per queue the curve is only rough.' },
    { text: 'With the lesson data, shuffle the queue labels 1,000 times. Which p-value do the shuffles agree with?',
      check: st => st.lesson && st.sims >= 1000,
      why: 'The shuffles land near the exact one: 552 of 34,650 deals ≈ 0.016. The chi-square curve gave 0.026, an approximation. Random shuffles vary a little each time.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 24, X1 = VW - 24, SY = [62, 122, 182].map(y => y * (NARROW ? 1.1 : 1)), RY = NARROW ? 296 : 262, MY = NARROW ? 392 : 352;
  const VH = MY + 3 * 40 * F + 30;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const tx = m => X0 + 8 + m / MAX * (X1 - X0 - 16);
  const rx = r => X0 + 8 + (r - 1) / 11 * (X1 - X0 - 16);
  const mono = 'Consolas, monospace';
  function pos() {
    const seen = {};
    return v.map((x, i) => { const key = grp(i) + ':' + x, k = seen[key] = (seen[key] || 0) + 1; return { x: tx(x), y: SY[grp(i)] - (k - 1) * 9 }; });
  }

  function nudge(k) { v[sel] = Math.max(1, Math.min(MAX, v[sel] + k)); changed(); }
  function fresh() {
    const sh = [0, 1, 2].map(() => Math.floor(Math.random() * 12));
    v = v.map((_, i) => Math.max(1, Math.min(MAX, 2 + sh[grp(i)] + Math.floor(Math.random() * 16))));
    if (Math.random() < 0.5) v[4 + Math.floor(Math.random() * 8)] = 35 + Math.floor(Math.random() * 15);   // sometimes one very long ticket
    changed();
  }
  function changed() { cancelAnimationFrame(anim); sim = null; draw(); }
  function runSim() {
    cancelAnimationFrame(anim);
    const st = stats(), raw = hRaw(st.sums); if (st.H === null) return;   // all times equal: nothing to shuffle
    sim = { n: 0, hit: 0 };
    const step = () => {
      for (let t = 0; t < 40 && sim.n < 1000; t++) {
        const a = st.r.slice();
        for (let i = 11; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        const sums = [0, 1, 2].map(g => a[4 * g] + a[4 * g + 1] + a[4 * g + 2] + a[4 * g + 3]);
        sim.n++; if (hRaw(sums) >= raw - 1e-9) sim.hit++;
      }
      draw(); if (sim.n < 1000) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  let drag = -1;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (p.y > SY[2] + 25) return;
    const ps = pos(); let best = -1, bd = 1e9;
    ps.forEach((q, i) => { const dd = Math.hypot(q.x - p.x, (q.y - p.y) * 2); if (dd < bd) { bd = dd; best = i; } });
    if (bd > 50) return;
    sel = best; drag = best; svg.setPointerCapture(e.pointerId); draw();
  });
  svg.addEventListener('pointermove', e => {
    if (drag < 0) return;
    const m = Math.max(1, Math.min(MAX, Math.round((toSvg(e).x - X0 - 8) / (X1 - X0 - 16) * MAX)));
    if (m !== v[drag]) { v[drag] = m; changed(); }
  });
  const up = () => { drag = -1; };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);

  function draw() {
    const st = stats(), k = [], ps = pos();
    // three queues on one minute scale
    Q.forEach((q, g) => k.push(
      s('text', { x: X0, y: SY[g] - 18 * F, fill: QC[g], 'font-size': 13 * F, 'font-weight': 700 }, q),
      s('line', { x1: X0, x2: X1, y1: SY[g], y2: SY[g], stroke: C.line })));
    for (let m = 0; m <= MAX; m += 10) k.push(s('text', { x: tx(m), y: SY[2] + 24 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', 'font-family': mono }, m));
    k.push(s('text', { x: X1, y: SY[0] - 18 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'end' }, 'minutes →'));
    ps.forEach((q, i) => k.push(s('circle', { cx: q.x, cy: q.y, r: 8 * F, fill: QC[grp(i)], 'fill-opacity': .85, stroke: i === sel ? C.ink : 'none', 'stroke-width': 3 })));
    // ranks in one line
    k.push(s('text', { x: X0, y: RY - 30, fill: C.muted, 'font-size': 13 * F }, 'All twelve in one line, ranked (colour = queue):'));
    const order = v.map((x, i) => i).sort((a, b) => v[a] - v[b] || a - b), tw = (X1 - X0) / 12;
    order.forEach((i, j) => k.push(
      s('rect', { x: X0 + j * tw + 2, y: RY - 16, width: tw - 4, height: 30 * F, rx: 5, fill: QC[grp(i)], 'fill-opacity': .3, stroke: QC[grp(i)] }),
      s('text', { x: X0 + (j + 0.5) * tw, y: RY - 16 + 15 * F + 5 * F, fill: C.ink, 'font-size': 13 * F, 'text-anchor': 'middle', 'font-family': mono }, fmt(st.r[i]))));
    // mean ranks against the middle
    k.push(s('text', { x: X0, y: MY - 12, fill: C.muted, 'font-size': 13 * F }, 'Mean rank of each queue'));
    k.push(s('line', { x1: rx(6.5), x2: rx(6.5), y1: MY, y2: MY + 3 * 40 * F, stroke: C.amber, 'stroke-dasharray': '5 5' }),
      s('text', { x: X1, y: MY - 12, fill: C.amber, 'font-size': 13 * F, 'text-anchor': 'end' }, 'middle = 6.5'));
    [0, 1, 2].forEach(g => {
      const mr = st.sums[g] / 4, y = MY + (g + 0.6) * 40 * F;
      k.push(s('line', { x1: rx(6.5), x2: rx(mr), y1: y, y2: y, stroke: QC[g], 'stroke-width': 6, 'stroke-opacity': .6 }),
        s('circle', { cx: rx(mr), cy: y, r: 7 * F, fill: QC[g] }),
        s('text', { x: mr >= 6.5 ? Math.min(rx(mr) + 12 * F, X1 - 40 * F) : Math.max(rx(mr) - 12 * F, X0 + 40 * F), y: y + 5 * F, fill: QC[g], 'font-size': 13 * F, 'font-family': mono, 'text-anchor': mr >= 6.5 ? 'start' : 'end' }, fmt(mr)));
    });
    svg.replaceChildren(...k);

    const gaps = st.sums.map(r => r / 4 - 6.5);
    if (st.H === null) {
      fbox(box, [`rank sums: ${st.sums.map(fmt).join(' + ')} = 78`, ['All twelve times are equal: H cannot be worked out.', C.muted]]);
      note.textContent = 'Every ticket took the same time, so there is nothing to rank apart and the test has no information.';
      selLab.textContent = `${Q[grp(sel)]} ticket: ${v[sel]} min`;
      chal.update({ v: v.slice(), H: null, lesson: false, sims: 0 });
      return;
    }
    fbox(box, [
      `rank sums: ${st.sums.map(fmt).join(' + ')} = 78`,
      `mean ranks: ${st.sums.map(r => fmt(r / 4)).join(', ')}`,
      `H ≈ 12/(12×13) × 4 × (${gaps.map(g => fmt(Math.round(g * g * 1000) / 1000)).join(' + ')})${st.tie ? ' ÷ ' + st.corr.toFixed(4) : ''}`,
      ...(st.tie ? [['equal times share the average rank, so H is divided by a tie adjustment', C.muted]] : []),
      [`H = ${st.H.toFixed(2)}${st.tie ? ' (tie-corrected)' : ''}, df = 3 − 1 = 2`, C.ink],
      [`chi-square p ≈ ${fp(st.chi)}`, C.amber],
      [`exact p = ${st.ext} / 34,650 = ${fp(st.exact)}`, C.amber],
      [st.exact < 0.05 ? 'below 0.05 → the queues are not all alike' : 'not below 0.05 → no clear difference', st.exact < 0.05 ? C.green : C.muted],
      ...(sim ? [[`shuffles: ${sim.hit} of ${sim.n} with H this big (${(100 * sim.hit / Math.max(1, sim.n)).toFixed(1)}%)`, C.cyan]] : [])]);
    note.textContent = 'A small p says the queues are not all alike. It does not say which queues differ: that needs follow-up comparisons.';
    selLab.textContent = `${Q[grp(sel)]} ticket: ${v[sel]} min`;
    chal.update({ v: v.slice(), H: st.H, lesson: v.every((x, i) => x === LESSON[i]), sims: sim ? sim.n : 0 });
  }
  draw();
  return () => cancelAnimationFrame(anim);
}
