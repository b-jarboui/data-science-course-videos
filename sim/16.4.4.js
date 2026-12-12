// 16.4.4 Try it: a variogram. Four sensors on a street; change readings and watch semivariance at each distance.
// Semivariance = half the mean squared difference between readings at that distance.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const POS = [0, 100, 300, 400], NAMES = ['A', 'B', 'C', 'D'], START = [18, 18, 22, 22], LAGS = [100, 200, 300, 400];
  let t = START.slice(), sel = 1, lag = 200, bumped = false;

  const svg = s('svg', { viewBox: '0 0 480 330', role: 'img', 'aria-label': 'Sensors and variogram' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  const lagRow = h('div', { class: 'sim-row' });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: build a variogram'),
    h('p', { class: 'sub' }, 'Tap a sensor and use −1 / +1 to change its temperature. Each dot is the semivariance of all pairs at one distance.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('−1 °C', () => bump(-1)), btn('+1 °C', () => bump(1)), selLabel),
        lagRow,
        h('div', { class: 'sim-row' },
          btn('New readings (random)', () => { t = t.map(() => rnd(15, 25)); bumped = false; draw(); }, 'go'),
          btn('Start again', () => { t = START.slice(); bumped = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function bump(d) { t[sel] = Math.max(10, Math.min(30, t[sel] + d)); bumped = true; draw(); }
  const pairsAt = d => { const p = []; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (POS[j] - POS[i] === d) p.push([i, j]); return p; };
  const gamma = d => { const p = pairsAt(d); return p.reduce((a, [i, j]) => a + (t[i] - t[j]) ** 2, 0) / p.length / 2; };
  const chal = challenges(ch, [
    { text: 'Make every dot sit at a height of zero.', check: st => st.bumped && st.g.every(v => v === 0),
      why: 'Zero means no difference at any distance: all four readings are the same.' },
    { text: 'Make the semivariance at 200 m exactly 2.', check: st => st.bumped && st.g[1] === 2,
      why: 'B and C differ by 2 degrees: 2 × 2 = 4, and half of 4 is 2.' },
    { text: 'Make the pair 400 m apart more similar than the pairs 100 m apart.', check: st => st.bumped && st.g[3] < st.g[0],
      why: 'Then far sensors look more alike than near ones, the opposite of our street. Always look at your own data.' },
  ]);

  const T = (x, y, txt, fill, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, txt);
  const SX = e => 70 + e * 0.85, SY = 46;
  svg.addEventListener('click', ev => {
    const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse());
    if (q.y > 95) return;
    let best = 0; POS.forEach((e, i) => { if (Math.abs(SX(e) - q.x) < Math.abs(SX(POS[best]) - q.x)) best = i; });
    sel = best; draw();
  });

  function draw() {
    const g = LAGS.map(gamma), k = [];
    // street
    k.push(s('line', { x1: SX(0) - 20, x2: SX(400) + 20, y1: SY, y2: SY, stroke: '#3b4a75', 'stroke-width': 8, 'stroke-linecap': 'round' }));
    pairsAt(lag).forEach(([i, j], n) => k.push(s('path', { d: `M${SX(POS[i])},${SY - 14} Q${(SX(POS[i]) + SX(POS[j])) / 2},${SY - 34 - n * 8} ${SX(POS[j])},${SY - 14}`, fill: 'none', stroke: C.amber, 'stroke-width': 2.5 })));
    t.forEach((v, i) => {
      const x = SX(POS[i]);
      k.push(s('circle', { cx: x, cy: SY, r: 14, fill: i === sel ? C.amber : C.cyan, stroke: C.bg, 'stroke-width': 2 }),
        T(x, SY + 5, NAMES[i], '#06202a', 15, 'middle', 700), T(x, SY + 36, `${v}°C`, C.ink, 14));
    });
    // variogram
    const L = 70, R = 450, TOP = 120, B = 280, ymax = Math.max(8, Math.ceil(Math.max(...g) / 4) * 4);
    const X = d => L + (R - L) * d / 400, Y = v => B - (B - TOP) * v / ymax;
    [0, ymax / 2, ymax].forEach(v => k.push(s('line', { x1: L, x2: R, y1: Y(v), y2: Y(v), stroke: C.line }), T(L - 8, Y(v) + 5, fmt(v), C.muted, 14, 'end')));
    LAGS.forEach(d => k.push(T(X(d), B + 20, d, d === lag ? C.amber : C.muted, 14)));
    k.push(T(L, TOP - 12, 'semivariance (°C²)', C.ink, 14, 'start'), T((L + R) / 2, B + 42, 'distance between sensors (m)', C.muted, 14),
      s('polyline', { points: LAGS.map((d, i) => `${X(d)},${Y(g[i])}`).join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 2, 'stroke-dasharray': '5 5' }));
    LAGS.forEach((d, i) => k.push(s('circle', { cx: X(d), cy: Y(g[i]), r: d === lag ? 9 : 7, fill: d === lag ? C.amber : C.cyan })));
    svg.replaceChildren(...k);

    lagRow.replaceChildren(...LAGS.map(d => btn(`${d} m`, () => { lag = d; draw(); }, d === lag ? 'go' : '')));
    selLabel.textContent = `Selected: ${NAMES[sel]} (${t[sel]} °C)`;
    const p = pairsAt(lag), sq = p.map(([i, j]) => (t[i] - t[j]) ** 2), gl = g[LAGS.indexOf(lag)];
    fbox(box, [`Pairs ${lag} m apart:`, ...p.map(([i, j], n) => `${NAMES[i]}${NAMES[j]}: (${t[i]} − ${t[j]})² = ${sq[n]}`),
      `mean of squares = ${fmt(sq.reduce((a, b) => a + b, 0) / sq.length)}`,
      [`semivariance = half = ${fmt(gl)} °C²`, C.amber]]);
    note.textContent = 'Tap a distance button to see its pairs. Four sensors give very few pairs, so the pattern may not hold for the whole city.';
    chal.update({ g, bumped });
  }
  draw();
}
