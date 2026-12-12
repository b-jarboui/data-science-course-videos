// 3.4.3 Try it: a Boolean mask. One question for every value gives True/False; the mask keeps the True ones.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, fmt, challenges } = kit;
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const START = [20, 22, 25, 30, 24, 21, 26];
  let a = START.slice(), limit = 25, ge = false, apply = false;

  const svg = s('svg', { viewBox: '0 0 480 290' });
  const code = h('div', { class: 'sim-fbox', style: { fontSize: '1.05rem' } });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const opBtn = btn('', () => { ge = !ge; draw(); });
  const lim = h('span', { class: 'sim-note', style: { margin: 0, fontFamily: 'Consolas, monospace', fontSize: '1.1rem' } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: a mask for hot days'),
    h('p', { class: 'sub' }, 'Ask one yes-or-no question about every reading at once. Change the number and the sign, then lay the mask over the readings like a stencil.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, code, svg,
        h('div', { class: 'sim-row' }, btn('−1', () => setL(limit - 1)), btn('+1', () => setL(limit + 1)), opBtn, lim),
        h('div', { class: 'sim-row' }, btn('', () => { apply = !apply; draw(); }, 'go'),
          btn('New week (random)', () => { a = a.map(() => rnd(15, 34)); a[a.indexOf(Math.max(...a))] = 35; draw(); }),   // one clear hottest day, so "exactly one" stays possible
          btn('Start again', () => { a = START.slice(); limit = 25; ge = false; apply = false; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));
  const apBtn = root.querySelectorAll('.sim-btn.go')[0];

  const chal = challenges(ch, [
    { text: 'With the lesson’s week, ask “greater than 25” and lay the mask over the readings.',
      check: st => st.original && st.apply && !st.ge && st.limit === 25, why: 'Two readings show through, 30 and 26: Thursday and Sunday. Mean = 56 ÷ 2 = 28.' },
    { text: 'Now you mean “25 or more”. Change the sign.',
      check: st => st.original && st.apply && st.ge && st.limit === 25, why: 'Greater than or equal lets Wednesday’s 25 through too: three days instead of two.' },
    { text: 'Find a question that lets exactly one day through.',
      check: st => st.apply && st.kept === 1, why: 'Only one True in the mask, so only one reading shows through.' },
    { text: 'Make a mask that is all False.',
      check: st => st.apply && st.kept === 0, why: 'No reading answers yes, so nothing shows through. The readings themselves are unchanged.' },
  ]);
  ch.addEventListener('click', () => draw());
  function setL(x) { limit = Math.max(10, Math.min(40, x)); draw(); }

  const T = (x, y, t, fill = C.ink, size = 16, anchor = 'middle', bold = false) =>
    s('text', { x, y, fill, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : null }, t);
  const X0 = 14, BW = 56, GAP = 8;

  function draw() {
    const mask = a.map(v => ge ? v >= limit : v > limit), kept = a.filter((_, i) => mask[i]), sign = ge ? '>=' : '>';
    const k = [T(X0, 22, 'readings', C.cyan, 16, 'start', true), T(X0, 160, `readings ${sign} ${limit}`, C.violet, 16, 'start', true)];
    a.forEach((v, i) => {
      const x = X0 + i * (BW + GAP), m = mask[i], cover = apply && !m;
      k.push(T(x + BW / 2, 50, DAYS[i], C.muted, 15),
        s('rect', { x, y: 60, width: BW, height: 56, rx: 8, fill: apply && m ? C.amber : C.bg, stroke: C.cyan, 'stroke-width': 2 }),
        T(x + BW / 2, 96, v, apply && m ? '#1a1300' : C.ink, 22, 'middle', true));
      if (cover) k.push(s('rect', { x: x - 2, y: 58, width: BW + 4, height: 60, rx: 8, fill: '#2a3352', 'fill-opacity': 0.92 }));
      k.push(s('rect', { x, y: 172, width: BW, height: 40, rx: 8, fill: 'none', stroke: m ? C.green : C.pink, 'stroke-width': 2 }),
        T(x + BW / 2, 198, m ? 'True' : 'False', m ? C.green : C.pink, 14, 'middle', true));
    });
    k.push(T(X0, 248, 'result:', C.ink, 16, 'start', true), T(X0 + 80, 248, !apply ? '(lay the mask to see)' : kept.length ? `[${kept.join(', ')}]` : '[ ]  (nothing shows through)', apply ? C.amber : C.muted, 16, 'start', true));
    k.push(T(X0, 276, `${a.map(v => v).length} readings, ${kept.length} True`, C.muted, 15, 'start'));
    svg.replaceChildren(...k);
    code.replaceChildren(h('div', {}, 'mask = readings ', h('span', { style: { color: C.violet } }, `${sign} ${limit}`)),
      h('div', {}, 'readings[mask]'));
    const sum = kept.reduce((p, q) => p + q, 0);
    fbox(box, [`question: is the reading ${ge ? 'greater than or equal to' : 'greater than'} ${limit}?`,
      `True count: ${kept.length}`, !apply ? ['mean of kept: lay the mask first', C.muted] : kept.length ? [`mean of kept: ${sum} ÷ ${kept.length} ${(sum * 100) % kept.length === 0 ? '=' : '≈'} ${fmt(Math.round(sum / kept.length * 100) / 100)}`, C.amber] : ['mean of kept: no values', C.muted]]);
    note.textContent = a.includes(limit) ? `A reading equals ${limit} exactly: “${sign}” ${ge ? 'keeps' : 'leaves out'} it. Say the question in words first.`
      : 'The mask only chooses what we look at. The original readings do not change.';
    opBtn.textContent = ge ? 'sign: >=' : 'sign: >';
    apBtn.textContent = apply ? 'Lift the mask' : 'Lay the mask over the readings';
    lim.textContent = `number = ${limit}`;
    chal.update({ apply, ge, limit, kept: kept.length, original: a.every((v, i) => v === START[i]) });
  }
  draw();
}
