// 18.1.5 Try it: evaluate frozen embeddings with a nearest-labelled-vessel classifier and accuracy.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, challenges } = kit;
  const A = [4, 0, 4, 0], B = [0, 4, 0, 4], BLUE = '#60a5fa', ORANGE = '#fb923c';
  const LESSON = [{ x: [3, 1, 3, 1], t: 'Blue' }, { x: [1, 3, 1, 3], t: 'Orange' }];
  let tests = LESSON.map(o => ({ ...o })), w = [4, 0], frozen = true, revealed = false, sel = 0, mess = 2, newData = false;

  const n = x => { const r = Math.round(x * 10000) / 10000; return r < 0 ? '−' + String(-r) : String(Math.abs(r)); };
  const feat = x => [(x[2] - x[3]) / 8, Math.abs(x[0] - x[1]) / 4];
  const emb = x => { const f = feat(x); return [w[0] * f[0], w[1] * f[1]]; };
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const NAMES = ['C', 'D', 'E', 'F', 'G', 'H'];
  function predict(x) {
    const e = emb(x), da = dist(e, emb(A)), db = dist(e, emb(B));
    return { e, da, db, p: Math.abs(da - db) < 1e-9 ? 'tie' : da < db ? 'Blue' : 'Orange' };
  }
  const score = () => tests.filter(o => predict(o.x).p === o.t).length;

  const svg = s('svg', { viewBox: '0 0 520 450', role: 'img', 'aria-label': 'Frozen encoder, map with decision boundary, and test vessels' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const range = (min, max, step, val, label, fn) => h('input', { type: 'range', min, max, step, value: val, 'aria-label': label, oninput: fn });
  const mLab = h('span'), w1Lab = h('span'), w2Lab = h('span');
  const mIn = range(0, 4, 1, mess, 'Messiness of new test vessels', () => { mess = Number(mIn.value); draw(); });
  const w1In = range(0, 5, 0.5, 4, 'Weight 1', () => { w[0] = Number(w1In.value); draw(); });
  const w2In = range(0, 5, 0.5, 0, 'Weight 2', () => { w[1] = Number(w2In.value); draw(); });
  const lab = (...k) => h('label', { class: 'sim-note', style: { margin: 0, display: 'flex', alignItems: 'center', gap: '.5rem', flexWrap: 'wrap' } }, ...k);
  const wRow = h('div', { class: 'sim-row' }, lab(w1Lab, w1In), lab(w2Lab, w2In));
  const revealBtn = btn('', () => { revealed = !revealed; draw(); }, 'go');
  const freezeBtn = btn('', () => { frozen = !frozen; if (frozen) { w = [4, 0]; w1In.value = 4; w2In.value = 0; } draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: test what the frozen network learned'),
    h('p', { class: 'sub' }, 'The network is frozen at weights 4 and 0. Vessel A is Blue and vessel B is Orange. The rule gives each test vessel the label of its nearest labelled vessel on the map. Then reveal the real labels and count.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, revealBtn, btn('Next test vessel', () => { sel = (sel + 1) % tests.length; draw(); })),
        h('div', { class: 'sim-row' }, lab(mLab, mIn)),
        h('div', { class: 'sim-row' },
          btn('New data', () => { newTests(); newData = true; revealed = false; sel = 0; draw(); }),
          btn('Lesson example', () => { tests = LESSON.map(o => ({ ...o })); newData = false; revealed = false; sel = 0; frozen = true; w = [4, 0]; w1In.value = 4; w2In.value = 0; draw(); }),
          freezeBtn),
        wRow),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function newTests() {
    tests = NAMES.map(() => {
      const blue = Math.random() < 0.5, base = blue ? A : B;
      const x = base.map(v => Math.max(0, Math.min(4, v + rnd(-mess, mess))));
      if (Math.random() < 0.4) { x[0] = 2; x[1] = 2; }
      return { x, t: blue ? 'Blue' : 'Orange' };
    });
  }
  const isLesson = () => !newData;
  const chal = challenges(ch, [
    { text: 'Look at vessel C. Which collection does the rule predict? Then press Reveal labels.', check: st => st.lesson && st.std && st.rev,
      why: 'C sits at 1: one unit from A and three from B, so the rule predicts Blue, and that is correct. D is predicted Orange, also correct: 2 ÷ 2 = 100%.' },
    { text: 'Set messiness to 3 or more, press New data, then reveal. Is the accuracy still 100%?', check: st => st.nd && st.mess >= 3 && st.rev,
      why: 'Messy pictures can land on the wrong side of the boundary, so accuracy can drop. With only six test vessels, the number also jumps around a lot.' },
    { text: 'Unfreeze, set the first weight to 0, and reveal. What happens to the accuracy?', check: st => st.w1 === 0 && st.rev,
      why: 'A and B land on the same spot, so every vessel is equally near both: the rule cannot decide, and accuracy falls to 0%.' },
    { text: 'With the lesson vessels, set the weights to 4 and 2. Are C and D still right?', check: st => st.lesson && st.w1 === 4 && st.w2 === 2 && st.rev,
      why: 'Yes: C is about 1.41 from A and 3.16 from B. The second number moves points up, but left or right still decides.' },
  ]);

  const T = (x, y, txt, fill, size = 15, anchor = 'middle', bold = 400) => s('text', { x, y, fill, 'font-size': size, 'font-weight': bold, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'pointer-events': 'none' }, txt);
  const grey = v => { const g = Math.round(v / 4 * 225 + 20); return `rgb(${g},${g},${g})`; };
  const colOf = p => p === 'Blue' ? BLUE : p === 'Orange' ? ORANGE : C.muted;
  function draw() {
    const k = [], cur = tests[sel], pr = predict(cur.x), f = feat(cur.x);
    // frozen encoder for the selected test vessel
    cur.x.forEach((v, i) => k.push(s('rect', { x: 14 + (i % 2) * 30, y: 80 + Math.floor(i / 2) * 30, width: 30, height: 30, fill: grey(v), stroke: '#536485' })));
    k.push(T(44, 68, `vessel ${NAMES[sel]}`, C.ink, 15, 'middle', 700));
    const NY = [90, 170], XI = 120, XO = 232;
    NY.forEach((y, i) => {
      k.push(s('line', { x1: 80, y1: 110, x2: XI - 21, y2: y, stroke: '#536485', 'stroke-dasharray': '4 4' }));
      k.push(s('line', { x1: XI, y1: y, x2: XO, y2: y, stroke: C.cyan, 'stroke-width': Math.min(8, 1 + w[i] * 1.5), opacity: w[i] === 0 ? 0.25 : 0.85 }));
      k.push(T((XI + XO) / 2, y - 12, `w${i + 1} = ${n(w[i])}`, C.amber, 15, 'middle', 700));
      k.push(s('circle', { cx: XI, cy: y, r: 21, fill: C.card, stroke: C.violet, 'stroke-width': 2 }), T(XI, y + 5, n(f[i]), C.ink, 15, 'middle', 700));
      k.push(s('circle', { cx: XO, cy: y, r: 21, fill: C.card, stroke: C.cyan, 'stroke-width': 2.5 }), T(XO, y + 5, n(pr.e[i]), C.ink, 15, 'middle', 700));
    });
    k.push(T(176, 226, frozen ? 'frozen encoder' : 'unfrozen (just testing)', frozen ? C.cyan : C.amber, 15, 'middle', 700));
    // map
    const MX = 400, MY = 140, U = 22, px = p => [MX + Math.max(-4.8, Math.min(4.8, p[0])) * U, MY - Math.max(-3.5, Math.min(3.5, p[1])) * U];
    const eA = emb(A), eB = emb(B), qA = px(eA), qB = px(eB);
    k.push(s('rect', { x: 286, y: 56, width: 228, height: 168, fill: '#0b1020', stroke: C.line, rx: 8 }), T(400, 44, 'map', C.ink, 15, 'middle', 700));
    if (w[0] > 0) {
      const bx = (qA[0] + qB[0]) / 2;
      k.push(s('rect', { x: bx, y: 57, width: 513 - bx, height: 166, fill: BLUE, opacity: 0.08 }), s('rect', { x: 287, y: 57, width: bx - 287, height: 166, fill: ORANGE, opacity: 0.08 }),
        s('line', { x1: bx, x2: bx, y1: 58, y2: 222, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '6 4' }), T(bx, 216, 'boundary', C.amber, 15, 'middle', 700));
    }
    k.push(s('line', { x1: 290, x2: 510, y1: MY, y2: MY, stroke: C.line, 'stroke-width': 2 }));
    for (let t = -4; t <= 4; t++) k.push(s('line', { x1: MX + t * U, x2: MX + t * U, y1: MY - 3, y2: MY + 3, stroke: C.muted }));
    const qs = px(pr.e);
    k.push(s('line', { x1: qs[0], y1: qs[1], x2: qA[0], y2: qA[1], stroke: BLUE, 'stroke-width': 2, 'stroke-dasharray': '3 3' }),
      s('line', { x1: qs[0], y1: qs[1], x2: qB[0], y2: qB[1], stroke: ORANGE, 'stroke-width': 2, 'stroke-dasharray': '3 3' }));
    const boxes = [];
    const label = (q, txt, col, offs) => {
      const wd = txt.length * 9 + 4, x = Math.max(290 + wd / 2, Math.min(510 - wd / 2, q[0]));
      const hit = y => y < 72 || y > 222 || boxes.some(b => Math.abs(b[0] - x) < (b[2] + wd) / 2 && Math.abs(b[1] - y) < 17);
      const o = offs.find(d => !hit(q[1] + d)); if (o === undefined) return;
      boxes.push([x, q[1] + o, wd]); k.push(T(x, q[1] + o + 5, txt, col, 15, 'middle', 700));
    };
    k.push(s('circle', { cx: qB[0], cy: qB[1], r: 9, fill: ORANGE }), s('circle', { cx: qA[0], cy: qA[1], r: 9, fill: BLUE }));
    tests.forEach((o, j) => { const q = px(predict(o.x).e); k.push(s('circle', { cx: q[0], cy: q[1], r: j === sel ? 7 : 5, fill: j === sel ? C.ink : '#94a3b8', stroke: revealed ? colOf(o.t) : 'none', 'stroke-width': 3 })); });
    label(qA, 'A', BLUE, [-16, 26, -33, 43]); label(qB, 'B', ORANGE, [-16, 26, -33, 43]);
    label(qs, NAMES[sel], C.ink, [26, -16, 43, -33, 60, -50]);
    tests.forEach((o, j) => { if (j !== sel) label(px(predict(o.x).e), NAMES[j], '#94a3b8', [26, -16, 43, -33]); });
    // test vessels: prediction (top word) and real label (bottom word)
    k.push(T(14, 262, 'test vessels: rule says / real label', C.muted, 15, 'start'));
    tests.forEach((o, j) => {
      const x0 = 14 + j * 84, p = predict(o.x).p, g = s('g', { cursor: 'pointer' });
      o.x.forEach((v, i) => g.append(s('rect', { x: x0 + 10 + (i % 2) * 22, y: 300 + Math.floor(i / 2) * 22, width: 22, height: 22, fill: grey(v), stroke: j === sel ? C.ink : '#536485', 'stroke-width': j === sel ? 2 : 1 })));
      g.addEventListener('click', () => { sel = j; draw(); });
      k.push(g, T(x0 + 32, 290, NAMES[j], j === sel ? C.ink : '#94a3b8', 15, 'middle', 700),
        T(x0 + 32, 368, p === 'tie' ? 'tie ?' : p, colOf(p), 15, 'middle', 700),
        T(x0 + 32, 390, revealed ? o.t + (p === o.t ? ' ✓' : ' ✗') : '?', revealed ? (p === o.t ? C.green : C.pink) : C.muted, 15, 'middle', 700));
    });
    const c = score();
    k.push(T(14, 430, revealed ? `accuracy = ${c} ÷ ${tests.length} = ${Math.round(100 * c / tests.length)}%` : 'accuracy: press Reveal labels', revealed ? C.green : C.muted, 16, 'start', 700));
    svg.replaceChildren(...k);

    mLab.textContent = `Messiness of new data ${mess}`;
    w1Lab.textContent = `Weight 1: ${n(w[0])}`; w2Lab.textContent = `Weight 2: ${n(w[1])}`;
    wRow.style.display = frozen ? 'none' : '';
    revealBtn.textContent = revealed ? 'Hide real labels' : 'Reveal labels';
    freezeBtn.textContent = frozen ? 'Unfreeze to experiment' : 'Freeze again (4 and 0)';
    fbox(box, [`vessel ${NAMES[sel]}: ${cur.x.join(', ')}`,
      `rule 1: (${cur.x[2]} − ${cur.x[3]}) ÷ 8 = ${n(f[0])}`,
      `rule 2: |${cur.x[0]} − ${cur.x[1]}| ÷ 4 = ${n(f[1])}`,
      [`embedding = (${n(w[0])} × ${n(f[0])}, ${n(w[1])} × ${n(f[1])})`, C.cyan], [`          = (${n(pr.e[0])}, ${n(pr.e[1])})`, C.cyan],
      [`distance to A (${n(eA[0])}, ${n(eA[1])}) = ${n(pr.da)}`, BLUE],
      [`distance to B (${n(eB[0])}, ${n(eB[1])}) = ${n(pr.db)}`, ORANGE],
      pr.p === 'tie' ? ['equally near A and B: the rule cannot decide', C.muted] : [`nearest is ${pr.p === 'Blue' ? 'A' : 'B'}, so predict ${pr.p}`, colOf(pr.p)],
      revealed ? [`accuracy = correct ÷ total = ${c} ÷ ${tests.length} = ${Math.round(100 * c / tests.length)}%`, C.green] : 'accuracy = correct ÷ total (reveal to count)']);
    note.textContent = 'No weights change here: the frozen embeddings are only tested. A few test vessels cannot prove the network works on thousands of photos.';
    chal.update({ lesson: isLesson(), std: frozen, rev: revealed, nd: newData, mess, w1: w[0], w2: w[1] });
  }
  draw();
}
