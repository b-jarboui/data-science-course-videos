// 16.3.6 Try it: delayed labels. Eight parcels with scores; some delivery results are still unknown.
// Tap a card to change its result (unknown -> late -> on time). Accuracy is reported only when all labels are in.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const NAMES = ['Nell', 'Oak', 'Pine', 'Reed', 'Sage', 'Teal', 'Vale', 'Wren'];
  const SCORES = [30, 20, 10, 40, 60, 60, 45, 25];
  // result: null = unknown, 1 = late, 0 = on time
  const TUE = [null, 0, 0, 0, 1, 1, 1, null], WED = [1, 0, 0, 0, 1, 1, 1, 0];
  let scores = SCORES.slice(), res = TUE.slice(), sawFull = false, fresh = false, wedFresh = WED.slice(), tueFresh = TUE.slice();

  const svg = s('svg', { viewBox: '0 0 480 300', role: 'img', 'aria-label': 'Eight parcel cards' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: delayed labels'),
    h('p', { class: 'sub' }, 'A score of 50% or more predicts late. Tap a card to change its delivery result: ? (unknown), late, or on time.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' },
          btn('Tuesday morning', () => { res = fresh ? tueFresh.slice() : TUE.slice(); draw(); }),
          btn('Wednesday morning', () => { res = fresh ? wedFresh.slice() : WED.slice(); draw(); }, 'go'),
          btn('New data', newData),
          btn('Start again', () => { scores = SCORES.slice(); res = TUE.slice(); fresh = false; sawFull = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function hideSome(full) { const r = full.slice(); let n = rnd(1, 3); while (n > 0) { const i = rnd(0, 7); if (r[i] !== null) { r[i] = null; n--; } } return r; }
  function newData() {
    scores = scores.map(() => rnd(1, 9) * 10);
    wedFresh = scores.map(() => rnd(0, 1));
    tueFresh = hideSome(wedFresh); res = tueFresh.slice(); fresh = true; sawFull = false; draw();
  }

  const chal = challenges(ch, [
    { text: 'Press “Wednesday morning”. What is the accuracy of all eight predictions?', check: st => st.unknown === 0 && st.acc === 75 && !st.fresh,
      why: 'Six correct out of eight: 6 ÷ 8 × 100 = 75%.' },
    { text: 'Now tap a card until its result is “?” again. Can the full accuracy still be reported?', check: st => st.unknown > 0 && st.sawFull,
      why: 'No. A missing result is unknown, not correct and not wrong, so we wait for the complete group.' },
    { text: 'Tap results so that all eight predictions are correct.', check: st => st.unknown === 0 && st.correct === 8,
      why: 'Every result matches its prediction: 8 ÷ 8 × 100 = 100%.' },
    { text: 'Press “New data”, then reveal all results with “Wednesday morning”.', check: st => st.fresh && st.unknown === 0,
      why: 'With new parcels the rule is the same: accuracy = correct ÷ total × 100, once every label has arrived.' },
  ]);

  const T = (x, y, t, fill, size = 15, anchor = 'middle', weight = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': weight, 'font-family': 'Consolas, monospace' }, t);
  svg.addEventListener('click', e => {
    const t = e.target.closest('[data-i]'); if (!t) return;
    const i = +t.dataset.i;
    res[i] = res[i] === null ? 1 : res[i] === 1 ? 0 : null; draw();
  });

  function draw() {
    const k = [];
    let correct = 0, known = 0;
    scores.forEach((sc, i) => {
      const x = 14 + (i % 4) * 115, y = 14 + Math.floor(i / 4) * 140, pred = sc >= 50 ? 1 : 0, r = res[i];
      const ok = r !== null && r === pred;
      if (r !== null) { known++; if (ok) correct++; }
      const col = r === null ? C.muted : ok ? C.green : C.pink;
      k.push(s('g', { 'data-i': i, style: 'cursor:pointer' },
        s('rect', { x, y, width: 106, height: 128, rx: 10, fill: C.bg, stroke: col, 'stroke-width': 2 }),
        T(x + 53, y + 24, NAMES[i], C.ink, 16, 'middle', 700),
        T(x + 53, y + 46, `score ${sc}%`, C.muted, 14),
        T(x + 53, y + 66, pred ? 'says late' : 'says on time', pred ? C.amber : C.cyan, 14),
        T(x + 53, y + 88, r === null ? 'result ?' : r ? 'was late' : 'was on time', C.ink, 14),
        T(x + 53, y + 117, r === null ? '?' : ok ? '✓' : '✗', col, 22, 'middle', 700)));
    });
    svg.replaceChildren(...k);
    const unknown = 8 - known, acc = correct / 8 * 100;
    if (unknown === 0) sawFull = true;
    const lines = ['Accuracy = correct ÷ total × 100',
      `Known results: ${known} of 8   correct: ${correct}`, `Unknown (?): ${unknown}`];
    if (unknown === 0) lines.push([`Accuracy = ${correct} ÷ 8 × 100 = ${acc}%`, C.amber]);
    else lines.push([`Full accuracy: wait for ${unknown} more label${unknown > 1 ? 's' : ''}`, C.amber],
      known ? `(So far ${correct} of ${known} checked are correct.)` : '(No results checked yet.)');
    fbox(box, lines);
    note.textContent = unknown === 0 ? 'All labels have arrived, so the accuracy describes the whole group.'
      : 'Do not count a ? as on time. Missing results are unknown, not correct and not incorrect.';
    chal.update({ unknown, acc, correct, sawFull, fresh });
  }
  draw();
}
