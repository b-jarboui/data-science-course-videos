// 16.4.6 Try it: spatial block validation. Hide readings, predict each hidden one from the nearest visible sensor,
// and compare random hiding with hiding a whole district (a spatial block).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const POS = [0, 100, 300, 400], NAMES = ['A', 'B', 'C', 'D'], START = [18, 18, 22, 22];
  let t = START.slice(), hid = [false, false, false, false], tests = 0, sumMae = 0;

  const svg = s('svg', { viewBox: '0 0 480 300', role: 'img', 'aria-label': 'Sensors with hidden readings' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: test predictions in a new area'),
    h('p', { class: 'sub' }, 'Tap a sensor to cover or uncover its reading. Each hidden sensor gets the reading of the nearest visible sensor.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Hide B and D', () => setHid([0, 1, 0, 1])), btn('Hide East block', () => setHid([0, 0, 1, 1]), 'go'),
          btn('Hide West block', () => setHid([1, 1, 0, 0])), btn('Uncover all', () => setHid([0, 0, 0, 0]))),
        h('div', { class: 'sim-row' },
          btn('Run 100 random tests', () => { for (let n = 0; n < 100; n++) randomTest(); draw(); }),
          btn('New readings (random)', () => { t = [rnd(15, 20), rnd(15, 20), rnd(20, 25), rnd(20, 25)]; tests = sumMae = 0; draw(); }),
          btn('Start again', () => { t = START.slice(); tests = sumMae = 0; setHid([0, 0, 0, 0]); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function setHid(a) { hid = a.map(Boolean); draw(); }
  function predict(hidden) {
    return hidden.map((hd, i) => {
      if (!hd) return null;
      let best = -1;
      POS.forEach((e, j) => { if (!hidden[j] && (best < 0 || Math.abs(e - POS[i]) < Math.abs(POS[best] - POS[i]))) best = j; });
      return best;
    });
  }
  function mae(hidden) {
    const p = predict(hidden), errs = [];
    p.forEach((j, i) => { if (j !== null && j >= 0) errs.push(Math.abs(t[j] - t[i])); });
    return errs.length && errs.length === hidden.filter(Boolean).length ? errs.reduce((a, b) => a + b, 0) / errs.length : null;
  }
  function randomTest() {
    const i = rnd(0, 3); let j; do { j = rnd(0, 3); } while (j === i);
    const hd = [false, false, false, false]; hd[i] = hd[j] = true;
    sumMae += mae(hd); tests++;
  }
  const chal = challenges(ch, [
    { text: 'Hide sensors B and D. What is the mean absolute error?', check: st => st.key === '0101' && st.m === 0 && st.start,
      why: 'Each hidden sensor still has a visible neighbor in its own district: errors 0 and 0, mean 0.' },
    { text: 'Now hide the whole East block (C and D) with the same rule.', check: st => st.key === '0011' && st.m === 4 && st.start,
      why: 'Both get 18 from B but really read 22: errors 4 and 4, so (4 + 4) ÷ 2 = 4 °C.' },
    { text: 'Run at least 100 random tests. Is random hiding more hopeful than the block test?', check: st => st.tests >= 100,
      why: 'Yes: random hiding often leaves a close neighbor visible, so its average error is lower than in a truly new area.' },
  ]);

  const T = (x, y, txt, fill, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, txt);
  const X = e => 60 + e * 0.9, SY = 80;
  svg.addEventListener('click', ev => {
    const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse());
    if (q.y > 170) return;
    let best = 0; POS.forEach((e, i) => { if (Math.abs(X(e) - q.x) < Math.abs(X(POS[best]) - q.x)) best = i; });
    hid[best] = !hid[best]; draw();
  });

  function draw() {
    const p = predict(hid), m = mae(hid), k = [];
    k.push(s('rect', { x: 20, y: 10, width: X(200) - 20, height: 160, fill: C.cyan, 'fill-opacity': .07 }),
      s('rect', { x: X(200), y: 10, width: 460 - X(200), height: 160, fill: C.pink, 'fill-opacity': .07 }),
      T(30, 28, 'West', C.cyan, 14, 'start', 700), T(450, 28, 'East', C.pink, 14, 'end', 700),
      s('line', { x1: X(0) - 16, x2: X(400) + 16, y1: SY, y2: SY, stroke: '#3b4a75', 'stroke-width': 8, 'stroke-linecap': 'round' }));
    p.forEach((j, i) => { if (j !== null && j >= 0) k.push(s('path', { d: `M${X(POS[j])},${SY + 14} Q${(X(POS[j]) + X(POS[i])) / 2},${SY + 40} ${X(POS[i])},${SY + 14}`, fill: 'none', stroke: C.amber, 'stroke-width': 2.5, 'stroke-dasharray': '5 4' })); });
    t.forEach((v, i) => {
      const x = X(POS[i]);
      k.push(s('circle', { cx: x, cy: SY, r: 14, fill: hid[i] ? C.muted : C.ink }), T(x, SY + 5, NAMES[i], '#06202a', 15, 'middle', 700));
      if (hid[i]) k.push(s('rect', { x: x - 26, y: 36, width: 52, height: 26, rx: 5, fill: C.amber }), T(x, 55, '?', '#06202a', 16, 'middle', 700));
      else k.push(T(x, 55, `${v}°C`, C.ink, 14));
      if (p[i] !== null && p[i] >= 0) k.push(T(x, 136, `pred ${t[p[i]]}`, C.amber, 14), T(x, 156, `err ${Math.abs(t[p[i]] - v)}`, Math.abs(t[p[i]] - v) ? C.pink : C.green, 14, 'middle', 700));
    });
    // comparison bars
    const block = mae([false, false, true, true]), avg = tests ? sumMae / tests : null, mx = Math.max(4, block, avg || 0);
    const bar = (y, label, val, col) => [T(20, y + 17, label, C.ink, 14, 'start'),
      s('rect', { x: 190, y, width: val === null ? 0 : 220 * val / mx, height: 24, rx: 4, fill: col }),
      T(196 + (val === null ? 0 : 220 * val / mx), y + 17, val === null ? 'run tests' : `${fmt(Math.round(val * 100) / 100)} °C`, col, 14, 'start', 700)];
    k.push(T(20, 200, 'Mean absolute error', C.muted, 14, 'start'),
      ...bar(212, `Random (${tests} tests)`, avg, C.cyan), ...bar(250, 'East block hidden', block, C.pink));
    svg.replaceChildren(...k);

    const lines = [];
    p.forEach((j, i) => { if (j !== null && j >= 0) lines.push(`${NAMES[i]}: nearest visible ${NAMES[j]} → ${t[j]}, real ${t[i]}, error ${Math.abs(t[j] - t[i])}`); });
    if (!hid.some(Boolean)) lines.push('Nothing hidden: tap a sensor to hide it.');
    else if (m === null) lines.push(['Every reading is hidden: nothing to predict from.', C.pink]);
    else lines.push(['MAE = sum of errors ÷ number of predictions', C.muted],
      [`MAE = ${fmt(Math.round(m * 100) / 100)} °C`, C.amber]);
    fbox(box, lines);
    note.textContent = 'Four sensors are not enough to tell how large the error will be across the city, but the block test asks the right question.';
    chal.update({ key: hid.map(Number).join(''), m, tests, start: t.join() === START.join() });
  }
  draw();
}
