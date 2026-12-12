// 13.1.5 Try it: Naive Bayes. Change the three yes/no answers; the prior times the
// smoothed clue probabilities gives each fruit type a score, then the scores share 100%.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const NAMES = ['plum', 'apple', 'pear'], COLS = [C.violet, '#fb923c', C.green];
  const QS = ['weight ≤ 150 g?', 'hue at least 4?', 'firmness at least 3?'];
  const L_N = [4, 4, 4], L_YES = [[4, 1, 3], [0, 1, 2], [1, 4, 1]];
  let n = L_N.slice(), yes = L_YES.map(r => r.slice()), ans = [0, 0, 0], lesson = true, toggled = false;

  const svg = s('svg', { viewBox: '0 0 460 330', role: 'img', 'aria-label': 'Yes counts in each group and the shares' });
  const box = h('div'), note = h('div', { class: 'sim-note', role: 'status' }), ch = h('div');
  const toggles = QS.map((q, i) => btn('', () => { ans[i] = 1 - ans[i]; toggled = true; draw(); }));

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: combine several clues'),
    h('p', { class: 'sub' }, 'Tap an answer to switch it between yes and no. The table shows how many fruits of each type answer yes. Smoothing adds one imaginary yes and one imaginary no.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        ...QS.map((q, i) => h('div', { class: 'sim-row' }, h('span', { style: { minWidth: '11rem' } }, q), toggles[i])),
        h('div', { class: 'sim-row' }, btn('New data', newData, 'go'), btn('Lesson fruits', restore))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With the lesson fruits, make all three answers yes. Which type gets the largest share?',
      check: st => st.lesson && st.ans.join() === '1,1,1', why: 'Plum, about 60.6%: 40 out of 40 + 6 + 20 = 66.' },
    { text: 'Predict, then change only the weight answer to no. Which type wins now?',
      check: st => st.lesson && st.ans.join() === '0,1,1',
      why: 'Pear wins with about 51.3%: most apples and pears answer no to the weight question.' },
    { text: 'Press New data and find answers that make apple the prediction.',
      check: st => !st.lesson && st.toggled && st.best === 1, why: 'The prediction follows whichever type makes the observed answers most common, after the prior.' },
  ]);

  function newData() {
    n = [0, 1, 2].map(() => rnd(3, 6));
    yes = n.map(g => [0, 1, 2].map(() => rnd(0, g)));
    lesson = false; toggled = false; draw();
  }
  function restore() { n = L_N.slice(); yes = L_YES.map(r => r.slice()); lesson = true; draw(); }

  const T = (x, y, t, fill = C.ink, size = 14, anchor = 'middle', weight = 600) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': weight }, t);

  const gcd = (x, y) => y ? gcd(y, x % y) : x;
  function draw() {
    const N = n[0] + n[1] + n[2];
    const parts = n.map((ng, g) => {
      const tops = [0, 1, 2].map(q => (ans[q] ? yes[g][q] : ng - yes[g][q]) + 1);
      const gc = gcd(ng, N), pt = ng / gc, pb = N / gc;
      return { tops, bottom: ng + 2, pt, pb, num: pt * tops[0] * tops[1] * tops[2], den: pb * (ng + 2) ** 3 };
    });
    const sc = parts.map(p => p.num / p.den), tot = sc[0] + sc[1] + sc[2], pr = sc.map(v => v / tot);
    const best = pr.indexOf(Math.max(...pr));
    const k = [];
    k.push(T(10, 20, 'Fruits answering yes (filled = yes)', C.ink, 14, 'start'));
    ['weight', 'hue', 'firm'].forEach((q, j) => k.push(T(150 + j * 110, 44, q, C.muted, 13)));
    NAMES.forEach((nm, g) => {
      const y = 76 + g * 46;
      k.push(T(10, y + 5, `${nm} (${n[g]})`, COLS[g], 14, 'start'));
      for (let q = 0; q < 3; q++) {
        const x0 = 150 + q * 110 - (n[g] - 1) * 8;
        for (let i = 0; i < n[g]; i++) {
          const on = i < yes[g][q];
          k.push(s('circle', { cx: x0 + i * 16, cy: y, r: 6, fill: on ? COLS[g] : 'none', stroke: COLS[g], 'stroke-width': 1.5 }));
        }
      }
    });
    k.push(T(10, 232, 'Predicted probability', C.ink, 14, 'start'));
    let x = 10;
    pr.forEach((p, g) => {
      const w = 440 * p;
      k.push(s('rect', { x, y: 244, width: Math.max(0, w - 2), height: 34, fill: COLS[g], 'fill-opacity': 0.85, rx: 3 }));
      x += w;
    });
    NAMES.forEach((nm, g) => k.push(T(80 + g * 150, 310, `${nm} ${(pr[g] * 100).toFixed(1)}%`, COLS[g], 14)));
    svg.replaceChildren(...k);
    toggles.forEach((b, i) => { b.textContent = ans[i] ? 'Yes' : 'No'; b.className = 'sim-btn ' + (ans[i] ? 'go' : ''); });

    const sameDen = parts.every(p => p.den === parts[0].den);
    const lines = ['score = prior × P(each answer | type)'];
    parts.forEach((p, g) => lines.push([`${NAMES[g]}: ${p.pt}/${p.pb} × ${p.tops.map(t => `${t}/${p.bottom}`).join(' × ')} = ${p.num}/${p.den}`, COLS[g]]));
    if (sameDen) lines.push(`same bottom number, so compare ${parts.map(p => p.num).join(' + ')} = ${parts.reduce((a, p) => a + p.num, 0)}`);
    parts.forEach((p, g) => lines.push([`${NAMES[g]}: ${sameDen ? `${p.num} ÷ ${parts.reduce((a, q) => a + q.num, 0)}` : 'score ÷ sum'} = ${(pr[g] * 100).toFixed(1)}%`, COLS[g]]));
    fbox(box, lines);
    note.textContent = `Prediction: ${NAMES[best]}. A no answer uses the count of no answers plus one, over the group size plus two.`;
    chal.update({ ans: ans.slice(), lesson, toggled, best });
  }
  draw();
}
