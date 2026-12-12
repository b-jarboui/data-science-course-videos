// 18.2.8 Try it: autoregressive generation of a pottery shape, bottom → middle → rim.
// Each next measurement uses conditional probabilities from the shapes that match the earlier choices.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const fmt = x => { const v = Math.round(x * 1e4) / 1e4; return (v < 0 ? '−' : '') + String(Math.abs(v)); };
  const ORIG = [[1, 3, 4], [2, 3, 5], [1, 3, 2], [2, 4, 1]], EXTRA = [2, 3, 4];
  const NAMES = ['bottom', 'middle', 'rim'];
  let extra = false, chosen = [], steps = [], gens = {}, total = 0, certain = false, built = [];

  const svg = s('svg', { viewBox: '0 0 500 430' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div'), opts = h('div', { class: 'sim-row' });
  const exB = btn('', () => { extra = !extra; chosen = []; steps = []; gens = {}; total = 0; draw(); });
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: build a shape one step at a time'),
    h('p', { class: 'sub' }, 'Choose the bottom, then the middle, then the rim. Each choice only uses the original shapes that match what you already chose.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg, opts,
        h('div', { class: 'sim-row' },
          btn('Random next choice', randomNext, 'go'),
          btn('Start a new shape', () => { chosen = []; steps = []; draw(); }),
          btn('Generate 1000 shapes', () => { for (let i = 0; i < 1000; i++) { const p = []; while (p.length < 3) p.push(sample(p)); gens[p.join()] = (gens[p.join()] || 0) + 1; total++; } draw(); })),
        h('div', { class: 'sim-row' }, exB)),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const data = () => extra ? [...ORIG, EXTRA] : ORIG;
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const frac = (n, d) => { const g = gcd(n, d); return d / g === 1 ? String(n / g) : `${n / g}/${d / g}`; };
  function options(prefix) {
    const match = data().filter(m => prefix.every((v, i) => m[i] === v)), cnt = {};
    match.forEach(m => { cnt[m[prefix.length]] = (cnt[m[prefix.length]] || 0) + 1; });
    return Object.keys(cnt).map(Number).sort((a, b) => a - b).map(v => ({ v, n: cnt[v], d: match.length }));
  }
  function sample(prefix) { const o = options(prefix); let u = Math.random() * o[0].d; for (const x of o) { u -= x.n; if (u < 0) return x.v; } return o[o.length - 1].v; }
  function choose(o) {
    if (chosen.length >= 3) { chosen = []; steps = []; }
    chosen.push(o.v); steps.push(o); if (o.n === o.d) certain = true;
    if (chosen.length === 3) built.push({ shape: chosen.join(), extra });
    draw();
  }
  function randomNext() { if (chosen.length >= 3) { chosen = []; steps = []; } const v = sample(chosen); choose(options(chosen).find(o => o.v === v)); }

  const chal = challenges(ch, [
    { text: 'Build the second bowl, 2, 3 and 5, one step at a time.', check: st => st.built.some(b => b.shape === '2,3,5' && !b.extra),
      why: '1/2 × 1/2 × 1 = 1/4. After 2 and 3, only the second bowl matches, so the rim 5 is certain.' },
    { text: 'Choose a bottom that makes the middle certain (probability 1).', check: st => st.midCertain,
      why: 'Both shapes with bottom 1 have middle 3, so the middle 3 has probability 2/2 = 1: there is nothing to choose.' },
    { text: 'Generate 1000 shapes with the four original shapes. Does each appear about equally often?', check: st => st.total >= 1000 && !st.extra,
      why: 'Yes, about 25% each: every shape has probability 1/2 × 1/2 × 1 or 1/2 × 1 × 1/2 = 1/4.' },
    { text: 'Add the shape 2, 3, 4 to the collection, then build 2, 3, 5 again. What is its probability now?', check: st => st.built.some(b => b.shape === '2,3,5' && b.extra),
      why: '3/5 × 2/3 × 1/2 = 1/5. The new shape changes every conditional probability that follows a bottom of 2.' },
  ]);

  const T = (x, y, str, col, size = 15, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);
  const node = (x, y, label, col, rad = 18) => [s('circle', { cx: x, cy: y, r: rad, fill: C.card, stroke: col, 'stroke-width': 2.5 }), T(x, y + 5, label, C.ink, 14, 'middle', true)];

  function draw() {
    const k = [], done = chosen.length === 3, next = done ? [] : options(chosen);
    // network: earlier measurements -> hidden -> probabilities of the next measurement
    const IN = [[40, 45], [40, 115]], HID = [[150, 35], [150, 80], [150, 125]];
    const OUT = next.map((o, i) => [265, 80 + (i - (next.length - 1) / 2) * 46]);
    IN.forEach((a, i) => HID.forEach((b, j) => k.push(s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: (i + j) % 2 ? C.pink : C.cyan, 'stroke-width': 1.5, 'stroke-opacity': chosen.length > i ? 0.75 : 0.25 }))));
    HID.forEach((a, i) => OUT.forEach((b, j) => k.push(s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: (i + j) % 2 ? C.pink : C.cyan, 'stroke-width': 1.5, 'stroke-opacity': 0.6 }))));
    IN.forEach((p, i) => k.push(...node(...p, chosen[i] !== undefined ? String(chosen[i]) : '?', chosen[i] !== undefined ? C.cyan : C.muted), T(40, p[1] + 36, NAMES[i], C.muted, 14)));
    HID.forEach(p => k.push(...node(...p, '', C.muted, 13)));
    next.forEach((o, i) => k.push(...node(...OUT[i], frac(o.n, o.d), C.amber, 21), T(295, OUT[i][1] + 5, `${NAMES[chosen.length]} ${o.v}`, C.amber, 14, 'start')));
    if (done) k.push(T(330, 85, 'shape complete', C.green, 15, 'middle', true));
    // pottery: right edge drawn point by point, mirrored when complete
    const cx = 135, u = 22, ys = [400, 325, 250];
    k.push(s('line', { x1: cx, x2: cx, y1: 410, y2: 235, stroke: C.muted, 'stroke-dasharray': '4 4' }));
    const pts = chosen.map((v, i) => [cx + v * u, ys[i]]);
    if (pts.length > 1) k.push(s('polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: C.cyan, 'stroke-width': 3 }));
    if (done) k.push(s('polygon', { points: [...pts, ...pts.map(([x, y]) => [2 * cx - x, y]).reverse()].map(p => p.join(',')).join(' '), fill: C.cyan, 'fill-opacity': 0.12, stroke: C.cyan, 'stroke-width': 3 }));
    pts.forEach(([x, y]) => k.push(s('circle', { cx: x, cy: y, r: 6, fill: C.amber })));
    if (!chosen.length) k.push(T(cx, 330, 'choose the bottom', C.muted, 14));
    // the collection: matching shapes highlighted, with share of generated shapes
    k.push(T(290, 200, 'collection', C.muted, 14, 'start'), total ? T(490, 200, `of ${total} made`, C.muted, 14, 'end') : null);
    data().forEach((m, i) => {
      const y = 232 + i * 36, match = chosen.length && chosen.every((v, j) => m[j] === v);
      k.push(T(290, y, m.join(', '), match ? C.cyan : C.muted, 15, 'start', match));
      if (total) { const c = gens[m.join()] || 0; k.push(s('rect', { x: 375, y: y - 14, width: 70 * c / total / 0.5, height: 16, fill: C.violet, 'fill-opacity': 0.7, rx: 2 }), T(490, y, fmt(Math.round(c / total * 1000) / 10) + '%', C.violet, 14, 'end')); }
    });
    svg.replaceChildren(...k);

    opts.replaceChildren(...next.map(o => btn(`${NAMES[chosen.length]} ${o.v} (${frac(o.n, o.d)})`, () => choose(o))));
    const lines = steps.map((o, i) => `${NAMES[i]} ${o.v}${i ? ' given ' + chosen.slice(0, i).join(', ') : ''}: ${frac(o.n, o.d)}`);
    if (!steps.length) lines.push('no choices yet');
    if (steps.length) {
      const num = steps.reduce((p, o) => p * o.n, 1), den = steps.reduce((p, o) => p * o.d, 1);
      lines.push([`${done ? 'shape' : 'so far'}: ${steps.map(o => frac(o.n, o.d)).join(' × ')} = ${frac(num, den)}`, C.amber]);
    }
    fbox(box, lines);
    exB.textContent = extra ? 'Remove the shape 2, 3, 4' : 'Add the shape 2, 3, 4';
    note.textContent = done ? 'Each measurement was chosen using the measurements before it. Press “Random next choice” to start another shape.'
      : 'The probabilities come only from the shapes that match the earlier choices: conditional probabilities.';
    chal.update({ built, midCertain: chosen.length === 1 && next.length === 1, total, extra });
  }
  draw();
}
