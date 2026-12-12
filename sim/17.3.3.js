// 17.3.3 Try it: weight sharing. One pair of weights used at every filter position, or separate weights.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, challenges } = kit;
  const START = [4, 4, 1, 1];
  let x = START.slice(), share = true, W = [[1, -1], [1, -1], [1, -1]], selPos = 0;

  const svg = s('svg', { viewBox: '0 0 480 400', role: 'img', 'aria-label': 'Inputs connected to filter positions' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const shareBtn = btn('', () => { share = !share; if (share) W = W.map(() => W[selPos].slice()); draw(); }, 'go');
  const posLabel = h('span', { class: 'sim-note', style: { margin: 0 } });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: one filter, many places'),
    h('p', { class: 'sub' }, 'Left circles are the readings of one row; right circles are the filter positions. Tap a reading to change it. Tap a right circle to choose a position.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, shareBtn, posLabel),
        h('div', { class: 'sim-row' },
          btn('Left weight −1', () => setW(0, -1)), btn('Left weight +1', () => setW(0, 1)),
          btn('Right weight −1', () => setW(1, -1)), btn('Right weight +1', () => setW(1, 1))),
        h('div', { class: 'sim-row' },
          btn('Wider row (+1 pixel)', () => resize(1)), btn('Narrower row', () => resize(-1)),
          btn('New readings', () => { x = x.map(() => rnd(1, 4)); draw(); }),
          btn('Start again', () => { x = START.slice(); share = true; W = [[1, -1], [1, -1], [1, -1]]; selPos = 0; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'With sharing on, change the right weight from −1 to 0. What are the three scores?',
      check: st => st.share && st.x === '4,4,1,1' && st.wl === 1 && st.wr === 0,
      why: 'One change to the shared weight changed every position: the scores become 4, 4 and 1.' },
    { text: 'Make the row 8 pixels wide and turn sharing off. How many weights must be learned?',
      check: st => st.n === 8 && !st.share,
      why: '7 positions × 2 weights = 14 separate weights. With sharing it would still be only 2.' },
    { text: 'Turn sharing off and give only position 2 a different right weight.',
      check: st => !st.share && st.diff,
      why: 'Without sharing each position learns its own weights, so the same edge can score differently in different places.' },
  ]);

  function setW(side, d) {
    const v = Math.max(-3, Math.min(3, W[selPos][side] + d));
    if (share) W.forEach(p => { p[side] = v; }); else W[selPos][side] = v;
    draw();
  }
  function resize(d) {
    const n = Math.max(3, Math.min(8, x.length + d));
    while (x.length < n) { x.push(rnd(1, 4)); W.push(W[W.length - 1].slice()); }
    while (x.length > n) { x.pop(); W.pop(); }
    selPos = Math.min(selPos, n - 2); draw();
  }

  const T = (xx, y, txt, fill, size = 15, anchor = 'middle', bold = 400) => s('text', { x: xx, y, fill, 'font-size': size, 'font-weight': bold, 'text-anchor': anchor, 'font-family': 'Consolas', 'pointer-events': 'none' }, txt);
  const neg = v => String(v).replace('-', '−');
  const wc = v => v > 0 ? C.cyan : v < 0 ? C.pink : C.muted;
  function draw() {
    const n = x.length, P = n - 1, top = 50, span = 320, k = [];
    const yi = i => top + span * (i + 0.5) / n, yo = j => top + span * (j + 1) / n;
    const scores = W.map((p, j) => x[j] * p[0] + x[j + 1] * p[1]);
    k.push(T(90, 26, 'Readings', C.muted, 14), T(380, 26, 'Filter scores', C.muted, 14));
    for (let j = 0; j < P; j++) {
      const p = W[j], on = j === selPos;
      k.push(s('line', { x1: 108, y1: yi(j), x2: 352, y2: yo(j), stroke: wc(p[0]), 'stroke-width': (1.5 + Math.abs(p[0])) * (on ? 1.6 : 1), 'stroke-opacity': on ? 1 : 0.7 }),
        s('line', { x1: 108, y1: yi(j + 1), x2: 352, y2: yo(j), stroke: wc(p[1]), 'stroke-width': (1.5 + Math.abs(p[1])) * (on ? 1.6 : 1), 'stroke-opacity': on ? 1 : 0.7, 'stroke-dasharray': p[1] === 0 ? '5 5' : null }));
    }
    x.forEach((v, i) => {
      const c = s('circle', { cx: 90, cy: yi(i), r: Math.min(18, span / n / 2 - 2), fill: C.card, stroke: C.cyan, 'stroke-width': 2, cursor: 'pointer' });
      c.addEventListener('click', () => { x[i] = x[i] % 4 + 1; draw(); });
      k.push(c, T(90, yi(i) + 6, v, C.ink, 16, 'middle', 700), T(52, yi(i) + 5, `x${i + 1}`, C.muted, 14));
    });
    scores.forEach((v, j) => {
      const c = s('circle', { cx: 372, cy: yo(j), r: Math.min(20, span / n / 2), fill: C.card, stroke: j === selPos ? C.amber : C.violet, 'stroke-width': j === selPos ? 3.5 : 2, cursor: 'pointer' });
      c.addEventListener('click', () => { selPos = j; draw(); });
      k.push(c, T(372, yo(j) + 6, neg(v), C.ink, 16, 'middle', 700), T(420, yo(j) + 5, `pos ${j + 1}`, C.muted, 14, 'start'));
    });
    const count = share ? 2 : 2 * P;
    k.push(T(240, 392, share ? 'Shared: every line of one colour uses the same weight' : 'Not shared: each position has its own weights', share ? C.green : C.amber, 14));
    svg.replaceChildren(...k);
    shareBtn.textContent = share ? 'Sharing: ON (tap to turn off)' : 'Sharing: OFF (tap to turn on)';
    posLabel.textContent = share ? 'A change goes to every position.' : `Editing position ${selPos + 1} only.`;
    const p = W[selPos], a = x[selPos], b = x[selPos + 1];
    const m = v => (v < 0 ? `(${neg(v)})` : String(v));
    fbox(box, [`position ${selPos + 1}: ${a} × ${m(p[0])} + ${b} × ${m(p[1])} = ${neg(scores[selPos])}`,
      `scores: ${scores.map(neg).join(', ')}`, '',
      `without sharing: ${P} positions × 2 = ${2 * P} weights`, `with sharing: 1 filter = 2 weights`,
      [`weights to learn now: ${count}`, C.amber]]);
    note.textContent = share ? 'Like a stamp: you move it, but its shape (the two weights) stays the same.' : 'Each position can now learn something different, but there are more weights to learn.';
    const same = W.every(q => q[0] === W[0][0] && q[1] === W[0][1]);
    const diff = P >= 3 && W.every((q, j) => j === 1 || (q[0] === W[0][0] && q[1] === W[0][1])) && W[1][0] === W[0][0] && W[1][1] !== W[0][1];
    chal.update({ share: share && same, x: x.join(), wl: W[0][0], wr: W[0][1], n, diff });
  }
  draw();
}
