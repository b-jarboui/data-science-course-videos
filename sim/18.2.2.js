// 18.2.2 Try it: KL divergence between the studio's wish P and the generator Q, with 8 cards each.
// KL(Q‖P) = sum of Q × ln(Q ÷ P), using the generator's probabilities as shares.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, rnd, challenges } = kit;
  const fmt = x => { const v = Math.round(x * 1e4) / 1e4; return (v < 0 ? '−' : '') + String(Math.abs(v)); };
  const r4 = x => Math.round(x * 10000) / 10000;
  const f4 = x => { const v = r4(x); return (v < 0 ? '−' : '') + Math.abs(v).toFixed(4); };
  let pb = 4, qb = 6;

  const svg = s('svg', { viewBox: '0 0 500 400' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: KL divergence'),
    h('p', { class: 'sub' }, 'Each set has 8 cards. P is the studio’s wish, Q is what the generator uses. Change the number of bowl cards and watch the KL divergence.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0, minWidth: '8.5rem' } }, 'P studio bowls'),
          btn('− bowl', () => set(pb - 1, qb)), btn('+ bowl', () => set(pb + 1, qb))),
        h('div', { class: 'sim-row' }, h('span', { class: 'sim-note', style: { margin: 0, minWidth: '8.5rem' } }, 'Q generator bowls'),
          btn('− bowl', () => set(pb, qb - 1)), btn('+ bowl', () => set(pb, qb + 1))),
        h('div', { class: 'sim-row' },
          btn('New data', () => {
            for (let t = 0; t < 60; t++) {   // fresh cards must not already solve the current challenge
              const a = rnd(1, 7), b = rnd(1, 7), p = [a / 8, 1 - a / 8], q = [b / 8, 1 - b / 8];
              if (!CH[chal.index].check({ pb: a, qb: b, kq: kl(q, p), kp: kl(p, q) }) || t === 59) { set(a, b); break; }
            } }, 'go'),
          btn('Swap P and Q', () => set(qb, pb)),
          btn('Start again', () => set(4, 6)))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const P = () => [pb / 8, 1 - pb / 8], Q = () => [qb / 8, 1 - qb / 8];
  const kl = (a, b) => a.reduce((t, ai, i) => t + ai * Math.log(ai / b[i]), 0);

  const CH = [
    { text: 'Make the KL divergence exactly 0.', check: st => st.pb === st.qb,
      why: 'Both sets have the same cards, so every ratio is 1 and every logarithm is 0.' },
    { text: 'Set the lesson’s case: the studio has 4 bowl cards, the generator has 6. Read the KL.', check: st => st.pb === 4 && st.qb === 6,
      why: '0.75 × ln 1.5 + 0.25 × ln 0.5 = 0.3041 − 0.1733 = 0.1308.' },
    { text: 'Make the KL divergence bigger than 0.5.', check: st => st.kq > 0.5,
      why: 'When the two sets of probabilities are far apart, the ratios are far from 1, so the KL grows.' },
    { text: 'Find two different sets where swapping P and Q gives the same answer.', check: st => st.pb !== st.qb && Math.abs(st.kq - st.kp) < 1e-9,
      why: 'Here Q is P with bowls and vases exchanged, so both directions use the same numbers. Usually swapping changes the answer.' },
  ];
  const chal = challenges(ch, CH);

  function set(a, b) { pb = Math.max(1, Math.min(7, a)); qb = Math.max(1, Math.min(7, b)); draw(); }

  const T = (x, y, str, col, size = 15, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);
  const mini = (cx, cy, bowl, col) => s('polygon', { fill: col, 'fill-opacity': 0.25, stroke: col, 'stroke-width': 2,
    points: bowl ? `${cx - 5},${cy + 12} ${cx + 5},${cy + 12} ${cx + 14},${cy - 12} ${cx - 14},${cy - 12}`
                 : `${cx - 6},${cy + 12} ${cx + 6},${cy + 12} ${cx + 12},${cy} ${cx + 5},${cy - 12} ${cx - 5},${cy - 12} ${cx - 12},${cy}` });

  function draw() {
    const p = P(), q = Q(), kq = kl(q, p), kp = kl(p, q), k = [];
    [['P studio', pb, 20, C.cyan], ['Q generator', qb, 92, C.amber]].forEach(([name, nb, y, col]) => {
      k.push(T(10, y + 32, name, col, 15, 'start', true));
      for (let i = 0; i < 8; i++) {
        const x = 128 + i * 45, bowl = i < nb;
        k.push(s('rect', { x, y, width: 40, height: 54, rx: 6, fill: C.bg, stroke: bowl ? C.cyan : C.pink, 'stroke-width': 1.5 }), mini(x + 20, y + 27, bowl, bowl ? C.cyan : C.pink));
      }
    });
    // bars: probability of bowl and vase in P and Q
    const BASE = 330, HT = 140, names = ['bowl', 'vase'];
    k.push(s('line', { x1: 40, x2: 480, y1: BASE, y2: BASE, stroke: C.muted }));
    names.forEach((nm, i) => {
      const gx = 150 + i * 200;
      [[p[i], C.cyan, -32, 'P'], [q[i], C.amber, 32, 'Q']].forEach(([v, col, dx, lab]) => {
        k.push(s('rect', { x: gx + dx - 24, y: BASE - v * HT, width: 48, height: v * HT, fill: col, 'fill-opacity': 0.75, rx: 3 }),
          T(gx + dx, BASE - v * HT - 8, fmt(v), col, 15, 'middle', true), T(gx + dx, BASE + 20, lab, col, 15, 'middle', true));
      });
      k.push(T(gx, BASE + 44, `${nm}: Q ÷ P = ${fmt(r4(q[i] / p[i]))}`, i ? C.pink : C.cyan, 15));
    });
    k.push(T(250, 172, `KL(Q‖P) = ${f4(kq)}`, C.green, 17, 'middle', true));
    svg.replaceChildren(...k);

    const lines = [];
    names.forEach((nm, i) => {
      const ratio = q[i] / p[i];
      lines.push(`${nm}: ${fmt(q[i])} ÷ ${fmt(p[i])} = ${fmt(r4(ratio))}`, [`  ${fmt(q[i])} × ln ${fmt(r4(ratio))} = ${fmt(q[i])} × ${f4(Math.log(ratio))}`, C.muted], [`  share = ${f4(q[i] * Math.log(ratio))}`, i ? C.pink : C.cyan]);
    });
    lines.push([`KL(Q‖P) = ${f4(kq)}`, C.green], [`swapped: KL(P‖Q) = ${f4(kp)}`, C.violet]);
    fbox(box, lines);
    note.textContent = pb === qb ? 'Same cards in both sets: the KL divergence is 0.'
      : Math.abs(kq - kp) < 1e-9 ? 'Both directions give the same number here, but only because the sets mirror each other.'
      : 'Swapping P and Q changes which probabilities are used as shares, so the answer changes.';
    chal.update({ pb, qb, kq, kp });
  }
  draw();
}
