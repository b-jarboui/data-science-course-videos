// 6.2.2 Try it: normal approximation intervals.
// Sami's 16 delivery times (mean 30, SD 4). SE = SD ÷ √n = 1. Net = mean ± critical value × SE (1.96 for 95%).
// Tap a dot and move it, change the level, draw new data, and test the recipe's real coverage in a simulation.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 300, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const SAMI = [23, 25, 26, 26, 27, 28, 29, 30, 30, 31, 32, 33, 34, 34, 35, 37];
  const LV = [[90, 1.645], [95, 1.96], [99, 2.576]];
  let data = SAMI.slice(), sel = 15, li = 1, test = null, isSami = true, newCount = 0;
  const st = d => { const n = d.length, m = d.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)); return { n, m, sd, se: sd / Math.sqrt(n) }; };
  const runTest = () => {
    const z = LV[li][1]; let hit = 0;
    for (let r = 0; r < 1000; r++) { const d = Array.from({ length: 16 }, () => 30 + 4 * gauss()), q = st(d); if (Math.abs(q.m - 30) <= z * q.se) hit++; }
    test = { hit, lv: LV[li][0] }; draw();
  };
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lvBtns = LV.map(([p], i) => btn(`${p}%`, () => { li = i; test = null; draw(); }));
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  const bump = d => { data[sel] = Math.max(19, Math.min(41, data[sel] + d)); isSami = false; draw(); };
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: estimate ± margin'),
    h('p', { class: 'sub' }, 'The dots are Sami’s 16 delivery times. The net is the mean ± critical value × standard error. Tap a dot and move it with −1 / +1.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('−1', () => bump(-1)), btn('+1', () => bump(1)), selLabel),
        h('div', { class: 'sim-row' }, ...lvBtns),
        h('div', { class: 'sim-row' },
          btn('New data (16 new times)', () => { data = Array.from({ length: 16 }, () => Math.max(19, Math.min(41, Math.round(30 + 4 * gauss())))); isSami = false; newCount++; draw(); }),
          btn('Sami’s data', () => { data = SAMI.slice(); isSami = true; draw(); }),
          btn('Test 1000 samples', runTest, 'go'))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Change the level to 99%, then back to 95%. How does the net change?',
      check: st => st.seen99 && st.li === 1, why: '99% uses 2.576 instead of 1.96: a wider net catches more often but is less precise.' },
    { text: 'On Sami’s data at 95%, move the slowest delivery (37) up to 41 minutes. What happens to the net?',
      check: st => st.li === 1 && st.far, why: 'Sami’s net was 30 ± 1.96 × 1 = 28.04 to 31.96. One far delivery raises the SD to about 4.55, so the net widens to about 28.0 to 32.5.' },
    { text: 'Press “New data” 3 times. Does the net move?',
      check: st => st.newCount >= 3, why: 'Yes: each sample gives a different mean and spread, so a different net.' },
    { text: 'At 95%, test 1000 samples. Does the recipe really catch the truth 95 times in 100?',
      check: st => st.test && st.test.lv === 95, why: 'Usually a bit less, about 93 or 94: the SD of 4 is itself a guess from 16 deliveries. The next lesson fixes this.' },
  ]);

  let seen99 = false;
  const X0 = NARROW ? 18 : 28, X1 = VW - 18, LO = 18, HI = 42, AY = 150;
  const px = v => X0 + (v - LO) / (HI - LO) * (X1 - X0);
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  let pos = [];
  svg.addEventListener('pointerdown', e => { const q = toSvg(e); let b = -1, bd = 30; pos.forEach((o, i) => { const d = Math.hypot(o[0] - q.x, o[1] - q.y); if (d < bd) { bd = d; b = i; } }); if (b >= 0) { sel = b; draw(); } });
  function draw() {
    if (li === 2) seen99 = true;
    lvBtns.forEach((e, i) => e.className = 'sim-btn ' + (i === li ? 'go' : ''));
    const q = st(data), z = LV[li][1], mg = z * q.se, k = [];
    const stack = new Map(); pos = [];
    data.forEach((v, i) => { const c = stack.get(v) || 0; stack.set(v, c + 1); const cx = px(v), cy = AY - 10 - c * 16; pos.push([cx, cy]);
      if (i === sel) k.push(s('circle', { cx, cy, r: 11, fill: 'none', stroke: C.ink, 'stroke-width': 2 }));
      k.push(s('circle', { cx, cy, r: 7, fill: C.cyan, 'fill-opacity': .85 })); });
    k.push(s('line', { x1: X0, x2: X1, y1: AY, y2: AY, stroke: C.line, 'stroke-width': 2 }));
    for (let g = 20; g <= 40; g += NARROW ? 5 : 2) k.push(T(px(g), AY + 22, g, C.muted, 13));
    const ny = 220;
    k.push(s('line', { x1: px(q.m - mg), x2: px(q.m + mg), y1: ny, y2: ny, stroke: C.amber, 'stroke-width': 8, 'stroke-linecap': 'round' }), s('circle', { cx: px(q.m), cy: ny, r: 7, fill: C.ink }));
    k.push(T(Math.max(X0 + 120, Math.min(X1 - 120, px(q.m))), ny - 16, `${LV[li][0]}% net: ${(q.m - mg).toFixed(2)} to ${(q.m + mg).toFixed(2)}`, C.amber, 14, 'middle', 700));
    k.push(T(X1, 268, 'minutes', C.muted, 13, 'end'));
    svg.replaceChildren(...k);
    selLabel.textContent = `Selected: ${data[sel]} min`;
    fbox(box, [
      `mean = ${fmt(Math.round(q.m * 100) / 100)}, SD = ${q.sd.toFixed(2)}`,
      `SE = ${q.sd.toFixed(2)} ÷ √16 = ${q.se.toFixed(3)}`,
      `margin = ${z} × ${q.se.toFixed(3)} = ${mg.toFixed(2)}`,
      [`net: ${(q.m - mg).toFixed(2)} to ${(q.m + mg).toFixed(2)}`, C.amber],
      test ? [`test (${test.lv}%): ${test.hit} of 1000 caught 30`, C.green] : ['test: press “Test 1000 samples”', C.muted]]);
    note.textContent = 'Critical values: 1.645 for 90%, 1.96 for 95%, 2.576 for 99%, read from the normal curve.';
    chal.update({ li, isSami, newCount, test, seen99, far: data.join() === SAMI.slice(0, 15).concat(41).join() });
  }
  draw();
}
