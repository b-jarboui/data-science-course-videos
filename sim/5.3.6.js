// 5.3.6 Try it: standard error.
// Pick a batch size, simulate 1000 batches of parcels, and measure the width (SD) of the pile of batch means.
// Compare with SE = 10 ÷ √n (single-parcel SD is 10 minutes).
export default function mount(root, kit) {
  const { h, s, C, btn, fbox, fmt, challenges } = kit;
  const NARROW = (root.clientWidth || innerWidth) < 600;
  const VW = NARROW ? 400 : 700, VH = 440, F = NARROW ? 1.15 : 1.1;
  const T = (x, y, t, c = C.ink, fs = 14, a = 'middle', w = 400) => s('text', { x, y, fill: c, 'font-size': fs * F, 'text-anchor': a, 'font-family': 'Consolas, monospace', 'font-weight': w }, String(t));
  const delay = () => { const u = Math.random(); return u < .4 ? 0 : u < .7 ? 10 : u < .9 ? 20 : 30; };
  const SIZES = [1, 4, 25, 100, 400];
  let B = 4, means = [], measured = {};
  const run = () => {
    means = [];
    for (let i = 0; i < 1000; i++) { let t = 0; for (let j = 0; j < B; j++) t += delay(); means.push(t / B); }
    const m = means.reduce((a, b) => a + b, 0) / 1000;
    measured[B] = Math.sqrt(means.reduce((a, b) => a + (b - m) ** 2, 0) / 999);
    draw();
  };
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}` });
  const box = h('div'), note = h('div', { class: 'sim-note' }), ch = h('div');
  const sizeBtns = SIZES.map(z => btn(`n = ${z}`, () => { B = z; means = []; draw(); }));
  root.append(h('div', { class: 'sim' },
    h('h2', {}, 'Try it: bigger batches, narrower pile'),
    h('p', { class: 'sub' }, 'Choose a batch size, then simulate 1000 batches. The width of the pile of batch means is the standard error.'),
    h('div', { class: 'sim-grid' },
      h('div', { class: 'sim-card' }, svg,
        h('div', { class: 'sim-row' }, ...sizeBtns),
        h('div', { class: 'sim-row' },
          btn('Simulate 1000 batches', run, 'go'),
          btn('New data (clear all)', () => { means = []; measured = {}; draw(); }))),
      h('div', {}, h('div', { class: 'sim-card' }, box, note), h('div', { class: 'sim-card' }, ch)))));

  const chal = challenges(ch, [
    { text: 'Measure the standard error for batches of 4 parcels.',
      check: st => st.m[4] != null, why: 'About 5: ten divided by the square root of 4, which is 2.' },
    { text: 'Measure it for batches of 100.',
      check: st => st.m[100] != null, why: 'About 1: ten divided by 10. A morning mean is typically within a minute of the truth.' },
    { text: 'Measure both 25 and 100. Four times the parcels: how much smaller is the error?',
      check: st => st.m[25] != null && st.m[100] != null, why: 'Only half (2 → 1), not a quarter: the error shrinks with the square root.' },
    { text: 'Predict the error for 400 parcels, then measure it.',
      check: st => st.m[400] != null, why: 'About 0.5: 10 ÷ 20. Each halving of the error costs four times as many parcels.' },
  ]);

  const X0 = NARROW ? 46 : 56, X1 = VW - 18;
  function draw() {
    sizeBtns.forEach((e, i) => e.className = 'sim-btn ' + (SIZES[i] === B ? 'go' : ''));
    const k = [];
    // pile of batch means
    const HB = 180, HT = 50, px = v => X0 + v / 30 * (X1 - X0), bw = 0.5, nb = 61, cnt = new Array(nb).fill(0);
    means.forEach(m => cnt[Math.min(nb - 1, Math.round(m / bw))]++);
    const mx = Math.max(1, ...cnt);
    cnt.forEach((c, i) => { if (c) { const ht = c / mx * (HB - HT); k.push(s('rect', { x: px(i * bw) - (px(bw) - px(0)) * 0.45, y: HB - ht, width: (px(bw) - px(0)) * 0.9, height: ht, fill: C.cyan, 'fill-opacity': .7 })); } });
    k.push(s('line', { x1: X0, x2: X1, y1: HB, y2: HB, stroke: C.line, 'stroke-width': 2 }));
    for (let g = 0; g <= 30; g += 10) k.push(T(px(g), HB + 22, g, C.muted, 13));
    k.push(T(X0 - 40 + (NARROW ? 24 : 24), 24, means.length ? `pile of 1000 batch means, n = ${B}` : `n = ${B}: press “Simulate 1000 batches”`, C.muted, 13, 'start', 700));
    // SE vs batch size (log x)
    const PT = 250, PB = 390, lx = n => X0 + Math.log10(n) / Math.log10(400) * (X1 - X0 - 10), py = v => PB - v / 10 * (PB - PT);
    k.push(T(X0 - 40 + 24, PT - 16, 'standard error vs batch size', C.muted, 13, 'start', 700));
    [0, 5, 10].forEach(v => k.push(s('line', { x1: X0, x2: X1, y1: py(v), y2: py(v), stroke: C.line }), T(X0 - 6, py(v) + 5, v, C.muted, 13, 'end')));
    SIZES.forEach(z => k.push(T(lx(z), PB + 22, z, C.muted, 13)));
    const cp = []; for (let i = 0; i <= 100; i++) { const n = 400 ** (i / 100); cp.push(`${lx(n)},${py(10 / Math.sqrt(n))}`); }
    k.push(s('polyline', { points: cp.join(' '), fill: 'none', stroke: C.amber, 'stroke-width': 2.5 }));
    Object.entries(measured).forEach(([z, v]) => k.push(s('circle', { cx: lx(+z), cy: py(v), r: 7, fill: C.cyan, stroke: C.bg, 'stroke-width': 2 })));
    k.push(T(X1, PB + 42, 'batch size n', C.muted, 13, 'end'));
    svg.replaceChildren(...k);
    const rows = SIZES.filter(z => measured[z] != null).map(z => [`n=${z}: measured ${measured[z].toFixed(2)}, 10÷√${z} = ${fmt(10 / Math.sqrt(z))}`, C.cyan]);
    fbox(box, [`SE = SD ÷ √n = 10 ÷ √${B} = ${fmt(10 / Math.sqrt(B))}`, ...(rows.length ? rows : [['no sizes measured yet', C.muted]])]);
    note.textContent = 'Amber curve: 10 ÷ √n. Cyan dots: your measured widths. High and low delays partly cancel inside a batch.';
    chal.update({ m: { ...measured } });
  }
  draw();
}
