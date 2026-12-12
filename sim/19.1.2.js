// 19.1.2 Try it: bag of words. Pick or build a review, shake the bag, and watch the count vector.
export default function mount(root, kit) {
  const { h, C, btn, fbox, rnd, challenges } = kit;
  const REV = ['A great book, a great plot.', 'A slow book. The plot is slow.', 'I loved the ending. A great book.',
    'A boring book. Slow, slow, slow.', 'A great plot but a slow ending.', 'I loved this book. A great plot, a great idea.'];
  const tok = r => r.toLowerCase().replace(/[.,!]/g, '').split(/\s+/).filter(Boolean);
  const VOC = [...new Set(REV.flatMap(tok))].sort();   // 14 words in alphabet order
  const R5 = tok(REV[4]);
  let t = tok(REV[0]), rev = 1, shakes = 0, swapped = false;

  const seq = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '.4rem', minHeight: '2.6rem' } });
  const grid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(4.9rem, 1fr))', gap: '.45rem', marginTop: '.4rem' } });
  const revRow = h('div', { class: 'sim-row' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: put a review in the bag'),
    h('p', { class: 'sub' }, 'Pick a review, or tap words in the vocabulary to write your own. Each box counts how often its word appears.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' },
        h('div', { class: 'sim-note', style: { marginTop: 0 } }, 'Tokens of the review:'), seq,
        h('div', { class: 'sim-note' }, 'The vocabulary: 14 words in alphabet order. Tap a word to add it.'), grid,
        revRow,
        h('div', { class: 'sim-row' },
          btn('Shake the bag (mix the order)', shake, 'go'), btn('Swap great and slow', swap),
          btn('Remove last token', () => { if (t.length) { t.pop(); rev = 0; draw(); } }), btn('Empty the bag', () => { t = []; rev = 0; draw(); }),
          btn('New data (random review)', () => {
            for (let k = 0; k < 60; k++) {   // a random review must not already solve the current challenge
              t = Array.from({ length: rnd(4, 9) }, () => VOC[rnd(0, VOC.length - 1)]); rev = 0;
              if (!CH[chal.index].check({ rev, shakes: -1, swapped, v: vec(), t })) break;
            }
            draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function shake() {
    if (t.length < 2) return;
    const old = t.join(' ');
    for (let k = 0; k < 20 && t.join(' ') === old; k++)
      for (let i = t.length - 1; i > 0; i--) { const j = rnd(0, i); [t[i], t[j]] = [t[j], t[i]]; }
    shakes++; draw();
  }
  function swap() { t = t.map(w => w === 'great' ? 'slow' : w === 'slow' ? 'great' : w); swapped = true; rev = 0; draw(); }
  const vec = () => VOC.map(w => t.filter(x => x === w).length);

  const CH = [
    { text: 'Pick review 4. What number sits in the box under slow?',
      check: st => st.rev === 4, why: 'Three: slow appears three times. All the counts add up to 6, the number of tokens.' },
    { text: 'Press “Shake the bag”. Does the vector change?',
      check: st => st.shakes >= 1, why: 'No: the order of the tokens changes, but every count stays the same.' },
    { text: 'Write your own review whose vector has slow = 2 and great = 1.',
      check: st => st.v[VOC.indexOf('slow')] === 2 && st.v[VOC.indexOf('great')] === 1, why: 'Right: the vector only says how often each word appears.' },
    { text: 'Pick review 5, then press “Swap great and slow”. Compare the two vectors.',
      check: st => st.swapped && st.t.join(' ') === 'a slow plot but a great ending', why: 'A slow plot but a great ending has the same vector as review 5, yet it means something different: word order is lost.' },
  ];
  const chal = challenges(ch, CH);
  ch.addEventListener('click', () => draw());

  function draw() {
    const v = vec(), n = t.length;
    seq.replaceChildren(...(n ? t.map(w => h('span', { style: { font: '700 1.05rem/1.3 Consolas, monospace', padding: '.3rem .55rem', borderRadius: '.45rem',
      border: `2px solid ${w === 'slow' ? C.pink : C.cyan}`, color: w === 'slow' ? C.pink : C.cyan } }, w))
      : [h('span', { class: 'sim-note', style: { margin: 0 } }, 'The bag is empty.')]));
    grid.replaceChildren(...VOC.map((w, i) => h('div', { style: { textAlign: 'center', border: `1px solid ${v[i] ? C.amber : '#344264'}`, borderRadius: '.6rem', padding: '.3rem .2rem', background: '#0b1020' } },
      Object.assign(btn(w, () => { if (t.length < 14) { t.push(w); rev = 0; draw(); } }, 'ghost'), { style: 'width:100%;padding:.45rem .2rem' }),
      h('div', { style: { font: '700 1.5rem/1.2 Consolas, monospace', color: v[i] ? C.amber : C.muted } }, String(v[i])))));
    revRow.replaceChildren(...REV.map((r, i) => btn('Review ' + (i + 1), () => { t = tok(r); rev = i + 1; swapped = false; draw(); }, rev === i + 1 ? 'go' : '')));
    const same5 = rev !== 5 && v.join() === VOC.map(w => R5.filter(x => x === w).length).join();
    fbox(box, [rev ? `review ${rev}: ${REV[rev - 1]}` : 'your review: ' + (t.join(' ') || '(empty)'),
      'count of a word = times it appears',
      [`vector = [${v.join(', ')}]`, C.amber], `sum of counts = ${v.reduce((a, b) => a + b, 0)} = ${n} tokens`]);
    note.textContent = same5 ? 'This vector is exactly the same as review 5, but the words are in a different order.'
      : n ? 'The vector keeps how often each word appears, but not where it appears.' : 'Tap words in the vocabulary to fill the bag.';
    chal.update({ rev, shakes, swapped, v, t });
  }
  draw();
}
