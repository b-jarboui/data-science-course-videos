// 13.1.2 Try it: softmax turns three scores into shares of one hundred blocks.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NAMES = ['plum', 'apple', 'pear'], COLS = [C.violet, '#fb923c', C.green];
  const START = [2, 1, 0];
  let sc = START.slice();

  const svg = s('svg', { viewBox: '0 0 460 470', role: 'img', 'aria-label': 'Scores, positive numbers and shares' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), ch = h('div');
  const sliders = NAMES.map((n, i) => {
    const el = h('input', { type: 'range', min: -5, max: 15, step: 0.5, value: sc[i], 'aria-label': n + ' score' });
    el.addEventListener('input', () => { sc[i] = +el.value; draw(); });
    return el;
  });
  const vals = NAMES.map(() => h('strong'));

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: share one hundred percent'),
    h('p', { class: 'sub' }, 'Move the three score sliders. Softmax turns each score into a positive number, then shares the 100 blocks in proportion.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        ...NAMES.map((n, i) => h('div', { class: 'sim-row' },
          h('label', { style: { color: COLS[i] } }, `${n} score `, sliders[i], ' ', vals[i]))),
        h('div', { class: 'sim-row' },
          btn('Add 1 to every score', () => shift(1)), btn('Take 1 from every score', () => shift(-1))),
        h('div', { class: 'sim-row' }, btn('New data', () => set([0, 1, 2].map(() => rnd(-3, 4))), 'go'),
          btn('Lesson scores', () => set(START)))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Make all three fruit types receive equal shares.',
      check: st => st.sc[0] === st.sc[1] && st.sc[1] === st.sc[2],
      why: 'Equal scores give equal positive numbers, so each label gets one third, about 33.3%.' },
    { text: 'Increase the plum score until its share is above 90%.',
      check: st => st.p[0] > 0.9, why: 'A bigger score grows e to that power very fast, so plum takes most of the blocks.' },
    { text: 'Start from the lesson scores 2, 1, 0 and add ten to every score.',
      check: st => st.sc.join() === '12,11,10',
      why: 'The shares stay 66.5%, 24.5% and 9%: adding the same amount to every score multiplies every positive number by the same amount.' },
  ]);

  function shift(dv) {
    if (sc.some(v => v + dv > 15 || v + dv < -5)) return;
    set(sc.map(v => v + dv));
  }
  function set(arr) { sc = arr.slice(); sliders.forEach((el, i) => { el.value = sc[i]; }); draw(); }

  const T = (x, y, t, fill = C.ink, size = 14, anchor = 'middle', weight = 600) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': weight }, t);
  const ex = v => v >= 1000 ? Math.round(v).toLocaleString('en-US') : v >= 0.1 ? fmt(Math.round(v * 100) / 100) : String(+v.toPrecision(2));
  const pct = p => (Math.round(p * 1000) / 10).toFixed(1) + '%';

  function draw() {
    const e = sc.map(Math.exp), tot = e[0] + e[1] + e[2], p = e.map(v => v / tot);
    const k = [];
    // score bars around a zero line
    k.push(T(10, 20, 'Scores', C.ink, 15, 'start'));
    const Z = 110, SU = 62 / Math.max(3, ...sc.map(Math.abs));
    k.push(s('line', { x1: 60, x2: 450, y1: Z, y2: Z, stroke: C.muted }), T(54, Z + 4, '0', C.muted, 13, 'end', 400));
    NAMES.forEach((n, i) => {
      const cx = 120 + i * 120, v = sc[i], hgt = Math.min(Math.abs(v), 15) * SU;
      k.push(s('rect', { x: cx - 30, y: v >= 0 ? Z - hgt : Z, width: 60, height: Math.max(1, hgt), fill: COLS[i], 'fill-opacity': 0.8, rx: 3 }),
        T(cx, v >= 0 ? Z - hgt - 6 : Z + hgt + 16, fmt(v), COLS[i], 15));
    });
    // blocks
    k.push(T(10, 210, 'Shares of 100 blocks', C.ink, 15, 'start'));
    const BX = 80, BY = 222, BS = 22;
    const cuts = [0, p[0] * 100, (p[0] + p[1]) * 100, 100];
    for (let b = 0; b < 100; b++) {
      const r = Math.floor(b / 10), c = b % 10, x = BX + c * (BS + 8), y = BY + r * BS;
      for (let g = 0; g < 3; g++) {
        const a = Math.max(b, cuts[g]), z = Math.min(b + 1, cuts[g + 1]);
        if (z > a) k.push(s('rect', { x: x + (a - b) * BS, y: y + 1, width: (z - a) * BS, height: BS - 3, fill: COLS[g], 'fill-opacity': 0.85 }));
      }
    }
    NAMES.forEach((n, i) => k.push(T(120 + i * 120, 462, `${n} ${pct(p[i])}`, COLS[i], 14)));
    svg.replaceChildren(...k);
    NAMES.forEach((n, i) => { vals[i].textContent = fmt(sc[i]); });

    fbox(box, [
      ...NAMES.map((n, i) => [`e^${fmt(sc[i])} = ${ex(e[i])}`, COLS[i]]),
      `total = ${e.map(ex).join(' + ')}`,
      `      = ${ex(tot)}`,
      ...NAMES.map((n, i) => [`${n}: ${ex(e[i])} ÷ ${ex(tot)} = ${pct(p[i])}`, COLS[i]]),
    ]);
    const best = p.indexOf(Math.max(...p)), tie = p.filter(v => Math.abs(v - p[best]) < 1e-12).length > 1;
    note.textContent = tie ? 'Two or more labels share the largest share, so there is no single favourite.'
      : `Prediction: ${NAMES[best]}, with the largest share. A large share does not guarantee the machine is right.`;
    chal.update({ sc: sc.slice(), p });
  }
  draw();
}
