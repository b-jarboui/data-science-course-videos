// 18.2.4 Try it: reparameterization. Noise e comes from a standard normal; the latent value is z = m + s × e.
// Moving m shifts every dot, changing s spreads them; the gradient reaches m (local gradient 1) and s (local gradient e).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const fmt = x => { const v = Math.round(x * 1e4) / 1e4; return (v < 0 ? '−' : '') + String(Math.abs(v)); };
  const r = x => Math.round(x * 100) / 100;
  const LESSON = [-1, 0, 1];
  let m = 1, sd = 0.5, e = LESSON.slice(), grad = false, fresh = 0;

  const svg = s('svg', { viewBox: '0 0 500 450' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const mk = (lab, min, max, val, on) => { const i = h('input', { type: 'range', min, max, step: 0.25, value: val, 'aria-label': lab }), o = h('output', {}, fmt(val));
    i.oninput = () => { on(+i.value); o.textContent = fmt(+i.value); draw(); }; return [i, o, h('label', {}, lab + ' ', i, ' ', o)]; };
  const [mIn, mOut, mLab] = mk('Mean m', -1, 2, 1, v => { m = v; });
  const [sIn, sOut, sLab] = mk('Standard deviation s', 0, 1.5, 0.5, v => { sd = v; });
  const gB = btn('Send the gradient back', () => { grad = !grad; draw(); });

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: reparameterization'),
    h('p', { class: 'sub' }, 'The noise dots (violet) are drawn first. Each latent value is z = m + s × e. Move the mean and the spread and watch the latent dots follow.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, mLab), h('div', { class: 'sim-row' }, sLab),
        h('div', { class: 'sim-row' },
          btn('New noise', () => { e = e.map(() => { const u = 1 - Math.random(), v = Math.random(); return r(Math.max(-2.5, Math.min(2.5, Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)))); }); fresh++; draw(); }, 'go'),
          btn('Lesson noise −1, 0, 1', () => { e = LESSON.slice(); draw(); }), gB,
          btn('Start again', () => { m = 1; sd = 0.5; e = LESSON.slice(); grad = false; mIn.value = 1; sIn.value = 0.5; mOut.textContent = '1'; sOut.textContent = '0.5'; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const lessonNoise = () => e.join() === LESSON.join();
  const chal = challenges(ch, [
    { text: 'With the noise −1, 0 and 1, make the latent values 0.75, 1.25 and 1.75.', check: st => st.ln && st.m === 1.25 && st.s === 0.5,
      why: 'Mean 1.25 moves all three dots right by 0.25. The noise and the spread stay the same.' },
    { text: 'Now make them 0, 1 and 2.', check: st => st.ln && st.m === 1 && st.s === 1,
      why: 'Standard deviation 1 spreads the dots twice as far apart, but their centre stays at the mean, 1.' },
    { text: 'Set the standard deviation to 0. What happens to the latent values?', check: st => st.s === 0,
      why: 'z = m + 0 × e = m: every dot lands on the mean, so the noise has no effect at all.' },
    { text: 'Press “Send the gradient back”. Which number does the gradient not go into?', check: st => st.g,
      why: 'The noise e. It does not depend on the encoder, so there is nothing to learn there. The gradient reaches m and s.' },
  ]);

  const T = (x, y, str, col, size = 15, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);
  const node = (x, y, label, col, rad = 19) => [s('circle', { cx: x, cy: y, r: rad, fill: C.card, stroke: col, 'stroke-width': 2.5 }), T(x, y + 5, label, C.ink, 14, 'middle', true)];
  const ln = (a, b, col, w = 1.6, op = 0.6, dash) => s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: col, 'stroke-width': w, 'stroke-opacity': op, 'stroke-dasharray': dash });

  function draw() {
    const z = e.map(v => r(m + sd * v)), k = [];
    // network
    const IN = [[30, 40], [30, 95], [30, 150]], MN = [130, 55], SN = [130, 135], EN = [205, 165], ZN = [270, 95], OUT = [[400, 40], [400, 95], [400, 150]];
    const gc = grad ? C.violet : C.cyan, gw = grad ? 3 : 1.6, go = grad ? 0.95 : 0.6;
    IN.forEach((a, i) => [MN, SN].forEach((b, j) => k.push(ln(a, b, (i + j) % 2 ? C.pink : C.cyan))));
    k.push(ln(MN, ZN, gc, gw, go), ln(SN, ZN, gc, gw, go), ln(EN, ZN, C.muted, 1.6, 0.8, '5 4'));
    OUT.forEach(o => k.push(ln(ZN, o, gc, gw, go)));
    ['2', '3', '5'].forEach((v, i) => k.push(...node(...IN[i], v, C.cyan)));
    k.push(...node(...MN, fmt(m), C.amber), ...node(...SN, fmt(sd), C.amber), ...node(...EN, 'e', C.violet, 17), ...node(...ZN, 'z', C.green, 21));
    ['2', '3', 'r'].forEach((v, i) => k.push(...node(...OUT[i], v === 'r' ? '3+z' : v, C.green, v === 'r' ? 22 : 19)));
    k.push(T(130, 24, 'm', C.amber, 14, 'middle', true), T(130, 172, 's', C.amber, 14, 'middle', true), T(240, 190, 'noise', C.violet, 14, 'start'),
      T(30, 186, 'encoder', C.muted, 14), T(400, 194, 'decoder', C.muted, 14));
    if (grad) k.push(T(205, 62, 'gradient 1', C.violet, 14, 'middle', true), T(208, 128, 'gradient e', C.violet, 14, 'end', true), T(340, 70, '←', C.violet, 18, 'middle', true));
    // number lines: noise e and latent z on the same scale
    const X0 = 36, X1 = 474, xs = v => X0 + (v + 3) / 8 * (X1 - X0), EY = 285, ZY = 405;
    const bell = (mu, sg, y, col) => { if (sg <= 0) return s('line', { x1: xs(mu), x2: xs(mu), y1: y, y2: y - 70, stroke: col, 'stroke-width': 2.5 });
      const pts = []; for (let v = -3; v <= 5.001; v += 0.05) pts.push(`${xs(v)},${y - 70 * Math.exp(-(((v - mu) / sg) ** 2) / 2)}`);
      return s('polyline', { points: pts.join(' '), fill: col, 'fill-opacity': 0.08, stroke: col, 'stroke-width': 2 }); };
    k.push(bell(0, 1, EY, C.violet), bell(m, sd, ZY, C.amber));
    [EY, ZY].forEach(y => { k.push(s('line', { x1: X0, x2: X1, y1: y, y2: y, stroke: C.muted }));
      [-2, 0, 2, 4].forEach(v => k.push(s('line', { x1: xs(v), x2: xs(v), y1: y - 4, y2: y + 4, stroke: C.muted }), T(xs(v), y + 20, v < 0 ? '−' + -v : String(v), C.muted, 14))); });
    k.push(T(X0, 214, 'noise e: mean 0, st. dev. 1', C.violet, 14, 'start'), T(X0, 330, 'latent z = m + s × e', C.amber, 14, 'start'));
    e.forEach((v, i) => k.push(s('line', { x1: xs(v), y1: EY, x2: xs(z[i]), y2: ZY, stroke: C.ink, 'stroke-opacity': 0.35, 'stroke-dasharray': '3 4' })));
    e.forEach((v, i) => k.push(s('circle', { cx: xs(v), cy: EY, r: 8, fill: C.violet, stroke: C.ink }), s('circle', { cx: xs(z[i]), cy: ZY, r: 8, fill: C.green, stroke: C.ink })));
    k.push(s('line', { x1: xs(m), x2: xs(m), y1: ZY - 6, y2: ZY + 6, stroke: C.amber, 'stroke-width': 3 }));
    svg.replaceChildren(...k);

    const par = v => v < 0 ? `(${fmt(v)})` : fmt(v);
    const lines = e.map((v, i) => [`z = ${fmt(m)} + ${fmt(sd)} × ${par(v)} = ${fmt(z[i])}  rim ${fmt(r(3 + z[i]))}`, C.green]);
    if (grad) lines.push('', ['local gradient for m = 1', C.violet], [`local gradient for s = e = ${e.map(fmt).join(', ')}`, C.violet]);
    fbox(box, lines);
    gB.textContent = grad ? 'Hide the gradient' : 'Send the gradient back';
    note.textContent = sd === 0 ? 'With no spread every latent value equals the mean: z = m.'
      : grad ? 'The gradient travels back from the loss, through the decoder and z, into m and s. The noise stays fixed.'
      : 'The noise is drawn separately and does not depend on the encoder. During training, fresh noise is drawn each time.';
    chal.update({ m, s: sd, ln: lessonNoise(), g: grad, fresh });
  }
  draw();
}
