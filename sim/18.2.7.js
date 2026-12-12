// 18.2.7 Try it: a normalizing flow x = a × z + b on a uniform latent line from −1 to 1.
// The dots move but none is lost: new density = 0.5 ÷ |a|, and the middle section always keeps probability 0.5.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const fmt = x => { const v = Math.round(x * 1e4) / 1e4; return (v < 0 ? '−' : '') + String(Math.abs(v)); };
  const r = x => Math.round(x * 10000) / 10000;
  let a = 1, b = 2, pz = 0.5;

  const svg = s('svg', { viewBox: '0 0 500 420' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const mk = (lab, min, max, val, on) => { const i = h('input', { type: 'range', min, max, step: 0.5, value: val, 'aria-label': lab }), o = h('output', {}, fmt(val));
    i.oninput = () => { on(+i.value); o.textContent = fmt(+i.value); draw(); }; return [i, o, h('label', {}, lab + ' ', i, ' ', o)]; };
  const [aIn, aOut, aLab] = mk('Stretch a', -2, 2, 1, v => { a = v; });
  const [bIn, bOut, bLab] = mk('Shift b', 2, 5, 2, v => { b = v; });

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: a normalizing flow'),
    h('p', { class: 'sub' }, 'The latent line from −1 to 1 is a rubber band of dots. The flow multiplies every value by a, then adds b. Watch the dots, the density bar and the probability.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, aLab), h('div', { class: 'sim-row' }, bLab),
        h('div', { class: 'sim-row' },
          btn('Sample a new z', () => { pz = Math.round((Math.random() * 2 - 1) * 20) / 20; draw(); }, 'go'),
          btn('Lesson flow (2, 3)', () => { a = 2; b = 3; pz = 0.5; aIn.value = 2; bIn.value = 3; aOut.textContent = '2'; bOut.textContent = '3'; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Set the lesson’s flow: stretch 2 and shift 3. What is the new density?', check: st => st.a === 2 && st.b === 3,
      why: 'The line becomes 4 long, so the density is 1 ÷ 4 = 0.25: half as high as 0.5.' },
    { text: 'Make the new density exactly 1.', check: st => Math.abs(st.a) === 0.5,
      why: '0.5 ÷ 0.5 = 1. The line shrinks to length 1, so the same probability is packed twice as tightly.' },
    { text: 'Use a negative stretch. Does the middle section still hold probability 0.5?', check: st => st.a < 0,
      why: 'Yes. The line flips over, but the density uses the positive size of the stretch, so no probability is lost.' },
    { text: 'Set the stretch to 0. Can you get z back from the rim?', check: st => st.a === 0,
      why: 'No. Every z gives the same rim, so the flow is not invertible and cannot be a normalizing flow.' },
  ]);

  const T = (x, y, str, col, size = 15, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);
  const neg = v => v < 0 ? '−' + fmt(-v) : fmt(v);

  function draw() {
    const k = [], X0 = 30, X1 = 470, xs = v => X0 + (v + 2) / 9 * (X1 - X0), ZY = 150, XY = 340, HB = 100;
    const f = z => a * z + b, lo = Math.min(f(-1), f(1)), hi = Math.max(f(-1), f(1)), dens = a === 0 ? null : 0.5 / Math.abs(a);
    const s1 = Math.min(f(-0.5), f(0.5)), s2 = Math.max(f(-0.5), f(0.5));
    // latent line with density bar 0.5 and the middle section
    k.push(T(X0, 50, 'latent z: uniform from −1 to 1', C.violet, 14, 'start'),
      s('rect', { x: xs(-1), y: ZY - 0.5 * HB, width: xs(1) - xs(-1), height: 0.5 * HB, fill: C.violet, 'fill-opacity': 0.18, stroke: C.violet }),
      s('rect', { x: xs(-0.5), y: ZY - 0.5 * HB, width: xs(0.5) - xs(-0.5), height: 0.5 * HB, fill: C.amber, 'fill-opacity': 0.35 }),
      T((xs(-1) + xs(1)) / 2, ZY - 0.5 * HB - 8, 'density 0.5', C.violet, 14));
    // transformed line
    k.push(T(X0, 205, `rim x = ${fmt(a)} × z + ${fmt(b)}`, C.cyan, 14, 'start'));
    if (dens !== null) {
      k.push(s('rect', { x: xs(lo), y: XY - dens * HB, width: xs(hi) - xs(lo), height: dens * HB, fill: C.cyan, 'fill-opacity': 0.15, stroke: C.cyan }),
        s('rect', { x: xs(s1), y: XY - dens * HB, width: xs(s2) - xs(s1), height: dens * HB, fill: C.amber, 'fill-opacity': 0.35 }),
        T(Math.max(130, Math.min(400, (xs(lo) + xs(hi)) / 2)), XY - dens * HB - 8, `density ${fmt(r(dens))}`, C.cyan, 14));
    } else k.push(s('line', { x1: xs(b), x2: xs(b), y1: XY, y2: XY - 110, stroke: C.pink, 'stroke-width': 4 }), T(Math.min(400, xs(b) + 10), XY - 90, 'all dots here', C.pink, 14, 'start'));
    // dots and their paths
    for (let i = 0; i <= 8; i++) { const z = -1 + i * 0.25;
      k.push(s('line', { x1: xs(z), y1: ZY, x2: xs(f(z)), y2: XY, stroke: C.ink, 'stroke-opacity': 0.25 }), s('circle', { cx: xs(z), cy: ZY, r: 4.5, fill: C.violet }), s('circle', { cx: xs(f(z)), cy: XY, r: 4.5, fill: C.cyan })); }
    [ZY, XY].forEach(y => k.push(s('line', { x1: X0, x2: X1, y1: y, y2: y, stroke: C.muted })));
    [-1, 0, 1].forEach(v => k.push(T(xs(v), ZY + 20, neg(v), C.muted, 14)));
    for (let v = -2; v <= 7; v++) k.push(s('line', { x1: xs(v), x2: xs(v), y1: XY - 4, y2: XY + 4, stroke: C.muted }), T(xs(v), XY + 20, neg(v), C.muted, 14));
    // the sampled z and its rim
    const px = f(pz);
    k.push(s('line', { x1: xs(pz), y1: ZY, x2: xs(px), y2: XY, stroke: C.green, 'stroke-width': 2.5 }), s('circle', { cx: xs(pz), cy: ZY, r: 8, fill: C.green, stroke: C.ink }), s('circle', { cx: xs(px), cy: XY, r: 8, fill: C.green, stroke: C.ink }));
    // pottery with that rim
    const u = 7, cx = 420, by = 125, rim = Math.max(0, Math.min(7, px)), m = [1, 3, rim];
    const R = m.map((v, i) => `${cx + v * u},${by - i * 30}`), Lf = m.map((v, i) => `${cx - v * u},${by - i * 30}`).reverse();
    k.push(s('polygon', { points: [...R, ...Lf].join(' '), fill: C.green, 'fill-opacity': 0.15, stroke: C.green, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }), T(cx, 380, `shape 1, 3, ${fmt(r(px))}`, C.green, 14, 'middle', true));
    svg.replaceChildren(...k);

    const lines = [`new length = |${fmt(a)}| × 2 = ${fmt(Math.abs(a) * 2)}`];
    if (dens !== null) lines.push([`density = 0.5 ÷ |${fmt(a)}| = ${fmt(r(dens))}`, C.cyan],
      [`middle before: 1 × 0.5 = 0.5`, C.amber], [`middle after: ${fmt(s2 - s1)} × ${fmt(r(dens))} = ${fmt(r((s2 - s1) * dens))}`, C.amber],
      [`z = ${fmt(pz)} → x = ${fmt(a)} × ${pz < 0 ? '(' + fmt(pz) + ')' : fmt(pz)} + ${fmt(b)} = ${fmt(r(px))}`, C.green],
      [`back: (${fmt(r(px))} − ${fmt(b)}) ÷ ${a < 0 ? '(' + fmt(a) + ')' : fmt(a)} = ${fmt(pz)}`, C.green]);
    else lines.push([`every z → rim ${fmt(b)}: cannot go back`, C.pink], [`z = ${fmt(pz)} → x = ${fmt(b)}, but so does every z`, C.pink]);
    fbox(box, lines);
    note.textContent = a === 0 ? 'Stretch 0 squeezes every dot onto one rim. We could never recover z, so this transformation does not work.'
      : a < 0 ? 'A negative stretch flips the line, but the dots, the total probability and the way back are all kept.'
      : 'Longer line, lower bar: the total probability stays 1, so the density changes by the positive size of the stretch.';
    chal.update({ a, b });
  }
  draw();
}
