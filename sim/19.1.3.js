// 19.1.3 Try it: TF-IDF. Pick a review and a word; see the count, the IDF score and their product.
export default function mount(root, kit) {
  const { h, C, btn, fbox, rnd, fmt, challenges } = kit;
  const REV = ['A great book, a great plot.', 'A slow book. The plot is slow.', 'I loved the ending. A great book.',
    'A boring book. Slow, slow, slow.', 'A great plot but a slow ending.', 'I loved this book. A great plot, a great idea.'];
  const tok = r => r.toLowerCase().replace(/[.,!]/g, '').split(/\s+/).filter(Boolean);
  const TYPO = 'A great bok.';
  let docs = REV.slice(), cur = 3, word = 'a', typo = false, random = false;   // start on review 4, as in the video

  const list = h('div', { style: { display: 'grid', gap: '.4rem' } });
  const bars = h('div', { style: { display: 'grid', gap: '.55rem', marginTop: '.4rem' } });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: which words make a review different?'),
    h('p', { class: 'sub' }, 'Tap a review, then tap one of its words. Rare words get a bigger IDF score, so their bars grow.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' },
        h('div', { class: 'sim-note', style: { marginTop: 0 } }, 'Our reviews (the highlighted ones contain the chosen word):'), list,
        h('div', { class: 'sim-note' }, 'Words of the chosen review. Thin bar = count (TF). Thick bar = TF × IDF.'), bars,
        h('div', { class: 'sim-row' },
          btn('Add a review with a spelling mistake', addTypo), btn('New data (random reviews)', newData, 'go'), btn('Start again', reset))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function addTypo() { if (!typo) { docs.push(TYPO); typo = true; cur = docs.length - 1; word = 'bok'; draw(); } }
  function reset() { docs = REV.slice(); cur = 3; word = 'a'; typo = random = false; draw(); }
  function newData() {
    const adj = ['great', 'slow', 'boring'], noun = ['book', 'plot', 'ending', 'idea'], pick = a => a[rnd(0, a.length - 1)];
    const one = () => { const k = rnd(0, 2); return k === 0 ? `a ${pick(adj)} ${pick(noun)}` : k === 1 ? `the ${pick(noun)} is ${pick(adj)}` : `I loved the ${pick(noun)}`; };
    docs = Array.from({ length: 6 }, () => { const s = one() + '. ' + one() + '.'; return s[0].toUpperCase() + s.slice(1); });
    typo = false; random = true; cur = 0; word = tok(docs[0])[0]; draw();
  }
  const T = () => docs.map(tok);
  const df = w => T().filter(d => d.includes(w)).length;
  const idf = w => Math.log2(docs.length / df(w));
  const r2 = x => Math.round(x * 100) / 100, eq = x => Math.abs(x - r2(x)) < 1e-9 ? '=' : '≈';

  const chal = challenges(ch, [
    { text: 'Tap review 4 and find the word with the tallest TF × IDF bar. Tap it.',
      check: st => !st.random && !st.typo && st.cur === 3 && st.best.includes(st.word), why: 'Slow: 3 × 1 = 3 beats boring, 1 × 2.58 = 2.58, and a gets 1 × 0 = 0.' },
    { text: 'Find a word whose IDF score is 0 (press Start again if you changed the reviews).',
      check: st => st.idf === 0, why: 'A word in every review gets log₂(1) = 0: it does not help us tell reviews apart.' },
    { text: 'Add the review with a spelling mistake and look at the score of “bok”.',
      check: st => st.typo && st.word === 'bok', why: 'The typo is in only one of 7 reviews, so it gets the largest IDF, log₂ 7 ≈ 2.81, even though it is not useful.' },
    { text: 'Press New data. In the first review, tap the word with the tallest TF × IDF bar.',
      check: st => st.random && st.cur === 0 && st.best.includes(st.word), why: 'The tallest bar goes to the biggest count × IDF: a word that is frequent in this review but rare in the others. Two words can tie.' },
  ]);
  ch.addEventListener('click', () => draw());

  function draw() {
    const t = T(), d = t[cur], words = [...new Set(d)];
    if (!d.includes(word)) word = words[0];
    list.replaceChildren(...docs.map((r, i) => {
      const b = btn(`${i + 1}. ${r}`, () => { cur = i; draw(); }, i === cur ? 'go' : t[i].includes(word) ? '' : 'ghost');
      b.style.textAlign = 'left';
      if (i !== cur && t[i].includes(word)) b.style.borderColor = C.amber;
      return b;
    }));
    const rows = words.map(w => { const tf = d.filter(x => x === w).length, s = tf * idf(w); return { w, tf, s }; });
    const top = Math.max(...rows.map(r => r.s)), best = rows.filter(r => Math.abs(r.s - top) < 1e-9).map(r => r.w);
    const max = Math.max(3, ...rows.map(r => r.s), ...rows.map(r => r.tf));
    bars.replaceChildren(...rows.map(r => {
      const b = btn(r.w, () => { word = r.w; draw(); }, r.w === word ? 'go' : 'ghost');
      b.style.width = '5.6rem';
      return h('div', { style: { display: 'flex', alignItems: 'center', gap: '.6rem' } }, b,
        h('div', { style: { flex: '1', minWidth: 0 } },
          h('div', { style: { height: '6px', width: (100 * r.tf / max) + '%', background: C.muted, borderRadius: '3px', marginBottom: '4px' } }),
          h('div', { style: { height: '18px', width: (100 * r.s / max) + '%', background: r.w === word ? C.amber : C.cyan, borderRadius: '4px' } })),
        h('span', { style: { font: '700 1rem Consolas, monospace', color: r.w === word ? C.amber : C.cyan, minWidth: '3.2rem', textAlign: 'right' } }, fmt(r2(r.s))));
    }));
    const N = docs.length, f = df(word), i = idf(word), tf = d.filter(x => x === word).length;
    fbox(box, [`word: “${word}”   reviews: N = ${N}`,
      `document frequency = ${f} of ${N} reviews`,
      `IDF = log₂(${N} ÷ ${f}) ${eq(i)} ${fmt(r2(i))}`,
      `TF  = count in review ${cur + 1} = ${tf}`,
      [`TF × IDF = ${tf} × ${fmt(r2(i))} ${eq(tf * i) === '=' && eq(i) === '=' ? '=' : '≈'} ${fmt(r2(tf * i))}`, C.amber]]);
    note.textContent = f === N ? 'This word is in every review, so its IDF is 0 and its bar disappears.'
      : f === 1 ? 'Only one review has this word, so it gets the biggest IDF score.' : 'Fewer reviews with the word means a bigger IDF score.';
    chal.update({ cur, word, best, idf: r2(i), typo, random });
  }
  draw();
}
