// 17.2.9 Try it: batch normalization of one hidden neuron's activations.
// Lesson example: activations 2 and 6 -> mean 4, centered −2 and +2, variance 4, spread 2, normalized −1 and +1.
export default function mount(root, kit) {
  const { h, s, C, btn, pill, fbox, rnd, fmt, challenges } = kit;
  const COL = [C.cyan, C.pink, C.amber, C.green, C.violet, '#fca5a5'];
  const EPS = 1e-5;
  const r = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
  const sg = v => (v < 0 ? '−' : '') + fmt(Math.abs(r(v)));
  let v = [2, 6], sel = 0, gamma = 1, beta = 0, scaled = false, edited = false;
  const svg = s('svg', { viewBox: '0 0 480 405' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div'), selLab = h('span');
  const mk = (min, max, st, val, lab, set) => { const e = h('input', { type: 'range', min, max, step: st, value: val, 'aria-label': lab }); e.oninput = () => { set(+e.value); draw(); }; return e; };
  const gOut = h('output', {}, '1'), bOut = h('output', {}, '0');
  const gIn = mk(0.5, 3, 0.5, 1, 'Multiplier', x => { gamma = x; gOut.textContent = x; });
  const bIn = mk(-2, 2, 0.5, 0, 'Number to add', x => { beta = x; bOut.textContent = x; });

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: batch normalization'),
    h('p', { class: 'sub' }, 'Each dot is the activation of our hidden neuron for one card in the batch. Drag a dot on the top line, or tap it and use −1 / +1. Watch the centered and normalized values below.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, btn('−1', () => bump(-1)), btn('+1', () => bump(1)), selLab),
        h('div', { class: 'sim-row' }, btn('Add a card', () => { if (v.length < 6) { v.push(rnd(0, 12)); sel = v.length - 1; draw(); } }),
          btn('Remove a card', () => { if (v.length > 2) { v.pop(); sel = Math.min(sel, v.length - 1); draw(); } }),
          btn('New batch', () => { v = v.map(() => rnd(0, 12)); edited = false; draw(); }),
          btn('Weights grew: ×2', () => { if (Math.max(...v) <= 6) { v = v.map(x => x * 2); scaled = true; draw(); } }),
          btn('Back to 2 and 6', () => { v = [2, 6]; sel = 0; draw(); })),
        h('div', { class: 'sim-row' }, h('label', {}, 'Multiplier ', gIn, ' ', gOut), h('label', {}, 'Number to add ', bIn, ' ', bOut))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Press "Weights grew: ×2". Do the normalized activations change?', check: st => st.scaled,
      why: 'No: the mean and the spread double too, so after normalizing the values stay the same.' },
    { text: 'With two cards, make both activations equal. What do they become?', check: st => st.edited && st.n === 2 && st.v[0] === st.v[1],
      why: 'Both centered values are 0 and the variance is 0; the tiny number stops a division by zero, so both become 0.' },
    { text: 'Set the multiplier to 2 and the number to add to 1. Where do −1 and +1 go?', check: st => st.g === 2 && st.b === 1,
      why: '2 × (−1) + 1 = −1 and 2 × 1 + 1 = 3: the network can learn its own center and spread.' },
    { text: 'Use a batch of 5 cards. Is the mean of the normalized values still 0?', check: st => st.n === 5 && st.b === 0,
      why: 'Yes: subtracting the batch mean always centers the batch at 0, whatever the values.' },
  ]);

  function bump(d) { v[sel] = Math.max(0, Math.min(12, v[sel] + d)); edited = true; draw(); }
  const LINES = [{ y: 190, lo: 0, hi: 12, lab: 'activations' }, { y: 278, lo: -6, hi: 6, lab: 'centered (minus mean)' }, { y: 366, lo: -4, hi: 4, lab: 'normalized' }];
  const lx = (L, x) => 40 + (Math.max(L.lo, Math.min(L.hi, x)) - L.lo) / (L.hi - L.lo) * 400;
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  let drag = -1;
  svg.addEventListener('pointerdown', e => {
    const p = toSvg(e); if (Math.abs(p.y - LINES[0].y) > 30) return;
    let best = 0; v.forEach((x, i) => { if (Math.abs(lx(LINES[0], x) - p.x) < Math.abs(lx(LINES[0], v[best]) - p.x)) best = i; });
    sel = drag = best; svg.setPointerCapture(e.pointerId); move(e);
  });
  const move = e => { if (drag < 0) return; const p = toSvg(e); v[drag] = Math.max(0, Math.min(12, Math.round((p.x - 40) / 400 * 12))); edited = true; draw(); };
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerup', () => { drag = -1; });

  const T_ = (x, y, str, col, size = 15, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);
  function draw() {
    const n = v.length, mean = v.reduce((a, b) => a + b, 0) / n, cen = v.map(x => x - mean);
    const vari = cen.reduce((a, b) => a + b * b, 0) / n, sd = Math.sqrt(vari + EPS), nor = cen.map(c => c / sd), out = nor.map(z => gamma * z + beta);
    const k = [];
    // network: hidden neuron highlighted
    const cols = [[30, 60, 90].map(y => [40, y]), [20, 48, 76, 104].map(y => [120, y]), [45, 85].map(y => [200, y])];
    for (let a = 0; a < 2; a++) cols[a].forEach((p, i) => cols[a + 1].forEach((q, j) => k.push(s('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: (i + j) % 2 ? C.pink : C.cyan, 'stroke-width': 1.2, 'stroke-opacity': 0.45 }))));
    cols.flat().forEach(([x, y]) => { const hid = x === 120 && y === 48; k.push(s('circle', { cx: x, cy: y, r: hid ? 13 : 9, fill: C.card, stroke: hid ? C.amber : C.cyan, 'stroke-width': hid ? 3 : 2 })); });
    k.push(T_(120, 134, 'hidden neuron', C.amber, 14),
      T_(250, 40, `batch of ${n} cards`, C.ink, 15, 'start', true), T_(250, 66, `mean ${sg(mean)}`, C.muted, 15, 'start'),
      T_(250, 90, `variance ${sg(vari)}`, C.muted, 15, 'start'), T_(250, 114, `spread ${sg(Math.sqrt(vari))}`, C.muted, 15, 'start'));
    LINES.forEach((L, li) => {
      k.push(T_(40, L.y - 34, L.lab + (li === 2 && (gamma !== 1 || beta !== 0) ? ' × multiplier + add' : ''), C.ink, 15, 'start'), s('line', { x1: 40, x2: 440, y1: L.y, y2: L.y, stroke: C.muted }));
      const stepT = li === 0 ? 2 : li === 1 ? 2 : 1;
      for (let t = L.lo; t <= L.hi; t += stepT) k.push(s('line', { x1: lx(L, t), x2: lx(L, t), y1: L.y - 5, y2: L.y + 5, stroke: C.muted }), T_(lx(L, t), L.y + 22, sg(t), t === 0 && li ? C.ink : C.muted, 14));
      if (li === 0) k.push(s('line', { x1: lx(L, mean), x2: lx(L, mean), y1: L.y - 22, y2: L.y + 6, stroke: C.amber, 'stroke-width': 2, 'stroke-dasharray': '4 3' }));
      const vals = li === 0 ? v : li === 1 ? cen : out, seen = {};
      vals.forEach((x, i) => {
        const key = Math.round(lx(L, x) / 6), lift = (seen[key] = (seen[key] || 0) + 1) - 1;
        k.push(s('circle', { cx: lx(L, x), cy: L.y - 9 - lift * 9, r: li === 0 && i === sel ? 8 : 6.5, fill: COL[i], stroke: li === 0 && i === sel ? C.ink : C.bg, 'stroke-width': 2 }));
      });
    });
    svg.replaceChildren(...k);

    const lines = [`mean = (${v.join(' + ')}) ÷ ${n} = ${sg(mean)}`, `centered: ${cen.map(sg).join(', ')}`,
      `variance = mean of squares = ${sg(vari)}`, `spread = √(variance + tiny) = ${sg(sd)}`,
      ['normalized = (activation − mean) ÷ spread', C.amber], [nor.map(sg).join(', '), C.amber]];
    if (gamma !== 1 || beta !== 0) lines.push(`× ${fmt(gamma)} + ${sg(beta)}:`, [out.map(sg).join(', '), C.green]);
    fbox(box, lines);
    selLab.textContent = `Selected: card ${sel + 1} (${v[sel]})`;
    selLab.style.color = COL[sel];
    note.textContent = vari === 0 ? 'All activations are equal, so there is no spread: the tiny number keeps us from dividing by zero and every value becomes 0.'
      : n === 2 ? 'With two cards the normalized values are always −1 and +1. A very small batch gives an unreliable picture of the mean and spread.'
      : 'Whatever the batch, the normalized values have mean 0 and a spread of about 1.';
    chal.update({ scaled, n, v, g: gamma, b: beta, edited });
  }
  draw();
}
