// 18.2.1 Try it: a latent-variable generator. One hidden number z goes through a tiny network
// and comes out as three pottery measurements: bottom 1, middle 3, rim 3 + z. Sample z between -1 and 1.
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, challenges } = kit;
  const fmt = x => { const v = Math.round(x * 1e4) / 1e4; return (v < 0 ? '−' : '') + String(Math.abs(v)); };
  const r2 = x => Math.round(x * 100) / 100;
  let z = 0, samples = [], last = null;

  const svg = s('svg', { viewBox: '0 0 500 430' });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const zIn = h('input', { type: 'range', min: -1, max: 1, step: 0.05, value: 0, 'aria-label': 'Latent variable z' });
  const zOut = h('output', {}, '0');
  zIn.oninput = () => { z = r2(+zIn.value); last = null; draw(); };

  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: a latent-variable generator'),
    h('p', { class: 'sub' }, 'Move the hidden number z. The generator network turns it into three pottery measurements. Then sample z at random to make new shapes.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, h('label', {}, 'Latent variable z ', zIn, ' ', zOut)),
        h('div', { class: 'sim-row' },
          btn('Sample z (new shape)', () => sample(1), 'go'),
          btn('Sample 50 shapes', () => sample(50)),
          btn('Reset', () => { z = 0; samples = []; last = null; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Set z so that the rim measurement is 3.5.', check: st => st.z === 0.5,
      why: 'Rim = 3 + 0.5 = 3.5. The shape 1, 3, 3.5 is new: none of the four original shapes has it.' },
    { text: 'Make the vase from the collection: 1, 3 and 2.', check: st => st.z === -1,
      why: 'Rim = 3 + (−1) = 2. The bottom and middle are already 1 and 3, so only z had to change.' },
    { text: 'Sample at least 50 shapes. Did the bottom or the middle ever change?', check: st => st.n >= 50,
      why: 'Never. The network only sends z to the rim, so every shape keeps bottom 1 and middle 3.' },
    { text: 'Try to make a rim of 5. What is the widest rim this generator can make?', check: st => st.z === 1,
      why: 'z is chosen between −1 and 1, so the rim is at most 3 + 1 = 4. A generator only makes what its network allows.' },
  ]);

  function sample(n) {
    for (let i = 0; i < n; i++) { const v = r2(Math.random() * 2 - 1); samples.push(v); last = v; }
    if (samples.length > 2000) samples = samples.slice(-2000);
    z = last; draw();
  }

  const T = (x, y, str, col, size = 15, anchor = 'middle', bold) => s('text', { x, y, fill: col, 'font-size': size, 'text-anchor': anchor, 'font-family': 'Consolas, monospace', 'font-weight': bold ? 700 : 400 }, str);
  function pot(m, cx, by, u, col) {
    const ys = [by, by - 2 * u, by - 4 * u];
    const R = m.map((v, i) => `${cx + v * u},${ys[i]}`), Lf = m.map((v, i) => `${cx - v * u},${ys[i]}`).reverse();
    return [s('line', { x1: cx, x2: cx, y1: by + 6, y2: ys[2] - 8, stroke: C.muted, 'stroke-dasharray': '4 4' }),
      s('polygon', { points: [...R, ...Lf].join(' '), fill: col, 'fill-opacity': 0.12, stroke: col, 'stroke-width': 3, 'stroke-linejoin': 'round' })];
  }

  function draw() {
    zIn.value = z; zOut.textContent = fmt(z);
    const rim = r2(3 + z), m = [1, 3, rim], k = [];
    // network: z -> middle neuron -> three outputs
    const nz = [50, 95], nm = [160, 95], outs = [[280, 35], [280, 95], [280, 155]];
    const names = ['bottom', 'middle', 'rim'], vals = [1, 3, rim];
    outs.forEach((o, i) => k.push(s('line', { x1: nm[0], y1: nm[1], x2: o[0], y2: o[1], stroke: i === 2 ? C.cyan : '#3a4466', 'stroke-width': i === 2 ? 4 : 1.5, 'stroke-dasharray': i === 2 ? null : '5 5' })));
    k.push(s('line', { x1: nz[0], y1: nz[1], x2: nm[0], y2: nm[1], stroke: C.cyan, 'stroke-width': 4 }));
    k.push(s('circle', { cx: nz[0], cy: nz[1], r: 24, fill: C.card, stroke: C.violet, 'stroke-width': 3 }), T(nz[0], nz[1] + 5, fmt(z), C.violet, 15, 'middle', true), T(nz[0], 140, 'z', C.violet, 16, 'middle', true));
    k.push(s('circle', { cx: nm[0], cy: nm[1], r: 24, fill: C.card, stroke: C.cyan, 'stroke-width': 3 }), T(nm[0], nm[1] + 5, fmt(z), C.ink, 15, 'middle', true), T(nm[0], 140, 'passes z on', C.muted, 14));
    outs.forEach((o, i) => k.push(s('circle', { cx: o[0], cy: o[1], r: 22, fill: C.card, stroke: C.amber, 'stroke-width': 3 }),
      T(o[0], o[1] + 5, fmt(vals[i]), C.ink, 15, 'middle', true),
      T(o[0] + 34, o[1] + 5, i === 2 ? `${names[i]} = 3 + z` : `${names[i]} = ${vals[i]}`, i === 2 ? C.amber : C.muted, 15, 'start')));
    k.push(T(250, 196, 'generator network', C.muted, 14));
    // pottery
    k.push(...pot(m, 118, 400, 24, last === null ? C.cyan : C.amber), T(118, 270, `shape ${fmt(1)}, ${fmt(3)}, ${fmt(rim)}`, C.ink, 15, 'middle', true));
    // number line of sampled z values
    const X0 = 255, X1 = 480, Y = 370, xz = v => X0 + (v + 1) / 2 * (X1 - X0);
    const bins = new Array(10).fill(0); samples.forEach(v => bins[Math.min(9, Math.floor((v + 1) / 0.2))]++);
    const mx = Math.max(5, ...bins), bw = (X1 - X0) / 10;
    bins.forEach((c, i) => c && k.push(s('rect', { x: X0 + i * bw + 2, y: Y - c / mx * 110, width: bw - 4, height: c / mx * 110, fill: C.violet, 'fill-opacity': 0.55, rx: 2 })));
    k.push(s('line', { x1: X0, x2: X1, y1: Y, y2: Y, stroke: C.muted, 'stroke-width': 2 }));
    [-1, 0, 1].forEach(v => k.push(s('line', { x1: xz(v), x2: xz(v), y1: Y - 5, y2: Y + 5, stroke: C.muted }), T(xz(v), Y + 22, v < 0 ? '−1' : String(v), C.muted, 14)));
    k.push(s('circle', { cx: xz(z), cy: Y, r: 8, fill: C.violet, stroke: C.ink, 'stroke-width': 1.5 }));
    k.push(T((X0 + X1) / 2, Y + 46, `sampled z values: ${samples.length}`, C.muted, 14), T((X0 + X1) / 2, 236, 'equal parts, equal chances', C.muted, 14));
    svg.replaceChildren(...k);

    fbox(box, [`z      = ${fmt(z)}`, 'bottom = 1', 'middle = 3', [`rim    = 3 + z = 3 + ${z < 0 ? '(' + fmt(z) + ')' : fmt(z)} = ${fmt(rim)}`, C.amber],
      last === null ? '' : ['z was sampled between −1 and 1', C.violet]]);
    note.textContent = rim === 4 ? 'Rim 4: this is the first bowl from the collection.'
      : rim === 2 ? 'Rim 2: this is the first vase from the collection.'
      : 'Only the rim follows z. The bottom and middle never change in this small generator.';
    chal.update({ z, n: samples.length });
  }
  draw();
}
