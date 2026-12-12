// 7.3.7 Try it: the sign test.
// Nine agents, one change each (old minus new minutes). The learner drags dots or steps one agent,
// sees only the signs kept, zeros set aside, the exact binomial p-value (both sides), and can flip
// fair coins for 1,000 luck-only weeks to see how often a split this lopsided appears.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const NAMES = 'ABCDEFGHI'.split(''), LESSON = [3, 4, -1, 5, 6, -2, 7, 8, 0], LO = -10, HI = 12;
  let d = LESSON.slice(), sel = 7, sim = null, anim = 0;

  const svg = s('svg', { viewBox: '0 0 700 470', style: 'touch-action:pan-y' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLab = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the sign test'),
    h('p', { class: 'sub' }, 'Each dot is one agent’s change: minutes saved with the new script. Drag a dot, or tap it and use the buttons. The sign test keeps only plus or minus and drops the zeros.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row', style: { alignItems: 'center' } },
          btn('◀ −1 minute', () => nudge(-1)), btn('+1 minute ▶', () => nudge(1)), selLab),
        h('div', { class: 'sim-row' },
          btn('Flip coins: 1,000 luck-only weeks', runSim, 'go'),
          btn('New data (random)', fresh),
          btn('Lesson data', () => { d = LESSON.slice(); sel = 7; changed(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const choose = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };
  function stats() {
    const plus = d.filter(v => v > 0).length, minus = d.filter(v => v < 0).length, zero = 9 - plus - minus, n = plus + minus;
    const k = Math.min(plus, minus), all = Math.pow(2, n);
    let one = 0; for (let i = 0; i <= k; i++) one += choose(n, i);
    const both = n === 0 || 2 * k === n ? all : 2 * one;
    return { plus, minus, zero, n, k, all, one, both, p: Math.min(1, both / all) };
  }
  const fp = p => p >= 0.9995 ? '1' : p.toFixed(3);
  const sg = v => v > 0 ? '+' + v : v < 0 ? '−' + -v : '0';

  const chal = challenges(ch, [
    { text: 'With the lesson data, flip coins for 1,000 luck-only weeks. Does luck give a split this lopsided about 29 times in 100?',
      check: st => st.lesson && st.sims >= 1000,
      why: 'Yes: 74 of 256 patterns are as lopsided, p ≈ 0.289. Six plus out of eight is quite common by luck.' },
    { text: 'Make agent H’s change huge (+12) and keep every sign the same. Does the p-value move?',
      check: st => st.d[7] === 12 && st.d.every((v, i) => Math.sign(v) === Math.sign(LESSON[i])),
      why: 'No: a huge change still counts as just one plus. One wild value cannot fool the sign test.' },
    { text: 'Go back to the lesson data and turn agent I’s zero into a plus. Does p go up or down?',
      check: st => st.d[8] > 0 && st.d.slice(0, 8).every((v, i) => v === LESSON[i]),
      why: 'Down to 0.180: now 9 coins, and 2 × 46 = 92 of 512 patterns are as lopsided. Still above 0.05.' },
    { text: 'Change the signs until the sign test finds evidence (p below 0.05).',
      check: st => st.p < 0.05,
      why: 'Right: it takes a very lopsided split, like 8 plus and 0 minus (p = 2/256 ≈ 0.008), or 8 plus and 1 minus (p ≈ 0.039).' },
  ]);

  // geometry
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.25 : 1;
  const X0 = 24, X1 = VW - 24, AY = 150, SY = 205, BB = 420, BH = 110;
  svg.setAttribute('viewBox', `0 0 ${VW} 470`);
  const vx = v => X0 + (v - LO) / (HI - LO) * (X1 - X0);
  const mono = 'Consolas, monospace';
  function pos() {           // dot positions: equal values stack upward
    const seen = {}, cnt = {};
    d.forEach(v => { cnt[v] = (cnt[v] || 0) + 1; });
    const most = Math.max(...Object.values(cnt)), gap = most > 1 ? Math.min(24 * F, (AY - 70) / (most - 1)) : 0;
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
        let m = 0; for (let j = 0; j < st.n; j++) if (Math.random() < 0.5) m++;
        sim.n++; if (Math.min(m, st.n - m) <= st.k) sim.hit++;
      }
      draw(); if (sim.n < 1000) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  // drag: pick the nearest dot, then move it along the line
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
    // number line
    k.push(s('text', { x: X0, y: 22, fill: C.ink, 'font-size': 14 * F }, 'Minutes saved per agent (old − new)'));
    k.push(s('line', { x1: vx(0), x2: vx(0), y1: AY - 105, y2: AY, stroke: C.line, 'stroke-dasharray': '4 4' }),
      s('line', { x1: X0, x2: X1, y1: AY, y2: AY, stroke: C.muted, 'stroke-width': 2 }));
    for (let v = NARROW ? -8 : LO; v <= HI; v += NARROW ? 4 : 2)   // phone: −8 … +12, so 0 is labelled
      k.push(s('text', { x: vx(v), y: AY + 20, fill: C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', 'font-family': mono }, sg(v)));
    ps.forEach((q, i) => {
      k.push(s('circle', { cx: q.x, cy: q.y, r: NARROW ? 9 : 11, fill: col(d[i]), 'fill-opacity': .85, stroke: i === sel ? C.ink : 'none', 'stroke-width': 3 }),
        s('text', { x: q.x, y: q.y + 4.5, fill: '#06202a', 'font-size': 13, 'font-weight': 700, 'text-anchor': 'middle' }, NAMES[i]));
    });
    // signs row
    k.push(s('text', { x: X0, y: SY - 12, fill: C.muted, 'font-size': 13 * F }, 'Keep only the signs:'));
    const sw = (X1 - X0) / 9;
    d.forEach((v, i) => k.push(s('text', { x: X0 + sw * (i + 0.5), y: SY + 22, fill: col(v), 'font-size': 26 * F, 'font-weight': 700, 'text-anchor': 'middle', 'font-family': mono, opacity: v ? 1 : .45 }, v > 0 ? '+' : v < 0 ? '−' : '0')));
    k.push(s('text', { x: X0, y: SY + 48, fill: C.ink, 'font-size': 13 * F }, `${st.plus} plus · ${st.minus} minus · ${st.zero} zero set aside`));
    // binomial bars: how many minus signs among n fair coins
    if (st.n > 0) {
      const bw = (X1 - X0) / (st.n + 1), top = choose(st.n, Math.floor(st.n / 2));
      k.push(s('text', { x: X0, y: BB - BH - 22, fill: C.muted, 'font-size': 13 * F }, NARROW ? `${st.n} fair coins: patterns` : `${st.n} fair coins: patterns for each number of minus signs`));
      for (let m = 0; m <= st.n; m++) {
        const c = choose(st.n, m), hh = c / top * BH, tail = Math.min(m, st.n - m) <= st.k;
        k.push(s('rect', { x: X0 + m * bw + 2, y: BB - hh, width: bw - 4, height: hh, fill: tail ? C.amber : C.cyan, 'fill-opacity': tail ? .85 : .35 }),
          s('text', { x: X0 + (m + 0.5) * bw, y: BB + 18, fill: m === st.minus ? C.pink : C.muted, 'font-size': 13 * F, 'text-anchor': 'middle', 'font-family': mono, 'font-weight': m === st.minus ? 700 : 400 }, m));
      }
      k.push(s('text', { x: X0, y: BB + 40, fill: C.muted, 'font-size': 13 * F }, 'minus signs'),
        s('text', { x: X1, y: BB + 40, fill: C.amber, 'font-size': 13 * F, 'text-anchor': 'end' }, 'amber = as lopsided as ours'));
    } else k.push(s('text', { x: (X0 + X1) / 2, y: BB - 40, fill: C.muted, 'font-size': 14 * F, 'text-anchor': 'middle' }, 'All changes are zero: nothing to test.'));
    svg.replaceChildren(...k);

    const lines = [`non-zero changes n = ${st.n} (plus ${st.plus}, minus ${st.minus})`];
    if (st.n) {
      lines.push(`patterns: 2^${st.n} = ${st.all}`);
      lines.push(st.n === 2 * st.k ? 'split is exactly even → p = 1'
        : `${st.k} or fewer of the rarer sign: ${Array.from({ length: st.k + 1 }, (_, i) => choose(st.n, i)).join(' + ')} = ${st.one}`);
      if (st.n !== 2 * st.k) lines.push(`both sides: 2 × ${st.one} = ${st.both}`);
      lines.push([`p = ${st.both} / ${st.all} = ${fp(st.p)}`, C.amber]);
      lines.push([st.p < 0.05 ? 'below 0.05 → reject “no difference”' : 'not below 0.05 → cannot reject “no difference”', st.p < 0.05 ? C.green : C.muted]);
    }
    if (sim) lines.push([`coins: ${sim.hit} of ${sim.n} weeks as lopsided (${(100 * sim.hit / Math.max(1, sim.n)).toFixed(1)}%)`, C.cyan]);
    fbox(box, lines);
    note.textContent = st.zero ? 'A zero has no sign, so it is set aside. Sizes are ignored: a change of 1 counts as much as a change of 8.'
      : 'Sizes are ignored: a change of 1 counts as much as a change of 8.';
    selLab.textContent = `Agent ${NAMES[sel]}: ${sg(d[sel])} min`;
    chal.update({ d: d.slice(), ...st, lesson: d.every((v, i) => v === LESSON[i]), sims: sim ? sim.n : 0 });
  }
  draw();
  return () => cancelAnimationFrame(anim);
}
