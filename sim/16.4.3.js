// 16.4.3 Try it: spatial autocorrelation with Moran's I. Four sensors on a street; change readings and the neighbor distance.
// Moran's I = mean of neighbor products ÷ mean of squared deviations.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const POS = [0, 100, 300, 400], NAMES = ['A', 'B', 'C', 'D'], START = [18, 18, 22, 22];
  let t = START.slice(), sel = 1, dist = 100, bumped = false;

  const svg = s('svg', { viewBox: '0 0 480 300', role: 'img', 'aria-label': 'Sensors, neighbor links and deviations' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const selLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  const dIn = h('input', { type: 'range', min: 100, max: 400, step: 100, value: dist, 'aria-label': 'Neighbor distance', oninput: () => { dist = +dIn.value; draw(); } });
  const dOut = h('span');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: do neighbors have similar readings?'),
    h('p', { class: 'sub' }, 'Tap a sensor and use −1 / +1 to change its temperature. Lines join neighbors. Watch Moran’s I.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('−1 °C', () => bump(-1)), btn('+1 °C', () => bump(1)), selLabel),
        h('div', { class: 'sim-row' }, h('label', {}, 'Neighbors if apart ≤ ', dIn, ' ', dOut)),
        h('div', { class: 'sim-row' },
          btn('Swap B and C', () => { [t[1], t[2]] = [t[2], t[1]]; bumped = false; draw(); }, 'go'),
          btn('New readings (random)', () => { t = t.map(() => rnd(15, 25)); bumped = false; draw(); }),
          btn('Start again', () => { t = START.slice(); dist = 100; dIn.value = 100; bumped = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function bump(d) { t[sel] = Math.max(10, Math.min(30, t[sel] + d)); bumped = true; draw(); }
  function moran() {
    const m = t.reduce((a, b) => a + b, 0) / 4, z = t.map(v => v - m);
    const pairs = [];
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (POS[j] - POS[i] <= dist) pairs.push([i, j, z[i] * z[j]]);
    const sq = z.reduce((a, b) => a + b * b, 0) / 4;
    const mp = pairs.length ? pairs.reduce((a, p) => a + 2 * p[2], 0) / (2 * pairs.length) : NaN;
    return { m, z, pairs, sq, mp, I: pairs.length && sq > 0 ? mp / sq : null };
  }
  const r2 = x => Math.round(x * 100) / 100;
  const sgn = x => (x > 0 ? '+' : x < 0 ? '−' : '') + fmt(r2(Math.abs(x)));
  const chal = challenges(ch, [
    { text: 'Press “Swap B and C”. What is Moran’s I now?', check: st => st.I === -1 && st.dist === 100,
      why: 'Every neighbor product is −4 and every squared deviation is 4: −4 ÷ 4 = −1. Neighbors now differ.' },
    { text: 'Go back to the start readings and set the neighbor distance to 200 m. Does I stay at +1?',
      check: st => st.dist === 200 && st.t.join() === START.join(),
      why: 'No: B and C become neighbors with product −4, so I = (8 ÷ 6) ÷ 4 ≈ 0.33. The neighbor rule changes the result.' },
    { text: 'With the neighbor distance at 100 m, use −1 / +1 (not the swap) to make Moran’s I negative.',
      check: st => st.bumped && st.dist === 100 && st.I !== null && st.I < 0,
      why: 'When a neighbor sits on the other side of the mean, its product is negative and pulls I below zero.' },
  ]);

  const T = (x, y, txt, fill, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, txt);
  const X = e => 60 + e * 0.9, SY = 70, TY = v => 280 - (v - 10) * 8;
  svg.addEventListener('click', ev => {
    const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse());
    let best = 0; POS.forEach((e, i) => { if (Math.abs(X(e) - q.x) < Math.abs(X(POS[best]) - q.x)) best = i; });
    sel = best; draw();
  });

  function draw() {
    const R = moran(), k = [];
    k.push(s('line', { x1: X(0) - 20, x2: X(400) + 20, y1: SY, y2: SY, stroke: '#3b4a75', 'stroke-width': 8, 'stroke-linecap': 'round' }));
    R.pairs.forEach(([i, j, p]) => {
      const a = X(POS[i]), b = X(POS[j]), up = 14 + (POS[j] - POS[i]) / 100 * 9;
      k.push(s('path', { d: `M${a},${SY - 14} Q${(a + b) / 2},${SY - 14 - up * 2} ${b},${SY - 14}`, fill: 'none', stroke: p >= 0 ? C.green : C.pink, 'stroke-width': 3 }));
    });
    k.push(s('line', { x1: 30, x2: 460, y1: TY(R.m), y2: TY(R.m), stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '8 6' }),
      T(466, 104, `dashed line = mean ${fmt(r2(R.m))}`, C.amber, 14, 'end', 700));
    t.forEach((v, i) => {
      const x = X(POS[i]), on = i === sel;
      k.push(s('circle', { cx: x, cy: SY, r: 14, fill: on ? C.amber : C.cyan, stroke: C.bg, 'stroke-width': 2 }), T(x, SY + 5, NAMES[i], '#06202a', 15, 'middle', 700),
        s('line', { x1: x, x2: x, y1: TY(R.m), y2: TY(v), stroke: R.z[i] >= 0 ? C.pink : C.cyan, 'stroke-width': 4 }),
        s('circle', { cx: x, cy: TY(v), r: 7, fill: R.z[i] >= 0 ? C.pink : C.cyan }),
        T(x - 12, TY(v) + 5, `${v}°`, C.ink, 14, 'end'), T(x + 12, TY(v) + 5, sgn(R.z[i]), R.z[i] >= 0 ? C.pink : C.cyan, 14, 'start', 700));
    });
    svg.replaceChildren(...k);
    dOut.textContent = `${dist} m`;
    selLabel.textContent = `Selected: ${NAMES[sel]} (${t[sel]} °C)`;
    const lines = [`mean = ${t.join(' + ')} ÷ 4 = ${fmt(r2(R.m))}`,
      ...R.pairs.map(([i, j, p]) => `${NAMES[i]}${NAMES[j]}: ${sgn(R.z[i])} × ${sgn(R.z[j])} = ${sgn(p)} (×2)`)];
    if (!R.pairs.length) lines.push(['No sensors are neighbors: Moran’s I cannot be found.', C.pink]);
    else if (R.sq === 0) lines.push(['All readings equal: no deviations, I cannot be found.', C.pink]);
    else lines.push(`mean of products = ${fmt(r2(R.mp))}`, `mean of squares  = ${fmt(r2(R.sq))}`, [`Moran’s I = ${fmt(r2(R.mp))} ÷ ${fmt(r2(R.sq))} = ${sgn(R.I)}`, C.amber]);
    fbox(box, lines);
    note.textContent = R.I === null ? 'Each neighbor pair is counted twice (A with B, and B with A).'
      : R.I > 0 ? 'Positive I: neighbors tend to have similar readings (green links).' : R.I < 0 ? 'Negative I: neighbors tend to have different readings (pink links).' : 'I is zero: no clear pattern.';
    chal.update({ I: R.I === null ? null : r2(R.I), dist, t: t.slice(), bumped });
  }
  draw();
}
