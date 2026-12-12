// 7.3.8 Try it: the Wilcoxon signed-rank test.
// Nine agents' changes (old minus new minutes). The learner drags dots or steps one agent; the changes
// line up by size, get ranks (ties share the average), get their signs back, and the minus ranks are added.
// The exact p-value counts all 2^n sign patterns. Coin flips build the same answer by luck.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NAMES = 'ABCDEFGHI'.split(''), LESSON = [3, 4, -1, 5, 6, -2, 7, 8, 0], LO = -10, HI = 12;
  let d = LESSON.slice(), sel = 7, sim = null, anim = 0;

  const svg = s('svg', { viewBox: '0 0 700 520', style: 'touch-action:pan-y' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the Wilcoxon signed-rank test'),
    h('p', { class: 'sub' }, 'Each dot is one agent’s change in minutes. Drag a dot, or tap it and use the buttons. The test ranks the sizes, gives each rank its sign back, and adds up the minus ranks.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } },
          btn('◀ −1 minute', () => nudge(-1)), btn('+1 minute ▶', () => nudge(1)), selLab),
        h('div', { class: 'sim-row' },
          btn('Flip signs: 1,000 luck-only weeks', runSim, 'go'),
          btn('New data (random)', fresh),
          btn('Lesson data', () => { d = LESSON.slice(); sel = 7; changed(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const choose = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };
  function stats() {
    const nz = d.map((v, i) => ({ v, i })).filter(o => o.v !== 0).sort((a, b) => Math.abs(a.v) - Math.abs(b.v));
    const n = nz.length;
    for (let a = 0; a < n;) {               // ranks, doubled to stay whole numbers; ties share the average
      let b = a; while (b + 1 < n && Math.abs(nz[b + 1].v) === Math.abs(nz[a].v)) b++;
      for (let j = a; j <= b; j++) nz[j].r2 = a + b + 2;
      a = b + 1;
    }
    const T2 = n * (n + 1), Wm2 = nz.filter(o => o.v < 0).reduce((t, o) => t + o.r2, 0);
    const dist = new Array(T2 + 1).fill(0); let extreme = 0;
    for (let m = 0; m < (1 << n); m++) {
      let w = 0; for (let j = 0; j < n; j++) if (m >> j & 1) w += nz[j].r2;
      dist[w]++; if (Math.abs(2 * w - T2) >= Math.abs(2 * Wm2 - T2)) extreme++;
    }
    const plus = nz.filter(o => o.v > 0).length, minus = n - plus, k = Math.min(plus, minus);
    let one = 0; for (let i = 0; i <= k; i++) one += choose(n, i);
    const signP = n === 0 || 2 * k === n ? 1 : Math.min(1, 2 * one / Math.pow(2, n));
    return { nz, n, plus, minus, zero: 9 - n, T2, Wm2, dist, extreme, all: 1 << n, p: extreme / (1 << n), signP,
      tie: nz.some((o, j) => j > 0 && Math.abs(o.v) === Math.abs(nz[j - 1].v)) };   // a tie of 3 has a whole-number rank, so test sizes
  }
  const fp = p => p >= 0.9995 ? '1' : p.toFixed(3);
  const sg = v => v > 0 ? '+' + v : v < 0 ? '−' + -v : '0';
  const half = x2 => fmt(x2 / 2);

  const chal = challenges(ch, [
    { text: 'With the lesson data, flip signs for 1,000 luck-only weeks. How often is the minus sum as lopsided as 3?',
      check: st => st.lesson && st.sims >= 1000,
      why: 'About 4 times in 100: 10 of 256 patterns, p ≈ 0.039. The sign test said 0.289 for the same data.' },
    { text: 'Make agent H’s change huge (+12). Do the ranks or the p-value change?',
      check: st => st.d[7] === 12 && st.d.every((v, i) => i === 7 || v === LESSON[i]),
      why: 'No: like +80 in the video, +12 is still the biggest change, so it keeps rank 8. Ranks are safe from wild values.' },
    { text: 'Keep 6 plus and 2 minus, but change the sizes until p is 0.05 or more.',
      check: st => st.plus === 6 && st.minus === 2 && st.p >= 0.05,
      why: 'Right: bigger minus changes get bigger ranks, so the minus sum grows and looks less lopsided.' },
    { text: 'Make two changes the same size (ignoring the sign). Which rank do they get?',
      check: st => st.tie,
      why: 'They share the average of their places: for example places 4 and 5 both get rank 4.5.' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 24, X1 = VW - 24, AY = 130, TY = 205, BB = 470, BH = 100;
  svg.setAttribute('viewBox', `0 0 ${VW} 520`);
  const vx = v => X0 + (v - LO) / (HI - LO) * (X1 - X0);
  const mono = 'Consolas, monospace';
  function pos() {
    const seen = {}, cnt = {};
    d.forEach(v => { cnt[v] = (cnt[v] || 0) + 1; });
    const most = Math.max(...Object.values(cnt)), gap = most > 1 ? Math.min(24 * F, (AY - 60) / (most - 1)) : 0;
    return d.map(v => { const k = seen[v] = (seen[v] || 0) + 1; return { x: vx(v), y: AY - 14 - (k - 1) * gap }; });
  }

  function nudge(k) { d[sel] = Math.max(LO, Math.min(HI, d[sel] + k)); changed(); }
  function fresh() { const shift = Math.floor(Math.random() * 5) - 1; d = d.map(() => Math.max(LO, Math.min(HI, shift + Math.round((Math.random() - 0.5) * 12)))); changed(); }
  function changed() { cancelAnimationFrame(anim); sim = null; draw(); }
  function runSim() {
    cancelAnimationFrame(anim);
    const st = stats(); if (!st.n) return;   // all zeros: nothing to flip
    sim = { n: 0, hit: 0 };
    const step = () => {
      for (let t = 0; t < 40 && sim.n < 1000; t++) {
        let w = 0; st.nz.forEach(o => { if (Math.random() < 0.5) w += o.r2; });
        sim.n++; if (Math.abs(2 * w - st.T2) >= Math.abs(2 * st.Wm2 - st.T2)) sim.hit++;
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
    const v = Math.max(LO, Math.min(HI, Math.round(LO + (toSvg(e).x - X0) / (X1 - X0) * (HI - LO))));
    if (v !== d[drag]) { d[drag] = v; changed(); }
  });
  const up = () => { drag = -1; };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);

  function draw() {
    const st = stats(), k = [], ps = pos();
    const col = v => v > 0 ? C.green : v < 0 ? C.pink : C.muted;
    k.push(s('text', { x: X0, y: 22, fill: C.ink, 'font-size': 14 * F }, 'Minutes saved per agent (old − new)'));
    k.push(s('line', { x1: vx(0), x2: vx(0), y1: AY - 90, y2: AY, stroke: C.line, 'stroke-dasharray': '4 4' }),
      s('line', { x1: X0, x2: X1, y1: AY, y2: AY, stroke: C.muted, 'stroke-width': 2 }));
    for (let v = NARROW ? -8 : LO; v <= HI; v += NARROW ? 4 : 2)   // phone: −8 … +12, so 0 is labelled
      k.push(s('text', { x: vx(v), y: AY + 20, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', 'font-family': mono }, sg(v)));
    ps.forEach((q, i) => k.push(
      s('circle', { cx: q.x, cy: q.y, r: NARROW ? 9 : 11, fill: col(d[i]), 'fill-opacity': .85, stroke: i === sel ? C.ink : 'none', 'stroke-width': 3 }),
      s('text', { x: q.x, y: q.y + 4.5, fill: '#06202a', 'font-size': 13, 'font-weight': 700, 'text-anchor': 'middle' }, NAMES[i])));
    // tiles: sizes in order, rank below, colour = sign
    k.push(s('text', { x: X0, y: TY - 26, fill: C.muted, 'font-size': 13 * F }, 'Line up the sizes, smallest first (zeros set aside):'));
    const tw = (X1 - X0) / 9, th = 34 * F;
    st.nz.forEach((o, j) => {
      const x = X0 + j * tw;
      k.push(s('rect', { x: x + 2, y: TY - 10, width: tw - 4, height: th, rx: 6, fill: col(o.v), 'fill-opacity': .22, stroke: col(o.v) }),
        s('text', { x: x + tw / 2, y: TY - 10 + th / 2 + 6 * F, fill: col(o.v), 'font-size': 16 * F, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': mono }, (o.v < 0 ? '−' : '+') + Math.abs(o.v)),
        s('text', { x: x + tw / 2, y: TY + th + 14 * F, fill: C.ink, 'font-size': 13 * F, 'text-anchor': 'middle', 'font-family': mono }, half(o.r2)));
    });
    k.push(s('text', { x: X1, y: TY + th + 38 * F, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'end' }, '↑ rank (place in the line)'));
    // the null distribution of the minus sum over all sign patterns
    if (st.n) {
      const top = Math.max(...st.dist), bw = (X1 - X0) / (st.T2 + 1);
      k.push(s('text', { x: X0, y: BB - BH - 14, fill: C.muted, 'font-size': 13 * F }, `All ${st.all} sign patterns: minus sum of ranks`));
      st.dist.forEach((c, w) => {
        if (!c) return;
        const hh = c / top * BH, tail = Math.abs(2 * w - st.T2) >= Math.abs(2 * st.Wm2 - st.T2);
        k.push(s('rect', { x: X0 + w * bw + 0.5, y: BB - hh, width: Math.max(1, bw * (st.tie ? 1 : 2) - 1), height: hh, fill: tail ? C.amber : C.cyan, 'fill-opacity': tail ? .9 : .4 }));
      });
      const ox = X0 + (st.Wm2 + 0.5) * bw;
      k.push(s('line', { x1: X0, x2: X1, y1: BB, y2: BB, stroke: C.muted }),
        s('line', { x1: ox, x2: ox, y1: BB, y2: BB + 8, stroke: C.pink, 'stroke-width': 3 }),
        s('text', { x: Math.max(X0 + 30, Math.min(X1 - 40 * F, ox)), y: BB + 26, fill: C.pink, 'font-size': 13 * F, 'text-anchor': 'middle', 'font-weight': 700 }, `ours: ${half(st.Wm2)}`),
        s('text', { x: X1, y: BB - BH - 14 + 18 * F, fill: C.amber, 'font-size': 13 * F, 'text-anchor': 'end' }, 'amber = as lopsided'));
    } else k.push(s('text', { x: (X0 + X1) / 2, y: BB - 40, fill: C.muted, 'font-size': 14 * F, 'text-anchor': 'middle' }, 'All changes are zero: nothing to test.'));
    svg.replaceChildren(...k);

    const mins = st.nz.filter(o => o.v < 0).map(o => half(o.r2)), plus = st.nz.filter(o => o.v > 0).map(o => half(o.r2));
    const lines = [`minus ranks: ${mins.join(' + ') || 'none'} = ${half(st.Wm2)}`,
      `plus ranks:  ${plus.length > 4 ? plus.slice(0, 3).join(' + ') + ' + …' : plus.join(' + ') || 'none'} = ${half(st.T2 - st.Wm2)}`,
      `all ranks = ${half(st.T2)}, fair split ≈ ${half(st.T2 / 2)} each`, `W = minus sum = ${half(st.Wm2)}`];
    if (st.n) lines.push([`p = ${st.extreme} / ${st.all} = ${fp(st.p)} (both sides)`, C.amber],
      [st.p < 0.05 ? 'below 0.05 → reject “no difference”' : 'not below 0.05 → cannot reject “no difference”', st.p < 0.05 ? C.green : C.muted],
      [`sign test, same data: p = ${fp(st.signP)}`, C.muted]);
    if (sim) lines.push([`luck: ${sim.hit} of ${sim.n} weeks as lopsided (${(100 * sim.hit / Math.max(1, sim.n)).toFixed(1)}%)`, C.cyan]);
    fbox(box, lines);
    note.textContent = st.tie ? 'Equal sizes share the average of their places. The exact count still uses every sign pattern.'
      : 'A tiny minus now gets a small rank, so it counts less than a big plus. That is the information the sign test threw away.';
    selLab.textContent = `Agent ${NAMES[sel]}: ${sg(d[sel])} min`;
    chal.update({ d: d.slice(), plus: st.plus, minus: st.minus, p: st.p, tie: st.tie, lesson: d.every((v, i) => v === LESSON[i]), sims: sim ? sim.n : 0 });
  }
  draw();
  return () => cancelAnimationFrame(anim);
}
