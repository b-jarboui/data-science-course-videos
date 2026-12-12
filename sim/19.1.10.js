// 19.1.10 Try it: contextual embeddings. Slow borrows from a nearby word, so it gets different coordinates in different sentences.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NAMES = ['slow', 'boring', 'great', 'plot', 'ending'], OTHERS = NAMES.slice(1);
  const START = { slow: [-2, -1], boring: [-3, -1], great: [2, -1], plot: [1, 3], ending: [2, 3] };
  const COL = { slow: C.pink, boring: C.pink, great: C.green, plot: C.cyan, ending: C.cyan };
  const cp = o => Object.fromEntries(NAMES.map(n => [n, o[n].slice()]));
  let P = cp(START), c1 = 'boring', c2 = 'great', m = 0.5, random = false;

  const G = 50, O = 230, V = 460, X = x => O + x * G, Y = y => O - y * G;
  const NARROW = (root.clientWidth || innerWidth) < 600, FW = NARROW ? 19 : 16, FT = NARROW ? 17 : 14;
  const labY = (n, x, y) => y > -4 && NAMES.some(o => o !== n && P[o][0] === x - 1 && P[o][1] === y) ? Y(y) + 32 : Math.max(19, Y(y) - 15);
  const labX = (n, x) => { const hw = n.length * FW * 0.32 + 4; return Math.max(hw, Math.min(V - hw, X(x))); };   // keep labels inside
  const svg = s('svg', { viewBox: `0 0 ${V} ${V}` });
  const row1 = h('div', { class: 'sim-row' }), row2 = h('div', { class: 'sim-row' });
  const mOut = h('span', { style: { font: '700 1rem Consolas, monospace', minWidth: '2.5rem' } });
  const slider = h('input', { type: 'range', min: 0, max: 1, step: 0.1, value: m, 'aria-label': 'mix', style: { width: '6.5rem' }, oninput: e => { m = +e.target.value; draw(); } });
  const setM = v => { m = Math.round(Math.max(0, Math.min(1, v)) * 10) / 10; slider.value = m; draw(); };
  const ring = (c, t) => h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '.35rem', marginRight: '1rem' } },
    h('span', { style: { width: '14px', height: '14px', borderRadius: '50%', border: `3px solid ${c}`, display: 'inline-block' } }), t);
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: the same word in two sentences'),
    h('p', { class: 'sub' }, 'In each sentence, slow borrows information from one other word. The mix says how far slow moves towards that word.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-note', style: { marginTop: '.3rem' } }, ring(C.amber, 'slow in sentence 1'), ring(C.violet, 'slow in sentence 2')),
        row1, row2,
        h('div', { class: 'sim-row' }, mOut,
          btn('− 0.1', () => setM(m - 0.1)), slider, btn('+ 0.1', () => setM(m + 0.1))),
        h('div', { class: 'sim-row' }, btn('New data (random map)', newData, 'go'),
          btn('Start again', () => { P = cp(START); c1 = 'boring'; c2 = 'great'; random = false; setM(0.5); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function newData() {
    const used = new Set(); P = {};
    for (const n of NAMES) { let x, y; do { x = rnd(-4, 4); y = rnd(-4, 4); } while (used.has(x + ',' + y)); used.add(x + ',' + y); P[n] = [x, y]; }
    random = true; draw();
  }
  const mixed = c => [0, 1].map(i => (1 - m) * P.slow[i] + m * P[c][i]);
  const r2 = x => Math.round(x * 100) / 100, eq = (a, b) => Math.abs(a - b) < 1e-9;
  const lessonMap = () => NAMES.every(n => P[n][0] === START[n][0] && P[n][1] === START[n][1]);

  const chal = challenges(ch, [
    { text: 'Set the mix to 0. Where are the two slow points now?',
      check: st => st.m === 0, why: 'With no context, slow has the same coordinates in both sentences: its plain word embedding.' },
    { text: 'On the lesson map, with boring and great, make the two slow points exactly 4 apart.',
      check: st => st.lesson && st.c1 === 'boring' && st.c2 === 'great' && eq(st.d, 4), why: 'The distance is mix × 5, because boring and great are 5 apart: 0.8 × 5 = 4.' },
    { text: 'On the lesson map, change sentence 2 to use plot, with the halfway mix 0.5. Where does slow go?',
      check: st => st.lesson && st.c2 === 'plot' && st.m === 0.5, why: '((−2) + 1) ÷ 2 = −0.5 and ((−1) + 3) ÷ 2 = 1, so slow goes to (−0.5, 1).' },
  ]);
  ch.addEventListener('click', () => draw());

  function draw() {
    const k = [];
    for (let i = -4; i <= 4; i++) {
      k.push(s('line', { x1: X(i), x2: X(i), y1: Y(4), y2: Y(-4), stroke: i ? C.line : C.muted, 'stroke-width': i ? 1 : 2 }),
        s('line', { x1: X(-4), x2: X(4), y1: Y(i), y2: Y(i), stroke: i ? C.line : C.muted, 'stroke-width': i ? 1 : 2 }));
      if (i % 2 === 0) k.push(s('text', { x: X(i), y: Y(-4) + 22, fill: C.muted, 'font-size': FT, 'text-anchor': 'middle' }, i),
        s('text', { x: X(-4) - 8, y: Y(i) + 5, fill: C.muted, 'font-size': FT, 'text-anchor': 'end' }, i));
    }
    const a = mixed(c1), b = mixed(c2);
    [[c1, a, C.amber], [c2, b, C.violet]].forEach(([c, p, col]) => k.push(
      s('line', { x1: X(P.slow[0]), y1: Y(P.slow[1]), x2: X(P[c][0]), y2: Y(P[c][1]), stroke: col, 'stroke-width': 2, 'stroke-dasharray': '6 5' }),
      s('circle', { cx: X(p[0]), cy: Y(p[1]), r: 13, fill: 'none', stroke: col, 'stroke-width': 4 })));
    for (const n of NAMES) {
      const [x, y] = P[n];
      k.push(s('circle', { cx: X(x), cy: Y(y), r: 8, fill: COL[n] }),
        s('text', { x: labX(n, x), y: labY(n, x, y), fill: COL[n], 'font-size': FW, 'font-weight': 700, 'text-anchor': 'middle', 'paint-order': 'stroke', stroke: C.card, 'stroke-width': 4 }, n));
    }
    svg.replaceChildren(...k);
    const sel = (label, cur, set) => [h('span', { class: 'sim-note', style: { margin: 0 } }, label),
      ...OTHERS.map(n => btn(n, () => { set(n); draw(); }, n === cur ? 'go' : ''))];
    row1.replaceChildren(...sel('Sentence 1: slow and …', c1, n => { c1 = n; }));
    row2.replaceChildren(...sel('Sentence 2: slow but …', c2, n => { c2 = n; }));
    mOut.textContent = 'mix = ' + fmt(m);
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]), pt = p => `(${fmt(r2(p[0]))}, ${fmt(r2(p[1]))})`;
    fbox(box, [`new = ${fmt(r2(1 - m))} × own + ${fmt(m)} × other`,
      `slow ${pt(P.slow)}   ${c1} ${pt(P[c1])}`, [`sentence 1: slow → ${pt(a)}`, C.amber],
      `slow ${pt(P.slow)}   ${c2} ${pt(P[c2])}`, [`sentence 2: slow → ${pt(b)}`, C.violet],
      `distance between the two = ${fmt(r2(d))}`]);
    note.textContent = m === 0 ? 'Mix 0: slow ignores its context, so both sentences give the same point.'
      : m === 1 ? 'Mix 1: slow becomes a copy of the other word and loses its own information.'
      : 'The plain embedding of slow never changes. Only the contextual embedding moves.';
    chal.update({ m, c1, c2, d, lesson: lessonMap() });
  }
  draw();
}
