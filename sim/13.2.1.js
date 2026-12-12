// 13.2.1 Try it: build a decision tree one question at a time.
// The learner taps a pile and picks a question (or presses Step for the split that removes most mistakes),
// watches the mistake count fall, then follows a new borrower's answers down to a leaf.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const Q = { A: 'steady income', B: 'savings', C: 'repaid a previous loan', D: 'asked for reminders' };
  const SHORT = { A: 'Income?', B: 'Savings?', C: 'Prev. loan?', D: 'Reminders?' };
  const LESSON = [[0, 1, 1, 0, 1], [1, 0, 1, 0, 1], [1, 1, 0, 1, 1], [1, 1, 1, 1, 1], [1, 0, 0, 1, 0], [0, 1, 0, 0, 0], [0, 0, 1, 1, 0], [0, 0, 0, 0, 0]];
  const KEYS = ['A', 'B', 'C', 'D'];
  let cards, tree, sel, hist, splits, lesson = true, timer = null;
  let who = { A: 0, B: 0, C: 0, D: 0 };   // challenge 4 asks the learner to set the lesson's borrower

  const pic = s('svg', { viewBox: '0 0 440 300', role: 'img', 'aria-label': 'Decision tree of application cards' });
  const curve = s('svg', { viewBox: '0 0 440 150', role: 'img', 'aria-label': 'Mistakes by number of splits' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), chHost = h('div');
  const speed = h('input', { type: 'range', min: 0.5, max: 3, step: 0.5, value: 1, 'aria-label': 'Speed' });
  const playB = btn('Play', toggle);
  const qBtns = KEYS.map(k => btn(`Split by ${Q[k]}`, () => split(sel, k)));
  const whoBtns = KEYS.map(k => btn('', () => { who[k] = 1 - who[k]; draw(); }));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: grow a decision tree'),
    h('p', { class: 'sub' }, 'Green circles repaid everything, pink squares repaid only part. Tap a mixed pile, then choose a question to split it, or press Step. Each leaf predicts its most common outcome (a tie predicts no).'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, pic,
        h('div', { class: 'sim-row' }, ...qBtns),
        h('div', { class: 'sim-row' }, btn('Step', () => { pause(); auto(); }, 'go'), playB, btn('Reset', reset),
          btn('Undo split', undo), h('label', {}, 'Speed ', speed)),
        h('div', { class: 'sim-row' }, h('strong', {}, 'New borrower:'), ...whoBtns),
        h('div', { class: 'sim-row' }, btn('New data', () => setData(randomCards(), false)), btn('Lesson cards', () => setData(LESSON, true))), note),
      h('div', {}, h('div', { class: 'sim-card' }, box, curve), h('div', { class: 'sim-card' }, chHost)))));

  const chal = challenges(chHost, [
    { text: 'Split the first pile by steady income. How many mistakes are left?',
      check: st => st.lesson && st.rootQ === 'A', why: 'Two: each group has one card that does not match its prediction, down from four.' },
    { text: 'Undo, and split the first pile by reminders instead. Does that question help?',
      check: st => st.lesson && st.rootQ === 'D', why: 'No: both piles are still half and half, so we still make four mistakes. Some questions are much better than others.' },
    { text: 'Build a tree that makes no mistakes on the eight lesson cards.',
      check: st => st.lesson && st.mistakes === 0, why: 'Every leaf now holds only one kind of outcome. That is right for past cards, but new borrowers can still surprise us.' },
    { text: 'Keep the perfect tree. Set the new borrower to: steady income yes, savings no, previous loan yes. Where does the borrower land?',
      check: st => st.lesson && st.mistakes === 0 && st.who === '1,0,1' && st.leafPred !== null,
      why: 'Follow the answers branch by branch down to a leaf, then use that leaf’s most common outcome as the prediction.' },
  ]);

  function randomCards() {
    const pool = [...Array(16).keys()].sort(() => Math.random() - 0.5).slice(0, 8);
    const full = [1, 1, 1, 1, 0, 0, 0, 0].sort(() => Math.random() - 0.5);
    return pool.map((v, i) => [v & 1, v >> 1 & 1, v >> 2 & 1, v >> 3 & 1, full[i]]);
  }
  const card = i => cards[i - 1];
  const leafStats = n => { const f = n.ids.filter(i => card(i)[4]).length, p = n.ids.length - f; return { f, p, pred: f > p ? 1 : 0, wrong: f > p ? p : f }; };
  const leaves = (n = tree) => n.q ? [...leaves(n.yes), ...leaves(n.no)] : [n];
  const mistakes = () => leaves().reduce((a, n) => a + leafStats(n).wrong, 0);
  const usable = n => KEYS.filter(k => !n.used.includes(k) && n.ids.some(i => card(i)[KEYS.indexOf(k)]) && n.ids.some(i => !card(i)[KEYS.indexOf(k)]));

  function setData(d, isLesson) { cards = d.map(c => c.slice()); lesson = isLesson; reset(); }
  function reset() { pause(); tree = { ids: [1, 2, 3, 4, 5, 6, 7, 8], used: [] }; sel = tree; splits = []; hist = [mistakes()]; draw(); }
  function split(n, k) {
    if (!n || n.q || !usable(n).includes(k)) return;
    const a = KEYS.indexOf(k);
    n.q = k;
    n.yes = { ids: n.ids.filter(i => card(i)[a]), used: [...n.used, k] };
    n.no = { ids: n.ids.filter(i => !card(i)[a]), used: [...n.used, k] };
    splits.push(n); hist.push(mistakes());
    sel = leaves().find(l => leafStats(l).f && leafStats(l).p && usable(l).length) || null;
    draw();
  }
  function undo() {
    const n = splits.pop(); if (!n) return;
    delete n.q; delete n.yes; delete n.no; hist.pop(); sel = n; draw();
  }
  // Step: first mixed leaf (yes branch before no), split by the question that leaves fewest mistakes
  function auto() {
    const l = leaves().find(n => leafStats(n).f && leafStats(n).p && usable(n).length);
    if (!l) { pause(); draw(); return false; }
    let best = null, bw = 1e9;
    for (const k of usable(l)) {
      const a = KEYS.indexOf(k), y = { ids: l.ids.filter(i => card(i)[a]) }, n = { ids: l.ids.filter(i => !card(i)[a]) };
      const w = leafStats(y).wrong + leafStats(n).wrong;
      if (w < bw) { bw = w; best = k; }
    }
    split(l, best);
    return true;
  }
  function pause() { clearInterval(timer); timer = null; playB.textContent = 'Play'; }
  function toggle() {
    if (timer) return pause();
    playB.textContent = 'Pause';
    timer = setInterval(() => { if (!auto()) pause(); }, 1100 / +speed.value);
  }
  speed.addEventListener('input', () => { if (timer) { pause(); toggle(); } });

  const T = (x, y, t, fill = C.muted, size = 13, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, t);
  let hit = [];
  pic.addEventListener('pointerdown', e => {
    const p = pic.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(pic.getScreenCTM().inverse());
    const n = hit.find(o => q.x >= o.x0 && q.x <= o.x1 && q.y >= o.y0 && q.y <= o.y1);
    if (n && !n.node.q) { sel = n.node; draw(); }
  });

  function path() {
    const out = [tree]; let n = tree;
    while (n.q) { n = who[n.q] ? n.yes : n.no; out.push(n); }
    return out;
  }
  function draw() {
    const k = [], onPath = new Set(path()), W = 440, GAP = 84;
    hit = []; let bottom = 0;
    const lay = (n, x0, x1, d) => {
      const cx = (x0 + x1) / 2, top = 14 + d * GAP + (d ? 16 : 0), per = Math.max(2, Math.min(4, Math.floor((x1 - x0 - 8) / 19)));
      const rows = Math.ceil(n.ids.length / per), bw = Math.min(n.ids.length, per) * 19 + 8, bh = rows * 19 + 8;
      if (n.q) {
        const L = leaves(n.yes).length, R = leaves(n.no).length, mid = x0 + (x1 - x0) * L / (L + R);
        const cy = lay(n.yes, x0, mid, d + 1), cn = lay(n.no, mid, x1, d + 1);
        [[cy, 'yes'], [cn, 'no']].forEach(([c, t]) => k.unshift(s('line', { x1: cx, y1: top + bh + 18, x2: c.cx, y2: c.top,
          stroke: onPath.has(n) && onPath.has(t === 'yes' ? n.yes : n.no) ? C.cyan : C.line, 'stroke-width': 2 })));
        k.push(T(cx, top + bh + 15, SHORT[n.q], C.ink, 13, 'middle', 700));
        k.push(T(cy.cx, cy.top - 4, 'yes', C.green, 13), T(cn.cx, cn.top - 4, 'no', C.pink, 13));
      }
      const st = leafStats(n), on = onPath.has(n);
      k.push(s('rect', { x: cx - bw / 2, y: top, width: bw, height: bh, rx: 6, fill: C.bg,
        stroke: n === sel && !n.q ? C.amber : on ? C.cyan : '#344264', 'stroke-width': n === sel || on ? 2.5 : 1.2 }));
      n.ids.forEach((id, j) => {
        const x = cx - bw / 2 + 13.5 + (j % per) * 19, y = top + 13.5 + Math.floor(j / per) * 19, full = card(id)[4];
        k.push(full ? s('circle', { cx: x, cy: y, r: 8.5, fill: C.green }) : s('rect', { x: x - 8, y: y - 8, width: 16, height: 16, rx: 2, fill: C.pink }),
          T(x, y + 4.5, id, '#06202a', 13, 'middle', 700));
      });
      if (!n.q) {
        k.push(T(cx, top + bh + 16, st.pred ? '→ YES' : '→ NO', st.pred ? C.green : C.pink, 13, 'middle', 700));
        bottom = Math.max(bottom, top + bh + 22);
        hit.push({ node: n, x0: x0, x1: x1, y0: top - 4, y1: top + bh + 20 });
      }
      return { cx, top };
    };
    lay(tree, 0, W, 0);
    pic.setAttribute('viewBox', `0 0 ${W} ${Math.max(150, bottom + 6)}`);
    pic.replaceChildren(...k);
    drawCurve();
    qBtns.forEach((b, i) => { b.disabled = !sel || !!sel.q || !usable(sel).includes(KEYS[i]); });
    whoBtns.forEach((b, i) => { b.textContent = `${SHORT[KEYS[i]].replace('?', '')}: ${who[KEYS[i]] ? 'yes' : 'no'}`; });
    const end = path().at(-1), es = leafStats(end), m = mistakes();
    const lines = [`splits so far: ${splits.length}   leaves: ${leaves().length}`, [`mistakes = ${m} of 8`, m ? C.amber : C.green]];
    if (sel && !sel.q) lines.push(`selected pile: cards ${sel.ids.join(', ')} (${leafStats(sel).f} full, ${leafStats(sel).p} part)`);
    lines.push([`new borrower → leaf with cards ${end.ids.join(', ')}: ${es.f} full, ${es.p} part → predict ${es.pred ? 'YES, full repayment' : 'NO, partial repayment'}`, C.cyan]);
    fbox(box, lines);
    note.textContent = sel && !sel.q ? (usable(sel).length ? 'Choose a question to split the amber pile.' : 'No unused question divides this pile.')
      : m ? 'Tap a pile that holds both kinds of card.' : 'Every leaf holds one kind of outcome: no mistakes on these past cards.';
    chal.update({ lesson, rootQ: tree.q || null, mistakes: m, who: [who.A, who.B, who.C].join(), leafPred: es.pred });
  }
  function drawCurve() {
    const L = 40, R = 420, TOP = 26, B = 112, k = [T(L, 16, 'Mistakes', C.ink, 14, 'start'), T(R, 145, 'splits', C.muted, 13, 'end')];
    const n = Math.max(5, hist.length - 1), x = i => L + (R - L) * i / n, y = v => B - (B - TOP) * v / 8;
    [0, 4, 8].forEach(v => k.push(s('line', { x1: L, x2: R, y1: y(v), y2: y(v), stroke: C.line }), T(L - 6, y(v) + 4, v, C.muted, 13, 'end')));
    for (let i = 0; i <= n; i += Math.ceil(n / 6)) k.push(T(x(i), B + 17, i));
    k.push(s('polyline', { points: hist.map((v, i) => `${x(i)},${y(v)}`).join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 2.5 }),
      ...hist.map((v, i) => s('circle', { cx: x(i), cy: y(v), r: 4, fill: C.amber })));
    curve.replaceChildren(...k);
  }
  setData(LESSON, true);
  return pause;
}
