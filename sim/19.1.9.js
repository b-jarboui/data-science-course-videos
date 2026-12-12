// 19.1.9 Try it: byte-pair encoding. Count neighbouring pieces, join the most frequent pair, repeat.
export default function mount(root, kit) {
  const { h, C, btn, pill, fbox, rnd, challenges } = kit;
  // the 43 tokens of our six reviews, as word counts (slow first, so ties go to s + lo as in the lesson)
  const START = { slow: 6, plot: 4, loved: 2, great: 6, idea: 1, book: 5, a: 9, the: 2, is: 1, i: 2, ending: 2, boring: 1, but: 1, this: 1 };
  const WORDS = Object.keys(START), TESTS = ['slowly', 'plots', 'greatest', 'boringly'];
  let cnt = { ...START }, merges = [], seg, nonTop = false, test = 'slowly', lesson = true;
  const resetSeg = () => { seg = Object.fromEntries(WORDS.map(w => [w, [...w]])); };
  resetSeg();

  const words = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '.5rem .9rem' } });
  const pairs = h('div', { class: 'sim-row' }), testRow = h('div', { class: 'sim-row' }), testOut = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '.3rem', marginTop: '.5rem' } });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: build pieces by joining pairs'),
    h('p', { class: 'sub' }, 'Every word starts as single letters (×n = how many times the word appears). Join the most frequent neighbouring pair, again and again.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, words,
        h('div', { class: 'sim-note' }, 'Most frequent neighbouring pairs (tap one to join it):'), pairs,
        h('div', { class: 'sim-row' }, btn('Merge the top pair', () => { const p = count()[0]; if (p) merge(p[0]); }, 'go'),
          btn('Undo', undo), btn('New data (random counts)', newData), btn('Start again', reset)),
        h('div', { class: 'sim-note' }, 'A new word, cut with the merges learned so far (single letters are always kept):'), testRow, testOut),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function count() {          // pair -> count, in order of first appearance, then sorted by count (stable)
    const m = new Map();
    for (const w of WORDS) { const p = seg[w]; for (let i = 0; i + 1 < p.length; i++) { const k = p[i] + ' ' + p[i + 1]; m.set(k, (m.get(k) || 0) + cnt[w]); } }
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }
  const join = (p, a, b) => { const o = []; for (let i = 0; i < p.length; i++) { if (i + 1 < p.length && p[i] === a && p[i + 1] === b) { o.push(a + b); i++; } else o.push(p[i]); } return o; };
  const total = () => WORDS.reduce((t, w) => t + seg[w].length * cnt[w], 0);
  const startTotal = () => WORDS.reduce((t, w) => t + w.length * cnt[w], 0);
  function merge(key) {
    const c = count(); if (!c.length) return;
    if (c.find(x => x[0] === key)[1] < c[0][1]) nonTop = true;
    const [a, b] = key.split(' '), before = total();
    for (const w of WORDS) seg[w] = join(seg[w], a, b);
    merges.push({ key, drop: before - total() }); draw();
  }
  function replay() { resetSeg(); for (const m of merges) { const [a, b] = m.key.split(' '); for (const w of WORDS) seg[w] = join(seg[w], a, b); } }
  function undo() { if (merges.length) { merges.pop(); replay(); draw(); } }
  function reset() { cnt = { ...START }; merges = []; nonTop = false; lesson = true; resetSeg(); draw(); }
  function newData() { for (const w of WORDS) cnt[w] = rnd(1, 9); merges = []; lesson = false; resetSeg(); draw(); }
  const cut = word => { let p = [...word]; for (const m of merges) { const [a, b] = m.key.split(' '); p = join(p, a, b); } return p; };

  const chal = challenges(ch, [
    { text: 'Press “Merge the top pair” once. Which pair was joined, and why?',
      check: st => st.lesson && st.merges[0] === 'l o', why: 'l + o: slow (6) + plot (4) + loved (2) gives 12 copies, more than any other pair.' },
    { text: 'From the start, do three merges that follow the rule. How many pieces are gone?',
      check: st => st.lesson && st.merges.length === 3 && st.drop === 25, why: '12 + 7 + 6 = 25: each merge removes one piece for every copy of the pair.' },
    { text: 'Keep merging until slow is a single piece. How is slowly cut now?',
      check: st => st.slow1, why: 'slowly becomes slow + l + y: a new word built from known pieces.' },
    { text: 'Undo, then tap a pair that is not at the top and join it. Compare the drop.',
      check: st => st.nonTop, why: 'A smaller count removes fewer pieces. The rule joins the pair with the largest count.' },
  ]);
  ch.addEventListener('click', () => draw());

  function draw() {
    const c = count(), top = c.length ? c[0][1] : 0;
    words.replaceChildren(...WORDS.map(w => h('div', { style: { display: 'flex', alignItems: 'center', gap: '.2rem' } },
      ...seg[w].map(p => h('span', { style: { font: '700 1.05rem/1.2 Consolas, monospace', padding: '.25rem .4rem', borderRadius: '.35rem',
        border: `2px solid ${p.length > 1 ? C.amber : C.cyan}`, color: p.length > 1 ? C.amber : C.cyan, background: '#0b1020' } }, p)),
      h('span', { style: { color: C.muted, font: '700 .95rem Consolas, monospace', marginLeft: '.15rem' } }, '×' + cnt[w]))));
    pairs.replaceChildren(...(c.length ? c.slice(0, 6).map(([k, n]) => btn(`${k.replace(' ', ' + ')}  ×${n}`, () => merge(k), n === top ? 'go' : ''))
      : [h('span', { class: 'sim-note', style: { margin: 0 } }, 'Every word is one piece: nothing left to join.')]));
    testRow.replaceChildren(...TESTS.map(t => btn(t, () => { test = t; draw(); }, t === test ? 'go' : '')));
    testOut.replaceChildren(...cut(test).map(p => pill(p, p.length > 1 ? C.amber : C.cyan)));
    const drop = startTotal() - total(), lastM = merges[merges.length - 1];
    fbox(box, [`merges so far: ${merges.length}`,
      merges.length ? 'learned: ' + merges.slice(-6).map(m => m.key.replace(' ', '')).join(', ') : 'learned: (none yet)',
      lastM ? `last merge ${lastM.key.replace(' ', ' + ')}: −${lastM.drop} pieces` : 'next merge = pair with the largest count',
      [`total pieces = ${startTotal()} − ${drop} = ${total()}`, C.amber]]);
    note.textContent = c.filter(x => x[1] === top).length > 1 ? `Several pairs share the top count of ${top}. Our rule takes the first one in the list.`
      : 'Pieces like lo are frequent, but they do not always mean something on their own.';
    chal.update({ lesson, merges: merges.map(m => m.key), drop, slow1: seg.slow.length === 1, nonTop });
  }
  draw();
}
