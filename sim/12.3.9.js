// 12.3.9 Try it: nested cross-validation with example scores, as in the lesson.
// Inner folds choose the penalty weight (smallest inner score wins); the outer fold behind the door tests it.
// "New luck": each weight has a long-run score; inner and outer scores = long-run score + luck.
// The winner is picked partly because of lucky inner folds, so winning inner scores usually look better than outer scores.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const PEN = [0.5, 2, 4, 8];
  // lesson example: winners 2, 2, 4 with inner 1.5, 1.6, 1.7; outer 2, 1.6, 2.1 (other inner scores are examples)
  const LESSON = [
    { inner: [2.4, 1.5, 1.8, 2.3], outer: 2 },
    { inner: [2.2, 1.6, 1.9, 2.5], outer: 1.6 },
    { inner: [2.6, 2.0, 1.7, 1.9], outer: 2.1 }];
  const TRUE = [2.3, 1.9, 1.95, 2.2];             // long-run score of each weight (used only for "New luck")
  const r1 = v => Math.round(v * 10) / 10;
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  const withWin = rs => rs.map(r => { const w = r.inner.indexOf(Math.min(...r.inner)); return { ...r, w }; });
  function luck() {
    return withWin([0, 1, 2].map(() => {
      const common = 0.2 * gauss();
      const inner = TRUE.map(t => Math.max(0.3, r1(t + common + 0.3 * gauss())));
      const w = inner.indexOf(Math.min(...inner));
      return { inner, outer: Math.max(0.3, r1(TRUE[w] + 0.3 * gauss())) };
    }));
  }
  const means = rs => {
    const si = r1(rs.reduce((t, r) => t + r.inner[r.w], 0)), so = r1(rs.reduce((t, r) => t + r.outer, 0));
    return { si, so, mi: si / 3, mo: so / 3 };
  };
  let rounds = withWin(LESSON), lesson = true, round = 0, seen = new Set([0]), rep = null;

  const svg = s('svg', { viewBox: '0 0 700 380' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: choose inside, test outside'),
    h('p', { class: 'sub' }, 'Two bikes wait behind the closed door. The other four choose the penalty weight with inner folds (smallest inner score wins). Then the door opens and the winner gets its outer score.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('Next round ›', () => { round = (round + 1) % 3; seen.add(round); draw(); }, 'go'),
          btn('New luck', () => { rounds = luck(); lesson = false; draw(); })),
        h('div', { class: 'sim-row' },
          btn('Repeat 500 times', () => { rep = repeat(500); draw(); }),
          btn('Lesson example', () => { rounds = withWin(LESSON); lesson = true; round = 0; seen = new Set([0]); rep = null; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function repeat(n) {
    let mi = 0, mo = 0, better = 0;
    for (let t = 0; t < n; t++) { const m = means(luck()); mi += m.mi; mo += m.mo; if (m.mi < m.mo) better++; }
    return { n, mi: mi / n, mo: mo / n, better };
  }

  const chal = challenges(ch, [
    { text: 'Press “Next round” until every bike has been behind the closed door.',
      check: st => st.seen === 3, why: 'Each bike is tested once, and no bike behind the door helps choose the setting for its round.' },
    { text: 'Press “New luck” until the mean outer score is at least 0.3 higher than the mean winning inner score.',
      check: st => !st.lesson && st.gap >= 0.3 - 1e-9, why: 'The winners were chosen partly because they were lucky on the inner folds. A fresh test removes that luck.' },
    { text: 'Press “Repeat 500 times”. Which look better on average: the winning inner scores or the outer scores?',
      check: st => st.rep, why: 'The winning inner scores look better (smaller) most of the time. Only the outer scores are a fair measure.' },
  ]);

  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, F = NARROW ? 1.1 : 1, VH = 380;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  const X0 = 44, X1 = VW - 16, BT = 150, BB = 320, SMAX = 3.5;
  const yOf = v => BB - (BB - BT) * Math.min(v, SMAX) / SMAX;

  function draw() {
    const k = [], fs = 13 * F, R = rounds[round], M = means(rounds);
    // six bikes in three outer folds; the current fold sits behind the door
    const bx = i => X0 + (X1 - X0) * (i + 0.5) / 6, dx = (X1 - X0) / 6;
    k.push(s('rect', { x: bx(2 * round) - dx / 2 + 4, y: 12, width: 2 * dx - 8, height: 92, rx: 8, fill: C.pink, 'fill-opacity': .1, stroke: C.pink, 'stroke-dasharray': '6 5' }),
      s('text', { x: bx(2 * round) + dx / 2, y: 30, fill: C.pink, 'font-size': fs, 'text-anchor': 'middle', 'font-family': 'Segoe UI, Arial' }, 'closed door'));
    for (let i = 0; i < 6; i++) {
      const hid = Math.floor(i / 2) === round, col = hid ? C.pink : C.cyan;
      k.push(s('circle', { cx: bx(i), cy: 60, r: 15, fill: hid ? C.bg : col, 'fill-opacity': hid ? 1 : .25, stroke: col, 'stroke-width': 3 }),
        s('text', { x: bx(i), y: 65, fill: C.ink, 'font-size': fs, 'text-anchor': 'middle', 'font-family': 'Consolas' }, i + 1));
    }
    [0, 1, 2].forEach(f => k.push(s('text', { x: (bx(2 * f) + bx(2 * f + 1)) / 2, y: 96, fill: f === round ? C.pink : C.muted, 'font-size': fs, 'font-weight': f === round ? 700 : 400, 'text-anchor': 'middle', 'font-family': 'Segoe UI, Arial' }, NARROW ? `outer ${f + 1}` : `outer fold ${f + 1}`)));
    // bar chart: four inner scores + the winner's outer score
    for (const v of [0, 1, 2, 3]) k.push(s('line', { x1: X0, x2: X1, y1: yOf(v), y2: yOf(v), stroke: C.line }),
      s('text', { x: X0 - 8, y: yOf(v) + 5, fill: C.muted, 'font-size': fs, 'text-anchor': 'end', 'font-family': 'Consolas' }, v));
    k.push(s('text', { x: X0, y: BT - 14, fill: C.muted, 'font-size': fs, 'font-family': 'Segoe UI, Arial' }, NARROW ? 'score (smaller = better)' : 'mean squared error (smaller = better)'));
    const slot = (X1 - X0) / 5, bw = slot * 0.56;
    const bars = [...PEN.map((l, j) => ({ v: R.inner[j], lab: fmt(l), col: j === R.w ? C.green : C.cyan })), { v: R.outer, lab: 'outer', col: C.pink }];
    bars.forEach((b, j) => {
      const cx = X0 + slot * (j + 0.5);
      k.push(s('rect', { x: cx - bw / 2, y: yOf(b.v), width: bw, height: BB - yOf(b.v), rx: 4, fill: b.col, 'fill-opacity': j === 4 || j === R.w ? .85 : .45 }),
        s('text', { x: cx, y: yOf(b.v) - 6, fill: b.col, 'font-size': fs, 'text-anchor': 'middle', 'font-family': 'Consolas' }, fmt(b.v)),
        s('text', { x: cx, y: BB + 20, fill: b.col, 'font-size': fs, 'text-anchor': 'middle', 'font-family': 'Consolas' }, b.lab));
    });
    k.push(s('text', { x: X0 + slot * 2, y: BB + 42, fill: C.muted, 'font-size': fs, 'text-anchor': 'middle', 'font-family': 'Segoe UI, Arial' }, 'inner scores for each penalty weight'));
    svg.replaceChildren(...k);

    fbox(box, [[lesson ? 'lesson example' : 'new luck', lesson ? C.amber : C.violet],
      [`round ${round + 1}: bikes ${2 * round + 1} and ${2 * round + 2} behind the door`, C.pink],
      [`winning penalty weight ${fmt(PEN[R.w])}, inner score ${fmt(R.inner[R.w])}`, C.green],
      [`outer score (door open) = ${fmt(R.outer)}`, C.pink],
      `winning inner: ${rounds.map(r => fmt(r.inner[r.w])).join(' + ')} = ${fmt(M.si)}, ÷ 3 = ${fmt(Math.round(M.mi * 100) / 100)}`,
      [`outer (nested score): ${rounds.map(r => fmt(r.outer)).join(' + ')} = ${fmt(M.so)}, ÷ 3 = ${fmt(Math.round(M.mo * 100) / 100)}`, C.amber],
      [`difference = ${fmt(Math.round((M.mo - M.mi) * 100) / 100)}`, C.ink],
      ...(rep ? [[`${rep.n} repeats: winning inner ${fmt(Math.round(rep.mi * 100) / 100)}, outer ${fmt(Math.round(rep.mo * 100) / 100)}`, C.amber],
        [`inner looked better in ${rep.better} of ${rep.n}`, C.amber]] : [])]);
    note.textContent = 'The penalty weight with the smallest inner score wins, partly because of luck on those inner folds. The outer score is a fresh test, so it is the fair measure.';
    chal.update({ seen: seen.size, lesson, gap: Math.round((M.mo - M.mi) * 100) / 100, rep: !!rep });
  }
  draw();
  return () => {};
}
