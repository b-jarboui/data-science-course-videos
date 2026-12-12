// 5.3.9 Try it: Markov chains.
// Two states, clear and busy. Transition table: clear → busy 0.1, busy → clear 0.3.
// Step day by day (tomorrow depends only on today), Play, or run 1000 days and watch the share of clear days settle.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 400, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const slider = (label, min, max, step, val, on) => {
    const out = h('b', { style: { minWidth: '3.5em', color: C.amber } });
    const inp = h('input', { type: 'range', min, max, step, value: val, style: { flex: '1 1 8rem' } });
    inp.addEventListener('input', () => on(+inp.value));
    return { el: h('label', { class: 'sim-row', style: { marginTop: '.5rem' } }, h('span', {}, label), inp, out), inp, out };
  };
  let pCB = 0.1, pBC = 0.3, days = [], lastDraw = null, timer = 0;
  const DAYN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const reset = () => { days = [0]; lastDraw = null; };   // Monday is clear (0 = clear, 1 = busy)
  reset();
  const step = () => {
    const today = days[days.length - 1], u = Math.random();
    lastDraw = { u, today };
    days.push(today === 0 ? (u < pCB ? 1 : 0) : (u < pBC ? 0 : 1));
  };
  const stop = () => { clearInterval(timer); timer = 0; };
  const play = () => { if (timer) return stop(); timer = setInterval(() => { step(); if (days.length > 5000) stop(); draw(); }, 120); };

  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const s1 = slider('Clear → busy', 0.05, 0.95, 0.05, pCB, v => { pCB = v; stop(); reset(); draw(); });
  const s2 = slider('Busy → clear', 0.05, 0.95, 0.05, pBC, v => { pBC = v; stop(); reset(); draw(); });
  const playBtn = btn('Play', () => { play(); draw(); }, 'go');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: tomorrow depends only on today'),
    h('p', { class: 'sub' }, 'Monday is clear. Each step draws a uniform number and uses today’s row of the table to pick tomorrow.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Step 1 day', () => { stop(); step(); draw(); }, 'go'), playBtn,
          btn('+1000 days', () => { stop(); for (let i = 0; i < 1000; i++) step(); draw(); }),
          btn('New run (Monday clear)', () => { stop(); reset(); draw(); })),
        s1.el, s2.el),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Step through one week, day by day.',
      check: st => st.n >= 7, why: 'Each day used only today’s row: no memory of the days before.' },
    { text: 'With the lesson’s table, run at least 1000 days. What share is clear?',
      check: st => st.def && st.n >= 1000, why: 'About 75%: the moves into busy (¾ × 0.1) balance the moves out (¼ × 0.3).' },
    { text: 'Change the table so the road is clear half of the days in the long run.',
      check: st => Math.abs(st.pCB - st.pBC) < 1e-9, why: 'When clear→busy equals busy→clear, the two moves balance at one half each.' },
    { text: 'Make busy days very sticky: busy → clear 0.05. Run 300 days and look at the strip.',
      check: st => st.pBC <= 0.05 + 1e-9 && st.n >= 300, why: 'Busy spells now last about 20 days. Still, tomorrow depends only on today.' },
  ]);

  const X0 = NARROW ? 18 : 28, X1 = VW - 18;
  function draw() {
    s1.out.textContent = pCB.toFixed(2); s2.out.textContent = pBC.toFixed(2); playBtn.textContent = timer ? 'Pause' : 'Play';
    const k = [], n = days.length - 1, clear = days.filter(d => d === 0).length, longRun = pBC / (pCB + pBC);
    // transition table
    const tx = NARROW ? [X0, X0 + 130, X0 + 250] : [X0, X0 + 170, X0 + 320];
    k.push(T(tx[0], 26, 'today ↓ / tomorrow →', C.muted, 13, 'start'));
    k.push(T(tx[1] + 30, 52, 'clear', C.cyan, 14, 'middle', 700), T(tx[2] + 30, 52, 'busy', C.pink, 14, 'middle', 700));
    [['clear', 1 - pCB, pCB, C.cyan], ['busy', pBC, 1 - pBC, C.pink]].forEach(([nm, a, b, col], i) => {
      const y = 80 + i * 28, active = days[days.length - 1] === i;
      if (active) k.push(s('rect', { x: tx[0] - 6, y: y - 19, width: tx[2] + 70 - tx[0], height: 26, rx: 6, fill: '#ffffff', 'fill-opacity': .07 }));
      k.push(T(tx[0], y, nm, col, 14, 'start', 700), T(tx[1] + 30, y, a.toFixed(2), C.ink, 14), T(tx[2] + 30, y, b.toFixed(2), C.ink, 14));
    });
    // strip of the last 28 days
    const shown = days.slice(-28), off = days.length - shown.length, cw = (X1 - X0) / 28;
    k.push(T(X0, 160, `LAST ${shown.length} DAYS (from ${DAYN[off % 7]})`, C.muted, 13, 'start', 700));
    shown.forEach((d, i) => {
      k.push(s('rect', { x: X0 + i * cw + 1, y: 172, width: cw - 2, height: 30, rx: 3, fill: d ? C.pink : C.cyan, 'fill-opacity': d ? .85 : .5 }));
    });
    // running share of clear days
    const PT = 260, PB = 360, py = v => PB - v * (PB - PT), lx = i => X0 + i / Math.max(1, n) * (X1 - X0);
    [0, 0.5, 1].forEach(v => k.push(s('line', { x1: X0, x2: X1, y1: py(v), y2: py(v), stroke: C.line })));
    k.push(T(X1, PT - 8, `long run: ${(longRun * 100).toFixed(1)}% clear`, C.amber, 13, 'end', 700));
    k.push(s('line', { x1: X0, x2: X1, y1: py(longRun), y2: py(longRun), stroke: C.amber, 'stroke-dasharray': '7 5', 'stroke-width': 2 }));
    if (n > 0) {
      const stepN = Math.max(1, Math.floor(n / 300)), pts = []; let c = 0;
      for (let i = 0; i <= n; i++) { if (days[i] === 0) c++; if (i % stepN === 0 || i === n) pts.push(`${lx(i)},${py(c / (i + 1))}`); }
      k.push(s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2.5 }));
    }
    k.push(T(X0, PB + 24, `day ${n}: ${clear} of ${n + 1} clear`, C.cyan, 13, 'start', 700));
    svg.replaceChildren(...k);
    const wed = (1 - pCB) * pCB + pCB * (1 - pBC);
    fbox(box, [
      lastDraw ? `draw ${lastDraw.u.toFixed(2)} on the ${lastDraw.today ? 'busy' : 'clear'} row → ${days[days.length - 1] ? 'busy' : 'clear'}` : 'press Step to draw tomorrow',
      `Mon clear → Wed busy:`,
      `  ${(1 - pCB).toFixed(2)}×${pCB.toFixed(2)} + ${pCB.toFixed(2)}×${(1 - pBC).toFixed(2)} = ${wed.toFixed(3)}`,
      [`long run clear = ${pBC.toFixed(2)} ÷ (${pCB.toFixed(2)} + ${pBC.toFixed(2)}) = ${longRun.toFixed(3)}`, C.amber]]);
    note.textContent = 'Each row adds up to 1, because tomorrow must be one of the two states.';
    chal.update({ n, def: Math.abs(pCB - 0.1) < 1e-9 && Math.abs(pBC - 0.3) < 1e-9, pCB, pBC });
  }
  draw();
  return () => clearInterval(timer);
}
