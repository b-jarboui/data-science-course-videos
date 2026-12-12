// 19.1.4 Try it: a bigram language model. Count word pairs, turn them into probabilities, predict the next word.
export default function mount(root, kit) {
  const { h, C, btn, fbox, rnd, fmt, challenges } = kit;
  const REV = ['A great book, a great plot.', 'A slow book. The plot is slow.', 'I loved the ending. A great book.',
    'A boring book. Slow, slow, slow.', 'A great plot but a slow ending.', 'I loved this book. A great plot, a great idea.'];
  const tok = r => r.toLowerCase().replace(/[.,!]/g, '').split(/\s+/).filter(Boolean);
  let docs = REV.slice(), text = ['a'], picks = {}, trials = 0, random = false;

  const strip = h('div', { style: { font: '700 1.3rem/1.4 Consolas, monospace', background: '#fff8e6', color: '#1c2238', borderRadius: '.5rem', padding: '.55rem .8rem', overflowWrap: 'anywhere' } });
  const opts = h('div', { style: { display: 'grid', gap: '.55rem', marginTop: '.4rem' } });
  const startRow = h('div', { class: 'sim-row' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: predict the next word'),
    h('p', { class: 'sub' }, 'The model looks at the last word you typed and counts which words came next in our six reviews. Tap a word to accept it.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' },
        h('div', { class: 'sim-note', style: { marginTop: 0 } }, 'Your text:'), strip,
        h('div', { class: 'sim-note' }, 'Cards for the next word. Cyan bar = probability. Amber bar = share of your random picks.'), opts,
        h('div', { class: 'sim-row' }, btn('Pick 100 cards at random', pick100, 'go'), btn('Back one word', () => { if (text.length > 1) { text.pop(); clearPicks(); draw(); } })),
        startRow,
        h('div', { class: 'sim-row' }, btn('New data (random reviews)', newData), btn('Start again', reset))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function clearPicks() { picks = {}; trials = 0; }
  function reset() { docs = REV.slice(); text = ['a']; random = false; clearPicks(); draw(); }
  function newData() {
    const adj = ['great', 'slow', 'boring'], noun = ['book', 'plot', 'ending', 'idea'], pick = a => a[rnd(0, a.length - 1)];
    const one = () => { const k = rnd(0, 2); return k === 0 ? `a ${pick(adj)} ${pick(noun)}` : k === 1 ? `the ${pick(noun)} is ${pick(adj)}` : `I loved the ${pick(noun)}`; };
    // fresh reviews must not already solve the "only one next word" challenge
    do { docs = Array.from({ length: 6 }, () => one() + '. ' + one() + '.'); } while (chal.index === 3 && nextCounts('a').length === 1);
    text = ['a']; random = true; clearPicks(); draw();
  }
  // pairs inside each review only, never across two reviews
  const nextCounts = w => {
    const c = {};
    for (const d of docs.map(tok)) for (let i = 0; i + 1 < d.length; i++) if (d[i] === w) c[d[i + 1]] = (c[d[i + 1]] || 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  };
  const prob = (a, b) => { const c = nextCounts(a), tot = c.reduce((s, x) => s + x[1], 0), f = c.find(x => x[0] === b); return f ? [f[1], tot] : [0, tot]; };
  function pick100() {
    const c = nextCounts(text[text.length - 1]), cards = c.flatMap(([w, n]) => Array(n).fill(w));
    if (!cards.length) return;
    for (let k = 0; k < 100; k++) { const w = cards[rnd(0, cards.length - 1)]; picks[w] = (picks[w] || 0) + 1; }
    trials += 100; draw();
  }

  const chal = challenges(ch, [
    { text: 'Starting from “a”, tap the word the model thinks is most likely next.',
      check: st => !st.random && st.text === 'a great', why: 'Great: 6 of the 9 cards after a say great, so its probability is 6/9 = 2/3.' },
    { text: 'Build the text “a great plot” and read its probability.',
      check: st => !st.random && st.text === 'a great plot', why: '2/3 × 1/2 = 1/3: three of the nine paths from a reach great plot.' },
    { text: 'Go back to “a” and press “Pick 100 cards” a few times. Is the amber share of great close to 2/3?',
      check: st => st.last === 'a' && st.trials >= 300, why: 'Yes: random picks follow the counts, so about two of every three picks say great.' },
    { text: 'Find a word that has only one possible next word.',
      check: st => st.nOpts === 1, why: 'That next word gets probability 1. Pairs we never saw, like great ending, get 0.' },
  ]);
  ch.addEventListener('click', () => draw());

  function draw() {
    const last = text[text.length - 1], c = nextCounts(last), tot = c.reduce((s, x) => s + x[1], 0);
    strip.textContent = text.join(' ') + ' …';
    opts.replaceChildren(...(c.length ? c.map(([w, n]) => {
      const b = btn(w, () => { if (text.length < 10) { text.push(w); clearPicks(); draw(); } }, 'ghost'); b.style.width = '6rem';
      const share = trials ? (picks[w] || 0) / trials : 0;
      return h('div', { style: { display: 'flex', alignItems: 'center', gap: '.6rem' } }, b,
        h('div', { style: { flex: '1', minWidth: 0 } },
          h('div', { style: { height: '16px', width: (100 * n / tot) + '%', background: C.cyan, borderRadius: '4px', marginBottom: '4px' } }),
          h('div', { style: { height: '8px', width: (100 * share) + '%', background: C.amber, borderRadius: '3px' } })),
        h('span', { style: { font: '700 1rem Consolas, monospace', color: C.cyan, minWidth: '4.5rem', textAlign: 'right' } }, `${n}/${tot}`));
    }) : [h('div', { class: 'sim-note', style: { margin: 0 } }, `No word ever comes after “${last}” inside a review. Go back one word.`)]));
    startRow.replaceChildren(h('span', { class: 'sim-note', style: { margin: 0 } }, 'Start from:'),
      ...['a', 'great', 'i', 'the', 'slow'].map(w => btn(w, () => { text = [w]; clearPicks(); draw(); }, text.length === 1 && last === w ? 'go' : '')));
    let num = 1, den = 1; const steps = [];
    for (let i = 1; i < text.length; i++) { const [a, b] = prob(text[i - 1], text[i]); num *= a; den *= b; steps.push(`${a}/${b}`); }
    const g = (a, b) => b ? g(b, a % b) : a, k = g(num, den);
    const lines = [`after “${last}”: ${tot} pairs`, 'P(next) = count of pair ÷ pairs starting with the word'];
    if (c.length) lines.push(`P(${c[0][0]} | ${last}) = ${c[0][1]}/${tot} = ${fmt(Math.round(c[0][1] / tot * 1000) / 1000)}`);
    if (steps.length) lines.push([`P(text) = ${steps.join(' × ')} = ${num / k}/${den / k}`, C.amber]);
    if (trials) lines.push([`random picks: ${trials}`, C.amber]);
    fbox(box, lines);
    note.textContent = 'Each card has the same chance, so a word with more cards is more likely to be picked.';
    chal.update({ random, text: text.join(' '), last, trials, nOpts: c.length });
  }
  draw();
}
