// 19.1.5 Try it: add-one smoothing. Give every word extra blocks and share the total again.
export default function mount(root, kit) {
  const { h, C, btn, fbox, rnd, fmt, challenges } = kit;
  const REV = ['A great book, a great plot.', 'A slow book. The plot is slow.', 'I loved the ending. A great book.',
    'A boring book. Slow, slow, slow.', 'A great plot but a slow ending.', 'I loved this book. A great plot, a great idea.'];
  const tok = r => r.toLowerCase().replace(/[.,!]/g, '').split(/\s+/).filter(Boolean);
  const KS = [0, 0.5, 1, 2, 3];
  let docs = REV.slice(), ctx = 'great', k = 0, sel = 'ending', random = false;

  const rows = h('div', { style: { display: 'grid', gap: '.3rem', marginTop: '.4rem' } });
  const kRow = h('div', { class: 'sim-row' }), ctxRow = h('div', { class: 'sim-row' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: give unseen words a small chance'),
    h('p', { class: 'sub' }, 'Cyan blocks are words we really saw after the first word. Amber blocks are the extra blocks we give to every word. Tap a word to see its probability.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, ctxRow, kRow, rows,
        h('div', { class: 'sim-row' }, btn('New data (random reviews)', newData, 'go'), btn('Start again', reset))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  function reset() { docs = REV.slice(); ctx = 'great'; k = 0; sel = 'ending'; random = false; draw(); }
  function newData() {
    const adj = ['great', 'slow', 'boring'], noun = ['book', 'plot', 'ending', 'idea'], pick = a => a[rnd(0, a.length - 1)];
    const one = () => { const q = rnd(0, 2); return q === 0 ? `a ${pick(adj)} ${pick(noun)}` : q === 1 ? `the ${pick(noun)} is ${pick(adj)}` : `I loved the ${pick(noun)}`; };
    docs = Array.from({ length: 6 }, () => one() + '. ' + one() + '.');
    random = true; draw();
  }
  const T = () => docs.map(tok);
  const voc = () => [...new Set(T().flat())].sort();
  const counts = () => { const c = {}; for (const d of T()) for (let i = 0; i + 1 < d.length; i++) if (d[i] === ctx) c[d[i + 1]] = (c[d[i + 1]] || 0) + 1; return c; };
  const p3 = x => fmt(Math.round(x * 1000) / 1000);

  const chal = challenges(ch, [
    { text: 'After “great”, set the extra blocks to 1 and tap ending. What is its probability now?',
      check: st => !st.random && st.ctx === 'great' && st.k === 1 && st.sel === 'ending', why: '(0 + 1) ÷ (6 + 14) = 1/20 = 0.05: no longer impossible.' },
    { text: 'Keep 1 extra block and tap plot. What happened to its probability?',
      check: st => !st.random && st.ctx === 'great' && st.k === 1 && st.sel === 'plot', why: 'It fell from 3/6 = 0.5 to 4/20 = 0.2: seen words give some probability to unseen words.' },
    { text: 'Set the extra blocks to 3. How different are the bars now?',
      check: st => st.k === 3, why: 'Almost all bars look alike: too many extra blocks hide what we really saw in the reviews.' },
    { text: 'Press New data, pick any first word, and check that all probabilities still add up to 1.',
      check: st => st.random && st.k > 0, why: 'Always: the new total is the old total plus extra blocks for every word, so the shares add up to 1.' },
  ]);
  ch.addEventListener('click', () => draw());

  function draw() {
    const V = voc(), c = counts(), N = Object.values(c).reduce((a, b) => a + b, 0), tot = N + k * V.length;
    if (!V.includes(sel)) sel = V[0];
    ctxRow.replaceChildren(h('span', { class: 'sim-note', style: { margin: 0 } }, 'First word:'),
      ...['great', 'a', 'slow', 'the'].map(w => btn(w, () => { ctx = w; draw(); }, ctx === w ? 'go' : '')));
    kRow.replaceChildren(h('span', { class: 'sim-note', style: { margin: 0 } }, 'Extra blocks per word:'),
      ...KS.map(x => btn(fmt(x), () => { k = x; draw(); }, k === x ? 'go' : '')));
    rows.replaceChildren(...V.map(w => {
      const n = c[w] || 0, p = tot ? (n + k) / tot : 0, on = w === sel;
      const b = btn(w, () => { sel = w; draw(); }, on ? 'go' : 'ghost'); b.style.width = '5.8rem'; b.style.padding = '.3rem .2rem';
      const blocks = [];
      for (let i = 0; i < n; i++) blocks.push(h('span', { style: { width: '16px', height: '20px', background: C.cyan, borderRadius: '3px', flex: 'none' } }));
      for (let e = k; e > 0; e -= 1) blocks.push(h('span', { style: { width: Math.min(1, e) * 16 + 'px', height: '20px', background: C.amber, borderRadius: '3px', flex: 'none' } }));
      return h('div', { style: { display: 'flex', alignItems: 'center', gap: '.5rem' } }, b,
        h('div', { style: { flex: '1', minWidth: 0, display: 'flex', gap: '2px', flexWrap: 'wrap' } }, ...blocks),
        h('span', { style: { font: '700 1rem Consolas, monospace', color: on ? C.amber : n ? C.cyan : C.muted, minWidth: '3.4rem', textAlign: 'right' } }, p3(p)));
    }));
    const n = c[sel] || 0, seen = Object.keys(c).length, unseen = V.length - seen;
    const unseenShare = tot ? unseen * k / tot : 0;
    fbox(box, [`after “${ctx}”: ${N} blocks seen, ${V.length} words`,
      'new count = count + extra', 'new total = total + extra × words',
      [`P(${sel}) = (${n} + ${fmt(k)}) ÷ (${N} + ${fmt(k)} × ${V.length}) = ${p3(tot ? (n + k) / tot : 0)}`, C.amber],
      `unseen words share: ${p3(unseenShare)}   all add up to 1`]);
    note.textContent = k === 0 ? `With no extra blocks, the ${unseen} unseen words have probability 0, as if they were impossible.`
      : `Every word now has a chance. The ${unseen} unseen words together get ${p3(unseenShare)} of the probability.`;
    chal.update({ random, ctx, k, sel });
  }
  draw();
}
