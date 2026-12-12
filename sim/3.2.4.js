// 3.2.4 Try it: missing versus zero. A zero counts in the total and the count; a missing value counts in neither.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const START = [2, 0, 4, null, 6];              // 1 am .. 5 am, null = missing
  let v = START.slice(), sel = 3, code = false;

  const svg = s('svg', { viewBox: '0 0 480 300' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const lab = h('span', { class: 'sim-note', style: { margin: 0 } });
  const mBtn = btn('', () => { v[sel] = v[sel] === null ? 0 : null; draw(); });
  const cBtn = btn('', () => { code = !code; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: zero or missing?'),
    h('p', { class: 'sub' }, 'Sensor A, one reading per hour on a cold night. Tap an hour, change its reading, or make it missing (a hollow dashed circle). Compare the three ways to take the mean.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('−1', () => bump(-1)), btn('+1', () => bump(1)), mBtn, lab),
        h('div', { class: 'sim-row' }, cBtn),
        h('div', { class: 'sim-row' },
          btn('New night (random)', () => { v = v.map(() => Math.random() < 0.25 ? null : rnd(-2, 8)); if (v.every(x => x === null)) v[0] = 3; draw(); }, 'go'),
          btn('Start again', () => { v = START.slice(); sel = 3; code = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'The sensor log is found: 4 o’clock was really 0 degrees. Enter it.',
      check: st => st.v[3] === 0, why: 'Now 0 is a real reading: it counts in the total and in the count (with the lesson’s numbers, 12 ÷ 5 = 2.4).' },
    { text: 'With at least one hour missing, make the right mean exactly 4 degrees.',
      check: st => st.miss >= 1 && st.right === 4, why: 'Only the real readings are added and counted. The missing hour is left out of both.' },
    { text: 'Store the missing value as the code −999. What happens to the mean?',
      check: st => st.code && st.miss >= 1, why: 'The code is treated as a real temperature and drags the mean far below zero. Always check how missing values are written.' },
  ]);
  ch.addEventListener('click', () => draw());

  function bump(d) { v[sel] = Math.max(-5, Math.min(10, (v[sel] === null ? 0 : v[sel]) + d)); draw(); }
  const X0 = 70, X1 = 450, Y0 = 230, Y1 = 40, LO = -5, HI = 10;
  const px = i => X0 + i / 4 * (X1 - X0), py = t => Y0 - (t - LO) / (HI - LO) * (Y0 - Y1);
  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  svg.addEventListener('pointerdown', e => {
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse());
    const i = Math.round((q.x - X0) / (X1 - X0) * 4); if (i >= 0 && i < 5) { sel = i; draw(); }
  });

  function draw() {
    const k = [], real = v.filter(x => x !== null), miss = v.length - real.length, sum = real.reduce((a, b) => a + b, 0);
    for (let t = LO; t <= HI; t += 5) k.push(s('line', { x1: X0 - 10, x2: X1 + 10, y1: py(t), y2: py(t), stroke: t === 0 ? '#93c5fd' : C.line, 'stroke-width': t === 0 ? 2 : 1 }),
      T(X0 - 18, py(t) + 5, t, t === 0 ? '#93c5fd' : C.muted, 15, 'end'));
    k.push(T((px(3) + px(4)) / 2, py(0) - 8, 'frost', '#93c5fd', 14), T(14, 22, '°C', C.ink, 15, 'start'));
    v.forEach((x, i) => {
      const cx = px(i), on = i === sel;
      if (on) k.push(s('rect', { x: cx - 32, y: Y1 - 18, width: 64, height: Y0 - Y1 + 66, rx: 10, fill: '#ffffff', 'fill-opacity': 0.06 }));
      if (x === null) k.push(s('circle', { cx, cy: 26, r: 13, fill: 'none', stroke: on ? C.amber : C.pink, 'stroke-width': 3, 'stroke-dasharray': '5 4' }),
        T(cx, Y0 + 26, code ? '−999' : 'NA', C.pink, 16, 'middle', true));
      else k.push(s('circle', { cx, cy: py(x), r: 11, fill: on ? C.amber : x === 0 ? '#93c5fd' : C.cyan }), T(cx, py(x) - 18, x, C.ink, 16, 'middle', true), T(cx, Y0 + 26, x, C.muted, 16));
      k.push(T(cx, Y0 + 50, `${i + 1} am`, C.ink, 15));
    });
    svg.replaceChildren(...k);
    const r1 = x => fmt(Math.round(x * 100) / 100), right = real.length ? sum / real.length : 0;
    const asZero = sum / v.length, noZero = real.filter(x => x !== 0), nz = noZero.reduce((a, b) => a + b, 0);
    const lines = [[real.length ? `right: ${sum} ÷ ${real.length} = ${r1(right)}` : 'right: no readings, no mean', C.green]];
    if (code) lines.push([`code −999 counted: ${sum - 999 * miss} ÷ 5 = ${r1((sum - 999 * miss) / 5)}`, C.pink]);
    else lines.push([`missing as 0: ${sum} ÷ 5 = ${r1(asZero)}`, C.pink]);
    lines.push([noZero.length ? `zero dropped: ${nz} ÷ ${noZero.length} = ${r1(nz / noZero.length)}` : 'zero dropped: no readings left, no mean', C.amber]);
    lines.push(`readings: ${real.length}   missing: ${miss}`);
    fbox(box, lines);
    note.textContent = real.length === 0 ? 'All readings are missing, so there is no mean to calculate.'
      : miss === 0 ? 'No value is missing, so all three ways give the same mean unless a reading is 0.'
      : 'The green mean is the right method: a zero is a measurement, a missing value is the absence of one. The hollow circle sits above the scale because it has no temperature.';
    mBtn.textContent = v[sel] === null ? 'Set it to 0 °C' : 'Make it missing';
    cBtn.textContent = code ? 'Store missing as NA' : 'Store missing as −999';
    lab.textContent = `Selected: ${sel + 1} am (${v[sel] === null ? 'missing' : v[sel] + ' °C'})`;
    chal.update({ v, miss, right: Math.round(right * 1000) / 1000, code });
  }
  draw();
}
