// 7.3.9 Try it: the Mann–Whitney test.
// Ten customer ratings, five old script (amber) and five new (cyan). The learner drags or steps ratings,
// sees the 25-pair contest (U = old wins, a tie counts half), the rank-sum shortcut, and the exact p-value
// from all 252 ways to split the ten ratings. Shuffling labels 1,000 times builds the same answer.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const L_OLD = [1, 2, 3, 4, 7], L_NEW = [5, 6, 8, 9, 10];
  let v = [...L_OLD, ...L_NEW], sel = 4, sim = null, anim = 0;   // 0-4 old, 5-9 new

  const svg = s('svg', { viewBox: '0 0 700 600', style: 'touch-action:pan-y' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the Mann–Whitney test'),
    h('p', { class: 'sub' }, 'Ten customers rated the help from 1 to 10: amber = old script, cyan = new script. Drag a dot, or tap it and use the buttons. Every old customer meets every new customer: who rated higher?'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } },
          btn('◀ rating −1', () => nudge(-1)), btn('rating +1 ▶', () => nudge(1)), selLab),
        h('div', { class: 'sim-row' },
          btn('Shuffle labels: 1,000 times', runSim, 'go'),
          btn('New data (random)', fresh),
          btn('Lesson data', () => { v = [...L_OLD, ...L_NEW]; sel = 4; changed(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const uOf = (a, b) => { let u = 0; a.forEach(x => b.forEach(y => { u += x > y ? 1 : x === y ? 0.5 : 0; })); return u; };
  const SPLITS = [];
  for (let m = 0; m < 1024; m++) { let c = 0; for (let j = 0; j < 10; j++) c += m >> j & 1; if (c === 5) SPLITS.push(m); }
  function stats() {
    const old = v.slice(0, 5), nw = v.slice(5), U = uOf(old, nw);
    const dist = new Array(51).fill(0); let extreme = 0;
    SPLITS.forEach(m => {
      const a = [], b = []; v.forEach((x, j) => (m >> j & 1 ? a : b).push(x));
      const u = uOf(a, b); dist[u * 2]++;
      if (Math.abs(u - 12.5) >= Math.abs(U - 12.5) - 1e-9) extreme++;
    });
    const sorted = v.slice().sort((x, y) => x - y), rank = x => { const f = sorted.indexOf(x), l = sorted.lastIndexOf(x); return (f + l + 2) / 2; };
    const R = old.reduce((t, x) => t + rank(x), 0);
    let ties = 0; old.forEach(x => nw.forEach(y => { if (x === y) ties++; }));
    return { old, nw, U, dist, extreme, p: extreme / 252, R, ties, oldWins: U - ties / 2, newWins: 25 - U - ties / 2, rank };
  }
  const fp = p => p >= 0.9995 ? '1' : p.toFixed(3);

  const chal = challenges(ch, [
    { text: 'Change one old rating so that the old script never wins a pair (U = 0). What is p now?',
      check: st => st.U === 0,
      why: 'U = 0: only 2 of 252 splits are that lopsided (one each way), so p = 2/252 ≈ 0.008.' },
    { text: 'Give one old customer and one new customer the same rating. How does that pair count?',
      check: st => st.ties > 0,
      why: 'A tie is half a win for each side, so that pair adds ½ to U instead of 0 or 1. Both customers share the average of their ranks.' },
    { text: 'Move ratings until the contest is an exact draw: U = 12.5.',
      check: st => st.U === 12.5,
      why: 'Wins split evenly, 12.5 each. Nothing is more central than that, so p = 1: no sign of a difference.' },
    { text: 'Go back to the lesson data and shuffle the labels 1,000 times. Is about 3 in 100 as lopsided as ours?',
      check: st => st.lesson && st.sims >= 1000,
      why: 'Yes: 8 of the 252 splits give U ≤ 2 or U ≥ 23, p ≈ 0.032. Random shuffles land near that share.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 24, X1 = VW - 24, AY = 125, CS = 30 * F, GX = X0 + 46 * F, GY = NARROW ? 235 : 210, BB = NARROW ? 610 : 560, BH = 90, VH = BB + 42;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const vx = r => X0 + 12 + (r - 1) / 9 * (X1 - X0 - 24);
  const mono = 'Consolas, monospace';
  const col = i => i < 5 ? C.amber : C.cyan;
  function pos() {
    const seen = {};
    return v.map(r => { const k = seen[r] = (seen[r] || 0) + 1; return { x: vx(r), y: AY - 14 - (k - 1) * Math.min(24 * F, 70 / Math.max(1, v.filter(z => z === r).length - 1)) }; });
  }

  function nudge(k) { v[sel] = Math.max(1, Math.min(10, v[sel] + k)); changed(); }
  function fresh() { const sh = Math.floor(Math.random() * 4); v = v.map((_, i) => Math.max(1, Math.min(10, 1 + Math.floor(Math.random() * 8) + (i >= 5 ? sh : 0)))); changed(); }
  function changed() { cancelAnimationFrame(anim); sim = null; draw(); }
  function runSim() {
    cancelAnimationFrame(anim);
    const st = stats(); sim = { n: 0, hit: 0 };
    const step = () => {
      for (let t = 0; t < 40 && sim.n < 1000; t++) {
        const a = v.slice();
        for (let i = 9; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        sim.n++; if (Math.abs(uOf(a.slice(0, 5), a.slice(5)) - 12.5) >= Math.abs(st.U - 12.5) - 1e-9) sim.hit++;
      }
      draw(); if (sim.n < 1000) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  let drag = -1;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (p.y > AY + 30) return;
    const ps = pos(); let best = -1, bd = 1e9;
    ps.forEach((q, i) => { const dd = Math.hypot(q.x - p.x, q.y - p.y); if (dd < bd) { bd = dd; best = i; } });
    if (bd > 40) return;
    sel = best; drag = best; svg.setPointerCapture(e.pointerId); draw();
  });
  svg.addEventListener('pointermove', e => {
    if (drag < 0) return;
    const r = Math.max(1, Math.min(10, Math.round(1 + (toSvg(e).x - X0 - 12) / (X1 - X0 - 24) * 9)));
    if (r !== v[drag]) { v[drag] = r; changed(); }
  });
  const up = () => { drag = -1; };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);

  function draw() {
    const st = stats(), k = [], ps = pos();
    const sameAsRank = v.slice().sort((a, b) => a - b).every((x, i) => x === i + 1);   // ratings 1..10, each once
    k.push(s('text', { x: X0, y: 22, fill: C.ink, 'font-size': 14 * F }, sameAsRank ? 'Both groups in one line: rating (= rank here)' : 'Both groups in one line, in order of rating'));
    k.push(s('line', { x1: X0, x2: X1, y1: AY, y2: AY, stroke: C.muted, 'stroke-width': 2 }));
    for (let r = 1; r <= 10; r++) k.push(s('text', { x: vx(r), y: AY + 22, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', 'font-family': mono }, r));
    ps.forEach((q, i) => k.push(s('circle', { cx: q.x, cy: q.y, r: 10 * F, fill: col(i), 'fill-opacity': .85, stroke: i === sel ? C.ink : 'none', 'stroke-width': 3 })));
    // 5 x 5 contest
    const o = st.old.map((x, i) => ({ x, i })).sort((a, b) => a.x - b.x), n = st.nw.map((x, i) => ({ x, i: i + 5 })).sort((a, b) => a.x - b.x);
    k.push(s('text', { x: X0, y: GY - 42 * F, fill: C.ink, 'font-size': 13 * F }, '25 pairs: rows = old, columns = new'));
    n.forEach((c, j) => k.push(s('text', { x: GX + (j + 0.5) * CS, y: GY - 8, fill: C.cyan, 'font-size': 13 * F, 'text-anchor': 'middle', 'font-family': mono, 'font-weight': 700 }, c.x)));
    o.forEach((r, i) => {
      k.push(s('text', { x: GX - 10, y: GY + (i + 0.5) * CS + 5 * F, fill: C.amber, 'font-size': 13 * F, 'text-anchor': 'end', 'font-family': mono, 'font-weight': 700 }, r.x));
      n.forEach((c, j) => {
        const f = r.x > c.x ? C.amber : r.x < c.x ? C.cyan : C.violet;
        k.push(s('rect', { x: GX + j * CS + 2, y: GY + i * CS + 2, width: CS - 4, height: CS - 4, rx: 4, fill: f, 'fill-opacity': r.x === c.x ? .8 : .55 }));
      });
    });
    const LX = NARROW ? X0 : GX + 5 * CS + 30, LY = NARROW ? GY + 5 * CS + 24 * F : GY + 20;
    [[`old wins: ${fmt(st.oldWins)}`, C.amber], [`new wins: ${fmt(st.newWins)}`, C.cyan], [NARROW ? `ties: ${st.ties}` : `ties: ${st.ties} (half each)`, C.violet]].forEach(([t, c], i) =>
      k.push(s('text', NARROW ? { x: X0 + i * (X1 - X0) / 3, y: LY, fill: c, 'font-size': 13 * F } : { x: LX, y: LY + i * 26, fill: c, 'font-size': 15 }, t)));
    if (!NARROW) k.push(s('text', { x: LX, y: LY + 90, fill: C.ink, 'font-size': 18, 'font-weight': 700, 'font-family': mono }, `U = ${fmt(st.U)}`));
    // null distribution of U over all 252 splits
    const top = Math.max(...st.dist), bw = (X1 - X0) / 51;
    k.push(s('text', { x: X0, y: BB - BH - 16, fill: C.muted, 'font-size': 13 * F }, 'All 252 splits: U for the “old” group'));
    st.dist.forEach((c, j) => {
      if (!c) return;
      const hh = c / top * BH, tail = Math.abs(j / 2 - 12.5) >= Math.abs(st.U - 12.5) - 1e-9;
      k.push(s('rect', { x: X0 + j * bw + 0.5, y: BB - hh, width: Math.max(1, bw * (st.ties ? 1 : 2) - 1), height: hh, fill: tail ? C.amber : C.cyan, 'fill-opacity': tail ? .9 : .4 }));
    });
    k.push(s('line', { x1: X0, x2: X1, y1: BB, y2: BB, stroke: C.muted }));
    [0, 12.5, 25].forEach(u => k.push(s('text', { x: X0 + (u * 2 + 1) * bw, y: BB + 18, fill: C.muted, 'font-size': 13 * F, 'text-anchor': u ? (u === 25 ? 'end' : 'middle') : 'start', 'font-family': mono }, fmt(u))));
    k.push(s('text', { x: X1, y: BB + 36, fill: C.amber, 'font-size': 13 * F, 'text-anchor': 'end' }, 'amber = as lopsided as ours'));
    svg.replaceChildren(...k);

    const ranks = st.old.slice().sort((a, b) => a - b).map(x => fmt(st.rank(x)));
    const lines = [`U = old wins + ½ × ties = ${fmt(st.U)} of 25`, `fair split ≈ 12.5 each`,
      `shortcut: old rank sum ${ranks.join('+')} = ${fmt(st.R)}`, `U = ${fmt(st.R)} − 15 = ${fmt(st.R - 15)}`,
      [`p = ${st.extreme} / 252 = ${fp(st.p)} (both sides)`, C.amber],
      [st.p < 0.05 ? 'below 0.05 → reject “no difference”' : 'not below 0.05 → cannot reject “no difference”', st.p < 0.05 ? C.green : C.muted]];
    if (sim) lines.push([`shuffles: ${sim.hit} of ${sim.n} as lopsided (${(100 * sim.hit / Math.max(1, sim.n)).toFixed(1)}%)`, C.cyan]);
    fbox(box, lines);
    note.textContent = st.ties ? 'Tied ratings share an average rank. Our exact count of all 252 splits already handles ties; quick bell-curve versions add a small tie correction.'
      : 'Only the order matters: moving a rating changes U only when it passes a rating from the other group.';
    selLab.textContent = `${sel < 5 ? 'Old' : 'New'} customer: rating ${v[sel]}`;
    chal.update({ U: st.U, p: st.p, ties: st.ties, lesson: v.every((x, i) => x === [...L_OLD, ...L_NEW][i]), sims: sim ? sim.n : 0 });
  }
  draw();
  return () => cancelAnimationFrame(anim);
}
