// 19.1.1 Try it: tokenization. Turn the three steps on or off, pick a review, and search the tokens.
export default function mount(root, kit) {
  const { h, C, btn, pill, fbox, rnd, challenges } = kit;
  const REV = ['A great book, a great plot.', 'A slow book. The plot is slow.', 'I loved the ending. A great book.',
    'A boring book. Slow, slow, slow.', 'A great plot but a slow ending.', 'I loved this book. A great plot, a great idea.'];
  const WORDS = ['great', 'slow', 'book', 'plot'];
  let text = REV[0], rev = 1, low = true, punct = true, split = true, find = 'great', news = 0;

  const strip = h('div', { style: { font: '700 1.15rem/1.5 Consolas, monospace', background: '#fff8e6', color: '#1c2238',
    borderRadius: '.5rem', padding: '.6rem .8rem', overflowWrap: 'anywhere' } });
  const orig = h('div', { class: 'sim-note', style: { marginTop: 0, fontSize: '1.05rem', color: C.ink } });
  const toks = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '.45rem', marginTop: '.9rem', minHeight: '3rem' } });
  const revRow = h('div', { class: 'sim-row' }), stepRow = h('div', { class: 'sim-row' }), findRow = h('div', { class: 'sim-row' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: cut a review into tokens'),
    h('p', { class: 'sub' }, 'Pick a review, switch the three steps of our rule on or off, and see which tokens you get. Then search for a word.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, orig, h('div', { class: 'sim-note' }, 'The strip after the steps that are on:'), strip,
        h('div', { class: 'sim-note' }, 'The tokens, in the original order:'), toks,
        revRow, stepRow, findRow,
        h('div', { class: 'sim-row' }, btn('New review (random)', newReview, 'go'), btn('Start again', reset))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function newReview() {
    const adj = ['great', 'slow', 'boring'], noun = ['book', 'plot', 'ending', 'idea'], pick = a => a[rnd(0, a.length - 1)];
    const parts = [];
    for (let i = rnd(2, 3); i > 0; i--) {
      const k = rnd(0, 2);
      parts.push(k === 0 ? `a ${pick(adj)} ${pick(noun)}` : k === 1 ? `the ${pick(noun)} is ${pick(adj)}` : `I loved the ${pick(noun)}`);
    }
    text = parts.map((p, i) => p[0].toUpperCase() + p.slice(1) + (i === parts.length - 1 ? pick(['.', '!']) : pick(['.', ',', '!']))).join(' ');
    rev = 0; if (low && punct && split) news++; draw();
  }
  function reset() { text = REV[0]; rev = 1; low = punct = split = true; find = 'great'; news = 0; draw(); }

  const tokens = () => {
    let t = text;
    if (low) t = t.toLowerCase();
    if (punct) t = t.replace(/[.,!]/g, '');
    return split ? t.split(/\s+/).filter(Boolean) : [t];
  };
  const shown = () => { let t = text; if (low) t = t.toLowerCase(); if (punct) t = t.replace(/[.,!]/g, ''); return t; };
  const chal = challenges(ch, [
    { text: 'Use all three steps on review 6. How many tokens and how many different words do you get?',
      check: st => st.rev === 6 && st.all, why: 'Ten tokens, but only eight different words, because a and great each appear twice.' },
    { text: 'On review 6, switch off “Make letters small”. How many different words now?',
      check: st => st.rev === 6 && !st.low && st.punct && st.split, why: 'Nine: A and a now count as two different words, so we want every letter small.' },
    { text: 'Find a review where searching for “slow” finds 3 tokens.',
      check: st => st.find === 'slow' && st.hits === 3, why: 'Review 4 has slow three times, but only after we make letters small and remove the marks.' },
    { text: 'Press “New review” twice with all three steps on. Does the same rule still work?',
      check: st => st.news >= 2 && st.all, why: 'Yes: one rule for every review gives clean tokens the computer can search.' },
  ]);
  ch.addEventListener('click', () => draw());

  function draw() {
    orig.textContent = 'Original review: ' + text;
    strip.textContent = shown();
    const t = tokens(), diff = new Set(t).size, hits = t.filter(x => x === find).length;
    toks.replaceChildren(...t.map(x => h('span', { style: { font: '700 1.05rem/1.3 Consolas, monospace', padding: '.35rem .6rem', borderRadius: '.45rem',
      border: `2px solid ${x === find ? C.amber : C.cyan}`, color: x === find ? C.amber : C.cyan, background: '#0b1020', overflowWrap: 'anywhere' } }, x)));
    revRow.replaceChildren(...REV.map((r, i) => btn('Review ' + (i + 1), () => { text = r; rev = i + 1; draw(); }, rev === i + 1 ? 'go' : '')));
    const tg = (label, on, f) => btn((on ? '✓ ' : '✗ ') + label, f, on ? 'go' : 'ghost');
    stepRow.replaceChildren(tg('Make letters small', low, () => { low = !low; draw(); }),
      tg('Remove . , !', punct, () => { punct = !punct; draw(); }), tg('Cut at spaces', split, () => { split = !split; draw(); }));
    findRow.replaceChildren(h('span', { class: 'sim-note', style: { margin: 0 } }, 'Search for:'),
      ...WORDS.map(w => btn(w, () => { find = w; draw(); }, find === w ? 'go' : '')));
    fbox(box, ['rule: small letters → remove . , ! → cut at spaces',
      `steps on: ${[low && 'small', punct && 'marks', split && 'cut'].filter(Boolean).join(', ') || 'none'}`,
      [`tokens          = ${t.length}`, C.cyan], [`${split ? 'different words' : 'different tokens'} = ${diff}`, C.violet], [`“${find}” found   = ${hits}`, C.amber]]);
    note.textContent = !split ? 'Without cutting, the whole review is one token. Our search only checks complete tokens, so it cannot find one word inside it.'
      : !low || !punct ? 'Look for tokens like “Slow,” or “A”: they do not match the clean word, so the search misses them.'
      : 'All three steps are on: every token is a clean word, but we no longer see where sentences end.';
    chal.update({ rev, low, punct, split, all: low && punct && split, find, hits, news });
  }
  draw();
}
