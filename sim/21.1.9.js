// 21.1.9 Try it: retrieval-augmented generation. Pick the question and the retrieved passage; see the prompt, answer and citation.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const PASSAGES = {
    none: { label: 'No passage (model alone)', page: null, text: '' },
    p4: { label: 'Page 4, kept whole', page: 4, text: "A late book costs twenty cents a day. This late fee stops at five euros per book. Children's books have no late fee." },
    chunkA: { label: 'Chunk A only', page: 4, text: 'A late book costs twenty cents a day. This late fee stops at five euros per book.' },
    p3: { label: 'Page 3 (renewals)', page: 3, text: 'You can renew a loan twice, online or at the desk. A reserved book cannot be renewed. Return it by its due date.' },
  };
  const euros = c => c >= 100 ? `${Math.floor(c / 100)} euros${c % 100 ? ' ' + (c % 100) + ' cents' : ''}` : `${c} cents`;
  let kid = true, days = 3, pass = 'none';

  const svg = s('svg', { viewBox: '0 0 380 250', role: 'img', 'aria-label': 'Fee by days late' });
  const prompt = h('div'), answer = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), ch = h('div');
  const daysLb = h('span', { class: 'sim-note', style: { margin: 0 } });
  const pbtn = Object.fromEntries(Object.entries(PASSAGES).map(([k, p]) => [k, btn(p.label, () => { pass = k; draw(); })]));
  const kidB = btn("Child's picture book", () => { kid = true; draw(); }), novB = btn('Novel', () => { kid = false; draw(); });

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: find the passage, then answer from it'),
    h('p', { class: 'sub' }, 'Choose the question and which passage the search brings back. The prompt is built in three parts, and the answer can only be as good as the passage.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' },
        h('div', { class: 'sim-row', style: { marginTop: 0 } }, kidB, novB),
        h('div', { class: 'sim-row' }, btn('−1 day', () => setDays(days - 1)), btn('+1 day', () => setDays(days + 1)), btn('+5 days', () => setDays(days + 5)), daysLb),
        h('div', { class: 'sim-row' }, ...Object.values(pbtn)),
        h('div', { class: 'sim-row' }, btn('New question', () => {
          for (let t = 0; t < 60; t++) {   // a fresh question must not already solve the current challenge
            kid = Math.random() < 0.5; days = rnd(1, 40);
            if (!CH[chal.index].check({ kid, days, pass })) break;
          }
          draw(); })),
        svg, note),
      h('div', {}, h('div', { class: 'sim-card' }, prompt, h('div', { style: { height: '.8rem' } }), answer), h('div', { class: 'sim-card' }, ch)))));

  const CH = [
    { text: "Ask about the child's picture book, three days late, with page 4 kept whole.",
      check: st => st.kid && st.days === 3 && st.pass === 'p4', why: "Nothing to pay: page 4 says children's books have no late fee, and the answer cites page 4." },
    { text: 'Ask about a novel with page 4. Find the first day on which the fee stops growing.',
      check: st => !st.kid && st.pass === 'p4' && st.days === 25, why: 'Twenty-five days × 20 cents = 500 cents = 5 euros, the limit.' },
    { text: "Make the assistant give a confident wrong answer for the child's book.",
      check: st => st.kid && st.days > 0 && (st.pass === 'chunkA' || st.pass === 'none'), why: 'With chunk A or no passage, the exception is missing, so the answer is wrong but sounds just as sure.' },
    { text: 'Pick a passage that makes the assistant answer “I don’t know”.',
      check: st => st.pass === 'p3', why: 'Page 3 does not talk about fees, so the instructions tell the model to say it does not know. That is honest.' },
  ];
  const chal = challenges(ch, CH);

  function setDays(d) { days = Math.max(0, Math.min(40, d)); draw(); }
  const truth = () => kid ? 0 : Math.min(20 * days, 500);
  function reply() {
    const q = kid ? "child's book" : 'novel';
    if (pass === 'none') return { text: `About 25 cents a day, so ${euros(25 * days)}.`, cents: 25 * days, cite: 'none (invented)' };
    if (pass === 'p3') return { text: "I don't know. The passage does not say.", cents: null, cite: 'page 3' };
    if (pass === 'p4' && kid) return { text: "Nothing. Children's books have no late fee.", cents: 0, cite: 'page 4' };
    const c = Math.min(20 * days, 500);
    return { text: `${days} × 20 cents = ${20 * days} cents${20 * days > 500 ? ', but the fee stops at 5 euros' : ''}. You pay ${euros(c)}.`, cents: c, cite: 'page 4' };
  }
  const T = (x, y, t, fill = C.ink, size = 14, anchor = 'middle', w = 400) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-weight': w, 'font-family': 'Consolas, monospace' }, t);
  function drawPlot(r) {
    const L = 50, R = 366, TOP = 32, B = 200, x = d => L + (R - L) * d / 40, y = c => B - (B - TOP) * c / 1000;
    const k = [T(L, 16, kid ? "Fee for a child's book" : 'Fee for a novel', C.ink, 14, 'start'), T(R, 244, 'Days late', C.muted, 13, 'end')];
    for (let c = 0; c <= 1000; c += 250) k.push(s('line', { x1: L, x2: R, y1: y(c), y2: y(c), stroke: C.line }), T(L - 6, y(c) + 4, c / 100 + '€', C.muted, 13, 'end'));
    for (let d = 0; d <= 40; d += 10) k.push(T(x(d), B + 18, String(d), C.muted, 13));
    const line = (f, stroke, dash) => {
      const pts = []; for (let d = 0; d <= 40; d++) pts.push(`${x(d)},${y(Math.min(1000, f(d)))}`);
      return s('polyline', { points: pts.join(' '), fill: 'none', stroke, 'stroke-width': 2.5, 'stroke-dasharray': dash });
    };
    k.push(line(d => kid ? 0 : Math.min(20 * d, 500), C.green, null));
    if (pass === 'none') k.push(line(d => 25 * d, C.pink, '6 5'));
    if (pass === 'chunkA' && kid) k.push(line(d => Math.min(20 * d, 500), C.pink, '6 5'));
    k.push(s('line', { x1: x(days), x2: x(days), y1: TOP, y2: B, stroke: C.amber, 'stroke-dasharray': '3 4' }));
    if (r.cents !== null) k.push(s('circle', { cx: x(days), cy: y(Math.min(1000, r.cents)), r: 6, fill: r.cents === truth() ? C.green : C.pink }));
    k.push(T(L + 6, 230, 'green = what page 4 really says', C.green, 13, 'start'));
    svg.replaceChildren(...k);
  }
  function draw() {
    const P = PASSAGES[pass], r = reply(), ok = r.cents === null ? null : r.cents === truth();
    daysLb.textContent = `${days} day${days === 1 ? '' : 's'} late`;
    kidB.className = 'sim-btn ' + (kid ? 'go' : ''); novB.className = 'sim-btn ' + (kid ? '' : 'go');
    Object.entries(pbtn).forEach(([k, b]) => (b.className = 'sim-btn ' + (k === pass ? 'go' : '')));
    const question = `My ${kid ? "child's picture book" : 'novel'} is ${days} day${days === 1 ? '' : 's'} late. What do I pay?`;
    fbox(prompt, pass === 'none' ? [['PROMPT', C.muted], ['Question: ' + question, C.cyan]] : [['PROMPT', C.muted],
      ["1 Instructions: Answer only from the passage. Name the page. If the passage does not say, answer: I don't know.", C.ink],
      [`2 Passage (page ${P.page}): ${P.text}`, C.amber], ['3 Question: ' + question, C.cyan]]);
    fbox(answer, [['ANSWER', C.muted], r.text, ['Citation: ' + r.cite, C.violet],
      ok === null ? ['Honest: the passage does not cover this.', C.green] : ok ? ['Correct, and anyone can check it on page 4.', C.green] : [kid ? "Wrong. Page 4 says children's books have no late fee." : `Wrong. Page 4 gives ${euros(truth())}.`, C.pink]]);
    drawPlot(r);
    note.textContent = pass === 'none' ? 'Without a passage the model guesses from libraries in general. It sounds sure, but it is invented.'
      : pass === 'chunkA' ? 'Chunk A has the rule without its exception, so answers about children’s books go wrong.'
      : 'Retrieval-augmented generation: the prompt is made bigger with the passage we found.';
    chal.update({ kid, days, pass });
  }
  draw();
}
