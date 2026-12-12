// 13.1.9 Try it: soft margins. The dividing line stays at 175 g; the machine tries strip widths (the number w)
// and compares objective = w×w÷2 + C × total hinge loss, keeping the best attempt so far.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const PLUM = C.violet, APPLE = C.amber;
  const START = [[50, 0], [150, 0], [175, 0], [175, 1], [200, 1], [300, 1]];   // [weight, 0 plum / 1 apple]
  const PLAN = [0, 0.4, 1, 1.5, 2];                                            // the lesson's attempts, then wider steps
  let fruits = START.map(f => f.slice()), b = 175, lesson = true, rand = false, lineMoved = false;
  let cost = 0.1, w = 0, tries = [], timer = null;
  const r3 = x => Math.round(x * 1000) / 1000;

  const pic = s('svg', { viewBox: '0 0 440 220', role: 'img', 'aria-label': 'Fruits on a weight line with the strip' });
  const curve = s('svg', { viewBox: '0 0 440 170', role: 'img', 'aria-label': 'Objective by attempt' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), chHost = h('div');
  const speed = h('input', { type: 'range', min: 0.5, max: 3, step: 0.5, value: 1, 'aria-label': 'Speed' });
  const wIn = h('input', { type: 'range', min: 0, max: 2, step: 0.1, value: 0, 'aria-label': 'w' });
  const wLab = h('span', {}, 'w = 0');
  const cSel = h('select', { 'aria-label': 'C', style: { minHeight: '44px', font: 'inherit', padding: '0 .5rem' } }, [0.1, 1, 10].map(v => h('option', { value: v }, `C = ${v}`)));
  const playB = btn('Play', toggle);
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: balance a wide strip against mistakes'),
    h('p', { class: 'sub' }, 'Purple circles are plums, orange squares are apples. The dividing line stays fixed. Each attempt tries one value of w: a larger w makes the strip narrower. The machine keeps the attempt with the smallest objective.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, pic,
        h('div', { class: 'sim-row' }, btn('Step', () => { pause(); step(); }, 'go'), playB, btn('Reset', reset), h('label', {}, 'Speed ', speed)),
        h('div', { class: 'sim-row' }, h('label', {}, wIn, ' ', wLab), btn('Try this w', () => attempt(+wIn.value)), cSel),
        h('div', { class: 'sim-row' }, btn('◀ line', () => moveLine(-25)), btn('line ▶', () => moveLine(25)),
          btn('New data', newData), btn('Lesson fruits', () => setData(START, true, false))), note),
      h('div', {}, h('div', { class: 'sim-card' }, box, curve), h('div', { class: 'sim-card' }, chHost)))));

  const chal = challenges(chHost, [
    { text: 'With C = 0.1, predict which strip wins, then Step until w = 1 has been tried.',
      check: st => st.lesson && st.cost === 0.1 && [0, 0.4, 1].every(v => st.tried.includes(v)),
      why: 'w = 0.4 wins with 0.44: the wider strip has some violations, but they are cheap when C is small.' },
    { text: 'Press Reset. With C = 0.1, reach an objective of 0.44 in at most two attempts by changing w.',
      check: st => st.lesson && st.cost === 0.1 && st.best === 0.44 && st.n <= 2,
      why: 'Try w = 0.4 directly: width penalty 0.08 plus 0.1 × 3.6 = 0.44, the smallest possible here.' },
    { text: 'Set C to 1. Which w gives the smallest objective now?',
      check: st => st.lesson && st.cost === 1 && st.best === 3.5,
      why: 'w = 1 gives 0.5 + 3 = 3.5. Violations cost more now, so the narrower strip wins.' },
    { text: 'Press New data, then move the line until every fruit is on its correct side.',
      check: st => st.rand && st.lineMoved && st.allRight, why: 'Every plum is left of the line and every apple is right of it. Fruits inside the strip may still pay a small hinge loss.' },
  ]);

  const dist = f => (f[0] - b) / 50;                      // grid units, 50 g per grid space
  const signed = (f, ww) => ww * dist(f) * (f[1] ? 1 : -1);
  const hinge = (f, ww) => Math.max(0, 1 - signed(f, ww));
  const total = ww => fruits.reduce((a, f) => a + hinge(f, ww), 0);
  const obj = ww => ww * ww / 2 + cost * total(ww);

  function attempt(ww) { w = r3(ww); wIn.value = w; tries.push({ w, o: r3(obj(w)) }); draw(); }
  function step() {
    const next = PLAN.find(v => v > w + 1e-9 || (!tries.length && v === 0));
    if (next === undefined) { pause(); return; }
    attempt(next);
    if (next === PLAN[PLAN.length - 1]) pause();
  }
  function reset() { pause(); w = 0; wIn.value = 0; tries = []; draw(); }
  function pause() { clearInterval(timer); timer = null; playB.textContent = 'Play'; }
  function toggle() {
    if (timer) return pause();
    playB.textContent = 'Pause';
    timer = setInterval(step, 1100 / +speed.value);
  }
  speed.addEventListener('input', () => { if (timer) { pause(); toggle(); } });
  wIn.addEventListener('input', () => { wLab.textContent = `w = ${fmt(+wIn.value)}`; });
  cSel.addEventListener('change', () => { cost = +cSel.value; tries = tries.map(t => ({ w: t.w, o: r3(obj(t.w)) })); draw(); });

  function setData(d, isLesson, isRand) { fruits = d.map(f => f.slice()); b = 175; lesson = isLesson; rand = isRand; lineMoved = false; reset(); }
  function newData() {
    const d = [];
    for (let i = 0; i < 3; i++) d.push([rnd(0, 8) * 25, 0]);
    for (let i = 0; i < 3; i++) d.push([rnd(6, 14) * 25, 1]);
    setData(d, false, true);
  }
  function moveLine(dx) { b = Math.max(25, Math.min(325, b + dx)); lesson = lesson && b === 175; lineMoved = true; tries = []; draw(); }

  const X = g => 30 + g / 350 * 390, AX = 150;
  const T = (x, y, t, fill = C.muted, size = 13, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, t);

  function draw() {
    wLab.textContent = `w = ${fmt(w)}`;
    const k = [];
    const half = w > 0 ? 50 / w : 1e6, x0 = Math.max(X(0), X(b - half)), x1 = Math.min(X(350), X(b + half));
    k.push(s('rect', { x: x0, y: 30, width: x1 - x0, height: AX - 30, fill: C.cyan, 'fill-opacity': 0.12 }));
    for (let g = 0; g <= 350; g += 50) k.push(s('line', { x1: X(g), x2: X(g), y1: AX - 4, y2: AX + 4, stroke: C.muted }), T(X(g), AX + 20, g));
    k.push(s('line', { x1: X(0), x2: X(350), y1: AX, y2: AX, stroke: C.muted }), T(X(350), AX + 40, 'weight (g) →', C.ink, 14, 'end'),
      s('line', { x1: X(b), x2: X(b), y1: 24, y2: AX, stroke: C.cyan, 'stroke-width': 3 }), T(X(b), 18, `line ${b} g`, C.cyan, 14, 'middle', 700));
    const stack = {};
    fruits.forEach(f => {
      const n = stack[f[0]] = (stack[f[0]] || 0) + 1, x = X(f[0]), y = AX - 16 - (n - 1) * 22, col = f[1] ? APPLE : PLUM;
      const ok = signed(f, 1) > 1e-9;
      k.push(f[1] ? s('rect', { x: x - 9, y: y - 9, width: 18, height: 18, rx: 2, fill: col }) : s('circle', { cx: x, cy: y, r: 10, fill: col }));
      if (!ok) k.push(s('circle', { cx: x, cy: y, r: 14, fill: 'none', stroke: C.pink, 'stroke-width': 2 }));
    });
    k.push(T(X(0), AX + 62, 'pink ring = on the line or on the wrong side', C.pink, 13, 'start'));
    pic.replaceChildren(...k);
    drawCurve();
    const hs = fruits.map(f => hinge(f, w)), best = tries.length ? tries.reduce((a, t) => t.o < a.o ? t : a) : null;
    fbox(box, [
      `attempt ${tries.length}   w = ${fmt(w)}   C = ${cost}`,
      `hinge losses: ${hs.map(v => fmt(r3(v))).join(' + ')}`,
      `total hinge loss = ${fmt(r3(total(w)))}`,
      `width penalty = ${fmt(w)} × ${fmt(w)} ÷ 2 = ${fmt(r3(w * w / 2))}`,
      [`objective = ${fmt(r3(w * w / 2))} + ${cost} × ${fmt(r3(total(w)))} = ${fmt(r3(obj(w)))}`, C.amber],
      [best ? `best so far: w = ${fmt(best.w)}, objective ${fmt(best.o)}` : 'No attempt yet: press Step or Try this w.', C.green]]);
    note.textContent = 'Signed margin = w × distance from the line in grid spaces (+ on the correct side). Hinge loss = 1 − signed margin, or 0 if that is negative.';
    chal.update({ lesson, rand, cost, tried: tries.map(t => t.w), n: tries.length, best: best ? best.o : null,
      allRight: fruits.every(f => signed(f, 1) > 1e-9), lineMoved });
  }
  function drawCurve() {
    const L = 46, R = 420, TOP = 28, B = 130, k = [T(L, 17, 'Objective', C.ink, 14, 'start'), T(R, 162, 'attempt', C.muted, 13, 'end')];
    const top = Math.max(1, ...tries.map(t => t.o)), n = Math.max(4, tries.length);
    const x = i => L + (R - L) * i / n, y = v => B - (B - TOP) * v / top;
    [0, top / 2, top].forEach(v => k.push(s('line', { x1: L, x2: R, y1: y(v), y2: y(v), stroke: C.line }), T(L - 6, y(v) + 4, fmt(Math.round(v * 100) / 100), C.muted, 13, 'end')));
    for (let i = 1; i <= n; i += Math.ceil(n / 5)) k.push(T(x(i), B + 18, i));
    if (tries.length) k.push(s('polyline', { points: tries.map((t, i) => `${x(i + 1)},${y(t.o)}`).join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 2.5 }),
      ...tries.map((t, i) => s('circle', { cx: x(i + 1), cy: y(t.o), r: 4, fill: C.amber })));
    curve.replaceChildren(...k);
  }
  reset();
  return pause;
}
