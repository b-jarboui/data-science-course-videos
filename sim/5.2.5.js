// 5.2.5 Try it: exponential lifetimes.
// 100 new sealing heads; each day every working head fails with the same chance 1/(7 × mean weeks).
// Step / Play a day at a time and compare survivors with e^(−t/mean). Then test the memoryless property.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 420, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const slider = (label, min, max, step, val, on) => {
    const out = h('b', { style: { minWidth: '4.5em', color: C.amber } });
    const inp = h('input', { type: 'range', min, max, step, value: val, style: { flex: '1 1 8rem' } });
    inp.addEventListener('input', () => on(+inp.value));
    return { el: h('label', { class: 'sim-row', style: { marginTop: '.5rem' } }, h('span', {}, label), inp, out), inp, out };
  };

  let M = 10, tq = 20, age = 0, alive = [], day = 0, hist = [], timer = 0, playing = false;
  const reset = () => { alive = new Array(100).fill(true); day = 0; hist = [100]; };
  reset();
  const stepDay = () => {
    if (day >= 280) return stop();
    const p = 1 - Math.exp(-1 / (7 * M));   // ≈ 1/(7M); this exact value makes the simulation match e^(−t/M)
    alive = alive.map(a => a && Math.random() >= p); day++; hist.push(alive.filter(Boolean).length);
  };
  const stop = () => { playing = false; clearInterval(timer); timer = 0; };
  const play = () => { if (playing) return stop(); playing = true; timer = setInterval(() => { stepDay(); draw(); }, 60); };

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const sM = slider('Average life', 5, 20, 1, M, v => { M = v; stop(); reset(); draw(); });
  const sT = slider('Last more than', 0, 30, 0.1, tq, v => { tq = v; draw(); });
  const sA = slider('Already worked', 0, 20, 1, age, v => { age = v; draw(); });
  const playBtn = btn('Play', () => { play(); draw(); }, 'go');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the same chance every day'),
    h('p', { class: 'sub' }, 'Follow 100 new heads day by day. Each working head has the same small chance to fail each day. Then ask how long a head lasts.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Step 1 day', () => { stop(); stepDay(); draw(); }), playBtn,
          btn('Jump 10 weeks', () => { stop(); for (let i = 0; i < 70; i++) stepDay(); draw(); }),
          btn('New heads (reset)', () => { stop(); reset(); draw(); })),
        sM.el, sT.el, sA.el),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With average life 10 weeks, what is the chance a new head lasts more than 10 weeks?',
      check: st => st.M === 10 && Math.abs(st.tq - 10) < 1e-9, why: 'e^(−10/10) = 1/e ≈ 0.37: about 37 heads in 100.' },
    { text: 'Run 100 new heads for 70 days (10 weeks). How many are left?',
      check: st => st.M === 10 && st.day === 70, why: 'About 37, give or take a few by chance: the group shrinks by the same share every day.' },
    { text: 'Average life 10 weeks: a head has already worked 10 weeks. Set “last more than” to 5. Compare with a new head.',
      check: st => st.M === 10 && st.age === 10 && Math.abs(st.tq - 5) < 1e-9, why: 'Both about 61%: the head does not remember its age. That is the memoryless property.' },
    { text: 'Find the time half the new heads have failed by (chance about 50%).',
      check: st => Math.abs(st.S - 0.5) < 0.006, why: 'About 0.69 × the average life (6.9 weeks for 10): below the average, because a few heads last very long.' },
  ]);

  const X0 = 50, X1 = VW - 14, CT = 170, CB = 360;
  function draw() {
    sM.out.textContent = M + ' wk'; sT.out.textContent = fmt(tq) + ' wk'; sA.out.textContent = age + ' wk';
    playBtn.textContent = playing ? 'Pause' : 'Play';
    const k = [], n = alive.filter(Boolean).length;
    // 100 heads grid
    const cols = 20, gw = (X1 - X0) / cols;
    alive.forEach((a, i) => k.push(s('circle', { cx: X0 + gw * (i % cols + 0.5), cy: 34 + 22 * Math.floor(i / cols), r: Math.min(8, gw * 0.36), fill: a ? C.cyan : '#3a2033', stroke: a ? 'none' : C.pink, 'stroke-opacity': .5 })));
    // curve: share working vs weeks (0..40)
    const W = 40, px = t => X0 + t / W * (X1 - X0), py = v => CB - v * (CB - CT);
    for (let g = 0; g <= W; g += 10) k.push(s('line', { x1: px(g), x2: px(g), y1: CB, y2: CB + 5, stroke: C.muted }), T(px(g), CB + 22, g, C.muted, 13));
    k.push(T(X1, CB + 42, 'weeks', C.muted, 13, 'end'));
    [0, 0.5, 1].forEach(v => k.push(s('line', { x1: X0, x2: X1, y1: py(v), y2: py(v), stroke: C.line }), T(X0 - 6, py(v) + 5, v * 100 + '%', C.muted, 13, 'end')));
    const cp = []; for (let i = 0; i <= 100; i++) { const t = W * i / 100; cp.push(`${px(t)},${py(Math.exp(-t / M))}`); }
    k.push(s('polyline', { points: cp.join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 2.5 }));
    if (hist.length > 1) k.push(s('polyline', { points: hist.map((v, d) => `${px(d / 7)},${py(v / 100)}`).join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2 }));
    const S = Math.exp(-tq / M), t2 = age + tq;
    k.push(s('line', { x1: px(tq), x2: px(tq), y1: CB, y2: py(S), stroke: C.pink, 'stroke-dasharray': '5 4', 'stroke-width': 2 }),
      s('circle', { cx: px(tq), cy: py(S), r: 6, fill: C.pink }));
    k.push(T(X1, CT - 12, `day ${day} · ${n} of 100 working`, C.cyan, 14, 'end', 700));
    svg.replaceChildren(...k);
    const Sa = Math.exp(-age / M), Sb = Math.exp(-t2 / M);
    fbox(box, [
      `daily chance to fail ≈ 1/${7 * M}`,
      [`new head: chance to last more than ${fmt(tq)} wk`, C.pink],
      [`  = e^(−${fmt(tq)}/${M}) ≈ ${S.toFixed(3)}`, C.pink],
      [`after ${age} wk: chance of ${fmt(tq)} more`, C.violet],
      [`  = e^(−${fmt(t2)}/${M}) ÷ e^(−${age}/${M}) ≈ ${(Sb / Sa).toFixed(3)}`, C.violet],
      [`sim: ${n} of 100 left after ${fmt(Math.round(day / 7 * 10) / 10)} wk`, C.cyan]]);
    note.textContent = 'Amber curve: the model e^(−t/average). Cyan line: your 100 heads. The old-head chance always equals the new-head chance.';
    chal.update({ M, tq, age, day, S });
  }
  draw();
  return () => clearInterval(timer);
}
